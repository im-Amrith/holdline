// npm run eval: prints the results and writes evals/RESULTS.md. Every number in the README is from here.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { checkText } from "../lib/check";
import { scoreRules } from "../lib/detect";
import { aiEnabled } from "../lib/groq";
import { screenPayment } from "../lib/risk";
import type { Payment, Warning } from "../lib/types";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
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

async function messageEval() {
  const messages: Message[] = ["scam", "scam_holdout", "secondlook"].flatMap((f) => load(`data/${f}.json`));
  say(`## Messages\n\n${messages.length} labelled messages, ${messages.filter((m) => m.scam).length} scams. Flagged means medium or high.\n`);
  const rules = messages.map((m) => scoreRules(m.text).level !== "low");
  let ai: boolean[] | null = null;
  let answered = 0;
  if (aiEnabled()) {
    ai = [];
    for (const m of messages) {
      let r = await checkText(m.text);
      for (let i = 0; i < 3 && r.aiNote; i++) {
        await new Promise((ok) => setTimeout(ok, 15_000)); // free-tier token limit
        r = await checkText(m.text);
      }
      if (!r.aiNote) answered++;
      ai.push(r.verdict.level !== "low");
      await new Promise((ok) => setTimeout(ok, 2500));
    }
  }
  say("| Engine | Scams caught | Scams missed | False alarms | Genuine passed | Precision | Recall |\n|---|---|---|---|---|---|---|");
  report("Rules only", messages, rules);
  if (ai) {
    report("Rules + Groq", messages, ai);
    say(`\nGroq answered ${answered} of ${messages.length}; the rest used rules only.`);
  } else say("\nRules + Groq was not run: no GROQ_API_KEY.");
  misses("Rules only", messages, rules);
  if (ai) misses("Rules + Groq", messages, ai);
}

function paymentEval() {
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
  const held = (h: number) => screenPayment({ payee: "New person", upiId: "new@upi", amount: 1500, note: "family" }, history, [{ ...warning, at: now - h * 3_600_000 }], now).hold;
  let hours = 0;
  while (held(hours + 0.5)) hours += 0.5;
  say(`\nA Rs 1,500 payment to someone new stays on hold for warnings up to ${hours} hours old.`);
  say("\n| Payment | Truth | Risk, no warning | Risk, with warning |\n|---|---|---|---|");
  const cell = (s: { risk: number; hold: boolean }) => `${s.risk}${s.hold ? " held" : " sent"}`;
  for (const { c, off, on } of rows) say(`| ${c.about} (Rs ${c.amount}) | ${c.scam ? "Scam" : "Genuine"} | ${cell(off)} | ${cell(on)} |`);
}

say("# Eval results\n\nMade by `npm run eval`. We wrote the payment cases and most of the messages ourselves, so treat this as a check that the logic does what we intend, not as real-world accuracy.\n");
void messageEval().then(() => {
  paymentEval();
  writeFileSync("evals/RESULTS.md", out.join("\n") + "\n");
});
