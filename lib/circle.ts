// What each person may do in a circle. No I/O; the clock and random values are passed in or local.
import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import type { Level, SignalId } from "./detect";
import { newReport } from "./agent";
import { AppError } from "./errors";
import { isTrusted, releaseTime, screenPayment, strongestWarning, type PaymentAttempt } from "./risk";
import type { Circle, CircleView, Payment, Role, Warning, WarningSource } from "./types";

const PAIR_TTL = 10 * 60_000;
/** Checks during one phone call update one warning instead of piling up. */
const SAME_CALL = 10 * 60_000;
const MAX_WARNINGS = 50;
const MAX_PAYMENTS = 500;
// No 0/O or 1/I/L, so a code can be read out over the phone.
const CODE_CHARS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export const newToken = () => randomBytes(32).toString("hex");
export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex");

export function newCircle(protectedName: string): { circle: Circle; token: string } {
  const token = newToken();
  return { token, circle: { id: randomUUID(), protectedName, protectedTokenHash: hashToken(token), warnings: [], payments: [] } };
}

export function roleOf(c: Circle, tokenHash: string): Role | null {
  if (c.protectedTokenHash === tokenHash) return "protected";
  if (c.guardianTokenHash === tokenHash) return "guardian";
  if (c.deviceTokenHash === tokenHash) return "device";
  return null;
}

export function requireRole(role: Role, allowed: Role, message: string): void {
  if (role !== allowed) throw new AppError(403, message);
}

export function createPairCode(c: Circle, role: Role, forRole: "guardian" | "device", now: number) {
  requireRole(role, "protected", "Only the protected person can create a code.");
  // A scammer on the phone could coach someone into swapping their family member for "an officer".
  if (forRole === "guardian" && c.guardianTokenHash) throw new AppError(409, "A family member is already linked.");
  const code = Array.from({ length: 8 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join("");
  c.pair = { code, role: forRole, expiresAt: now + PAIR_TTL };
  return c.pair;
}

export const normaliseCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");

export function redeemPairCode(circles: Circle[], rawCode: string, name: string, now: number) {
  const code = normaliseCode(rawCode);
  const c = circles.find((x) => x.pair?.code === code);
  if (!c?.pair || c.pair.expiresAt <= now) throw new AppError(404, "That code is wrong or has expired. Ask for a new one.");
  const { role } = c.pair;
  const token = newToken();
  delete c.pair; // single use
  if (role === "guardian") {
    c.guardianTokenHash = hashToken(token);
    c.guardianName = name;
  } else c.deviceTokenHash = hashToken(token);
  return { token, role, circle: c };
}

export function addWarning(c: Circle, v: { score: number; level: Level; signals: { id: SignalId; label?: string }[] }, source: WarningSource, now: number): Warning | null {
  if (v.level === "low") return null;
  const signals = v.signals.map((s) => ({ id: s.id, label: s.label ?? s.id }));
  const prev = c.warnings[0];
  if (source === "call" && prev?.source === "call" && now - prev.at < SAME_CALL) {
    if (v.score > prev.score) Object.assign(prev, { score: v.score, level: v.level });
    for (const s of signals) if (!prev.signals.some((x) => x.label === s.label)) prev.signals.push(s);
    return prev;
  }
  const w: Warning = { id: randomUUID(), at: now, score: v.score, level: v.level, source, signals };
  c.warnings = [w, ...c.warnings].slice(0, MAX_WARNINGS);
  return w;
}

export function pay(c: Circle, role: Role, attempt: PaymentAttempt, now: number): Payment {
  requireRole(role, "protected", "Only the protected person can make a payment.");
  const { hold, ...screening } = screenPayment(attempt, c.payments, c.warnings, now, c.trusted);
  // Everyday payments skip the agent. Anything else waits while it looks.
  const check = hold || (strongestWarning(c.warnings, now) !== null && !isTrusted(attempt, c.trusted));
  const p: Payment = {
    id: randomUUID(),
    ...attempt,
    createdAt: now,
    status: hold ? "held" : check ? "asking" : "sent",
    ...screening,
    ...(check ? { agent: newReport(hold) } : {}),
    ...(hold ? { releaseAt: releaseTime(now, !!c.guardianTokenHash) } : {}),
  };
  c.payments = [p, ...c.payments].slice(0, MAX_PAYMENTS);
  return p;
}

export type Decision = "approve" | "block" | "cancel" | "release";

export function decide(c: Circle, role: Role, action: Decision, paymentId: string, now: number): Payment {
  if (action === "approve" || action === "block") requireRole(role, "guardian", "Only the family member can approve or block a payment.");
  else requireRole(role, "protected", "Only the protected person can cancel or release a payment.");
  const p = c.payments.find((x) => x.id === paymentId);
  if (!p) throw new AppError(404, "Payment not found.");
  const open = p.status === "held" || (p.status === "asking" && action === "cancel");
  if (!open) throw new AppError(409, p.status === "asking" ? "Please answer the question first." : `This payment was already ${p.status}.`);
  if (action === "release" && now < (p.releaseAt ?? Infinity)) throw new AppError(409, "This payment can't be released yet.");
  p.status = ({ approve: "approved", block: "blocked", cancel: "cancelled", release: "sent" } as const)[action];
  p.decidedAt = now;
  return p;
}

const MAX_TRUSTED = 50;
export const MAX_TRUST_LIMIT = 10_000;

/** Family only: a scammer on the phone could coach the protected person into this. Only for a payment family just approved. */
export function trustPayee(c: Circle, role: Role, paymentId: string, limit: number): void {
  requireRole(role, "guardian", "Only the family member can trust a payee.");
  const p = c.payments.find((x) => x.id === paymentId);
  if (p?.status !== "approved") throw new AppError(409, "You can only trust someone after approving a payment to them.");
  if (!Number.isFinite(limit) || limit < 1 || limit > MAX_TRUST_LIMIT) throw new AppError(400, "Please choose a limit between Rs 1 and Rs 10,000.");
  const upiId = p.upiId.toLowerCase();
  c.trusted = [{ upiId, payee: p.payee, limit: Math.floor(limit) }, ...(c.trusted ?? []).filter((x) => x.upiId !== upiId)].slice(0, MAX_TRUSTED);
}

export function untrustPayee(c: Circle, role: Role, upiId: string): void {
  requireRole(role, "guardian", "Only the family member can change this.");
  c.trusted = (c.trusted ?? []).filter((x) => x.upiId !== upiId.toLowerCase());
}

export function clearWarning(c: Circle, role: Role, warningId: string): void {
  requireRole(role, "guardian", "Only the family member can clear a warning.");
  const before = c.warnings.length;
  c.warnings = c.warnings.filter((w) => w.id !== warningId);
  if (c.warnings.length === before) throw new AppError(404, "Warning not found.");
}

export function viewFor(c: Circle, role: Role, now: number, aiEnabled: boolean): CircleView {
  const active = strongestWarning(c.warnings, now);
  return {
    role,
    now,
    aiEnabled,
    protectedName: c.protectedName,
    guardianName: c.guardianName ?? null,
    activeWarningId: active?.id ?? null,
    warnings: role === "device" ? (active ? [active] : []) : c.warnings,
    trusted: role === "guardian" ? (c.trusted ?? []) : [],
    // The guardian sees payments Holdline paused, not everyday spending.
    payments: role === "protected" ? c.payments : role === "guardian" ? c.payments.filter((p) => p.releaseAt !== undefined) : [],
  };
}
