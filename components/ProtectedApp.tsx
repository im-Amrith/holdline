"use client";

import { useEffect, useState } from "react";
import type { CircleView } from "@/lib/types";
import { useCircle } from "@/lib/client/api";
import { agoText } from "@/lib/risk";
import { CallTab } from "./CallTab";
import { CheckTab } from "./CheckTab";
import { FamilyTab } from "./FamilyTab";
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
  const [tab, setTab] = useState<TabId>(startTab);
  useEffect(() => {
    if (view) onView?.(view);
  }, [view, onView]);
  if (!view) return <p className="p-5" role="status">{offline ? "Can't reach Holdline. Trying again." : "Opening Holdline"}</p>;

  const active = view.warnings.find((w) => w.id === view.activeWarningId);
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-mist">
      {active ? (
        <StatusBand level={active.level} title={active.level === "high" ? "Scam warning is on" : "Be careful today"} detail={`${active.source === "call" ? "From a call" : "From a message"}, ${agoText(view.now - active.at)}. Risky payments will pause.`} />
      ) : (
        <StatusBand level="low" title="No scam warnings" />
      )}
      <main className="min-h-0 flex-1 overflow-y-auto p-4 pb-5" key={tab}>
        {offline && <Problem>Can&apos;t reach Holdline. Trying again.</Problem>}
        {tab === "call" && <CallTab token={token} aiEnabled={view.aiEnabled} guardianName={view.guardianName} refresh={refresh} />}
        {tab === "check" && <CheckTab token={token} refresh={refresh} />}
        {tab === "pay" && <PayTab token={token} view={view} refresh={refresh} examples={examples} />}
        {tab === "family" && <FamilyTab token={token} view={view} />}
      </main>
      <nav aria-label="Sections" className="grid grid-cols-4 border-t-2 border-line bg-white">
        {TABS.map((t) => (
          <button key={t.id} aria-current={tab === t.id ? "page" : undefined} onClick={() => setTab(t.id)}
            className="flex min-h-16 flex-col items-center justify-center border-t-6 border-transparent -outline-offset-4 aria-[current]:border-calm aria-[current]:font-bold aria-[current]:text-calm">
            <TabIcon id={t.id} />
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}
