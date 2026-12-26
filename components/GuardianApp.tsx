"use client";

import { useEffect, useRef, useState } from "react";
import { api, messageOf, useCircle } from "@/lib/client/api";
import { agoText, HOLD_AT } from "@/lib/risk";
import type { Payment } from "@/lib/types";
import { PaymentRow, Problem, rupees, StatusBand } from "./ui";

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
export function GuardianApp({ token, onUnknown, notifications = true }: { token: string; onUnknown: () => void; notifications?: boolean }) {
  const { view, offline, refresh } = useCircle(token, onUnknown);
  const [error, setError] = useState<string | null>(null);
  const [permission, setPermission] = useState<string>(() => (typeof Notification === "undefined" ? "unsupported" : Notification.permission));
  const seen = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!view) return;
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
  }, [view, notifications, permission]);

  if (!view) return <p className="p-5" role="status">{offline ? "Can't reach Holdline. Trying again." : "Opening Holdline"}</p>;

  const act = async (action: "approve" | "block" | "clear-warning", id: string) => {
    setError(null);
    try {
      await api("decide", token, { action, id });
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
        <StatusBand level="medium" title={`${who} needs you`} detail={held.length === 1 ? "One payment is waiting for your answer." : `${held.length} payments are waiting for your answer.`} />
      ) : active ? (
        <StatusBand level={active.level} title={`${who} may be talking to a scammer`} detail={`Warning ${agoText(view.now - active.at)}. Give them a call.`} />
      ) : (
        <StatusBand level="low" title={`All quiet for ${who}`} />
      )}
      <main className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 pb-8">
        {offline && <Problem>Can&apos;t reach Holdline. Trying again.</Problem>}
        <Problem>{error}</Problem>
        <div aria-live="assertive" className="space-y-5 empty:hidden">
          {held.map((p) => <HoldCard key={p.id} p={p} who={who} fromCall={active?.source !== "message"} act={act} />)}
        </div>
        {!held.length && <p>If a payment looks risky, it will wait here for you. Keep this page open.</p>}
        {notifications && permission === "default" && (
          <button className="btn border-calm bg-white" onClick={async () => setPermission(await Notification.requestPermission())}>Notify me about paused payments</button>
        )}
        {view.warnings.length > 0 && (
          <section>
            <h2 className="text-2xl">Scam warnings</h2>
            <ul>
              {view.warnings.map((w) => (
                <li key={w.id} className="space-y-1 border-b border-line py-3">
                  <p className="font-bold">{w.source === "call" ? "Phone call" : w.source === "message" ? "Message" : "Web page"}, {agoText(view.now - w.at)}</p>
                  <ul className="list-disc pl-5">{w.signals.map((s) => <li key={s.label}>{s.label}</li>)}</ul>
                  <button className="min-h-12 font-bold underline" onClick={() => act("clear-warning", w.id)}>It was a false alarm</button>
                </li>
              ))}
            </ul>
            <p className="pt-2 text-base text-soft">You see the tricks that were used, never what was said.</p>
          </section>
        )}
        {past.length > 0 && (
          <section>
            <h2 className="text-2xl">Earlier paused payments</h2>
            <ul>{past.slice(0, 20).map((p) => <PaymentRow key={p.id} p={p} />)}</ul>
          </section>
        )}
      </main>
    </div>
  );
}

function RiskBar({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div>
      <p className="flex items-end justify-between gap-3 leading-tight"><span>{label}</span><strong className="text-3xl leading-none">{value}</strong></p>
      <div className="relative mt-1 h-4 bg-mist">
        <div className={`h-full ${tone}`} style={{ width: `${value}%` }} />
        <div className="absolute -top-1 -bottom-1 w-1 bg-ink" style={{ left: `${HOLD_AT}%` }} />
      </div>
    </div>
  );
}

function HoldCard({ p, who, fromCall, act }: { p: Payment; who: string; fromCall: boolean; act: (a: "approve" | "block", id: string) => Promise<void> }) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  const go = async (a: "approve" | "block") => {
    setBusy(true);
    await act(a, p.id);
    setBusy(false);
  };
  const warned = p.risk !== p.riskWithoutWarning;
  return (
    <article className="space-y-4 rounded-xl border-4 border-ink bg-white p-4">
      <div>
        <h2 className="text-4xl">{rupees(p.amount)}</h2>
        <p className="text-xl break-words">to <strong>{p.payee}</strong> <span className="text-base text-soft">{p.upiId}</span></p>
        {p.note && <p>Note: {p.note}</p>}
      </div>
      <div className="space-y-3">
        {warned && <RiskBar label="Would have looked normal" value={p.riskWithoutWarning} tone="bg-calm" />}
        <RiskBar label={warned ? `With the scam ${fromCall ? "call" : "message"}` : "Risk"} value={p.risk} tone="bg-stop" />
        <p className="text-base text-soft">{p.risk >= HOLD_AT ? `Out of 100. Paused from ${HOLD_AT}.` : "Out of 100. Paused because it is a large first payment."}</p>
      </div>
      <ul className="space-y-1">{p.reasons.map((r) => <li key={r} className="border-l-4 border-ink pl-3">{r}</li>)}</ul>
      {sure ? (
        <div className="space-y-3">
          <p className="text-lg font-bold">Have you spoken to {who} yourself?</p>
          <button className="btn border-ink bg-white" disabled={busy} onClick={() => go("approve")}>Yes, approve and send</button>
          <button className="btn bg-stop text-white" disabled={busy} onClick={() => setSure(false)}>Not yet</button>
        </div>
      ) : (
        <div className="space-y-3">
          <button className="btn bg-stop text-white" disabled={busy} onClick={() => go("block")}>Block</button>
          <button className="btn border-ink bg-white" disabled={busy} onClick={() => setSure(true)}>Approve</button>
        </div>
      )}
    </article>
  );
}
