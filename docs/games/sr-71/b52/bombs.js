// How bombs fall. No graphics; metres, seconds. A bomb keeps the aircraft's speed and air slowly takes it away, so it lands ahead of where it was dropped.
const G = 9.81, DRAG = 9.8 / 330 ** 2;                 // a streamlined 500 lb bomb falls at about 330 m/s at most near the ground: a guess
export function fall(b, dt) {
  const v = Math.hypot(b.vx, b.vy, b.vz), k = DRAG * Math.exp(-Math.max(0, b.y) / 9000) * v;
  b.vx -= b.vx * k * dt; b.vz -= b.vz * k * dt; b.vy -= (G + b.vy * k) * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.t = (b.t || 0) + dt; return b;
}
/** Where the middle of the string would land if the first bomb left now, and how long the fall takes. */
export function predict(jet, groundY, stringSecs = 0) {
  const v = jet.velocity, b = { x: jet.x + v.x * stringSecs / 2, y: jet.y, z: jet.z + v.z * stringSecs / 2, vx: v.x, vy: v.y, vz: v.z, t: 0 };
  while (b.y > groundY && b.t < 120) fall(b, 0.25);
  const back = (groundY - b.y) / (b.vy || -1); return { x: b.x + b.vx * back, y: groundY, z: b.z + b.vz * back, t: b.t + back };
}
/** A point in a target's own measure: along (toward the way it is approached) and across (right of that). */
export function local(site, p) { const h = site.headingDeg * Math.PI / 180, dx = p.x - site.x, dz = p.z - site.z; return { along: dx * Math.sin(h) - dz * Math.cos(h), across: dx * Math.cos(h) + dz * Math.sin(h) }; }
export function place(site, along, across) { const h = site.headingDeg * Math.PI / 180; return { x: site.x + along * Math.sin(h) + across * Math.cos(h), z: site.z - along * Math.cos(h) + across * Math.sin(h) }; }
/** 'target', 'homes' or 'field'. homes: [along, across, long, wide] rectangles. */
export function landed(site, p) {
  const q = local(site, p); if (Math.abs(q.along) <= site.long / 2 && Math.abs(q.across) <= site.wide / 2) return 'target';
  return (site.homes || []).some(([a, c, l, w]) => Math.abs(q.along - a) <= l / 2 && Math.abs(q.across - c) <= w / 2) ? 'homes' : 'field';
}
