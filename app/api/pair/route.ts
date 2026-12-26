import { createPairCode, redeemPairCode } from "@/lib/circle";
import { AppError } from "@/lib/errors";
import { auth, oneOf, readJson, route, str } from "@/lib/http";
import { checkLimit, ipOf, record } from "@/lib/limit";
import { mutate } from "@/lib/store";

const WINDOW = 10 * 60_000;

/** {create: "guardian"|"device"} with a token makes a code; {code, name} without one redeems it. */
export const POST = route(async (req) => {
  const body = await readJson(req);
  if (body.create !== undefined) {
    const forRole = oneOf(body.create, ["guardian", "device"]);
    const { circle, role } = auth(req);
    const { code, expiresAt } = mutate(() => createPairCode(circle, role, forRole, Date.now()));
    return { code, expiresAt };
  }
  const code = str(body.code, "the code", 20);
  const name = str(body.name, "your name", 40);
  const k = `pair:${ipOf(req)}`;
  checkLimit(k, 10, WINDOW);
  try {
    const r = mutate((d) => redeemPairCode(d.circles, code, name, Date.now()));
    return { token: r.token, role: r.role, protectedName: r.circle.protectedName };
  } catch (e) {
    if (e instanceof AppError) record(k, WINDOW); // only wrong guesses count
    throw e;
  }
});
