import { answerQuestion } from "@/lib/agent";
import { requireRole } from "@/lib/circle";
import { AppError } from "@/lib/errors";
import { aiEnabled } from "@/lib/groq";
import { auth, oneOf, readJson, route, str } from "@/lib/http";
import { limitAi } from "@/lib/limit";
import { mutate } from "@/lib/store";

/** The sender answers the agent's one question. */
export const POST = route(async (req) => {
  const { circle, role } = auth(req);
  requireRole(role, "protected", "Only the protected person can answer.");
  const body = await readJson(req);
  const id = str(body.id, "an id", 64);
  const answer = oneOf(body.answer, ["yes", "no", "unsure"]);
  const p = circle.payments.find((x) => x.id === id);
  if (!p) throw new AppError(404, "Payment not found.");
  let ai = aiEnabled();
  try {
    if (ai) limitAi(req);
  } catch {
    ai = false;
  }
  await answerQuestion(circle, p, answer, ai, (change) => mutate(change));
  return { payment: p };
});
