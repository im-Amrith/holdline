"use client";

import { useEffect, useState } from "react";
import type { CircleView } from "@/lib/types";
import { useCircle } from "@/lib/client/api";
import { agoText } from "@/lib/risk";
import { CallTab } from "./CallTab";
import { CheckTab } from "./CheckTab";
import { FamilyTab } from "./FamilyTab";
import { useLang } from "./lang";
import { PaidHelp } from "./PaidHelp";
import { TabIcon, type TabId } from "./icons";
import { PayTab, type Example } from "./PayTab";
import { Problem, StatusBand } from "./ui";

const TABS: { id: TabId; label: string }[] = [
  { id: "call", label: "Call" },
  { id: "check", label: "Check" },
  { id: "pay", label: "Pay" },
  { id: "family", label: "Family" },
];

/** The protected person's phone. Fills its parent, so /app and /demo share it. */
export function ProtectedApp({ token, onUnknown, onView, examples, startTab = "call" }: { token: string; onUnknown: () => void; onView?: (v: CircleView) => void; examples?: Example[]; startTab?: TabId }) {
  const { view, offline, refresh } = useCircle(token, onUnknown);
  const { t, say } = useLang();
  /** Payment id, or "" for help with no payment picked. */
  const [help, setHelp] = useState<string | null>(null);
  const [tab, setTab] = useState<TabId>(startTab);
  useEffect(() => {
    if (view) onView?.(view);
  }, [view, onView]);
  if (!view) return <p className="p-5" role="status">{t(offline ? "Can't reach Holdline. Trying again." : "Opening Holdline")}</p>;

  const active = view.warnings.find((w) => w.id === view.activeWarningId);
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-mist">
      {active ? (
        <StatusBand level={active.level} title={t(active.level === "high" ? "Scam warning is on" : "Be careful today")} detail={t(active.source === "call" ? "From a call, {ago}. Risky payments will pause." : "From a message, {ago}. Risky payments will pause.", { ago: say(agoText(view.now - active.at)) })} />
      ) : (
        <StatusBand level="low" title={t("No scam warnings")} />
      )}
      <main className="min-h-0 flex-1 overflow-y-auto p-5 pt-6" key={tab}>
        {offline && <Problem>{t("Can't reach Holdline. Trying again.")}</Problem>}
        {tab === "call" && <CallTab token={token} aiEnabled={view.aiEnabled} guardianName={view.guardianName} refresh={refresh} onPaid={() => setHelp("")} />}
        {tab === "check" && <CheckTab token={token} aiEnabled={view.aiEnabled} refresh={refresh} />}
        {tab === "pay" && <PayTab token={token} view={view} refresh={refresh} examples={examples} onHelp={setHelp} />}
        {tab === "family" && <FamilyTab token={token} view={view} />}
      </main>
      <nav aria-label={t("Sections")} className="card mx-3 mb-3 grid grid-cols-4 gap-1 rounded-[1.6rem] p-1.5">
        {TABS.map((x) => (
          <button key={x.id} data-demo={`tab-${x.id}`} aria-current={tab === x.id ? "page" : undefined} onClick={() => setTab(x.id)}
            className="flex min-h-15 flex-col items-center justify-center rounded-[1.2rem] text-base -outline-offset-4 transition-colors duration-200 aria-[current]:bg-calm aria-[current]:font-bold aria-[current]:text-white">
            <TabIcon id={x.id} />
            {t(x.label)}
          </button>
        ))}
      </nav>
      {help !== null && <PaidHelp view={view} paymentId={help} onClose={() => setHelp(null)} />}
    </div>
  );
}
