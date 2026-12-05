import { ask, UpstreamError } from "@/lib/gemini";
import { checkLimit, clientId, withSlot } from "@/lib/rateLimit";
import { getStation } from "@/lib/stations";
import { isLang, type AskRequest, type MediaPart } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

const IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;
const MAX_AUDIO_BYTES = 1024 * 1024;
const MAX_TEXT = 500;

function fail(error: string, status: number, retryable = false) {
  return Response.json({ error, retryable }, { status, headers: { "Cache-Control": "no-store" } });
}

function decodedSize(b64: string) {
  return Math.floor((b64.length * 3) / 4);
}

function media(v: unknown): MediaPart | undefined | "bad" {
  if (v == null) return undefined;
  const m = v as MediaPart;
  if (typeof m.mimeType !== "string" || typeof m.data !== "string" || !m.data) return "bad";
  return { mimeType: m.mimeType, data: m.data.replace(/^data:[^,]+,/, "") };
}

export async function POST(req: Request) {
  const limited = checkLimit(clientId(req));
  if (limited) return fail(limited, 429, true);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail("Request must be JSON.", 400);
  }

  const stationId = String(body.stationId ?? "");
  if (!getStation(stationId)) return fail("Unknown station.", 400);
  const uiLang = isLang(body.uiLang) ? body.uiLang : "en";
  const text = typeof body.text === "string" ? body.text.trim().slice(0, MAX_TEXT) : "";

  const image = media(body.image);
  const audio = media(body.audio);
  if (image === "bad" || audio === "bad") return fail("Invalid photo or audio.", 400);
  if (image && !IMAGE_TYPES.has(image.mimeType)) return fail("Photo must be JPEG, PNG or WebP.", 400);
  if (audio && audio.mimeType !== "audio/wav") return fail("Audio must be WAV.", 400);
  if (image && decodedSize(image.data) > MAX_IMAGE_BYTES) return fail("Photo is too large.", 413);
  if (audio && decodedSize(audio.data) > MAX_AUDIO_BYTES) return fail("Recording is too long.", 413);
  if (!text && !image && !audio) return fail("Ask a question, record your voice or add a photo.", 400);

  const request: AskRequest = { stationId, uiLang, text: text || undefined, image, audio };
  try {
    const answer = await withSlot(() => ask(request));
    return Response.json(answer, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof UpstreamError) return fail(err.message, err.status, err.retryable);
    console.error("ask failed", (err as Error)?.message);
    return fail("Something went wrong. Please try again.", 500, true);
  }
}
