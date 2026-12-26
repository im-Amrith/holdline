import { requireRole } from "@/lib/circle";
import { AppError } from "@/lib/errors";
import { aiEnabled, transcribe } from "@/lib/groq";
import { auth, route } from "@/lib/http";
import { limitAi } from "@/lib/limit";

const MAX_BYTES = 5 * 1024 * 1024;

/** A short clip in, text out. Neither is stored. */
export const POST = route(async (req) => {
  const { role } = auth(req);
  requireRole(role, "protected", "Only the protected person can use listening.");
  if (!aiEnabled()) throw new AppError(503, "Listening needs the speech service, which isn't set up here. Use the questions instead.");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES + 4096) throw new AppError(413, "That clip is too big.");
  const audio = await req.formData().then((f) => f.get("audio")).catch(() => null);
  if (!(audio instanceof File) || audio.size === 0) throw new AppError(400, "No sound was received.");
  if (audio.size > MAX_BYTES) throw new AppError(413, "That clip is too big.");
  limitAi(req);
  const r = await transcribe(audio);
  if (!r.ok) throw new AppError(503, r.reason === "busy" ? "The speech service is busy. Still trying." : "The speech service didn't answer. Still trying.");
  return { text: r.text };
});
