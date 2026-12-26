// One JSON file, one process. Kept on globalThis so every route (and dev reload) shares it.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Circle } from "./types";

interface Db {
  circles: Circle[];
}

const g = globalThis as typeof globalThis & { __holdline?: Db };
const inMemory = () => process.env.HOLDLINE_MEMORY === "1";
const file = () => path.join(process.cwd(), "data", "db.json");
const MAX_CIRCLES = 5000;

function load(): Db {
  if (inMemory()) return { circles: [] };
  try {
    return JSON.parse(readFileSync(file(), "utf8")) as Db;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return { circles: [] };
    // Don't silently replace a damaged file with an empty one.
    throw e;
  }
}

export const db = (): Db => (g.__holdline ??= load());

/** Write to a temp file, then rename, so a crash can't leave half a file. */
function save(d: Db): void {
  if (inMemory()) return;
  const f = file();
  mkdirSync(path.dirname(f), { recursive: true });
  writeFileSync(`${f}.tmp`, JSON.stringify(d));
  for (let i = 0; ; i++) {
    try {
      return renameSync(`${f}.tmp`, f);
    } catch (e) {
      // On Windows, antivirus or an indexer can hold the file for a moment.
      if (i >= 5) throw e;
    }
  }
}

/** Synchronous on purpose: no other request can run in the middle of a change. */
export function mutate<T>(fn: (d: Db) => T): T {
  const d = db();
  const result = fn(d);
  if (d.circles.length > MAX_CIRCLES) d.circles.splice(0, d.circles.length - MAX_CIRCLES);
  save(d);
  return result;
}
