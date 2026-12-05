"use client";

import { t } from "@/lib/i18n";
import { STATIONS, stationName } from "@/lib/stations";
import type { Lang, Station } from "@/lib/types";

/** Platform name board: where you are, plus the neighbouring stops in both directions. */
export default function StationBoard({
  station,
  lang,
  simple,
  onChange,
}: {
  station: Station;
  lang: Lang;
  simple: boolean;
  onChange: () => void;
}) {
  const i = STATIONS.findIndex((s) => s.id === station.id);
  const prev = STATIONS[i - 1];
  const next = STATIONS[i + 1];
  const names = [station.name_mr, station.name_hi, station.name_en].filter(
    (n, k, a) => n !== stationName(station, lang) && a.indexOf(n) === k,
  );

  return (
    <section aria-labelledby="board-name" className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="h-2 bg-pink" aria-hidden="true" />
      <div className="flex items-start gap-3 px-4 pt-3 pb-4">
        <div className="min-w-0 flex-1">
          <p className="sign-label">{t(lang, "youAreAt")}</p>
          <h2
            id="board-name"
            lang={lang}
            className={`mt-1 font-extrabold leading-[1.05] tracking-tight ${simple ? "text-4xl" : "text-3xl"}`}
          >
            {stationName(station, lang)}
          </h2>
          <p className="mt-1 text-sm text-muted">{names.join(" · ")}</p>
          {!station.isOpen && (
            <p className="mt-2 text-sm font-semibold text-[var(--vs-amber)]">{t(lang, "closedNote")}</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <span className="rounded-md border border-line px-2 py-1 font-mono text-sm tabular-nums text-muted">
            {String(station.order).padStart(2, "0")}/{STATIONS.length}
          </span>
          <button
            onClick={onChange}
            className="min-h-11 rounded-lg border border-line px-3 text-sm font-bold text-cyan hover:bg-line/50"
          >
            {t(lang, "change")}
          </button>
        </div>
      </div>

      {/* neighbouring stops, like the arrows on a platform board */}
      <div className="grid grid-cols-2 border-t border-line text-sm">
        <Neighbour lang={lang} station={prev} dir="up" terminus="Maan" />
        <Neighbour lang={lang} station={next} dir="down" terminus="District Court" />
      </div>
    </section>
  );
}

function Neighbour({
  station,
  lang,
  dir,
  terminus,
}: {
  station?: Station;
  lang: Lang;
  dir: "up" | "down";
  terminus: string;
}) {
  return (
    <div className={`flex min-h-12 items-center gap-2 px-4 py-2 ${dir === "down" ? "border-l border-line" : ""}`}>
      <span aria-hidden="true" className="text-lg font-bold text-pink">
        {dir === "up" ? "↑" : "↓"}
      </span>
      <span className="min-w-0">
        <span className="block text-[0.68rem] font-bold tracking-widest text-muted uppercase">
          {terminus}
        </span>
        <span lang={lang} className={`block truncate font-semibold ${station?.isOpen === false ? "text-muted" : ""}`}>
          {station ? stationName(station, lang) : "—"}
        </span>
      </span>
    </div>
  );
}
