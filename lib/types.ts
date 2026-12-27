import type { Level, SignalId } from "./detect";

export type Role = "protected" | "guardian" | "device";
export type WarningSource = "call" | "message" | "extension";

/** Never holds message text, transcripts or audio. */
export interface Warning {
  id: string;
  /** Epoch ms. */
  at: number;
  score: number;
  level: Level;
  source: WarningSource;
  signals: { id: SignalId; label: string }[];
}

/** `asking`: not sent yet, the agent is waiting for the sender to answer one question. */
export type PaymentStatus = "asking" | "sent" | "held" | "approved" | "blocked" | "cancelled";

/** The same words in both languages, so each phone can show its own. */
export interface Bi {
  en: string;
  hi: string;
}

export type QuestionId = "told_to_pay" | "know_them" | "checked_voice" | "asked_secret";
export type Answer = "yes" | "no" | "unsure";

export interface AgentReport {
  /** "ai": the model chose what to check and do. "rules": the built-in steps ran instead. */
  engine: "ai" | "rules";
  /** Model requests used so far for this payment. */
  calls: number;
  running: boolean;
  /** The rules paused this payment by themselves. The agent can never undo that. */
  rulesHold: boolean;
  steps: { at: number; text: Bi }[];
  question?: { id: QuestionId; answer?: Answer };
  /** For family: at most two sentences, plus one thing to ask. */
  briefing?: Bi;
  askThem?: Bi;
}

export interface Payment {
  id: string;
  payee: string;
  upiId: string;
  /** Rupees. */
  amount: number;
  note: string;
  createdAt: number;
  /** When a held payment was approved, blocked, cancelled or released. */
  decidedAt?: number;
  status: PaymentStatus;
  risk: number;
  riskWithoutWarning: number;
  reasons: string[];
  /** Set only on payments that were held: when the sender may release it alone. */
  releaseAt?: number;
  agent?: AgentReport;
}

/** Family said payments to this UPI ID are fine up to a limit, even while a warning is on. */
export interface Trusted {
  upiId: string;
  payee: string;
  limit: number;
}

export interface Circle {
  id: string;
  protectedName: string;
  guardianName?: string;
  protectedTokenHash: string;
  guardianTokenHash?: string;
  deviceTokenHash?: string;
  pair?: { code: string; role: "guardian" | "device"; expiresAt: number };
  warnings: Warning[];
  payments: Payment[];
  trusted?: Trusted[];
}

/** What GET /api/state returns. No tokens, hashes or pairing codes. */
export interface CircleView {
  role: Role;
  now: number;
  aiEnabled: boolean;
  protectedName: string;
  guardianName: string | null;
  warnings: Warning[];
  /** Id of the warning currently affecting payments, if any. */
  activeWarningId: string | null;
  payments: Payment[];
  trusted: Trusted[];
}
