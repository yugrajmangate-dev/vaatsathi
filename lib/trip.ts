import { STATIONS } from "./stations";
import type { Station } from "./types";

export interface TripPlan {
  from: Station;
  to: Station;
  towards: Station; // terminus the rider should board towards
  stops: Station[]; // stations after `from`, up to and including `to`
  stopCount: number; // stations where the train actually stops (open ones)
  skipped: Station[]; // closed stations the train passes
  interchange: string[];
}

/** Pure function over the station data: no invented times, fares or platforms. */
export function planTrip(fromId: string, toId: string): TripPlan | null {
  const a = STATIONS.findIndex((s) => s.id === fromId);
  const b = STATIONS.findIndex((s) => s.id === toId);
  if (a < 0 || b < 0 || a === b) return null;
  const dir = b > a ? 1 : -1;
  const stops: Station[] = [];
  for (let i = a + dir; i !== b + dir; i += dir) stops.push(STATIONS[i]);
  const to = STATIONS[b];
  return {
    from: STATIONS[a],
    to,
    towards: dir > 0 ? STATIONS[STATIONS.length - 1] : STATIONS[0],
    stops,
    stopCount: stops.filter((s) => s.isOpen).length,
    skipped: stops.filter((s) => !s.isOpen),
    interchange: to.interchange,
  };
}

export function nearestOpen(id: string): Station | null {
  const i = STATIONS.findIndex((s) => s.id === id);
  for (let d = 1; d < STATIONS.length; d++) {
    for (const j of [i - d, i + d]) if (STATIONS[j]?.isOpen) return STATIONS[j];
  }
  return null;
}
