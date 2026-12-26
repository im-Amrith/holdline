"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { messageOf } from "@/lib/client/api";
import { Problem } from "./ui";

/** Shown inside the phone. On small screens it also carries the way back home. */
export function Setup({ title, intro, action, children, onSubmit }: { title: string; intro: string; action: string; children: ReactNode; onSubmit: (data: FormData) => Promise<void> }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <main className="flex h-full flex-col gap-4 overflow-y-auto p-6">
      <Link href="/" className="self-start py-2 text-xl font-bold lg:hidden">Holdline</Link>
      <h1 className="text-4xl lg:mt-8">{title}</h1>
      <p>{intro}</p>
      <form
        className="flex flex-1 flex-col gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setBusy(true);
          setError(null);
          try {
            await onSubmit(data);
          } catch (err) {
            setError(messageOf(err));
            setBusy(false);
          }
        }}
      >
        {children}
        <Problem>{error}</Problem>
        <button className="btn min-h-16 bg-calm text-white" disabled={busy}>{action}</button>
      </form>
    </main>
  );
}
