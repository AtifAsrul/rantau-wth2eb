// The festival run's timeline, shared by the 3D field (webgl/festival.ts) and its captions (animations/festival.ts):
// track progress 0–1 → the field turns in, the roofs lift, five zone stops, then it settles beside the zone list.
export const FT = { lift: [0.06, 0.16], zones: [0.18, 0.84], settle: [0.84, 0.93] } as const;

/** which zone stop the run is at (-1 outside them) and how far through it (0–1) */
export function stopAt(p: number) {
  const [a, b] = FT.zones;
  if (p < a || p >= b) return { zone: -1, k: 0 };
  const u = ((p - a) / (b - a)) * 5, zone = Math.min(4, Math.floor(u));
  return { zone, k: u - zone };
}

/** the caption on screen: 0 the field, 1 the roofs, 2–6 the zones, 7 the map (the zone list takes over) */
export const chapterAt = (p: number) => (p < FT.lift[0] + 0.02 ? 0 : p < FT.zones[0] ? 1 : p < FT.zones[1] ? 2 + stopAt(p).zone : 7);
