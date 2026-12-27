import { requireRole } from "@/lib/circle";
import { AppError } from "@/lib/errors";
import { aiEnabled, readImage } from "@/lib/groq";
import { auth, route } from "@/lib/http";
import { limitAi } from "@/lib/limit";

const MAX_BYTES = 3 * 1024 * 1024;
const TYPES = ["image/png", "image/jpeg", "image/webp"];

/** A screenshot in, its words out. Neither is stored. The words then go through the normal check. */
export const POST = route(async (req) => {
  const { role } = auth(req);
  requireRole(role, "protected", "Only the protected person can run a check.");
  if (!aiEnabled()) throw new AppError(503, "Reading screenshots needs the AI service, which isn't set up here. Please type the message instead.");
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BYTES + 4096) throw new AppError(413, "That picture is too big. Please use one under 3 MB.");
  const image = await req.formData().then((f) => f.get("image")).catch(() => null);
  if (!(image instanceof File) || image.size === 0) throw new AppError(400, "No picture was received.");
  if (image.size > MAX_BYTES) throw new AppError(413, "That picture is too big. Please use one under 3 MB.");
  if (!TYPES.includes(image.type)) throw new AppError(400, "Please choose a PNG, JPEG or WebP picture.");
  limitAi(req);
  const r = await readImage(`data:${image.type};base64,${Buffer.from(await image.arrayBuffer()).toString("base64")}`);
  if (!r.ok) throw new AppError(503, r.reason === "busy" ? "The AI service is busy. Please type the message instead." : "We couldn't read that picture. Please type the message instead.");
  if (!r.text) throw new AppError(422, "We couldn't find a message in that picture.");
  return { text: r.text.slice(0, 8000) };
});
