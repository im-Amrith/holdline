import { clearWarning, decide, trustPayee, untrustPayee } from "@/lib/circle";
import { auth, oneOf, readJson, route, str } from "@/lib/http";
import { mutate } from "@/lib/store";

export const POST = route(async (req) => {
  const { circle, role } = auth(req);
  const body = await readJson(req);
  const action = oneOf(body.action, ["approve", "block", "cancel", "release", "clear-warning", "trust", "untrust"]);
  const id = str(body.id, "an id", 130);
  if (action === "clear-warning") {
    mutate(() => clearWarning(circle, role, id));
    return { cleared: id };
  }
  if (action === "trust") {
    mutate(() => trustPayee(circle, role, id, Number(body.limit)));
    return { trusted: id };
  }
  if (action === "untrust") {
    mutate(() => untrustPayee(circle, role, id));
    return { untrusted: id };
  }
  return { payment: mutate(() => decide(circle, role, action, id, Date.now())) };
});
