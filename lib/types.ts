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

export type PaymentStatus = "sent" | "held" | "approved" | "blocked" | "cancelled";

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
}
