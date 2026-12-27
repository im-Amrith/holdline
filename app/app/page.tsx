"use client";

import { useState } from "react";
import { ProtectedApp } from "@/components/ProtectedApp";
import { LangProvider } from "@/components/lang";
import { Setup } from "@/components/Setup";
import { Stage } from "@/components/Stage";
import { api, useSaved } from "@/lib/client/api";
import type { CircleView } from "@/lib/types";

export default function ProtectedPage() {
  const [token, setToken] = useSaved("holdline.protected");
  const [view, setView] = useState<CircleView | null>(null);
  if (token === undefined) return null;
  const warned = !!token && !!view?.activeWarningId;
  const family = view?.guardianName ?? "someone you trust";
  return (
    <Stage label="Your phone"
      title={warned ? "A scam warning is on" : "Someone calling about money?"}
      text={warned ? `Payments to anyone new will wait for now. Talk to ${family} before you send anything.` : "Keep Holdline open and put the call on speaker. It listens for scam tricks, and pauses risky payments afterwards."}>
      {token ? (
        <LangProvider phone="protected"><ProtectedApp token={token} onUnknown={() => setToken(null)} onView={setView} /></LangProvider>
      ) : (
        <Setup title="What should we call you?" intro="No account and no password. Holdline remembers this device." action="Start"
          onSubmit={async (d) => setToken((await api<{ token: string }>("circle", null, { name: d.get("name") })).token)}>
          <label className="block font-bold">Your first name<input className="field mt-1 font-normal" name="name" required maxLength={40} autoComplete="given-name" /></label>
        </Setup>
      )}
    </Stage>
  );
}
