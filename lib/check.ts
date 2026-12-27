// Text in, verdict out: rules first, then the AI check on redacted text when a key exists.
import { buildUserPrompt, combine, describeRedactions, parseAiVerdict, redact, scoreRules, SYSTEM_PROMPT, totalRedactions, type Verdict } from "./detect";
import { chatJson } from "./groq";

export interface CheckResult {
  verdict: Verdict;
  /** What was hidden before the AI check, in words. Null when no AI check ran. */
  hidden: string | null;
  /** Why only the rules were used, or null when the AI check ran. */
  aiNote: string | null;
  /** The model that answered, or null. Used by the evals. */
  model: string | null;
}

const NOTES = {
  "no-key": "The AI check is switched off, so only the built-in rules were used.",
  timeout: "The AI check took too long, so only the built-in rules were used.",
  busy: "The AI check is busy, so only the built-in rules were used.",
  error: "The AI check didn't work this time, so only the built-in rules were used.",
} as const;

export async function checkText(text: string, replyIn?: "Hindi"): Promise<CheckResult> {
  const rules = scoreRules(text);
  const clean = redact(text);
  const reply = await chatJson(SYSTEM_PROMPT, buildUserPrompt(clean.text, rules, { maxChars: 8000, replyIn }));
  const ai = reply.ok ? parseAiVerdict(reply.text) : null;
  if (!ai) return { verdict: combine(rules, null, { source: "RULES" }), hidden: null, aiNote: NOTES[reply.ok ? "error" : reply.reason], model: null };
  return {
    verdict: combine(rules, ai, { source: "RULES_AI", redactions: clean.redactions }),
    hidden: totalRedactions(clean.redactions) ? describeRedactions(clean.redactions) : "nothing personal found",
    aiNote: null,
    model: reply.ok ? reply.model : null,
  };
}
