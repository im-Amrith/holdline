"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type { Level, SignalId } from "@/lib/detect";
import type { CircleView } from "@/lib/types";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export interface CheckReply {
  score: number;
  level: Level;
  signals: { id: SignalId; label: string; why: string }[];
  explanation: string;
  advice: string;
  engine: "rules" | "rules+ai" | "answers";
  hidden: string | null;
  aiNote: string | null;
  warningId: string | null;
  /** The one-line warning. Only sent for yes/no answers. */
  warning?: string | null;
}

export async function api<T>(path: string, token: string | null, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: token ? { authorization: `Bearer ${token}` } : {},
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "Can't reach Holdline. Check your internet and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error ?? "Something went wrong. Please try again.");
  return data as T;
}

export const messageOf = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Please try again.");

/** Polls every 2 s. Keeps the last view if the connection drops. */
export function useCircle(token: string, onUnknown: () => void) {
  const [view, setView] = useState<CircleView | null>(null);
  const [offline, setOffline] = useState(false);
  const gone = useRef(onUnknown);
  useEffect(() => {
    gone.current = onUnknown;
  });

  const refresh = useCallback(async () => {
    try {
      setView(await api<CircleView>("state", token));
      setOffline(false);
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) gone.current();
      else setOffline(true);
    }
  }, [token]);

  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const loop = async () => {
      await refresh();
      if (!stop) timer = setTimeout(loop, 2000);
    };
    void loop();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [refresh]);

  return { view, offline, refresh };
}

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener("storage", fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", fn);
  };
};

/** A localStorage value. `undefined` until the browser has loaded it. */
export function useSaved(key: string) {
  const value = useSyncExternalStore<string | null | undefined>(subscribe, () => localStorage.getItem(key), () => undefined);
  const save = useCallback(
    (v: string | null) => {
      if (v === null) localStorage.removeItem(key);
      else localStorage.setItem(key, v);
      listeners.forEach((fn) => fn());
    },
    [key],
  );
  return [value, save] as const;
}
