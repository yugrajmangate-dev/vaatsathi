// Server-only: never import this from a client component.
import { GoogleGenAI, ThinkingLevel, type Part } from "@google/genai";
import { ASK_RESPONSE_SCHEMA, ASK_SYSTEM_INSTRUCTION, TTS_STYLE, TTS_VOICE } from "./prompts";
import { buildStationContext } from "./stations";
import type { AskRequest, AskResponse, Lang } from "./types";

// Free-tier gemini-3.8-flash on 5 Dec: 3–30 s per call, with intermittent 503 "high demand",
// 429 and empty 404 responses. Retry until a 52 s deadline (inside maxDuration 60, PLAN.md §2a).
const DEADLINE_MS = 52_000;
const ATTEMPT_MS = 30_000;

let client: GoogleGenAI | null = null;
function ai(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new UpstreamError("Server is missing its Gemini key.", false, 500);
  client ??= new GoogleGenAI({ apiKey });
  return client;
}

export class UpstreamError extends Error {
  constructor(
    message: string,
    public retryable: boolean,
    public status: number,
  ) {
    super(message);
  }
}

function statusOf(err: unknown): number | undefined {
  const s = (err as { status?: unknown })?.status;
  return typeof s === "number" ? s : undefined;
}

/** Retries transient failures (network, timeout, 404/429/5xx) until the deadline; not 400/401/403. */
async function withRetry<T>(fn: (signal: AbortSignal) => Promise<T>): Promise<T> {
  const deadline = Date.now() + DEADLINE_MS;
  let lastErr: unknown;
  for (let attempt = 0; ; attempt++) {
    const remaining = deadline - Date.now();
    if (remaining < 4_000) break;
    try {
      return await fn(AbortSignal.timeout(Math.min(ATTEMPT_MS, remaining)));
    } catch (err) {
      lastErr = err;
      const status = statusOf(err);
      console.error("gemini attempt", attempt + 1, status ?? (err as Error)?.name, String((err as Error)?.message).slice(0, 160));
      if (status === 400 || status === 401 || status === 403) {
        throw new UpstreamError("Gemini could not process this request.", false, 502);
      }
      // Free tier = 20 requests/day/model: never burn quota by retrying a real quota error.
      if (status === 429 && /quota/i.test(String((err as Error)?.message))) {
        throw new UpstreamError("Today's Gemini quota is used up. It resets at 13:30 IST.", false, 429);
      }
      if (attempt >= 2) break; // at most 3 attempts
      await new Promise((r) => setTimeout(r, Math.min(1_500 * (attempt + 1), 4_000)));
    }
  }
  const status = statusOf(lastErr);
  if (status === 429) throw new UpstreamError("Gemini is busy (quota). Please try again in a minute.", true, 429);
  const timedOut = ["TimeoutError", "AbortError"].includes((lastErr as Error)?.name);
  throw new UpstreamError(
    timedOut ? "Network weak. Gemini took too long." : "Gemini is busy right now. Please try again.",
    true,
    timedOut ? 504 : 503,
  );
}

const VALID_MODES = new Set(["walk", "bus", "auto", "none"]);

export async function ask(req: AskRequest): Promise<AskResponse> {
  const ctx = buildStationContext(req.stationId);
  const parts: Part[] = [
    { text: `STATION_CONTEXT:\n${JSON.stringify(ctx)}\n\nUI_LANGUAGE: ${req.uiLang}` },
  ];
  if (req.image) {
    parts.push({ text: "PHOTO:" }, { inlineData: { mimeType: req.image.mimeType, data: req.image.data } });
  }
  if (req.audio) {
    parts.push({ text: "AUDIO question:" }, { inlineData: { mimeType: "audio/wav", data: req.audio.data } });
  }
  if (req.text) parts.push({ text: `TEXT question:\n${req.text}` });

  const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const res = await withRetry((signal) =>
    ai().models.generateContent({
      model,
      contents: [{ role: "user", parts }],
      config: {
        systemInstruction: ASK_SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseJsonSchema: ASK_RESPONSE_SCHEMA,
        temperature: 0.3,
        // LOW thinking: measured ~4–18 s on the free tier vs ~32 s at the default level (5 Dec).
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        abortSignal: signal,
      },
    }),
  );

  let out: AskResponse;
  try {
    out = JSON.parse(res.text ?? "");
  } catch {
    throw new UpstreamError("Gemini returned an unreadable answer. Please try again.", true, 502);
  }
  // Defensive normalisation: the UI relies on these shapes.
  if (!["mr", "hi", "en"].includes(out.detectedLang)) out.detectedLang = req.uiLang;
  if (!VALID_MODES.has(out.suggestedMode)) out.suggestedMode = out.needsLastMile ? "auto" : "none";
  if (!["high", "medium", "low"].includes(out.confidence)) out.confidence = "low";
  out.needsLastMile = Boolean(out.needsLastMile && out.destination?.trim());
  for (const k of ["transcript", "signReading", "answer", "nextStep", "destination", "lastMileTip"] as const) {
    out[k] = typeof out[k] === "string" ? out[k] : "";
  }
  return out;
}

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/**
 * Returns a complete WAV file. Uses REST directly: the SDK's speechConfig mapping was rejected by the
 * API on 5 Dec ("Unknown name speechConfig"), while this exact payload works.
 * Wraps raw PCM (24 kHz mono 16-bit) in a WAV header if needed.
 */
export async function speak(text: string): Promise<Buffer> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new UpstreamError("Server is missing its Gemini key.", false, 500);
  const model = process.env.GEMINI_TTS_MODEL || "gemini-3.8-flash-tts";
  const json = await withRetry(async (signal) => {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${TTS_STYLE.replace(/\.$/, "")}:\n${text}` }] }],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: TTS_VOICE } } },
        },
      }),
    });
    if (!r.ok) throw new HttpError(r.status, (await r.text()).slice(0, 300));
    return r.json() as Promise<{
      candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[];
    }>;
  });
  const inline = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
  if (!inline?.data) throw new UpstreamError("No audio returned.", true, 502);
  const bytes = Buffer.from(inline.data, "base64");
  if (bytes.subarray(0, 4).toString("ascii") === "RIFF") return bytes;
  const rate = Number(/rate=(\d+)/.exec(inline.mimeType ?? "")?.[1] ?? 24000);
  return wavFromPcm16(bytes, rate);
}

function wavFromPcm16(pcm: Buffer, sampleRate: number): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(1, 22); // mono
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}
