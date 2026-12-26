"use client";

import { useState } from "react";
import { api, messageOf, type CheckReply } from "@/lib/client/api";
import { StateIcon } from "./icons";
import { Problem, TONE } from "./ui";

const TITLE = { low: "No strong scam signs", medium: "Be careful with this", high: "This looks like a scam" };

export function CheckTab({ token, refresh }: { token: string; refresh: () => void }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CheckReply | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await api<CheckReply>("check", token, { text, source: "message" }));
      refresh();
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="space-y-3">
        <h2 className="text-3xl"><label htmlFor="msg">Is this message a scam?</label></h2>
        <textarea id="msg" className="field" rows={5} maxLength={8000} placeholder="Paste or type the message here" value={text} onChange={(e) => setText(e.target.value)} />
        <button className="btn bg-calm text-white" disabled={busy || !text.trim()}>{busy ? "Checking" : "Check this message"}</button>
        <Problem>{error}</Problem>
      </form>
      <div aria-live="polite">
        {result && (
          <section className="space-y-4">
            <div className={`rounded-3xl p-5 ${TONE[result.level]}`}>
              <h3 className="flex items-center gap-3 text-2xl"><StateIcon level={result.level} className="size-10 shrink-0" />{TITLE[result.level]}</h3>
              <p className="mt-2 text-lg font-bold">{result.advice}</p>
            </div>
            <p>{result.explanation}</p>
            {result.signals.length > 0 && (
              <dl className="card divide-y divide-line/60 px-4">
                {result.signals.map((s, i) => (
                  <div key={i} className="py-3"><dt className="font-bold">{s.label}</dt><dd>{s.why}</dd></div>
                ))}
              </dl>
            )}
            {result.warningId && <p className="font-bold">Holdline will be extra careful with your payments for the next day.</p>}
            <p className="text-base text-soft">
              {result.engine === "rules+ai" ? `Checked with built-in rules and AI. Hidden before the AI check: ${result.hidden}.` : result.aiNote} Your message was not saved.
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
