// Refueling: the Refuel button brings the jet in behind the tanker, and lining up with the boom is the challenge. No graphics.
// fly() moves the pair (main.js calls it through flight.ride in place of the flight model); step() decides on contact and fuel.
// `off` is how far the jet is from the perfect spot, in metres: right, up, back. The stick moves right and up, the power slider moves back.
// Real refuelings took many minutes; holding on is squeezed into about 25 seconds here.
const RAD = Math.PI / 180, ALT = 7620, FLOW = 2200, HOLD = 0.5, AIM = 1.2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const SPEED = 262, BACK = 32, BELOW = 11, FULL = 55000; // the perfect spot is BACK behind and BELOW under the middle of the tanker
export const ALPHA = 0.06;                                      // the jet's nose-up angle while it holds station
// aim, aimBack: how close is close enough for the boom operator to plug in. keep, keepBack: how far she can drift before the boom lets go.
const LEVELS = {
  cadet: { aim: 1.5, aimBack: 2.4, keep: 3.6, keepBack: 4.6, gust: 0.6, heavy: 0.3, lag: 0.4, help: 1 },
  pilot: { aim: 0.9, aimBack: 1.5, keep: 2.2, keepBack: 3, gust: 0.85, heavy: 0.5, lag: 0.7, help: 0 }
};

export function createTanker(level, jet, { alt = ALT, rand = Math.random } = {}) {
  const L = LEVELS[level] || LEVELS.cadet, h = jet.headingDeg * RAD, sin = Math.sin(h), cos = Math.cos(h);
  const off = { right: rand() < 0.5 ? -8 : 8, up: -6.5, back: 24 }, v = { right: 0, up: 0, back: 0 };
  const t = { x: jet.x + sin * (BACK + off.back), y: alt, z: jet.z - cos * (BACK + off.back), headingDeg: jet.headingDeg, off, window: L.aim, windowBack: L.aimBack, aim: 0, connected: false, done: false, away: 0, drops: 0, seconds: 0, fuelAdded: 0, distanceM: 0, advice: '', fly, step };
  let bank = 0, trying = 0, clock = 0, from = { right: 0, up: 0 }, to = { right: 0, up: 0 };

  // Rough air: a push that drifts smoothly to a new strength and direction every 2.5 seconds.
  function gust(dt) {
    clock -= dt; if (clock <= 0) { clock += 2.5; from = to; const a = rand() * 2 * Math.PI, k = L.gust * (0.55 + 0.45 * rand()); to = { right: Math.cos(a) * k, up: Math.sin(a) * k }; }
    const p = 1 - clock / 2.5, s = p * p * (3 - 2 * p); return { right: from.right + (to.right - from.right) * s, up: from.up + (to.up - from.up) * s };
  }
  /** Moves the tanker on, and the jet with it. Returns where the jet is and how it sits, for flight.ride(). */
  function fly(dt, input) {
    t.x += sin * SPEED * dt; t.z -= cos * SPEED * dt;
    const side = Math.max(Math.abs(off.right), Math.abs(off.up)), g = gust(dt), slide = 2.2 + 4 * clamp((side - 2) / 8, 0, 1), close = 2 + 6 * clamp((off.back - 3) / 14, 0, 1);
    const lever = clamp((input.throttle - HOLD) / HOLD, -1, 1), push = Math.abs(lever) < 0.08 ? 0 : lever, x = clamp(input.stickX || 0, -1, 1), y = clamp(input.stickY || 0, -1, 1);
    let want = { right: x * slide, up: y * slide, back: -push * (push > 0 ? close : 3) };
    if (t.away > 0) { t.away = Math.max(t.away - dt, off.up > -3 || off.back < 5 ? 0.01 : 0); want = { right: -off.right * 0.5, up: clamp(-6 - off.up, -4, 4), back: clamp(13 - off.back, -5, 5) }; } // the operator called "breakaway": drop down and back
    const k = Math.min(1, dt / L.lag); for (const a of ['right', 'up', 'back']) v[a] += (want[a] - v[a]) * k;
    const heavy = t.connected ? L.heavy * Math.min(1, t.fuelAdded / FULL) : 0; // a filling jet sinks unless she holds it up
    off.right = clamp(off.right + (v.right + g.right) * dt, -28, 28); off.up = clamp(off.up + (v.up + g.up - heavy) * dt, -28, 6); off.back = clamp(off.back + v.back * dt, -7, 45);
    bank += (clamp((want.right - v.right) * 0.05 + x * 0.07 + g.right * 0.05, -0.22, 0.22) - bank) * Math.min(1, dt * 4);
    const b = BACK + off.back;
    return { x: t.x - sin * b + cos * off.right, y: t.y - BELOW + off.up, z: t.z + cos * b + sin * off.right, speed: SPEED - v.back, headingRad: h, gamma: (v.up + g.up) / SPEED, bank, alpha: ALPHA, power: 0.56 + 0.16 * push };
  }
  function step(dt, j) {
    const side = Math.hypot(off.right, off.up); t.distanceM = Math.hypot(side, off.back);
    if (t.done) { t.connected = false; return 0; }
    t.seconds += dt;
    // On the easier level the window slowly grows, so nobody is stuck here.
    if (!t.connected) { trying += dt; const grow = 1 + L.help * clamp((trying - 35) / 50, 0, 1); t.window = L.aim * grow; t.windowBack = L.aimBack * grow; }
    if (t.away <= 0 && (off.up > 5 || off.back < -6)) { if (t.connected) t.drops++; t.connected = false; t.aim = 0; t.away = 3; }
    if (t.away > 0) { t.advice = 'Too close! Dropping back to try again.'; return 0; }
    const there = side < t.window && Math.abs(off.back) < t.windowBack; let lb = 0;
    if (t.connected) {
      if (side > Math.max(L.keep, t.window * 1.4) || Math.abs(off.back) > Math.max(L.keepBack, t.windowBack * 1.3)) { t.connected = false; t.aim = 0; t.drops++; }
      else {
        lb = Math.min(FLOW * dt, Math.max(0, j.fuelMaxLb - j.fuelLb), Math.max(0, FULL - t.fuelAdded)); t.fuelAdded += lb;
        if (t.fuelAdded >= FULL - 0.01 || j.fuelMaxLb - j.fuelLb - lb < 1) t.done = true;
      }
    } else { t.aim = clamp(t.aim + (there ? dt : -dt * 1.5) / AIM, 0, 1); if (t.aim >= 1) { t.connected = true; trying = 0; } }
    t.advice = advise(there);
    return lb;
  }
  function advise(there) {
    const r = off.right, u = off.up, across = Math.abs(r) > Math.abs(u) ? (r > 0 ? 'left' : 'right') : u > 0 ? 'down' : 'up', where = { left: 'Go left', right: 'Go right', up: 'Go up: stick {climb}', down: 'Go down: stick {dive}' }[across];
    const along = off.back > 0 ? 'Move closer: power up' : 'Back off: power down';
    if (t.connected) return Math.hypot(r, u) > L.keep * 0.55 ? `Drifting! ${where}` : Math.abs(off.back) > L.keepBack * 0.55 ? `Drifting! ${along}` : 'Connected! Hold it steady';
    if (there) return 'Hold it right there...';
    return Math.hypot(r, u) > Math.max(t.window * 0.8, Math.min(6, off.back * 0.35)) ? where : Math.abs(off.back) > t.windowBack * 0.8 ? along : where;
  }
  return t;
}
/** What the boom operator thinks of the flying. */
export const verdict = drops => drops === 0 ? 'Perfect flying! You held on the whole time.' : drops === 1 ? 'Good flying! The boom slipped off just once.' : `You kept at it. The boom slipped off ${drops} times.`;
