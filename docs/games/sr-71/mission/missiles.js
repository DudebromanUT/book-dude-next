// Radar sites, surface-to-air missiles and the jammer. No graphics; metres, seconds, degrees.
// A missile steers for the spot where its radar thinks the jet will be. Speeding up, turning or jamming makes that guess wrong,
// and thin air up high leaves its small fins little to push on, so it can't correct in time.
const LEVELS = {
  // For a cadet, staying above about Mach 2.9 and 70,000 feet is enough by itself, as it often was in real life.
  cadet: { burst: 60, look: 3, g: 3.5, perSite: 1, ecmSecs: 45, outrun: true },
  pilot: { burst: 150, look: 1.5, g: 5, perSite: 2, ecmSecs: 20 }
};
const TOP = 1250, BURN = 22, LIFE = 85, RECHARGE = 25;
const sub = (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }), len = v => Math.hypot(v.x, v.y, v.z);

/** Seconds until something at `from` moving at `speed` can meet a target at p with velocity v. */
function meet(from, speed, p, v) {
  let t = len(sub(p, from)) / speed;
  for (let i = 0; i < 6; i++) t = len(sub({ x: p.x + v.x * t, y: p.y + v.y * t, z: p.z + v.z * t }, from)) / speed;
  return Math.min(t, LIFE);
}

/** `tune` changes the distances and the missiles for another aircraft: { search, track, fire, level }. */
export function createDefences(level, sites, tune = {}) {
  const { search: SEARCH = 150000, track: TRACK = 105000, fire: FIRE = 80000 } = tune, L = tune.level || LEVELS[level] || LEVELS.cadet, left = new Map(sites.map(s => [s.id, L.perSite])), wait = new Map();
  const threat = { level: 'none', bearingDeg: 0, timeToImpactS: null, ecmOn: false, ecmCharge: 1 };
  const d = { threat, missiles: [], step, clear() { d.missiles.length = 0; Object.assign(threat, { level: 'none', timeToImpactS: null }); } };
  let flat = false, count = 0;

  function step(dt, jet, wantEcm) {
    const ev = [];
    if (threat.ecmCharge <= 0) flat = true; else if (threat.ecmCharge >= 0.35) flat = false;
    threat.ecmOn = !!wantEcm && !flat;
    threat.ecmCharge = Math.max(0, Math.min(1, threat.ecmCharge + (threat.ecmOn ? -dt / L.ecmSecs : dt / RECHARGE)));
    let near = null, range = Infinity;
    for (const s of sites) {
      const r = Math.hypot(s.x - jet.x, s.z - jet.z); if (r < range) { near = s; range = r; }
      wait.set(s.id, Math.max(0, (wait.get(s.id) || 0) - dt));
      // A site fires at a jet that is coming closer, never at one already leaving.
      const coming = (s.x - jet.x) * jet.velocity.x + (s.z - jet.z) * jet.velocity.z > 0;
      if (r < FIRE && coming && left.get(s.id) > 0 && !wait.get(s.id) && !jet.onGround) {
        left.set(s.id, left.get(s.id) - 1); wait.set(s.id, 14);
        const m = { id: ++count, site: s.id, x: s.x, y: (s.y || 0) + 10, z: s.z, speed: 150, age: 0, look: 0, fooled: 0, seen: null, dir: { x: 0, y: 1, z: 0 }, closest: Infinity };
        d.missiles.push(m); ev.push({ type: 'launch', missile: m });
      }
    }
    for (const m of [...d.missiles]) {
      m.age += dt; m.look -= dt;
      m.fooled = Math.max(0, m.fooled + (threat.ecmOn ? 70 : L.outrun && jet.speed > 870 && jet.y > 21500 ? 12 : -25) * dt); // metres the jammer has pushed the radar's guess off
      m.speed = m.age < BURN ? Math.min(TOP, m.speed + 85 * dt) : m.speed - 9 * dt;
      if (!m.seen || (m.look <= 0 && !threat.ecmOn)) { m.seen = { x: jet.x, y: jet.y, z: jet.z, v: { ...jet.velocity }, at: m.age }; m.look = L.look; }
      const past = m.age - m.seen.at, v = m.seen.v, p = { x: m.seen.x + v.x * past, y: m.seen.y + v.y * past, z: m.seen.z + v.z * past }, sp = Math.hypot(v.x, v.z) || 1;
      p.x -= v.x / sp * m.fooled; p.y -= m.fooled / 2; p.z -= v.z / sp * m.fooled;
      const t = meet(m, Math.max(m.speed, m.age < BURN ? 1000 : 0), p, v), want = sub({ x: p.x + v.x * t, y: p.y + v.y * t, z: p.z + v.z * t }, m), wl = len(want) || 1;
      // Fins grip less in thin air: full turning near the ground, a small part of it at 80,000 feet.
      const maxTurn = L.g * 9.81 * Math.max(0.12, Math.exp(-m.y / 12000)) * 3 / m.speed * dt;
      const w = { x: want.x / wl, y: want.y / wl, z: want.z / wl }, off = Math.acos(Math.max(-1, Math.min(1, w.x * m.dir.x + w.y * m.dir.y + w.z * m.dir.z)));
      const k = off > maxTurn ? maxTurn / off : 1, n = { x: m.dir.x + (w.x - m.dir.x) * k, y: m.dir.y + (w.y - m.dir.y) * k, z: m.dir.z + (w.z - m.dir.z) * k }, nl = len(n) || 1;
      m.dir = { x: n.x / nl, y: n.y / nl, z: n.z / nl };
      // Closest approach within this step, so a fast pass isn't skipped between two steps.
      const rel = sub(m, jet), rv = { x: m.dir.x * m.speed - jet.velocity.x, y: m.dir.y * m.speed - jet.velocity.y, z: m.dir.z * m.speed - jet.velocity.z };
      const rr = rv.x ** 2 + rv.y ** 2 + rv.z ** 2, tc = Math.max(0, Math.min(dt, -(rel.x * rv.x + rel.y * rv.y + rel.z * rv.z) / (rr || 1)));
      const gap = Math.hypot(rel.x + rv.x * tc, rel.y + rv.y * tc, rel.z + rv.z * tc);
      m.closest = Math.min(m.closest, gap); m.distanceM = len(rel); m.closing = -(rel.x * rv.x + rel.y * rv.y + rel.z * rv.z) / (m.distanceM || 1);
      m.x += m.dir.x * m.speed * dt; m.y += m.dir.y * m.speed * dt; m.z += m.dir.z * m.speed * dt;
      const gone = gap < L.burst ? 'hit' : m.age > 8 && m.closing < 0 && m.distanceM > m.closest + 300 ? 'evaded' : m.age > LIFE || m.speed < 300 && m.age > BURN || m.y < 0 ? 'evaded' : '';
      if (gone) { d.missiles.splice(d.missiles.indexOf(m), 1); ev.push({ type: gone, missile: m, closestM: m.closest }); }
    }
    const lead = d.missiles.slice().sort((a, b) => a.distanceM - b.distanceM)[0], from = lead || near;
    if (from) threat.bearingDeg = (Math.atan2(from.x - jet.x, -(from.z - jet.z)) * 180 / Math.PI + 360) % 360;
    threat.timeToImpactS = lead && lead.closing > 0 ? lead.distanceM / lead.closing : null;
    const armed = near && (left.get(near.id) > 0 && (near.x - jet.x) * jet.velocity.x + (near.z - jet.z) * jet.velocity.z > 0);
    threat.level = lead ? 'launch' : armed && range < TRACK ? 'track' : armed && range < SEARCH ? 'search' : 'none';
    return ev;
  }
  return d;
}
