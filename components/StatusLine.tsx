"use client";

import { t } from "@/lib/i18n";
import type { AskState } from "@/lib/useAsk";
import type { Lang } from "@/lib/types";

/** One visible state at all times (DESIGN.md §2D). Announced politely to screen readers. */
export default function StatusLine({
  state,
  lang,
  offline,
  error,
  onRetry,
}: {
  state: AskState;
  lang: Lang;
  offline: boolean;
  error: string;
  onRetry: () => void;
}) {
  if (offline) {
    return (
      <p role="status" className="rounded-xl border border-line bg-surface px-4 py-3 font-semibold text-muted">
        {t(lang, "offline")}
      </p>
    );
  }
  if (state === "uploading" || state === "thinking" || state === "retrying") {
    const retry = state === "retrying";
    return (
      <div role="status" aria-live="polite" className="flex flex-col gap-3 rounded-xl border border-line bg-surface px-4 py-4">
        <span className={`font-bold ${retry ? "text-[var(--vs-amber)]" : "text-ink"}`}>
          {retry ? t(lang, "retrying") : state === "uploading" ? t(lang, "sending") : t(lang, "thinking")}
        </span>
        {/* a short stretch of line with a train running along it */}
        <div className="relative h-6" aria-hidden="true">
          <div className={`absolute top-1/2 h-1.5 w-full -translate-y-1/2 rounded ${retry ? "bg-[var(--vs-amber)]/40" : "bg-pink/35"}`} />
          {[0, 25, 50, 75, 100].map((x) => (
            <span
              key={x}
              className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-pink bg-bg"
              style={{ left: `${x}%` }}
            />
          ))}
          <span className="track-train" />
        </div>
      </div>
    );
  }
  if (state === "error") {
    return (
      <div role="alert" className="flex flex-col gap-3 rounded-xl border-2 border-[var(--vs-red)] bg-[var(--vs-red)]/10 px-4 py-3">
        <p className="font-bold text-[var(--vs-red)]">{t(lang, "error")}</p>
        {error && <p className="text-sm text-ink">{error}</p>}
        <button onClick={onRetry} className="min-h-11 w-fit rounded-lg bg-ink px-4 font-bold text-bg">
          {t(lang, "retry")}
        </button>
      </div>
    );
  }
  return null;
}
