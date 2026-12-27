import { addWarning, requireRole } from "@/lib/circle";
import { checkText } from "@/lib/check";
import { CALL_QUESTIONS, scoreAnswers } from "@/lib/detect";
import { AppError } from "@/lib/errors";
import { aiEnabled } from "@/lib/groq";
import { auth, oneOf, readJson, route } from "@/lib/http";
import { limitAi } from "@/lib/limit";
import { mutate } from "@/lib/store";

const MAX_CHARS = 8000;

/** {text, source} or {answers: [question ids]}. The text is scored and forgotten. */
export const POST = route(async (req) => {
  const { circle, role } = auth(req);
  requireRole(role, "protected", "Only the protected person can run a check.");
  const body = await readJson(req);

  if (Array.isArray(body.answers)) {
    const ids = CALL_QUESTIONS.map((q) => q.id);
    const r = scoreAnswers(body.answers.map((a) => oneOf(a, ids)));
    const w = r.level === "low" ? null : mutate(() => addWarning(circle, r, "call", Date.now()));
    return { ...r, signals: r.signals.map(({ id, label, why }) => ({ id, label, why })), engine: "answers", hidden: null, aiNote: null, warningId: w?.id ?? null };
  }

  const source = oneOf(body.source, ["call", "message"]);
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) throw new AppError(400, "Please paste or type a message first.");
  if (text.length > MAX_CHARS) throw new AppError(400, "That message is too long. Please paste up to 8,000 characters.");
  if (aiEnabled()) limitAi(req);

  const { verdict: v, hidden, aiNote } = await checkText(text, body.lang === "hi" ? "Hindi" : undefined);
  const w = v.level === "low" ? null : mutate(() => addWarning(circle, v, source, Date.now()));
  return {
    score: v.score,
    level: v.level,
    signals: v.signals.map(({ id, label, why }) => ({ id, label, why })),
    explanation: v.explanation,
    advice: v.advice,
    engine: v.source === "RULES_AI" ? "rules+ai" : "rules",
    hidden,
    aiNote,
    warningId: w?.id ?? null,
  };
});
