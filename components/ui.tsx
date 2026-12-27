"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { Level } from "@/lib/detect";
import { HOLD_AT } from "@/lib/risk";
import type { Payment } from "@/lib/types";
import { StateIcon } from "./icons";
import { LangSwitch, useLang } from "./lang";

export const rupees = (n: number) => `Rs ${n.toLocaleString("en-IN")}`;
export const clock = (t: number) => new Date(t).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

export const TONE: Record<Level, string> = { low: "bg-calm text-white", medium: "bg-caution text-ink", high: "bg-stop text-white" };

const TONE_NAME = { low: "calm", medium: "caution", high: "stop" } as const;

/** The band at the top of both phones: one glance says how things stand. */
export function StatusBand({ level, title, detail }: { level: Level; title: string; detail?: string }) {
  return (
    <header role="status" data-tone={TONE_NAME[level]} className={`relative z-10 flex items-center gap-3 rounded-b-[1.6rem] px-5 pt-[calc(var(--safe-top)+0.75rem)] pb-4 shadow-[0_0.8rem_1.4rem_-1rem_rgb(5_13_10/0.6)] ${TONE[level]}`}>
      <StateIcon level={level} />
      <div>
        <p className="text-xl leading-tight font-bold">{title}</p>
        {detail && <p className="text-base leading-snug">{detail}</p>}
      </div>
      <LangSwitch />
    </header>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return children ? (
    <p role="alert" className="card border-l-8 border-stop px-3 py-2 font-bold text-ink">
      {children}
    </p>
  ) : null;
}

/** Covers the phone (not the whole page, so both phones work on /demo) and takes focus. */
export function FullScreen({ tone, label, children }: { tone: Level; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <div ref={ref} tabIndex={-1} role="alertdialog" aria-label={label} data-tone={TONE_NAME[tone]} className={`takeover absolute inset-0 z-20 flex flex-col overflow-y-auto p-6 pt-[calc(var(--safe-top)+1.25rem)] outline-none *:shrink-0 ${TONE[tone]}`}>
      {children}
    </div>
  );
}

export const STATUS_TEXT: Record<Payment["status"], string> = { asking: "Needs your answer", sent: "Sent", held: "Paused", approved: "Approved and sent", blocked: "Blocked", cancelled: "Cancelled" };

export function PaymentRow({ p, onOpen }: { p: Payment; onOpen?: () => void }) {
  const { t } = useLang();
  const level: Level = p.status === "held" || p.status === "asking" ? "medium" : p.status === "blocked" ? "high" : "low";
  const body = (
    <>
      <Avatar name={p.payee} />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-bold">{p.payee}</span>
        <span className="flex items-center gap-1.5 text-base">
          <StateIcon level={level} className="size-5 shrink-0" />
          {t(STATUS_TEXT[p.status])}, {clock(p.decidedAt ?? p.createdAt)}
        </span>
      </span>
      <span className="shrink-0 font-bold">{rupees(p.amount)}</span>
    </>
  );
  const cls = "flex min-h-16 w-full items-center justify-between gap-3 px-4 py-2.5 text-left";
  return <li className="border-b border-line/60 last:border-0">{onOpen ? <button className={cls} onClick={onOpen}>{body}</button> : <div className={cls}>{body}</div>}</li>;
}

export function RiskBar({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div>
      <p className="flex items-end justify-between gap-3 leading-tight"><span>{label}</span><strong className="text-3xl leading-none">{value}</strong></p>
      <div className="relative mt-1.5 h-4 rounded-full bg-[#dfe8e4] shadow-[inset_0_1px_3px_rgb(19_35_30/0.25)]">
        <div data-tone={tone === "bg-calm" ? "calm" : "stop"} className={`grow-in h-full rounded-full ${tone}`} style={{ width: `${value}%` }} />
        <div className="absolute -top-1 -bottom-1 w-1 rounded bg-ink" style={{ left: `${HOLD_AT}%` }} />
      </div>
    </div>
  );
}

export const Avatar = ({ name, className = "size-11 text-lg" }: { name: string; className?: string }) => (
  <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-linear-to-br from-[#d5e5de] to-[#a9c4b8] font-bold text-calm ${className}`}>{name.charAt(0).toUpperCase()}</span>
);

const GAUGE = { low: "#12926f", medium: "#f0a800", high: "#c91f28" };

/** Scam signs from 0 to 100, drawn as a dial. */
export function Gauge({ value, level }: { value: number; level: Level }) {
  const { t } = useLang();
  const arc = "M18 104a82 82 0 0 1 164 0";
  return (
    <div className="relative mx-auto w-full max-w-[13.5rem]">
      <svg viewBox="0 0 200 114" aria-hidden="true" fill="none" strokeWidth="17" strokeLinecap="round" className="w-full">
        <path d={arc} stroke="#d3dfd9" />
        {value > 0 && <path d={arc} pathLength={100} strokeDasharray={`${value} 200`} style={{ stroke: GAUGE[level], transition: "stroke-dasharray 800ms cubic-bezier(.2,.8,.3,1), stroke 500ms" }} />}
      </svg>
      <p className="absolute inset-x-0 bottom-0 text-center"><strong className="block text-6xl leading-none tabular-nums">{value}</strong><span className="text-base font-bold">{t("Scam signs")}</span></p>
    </div>
  );
}
