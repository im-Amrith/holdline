"use client";

import { useState } from "react";
import { CALL_QUESTIONS, scoreAnswers } from "@/lib/detect";
import { api, messageOf, useSaved, type CheckReply } from "@/lib/client/api";
import { useCallGuard } from "@/lib/client/useCallGuard";
import { FullScreen, Problem, TONE } from "./ui";
import { StateIcon, TabIcon } from "./icons";

const QUESTIONS = CALL_QUESTIONS.filter((q) => !q.pauseOnly);
export const FAMILY_PHONE_KEY = "holdline.familyPhone";

export function CallTab({ token, aiEnabled, guardianName, refresh }: { token: string; aiEnabled: boolean; guardianName: string | null; refresh: () => void }) {
  const guard = useCallGuard(token, refresh);
  const [phone] = useSaved(FAMILY_PHONE_KEY);
  const [asking, setAsking] = useState<{ index: number; yes: string[] } | null>(null);
  const [answers, setAnswers] = useState<CheckReply | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);

  const { state, reply, mode } = guard;
  const high = state.level === "high" || reply?.level === "high" || answers?.level === "high";
  const signals = answers?.signals ?? (state.signals.length ? state.signals : (reply?.signals ?? []));
  const level = reply?.level === "medium" && state.level === "low" ? "medium" : state.level;
  const labels = [...new Set(signals.map((s) => s.label))];

  const start = (fn: () => void) => {
    setClosed(false);
    setAnswers(null);
    setError(null);
    fn();
  };
  const answer = async (isYes: boolean) => {
    if (!asking) return;
    const yes = isYes ? [...asking.yes, QUESTIONS[asking.index]!.id] : asking.yes;
    const last = asking.index === QUESTIONS.length - 1;
    // Don't make someone finish the list when we already know enough.
    if (!last && scoreAnswers(yes).level !== "high") return setAsking({ index: asking.index + 1, yes });
    try {
      setAnswers(await api<CheckReply>("check", token, { answers: yes }));
      setAsking(null);
      refresh();
    } catch (e) {
      setError(messageOf(e));
    }
  };

  if (high && !closed)
    return (
      <FullScreen tone="bg-stop text-white" label="Hang up now">
        <StateIcon level="high" className="shake size-16" />
        <h2 className="mt-2 text-[3.1rem] text-nowrap!">Hang up now</h2>
        <p className="mt-3 text-2xl leading-snug font-bold">{state.warning ?? answers?.warning ?? reply?.explanation}</p>
        <ul className="mt-4 mb-5 space-y-1 text-lg" aria-live="polite">
          {labels.slice(0, 4).map((l) => <li key={l} className="pop border-l-4 border-white pl-3">{l}</li>)}
        </ul>
        <div className="mt-auto space-y-3">
          <a href={`tel:${phone ?? ""}`} className="btn min-h-16 bg-white text-stop"><TabIcon id="call" />{guardianName ? `Call ${guardianName}` : "Call my family"}</a>
          <button className="btn border-white" onClick={() => { guard.stop(); setClosed(true); }}>I&apos;ve hung up</button>
        </div>
      </FullScreen>
    );

  if (mode !== "idle")
    return (
      <section className="flex min-h-full flex-col gap-4">
        <h2 className="text-3xl">{mode === "sample" ? "Playing a sample call" : "Listening to your call"}</h2>
        <div className="wave text-calm" ref={guard.meter} data-live={mode === "mic"} aria-hidden="true">{Array.from({ length: 17 }, (_, i) => <i key={i} />)}</div>
        <div>
          <p className="flex items-end justify-between"><span className="font-bold">Scam signs</span><strong className="text-3xl leading-none">{Math.max(state.score, reply?.score ?? 0)}</strong></p>
          <div className="mt-1 h-5 overflow-hidden rounded bg-white">
            <div className={`h-full transition-[width] duration-700 ${TONE[level]}`} style={{ width: `${Math.max(state.score, reply?.score ?? 0)}%` }} />
          </div>
        </div>
        {state.warning && <p role="status" key={state.warning} className={`pop flex gap-2 rounded-lg p-3 text-lg leading-snug font-bold ${TONE[level]}`}><StateIcon level={level} />{state.warning}</p>}
        <div className="space-y-2">
          {state.lines.slice(-3).map((l) => <p key={`${l.at}${l.text}`} className="pop w-fit max-w-[92%] rounded-2xl rounded-bl-none bg-white px-4 py-2.5 text-lg leading-snug">{l.text}</p>)}
          {state.lines.length === 0 && <p>Put the call on speaker. What the caller says will show here.</p>}
        </div>
        {reply?.aiNote && <p className="text-base text-soft">{reply.aiNote}</p>}
        <Problem>{guard.error}</Problem>
        <button className="btn mt-auto border-ink bg-white" onClick={guard.stop}>Stop</button>
      </section>
    );

  if (asking) {
    const q = QUESTIONS[asking.index]!;
    return (
      <section className="flex min-h-full flex-col gap-4">
        <p className="font-bold">Question {asking.index + 1} of {QUESTIONS.length}</p>
        <div className="h-2 rounded bg-white" aria-hidden="true"><div className="h-full rounded bg-calm transition-[width] duration-300" style={{ width: `${((asking.index + 1) / QUESTIONS.length) * 100}%` }} /></div>
        <h2 key={q.id} aria-live="polite" className="pop flex-1 pt-2 text-3xl leading-tight">{q.text}</h2>
        <Problem>{error}</Problem>
        <div className="grid grid-cols-2 gap-3">
          <button className="btn min-h-24 bg-ink text-2xl text-white" onClick={() => answer(true)}>Yes</button>
          <button className="btn min-h-24 border-ink bg-white text-2xl" onClick={() => answer(false)}>No</button>
        </div>
        <button className="min-h-12 font-bold underline" onClick={() => setAsking(asking.index ? { index: asking.index - 1, yes: asking.yes.filter((id) => id !== QUESTIONS[asking.index - 1]!.id) } : null)}>Go back</button>
      </section>
    );
  }

  const ask = () => start(() => setAsking({ index: 0, yes: [] }));
  return (
    <section className="flex min-h-full flex-col gap-4">
      <h2 className="text-4xl">Is a call worrying you?</h2>
      {answers && !closed && <p role="status" className={`pop flex gap-2 rounded-lg p-3 font-bold ${TONE[answers.level]}`}><StateIcon level={answers.level} />{answers.advice}</p>}
      {aiEnabled ? (
        <>
          <button className="btn min-h-28 flex-col bg-calm text-2xl text-white" onClick={() => start(guard.startMic)}><TabIcon id="call" />Start listening</button>
          <p>Put the call on speaker first. Short clips are sent to Groq to turn speech into text. Holdline does not keep them.</p>
          <button className="btn min-h-16 border-calm bg-white" onClick={ask}>Answer questions instead</button>
        </>
      ) : (
        <>
          <button className="btn min-h-28 bg-calm text-2xl text-white" onClick={ask}>Answer {QUESTIONS.length} quick questions</button>
          <p>Listening is off because the speech service isn&apos;t set up here.</p>
        </>
      )}
      <Problem>{guard.error}</Problem>
      <div className="mt-auto border-t-2 border-line pt-3">
        <button className="min-h-12 font-bold underline" onClick={() => start(guard.playSample)}>Play a sample scam call</button>
        <p className="text-base text-soft">It is made up, but its warning works like a real one and can pause your payments.</p>
      </div>
    </section>
  );
}
