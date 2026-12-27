import { investigate } from "@/lib/agent";
import { pay } from "@/lib/circle";
import { AppError } from "@/lib/errors";
import { auth, readJson, route, str } from "@/lib/http";
import { aiEnabled } from "@/lib/groq";
import { limitAi } from "@/lib/limit";
import { mutate } from "@/lib/store";

const UPI = /^[a-z0-9._-]{2,64}@[a-z][a-z0-9]{1,63}$/i;
const MAX_AMOUNT = 10_000_000;

export const POST = route(async (req) => {
  const { circle, role } = auth(req);
  const body = await readJson(req);
  const payee = str(body.payee, "who you are paying", 60);
  const upiId = str(body.upiId, "their UPI ID", 130).toLowerCase();
  if (!UPI.test(upiId)) throw new AppError(400, "That UPI ID doesn't look right. It should look like name@bank.");
  const note = str(body.note, "the note", 100, true);
  const amount = Math.round(Number(body.amount) * 100) / 100;
  if (!Number.isFinite(amount) || amount < 1 || amount > MAX_AMOUNT) throw new AppError(400, "Please enter an amount of Rs 1 or more.");
  const payment = mutate(() => pay(circle, role, { payee, upiId, amount, note }, Date.now()));
  if (payment.agent) {
    let ai = aiEnabled();
    try {
      if (ai) limitAi(req);
    } catch {
      ai = false; // over the limit: the built-in steps still run
    }
    await investigate(circle, payment, ai, (change) => mutate(change));
  }
  return { payment };
});
