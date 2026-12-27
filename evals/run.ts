// npm run eval: prints the results and writes evals/RESULTS.md. Every number in the README is from here.
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { answerQuestion, investigate } from "../lib/agent";
import { pay } from "../lib/circle";
import { isRisky } from "../lib/questions";
import { checkText } from "../lib/check";
import { scoreRules, SYSTEM_PROMPT } from "../lib/detect";
import { aiEnabled } from "../lib/groq";
import { screenPayment } from "../lib/risk";
import type { Answer, Circle, Payment, Warning } from "../lib/types";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
/** `npm run eval:agent` lets the model run the payment cases. About 7 minutes on the free plan. */
const AGENT_AI = process.argv.includes("--agent") && aiEnabled();
const load = (f: string) => JSON.parse(readFileSync(`evals/${f}`, "utf8"));
const out: string[] = [];
const say = (s = "") => {
  out.push(s);
  console.log(s);
};
const pct = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "n/a");

interface Message { text: string; scam: boolean }
interface Case { scam: boolean; about: string; payee: string; upiId: string; amount: number; note: string; paidBefore?: number }

function report(name: string, messages: Message[], flagged: boolean[]) {
  const n = (scam: boolean, flag: boolean) => messages.filter((m, i) => m.scam === scam && flagged[i] === flag).length;
  const [tp, fp, fn, tn] = [n(true, true), n(false, true), n(true, false), n(false, false)];
  say(`| ${name} | ${tp} | ${fn} | ${fp} | ${tn} | ${pct(tp, tp + fp)} | ${pct(tp, tp + fn)} |`);
}
function misses(name: string, messages: Message[], flagged: boolean[]) {
  const wrong = messages.filter((m, i) => m.scam !== flagged[i]);
  say(`\n${name} got ${wrong.length} wrong:\n`);
  for (const m of wrong) say(`- ${m.scam ? "Missed scam" : "False alarm"}: ${m.text.slice(0, 150).replace(/\s+/g, " ")}${m.text.length > 150 ? "..." : ""}`);
}

/** Groq's free plan allows 100 requests a day per model, so each answer is saved as it arrives. No message text is saved. */
const SAVED = "evals/groq-answers.json";
/** One request every 4 s stays under the free plan's 8,000 tokens a minute. */
const PACE_MS = 4000;

async function askGroq(messages: Message[]) {
  const saved: Record<string, { score: number; level: string; model: string }> = existsSync(SAVED) ? JSON.parse(readFileSync(SAVED, "utf8")) : {};
  const count = new Map<string, number>();
  const flagged: boolean[] = [];
  for (const m of messages) {
    const key = createHash("sha256").update(`${SYSTEM_PROMPT}\n${scoreRules(m.text).score}\n${m.text}`).digest("hex").slice(0, 16);
    if (!saved[key] && aiEnabled()) {
      const pace = new Promise((ok) => setTimeout(ok, PACE_MS));
      const { verdict, model } = await checkText(m.text);
      if (model) {
        saved[key] = { score: verdict.score, level: verdict.level, model };
        writeFileSync(SAVED, JSON.stringify(saved, null, 1) + "\n");
      }
      await pace;
    }
    const r = saved[key] ?? { level: scoreRules(m.text).level, model: "rules only, Groq gave no answer" };
    count.set(r.model, (count.get(r.model) ?? 0) + 1);
    flagged.push(r.level !== "low");
  }
  return { flagged, summary: [...count].map(([k, n]) => `${n} from ${k}`).join(", ") };
}

async function messageEval() {
  const messages: Message[] = ["scam", "scam_holdout", "secondlook"].flatMap((f) => load(`data/${f}.json`));
  say(`## Messages\n\n${messages.length} labelled messages, ${messages.filter((m) => m.scam).length} scams. Flagged means medium or high.\n`);
  const rules = messages.map((m) => scoreRules(m.text).level !== "low");
  const ai = aiEnabled() || existsSync(SAVED) ? await askGroq(messages) : null;
  say("| Engine | Scams caught | Scams missed | False alarms | Genuine passed | Precision | Recall |\n|---|---|---|---|---|---|---|");
  report("Rules only", messages, rules);
  if (ai) {
    report("Rules + Groq", messages, ai.flagged);
    say(`\nAnswers: ${ai.summary}. Saved in evals/groq-answers.json and reused until a message or the prompt changes.`);
  } else say("\nRules + Groq was not run: no GROQ_API_KEY.");
  misses("Rules only", messages, rules);
  if (ai) misses("Rules + Groq", messages, ai.flagged);
}

async function paymentEval() {
  const data = load("payments.json") as { history: { payee: string; upiId: string; amount: number }[]; cases: Case[] };
  const now = Date.now();
  const DAY = 86_400_000;
  const paid = (p: { payee: string; upiId: string; amount: number }, at: number): Payment => ({ id: p.upiId, ...p, note: "", createdAt: at, status: "sent", risk: 0, riskWithoutWarning: 0, reasons: [] });
  const history = data.history.map((p) => paid(p, now - 30 * DAY));
  const warning: Warning = { id: "w", at: now - 10 * 60_000, score: 85, level: "high", source: "call", signals: [] };
  const rows = data.cases.map((c) => {
    const h = c.paidBefore ? [...history, paid({ ...c, amount: c.paidBefore }, now - DAY)] : history;
    return { c, off: screenPayment(c, h, [], now), on: screenPayment(c, h, [warning], now) };
  });
  const scams = rows.filter((r) => r.c.scam);
  const genuine = rows.filter((r) => !r.c.scam);
  say(`\n## Payments\n\n${rows.length} written payments, ${scams.length} scams and ${genuine.length} genuine. "With a warning" means 10 minutes after a scam call scored 85.\n`);
  say("| | Scams held | Genuine payments held |\n|---|---|---|");
  for (const [name, k] of [["No warning", "off"], ["With a warning", "on"]] as const)
    say(`| ${name} | ${scams.filter((r) => r[k].hold).length} of ${scams.length} | ${genuine.filter((r) => r[k].hold).length} of ${genuine.length} |`);
  // The question step. Assumes the person answers truthfully: a scam victim gives the risky answer, everyone else the calm one.
  const asked = async (c: Case) => {
    const h = c.paidBefore ? [...history, paid({ ...c, amount: c.paidBefore }, now - DAY)] : history;
    const circle: Circle = { id: "c", protectedName: "Asha", guardianName: "Meera", guardianTokenHash: "g", protectedTokenHash: "p", warnings: [{ ...warning, at: Date.now() - 10 * 60_000 }], payments: h.map((x) => ({ ...x })) };
    const p = pay(circle, "protected", { payee: c.payee, upiId: c.upiId, amount: c.amount, note: c.note }, Date.now());
    await investigate(circle, p, AGENT_AI, (f) => f());
    const engine = p.agent!.engine;
    const id = p.agent!.question!.id;
    const answer = (["yes", "no"] as Answer[]).find((a) => isRisky(id, a) === c.scam)!;
    await answerQuestion(circle, p, answer, false, (f) => f());
    if (AGENT_AI) await new Promise((ok) => setTimeout(ok, 15_000)); // stay under the free plan's tokens a minute
    return { c, held: p.status === "held", engine, id, briefing: p.agent!.briefing!.en };
  };
  const agent = [];
  for (const c of data.cases) agent.push(await asked(c));
  const byAi = agent.filter((r) => r.engine === "ai").length;
  say(`| With a warning and the agent's question | ${agent.filter((r) => r.c.scam && r.held).length} of ${scams.length} | ${agent.filter((r) => !r.c.scam && r.held).length} of ${genuine.length} |`);
  say(`\nThe last row assumes people answer truthfully, so it shows the best case. A coached person may not. ${byAi ? `The model ran ${byAi} of the ${agent.length} cases; the built-in steps ran the rest.` : "It used the built-in steps, not the model."}`);
  if (byAi) {
    say("\n| Payment | Question the model chose | Briefing for family |\n|---|---|---|");
    for (const r of agent) say(`| ${r.c.about} | ${r.engine === "ai" ? r.id : `${r.id} (built-in)`} | ${r.briefing} |`);
  }
  const held = (h: number) => screenPayment({ payee: "New person", upiId: "new@upi", amount: 1500, note: "family" }, history, [{ ...warning, at: now - h * 3_600_000 }], now).hold;
  let hours = 0;
  while (held(hours + 0.5)) hours += 0.5;
  say(`\nA Rs 1,500 payment to someone new stays on hold for warnings up to ${hours} hours old.`);
  say("\n| Payment | Truth | Risk, no warning | Risk, with warning |\n|---|---|---|---|");
  const cell = (s: { risk: number; hold: boolean }) => `${s.risk}${s.hold ? " held" : " sent"}`;
  for (const { c, off, on } of rows) say(`| ${c.about} (Rs ${c.amount}) | ${c.scam ? "Scam" : "Genuine"} | ${cell(off)} | ${cell(on)} |`);
}

say("# Eval results\n\nMade by `npm run eval`. The payment cases were written for this project with Claude Code. The messages come from the author's own earlier projects, where rules were developed alongside many of them. Treat this as a check that the logic does what is intended, not as real-world accuracy.\n");
void messageEval().then(async () => {
  await paymentEval();
  writeFileSync("evals/RESULTS.md", out.join("\n") + "\n");
});
