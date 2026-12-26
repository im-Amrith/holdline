// The only external service. Server-side only; the key never leaves this file.
// Every failure returns a reason instead of throwing, so callers fall back to the rules.
const BASE = "https://api.groq.com/openai/v1";
const MODELS = ["openai/gpt-oss-120b", "openai/gpt-oss-20b"] as const;
const SPEECH_MODEL = "whisper-large-v3-turbo";
const TIMEOUT_MS = 8000;

export type GroqResult = { ok: true; text: string; model: string } | { ok: false; reason: "no-key" | "timeout" | "busy" | "error" };

const key = () => process.env.GROQ_API_KEY?.trim() || null;
export const aiEnabled = () => key() !== null;

async function post(path: string, body: BodyInit, headers: Record<string, string>, signal: AbortSignal): Promise<Response> {
  return fetch(`${BASE}${path}`, { method: "POST", headers: { Authorization: `Bearer ${key()}`, ...headers }, body, signal });
}

function failure(e: unknown): GroqResult {
  return { ok: false, reason: e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError") ? "timeout" : "error" };
}

/** Ask for a JSON answer. If the main model is busy or failing, try the smaller one within the same 8 s. */
export async function chatJson(system: string, user: string): Promise<GroqResult> {
  if (!key()) return { ok: false, reason: "no-key" };
  const signal = AbortSignal.timeout(TIMEOUT_MS);
  let last: GroqResult = { ok: false, reason: "error" };
  for (const model of MODELS) {
    try {
      const res = await post(
        "/chat/completions",
        JSON.stringify({
          model,
          temperature: 0.2,
          reasoning_effort: "low",
          // Includes the model's reasoning, so it needs more room than the JSON alone.
          max_completion_tokens: 1000,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
        }),
        { "content-type": "application/json" },
        signal,
      );
      if (!res.ok) {
        // Status only: an error body can quote the message back, and that must not reach the logs.
        console.warn(`[groq] ${model} returned ${res.status}`);
        last = { ok: false, reason: res.status === 429 ? "busy" : "error" };
        continue;
      }
      const j = (await res.json()) as { choices?: { message?: { content?: string | null } }[] };
      const text = j.choices?.[0]?.message?.content;
      if (text) return { ok: true, text, model };
    } catch (e) {
      last = failure(e);
      if (signal.aborted) break;
    }
  }
  return last;
}

export async function transcribe(audio: File): Promise<GroqResult> {
  if (!key()) return { ok: false, reason: "no-key" };
  const form = new FormData();
  form.set("file", audio, audio.name || "clip.webm");
  form.set("model", SPEECH_MODEL);
  form.set("temperature", "0");
  try {
    const res = await post("/audio/transcriptions", form, {}, AbortSignal.timeout(TIMEOUT_MS));
    if (!res.ok) {
      console.warn(`[groq] speech returned ${res.status}`);
      return { ok: false, reason: res.status === 429 ? "busy" : "error" };
    }
    const j = (await res.json()) as { text?: string };
    return { ok: true, text: (j.text ?? "").trim(), model: SPEECH_MODEL };
  } catch (e) {
    return failure(e);
  }
}
