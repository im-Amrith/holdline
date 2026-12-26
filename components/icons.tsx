import type { Level } from "@/lib/detect";

const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** Circle, triangle, octagon: the state is readable without colour. */
export function StateIcon({ level, className = "size-8 shrink-0" }: { level: Level; className?: string }) {
  if (level === "low") return <svg {...base} className={className}><circle cx="12" cy="12" r="9.5" /><path d="m7.5 12.5 3 3 6-6.5" /></svg>;
  if (level === "medium") return <svg {...base} className={className}><path d="M12 3 22 20.5H2z" /><path d="M12 9.5v5M12 17.6v.1" /></svg>;
  return <svg {...base} className={className}><path d="M8 2.5h8L21.5 8v8L16 21.5H8L2.5 16V8z" /><path d="M7.5 12h9" strokeWidth={3} /></svg>;
}

const PATHS = {
  call: <path d="M5 3h4l1.8 5-2.4 1.6a12 12 0 0 0 6 6L16 13.2l5 1.8v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z" />,
  check: <path d="M4 4h16v12H10l-5 4v-4H4zM8 8.5h8M8 12h5" />,
  pay: <path d="M6 4h12M6 9h12M9 4c6 0 6 9.500 0 9.500H6L15 21" />,
  family: <><circle cx="8.500" cy="8" r="3.500" /><path d="M2 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.500.8 4 2.700 4 5.500" /></>,
};
export type TabId = keyof typeof PATHS;
export const TabIcon = ({ id }: { id: TabId }) => <svg {...base} className="size-6">{PATHS[id]}</svg>;
