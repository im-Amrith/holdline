"use client";

import { useState } from "react";
import { api, messageOf } from "@/lib/client/api";
import type { Answer, CircleView, Payment } from "@/lib/types";
import { Barrier } from "./Barrier";
import { StateIcon } from "./icons";
import { ReadAloud, useLang } from "./lang";
import { QUESTIONS } from "@/lib/questions";
import { Avatar, clock, FullScreen, PaymentRow, Problem, rupees } from "./ui";

export interface Example { payee: string; upiId: string; amount: string; note: string }
const EMPTY: Example = { payee: "", upiId: "", amount: "", note: "" };
const FIELDS = [
  { id: "payee", label: "Who are you paying?", max: 60 },
  { id: "upiId", label: "Their UPI ID", max: 130, placeholder: "name@bank" },
  { id: "amount", label: "Amount in rupees", max: 10, inputMode: "decimal" },
  { id: "note", label: "Note (optional)", max: 100 },
] as const;

export function PayTab({ token, view, refresh, examples = [], onHelp }: { onHelp: (paymentId: string) => void; token: string; view: CircleView; refresh: () => void; examples?: Example[] }) {
  const { t } = useLang();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Payment | null>(null);
  // The polled copy is newer once it exists, so a family decision shows up by itself.
  const shown = open && (view.payments.find((p) => p.id === open.id && (open.status === "held" || open.status === "asking" || p.status !== "held")) ?? open);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      setOpen((await api<{ payment: Payment }>("pay", token, { ...form, amount: Number(form.amount.replace(/,/g, "")) })).payment);
      setForm(EMPTY);
      refresh();
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy(false);
  };

  if (shown) return <PaymentScreen p={shown} token={token} view={view} onChange={(p) => { setOpen(p); refresh(); }} onClose={() => setOpen(null)} onHelp={() => onHelp(shown.id)} />;

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-3">
        <h2 className="text-3xl">{t("Send money")}</h2>
        <p className="text-base text-soft">{t("Demo wallet. No real money moves.")}</p>
        {examples.map((x, i) => (
          <button key={x.payee} data-demo={`fill-${i}`} type="button" className="card flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left transition-transform active:scale-[0.98]" onClick={() => setForm(x)}>
            <Avatar name={x.payee} />
            <span className="flex-1 font-bold">{t("Fill in {name}", { name: x.payee })}</span>
            <span className="font-bold">{rupees(Number(x.amount))}</span>
          </button>
        ))}
        {FIELDS.map((f) => (
          <label key={f.id} className="block font-bold">
            {t(f.label)}
            <input className="field mt-1 font-normal" name={f.id} required={f.id !== "note"} maxLength={f.max} autoComplete="off" autoCapitalize={f.id === "upiId" ? "none" : undefined}
              inputMode={"inputMode" in f ? f.inputMode : undefined} placeholder={"placeholder" in f ? f.placeholder : undefined} value={form[f.id]} onChange={(e) => setForm({ ...form, [f.id]: e.target.value })} />
          </label>
        ))}
        <Problem>{error}</Problem>
        <button className="btn min-h-16 bg-calm text-white" data-demo="send" disabled={busy}>{t(busy ? (view.activeWarningId ? "The Guardian Agent is checking" : "Checking") : "Send money")}</button>
      </form>
      {view.payments.length > 0 && (
        <section>
          <h2 className="text-2xl">{t("Your payments")}</h2>
          <ul className="card mt-3 overflow-hidden">{view.payments.slice(0, 20).map((p) => <PaymentRow key={p.id} p={p} onOpen={() => setOpen(p)} />)}</ul>
        </section>
      )}
    </div>
  );
}

function PaymentScreen({ p, token, view, onChange, onClose, onHelp }: { onHelp: () => void; p: Payment; token: string; view: CircleView; onChange: (p: Payment) => void; onClose: () => void }) {
  const { t, say, bi } = useLang();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const family = view.guardianName ?? t("Your family member");
  const act = async (action: "cancel" | "release") => {
    setError(null);
    try {
      onChange((await api<{ payment: Payment }>("decide", token, { action, id: p.id })).payment);
    } catch (e) {
      setError(messageOf(e));
    }
  };

  const answer = async (a: Answer) => {
    setBusy(true);
    setError(null);
    try {
      onChange((await api<{ payment: Payment }>("answer", token, { id: p.id, answer: a })).payment);
    } catch (e) {
      setError(messageOf(e));
    }
    setBusy(false);
  };

  // The agent's one question comes first. If the rules already paused it, the money stays paused either way.
  const q = p.agent?.question;
  if ((p.status === "held" || p.status === "asking") && q && !q.answer)
    return (
      <FullScreen tone="medium" label={t("One question")}>
        <p className="text-xl font-bold">{t(p.status === "asking" ? "One question before this goes" : "We've paused this payment")}</p>
        <p className="mt-1 text-lg">{rupees(p.amount)}, {p.payee}</p>
        <h2 className="mt-6 text-[2.1rem] leading-[1.15] tracking-tight">{bi(QUESTIONS[q.id].text)}</h2>
        <ReadAloud className="mt-4 self-start" text={bi(QUESTIONS[q.id].text)} />
        <p className="my-5 text-lg">{t("Take your time. Nobody should be telling you what to answer.")}</p>
        <div className="dock space-y-3">
          <Problem>{error}</Problem>
          <div className="grid grid-cols-2 gap-3">
            <button className="btn min-h-20 bg-ink text-2xl text-white" data-demo="answer-yes" disabled={busy} onClick={() => answer("yes")}>{t("Yes")}</button>
            <button className="btn min-h-20 border-ink bg-white text-2xl" disabled={busy} onClick={() => answer("no")}>{t("No")}</button>
          </div>
          <button className="btn border-ink" disabled={busy} onClick={() => answer("unsure")}>{t("Not sure")}</button>
          <button className="min-h-12 w-full font-bold underline underline-offset-4" disabled={busy} onClick={() => act("cancel")}>{t("Cancel this payment")}</button>
        </div>
      </FullScreen>
    );

  if (p.status === "held" || p.status === "asking") {
    const canRelease = view.now >= (p.releaseAt ?? Infinity);
    const when = t(new Date(p.releaseAt ?? 0).toDateString() === new Date(view.now).toDateString() ? "today at {time}" : "tomorrow at {time}", { time: clock(p.releaseAt ?? 0) });
    const asked = view.guardianName ? t("We've asked {name} to check it. You don't need to do anything.", { name: view.guardianName }) : t("No family member is linked yet. Take a moment and ask someone you trust.");
    return (
      <FullScreen tone="medium" label={t("We've paused this payment")}>
        <h2 className="text-[2.5rem] leading-[1.05] tracking-tight">{t("We've paused this payment")}</h2>
        <Barrier from={rupees(p.amount)} to={p.payee} />
        <p className="mt-4 text-xl font-bold">{t("Your money is still in your account.")}</p>
        <ul className="mt-3 space-y-2">{p.reasons.map((r) => <li key={r} className="rounded-xl bg-white/45 px-4 py-2.5">{say(r)}</li>)}</ul>
        <p className="mt-4 text-xl font-bold">{asked}</p>
        <ReadAloud className="mt-3 mb-4 self-start" text={`${t("We've paused this payment")}. ${t("Your money is still in your account.")} ${asked}`} />
        <div className="dock space-y-3">
          <Problem>{error}</Problem>
          <button className="btn bg-ink text-white" onClick={() => act("cancel")}>{t("Cancel this payment")}</button>
          {canRelease ? <button className="btn border-ink" onClick={() => act("release")}>{t("Send it anyway")}</button> : <p className="text-base">{t("If nobody answers, you can send it yourself {when}.", { when })}</p>}
          <button className="min-h-12 w-full font-bold underline underline-offset-4" onClick={onClose}>{t("Back to payments")}</button>
        </div>
      </FullScreen>
    );
  }

  const gone = p.status === "sent" || p.status === "approved";
  const title = { sent: t("Payment sent"), approved: t("{name} approved it", { name: family }), blocked: t("{name} blocked it", { name: family }), cancelled: t("Payment cancelled") }[p.status];
  return (
    <FullScreen tone="low" label={title}>
      <StateIcon level={p.status === "blocked" ? "high" : "low"} className="size-20" />
      <h2 className="mt-4 text-5xl">{title}</h2>
      {(gone || p.status === "blocked") && <Barrier from={rupees(p.amount)} to={p.payee} open={gone} />}
      <p className="mt-4 text-2xl">{t(gone ? "{amount} went to {name}." : "{amount} did not go to {name}. Your money is safe.", { amount: rupees(p.amount), name: p.payee })}</p>
      {gone && <p className="mt-2">{t("Demo wallet. No real money moved.")}</p>}
      {gone && <button className="mt-auto min-h-12 pt-4 font-bold underline underline-offset-4" data-demo="paid-help" onClick={onHelp}>{t("Was this a scam? Get help now")}</button>}
      <button className={`btn ${gone ? "mt-4" : "mt-auto"} min-h-16 bg-white text-calm`} data-demo="done" onClick={onClose}>{t("Done")}</button>
    </FullScreen>
  );
}
