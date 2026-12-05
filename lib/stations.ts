import data from "@/data/pink-line-stations.json";
import type { Lang, Station } from "./types";

export const LINE = data.line;
export const STATIONS: Station[] = (data.stations as Station[])
  .slice()
  .sort((a, b) => a.order - b.order);

export function getStation(id: string): Station | undefined {
  return STATIONS.find((s) => s.id === id);
}

export function stationName(s: Station, lang: Lang): string {
  return lang === "mr" ? s.name_mr : lang === "hi" ? s.name_hi : s.name_en;
}

/** STATION_CONTEXT exactly as docs/PROMPTS.md §1 describes. */
export function buildStationContext(id: string) {
  const s = getStation(id);
  if (!s) return null;
  return {
    current: {
      id: s.id,
      order: s.order,
      name_en: s.name_en,
      name_mr: s.name_mr,
      name_hi: s.name_hi,
      isOpen: s.isOpen,
    },
    line: "Pink Line (Line 3), Maan to District Court",
    stations: STATIONS.map((x) => ({ order: x.order, name_en: x.name_en, isOpen: x.isOpen })),
  };
}
