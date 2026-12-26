"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { Level } from "@/lib/detect";
import { HOLD_AT } from "@/lib/risk";
import type { Payment } from "@/lib/types";
import { StateIcon } from "./icons";

export const rupees = (n: number) => `Rs ${n.toLocaleString("en-IN")}`;
export const clock = (t: number) => new Date(t).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

export const TONE: Record<Level, string> = { low: "bg-calm text-white", medium: "bg-caution text-ink", high: "bg-stop text-white" };

/** The band at the top of both phones: one glance says how things stand. */
export function StatusBand({ level, title, detail }: { level: Level; title: string; detail?: string }) {
  return (
    <header role="status" className={`transition-colors duration-500 flex items-center gap-3 px-4 py-3 ${TONE[level]}`}>
      <StateIcon level={level} />
      <div>
        <p className="text-xl leading-tight font-bold">{title}</p>
        {detail && <p className="text-base leading-snug">{detail}</p>}
      </div>
    </header>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return children ? (
    <p role="alert" className="border-l-8 border-stop bg-white px-3 py-2 font-bold">
      {children}
    </p>
  ) : null;
}

/** Covers the phone (not the whole page, so both phones work on /demo) and takes focus. */
export function FullScreen({ tone, label, children }: { tone: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <div ref={ref} tabIndex={-1} role="alertdialog" aria-label={label} className={`absolute inset-0 z-20 flex flex-col overflow-y-auto p-5 outline-none *:shrink-0 ${tone}`}>
      {children}
    </div>
  );
}

export const STATUS_TEXT: Record<Payment["status"], string> = { sent: "Sent", held: "Paused", approved: "Approved and sent", blocked: "Blocked", cancelled: "Cancelled" };

export function PaymentRow({ p, onOpen }: { p: Payment; onOpen?: () => void }) {
  const level: Level = p.status === "held" ? "medium" : p.status === "blocked" ? "high" : "low";
  const body = (
    <>
      <span className="min-w-0">
        <span className="block truncate font-bold">{p.payee}</span>
        <span className="flex items-center gap-1.5 text-base">
          <StateIcon level={level} className="size-5 shrink-0" />
          {STATUS_TEXT[p.status]}, {clock(p.decidedAt ?? p.createdAt)}
        </span>
      </span>
      <span className="shrink-0 font-bold">{rupees(p.amount)}</span>
    </>
  );
  const cls = "flex min-h-14 w-full items-center justify-between gap-3 py-2 text-left";
  return <li className="border-b border-line">{onOpen ? <button className={cls} onClick={onOpen}>{body}</button> : <div className={cls}>{body}</div>}</li>;
}

export function RiskBar({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div>
      <p className="flex items-end justify-between gap-3 leading-tight"><span>{label}</span><strong className="text-3xl leading-none">{value}</strong></p>
      <div className="relative mt-1 h-4 bg-mist">
        <div className={`grow-in h-full ${tone}`} style={{ width: `${value}%` }} />
        <div className="absolute -top-1 -bottom-1 w-1 bg-ink" style={{ left: `${HOLD_AT}%` }} />
      </div>
    </div>
  );
}
