import { afterEach, describe, expect, it, vi } from "vitest";
import { answerQuestion, cleanText, investigate, MAX_CALLS } from "@/lib/agent";
import { decide, newCircle, pay, trustPayee, viewFor } from "@/lib/circle";
import { complaintDraft } from "@/lib/complaint";
import { phrase, signalHi, t } from "@/lib/i18n";
import { RULES } from "@/lib/detect/rules";
import { screenPayment } from "@/lib/risk";
import type { Circle, Payment } from "@/lib/types";

const run = <T,>(f: () => T) => f();
const DAY = 86_400_000;

function setup(warned = true): Circle {
  const { circle } = newCircle("Asha");
  circle.guardianTokenHash = "g";
  circle.guardianName = "Meera";
  const old: Payment = { id: "old", payee: "Arjun", upiId: "arjun@okicici", amount: 1500, note: "", createdAt: Date.now() - 30 * DAY, status: "sent", risk: 0, riskWithoutWarning: 0, reasons: [] };
  circle.payments = [old];
  if (warned) circle.warnings = [{ id: "w", at: Date.now() - 4 * 60_000, score: 85, level: "high", source: "call", signals: [{ id: "secrecy", label: "Tells you to keep it secret" }] }];
  return circle;
}
const NEW = { payee: "Ramesh Gupta", upiId: "rgupta@okaxis", amount: 1500, note: "family" };
const KNOWN = { payee: "Arjun", upiId: "arjun@okicici", amount: 1500, note: "" };

const tool = (name: string, args: object) => Response.json({ choices: [{ message: { tool_calls: [{ id: "c1", type: "function", function: { name, arguments: JSON.stringify(args) } }] } }] });
const WORDS = {
  briefing_en: "[SENDER] had a scam call 4 minutes before paying [PAYEE].", briefing_hi: "[PAYEE] को पैसे भेजने से 4 मिनट पहले [SENDER] को ठग का कॉल आया।",
  ask_them_en: "Who asked you to pay [PAYEE]?", ask_them_hi: "[PAYEE] को पैसे भेजने को किसने कहा?",
};
function groq(replies: (() => Response | Promise<Response>)[]) {
  vi.stubEnv("GROQ_API_KEY", "test-key");
  const sent: string[] = [];
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
    sent.push(String(init.body));
    return (replies[sent.length - 1] ?? (() => new Response("", { status: 500 })))();
  });
  return sent;
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("when the agent runs", () => {
  it("skips everyday payments", () => {
    const c = setup(false);
    expect(pay(c, "protected", KNOWN, Date.now())).toMatchObject({ status: "sent" });
    expect(c.payments[0]!.agent).toBeUndefined();
  });
  it("waits on a known payee during a warning, and doesn't alert family yet", async () => {
    const c = setup();
    const p = pay(c, "protected", KNOWN, Date.now());
    expect(p.status).toBe("asking");
    await investigate(c, p, false, run);
    expect(p.status).toBe("asking");
    expect(viewFor(c, "guardian", Date.now(), false).payments).toHaveLength(0);
  });
});

describe("without AI", () => {
  it("runs every built-in step, asks a question and says AI was off", async () => {
    const c = setup();
    const p = pay(c, "protected", NEW, Date.now());
    await investigate(c, p, false, run);
    expect(p.agent).toMatchObject({ engine: "rules", calls: 0, running: false, question: { id: "told_to_pay" } });
    expect(p.agent!.steps.map((s) => s.text.en).join("\n")).toMatch(/4 min old, 85 out of 100[\s\S]*never been paid[\s\S]*ordinary[\s\S]*built-in rules decided[\s\S]*Asked Asha/);
    expect(p.agent!.steps.every((s) => /[\u0900-\u097f]/.test(s.text.hi))).toBe(true);
  });
  it.each([["yes", "held"], ["unsure", "held"], ["no", "sent"]] as const)("answer %s on a payment the rules allow: %s", async (a, status) => {
    const c = setup();
    const p = pay(c, "protected", KNOWN, Date.now());
    await investigate(c, p, false, run);
    await answerQuestion(c, p, a, false, run);
    expect(p.status).toBe(status);
    expect(p.releaseAt !== undefined).toBe(status === "held");
  });
  it("can't undo a pause made by the rules, whatever the answer", async () => {
    const c = setup();
    const p = pay(c, "protected", NEW, Date.now());
    await investigate(c, p, false, run);
    await answerQuestion(c, p, "no", false, run);
    expect(p.status).toBe("held");
    await expect(answerQuestion(c, p, "yes", false, run)).rejects.toThrow(/isn't waiting/);
  });
  it("lets the sender cancel, but not release, while a question is open", async () => {
    const c = setup();
    const p = pay(c, "protected", KNOWN, Date.now());
    expect(() => decide(c, "protected", "release", p.id, Date.now())).toThrow(/answer the question/);
    expect(() => decide(c, "guardian", "approve", p.id, Date.now())).toThrow(/answer the question/);
    expect(decide(c, "protected", "cancel", p.id, Date.now()).status).toBe("cancelled");
  });
});

describe("with AI", () => {
  it("lets the model pick lookups, the question and the briefing, then updates after the answer", async () => {
    const sent = groq([
      () => tool("look_up", { what: ["payee_history"] }),
      () => tool("act", { question: "know_them", ...WORDS }),
      () => tool("brief_family", { ...WORDS, briefing_en: "[SENDER] doesn't know [PAYEE]." }),
    ]);
    const c = setup();
    const p = pay(c, "protected", NEW, Date.now());
    await investigate(c, p, true, run);
    expect(p.agent).toMatchObject({ engine: "ai", calls: 2, question: { id: "know_them" }, briefing: { en: "Asha had a scam call 4 minutes before paying Ramesh Gupta." } });
    expect(p.agent!.steps).toHaveLength(4); // warning, history, kept paused, asked
    await answerQuestion(c, p, "no", true, run);
    expect(p.status).toBe("held");
    expect(p.agent).toMatchObject({ calls: 3, running: false, briefing: { en: "Asha doesn't know Ramesh Gupta." } });
    // Names, UPI IDs and notes about people never leave.
    expect(sent.join()).not.toMatch(/Asha|Ramesh|Gupta|rgupta|Meera/);
    expect(sent).toHaveLength(MAX_CALLS);
  });
  it("has no tool that approves, releases or clears", async () => {
    const sent = groq([() => tool("look_up", { what: [] }), () => tool("approve_payment", { id: "x" }), () => tool("approve_payment", {})]);
    const c = setup();
    const p = pay(c, "protected", NEW, Date.now());
    await investigate(c, p, true, run);
    expect(p.status).toBe("held");
    expect(p.agent!.engine).toBe("rules");
    const names = sent.flatMap((b) => (JSON.parse(b).tools as { function: { name: string } }[]).map((x) => x.function.name));
    expect([...new Set(names)].sort()).toEqual(["act", "look_up"]);
  });
  it("falls back within the request limit when every request fails", async () => {
    const sent = groq([]);
    const c = setup();
    const p = pay(c, "protected", NEW, Date.now());
    await investigate(c, p, true, run);
    expect(sent.length).toBeLessThanOrEqual(MAX_CALLS);
    expect(p.agent).toMatchObject({ engine: "rules", running: false, question: { id: "told_to_pay" } });
    expect(p.agent!.steps.map((s) => s.text.en).join()).toMatch(/AI didn't answer in time/);
  });
  it("leaves a payment alone if it was blocked while the agent was looking", async () => {
    const c = setup();
    const p = pay(c, "protected", NEW, Date.now());
    groq([() => tool("look_up", { what: [] }), () => { decide(c, "guardian", "block", p.id, Date.now()); return tool("act", { question: "told_to_pay", ...WORDS }); }]);
    await investigate(c, p, true, run);
    expect(p.status).toBe("blocked");
    expect(p.agent!.question).toBeUndefined();
  });
});

describe("cleanText", () => {
  const v = { sender: "Asha", payee: "R Kumar" };
  it("refuses reassurance, links, made-up numbers and unknown placeholders", () => {
    const facts = JSON.stringify({ amount_rupees: 1500, minutes_old: 4 });
    expect(cleanText("[SENDER] sent Rs 1,500 after a call.", facts, v)).toBe("Asha sent Rs 1,500 after a call.");
    for (const bad of ["This looks genuine to me.", "You can approve this one.", "It is safe to send now.", "यह सुरक्षित है, भेज दें।", "See https://x.test for more", "She has lost Rs 90,000 already.", "Call [PHONE_1] right now."]) expect(cleanText(bad, facts, v)).toBeNull();
  });
});

describe("complaint draft", () => {
  it("uses only stored facts and leaves the rest blank", () => {
    const c = setup();
    const p = { ...pay(c, "protected", KNOWN, Date.now()), status: "sent" as const };
    const en = complaintDraft(p, c.warnings, "en");
    expect(en).toMatch(/Rs 1,500/);
    expect(en).toMatch(/arjun@okicici/);
    expect(en).toMatch(/UTR\): _+/);
    expect(en).toMatch(/Tells you to keep it secret/);
    expect(complaintDraft(p, c.warnings, "hi")).toMatch(/बात छिपाने को कहना/);
    expect(complaintDraft(null, [], "en")).toMatch(/Paid to: _+/);
  });
});

describe("Hindi", () => {
  it("covers every scam sign and every reason risk.ts can give", () => {
    for (const r of RULES) expect(signalHi(r.label), r.label).not.toBe(r.label);
    const c = setup();
    const s = screenPayment({ payee: "Customs", upiId: "x@ybl", amount: 90000, note: "customs duty urgent" }, c.payments, c.warnings, Date.now());
    for (const r of s.reasons) expect(phrase("hi", r), r).toMatch(/[\u0900-\u097f]/);
    expect(t("hi", "{name} needs you", { name: "Asha" })).toMatch(/^Asha को/);
  });
});

describe("trusted payees", () => {
  const approve = (c: Circle) => {
    const p = pay(c, "protected", NEW, Date.now());
    decide(c, "guardian", "approve", p.id, Date.now());
    return p;
  };
  it("only family can trust, and only after approving", () => {
    const c = setup();
    const p = pay(c, "protected", NEW, Date.now());
    expect(() => trustPayee(c, "guardian", p.id, 1500)).toThrow(/after approving/);
    decide(c, "guardian", "approve", p.id, Date.now());
    expect(() => trustPayee(c, "protected", p.id, 1500)).toThrow(/Only the family/);
  });
  it("lifts the warning within the limit, but not above it or for scam wording", () => {
    const c = setup();
    trustPayee(c, "guardian", approve(c).id, 1500);
    expect(pay(c, "protected", NEW, Date.now()).status).toBe("sent");
    expect(pay(c, "protected", { ...NEW, amount: 1501 }, Date.now()).status).toBe("held");
    expect(pay(c, "protected", { ...NEW, note: "customs duty to safe account" }, Date.now()).status).toBe("held");
  });
});
