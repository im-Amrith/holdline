import { describe, expect, it } from "vitest";
import { agoText, decay, screenPayment, usualAmount } from "@/lib/risk";
import type { Payment, Warning } from "@/lib/types";

const H = 3_600_000;
const NOW = 1_800_000_000_000;
const kumar = { payee: "R Kumar", upiId: "rkumar@okaxis", amount: 1500, note: "family" };
const warn = (ageH = 0, score = 85, over: Partial<Warning> = {}): Warning => ({ id: `w${ageH}`, at: NOW - ageH * H, score, level: "high", source: "call", signals: [], ...over });
const paid = (ageH: number, over: Partial<Payment> = {}): Payment => ({ id: "p", ...kumar, createdAt: NOW - ageH * H, status: "sent", risk: 0, riskWithoutWarning: 0, reasons: [], ...over });

describe("screenPayment", () => {
  it("sends Rs 1,500 to R Kumar when there is no warning", () => {
    expect(screenPayment(kumar, [], [], NOW)).toMatchObject({ hold: false, risk: 25, riskWithoutWarning: 25 });
  });

  it("holds the same payment after a scam call and reports both numbers", () => {
    const s = screenPayment(kumar, [], [warn(4 / 60)], NOW);
    expect(s).toMatchObject({ hold: true, risk: 79, riskWithoutWarning: 25 });
    expect(s.reasons[0]).toBe("A likely scam call was detected 4 minutes ago.");
  });

  it("stops holding once the warning has expired", () => {
    expect(screenPayment(kumar, [], [warn(24)], NOW)).toMatchObject({ hold: false, risk: 25 });
  });

  it("uses only the strongest active warning", () => {
    expect(screenPayment(kumar, [], [warn(0), warn(1), warn(3, 50)], NOW).risk).toBe(79);
  });

  it("halves the warning for a payee paid before it", () => {
    expect(screenPayment(kumar, [paid(48)], [warn(1)], NOW)).toMatchObject({ hold: false, risk: 36, riskWithoutWarning: 0 });
  });

  it("does not trust a payee first paid after the warning", () => {
    expect(screenPayment(kumar, [paid(0.5)], [warn(1)], NOW).risk).toBe(79);
    // Asked for before the warning but approved after it: still not known.
    expect(screenPayment(kumar, [paid(2, { status: "approved", decidedAt: NOW - 0.5 * H })], [warn(1)], NOW).risk).toBe(79);
  });

  it("uses the earliest active warning to decide who is known", () => {
    expect(screenPayment(kumar, [paid(3)], [warn(1), warn(5)], NOW).risk).toBe(79);
  });

  it("matches payees by UPI ID, not by name", () => {
    expect(screenPayment({ ...kumar, upiId: "someone.else@ybl" }, [paid(48)], [warn(1)], NOW).hold).toBe(true);
    expect(screenPayment({ ...kumar, upiId: "RKumar@OKAXIS" }, [paid(48)], [warn(1)], NOW).hold).toBe(false);
  });

  it("ignores payments that never completed", () => {
    expect(screenPayment(kumar, [paid(48, { status: "blocked" })], [], NOW).risk).toBe(25);
  });

  it("holds a new payee at 3x the usual amount even without a warning", () => {
    expect(screenPayment({ ...kumar, amount: 3000 }, [], [], NOW)).toMatchObject({ hold: true, risk: 48 });
    expect(screenPayment({ ...kumar, amount: 10000 }, [], [], NOW).risk).toBe(66);
  });

  it("adds scam wording in the payee or note", () => {
    const s = screenPayment({ ...kumar, payee: "CBI Officer", note: "arrest warrant fine urgent" }, [], [], NOW);
    expect(s.hold).toBe(true);
    expect(s.riskWithoutWarning).toBe(s.risk);
  });
});

describe("helpers", () => {
  it("decays from 2 h to 24 h", () => {
    expect([0, 2, 13, 24, 30].map((h) => decay(h * H))).toEqual([1, 1, 0.5, 0, 0]);
  });
  it("takes the median of completed payments", () => {
    expect(usualAmount([])).toBe(1000);
    expect(usualAmount([paid(1, { amount: 100 }), paid(1, { amount: 300 }), paid(1, { amount: 9000, status: "held" })])).toBe(200);
  });
  it("writes ages in words", () => {
    expect([0, 60_000, 5 * 60_000, H, 5 * H].map(agoText)).toEqual(["just now", "1 minute ago", "5 minutes ago", "1 hour ago", "5 hours ago"]);
  });
});
