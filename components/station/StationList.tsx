"use client";

import { t } from "@/lib/i18n";
import { STATIONS, stationName } from "@/lib/stations";
import type { Lang } from "@/lib/types";

interface Props {
  lang: Lang;
  selectedId: string | null;
  onSelect: (id: string) => void;
  simple: boolean;
}

/** The Pink Line as an in-train route map: one rail, 23 stops, closed stops dashed and hollow. */
export default function StationList({ lang, selectedId, onSelect, simple }: Props) {
  const last = STATIONS.length - 1;
  return (
    <ol aria-label={t(lang, "chooseStation")} className="relative">
      {STATIONS.map((s, i) => {
        const selected = s.id === selectedId;
        const terminus = i === 0 || i === last;
        const nextClosed = !s.isOpen || !STATIONS[i + 1]?.isOpen;
        const prevClosed = !s.isOpen || !STATIONS[i - 1]?.isOpen;
        return (
          <li key={s.id}>
            <button
              onClick={() => onSelect(s.id)}
              aria-current={selected ? "location" : undefined}
              className={`group flex w-full items-stretch text-left transition-colors ${
                selected ? "bg-cyan/10" : "hover:bg-surface"
              } ${simple ? "min-h-20" : "min-h-16"}`}
            >
              {/* rail + stop */}
              <span className="relative w-14 shrink-0" aria-hidden="true">
                {i > 0 && <span className={`rail top-0 h-1/2 ${prevClosed ? "closed" : ""}`} />}
                {i < last && <span className={`rail bottom-0 h-1/2 ${nextClosed ? "closed" : ""}`} />}
                <span
                  className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-[5px] ${
                    terminus ? "size-7" : "size-5"
                  } ${
                    selected
                      ? "border-cyan bg-cyan"
                      : s.isOpen
                        ? "border-pink bg-bg"
                        : "border-[var(--vs-closed)] bg-bg"
                  }`}
                />
                {selected && (
                  <span className="absolute top-1/2 left-1/2 size-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-cyan/70" />
                )}
              </span>

              <span className="flex min-w-0 flex-1 flex-col justify-center py-2 pr-2">
                <span
                  lang={lang}
                  className={`font-bold leading-tight ${s.isOpen ? "text-ink" : "text-muted"} ${
                    simple ? "text-2xl" : "text-lg"
                  }`}
                >
                  {stationName(s, lang)}
                </span>
                {lang !== "en" && (
                  <span lang="en" className={`text-muted ${simple ? "text-base" : "text-sm"}`}>
                    {s.name_en}
                  </span>
                )}
                {!s.isOpen && (
                  <span className="mt-1 w-fit rounded border border-[var(--vs-closed)] px-1.5 text-xs font-bold tracking-wide text-muted uppercase">
                    {t(lang, "notOpenYet")}
                  </span>
                )}
              </span>

              <span
                className={`flex w-12 shrink-0 items-center justify-end pr-4 font-mono text-sm tabular-nums ${
                  selected ? "text-cyan" : "text-muted/70"
                }`}
                aria-hidden="true"
              >
                {String(s.order).padStart(2, "0")}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}
