"use client";

import { useEffect, useRef, useState } from "react";
import { CALL_QUESTIONS, scoreAnswers } from "@/lib/detect";
import { api, messageOf, useSaved, type CheckReply } from "@/lib/client/api";
import { useCallGuard } from "@/lib/client/useCallGuard";
import { FullScreen, Gauge, Problem, TONE } from "./ui";
import { StateIcon, TabIcon } from "./icons";
import { ReadAloud, useLang } from "./lang";

const QUESTIONS = CALL_QUESTIONS.filter((q) => !q.pauseOnly);
export const FAMILY_PHONE_KEY = "holdline.familyPhone";

export function CallTab({ token, aiEnabled, guardianName, refresh, onPaid }: { onPaid: () => void; token: string; aiEnabled: boolean; guardianName: string | null; refresh: () => void }) {
  const { t, lang } = useLang();
  const guard = useCallGuard(token, refresh, lang);
  const [phone] = useSaved(FAMILY_PHONE_KEY);
  const [asking, setAsking] = useState<{ index: number; yes: string[] } | null>(null);
  const [answers, setAnswers] = useState<CheckReply | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);

  // Each step is a new screen, so start it from the top.
  const top = useRef<HTMLElement>(null);
  const screen = `${guard.mode}${asking?.index ?? ""}`;
  useEffect(() => {
    top.current?.closest("main")?.scrollTo(0, 0);
  }, [screen]);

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

  const stop = t(state.warning ?? answers?.warning ?? reply?.explanation ?? "");
  if (high && !closed)
    return (
      <FullScreen tone="high" label={t("Hang up now")}>
        <StateIcon level="high" className="shake size-16" />
        <h2 className="mt-3 text-[3.1rem] tracking-tight ">{t("Hang up now")}</h2>
        <p className="mt-3 text-[1.35rem] leading-snug font-bold">{stop}</p>
        <ul className="mt-4 mb-5 space-y-1 text-lg" aria-live="polite">
          {labels.slice(0, 3).map((l) => <li key={l} className="pop rounded-xl bg-black/20 px-4 py-2">{t(l)}</li>)}
        </ul>
        <ReadAloud className="mb-4 self-start" text={`${t("Hang up now")}. ${stop}`} />
        <div className="dock space-y-3">
          <a href={`tel:${phone ?? ""}`} className="btn min-h-16 bg-white text-stop"><TabIcon id="call" />{guardianName ? t("Call {name}", { name: guardianName }) : t("Call my family")}</a>
          <button className="btn border-white" data-demo="hung-up" onClick={() => { guard.stop(); setClosed(true); }}>{t("I've hung up")}</button>
          <button className="min-h-12 w-full font-bold underline underline-offset-4" onClick={() => { guard.stop(); setClosed(true); onPaid(); }}>{t("I already paid")}</button>
        </div>
      </FullScreen>
    );

  if (mode !== "idle")
    return (
      <section ref={top} className="flex min-h-full flex-col gap-4">
        <h2 className="text-3xl">{t(mode === "sample" ? "Playing a sample call" : "Listening to your call")}</h2>
        <div className="wave h-10! text-calm" ref={guard.meter} data-live={mode === "mic"} aria-hidden="true">{Array.from({ length: 17 }, (_, i) => <i key={i} />)}</div>
        <Gauge value={Math.max(state.score, reply?.score ?? 0)} level={level} />
        {state.warning && <p role="status" key={state.warning} className={`pop flex gap-2 rounded-2xl p-4 text-lg leading-snug font-bold ${TONE[level]}`}><StateIcon level={level} />{t(state.warning)}</p>}
        <div className="space-y-2">
          {state.lines.slice(-2).map((l) => <p key={`${l.at}${l.text}`} className="pop w-fit max-w-[92%] card rounded-bl-md px-4 py-2.5 text-lg leading-snug">{l.text}</p>)}
          {state.lines.length === 0 && <p>{t("Put the call on speaker. What the caller says will show here.")}</p>}
        </div>
        {reply?.aiNote && <p className="text-base text-soft">{reply.aiNote}</p>}
        <Problem>{guard.error}</Problem>
        <button className="btn mt-auto border-ink bg-white" onClick={guard.stop}>{t("Stop")}</button>
      </section>
    );

  if (asking) {
    const q = QUESTIONS[asking.index]!;
    return (
      <section ref={top} className="flex min-h-full flex-col gap-4">
        <p className="font-bold">{t("Question {n} of {all}", { n: asking.index + 1, all: QUESTIONS.length })}</p>
        <div className="h-2 rounded bg-white" aria-hidden="true"><div className="h-full rounded bg-calm transition-[width] duration-300" style={{ width: `${((asking.index + 1) / QUESTIONS.length) * 100}%` }} /></div>
        <h2 key={q.id} aria-live="polite" className="pop flex-1 pt-2 text-3xl leading-tight">{t(q.text)}</h2>
        <Problem>{error}</Problem>
        <div className="grid grid-cols-2 gap-3">
          <button className="btn min-h-24 bg-ink text-2xl text-white" onClick={() => answer(true)}>{t("Yes")}</button>
          <button className="btn min-h-24 border-ink bg-white text-2xl" onClick={() => answer(false)}>{t("No")}</button>
        </div>
        <button className="min-h-12 font-bold underline" onClick={() => setAsking(asking.index ? { index: asking.index - 1, yes: asking.yes.filter((id) => id !== QUESTIONS[asking.index - 1]!.id) } : null)}>{t("Go back")}</button>
      </section>
    );
  }

  const ask = () => start(() => setAsking({ index: 0, yes: [] }));
  return (
    <section ref={top} className="flex min-h-full flex-col gap-4">
      <h2 className="text-center text-4xl tracking-tight">{t("Is a call worrying you?")}</h2>
      {answers && !closed && <p role="status" className={`pop flex gap-2 rounded-2xl p-4 font-bold ${TONE[answers.level]}`}><StateIcon level={answers.level} />{t(answers.advice)}</p>}
      {aiEnabled ? (
        <>
          <button className="group mx-auto flex flex-col items-center gap-3 rounded-3xl px-6 pt-3 pb-1 text-2xl font-bold" onClick={() => start(guard.startMic)}>
            <span className="relative grid size-28 place-items-center text-white">
              <span className="halo absolute inset-0 rounded-full bg-calm" /><span className="halo absolute inset-0 rounded-full bg-calm" />
              <span data-tone="calm" className="absolute inset-0 rounded-full shadow-[inset_0_2px_3px_rgb(255_255_255/0.4),0_1.2rem_1.8rem_-0.8rem_rgb(6_59_45/0.8)] transition-transform group-active:scale-95" />
              <TabIcon id="mic" className="relative size-12" />
            </span>
            {t("Start listening")}
          </button>
          <p className="text-center">{t("Put the call on speaker first. Short clips are sent to Groq to turn speech into text. Holdline does not keep them.")}</p>
          <button className="btn min-h-16 border-calm bg-white" onClick={ask}>{t("Answer questions instead")}</button>
        </>
      ) : (
        <>
          <button className="btn min-h-28 bg-calm text-2xl text-white" onClick={ask}>{t("Answer {n} quick questions", { n: QUESTIONS.length })}</button>
          <p>{t("Listening is off because the speech service isn't set up here.")}</p>
        </>
      )}
      <Problem>{guard.error}</Problem>
      <div className="mt-auto border-t-2 border-line pt-3">
        <button className="min-h-12 font-bold underline" data-demo="sample" onClick={() => start(guard.playSample)}>{t("Play a sample scam call")}</button>
        <p className="text-base text-soft">{t("Made up, but its warning can still pause your payments.")}</p>
      </div>
    </section>
  );
}
