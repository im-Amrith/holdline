"use client";

import QRCode from "qrcode";
import { useState } from "react";
import { api, messageOf, useSaved } from "@/lib/client/api";
import type { CircleView } from "@/lib/types";
import { FAMILY_PHONE_KEY } from "./CallTab";
import { useLang } from "./lang";
import { clock, Problem } from "./ui";

export function FamilyTab({ token, view }: { token: string; view: CircleView }) {
  const { t } = useLang();
  const [pair, setPair] = useState<{ code: string; expiresAt: number; qr: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [phone, setPhone] = useSaved(FAMILY_PHONE_KEY);

  const create = async () => {
    setError(null);
    try {
      const r = await api<{ code: string; expiresAt: number }>("pair", token, { create: "guardian" });
      setPair({ ...r, qr: await QRCode.toDataURL(`${location.origin}/family?code=${r.code}`, { margin: 1, width: 360 }) });
    } catch (e) {
      setError(messageOf(e));
    }
  };

  return (
    <div className="space-y-6">
      {view.guardianName ? (
        <section className="space-y-2">
          <h2 className="text-3xl">{t("{name} is looking out for you", { name: view.guardianName })}</h2>
          <p>{t("If a payment looks risky, {name} is asked first. They see the payment and why it was paused, never your calls or messages.", { name: view.guardianName })}</p>
        </section>
      ) : (
        <section className="space-y-3">
          <h2 className="text-3xl">{t("Link a family member")}</h2>
          <p>{t("Pick someone you trust. They'll be asked before a risky payment goes out. Never do this because a caller told you to.")}</p>
          {pair && pair.expiresAt > view.now ? (
            <div className="space-y-2">
              <p>{t("On their phone, open Holdline, choose \"I'm the family member\" and type:")}</p>
              <p className="text-4xl font-bold tracking-wider">{pair.code.slice(0, 4)} {pair.code.slice(4)}</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pair.qr} alt="QR code that opens the same link" className="card size-48 p-2" />
              <p className="text-base text-soft">{t("Works once, until {time}.", { time: clock(pair.expiresAt) })}</p>
            </div>
          ) : (
            <button className="btn bg-calm text-white" onClick={create}>{t("Get a code")}</button>
          )}
          <Problem>{error}</Problem>
        </section>
      )}
      <label className="block font-bold">
        {t("Their phone number (optional)")}
        <input className="field mt-1 font-normal" type="tel" maxLength={20} autoComplete="off" value={phone ?? ""} onChange={(e) => setPhone(e.target.value.replace(/[^\d+ ]/g, "") || null)} />
        <span className="mt-1 block text-base font-normal text-soft">{t("For the call button on the warning screen. It stays on this phone.")}</span>
      </label>
    </div>
  );
}
