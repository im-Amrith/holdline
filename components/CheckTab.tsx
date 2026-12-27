"use client";

import { useRef, useState } from "react";
import { api, messageOf, type CheckReply } from "@/lib/client/api";
import { StateIcon } from "./icons";
import { ReadAloud, useLang } from "./lang";
import { Problem, TONE } from "./ui";

const TITLE = { low: "No strong scam signs", medium: "Be careful with this", high: "This looks like a scam" };

export function CheckTab({ token, refresh, aiEnabled }: { aiEnabled: boolean; token: string; refresh: () => void }) {
  const { t, lang } = useLang();
  const [picking, setPicking] = useState(false);
  const [reading, setReading] = useState(false);
  const [fromPicture, setFromPicture] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<CheckReply | null>(null);
  const [error, setError] = useState<string | null>(null);

  const read = async (f: File | undefined) => {
    if (!f) return;
    setPicking(false);
    setReading(true);
    setError(null);
    setResult(null);
    try {
      const form = new FormData();
      form.set("image", f);
      const r = await api<{ text: string }>("screenshot", token, form);
      setText(r.text);
      setFromPicture(true);
      await check(r.text);
    } catch (err) {
      setError(messageOf(err));
    }
    setReading(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void check(text);
  };

  const check = async (text: string) => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      setResult(await api<CheckReply>("check", token, { text, lang, source: "message" }));
      refresh();
    } catch (err) {
      setError(messageOf(err));
    }
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <form onSubmit={submit} className="space-y-3">
        <h2 className="text-3xl"><label htmlFor="msg">{t("Is this message a scam?")}</label></h2>
        <textarea id="msg" className="field" rows={5} maxLength={8000} placeholder={t("Paste or type the message here")} value={text} onChange={(e) => setText(e.target.value)} />
        {fromPicture && text && <p className="text-base text-soft">{t("This is what we read. Fix anything that looks wrong.")}</p>}
        <button className="btn bg-calm text-white" data-demo="check" disabled={busy || reading || !text.trim()}>{t(busy ? "Checking" : "Check this message")}</button>
        {aiEnabled ? (
          <button type="button" className="btn border-calm bg-white" disabled={busy || reading} aria-expanded={picking} onClick={() => setPicking(!picking)}>{t(reading ? "Reading the picture" : "Use a screenshot")}</button>
        ) : (
          <p className="text-base text-soft">{t("Screenshots need the AI service, which is off here. You can type the message instead.")}</p>
        )}
        {picking && (
          <div className="card pop space-y-3 border-l-8 border-caution p-4">
            <p className="font-bold">{t("Before you choose a picture")}</p>
            <p>{t("The whole picture goes to an AI service (Groq) to read the words. We can't hide names or numbers in it first. Holdline does not keep the picture.")}</p>
            <input ref={file} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={(e) => { void read(e.target.files?.[0]); e.target.value = ""; }} />
            <button type="button" className="btn bg-calm text-white" onClick={() => file.current?.click()}>{t("Choose a picture")}</button>
            <button type="button" className="min-h-12 w-full font-bold underline" onClick={() => setPicking(false)}>{t("Cancel")}</button>
          </div>
        )}
        <Problem>{error}</Problem>
      </form>
      <div aria-live="polite">
        {result && (
          <section className="space-y-4">
            <div className={`rounded-3xl p-5 ${TONE[result.level]}`}>
              <h3 className="flex items-center gap-3 text-2xl"><StateIcon level={result.level} className="size-10 shrink-0" />{t(TITLE[result.level])}</h3>
              <p className="mt-2 text-lg font-bold">{t(result.advice)}</p>
              <ReadAloud className="mt-3" text={`${t(TITLE[result.level])}. ${t(result.advice)}`} />
            </div>
            {(lang === "en" || /[\u0900-\u097f]/.test(result.explanation)) && <p>{result.explanation}</p>}
            {result.signals.length > 0 && (
              <dl className="card divide-y divide-line/60 px-4">
                {result.signals.map((s, i) => (
                  <div key={i} className="py-3"><dt className="font-bold">{t(s.label)}</dt>{lang === "en" && <dd>{s.why}</dd>}</div>
                ))}
              </dl>
            )}
            {result.warningId && <p className="font-bold">{t("Holdline will be extra careful with your payments for the next day.")}</p>}
            <p className="text-base text-soft">
              {t(result.engine === "rules+ai" ? "Checked with built-in rules and AI." : "Checked with built-in rules only.")} {lang === "en" && (result.hidden ? `Hidden before the AI check: ${result.hidden}.` : result.aiNote)} {t("Your message was not saved.")}
            </p>
          </section>
        )}
      </div>
    </div>
  );
}
