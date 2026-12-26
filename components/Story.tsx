"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Barrier } from "./Barrier";
import { StateIcon } from "./icons";
import { Device } from "./Stage";
import { RiskBar } from "./ui";

const STEPS = ["A scammer calls", "Holdline says hang up", "The payment is paused", "Family blocks it"];
const STEP_MS = 4200;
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
  const tilt = useRef<HTMLDivElement>(null);
  const reduced = useSyncExternalStore(watchMotion, () => matchMedia(REDUCED).matches, () => true);
  const playing = !paused && !reduced;
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setStep((s) => (s + 1) % STEPS.length), STEP_MS);
    return () => clearTimeout(t);
  }, [playing, step]);
  // The phone leans a little towards the pointer.
  useEffect(() => {
    if (reduced) return;
    const move = (e: PointerEvent) => {
      tilt.current?.style.setProperty("--rx", (e.clientX / innerWidth - 0.5).toFixed(3));
      tilt.current?.style.setProperty("--ry", (e.clientY / innerHeight - 0.5).toFixed(3));
    };
    addEventListener("pointermove", move);
    return () => removeEventListener("pointermove", move);
  }, [reduced]);

  return (
    <div className="rise relative mx-auto w-full max-w-[21rem]">
      <div ref={tilt} className="tilt" aria-hidden="true">
        <Device framed label="Example" className="mx-auto h-[36rem] w-[18.5rem]">
          <div key={step} className="scene h-full">{SCENES[step]}</div>
        </Device>
      </div>
      <ol className="relative mt-8 grid grid-cols-4 gap-2">
        {STEPS.map((s, i) => (
          <li key={s}>
            <button onClick={() => { setStep(i); setPaused(true); }} aria-current={i === step ? "step" : undefined}
              className="flex min-h-20 w-full items-start border-t-4 border-white/25 pt-2 text-left text-base leading-tight text-fog transition-colors aria-[current]:border-caution aria-[current]:font-bold aria-[current]:text-white">{s}</button>
          </li>
        ))}
      </ol>
      {!reduced && <button className="relative min-h-12 text-base font-bold underline" onClick={() => setPaused(!paused)}>{paused ? "Play" : "Pause"}</button>}
    </div>
  );
}

const Bubble = ({ children, delay }: { children: string; delay: number }) => (
  <p className="card pop w-fit max-w-[92%] rounded-bl-md px-4 py-2.5 text-lg leading-snug" style={{ animationDelay: `${delay}ms` }}>{children}</p>
);
const pad = "flex h-full flex-col px-5 pb-6 pt-[calc(var(--safe-top)+1rem)]";

// `role` matches the real full-screen states, so the phone lights the room the same way.
const SCENES = [
  <div key="call" className={`${pad} gap-3`}>
    <p className="text-3xl font-bold tracking-tight">Unknown caller</p>
    <div className="wave my-2 text-stop">{Array.from({ length: 13 }, (_, i) => <i key={i} />)}</div>
    <Bubble delay={300}>This is Mumbai police.</Bubble>
    <Bubble delay={1300}>You are under digital arrest.</Bubble>
    <Bubble delay={2300}>Do not tell your family.</Bubble>
  </div>,
  <div key="stop" role="alertdialog" data-tone="stop" className={`${pad} text-white`}>
    <StateIcon level="high" className="shake size-20" />
    <p className="mt-5 text-[2.6rem] leading-none font-bold tracking-tight text-nowrap">Hang up now</p>
    <p className="mt-5 text-xl leading-snug font-bold">Real police never arrest anyone on a video call.</p>
    <span className="btn mt-auto min-h-16 bg-white text-stop">Call Meera</span>
  </div>,
  <div key="held" role="alertdialog" data-tone="caution" className={pad}>
    <p className="text-[2.1rem] leading-[1.08] font-bold tracking-tight">We&apos;ve paused this payment</p>
    <Barrier from="Rs 1,500" to="R Kumar" />
    <p className="mt-5 text-xl leading-snug font-bold">Your money is still in your account.</p>
    <p className="mt-2 text-lg">We&apos;ve asked Meera to check it.</p>
  </div>,
  <div key="family" className={`${pad} gap-5`}>
    <div><p className="text-5xl font-bold tracking-tight">Rs 1,500</p><p className="mt-1 text-xl">to <strong>R Kumar</strong></p></div>
    <RiskBar label="Would have looked normal" value={25} tone="bg-calm" />
    <RiskBar label="With the scam call" value={79} tone="bg-stop" />
    <span className="btn press mt-auto min-h-16 bg-stop text-white">Block</span>
  </div>,
];
