"use client";

import { useState } from "react";
import { api, messageOf } from "@/lib/client/api";
import type { CircleView, Payment } from "@/lib/types";
import { Barrier } from "./Barrier";
import { StateIcon } from "./icons";
import { Avatar, clock, FullScreen, PaymentRow, Problem, rupees } from "./ui";

export interface Example { payee: string; upiId: string; amount: string; note: string }
const EMPTY: Example = { payee: "", upiId: "", amount: "", note: "" };
const FIELDS = [
  { id: "payee", label: "Who are you paying?", max: 60 },
  { id: "upiId", label: "Their UPI ID", max: 130, placeholder: "name@bank" },
  { id: "amount", label: "Amount in rupees", max: 10, inputMode: "decimal" },
  { id: "note", label: "Note (optional)", max: 100 },
] as const;

export function PayTab({ token, view, refresh, examples = [] }: { token: string; view: CircleView; refresh: () => void; examples?: Example[] }) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Payment | null>(null);
  // The polled copy is newer once it exists, so a family decision shows up by itself.
  const shown = open && (view.payments.find((p) => p.id === open.id && (open.status === "held" || p.status !== "held")) ?? open);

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

  if (shown) return <PaymentScreen p={shown} token={token} view={view} onChange={(p) => { setOpen(p); refresh(); }} onClose={() => setOpen(null)} />;

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="space-y-3">
        <h2 className="text-3xl">Send money</h2>
        <p className="text-base text-soft">Demo wallet. No real money moves.</p>
        {examples.map((x) => (
          <button key={x.payee} type="button" className="card flex min-h-16 w-full items-center gap-3 px-4 py-2 text-left transition-transform active:scale-[0.98]" onClick={() => setForm(x)}>
            <Avatar name={x.payee} />
            <span className="flex-1 font-bold">Fill in {x.payee}</span>
            <span className="font-bold">{rupees(Number(x.amount))}</span>
          </button>
        ))}
        {FIELDS.map((f) => (
          <label key={f.id} className="block font-bold">
            {f.label}
            <input className="field mt-1 font-normal" name={f.id} required={f.id !== "note"} maxLength={f.max} autoComplete="off" autoCapitalize={f.id === "upiId" ? "none" : undefined}
              inputMode={"inputMode" in f ? f.inputMode : undefined} placeholder={"placeholder" in f ? f.placeholder : undefined} value={form[f.id]} onChange={(e) => setForm({ ...form, [f.id]: e.target.value })} />
          </label>
        ))}
        <Problem>{error}</Problem>
        <button className="btn min-h-16 bg-calm text-white" disabled={busy}>{busy ? "Checking" : "Send money"}</button>
      </form>
      {view.payments.length > 0 && (
        <section>
          <h2 className="text-2xl">Your payments</h2>
          <ul className="card mt-3 overflow-hidden">{view.payments.slice(0, 20).map((p) => <PaymentRow key={p.id} p={p} onOpen={() => setOpen(p)} />)}</ul>
        </section>
      )}
    </div>
  );
}

function PaymentScreen({ p, token, view, onChange, onClose }: { p: Payment; token: string; view: CircleView; onChange: (p: Payment) => void; onClose: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const family = view.guardianName ?? "Your family member";
  const act = async (action: "cancel" | "release") => {
    setError(null);
    try {
      onChange((await api<{ payment: Payment }>("decide", token, { action, id: p.id })).payment);
    } catch (e) {
      setError(messageOf(e));
    }
  };

  if (p.status === "held") {
    const canRelease = view.now >= (p.releaseAt ?? Infinity);
    const when = `${new Date(p.releaseAt ?? 0).toDateString() === new Date(view.now).toDateString() ? "today" : "tomorrow"} at ${clock(p.releaseAt ?? 0)}`;
    return (
      <FullScreen tone="medium" label="We've paused this payment">
        <h2 className="text-[2.5rem] leading-[1.05] tracking-tight">We&apos;ve paused this payment</h2>
        <Barrier from={rupees(p.amount)} to={p.payee} />
        <p className="mt-4 text-xl font-bold">Your money is still in your account.</p>
        <ul className="mt-3 space-y-2">{p.reasons.map((r) => <li key={r} className="rounded-xl bg-white/45 px-4 py-2.5">{r}</li>)}</ul>
        <p className="mt-4 text-xl">{view.guardianName ? <><strong>We&apos;ve asked {view.guardianName}</strong> to check it. You don&apos;t need to do anything.</> : "No family member is linked yet. Take a moment and ask someone you trust."}</p>
        <div className="dock space-y-3">
          <Problem>{error}</Problem>
          <button className="btn bg-ink text-white" onClick={() => act("cancel")}>Cancel this payment</button>
          {canRelease ? <button className="btn border-ink" onClick={() => act("release")}>Send it anyway</button> : <p className="text-base">If nobody answers, you can send it yourself {when}.</p>}
          <button className="min-h-12 w-full font-bold underline underline-offset-4" onClick={onClose}>Back to payments</button>
        </div>
      </FullScreen>
    );
  }

  const gone = p.status === "sent" || p.status === "approved";
  const title = { sent: "Payment sent", approved: `${family} approved it`, blocked: `${family} blocked it`, cancelled: "Payment cancelled" }[p.status];
  return (
    <FullScreen tone="low" label={title}>
      <StateIcon level={p.status === "blocked" ? "high" : "low"} className="size-20" />
      <h2 className="mt-4 text-5xl">{title}</h2>
      {(gone || p.status === "blocked") && <Barrier from={rupees(p.amount)} to={p.payee} open={gone} />}
      <p className="mt-4 text-2xl">{gone ? `${rupees(p.amount)} went to ${p.payee}.` : `${rupees(p.amount)} did not go to ${p.payee}. Your money is safe.`}</p>
      {gone && <p className="mt-2">Demo wallet. No real money moved.</p>}
      <button className="btn mt-auto min-h-16 bg-white text-calm" onClick={onClose}>Done</button>
    </FullScreen>
  );
}
