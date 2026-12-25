// Sums for finding the way. No graphics here, so it also runs in Node tests.
const NAMES = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
export const EDGE = 1200000;                               // metres from Salt Lake City; the map stops a little farther out
/** Miles, compass bearing and a kid-sized travel time from the jet to a place. */
export function travel(s, p) {
  const dx = p.x - s.x, dz = p.z - s.z, miles = Math.hypot(dx, dz) / 1609.344, bearing = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360, min = miles / 33;
  return { miles, bearing, compass: NAMES[Math.round(bearing / 45) % 8], time: min < 1.5 ? 'About a minute at Mach 3.' : `About ${Math.round(min)} minutes at Mach 3.` };
}
export function turnText(s, p) { const d = ((travel(s, p).bearing - s.headingDeg + 540) % 360) - 180; return Math.abs(d) < 12 ? 'straight ahead.' : Math.abs(d) > 150 ? 'behind you. Turn around.' : `turn ${d > 0 ? 'right' : 'left'}.`; }
/** True when it is time to slow down and descend for a landing: height and speed both take distance to lose. */
export const timeToStartDown = (s, miles) => miles < 12 + s.aglFt / 1000 * 1.6 + Math.max(0, s.mach - 0.8) * 35 && s.aglFt > 3000;
/** Lined up at the start of a runway. `name` is the number painted at the end she starts from, such as 34R. */
export function runwaySpot(field, name) {
  const r = field.runways.find(q => q.ends.includes(name)), back = r.ends[1] === name, [ax, az] = back ? r.to : r.from, [bx, bz] = back ? r.from : r.to, l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
  return { x: ax + ux * 70, z: az + uz * 70, headingDeg: (Math.atan2(ux, -uz) * 180 / Math.PI + 360) % 360, throttle: 0, speed: 0, fuelLb: 45000 };
}
// Over central Utah at 78,000 feet, flying north with the Great Salt Lake ahead.
export const cruiseSpot = { x: 15000, z: 150000, y: 78000 * 0.3048, headingDeg: 350, speed: 885, fuelLb: 60000, throttle: 0.9 };
