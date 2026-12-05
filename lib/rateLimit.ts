// In-memory, best effort per server instance (PLAN.md §3).
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 20;
const MAX_IN_FLIGHT = 10;

const hits = new Map<string, number[]>();
let inFlight = 0;

export function clientId(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "local";
}

/** Returns null if allowed, or a reason string if the request must be rejected. */
export function checkLimit(id: string): string | null {
  const now = Date.now();
  const list = (hits.get(id) ?? []).filter((t) => now - t < WINDOW_MS);
  if (list.length >= MAX_PER_WINDOW) {
    hits.set(id, list);
    return "Too many questions. Please wait a few minutes.";
  }
  if (inFlight >= MAX_IN_FLIGHT) return "Busy right now. Please try again in a moment.";
  list.push(now);
  hits.set(id, list);
  if (hits.size > 5000) hits.clear(); // memory guard
  return null;
}

export async function withSlot<T>(fn: () => Promise<T>): Promise<T> {
  inFlight++;
  try {
    return await fn();
  } finally {
    inFlight--;
  }
}
