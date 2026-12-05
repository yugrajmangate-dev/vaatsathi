import type { Station } from "./types";

export type LastMileKind = "walk" | "bus" | "auto";

const TRAVEL_MODE: Record<LastMileKind, string> = {
  walk: "walking",
  bus: "transit",
  auto: "driving",
};

/** Google Maps directions links (no key) from the station to the destination (PROMPTS.md §3). */
export function mapsLinks(station: Pick<Station, "lat" | "lng">, destination: string) {
  const link = (kind: LastMileKind) =>
    "https://www.google.com/maps/dir/?" +
    new URLSearchParams({
      api: "1",
      origin: `${station.lat},${station.lng}`,
      destination,
      travelmode: TRAVEL_MODE[kind],
    }).toString();
  return { walk: link("walk"), bus: link("bus"), auto: link("auto") };
}
