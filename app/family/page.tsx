"use client";

import { useSyncExternalStore } from "react";
import { GuardianApp } from "@/components/GuardianApp";
import { Setup } from "@/components/Setup";
import { api, useSaved } from "@/lib/client/api";

const never = () => () => {};

export default function FamilyPage() {
  const [token, setToken] = useSaved("holdline.guardian");
  const code = useSyncExternalStore(never, () => new URLSearchParams(location.search).get("code") ?? "", () => "");
  if (token === undefined) return null;
  if (token) return <div className="mx-auto h-dvh max-w-xl"><GuardianApp token={token} onUnknown={() => setToken(null)} /></div>;
  return (
    <Setup title="Look out for someone" intro="Ask them to open the Family tab in Holdline and read you their code." action="Link our phones"
      onSubmit={async (d) => {
        const r = await api<{ token: string }>("pair", null, { code: d.get("code"), name: d.get("name") });
        history.replaceState(null, "", "/family");
        setToken(r.token);
      }}>
      <label className="block font-bold">Their code<input className="field mt-1 text-2xl font-normal tracking-wider uppercase" name="code" required maxLength={12} defaultValue={code} autoComplete="off" autoCapitalize="characters" /></label>
      <label className="block font-bold">Your first name<input className="field mt-1 font-normal" name="name" required maxLength={40} autoComplete="given-name" /></label>
    </Setup>
  );
}
