"use client";

import { useState } from "react";
import { complaintDraft } from "@/lib/complaint";
import type { CircleView } from "@/lib/types";
import { useLang } from "./lang";
import { clock, FullScreen, rupees } from "./ui";

/** What to do after paying a scammer. No AI here: fixed steps and a draft filled in by code. */
export function PaidHelp({ view, paymentId, onClose }: { view: CircleView; paymentId: string; onClose: () => void }) {
  const { t, lang } = useLang();
  const sent = view.payments.filter((p) => p.status === "sent" || p.status === "approved");
  const [id, setId] = useState(paymentId || sent[0]?.id || "");
  const [edited, setEdited] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const draft = edited ?? complaintDraft(sent.find((p) => p.id === id) ?? null, view.warnings, lang);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
    } catch {
      setCopied(false); // the text can still be selected by hand
    }
  };
  const step = "grid size-10 shrink-0 place-items-center rounded-full bg-caution text-lg font-bold text-ink";
  return (
    <FullScreen tone="low" label={t("If you already paid")}>
      <h2 className="text-4xl tracking-tight">{t("If you already paid")}</h2>
      <p className="mt-3 text-lg font-bold">{t("Act now. The sooner you report it, the better the chance of stopping the money.")}</p>
      <ol className="mt-5 space-y-4 text-ink">
        <li className="card flex gap-3 p-4"><span className={step}>1</span><div className="flex-1"><h3 className="text-xl">{t("Call 1930")}</h3><p>{t("India's cybercrime helpline.")}</p><a href="tel:1930" className="btn mt-2 bg-stop text-white">{t("Call 1930")}</a></div></li>
        <li className="card flex gap-3 p-4"><span className={step}>2</span><div className="flex-1"><h3 className="text-xl">{t("Call your bank")}</h3><p>{t("Use the number on your card or passbook. Ask them to stop or dispute the payment.")}</p></div></li>
        <li className="card flex gap-3 p-4"><span className={step}>3</span><div className="flex-1"><h3 className="text-xl">{t("Report it online")}</h3><a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer" className="btn mt-2 border-calm">{t("Open cybercrime.gov.in")}</a></div></li>
        <li className="card p-4">
          <div className="flex items-center gap-3"><span className={step}>4</span><h3 className="text-xl">{t("Use this complaint draft")}</h3></div>
          <p className="mt-2 text-base">{t("Filled in from this payment and its warning, not written by AI. Add the transaction number and check every line.")}</p>
          <label className="mt-3 block font-bold">{t("Which payment?")}
            <select className="field mt-1 font-normal" value={id} onChange={(e) => { setId(e.target.value); setEdited(null); setCopied(false); }}>
              {sent.map((p) => <option key={p.id} value={p.id}>{rupees(p.amount)}, {p.payee}, {clock(p.decidedAt ?? p.createdAt)}</option>)}
              <option value="">{t("Another payment")}</option>
            </select>
          </label>
          <textarea aria-label={t("Use this complaint draft")} className="field mt-3 text-base!" rows={12} value={draft} onChange={(e) => { setEdited(e.target.value); setCopied(false); }} />
          <button className="btn mt-3 bg-calm text-white" onClick={copy}><span aria-live="polite">{t(copied ? "Copied" : "Copy the draft")}</span></button>
        </li>
      </ol>
      <p className="mt-4">{t("Holdline doesn't file anything for you and can't promise the money comes back.")} <strong>{t("This demo payment moved no real money. Don't report it.")}</strong></p>
      <div className="dock"><button className="btn min-h-16 bg-white text-calm" data-demo="close-help" onClick={onClose}>{t("Close")}</button></div>
    </FullScreen>
  );
}
