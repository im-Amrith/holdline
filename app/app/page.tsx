"use client";

import { ProtectedApp } from "@/components/ProtectedApp";
import { Setup } from "@/components/Setup";
import { api, useSaved } from "@/lib/client/api";

export default function ProtectedPage() {
  const [token, setToken] = useSaved("holdline.protected");
  if (token === undefined) return null;
  if (token) return <div className="mx-auto h-dvh max-w-xl"><ProtectedApp token={token} onUnknown={() => setToken(null)} /></div>;
  return (
    <Setup title="Let's set up your phone" intro="No account and no password. Holdline remembers this phone." action="Start"
      onSubmit={async (d) => setToken((await api<{ token: string }>("circle", null, { name: d.get("name") })).token)}>
      <label className="block font-bold">Your first name<input className="field mt-1 font-normal" name="name" required maxLength={40} autoComplete="given-name" /></label>
    </Setup>
  );
}
