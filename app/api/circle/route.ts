import { newCircle } from "@/lib/circle";
import { readJson, route, str } from "@/lib/http";
import { checkLimit, ipOf, record } from "@/lib/limit";
import { mutate } from "@/lib/store";

const HOUR = 3_600_000;

export const POST = route(async (req) => {
  const k = `circle:${ipOf(req)}`;
  checkLimit(k, 60, HOUR);
  const name = str((await readJson(req)).name, "your name", 40);
  record(k, HOUR);
  const { circle, token } = newCircle(name);
  mutate((d) => d.circles.push(circle));
  return { token, role: "protected" };
});
