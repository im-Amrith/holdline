"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useSaved } from "@/lib/client/api";
import { phrase, t, type Lang } from "@/lib/i18n";
import type { Bi } from "@/lib/types";

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: "en", setLang: () => {} });

/** Each phone keeps its own language, so both can differ on /demo. */
export function LangProvider({ phone, children }: { phone: "protected" | "guardian"; children: ReactNode }) {
  const [saved, save] = useSaved(`holdline.lang.${phone}`);
  const lang: Lang = saved === "hi" ? "hi" : "en";
  return <Ctx value={{ lang, setLang: save }}><div lang={lang} className="contents">{children}</div></Ctx>;
}

export function useLang() {
  const { lang, setLang } = useContext(Ctx);
  return {
    lang,
    setLang,
    t: (s: string, v?: Record<string, string | number>) => t(lang, s, v),
    /** For sentences built on the server. */
    say: (s: string) => phrase(lang, s),
    bi: (b: Bi) => b[lang],
  };
}

export function LangSwitch() {
  const { lang, setLang } = useLang();
  return (
    <button lang={lang === "en" ? "hi" : "en"} data-demo={lang === "en" ? "to-hindi" : "to-english"} onClick={() => setLang(lang === "en" ? "hi" : "en")}
      className="ml-auto min-h-12 shrink-0 rounded-full border-2 border-current px-3.5 text-base font-bold">
      {lang === "en" ? "हिंदी" : "English"}
    </button>
  );
}

const watchVoices = (fn: () => void) => {
  if (typeof speechSynthesis === "undefined") return () => {};
  speechSynthesis.addEventListener("voiceschanged", fn);
  return () => speechSynthesis.removeEventListener("voiceschanged", fn);
};
const hasVoice = (lang: Lang) => typeof speechSynthesis !== "undefined" && speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith(lang));

/** Uses the phone's own voice, so nothing is sent anywhere. Hidden when there is no voice for the language. */
export function ReadAloud({ text, className = "" }: { text: string; className?: string }) {
  const { lang, t } = useLang();
  const available = useSyncExternalStore(watchVoices, () => hasVoice(lang), () => false);
  const [on, setOn] = useState(false);
  useEffect(() => () => { if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel(); }, []);
  if (!available) return null;
  const toggle = () => {
    speechSynthesis.cancel();
    if (on) return setOn(false);
    const u = new SpeechSynthesisUtterance(text);
    const voices = speechSynthesis.getVoices();
    const want = `${lang}-IN`;
    u.voice = voices.find((v) => v.lang.replace("_", "-") === want) ?? voices.find((v) => v.lang.toLowerCase().startsWith(lang)) ?? null;
    u.lang = want;
    u.rate = 0.9;
    u.onend = u.onerror = () => setOn(false);
    setOn(true);
    speechSynthesis.speak(u);
  };
  return (
    <button type="button" onClick={toggle} aria-pressed={on} className={`inline-flex min-h-12 items-center gap-2 rounded-full border-2 border-current px-4 font-bold ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 9.5v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11" /></svg>
      {t(on ? "Stop reading" : "Read aloud")}
    </button>
  );
}
