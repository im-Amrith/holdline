"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";
import { addTranscript, createCallState, type CallState } from "@/lib/detect";
import { api, messageOf, type CheckReply } from "./api";
import { listen } from "./listen";

const SAMPLE_CALL = [
  "Hello, am I speaking with Asha?",
  "This is Inspector Rathore from Mumbai police.",
  "A parcel in your name has been seized with illegal items.",
  "You are under digital arrest. Keep your camera on.",
  "Do not tell your family. This is a confidential case.",
  "Transfer the money to a safe account and it will be returned.",
  "Send 1,500 rupees first. Write family in the note.",
];
const SAMPLE_CALL_HI = [
  "नमस्ते, क्या मैं आशा जी से बात कर रहा हूँ?",
  "मैं मुंबई पुलिस से इंस्पेक्टर राठौड़ बोल रहा हूँ।",
  "आपके नाम का एक पार्सल पकड़ा गया है।",
  "आप डिजिटल अरेस्ट में हैं। कैमरा चालू रखिए।",
  "घर में किसी को मत बताना। मामला गुप्त है।",
  "पैसे सुरक्षित खाते में ट्रांसफर कर दीजिए, वापस मिल जाएँगे।",
  "पहले 1,500 रुपये भेजिए। नोट में family लिखिए।",
];
const MIN_LINE_MS = 2800;
const MAX_LINE_MS = 7000;

const wait = (ms: number) => new Promise<void>((ok) => setTimeout(ok, ms));

/** Read a line aloud with the browser's own voice. Resolves when done, or soon after if there is no voice. */
function speak(text: string, lang: Lang): Promise<unknown> {
  if (typeof speechSynthesis === "undefined") return wait(MIN_LINE_MS);
  const spoken = new Promise<void>((ok) => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = speechSynthesis.getVoices().find((v) => v.lang === `${lang}-IN`) ?? null;
    u.lang = `${lang}-IN`;
    u.onend = u.onerror = () => ok();
    speechSynthesis.speak(u);
  });
  return Promise.all([wait(MIN_LINE_MS), Promise.race([spoken, wait(MAX_LINE_MS)])]);
}

/** With no new rule hit, still ask the server every few clips: the AI may notice what rules miss. */
const RECHECK_EVERY = 3;

/** Text goes through one path whether it came from the microphone or the sample call. */
export function useCallGuard(token: string, onWarning: () => void, lang: Lang = "en") {
  const [state, setState] = useState<CallState>(createCallState);
  const [mode, setMode] = useState<"idle" | "sample" | "mic">("idle");
  const [reply, setReply] = useState<CheckReply | null>(null);
  const [error, setError] = useState<string | null>(null);
  const current = useRef(state);
  const sinceCheck = useRef(0);
  const stopRef = useRef<(() => void) | null>(null);
  /** The sound bars. Updated directly so 10 readings a second don't re-render the page. */
  const meter = useRef<HTMLDivElement>(null);
  /** Goes up on every start and stop, so late answers from an old call are dropped. */
  const run = useRef(0);

  const stop = useCallback(() => {
    run.current++;
    stopRef.current?.();
    stopRef.current = null;
    setMode("idle");
  }, []);
  useEffect(() => stop, [stop]);

  const hear = useCallback(
    async (text: string) => {
      const id = run.current;
      const before = current.current;
      const next = addTranscript(before, text, Date.now());
      if (next === before) return;
      current.current = next;
      setState(next);
      if (next.signals.length === before.signals.length && ++sinceCheck.current < RECHECK_EVERY) return;
      sinceCheck.current = 0;
      try {
        const r = await api<CheckReply>("check", token, { source: "call", lang, text: next.lines.map((l) => l.text).join("\n").slice(-8000) });
        if (r.warningId) onWarning();
        if (id === run.current) setReply((old) => (old && old.score > r.score ? old : r));
      } catch (e) {
        if (id === run.current) setError(messageOf(e));
      }
    },
    [token, onWarning, lang],
  );

  const begin = useCallback(
    (m: "sample" | "mic") => {
      stop();
      current.current = createCallState();
      sinceCheck.current = 0;
      setState(current.current);
      setReply(null);
      setError(null);
      setMode(m);
      return run.current;
    },
    [stop],
  );

  const playSample = useCallback(() => {
    const id = begin("sample");
    stopRef.current = () => typeof speechSynthesis !== "undefined" && speechSynthesis.cancel();
    void (async () => {
      for (const line of lang === "hi" ? SAMPLE_CALL_HI : SAMPLE_CALL) {
        void hear(line);
        await speak(line, lang);
        if (id !== run.current) return;
      }
      setMode("idle");
    })();
  }, [begin, hear, lang]);

  const startMic = useCallback(async () => {
    const id = begin("mic");
    try {
      const end = await listen(async (clip) => {
        const form = new FormData();
        form.set("audio", clip);
        try {
          const { text } = await api<{ text: string }>("transcribe", token, form);
          if (id !== run.current) return;
          setError(null);
          await hear(text);
        } catch (e) {
          if (id === run.current) setError(messageOf(e));
        }
      }, (loudness) => meter.current?.style.setProperty("--loud", loudness.toFixed(2)));
      if (id !== run.current) end();
      else stopRef.current = end;
    } catch {
      if (id !== run.current) return;
      stop();
      setError("The microphone is blocked. Allow it in your browser, or answer the questions below.");
    }
  }, [begin, hear, stop, token]);

  return { state, mode, reply, error, meter, playSample, startMic, stop };
}
