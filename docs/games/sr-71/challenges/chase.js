// The MiG chase: what the fighters and their missiles do. No graphics, tested in Node.
// step() returns things for the add-on to do: { type: 'say' | 'launch' | 'dodged' | 'hit' | 'away' | 'won', ... }
const FT = 0.3048, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** shots: missiles in all. gap: seconds between them. pull: how hard a missile can turn, m/s2 (her own hardest turn is about 17). lock: chase time before the MiGs run short of fuel. */
export const LEVELS = {
  easier: { migs: 2, shots: 3, gap: 26, pull: 12.5, fuel: 125 },
  harder: { migs: 4, shots: 7, gap: 14, pull: 19, fuel: 165 },
};
export const START = { x: 0, z: -150000, y: 18600, speed: 700, headingDeg: 0, fuelLb: 45000, throttle: 0.75 };
export const TOP = 20700, FASTEST = 835;                  // [pub] about 67,900 ft and Mach 2.83 for a MiG-25
const REACH = 3300;                                       // their missiles cannot climb farther than this above them
const SPOTS = [[-190, 25, -240], [230, -20, -330], [-420, -60, 60], [470, 40, -60]];   // right, up, back of her, metres

export function createChase(level = 'easier') {
  const L = LEVELS[level], out = [];
  const c = { level, t: 0, migs: [], missiles: [], shots: L.shots, dodged: 0, topMach: 0, topFt: 0, state: 'chase', step, nearest: null };
  let since = 0, told = 0, id = 0;
  const say = (text, secs = 5) => out.push({ type: 'say', text, secs });

  function step(dt, s) {
    if (c.state !== 'chase') return [];
    out.length = 0; c.t += dt; since += dt; c.topMach = Math.max(c.topMach, s.mach); c.topFt = Math.max(c.topFt, s.altFt);
    if (!c.migs.length) SPOTS.slice(0, L.migs).forEach(([r, u, b], i) => { const p = beside(s, r, u, b); c.migs.push({ i, ...p, speed: s.speed, heading: s.headingRad, climb: 0, bank: 0, burn: false, gone: false, spot: [r, u, b] }); });
    if (told === 0) { told = 1; say('MiG-25 fighters, right beside you! Full power and climb', 6); }
    if (told === 1 && c.t > 7) { told = 2; say('They are dropping back to shoot. Get faster and higher than they can', 6); }
    for (const m of c.migs) fly(m, dt, s);
    shoot(s);
    for (const m of c.missiles) home(m, dt, s);
    c.missiles = c.missiles.filter(m => !m.done);
    c.nearest = c.missiles.slice().sort((a, b) => a.left - b.left)[0] || null;
    if (c.migs.every(m => m.gone) && !c.missiles.length) { c.state = 'won'; out.push({ type: 'won', ...result() }); }
    return out;
  }
  function beside(s, r, u, b) { const h = s.headingRad, S = Math.sin(h), C = Math.cos(h); return { x: s.x + C * r - S * b, y: s.y + u, z: s.z + S * r + C * b }; }

  function fly(m, dt, s) {
    const dx = s.x - m.x, dy = s.y - m.y, dz = s.z - m.z; m.dist = Math.hypot(dx, dy, dz); m.above = dy;
    if (c.t < 7 && !m.gone) {                             // alongside, so that she sees them
      const p = beside(s, ...m.spot), k = 1 - Math.exp(-dt * 3); m.speed = s.speed; m.heading = s.headingRad; m.climb = s.velocity.y;
      m.x += s.velocity.x * dt + (p.x + s.velocity.x * dt - m.x - s.velocity.x * dt) * k; m.y += (Math.min(p.y, TOP) - m.y) * k; m.z += s.velocity.z * dt + (p.z - m.z) * k; m.bank += (s.rollRad - m.bank) * k; return;
    }
    const want = m.gone ? m.heading + 0.8 : Math.atan2(dx, -dz), off = wrap(want - m.heading), turn = clamp(off * 0.8, -0.035, 0.035);
    m.heading += turn * dt; m.bank += (clamp(turn * m.speed / 9.8 * 0.8, -1.1, 1.1) - m.bank) * (1 - Math.exp(-dt * 1.5));
    const place = 5200 + m.i * 900, ahead = Math.abs(off) > 1.6, goal = m.gone ? 520 : ahead ? s.speed - 170 : clamp(s.speed + (m.dist - place) * 0.05, s.speed - 170, FASTEST);
    m.speed += clamp(goal - m.speed, -22 * dt, 7 * dt); m.speed = Math.min(m.speed, FASTEST); m.burn = !m.gone && goal > m.speed - 5;
    const climb = m.gone ? -60 : clamp((Math.min(s.y - 150, TOP) - m.y) * 0.05, -120, 70); m.climb += (climb - m.climb) * (1 - Math.exp(-dt * 0.8));
    m.x += Math.sin(m.heading) * m.speed * dt; m.y += m.climb * dt; m.z -= Math.cos(m.heading) * m.speed * dt;
    if (!m.gone && (c.t > L.fuel + m.i * 4 || c.t > 25 && (dy > REACH || m.dist > 26000))) { m.gone = dy > REACH ? 'height' : m.dist > 26000 ? 'speed' : 'fuel'; out.push({ type: 'away', why: m.gone, left: c.migs.filter(q => !q.gone).length }); }
  }
  function shoot(s) {
    if (!c.shots || since < L.gap && c.shots < L.shots || c.missiles.length || c.t < 12) return;
    const m = c.migs.filter(q => !q.gone && q.dist > 3200 && q.dist < 16000 && q.above < REACH && Math.abs(wrap(Math.atan2(s.x - q.x, -(s.z - q.z)) - q.heading)) < 0.5).sort((a, b) => a.dist - b.dist)[0]; if (!m) return;
    c.shots--; since = 0; const d = m.dist, dir = { x: (s.x - m.x) / d, y: (s.y - m.y) / d, z: (s.z - m.z) / d };
    c.missiles.push({ id: ++id, x: m.x, y: m.y - 6, z: m.z, dir, speed: m.speed, age: 0, closest: 1e9, left: 20, ax: 0, ay: 0, az: 0 }); out.push({ type: 'launch' });
  }
  /** Steers to where she is going to be, but can only turn so hard, and a little late. A long hard bank beats it. */
  function home(m, dt, s) {
    const rx = s.x - m.x, ry = s.y - m.y, rz = s.z - m.z, d = Math.hypot(rx, ry, rz); m.age += dt; m.speed = Math.min(m.speed + 55 * dt, Math.max(1150, s.speed + 380));
    const vx = m.dir.x * m.speed, vy = m.dir.y * m.speed, vz = m.dir.z * m.speed, wx = s.velocity.x - vx, wy = s.velocity.y - vy, wz = s.velocity.z - vz, closing = -(rx * wx + ry * wy + rz * wz) / d;
    m.dist = d; m.left = closing > 20 ? d / closing : 30; m.closest = Math.min(m.closest, d); m.passing ||= closing > 150;
    if (d < 45 || closing > 0 && m.left < dt * 1.5 && missBy() < 45) { m.done = true; c.state = 'hit'; out.push({ type: 'hit' }); return; }
    if (m.passing && closing < 0 || m.age > 32) { m.done = true; c.dodged++; out.push({ type: 'dodged', missile: { x: m.x, y: m.y, z: m.z, closest: m.closest } }); return; }
    // proportional navigation: turn at three times the rate that she drifts across its view
    const ox = (ry * wz - rz * wy) / (d * d), oy = (rz * wx - rx * wz) / (d * d), oz = (rx * wy - ry * wx) / (d * d), N = 3 * Math.max(closing, 100), ux = m.dir.x, uy = m.dir.y, uz = m.dir.z;
    let ax = N * (oy * uz - oz * uy), ay = N * (oz * ux - ox * uz), az = N * (ox * uy - oy * ux); const a = Math.hypot(ax, ay, az), k = a > L.pull ? L.pull / a : 1, lag = 1 - Math.exp(-dt / 0.6);
    m.ax += (ax * k - m.ax) * lag; m.ay += (ay * k - m.ay) * lag; m.az += (az * k - m.az) * lag;
    let nx = vx + m.ax * dt, ny = vy + m.ay * dt, nz = vz + m.az * dt; const n = Math.hypot(nx, ny, nz); m.dir = { x: nx / n, y: ny / n, z: nz / n };
    m.x += m.dir.x * m.speed * dt; m.y += m.dir.y * m.speed * dt; m.z += m.dir.z * m.speed * dt;
    function missBy() { const t = m.left; return Math.hypot(rx + wx * t, ry + wy * t, rz + wz * t); }
  }
  function result() {
    const fast = c.topMach >= 2.85, high = c.topFt >= 72000, stars = 1 + fast + high;
    return { stars, fast, high, dodged: c.dodged, score: Math.min(1000, (level === 'harder' ? 250 : 100) + 200 * stars + Math.round(Math.max(0, L.fuel - c.t) * 1.2)) };
  }
  return c;
}
