export type Point = {
  latitude: number;
  longitude: number;
  altitude?: number | null;
};
type Report = {
  hex: string;
  flight?: string;
  r?: string;
  t?: string;
  lat: number;
  lon: number;
  alt_baro?: number | string;
  alt_geom?: number;
  track?: number;
  seen_pos?: number;
};
const rad = Math.PI / 180;
export const wrap = (a: number) => (((a % 360) + 540) % 360) - 180;

export function nearby(data: { ac: Report[] }, here: Point) {
  return data.ac
    .flatMap((a) => {
      const feet = a.alt_geom ?? a.alt_baro;
      if (
        !a.hex ||
        a.alt_baro === "ground" ||
        !Number.isFinite(a.lat) ||
        !Number.isFinite(a.lon) ||
        typeof feet !== "number" ||
        (a.seen_pos ?? 0) > 45
      )
        return [];
      // Local tangent plane, in km. Longitude degrees shrink toward the poles.
      const north = (a.lat - here.latitude) * 111.2;
      const east =
        wrap(a.lon - here.longitude) * 111.2 * Math.cos(here.latitude * rad);
      const distance = Math.hypot(north, east);
      if (distance > 35) return [];
      const height = (feet * 0.3048 - (here.altitude ?? 0)) / 1000;
      return [
        {
          id: a.hex,
          name: a.flight?.trim() || a.r || a.hex.toUpperCase(),
          model: a.t || "Unknown type",
          registration: a.r,
          feet,
          track: a.track,
          latitude: a.lat,
          longitude: a.lon,
          distance,
          bearing: (360 + Math.atan2(east, north) / rad) % 360,
          elevation: Math.atan2(height, distance) / rad,
        },
      ];
    })
    .sort((a, b) => a.distance - b.distance);
}
export type Flight = ReturnType<typeof nearby>[number];
export const details = (f: Flight) =>
  [
    f.model,
    f.registration !== f.name && f.registration,
    Math.round(f.feet).toLocaleString() + " ft",
    f.distance.toFixed(1) + " km",
  ]
    .filter(Boolean)
    .join("  ·  ");

type Vector = { x: number; y: number; z: number };
function cross(a: Vector, b: Vector) {
  const x = a.y * b.z - a.z * b.y,
    y = a.z * b.x - a.x * b.z,
    z = a.x * b.y - a.y * b.x;
  const length = Math.hypot(x, y, z) || 1;
  return { x: x / length, y: y / length, z: z / length };
}
// Project the back camera (-Z) onto a compass basis fixed to the earth.
export function aim(up: Vector, field: Vector, declination: number) {
  const east = cross(field, up),
    north = cross(up, east);
  return {
    bearing: (Math.atan2(-east.z, -north.z) / rad + declination + 360) % 360,
    elevation: Math.atan2(-up.z, Math.hypot(up.x, up.y)) / rad,
  };
}
