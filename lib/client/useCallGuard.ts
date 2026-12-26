"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
const LINE_MS = 3200;
/** With no new rule hit, still ask the server every few clips: the AI may notice what rules miss. */
const RECHECK_EVERY = 3;

/** Text goes through one path whether it came from the microphone or the sample call. */
export function useCallGuard(token: string, onWarning: () => void) {
  const [state, setState] = useState<CallState>(createCallState);
  const [mode, setMode] = useState<"idle" | "sample" | "mic">("idle");
  const [reply, setReply] = useState<CheckReply | null>(null);
  const [error, setError] = useState<string | null>(null);
  const current = useRef(state);
  const sinceCheck = useRef(0);
  const stopRef = useRef<(() => void) | null>(null);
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
        const r = await api<CheckReply>("check", token, { source: "call", text: next.lines.map((l) => l.text).join("\n").slice(-8000) });
        if (r.warningId) onWarning();
        if (id === run.current) setReply((old) => (old && old.score > r.score ? old : r));
      } catch (e) {
        if (id === run.current) setError(messageOf(e));
      }
    },
    [token, onWarning],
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
    begin("sample");
    let i = 0;
    const say = () => {
      void hear(SAMPLE_CALL[i++]!);
      if (i === SAMPLE_CALL.length) {
        clearInterval(timer);
        setMode("idle");
      }
    };
    const timer = setInterval(say, LINE_MS);
    stopRef.current = () => clearInterval(timer);
    say();
  }, [begin, hear]);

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
      });
      if (id !== run.current) end();
      else stopRef.current = end;
    } catch {
      if (id !== run.current) return;
      stop();
      setError("The microphone is blocked. Allow it in your browser, or answer the questions below.");
    }
  }, [begin, hear, stop, token]);

  return { state, mode, reply, error, playSample, startMic, stop };
}
