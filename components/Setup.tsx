"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { messageOf } from "@/lib/client/api";
import { Problem } from "./ui";

export function Setup({ title, intro, action, children, onSubmit }: { title: string; intro: string; action: string; children: ReactNode; onSubmit: (data: FormData) => Promise<void> }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-5">
      <Link href="/" className="self-start py-2 text-xl font-bold">Holdline</Link>
      <h1 className="text-4xl">{title}</h1>
      <p>{intro}</p>
      <form
        className="space-y-4"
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
        <button className="btn bg-calm text-white" disabled={busy}>{action}</button>
      </form>
    </main>
  );
}
