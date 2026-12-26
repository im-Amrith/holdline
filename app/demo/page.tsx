"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { GuardianApp } from "@/components/GuardianApp";
import { ProtectedApp } from "@/components/ProtectedApp";
import { Problem } from "@/components/ui";
import { api, messageOf } from "@/lib/client/api";

const EXAMPLES = [
  { payee: "R Kumar", upiId: "rkumar@okaxis", amount: "1500", note: "family" },
  { payee: "S Mehta", upiId: "smehta@okhdfcbank", amount: "1500", note: "family" },
];

/** Both phones on one screen: same components and API as /app and /family, with a fresh circle. */
export default function DemoPage() {
  const [tokens, setTokens] = useState<{ asha: string; meera: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const start = useCallback(async (isStale: () => boolean = () => false) => {
    setTokens(null);
    setError(null);
    try {
      const { token: asha } = await api<{ token: string }>("circle", null, { name: "Asha" });
      const { code } = await api<{ code: string }>("pair", asha, { create: "guardian" });
      const { token: meera } = await api<{ token: string }>("pair", null, { code, name: "Meera" });
      if (!isStale()) setTokens({ asha, meera });
    } catch (e) {
      if (!isStale()) setError(messageOf(e));
    }
  }, []);
  useEffect(() => {
    let stale = false;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void start(() => stale);
    return () => {
      stale = true;
    };
  }, [start]);

  return (
    <main className="mx-auto flex min-h-dvh max-w-[60rem] flex-col gap-2 px-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="py-2 text-2xl font-bold">Holdline</Link>
        <p>Two phones, linked for real. Payments are simulated.</p>
        <button className="btn w-auto border-ink bg-white" onClick={() => start()}>Reset</button>
      </div>
      <Problem>{error}</Problem>
      {tokens && (
        <div className="flex flex-1 flex-wrap justify-center gap-6 lg:justify-between" key={tokens.asha}>
          <Phone title="Asha's phone"><ProtectedApp token={tokens.asha} onUnknown={() => void start()} examples={EXAMPLES} startTab="pay" /></Phone>
          <Phone title="Her daughter Meera's phone"><GuardianApp token={tokens.meera} onUnknown={() => void start()} notifications={false} /></Phone>
        </div>
      )}
    </main>
  );
}

function Phone({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex w-full max-w-[25rem] flex-col">
      <h2 className="mb-2 text-xl">{title}</h2>
      <div className="h-[44rem] max-h-[calc(100dvh-8rem)] min-h-[28rem] overflow-hidden rounded-[2rem] border-[10px] border-ink bg-mist">
        <div className="phone-screen h-full">{children}</div>
      </div>
    </section>
  );
}
