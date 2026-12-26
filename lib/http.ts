import { hashToken, roleOf } from "./circle";
import { AppError } from "./errors";
import { db } from "./store";
import type { Circle, Role } from "./types";

const MAX_JSON = 64 * 1024;

/** Wraps a route: AppErrors become clean JSON, anything else a plain 500 with no details. */
export function route(fn: (req: Request) => Promise<unknown>) {
  return async (req: Request): Promise<Response> => {
    try {
      return Response.json(await fn(req), { headers: { "cache-control": "no-store" } });
    } catch (e) {
      if (e instanceof AppError) return Response.json({ error: e.message }, { status: e.status });
      console.error("[api]", e instanceof Error ? e.stack : "unknown error");
      return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}

export function auth(req: Request): { circle: Circle; role: Role } {
  const token = req.headers.get("authorization")?.match(/^Bearer ([0-9a-f]{64})$/)?.[1];
  if (token) {
    const h = hashToken(token);
    for (const circle of db().circles) {
      const role = roleOf(circle, h);
      if (role) return { circle, role };
    }
  }
  throw new AppError(401, "This device isn't linked. Please set it up again.");
}

export async function readJson(req: Request): Promise<Record<string, unknown>> {
  const raw = await req.text();
  if (raw.length > MAX_JSON) throw new AppError(413, "That's too long.");
  try {
    const v: unknown = JSON.parse(raw);
    if (typeof v === "object" && v !== null && !Array.isArray(v)) return v as Record<string, unknown>;
  } catch {
    // fall through
  }
  throw new AppError(400, "The request wasn't valid.");
}

/** A trimmed string of 1 to `max` characters (or empty when `optional`). */
export function str(v: unknown, field: string, max: number, optional = false): string {
  const s = typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "";
  if (!s && !optional) throw new AppError(400, `Please enter ${field}.`);
  if (s.length > max) throw new AppError(400, `Please make ${field} shorter (up to ${max} characters).`);
  return s;
}

export function oneOf<const T extends string>(v: unknown, allowed: readonly T[]): T {
  if (!(allowed as readonly unknown[]).includes(v)) throw new AppError(400, "The request wasn't valid.");
  return v as T;
}
