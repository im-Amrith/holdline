import type { Level } from "@/lib/detect";

const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** Circle, triangle, octagon: the state is readable without colour. */
export function StateIcon({ level, className = "size-8 shrink-0" }: { level: Level; className?: string }) {
  if (level === "low") return <svg {...base} className={className}><circle cx="12" cy="12" r="9.5" /><path d="m7.5 12.5 3 3 6-6.5" /></svg>;
  if (level === "medium") return <svg {...base} className={className}><path d="M12 3 22 20.5H2z" /><path d="M12 9.5v5M12 17.6v.1" /></svg>;
  return <svg {...base} className={className}><path d="M8 2.5h8L21.5 8v8L16 21.5H8L2.5 16V8z" /><path d="M7.5 12h9" strokeWidth={3} /></svg>;
}

const PATHS = {
  agent: <><path d="M12 2.500 20 6v5.500c0 5-3.400 8.500-8 10-4.600-1.500-8-5-8-10V6z" /><path d="M8.500 11.500h.1M15.400 11.500h.1M9 15.500c2 1.200 4 1.200 6 0" /></>,
  call: <path d="M5 3h4l1.8 5-2.4 1.6a12 12 0 0 0 6 6L16 13.2l5 1.8v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2z" />,
  mic: <><rect x="9" y="2.5" width="6" height="12" rx="3" /><path d="M5 11.500a7 7 0 0 0 14 0M12 18.500v3" /></>,
  check: <path d="M4 4h16v12H10l-5 4v-4H4zM8 8.5h8M8 12h5" />,
  pay: <path d="M6 4h12M6 9h12M9 4c6 0 6 9.500 0 9.500H6L15 21" />,
  family: <><circle cx="8.500" cy="8" r="3.500" /><path d="M2 20c0-4 3-6 6.500-6s6.500 2 6.500 6M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.500c2.500.8 4 2.700 4 5.500" /></>,
};
export type TabId = keyof typeof PATHS;
export const TabIcon = ({ id, className = "size-6" }: { id: TabId; className?: string }) => <svg {...base} className={className}>{PATHS[id]}</svg>;

/** The Holdline mark: a barrier across a post. */
export const Logo = ({ className = "" }: { className?: string }) => (
  <span className={`inline-flex items-center gap-2.5 text-2xl font-bold tracking-tight ${className}`}>
    <svg viewBox="0 0 32 32" aria-hidden="true" className="size-9 rounded-[0.6rem]"><rect width="32" height="32" fill="#ffc81e" /><rect x="6" y="6" width="4" height="20" fill="#13231e" /><path d="M4 13h24v6H4z" fill="#fff" /><path d="M11 13h5l-3 6h-5zM21 13h5l-3 6h-5z" fill="#b0141b" /></svg>
    Holdline
  </span>
);
