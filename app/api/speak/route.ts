import { speak } from "@/lib/gemini";
import { checkLimit, clientId, withSlot } from "@/lib/rateLimit";

export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

const browserFallback = () =>
  Response.json({ fallback: "browser" }, { headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  if (checkLimit(clientId(req))) return browserFallback();
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return browserFallback();
  }
  const text = typeof body.text === "string" ? body.text.trim().slice(0, 600) : "";
  if (!text) return browserFallback();
  try {
    const wav = await withSlot(() => speak(text));
    return new Response(new Uint8Array(wav), {
      headers: { "Content-Type": "audio/wav", "Cache-Control": "no-store" },
    });
  } catch (err) {
    console.error("speak failed", (err as Error)?.message);
    return browserFallback();
  }
}
