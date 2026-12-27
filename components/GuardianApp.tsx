"use client";

import { useEffect, useRef, useState } from "react";
import { api, messageOf, useCircle } from "@/lib/client/api";
import { agoText, HOLD_AT } from "@/lib/risk";
import type { CircleView, Payment } from "@/lib/types";
import { ReadAloud, useLang } from "./lang";
import { TabIcon } from "./icons";
import { clock, PaymentRow, Problem, RiskBar, rupees, StatusBand } from "./ui";

/** Two short tones. Silent if the browser hasn't allowed sound yet. */
function chime() {
  try {
    const ctx = new AudioContext();
    [660, 880].forEach((hz, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = hz;
      gain.gain.value = 0.15;
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.25);
      osc.stop(ctx.currentTime + i * 0.25 + 0.2);
    });
    setTimeout(() => void ctx.close(), 1000);
  } catch {
    // Sound is a bonus; the hold is on screen anyway.
  }
}

/** The family member's phone. */
export function GuardianApp({ token, onUnknown, onView, notifications = true }: { token: string; onUnknown: () => void; onView?: (v: CircleView) => void; notifications?: boolean }) {
  const { view, offline, refresh } = useCircle(token, onUnknown);
  const { t, say } = useLang();
  const [error, setError] = useState<string | null>(null);
  const [permission, setPermission] = useState<string>(() => (typeof Notification === "undefined" ? "unsupported" : Notification.permission));
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!view) return;
    onView?.(view);
    const held = view.payments.filter((p) => p.status === "held");
    const fresh = held.filter((p) => !seen.current?.has(p.id));
    seen.current = new Set([...(seen.current ?? []), ...held.map((p) => p.id)]);
    if (!fresh.length) return;
    chime();
    if (notifications && permission === "granted") {
      try {
        new Notification(`${view.protectedName}'s payment is paused`, { body: `${rupees(fresh[0]!.amount)} to ${fresh[0]!.payee}. Open Holdline to check it.`, tag: fresh[0]!.id });
      } catch {
        // Android Chrome only allows these from a service worker.
      }
    }
  }, [view, onView, notifications, permission]);

  if (!view) return <p className="p-5" role="status">{t(offline ? "Can't reach Holdline. Trying again." : "Opening Holdline")}</p>;

  const act = async (action: "approve" | "block" | "clear-warning" | "trust" | "untrust", id: string, limit?: number) => {
    setError(null);
    try {
      await api("decide", token, { action, id, limit });
    } catch (e) {
      setError(messageOf(e));
    }
    await refresh();
  };

  const held = view.payments.filter((p) => p.status === "held");
  const past = view.payments.filter((p) => p.status !== "held");
  const active = view.warnings.find((w) => w.id === view.activeWarningId);
  const who = view.protectedName;
  return (
    <div className="flex h-full flex-col overflow-hidden bg-mist">
      {held.length ? (
        <StatusBand level="medium" title={t("{name} needs you", { name: who })} detail={t(held.length === 1 ? "One payment is waiting for your answer." : "{n} payments are waiting for your answer.", { n: held.length })} />
      ) : active ? (
        <StatusBand level={active.level} title={t("{name} may be talking to a scammer", { name: who })} detail={t("Warning {ago}. Give them a call.", { ago: say(agoText(view.now - active.at)) })} />
      ) : (
        <StatusBand level="low" title={t("All quiet for {name}", { name: who })} />
      )}
      <main className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 pt-5 pb-8">
        {offline && <Problem>{t("Can't reach Holdline. Trying again.")}</Problem>}
        <Problem>{error}</Problem>
        <div aria-live="assertive" className="space-y-5 empty:hidden">
          {held.map((p) => <HoldCard key={p.id} p={p} who={who} fromCall={active?.source !== "message"} act={act} />)}
        </div>
        {!held.length && <div className="card p-5"><h2 className="text-3xl">{t("Nothing to decide right now")}</h2><p className="mt-2">{t("If a payment looks risky, it will wait here for you. Keep this page open.")}</p></div>}
        {notifications && permission === "default" && (
          <button className="btn border-calm bg-white" onClick={async () => setPermission(await Notification.requestPermission())}>{t("Notify me about paused payments")}</button>
        )}
        {view.warnings.length > 0 && (
          <section>
            <h2 className="text-2xl">{t("Scam warnings")}</h2>
            <ul className="card mt-3 px-4">
              {view.warnings.map((w) => (
                <li key={w.id} className="space-y-1 border-b border-line/60 py-3 last:border-0">
                  <p className="font-bold">{t(w.source === "call" ? "Phone call, {ago}" : "Message, {ago}", { ago: say(agoText(view.now - w.at)) })}</p>
                  <ul className="list-disc pl-5">{w.signals.map((s) => <li key={s.label}>{t(s.label)}</li>)}</ul>
                  <button className="min-h-12 font-bold underline" onClick={() => act("clear-warning", w.id)}>{t("It was a false alarm")}</button>
                </li>
              ))}
            </ul>
            <p className="pt-2 text-base text-soft">{t("You see the tricks that were used, never what was said.")}</p>
          </section>
        )}
        {view.trusted.length > 0 && (
          <section>
            <h2 className="text-2xl">{t("People you trust")}</h2>
            <ul className="card mt-3 px-4">
              {view.trusted.map((x) => (
                <li key={x.upiId} className="border-b border-line/60 py-3 last:border-0">
                  <p className="font-bold">{x.payee}, {t("up to {amount}", { amount: rupees(x.limit) })}</p>
                  <button className="min-h-12 font-bold underline" onClick={() => act("untrust", x.upiId)}>{t("Stop trusting")}</button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {past.length > 0 && (
          <section>
            <h2 className="text-2xl">{t("Earlier paused payments")}</h2>
            <ul className="card mt-3 overflow-hidden">{past.slice(0, 20).map((p) => <PaymentRow key={p.id} p={p} />)}</ul>
          </section>
        )}
      </main>
    </div>
  );
}

function HoldCard({ p, who, fromCall, act }: { p: Payment; who: string; fromCall: boolean; act: (a: "approve" | "block" | "trust", id: string, limit?: number) => Promise<void> }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const [trust, setTrust] = useState(false);
  const go = async (a: "approve" | "block") => {
    setBusy(true);
    await act(a, p.id);
    if (a === "approve" && trust) await act("trust", p.id, p.amount);
    setBusy(false);
  };
  const { t, say, bi } = useLang();
  const warned = p.risk !== p.riskWithoutWarning;
  const a = p.agent;
  const askLabel = t("Ask {name}", { name: who });
  return (
    <article className="card pop space-y-4 p-5">
      <div>
        <h2 className="text-5xl tracking-tight">{rupees(p.amount)}</h2>
        <p className="mt-1 text-xl break-words">{t("to")} <strong>{p.payee}</strong> <span className="text-base text-soft">{p.upiId}</span></p>
        {p.note && <p>{t("Note: {note}", { note: p.note })}</p>}
      </div>
      {a?.briefing && a.askThem && (
        <section className="space-y-3 rounded-2xl bg-caution/30 p-4" aria-live="polite">
          <p className="text-xl leading-snug font-bold">{bi(a.briefing)}</p>
          <p className="rounded-xl bg-white px-3.5 py-2.5 text-lg leading-snug"><strong className="block text-base text-soft">{askLabel}</strong>{bi(a.askThem)}</p>
          <ReadAloud text={`${bi(a.briefing)} ${askLabel}: ${bi(a.askThem)}`} />
        </section>
      )}
      {sure ? (
        <div className="space-y-3">
          <p className="text-lg font-bold">{t("Have you spoken to {name} yourself?", { name: who })}</p>
          {p.amount <= 10_000 && (
            <label className="flex min-h-12 items-start gap-3 rounded-xl bg-mist p-3">
              <input type="checkbox" className="mt-1 size-6 shrink-0 accent-calm" checked={trust} onChange={(e) => setTrust(e.target.checked)} />
              <span>{t("Don't pause {name} for a warning again, up to {amount}", { name: p.payee, amount: rupees(p.amount) })}</span>
            </label>
          )}
          <button className="btn border-ink bg-white" disabled={busy} onClick={() => go("approve")}>{t("Yes, approve and send")}</button>
          <button className="btn bg-stop text-white" disabled={busy} onClick={() => setSure(false)}>{t("Not yet")}</button>
        </div>
      ) : (
        <div className="space-y-3">
          <button className="btn min-h-16 bg-stop text-white" data-demo="block" disabled={busy} onClick={() => go("block")}>{t("Block")}</button>
          <button className="btn border-ink bg-white" disabled={busy} onClick={() => setSure(true)}>{t("Approve")}</button>
          <p className="text-center font-bold">{t("AI can't approve payments. Only you can.")}</p>
        </div>
      )}
      {a && (
        <section className="border-t-2 border-line pt-4">
          <h3 className="flex items-center gap-2 text-xl"><TabIcon id="agent" className="size-7 shrink-0 text-calm" />{t("What the Guardian Agent did")}</h3>
          <p className="mt-2 w-fit rounded-full bg-mist px-3 py-1 text-base font-bold">{t(a.running ? "Still checking" : a.engine === "ai" ? "Chosen by AI" : "Built-in rules")}</p>
          <ol className="mt-3 space-y-3 border-l-4 border-calm/25 pl-4" aria-live="polite">
            {a.steps.map((s, i) => <li key={i} className="pop text-lg leading-snug"><time className="block text-base font-bold text-soft">{clock(s.at)}</time>{bi(s.text)}</li>)}
          </ol>
          {a.question && !a.question.answer && <p className="mt-3 font-bold">{t("Waiting for {name} to answer.", { name: who })}</p>}
        </section>
      )}
      <section className="space-y-3 border-t-2 border-line pt-4">
        <h3 className="text-xl">{t("Why it was paused")}</h3>
        {warned && <RiskBar label={t("Would have looked normal")} value={p.riskWithoutWarning} tone="bg-calm" />}
        <RiskBar label={t(warned ? (fromCall ? "With the scam call" : "With the scam message") : "Risk")} value={p.risk} tone="bg-stop" />
        <p className="text-base text-soft">{t(p.risk >= HOLD_AT ? "Out of 100. Paused from {n}." : a && !a.rulesHold ? "Out of 100. The number was low. The answer to the agent's question paused it." : "Out of 100. Paused because it is a large first payment.", { n: HOLD_AT })}</p>
        <ul className="space-y-1">{p.reasons.map((r) => <li key={r} className="rounded-xl bg-mist px-3.5 py-2">{say(r)}</li>)}</ul>
      </section>
    </article>
  );
}
