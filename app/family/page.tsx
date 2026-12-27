"use client";

import { useState, useSyncExternalStore } from "react";
import { GuardianApp } from "@/components/GuardianApp";
import { LangProvider } from "@/components/lang";
import { Setup } from "@/components/Setup";
import { Stage } from "@/components/Stage";
import { api, useSaved } from "@/lib/client/api";
import type { CircleView } from "@/lib/types";

const never = () => () => {};

export default function FamilyPage() {
  const [token, setToken] = useSaved("holdline.guardian");
  const [view, setView] = useState<CircleView | null>(null);
  const code = useSyncExternalStore(never, () => new URLSearchParams(location.search).get("code") ?? "", () => "");
  if (token === undefined) return null;
  const who = view?.protectedName ?? "them";
  const waiting = !!token && !!view?.payments.some((p) => p.status === "held");
  const warned = !!token && !!view?.activeWarningId;
  return (
    <Stage label="Your phone"
      title={waiting ? `Call ${who} before you decide` : warned ? `${who} may need a call` : "You are their second pair of eyes"}
      text={waiting ? "Ask who told them to pay. If it was someone on the phone, block it." : "When a payment looks risky, it waits here for your answer. You see why it was paused, never what was said."}>
      {token ? (
        <LangProvider phone="guardian"><GuardianApp token={token} onUnknown={() => setToken(null)} onView={setView} /></LangProvider>
      ) : (
        <Setup title="Look out for someone" intro="Ask them to open the Family tab in Holdline and read you their code." action="Link our phones"
          onSubmit={async (d) => {
            const r = await api<{ token: string }>("pair", null, { code: d.get("code"), name: d.get("name") });
            history.replaceState(null, "", "/family");
            setToken(r.token);
          }}>
          <label className="block font-bold">Their code<input className="field mt-1 text-2xl font-normal tracking-wider uppercase" name="code" required maxLength={12} defaultValue={code} autoComplete="off" autoCapitalize="characters" /></label>
          <label className="block font-bold">Your first name<input className="field mt-1 font-normal" name="name" required maxLength={40} autoComplete="given-name" /></label>
        </Setup>
      )}
    </Stage>
  );
}
