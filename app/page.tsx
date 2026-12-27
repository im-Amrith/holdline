import Link from "next/link";
import { Logo, StateIcon } from "@/components/icons";
import { Story } from "@/components/Story";
import { RiskBar } from "@/components/ui";

export default function Home() {
  return (
    <main className="room overflow-hidden">
      <div className="mx-auto grid min-h-dvh w-full max-w-[72rem] items-center gap-14 px-5 py-6 lg:grid-cols-[1.25fr_1fr] lg:gap-20 lg:px-10">
        <div className="relative z-10 space-y-6">
          <Logo />
          <h1 className="text-[2.9rem] leading-[1] tracking-tight lg:pt-4 lg:text-[4.2rem]">The scam warning that follows the money</h1>
          <p className="max-w-xl text-lg text-fog lg:text-[1.35rem]">
            Holdline spots a scam while it happens. If you then try to pay someone, it checks, pauses the payment and asks your family first.
          </p>
          <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:max-w-xl">
            <Link href="/app" className="btn min-h-18 bg-caution text-ink">Protect me</Link>
            <Link href="/family" className="btn min-h-18 border-white/50 bg-white/5 text-white">I&apos;m the family member</Link>
          </div>
          <p className="text-fog">
            Just looking? <Link href="/demo" className="inline-block py-3 font-bold text-white underline underline-offset-4">See both phones side by side</Link>
          </p>
        </div>
        <Story />
      </div>

      <section className="relative z-10 mx-auto max-w-[72rem] px-5 pt-16 pb-24 lg:px-10 lg:pt-24">
        <h2 className="text-4xl tracking-tight lg:text-6xl">Same payment, same amount. <span className="block">A different decision.</span></h2>
        <div className="mt-10 grid items-center gap-5 text-ink lg:grid-cols-[1fr_auto_1fr]">
          <Slip title="Payment sent" level="low" risk={25} tone="bg-calm" label="On an ordinary day" />
          <p className="px-4 py-2 text-center text-xl font-bold text-caution lg:max-w-44">Then a scam call comes in</p>
          <Slip title="Payment paused" level="medium" risk={79} tone="bg-stop" label="4 minutes after the call" />
        </div>
        <div className="mt-20 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="text-4xl tracking-tight">An agent that investigates</h2>
            <p className="mt-4 text-xl text-fog">After a scam warning, the Guardian Agent checks the call, past payments and the amount. It asks one plain question, then tells your family what it found, in English or Hindi.</p>
          </div>
          <div>
            <h2 className="text-4xl tracking-tight">What AI can&apos;t do</h2>
            <ul className="mt-4 space-y-2 text-xl text-fog">
              <li>Approve or release a payment</li>
              <li>Clear a scam warning</li>
              <li>Undo a pause made by the built-in rules</li>
            </ul>
            <p className="mt-4 text-xl font-bold text-caution">Only a person can release a paused payment.</p>
          </div>
        </div>
        <p className="mt-10 max-w-2xl text-xl text-fog">Family sees why a payment was paused, never what was said on the call. Payments here are simulated, so no real money moves.</p>
      </section>
    </main>
  );
}

function Slip({ title, level, risk, tone, label }: { title: string; level: "low" | "medium"; risk: number; tone: string; label: string }) {
  return (
    <article className="card overflow-hidden rounded-[2rem]">
      <p data-tone={level === "low" ? "calm" : "caution"} className={`flex items-center gap-3 px-6 py-4 text-2xl font-bold ${level === "low" ? "text-white" : "text-ink"}`}><StateIcon level={level} />{title}</p>
      <div className="space-y-5 p-6">
        <div>
          <p className="text-5xl font-bold tracking-tight">Rs 1,500</p>
          <p className="mt-1 text-xl">to <strong>R Kumar</strong>, &quot;family&quot;</p>
        </div>
        <RiskBar label={label} value={risk} tone={tone} />
      </div>
    </article>
  );
}
