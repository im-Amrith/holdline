"use client";

import { useState } from "react";
import { CALL_QUESTIONS } from "@/lib/detect";
import { api, messageOf, useSaved, type CheckReply } from "@/lib/client/api";
import { useCallGuard } from "@/lib/client/useCallGuard";
import { FullScreen, Problem, TONE } from "./ui";
import { StateIcon } from "./icons";

const QUESTIONS = CALL_QUESTIONS.filter((q) => !q.pauseOnly);
export const FAMILY_PHONE_KEY = "holdline.familyPhone";

export function CallTab({ token, aiEnabled, guardianName, refresh }: { token: string; aiEnabled: boolean; guardianName: string | null; refresh: () => void }) {
  const guard = useCallGuard(token, refresh);
  const [phone] = useSaved(FAMILY_PHONE_KEY);
  const [yes, setYes] = useState<string[]>([]);
  const [answers, setAnswers] = useState<CheckReply | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);

  const { state, reply, mode } = guard;
  const high = state.level === "high" || reply?.level === "high" || answers?.level === "high";
  const signals = answers?.signals ?? (state.signals.length ? state.signals : (reply?.signals ?? []));
  const level = answers?.level ?? (reply?.level === "medium" && state.level === "low" ? "medium" : state.level);

  const start = (fn: () => void) => {
    setClosed(false);
    setAnswers(null);
    fn();
  };
  const checkAnswers = async () => {
    guard.stop();
    setError(null);
    try {
      setAnswers(await api<CheckReply>("check", token, { answers: yes }));
      setClosed(false);
      refresh();
    } catch (e) {
      setError(messageOf(e));
    }
  };

  if (high && !closed)
    return (
      <FullScreen tone="bg-stop text-white" label="Hang up now">
        <StateIcon level="high" className="size-20" />
        <h2 className="mt-3 text-[3.4rem] whitespace-nowrap">Hang up now</h2>
        <p className="mt-4 text-2xl leading-snug font-bold">{answers?.explanation ?? state.warning ?? reply?.explanation}</p>
        <ul className="mt-4 mb-6 space-y-1 text-lg" aria-live="polite">
          {[...new Set(signals.map((s) => s.label))].slice(0, 5).map((l) => (
            <li key={l} className="flex gap-2"><span aria-hidden="true">–</span>{l}</li>
          ))}
        </ul>
        <div className="mt-auto space-y-3">
          <a href={`tel:${phone ?? ""}`} className="btn bg-white text-stop">{guardianName ? `Call ${guardianName}` : "Call my family"}</a>
          <button className="btn border-white" onClick={() => { guard.stop(); setClosed(true); setYes([]); }}>I&apos;ve hung up</button>
        </div>
      </FullScreen>
    );

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-3xl">Is a call worrying you?</h2>
        {mode === "idle" ? (
          <>
            <p>Put the call on speaker and Holdline will listen for scam tricks. Short clips are sent to Groq to turn speech into text. Holdline does not keep them.</p>
            <button className="btn bg-calm text-white" disabled={!aiEnabled} onClick={() => start(guard.startMic)}>Start listening</button>
            {!aiEnabled && <p className="font-bold">Listening is off because the speech service isn&apos;t set up here. Use the questions below.</p>}
            <button className="btn border-calm bg-white" onClick={() => start(guard.playSample)}>Play a sample scam call</button>
            <p className="text-base text-soft">The sample is made up, but the warning works like a real one and can pause your payments.</p>
          </>
        ) : (
          <>
            <p className="text-xl font-bold">{mode === "sample" ? "Playing a sample call" : "Listening"}</p>
            <button className="btn border-ink bg-white" onClick={guard.stop}>Stop</button>
          </>
        )}
        <Problem>{guard.error}</Problem>
        {state.lines.length > 0 && !closed && (
          <div className="space-y-2" aria-live="polite">
            {state.warning && (
              <p className={`flex gap-2 rounded-lg p-3 text-lg font-bold ${TONE[level]}`}><StateIcon level={level} />{state.warning}</p>
            )}
            <div className="border-l-4 border-line pl-3">
              {state.lines.slice(-4).map((l, i) => <p key={`${l.at}-${i}`}>{l.text}</p>)}
            </div>
          </div>
        )}
      </section>

      {mode === "idle" && (
        <section className="space-y-3">
          <h2 className="text-2xl">Or tap what is true</h2>
          <ul className="space-y-2">
            {QUESTIONS.map((q) => (
              <li key={q.id}>
                <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border-2 border-line bg-white p-3 leading-snug has-checked:border-ink has-checked:bg-caution has-focus-visible:outline-3">
                  <input type="checkbox" className="size-7 shrink-0 accent-ink" checked={yes.includes(q.id)} onChange={(e) => { setAnswers(null); setYes(e.target.checked ? [...yes, q.id] : yes.filter((x) => x !== q.id)); }} />
                  {q.text}
                </label>
              </li>
            ))}
          </ul>
          <button className="btn bg-calm text-white" disabled={!yes.length} onClick={checkAnswers}>Check my answers</button>
          <Problem>{error}</Problem>
          {answers && !closed && (
            <p role="status" className={`flex gap-2 rounded-lg p-3 font-bold ${TONE[answers.level]}`}><StateIcon level={answers.level} />{answers.advice}</p>
          )}
        </section>
      )}
    </div>
  );
}
