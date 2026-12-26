import { viewFor } from "@/lib/circle";
import { aiEnabled } from "@/lib/groq";
import { auth, route } from "@/lib/http";

export const GET = route(async (req) => {
  const { circle, role } = auth(req);
  return viewFor(circle, role, Date.now(), aiEnabled());
});
