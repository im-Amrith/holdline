import Link from "next/link";
import { Story } from "@/components/Story";

export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col bg-caution">
      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-5 py-6 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:px-10">
        <div className="space-y-5">
          <p className="text-2xl font-bold">Holdline</p>
          <h1 className="text-[2.6rem] leading-[1.05] lg:text-6xl">The scam warning that follows the money</h1>
          <p className="max-w-xl text-lg lg:text-xl">
            Holdline spots a scam while it happens. If you then try to pay someone, it pauses the payment and asks your family first.
          </p>
          <div className="grid gap-3 pt-2 sm:grid-cols-2 lg:max-w-xl">
            <Link href="/app" className="btn min-h-16 bg-ink text-white">Protect me</Link>
            <Link href="/family" className="btn min-h-16 border-ink bg-white">I&apos;m the family member</Link>
          </div>
          <p>
            Just looking? <Link href="/demo" className="inline-block py-3 font-bold underline">See both phones side by side</Link>
          </p>
        </div>
        <Story />
      </div>
    </main>
  );
}
