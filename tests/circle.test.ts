import { describe, expect, it } from "vitest";
import { addWarning, clearWarning, createPairCode, decide, hashToken, newCircle, pay, redeemPairCode, roleOf, viewFor } from "@/lib/circle";
import { scoreRules } from "@/lib/detect";

const NOW = 1_800_000_000_000;
const MIN = 60_000;
const H = 60 * MIN;
const mehta = { payee: "S Mehta", upiId: "smehta@okaxis", amount: 1500, note: "family" };
const scam = scoreRules("This is CBI. You are under digital arrest. Do not tell your family. Transfer to the RBI safe account.");

function linked() {
  const { circle, token } = newCircle("Asha");
  const { code } = createPairCode(circle, "protected", "guardian", NOW);
  const g = redeemPairCode([circle], code, "Meera", NOW);
  return { c: circle, token, guardianToken: g.token, code };
}
function held() {
  const x = linked();
  addWarning(x.c, scam, "call", NOW);
  return { ...x, p: pay(x.c, "protected", mehta, NOW + MIN) };
}

describe("pairing", () => {
  it("stores only token hashes and gives each token its role", () => {
    const { c, token, guardianToken } = linked();
    expect(JSON.stringify(c)).not.toContain(token);
    expect(JSON.stringify(c)).not.toContain(guardianToken);
    expect([token, guardianToken, "x"].map((t) => roleOf(c, hashToken(t)))).toEqual(["protected", "guardian", null]);
  });
  it("codes are single use, expire, and accept spaces or lower case", () => {
    const { c, code } = linked();
    expect(() => redeemPairCode([c], code, "Eve", NOW)).toThrow(/wrong or has expired/);
    const { circle } = newCircle("Asha");
    const p = createPairCode(circle, "protected", "guardian", NOW);
    expect(() => redeemPairCode([circle], p.code, "Late", NOW + 10 * MIN)).toThrow();
    expect(redeemPairCode([circle], `${p.code.slice(0, 4)} ${p.code.slice(4)}`.toLowerCase(), "Meera", NOW).role).toBe("guardian");
  });
  it("won't replace a linked guardian, and guardians can't create codes", () => {
    const { c } = linked();
    expect(() => createPairCode(c, "protected", "guardian", NOW)).toThrow(/already linked/);
    expect(() => createPairCode(c, "guardian", "device", NOW)).toThrow(/Only the protected/);
  });
});

describe("payments and decisions", () => {
  it("holds after a warning; the guardian can block, once", () => {
    const { c, p } = held();
    expect(p.status).toBe("held");
    expect(decide(c, "guardian", "block", p.id, NOW + 2 * MIN).status).toBe("blocked");
    expect(() => decide(c, "guardian", "block", p.id, NOW)).toThrow(/already blocked/);
    expect(() => decide(c, "guardian", "approve", p.id, NOW)).toThrow(/already blocked/);
  });
  it("rejects a second approval", () => {
    const { c, p } = held();
    decide(c, "guardian", "approve", p.id, NOW);
    expect(() => decide(c, "guardian", "approve", p.id, NOW)).toThrow(/already approved/);
  });
  it("keeps the roles apart", () => {
    const { c, p } = held();
    expect(() => pay(c, "guardian", mehta, NOW)).toThrow(/Only the protected/);
    expect(() => pay(c, "device", mehta, NOW)).toThrow();
    for (const a of ["approve", "block"] as const) expect(() => decide(c, "protected", a, p.id, NOW)).toThrow(/Only the family/);
    for (const a of ["cancel", "release"] as const) expect(() => decide(c, "guardian", a, p.id, NOW)).toThrow(/Only the protected/);
    expect(p.status).toBe("held");
  });
  it("releases after 24 h with a silent guardian, 1 h without one", () => {
    const { c, p } = held();
    expect(() => decide(c, "protected", "release", p.id, NOW + 23 * H)).toThrow(/yet/);
    expect(decide(c, "protected", "release", p.id, NOW + 25 * H).status).toBe("sent");
    const { circle } = newCircle("Ravi");
    addWarning(circle, scam, "message", NOW);
    const q = pay(circle, "protected", mehta, NOW);
    expect(() => decide(circle, "protected", "release", q.id, NOW + 59 * MIN)).toThrow();
    expect(decide(circle, "protected", "release", q.id, NOW + H).status).toBe("sent");
  });
});

describe("warnings", () => {
  it("stores no message text", () => {
    const { circle } = newCircle("Asha");
    const w = addWarning(circle, scam, "message", NOW)!;
    expect(Object.keys(w).sort()).toEqual(["at", "id", "level", "score", "signals", "source"]);
    expect(w.signals.every((s) => Object.keys(s).sort().join() === "id,label")).toBe(true);
  });
  it("ignores low results and merges one call into one warning", () => {
    const { circle } = newCircle("Asha");
    expect(addWarning(circle, scoreRules("See you at dinner"), "message", NOW)).toBeNull();
    addWarning(circle, scoreRules("This is the police"), "call", NOW);
    addWarning(circle, scam, "call", NOW + MIN);
    expect(circle.warnings).toHaveLength(1);
    expect(circle.warnings[0]).toMatchObject({ score: scam.score, level: "high", at: NOW });
    addWarning(circle, scam, "call", NOW + 11 * MIN);
    expect(circle.warnings).toHaveLength(2);
  });
  it("only the guardian can clear one", () => {
    const { c } = held();
    const id = c.warnings[0]!.id;
    expect(() => clearWarning(c, "protected", id)).toThrow(/Only the family/);
    clearWarning(c, "guardian", id);
    expect(c.warnings).toHaveLength(0);
  });
});

describe("viewFor", () => {
  it("hides secrets from everyone and everyday payments from the guardian", () => {
    const { c } = linked();
    pay(c, "protected", { ...mehta, payee: "Milk shop", upiId: "milk@ybl", amount: 100 }, NOW);
    addWarning(c, scam, "call", NOW);
    pay(c, "protected", mehta, NOW);
    expect(viewFor(c, "protected", NOW, false).payments).toHaveLength(2);
    expect(viewFor(c, "guardian", NOW, false).payments.map((p) => p.payee)).toEqual(["S Mehta"]);
    expect(viewFor(c, "device", NOW, false).payments).toEqual([]);
    expect(JSON.stringify(viewFor(c, "guardian", NOW, false))).not.toMatch(/Hash|token/i);
  });
});
