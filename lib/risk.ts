// Payment risk. Pure functions: no clock, store or network.
//
// The idea behind Holdline: a scam warning follows the person into their next payment, so a
// small, innocent-looking transfer is held when it comes right after a scam call.
import { probOr, scoreRules } from "./detect";
import type { Payment, Trusted, Warning } from "./types";

const HOUR = 3_600_000;

export const HOLD_AT = 50;
export const DEFAULT_USUAL = 1000;
const WARNING_WEIGHT = 0.85;
const FULL_STRENGTH_HOURS = 2;
const EXPIRES_HOURS = 24;
const NEW_PAYEE_WEIGHT = 0.25;
const RELEASE_ALONE = 1 * HOUR;
const RELEASE_GUARDIAN_SILENT = 24 * HOUR;

export interface PaymentAttempt {
  payee: string;
  upiId: string;
  amount: number;
  note: string;
}

export interface Screening {
  hold: boolean;
  risk: number;
  riskWithoutWarning: number;
  reasons: string[];
}

/** 1 for the first 2 hours, then a straight line down to 0 at 24 hours. */
export function decay(ageMs: number): number {
  const h = ageMs / HOUR;
  if (h <= FULL_STRENGTH_HOURS) return 1;
  return Math.max(0, (EXPIRES_HOURS - h) / (EXPIRES_HOURS - FULL_STRENGTH_HOURS));
}

export const warningWeight = (w: Warning, now: number) => WARNING_WEIGHT * (w.score / 100) * decay(now - w.at);

export const activeWarnings = (ws: Warning[], now: number) => ws.filter((w) => decay(now - w.at) > 0);

export function strongestWarning(ws: Warning[], now: number): Warning | null {
  return activeWarnings(ws, now).reduce<Warning | null>((best, w) => (!best || warningWeight(w, now) > warningWeight(best, now) ? w : best), null);
}

/** When the money actually left, or null if it never did. */
function completedAt(p: Payment): number | null {
  return p.status === "sent" || p.status === "approved" ? (p.decidedAt ?? p.createdAt) : null;
}

export function usualAmount(history: Payment[]): number {
  const xs = history.filter((p) => completedAt(p) !== null).map((p) => p.amount).sort((a, b) => a - b);
  if (!xs.length) return DEFAULT_USUAL;
  const m = Math.floor(xs.length / 2);
  return xs.length % 2 ? xs[m]! : (xs[m - 1]! + xs[m]!) / 2;
}

export function agoText(ms: number): string {
  const min = Math.floor(ms / 60_000);
  if (min < 1) return "just now";
  if (min < 60) return `${min} minute${min === 1 ? "" : "s"} ago`;
  const h = Math.floor(min / 60);
  return `${h} hour${h === 1 ? "" : "s"} ago`;
}

const SOURCE_TEXT = { call: "scam call was detected", message: "scam message was found", extension: "scam page was found" } as const;

export const isTrusted = (p: { upiId: string; amount: number }, trusted: Trusted[] = []) => trusted.some((x) => x.upiId.toLowerCase() === p.upiId.toLowerCase() && p.amount <= x.limit);

export function screenPayment(p: PaymentAttempt, history: Payment[], warnings: Warning[], now: number, trusted: Trusted[] = []): Screening {
  const reasons: string[] = [];
  const base: number[] = [];

  // Match on UPI ID, not name: anyone can call themselves "Mum".
  const upi = p.upiId.toLowerCase();
  const paidTimes = history.filter((x) => x.upiId.toLowerCase() === upi).map(completedAt).filter((t): t is number => t !== null);
  const active = activeWarnings(warnings, now);
  const earliest = Math.min(...active.map((w) => w.at));
  const paidBefore = paidTimes.length > 0;
  // Someone first paid during the scam must not become "trusted" by that payment.
  const inLimit = isTrusted(p, trusted);
  const known = inLimit || paidTimes.some((t) => t < earliest);

  const strongest = strongestWarning(warnings, now);
  let warnWeight = 0;
  // Trust lifts only the warning. Scam wording and unusual amounts below still count.
  if (strongest && !inLimit) {
    warnWeight = warningWeight(strongest, now) * (known ? 0.5 : 1);
    reasons.push(`A ${strongest.level === "high" ? "likely" : "possible"} ${SOURCE_TEXT[strongest.source]} ${agoText(now - strongest.at)}.`);
  }

  if (!known) reasons.push(paidBefore ? `${p.payee} was first paid after the scam warning.` : `This is the first payment to ${p.payee}.`);

  const usual = usualAmount(history);
  const ratio = p.amount / usual;
  if (ratio >= 3) {
    base.push(ratio >= 10 ? 0.55 : 0.3);
    reasons.push(`The amount is ${Math.floor(ratio)} times the usual payment.`);
  }

  for (const s of scoreRules(`${p.payee} ${p.note}`).signals) {
    base.push(s.weight);
    reasons.push(`The name or note matches a scam pattern: ${s.label.charAt(0).toLowerCase()}${s.label.slice(1)}.`);
  }

  const pct = (ws: number[]) => Math.round(probOr(ws) * 100);
  const riskWithoutWarning = pct(paidBefore ? base : [...base, NEW_PAYEE_WEIGHT]);
  const risk = pct([...base, ...(known ? [] : [NEW_PAYEE_WEIGHT]), warnWeight]);
  return { hold: risk >= HOLD_AT || (!known && ratio >= 3), risk, riskWithoutWarning, reasons };
}

/** A pause, never a permanent lock: it is the sender's own money. */
export const releaseTime = (now: number, hasGuardian: boolean) => now + (hasGuardian ? RELEASE_GUARDIAN_SILENT : RELEASE_ALONE);
