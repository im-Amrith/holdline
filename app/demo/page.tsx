"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { GuardianApp } from "@/components/GuardianApp";
import { ProtectedApp } from "@/components/ProtectedApp";
import { Device } from "@/components/Stage";
import { Logo } from "@/components/icons";
import { Problem } from "@/components/ui";
import { api, messageOf } from "@/lib/client/api";
import type { CircleView } from "@/lib/types";

const EXAMPLES = [
  { payee: "R Kumar", upiId: "rkumar@okaxis", amount: "1500", note: "family" },
  { payee: "S Mehta", upiId: "smehta@okhdfcbank", amount: "1500", note: "family" },
];
const STEPS = [
  { do: "On Asha's phone, send Rs 1,500 to R Kumar", done: "Rs 1,500 to R Kumar went straight through" },
  { do: "Open Call and play the sample scam call", done: "The scam call left a warning" },
  { do: "Hang up, then send Rs 1,500 to S Mehta", done: "The same amount was paused" },
  { do: "On Meera's phone, block it", done: "Meera decided" },
];

/** How far the story has got, read from the real state. */
function progress(v: CircleView | null): number {
  if (!v) return 0;
  const paused = v.payments.filter((p) => p.releaseAt !== undefined);
  if (paused.length) return paused.some((p) => p.status === "held") ? 3 : 4;
  // The first hint of a scam already shares a warning, but the call is still going on.
  if (v.warnings.some((w) => w.level === "high")) return 2;
  return v.payments.length ? 1 : 0;
}

/** Both phones on one screen: same components and API as /app and /family, with a fresh circle. */
export default function DemoPage() {
  const [tokens, setTokens] = useState<{ asha: string; meera: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<CircleView | null>(null);
  const [showing, setShowing] = useState<"asha" | "meera">("asha");

  const start = useCallback(async (isStale: () => boolean = () => false) => {
    setTokens(null);
    setView(null);
    setError(null);
    setShowing("asha");
    try {
      const { token: asha } = await api<{ token: string }>("circle", null, { name: "Asha" });
      const { code } = await api<{ code: string }>("pair", asha, { create: "guardian" });
      const { token: meera } = await api<{ token: string }>("pair", null, { code, name: "Meera" });
      if (!isStale()) setTokens({ asha, meera });
    } catch (e) {
      if (!isStale()) setError(messageOf(e));
    }
  }, []);
  useEffect(() => {
    let stale = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void start(() => stale);
    return () => {
      stale = true;
    };
  }, [start]);

  const step = progress(view);
  const held = !!view?.payments.some((p) => p.status === "held");
  const link = held ? "Payment waiting for Meera" : step === 4 ? "Meera's answer sent back" : view?.activeWarningId ? "Warning shared, not the words" : "Linked and quiet";

  return (
    <main className="room flex h-dvh flex-col overflow-hidden xl:grid xl:grid-cols-[auto_minmax(0,27rem)_auto] xl:items-center xl:justify-center xl:gap-10 xl:px-4">
      <div className="relative z-10 order-1 flex flex-col gap-2 px-4 py-2 xl:order-2 xl:gap-7 xl:p-0">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="rounded-lg py-1"><Logo /></Link>
          <button className="btn w-auto border-white/50 bg-white/5" onClick={() => start()}>Reset</button>
        </div>
        <Problem>{error}</Problem>

        <div className="hidden xl:block" role="status">
          <p className="flex justify-between text-lg font-bold"><span>Asha</span><span>Meera, her daughter</span></p>
          <div className={`wire relative my-3 h-2 rounded-full transition-colors duration-500 ${held ? "text-[#ff4650]" : view?.activeWarningId ? "text-caution" : "text-mint"}`}>
            {view?.activeWarningId && <span key={`${step}${link}`} className={`signal absolute -top-2.5 size-7 rounded-full bg-white shadow-[0_0_1.6rem_0.5rem_currentColor] ${step === 4 ? "signal-back" : ""}`} />}
          </div>
          <p className="text-center text-xl font-bold">{link}</p>
        </div>

        <ol className="hidden space-y-2 xl:block">
          {STEPS.map((s, i) => (
            <li key={s.do} aria-current={i === step ? "step" : undefined} className={`flex items-center gap-4 rounded-2xl px-4 py-3 text-xl leading-snug transition-colors duration-500 ${i === step ? "bg-white font-bold text-ink shadow-[0_1rem_2rem_-1rem_black]" : i < step ? "text-mint" : "text-fog"}`}>
              <span className={`grid size-9 shrink-0 place-items-center rounded-full border-2 text-lg font-bold ${i === step ? "border-caution bg-caution" : "border-current"}`}>{i < step ? <><span aria-hidden="true">✓</span><span className="sr-only">Done</span></> : i + 1}</span>
              {i < step ? (i === 0 && !view?.payments.some((p) => p.status === "sent") ? "Skipped the first payment" : s.done) : s.do}
            </li>
          ))}
        </ol>
        <p className="hidden text-base text-fog xl:block">Both phones use the real app. Only the money is simulated.</p>

        <p className="leading-snug font-bold xl:hidden" role="status">{step < 4 ? STEPS[step]!.do : "Done. Tap Reset to run it again."}</p>
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-white/10 p-1 xl:hidden">
          {(["asha", "meera"] as const).map((k) => (
            <button key={k} aria-pressed={showing === k} onClick={() => setShowing(k)} className="min-h-12 rounded-xl font-bold transition-colors aria-pressed:bg-white aria-pressed:text-ink">
              {k === "asha" ? "Asha's phone" : held ? "Meera (1 new)" : "Meera's phone"}
            </button>
          ))}
        </div>
      </div>
      {tokens && (
        <>
          <div key={tokens.asha} className={`order-2 min-h-0 flex-1 justify-center max-lg:overflow-hidden max-lg:rounded-t-[1.6rem] xl:order-1 xl:block ${showing === "asha" ? "lg:flex" : "hidden"}`}>
            <Device label="Asha's phone"><ProtectedApp token={tokens.asha} onUnknown={() => void start()} onView={setView} examples={EXAMPLES} startTab="pay" /></Device>
          </div>
          <div key={tokens.meera} className={`order-3 min-h-0 flex-1 justify-center max-lg:overflow-hidden max-lg:rounded-t-[1.6rem] xl:block ${showing === "meera" ? "lg:flex" : "hidden"}`}>
            <Device label="Meera's phone"><GuardianApp token={tokens.meera} onUnknown={() => void start()} notifications={false} /></Device>
          </div>
        </>
      )}
    </main>
  );
}
