import Link from "next/link";
import { Barrier } from "@/components/Barrier";

export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col bg-caution">
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center gap-4 px-5 py-5 sm:gap-6">
        <p className="text-2xl font-bold">Holdline</p>
        <h1 className="text-4xl sm:text-6xl">The scam warning that follows the money</h1>
        <Barrier from="You" to="Someone new" />
        <p className="max-w-xl text-lg sm:text-xl">
          Holdline spots a scam while it happens. If you then try to pay someone, it pauses the payment and asks your family first.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/app" className="btn bg-ink text-white">Protect me</Link>
          <Link href="/family" className="btn border-ink bg-white">I&apos;m the family member</Link>
        </div>
      </div>
      <footer className="bg-ink px-5 py-4 text-white">
        <p className="mx-auto max-w-3xl">
          Just looking? <Link href="/demo" className="inline-block py-2 font-bold underline">See both phones side by side</Link>. No real money moves.
        </p>
      </footer>
    </main>
  );
}
