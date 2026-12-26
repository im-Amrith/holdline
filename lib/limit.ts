// In-memory limits per IP. Enough for one process; resets on restart.
import { AppError } from "./errors";

const g = globalThis as typeof globalThis & { __holdlineHits?: Map<string, number[]> };
const hits: Map<string, number[]> = (g.__holdlineHits ??= new Map());

const recent = (key: string, windowMs: number, now: number) => (hits.get(key) ?? []).filter((t) => now - t < windowMs);

export function checkLimit(key: string, max: number, windowMs: number, now = Date.now()): void {
  if (recent(key, windowMs, now).length >= max) throw new AppError(429, "Too many tries. Please wait a few minutes.");
}

export function record(key: string, windowMs: number, now = Date.now()): void {
  if (hits.size > 10_000) hits.clear();
  hits.set(key, [...recent(key, windowMs, now), now]);
}

export const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";

/** 30 AI calls a minute per IP, shared by text and speech. */
export function limitAi(req: Request): void {
  const k = `ai:${ipOf(req)}`;
  checkLimit(k, 30, 60_000);
  record(k, 60_000);
}
