import { clearWarning, decide } from "@/lib/circle";
import { auth, oneOf, readJson, route, str } from "@/lib/http";
import { mutate } from "@/lib/store";

export const POST = route(async (req) => {
  const { circle, role } = auth(req);
  const body = await readJson(req);
  const action = oneOf(body.action, ["approve", "block", "cancel", "release", "clear-warning"]);
  const id = str(body.id, "an id", 64);
  if (action === "clear-warning") {
    mutate(() => clearWarning(circle, role, id));
    return { cleared: id };
  }
  return { payment: mutate(() => decide(circle, role, action, id, Date.now())) };
});
