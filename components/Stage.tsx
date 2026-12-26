import Link from "next/link";
import type { ReactNode } from "react";

/** A phone around the app on a big screen. On a real phone it disappears and the app fills the display. */
export function Device({ children, label }: { children: ReactNode; label: string }) {
  return (
    <section aria-label={label} className="device h-full lg:h-[min(46rem,calc(100dvh-2rem))] lg:w-[23rem] lg:shrink-0 lg:rounded-[2.4rem] lg:border-[10px] lg:border-ink lg:shadow-[0_0_0_2px_#4a5a54,0_1.5rem_3rem_-1rem_rgb(19_35_30/0.45)]">
      <div className="device-screen h-full overflow-hidden bg-mist lg:rounded-[1.85rem]">{children}</div>
    </section>
  );
}

/** Big screens: the phone, with what is going on in large type beside it. */
export function Stage({ title, text, alert = false, label, children }: { title: string; text: string; alert?: boolean; label: string; children: ReactNode }) {
  return (
    <div className={`h-dvh transition-colors duration-700 lg:flex lg:items-center lg:justify-center lg:gap-20 lg:px-10 ${alert ? "lg:bg-caution" : "lg:bg-mist"}`}>
      <div className="hidden max-w-[28rem] lg:block">
        <Link href="/" className="inline-block py-2 text-2xl font-bold">Holdline</Link>
        <p className="mt-6 text-5xl leading-[1.1] font-bold text-balance" role="presentation">{title}</p>
        <p className="mt-5 text-xl">{text}</p>
      </div>
      <Device label={label}>{children}</Device>
    </div>
  );
}
