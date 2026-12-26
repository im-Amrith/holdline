"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Barrier } from "./Barrier";
import { StateIcon } from "./icons";
import { RiskBar } from "./ui";

const STEPS = ["A scammer calls", "Holdline says hang up", "The payment is paused", "Family blocks it"];
const STEP_MS = 3800;
const REDUCED = "(prefers-reduced-motion: reduce)";
const watchMotion = (fn: () => void) => {
  const m = matchMedia(REDUCED);
  m.addEventListener("change", fn);
  return () => m.removeEventListener("change", fn);
};

/** The whole idea in four pictures. Plays by itself until paused; tapping a step shows it and stops. */
export function Story() {
  const [step, setStep] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = useSyncExternalStore(watchMotion, () => matchMedia(REDUCED).matches, () => true);
  const playing = !paused && !reduced;
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => clearTimeout(t);
  }, [playing, step]);

  return (
    <div className="mx-auto w-full max-w-[21rem]">
      <div aria-hidden="true" className="h-[27rem] overflow-hidden rounded-[2.2rem] border-[10px] border-ink bg-mist lg:h-[29rem]">
        <div key={step} className="scene h-full">{SCENES[step]}</div>
      </div>
      <ol className="mt-4 grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button onClick={() => { setStep(i); setPaused(true); }} aria-current={i === step ? "step" : undefined}
              className="flex min-h-20 w-full items-start border-t-6 border-ink/25 pt-1.5 text-left text-base leading-tight aria-[current]:border-ink aria-[current]:font-bold">{s}</button>
          </li>
        ))}
      </ol>
      {!reduced && <button className="min-h-12 text-base font-bold underline" onClick={() => setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>}
    </div>
  );
}

const Bubble = ({ children, delay }: { children: string; delay: number }) => (
  <p className="pop w-fit max-w-[90%] rounded-2xl rounded-bl-none bg-white px-4 py-2.5 text-lg leading-snug" style={{ animationDelay: `${delay}ms` }}>{children}</p>
);

const SCENES = [
  <div key="call" className="flex h-full flex-col gap-3 p-5">
    <p className="text-2xl font-bold">Unknown caller</p>
    <div className="wave text-stop">{Array.from({ length: 13 }, (_, i) => <i key={i} />)}</div>
    <Bubble delay={300}>This is Mumbai police.</Bubble>
    <Bubble delay={1200}>You are under digital arrest.</Bubble>
    <Bubble delay={2100}>Do not tell your family.</Bubble>
  </div>,
  <div key="stop" className="flex h-full flex-col bg-stop p-5 text-white">
    <StateIcon level="high" className="size-20" />
    <p className="mt-4 text-[2.6rem] leading-none font-bold text-nowrap">Hang up now</p>
    <p className="mt-5 text-xl leading-snug font-bold">Real police never arrest anyone on a video call.</p>
  </div>,
  <div key="held" className="h-full bg-caution p-5">
    <p className="text-4xl leading-tight font-bold">We&apos;ve paused this payment</p>
    <Barrier from="Rs 1,500" to="R Kumar" />
    <p className="mt-5 text-xl leading-snug">Your money is still in your account. We&apos;ve asked Meera to check it.</p>
  </div>,
  <div key="family" className="flex h-full flex-col gap-5 p-5">
    <p className="text-3xl leading-tight font-bold">Rs 1,500 to R Kumar</p>
    <RiskBar label="Would have looked normal" value={25} tone="bg-calm" />
    <RiskBar label="With the scam call" value={79} tone="bg-stop" />
    <span className="btn press mt-auto bg-stop text-white">Block</span>
  </div>,
];
