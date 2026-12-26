"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { Logo } from "./icons";

/** Time and battery, as on a real phone. Decoration only. */
function StatusBar() {
  const [time, setTime] = useState("");
  useEffect(() => {
    const tick = () => setTime(new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }).replace(/\s?[ap]m/i, ""));
    tick();
    const t = setInterval(tick, 10_000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="statusbar" aria-hidden="true">
      <span className="w-14">{time}</span>
      <span className="absolute top-2.5 left-1/2 h-7 w-24 -translate-x-1/2 rounded-full bg-black" />
      <svg viewBox="0 0 48 14" className="w-12" fill="currentColor"><path d="M0 10h3v4H0zM5 7h3v7H5zM10 4h3v10h-3zM15 0h3v14h-3z" /><rect x="24" y="1" width="20" height="12" rx="3.500" fill="none" stroke="currentColor" strokeWidth="1.500" /><rect x="26.500" y="3.500" width="13" height="7" rx="1.500" /><path d="M45.500 5v4c1.500-.5 1.500-3.500 0-4z" /></svg>
    </div>
  );
}

/** A phone. On a real phone the frame disappears and the app fills the display, unless `framed`. */
export function Device({ children, label, framed = false, className = "" }: { children: ReactNode; label: string; framed?: boolean; className?: string }) {
  return (
    <section aria-label={label} className={`device relative ${framed ? "hardware" : "h-full lg:hardware lg:h-[min(47rem,calc(100dvh-2.5rem))] lg:w-[23.3rem] lg:shrink-0"} ${className}`}>
      <i className="side top-32 -left-[6px] h-9" /><i className="side top-44 -left-[6px] h-14" /><i className="side top-40 -right-[6px] h-20" />
      <div className="device-screen relative h-full overflow-hidden bg-mist text-ink">
        {children}
        <StatusBar />
      </div>
    </section>
  );
}

/** Big screens: the phone in a dark room it lights up, with what is going on in large type beside it. */
export function Stage({ title, text, label, children }: { title: string; text: string; label: string; children: ReactNode }) {
  return (
    <div className="room h-dvh overflow-hidden lg:flex lg:items-center lg:justify-center lg:gap-28 lg:px-10">
      <div className="relative z-10 hidden max-w-[29rem] lg:block">
        <Link href="/" className="inline-block rounded-lg py-2"><Logo /></Link>
        <div key={title} className="pop" role="status">
          <p className="mt-8 text-[3.4rem] leading-[1.04] font-bold tracking-tight text-balance">{title}</p>
          <p className="mt-6 text-xl text-fog">{text}</p>
        </div>
      </div>
      <Device label={label}>{children}</Device>
    </div>
  );
}
