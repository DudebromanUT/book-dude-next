// The KC-135Q tanker: where it flies, when the boom connects, and how much fuel flows. No graphics.
// Real refuelings took many minutes; this one is squeezed into about half a minute.
const RAD = Math.PI / 180, ALT = 7620, SPEED = 262, FLOW = 2000, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Where the jet should sit, measured from the middle of the tanker: behind and below, at the end of the boom.
export const BACK = 32, BELOW = 11;
const LEVELS = {
  cadet: { reach: 45, keep: 75, closing: 14, helpM: 1500, help: 14 }, // the tanker slides over to help
  pilot: { reach: 14, keep: 22, closing: 6, helpM: 0, help: 0 }
};

export function createTanker(level, jet, { alt = ALT, speed = SPEED } = {}) {
  const L = LEVELS[level] || LEVELS.cadet;
  const t = { x: 0, y: alt, z: 0, headingDeg: jet.headingDeg, connected: false, done: false, fuelAdded: 0, distanceM: 0, behindM: 0, rightM: 0, belowM: 0, closing: 0, advice: '', step };
  const place = ahead => {
    t.headingDeg = jet.headingDeg; const h = t.headingDeg * RAD;
    t.x = jet.x + Math.sin(h) * ahead; t.z = jet.z - Math.cos(h) * ahead; t.y = alt;
  };
  // The gap left between the jet and the end of the boom, along the tanker's own directions.
  const measure = j => {
    const h = t.headingDeg * RAD, dx = t.x - j.x, dz = t.z - j.z;
    t.behindM = dx * Math.sin(h) - dz * Math.cos(h) - BACK; t.rightM = -(dx * Math.cos(h) + dz * Math.sin(h)); t.belowM = t.y - BELOW - j.y;
    t.distanceM = Math.hypot(t.behindM, t.rightM, t.belowM);
  };
  place(8000); measure(jet);

  function step(dt, j) {
    const h = t.headingDeg * RAD, along = j.velocity.x * Math.sin(h) - j.velocity.z * Math.cos(h);
    t.x += Math.sin(h) * speed * dt; t.z -= Math.cos(h) * speed * dt; measure(j);
    if (!t.done && t.distanceM > 25000) { place(8000); measure(j); }
    t.closing = along - speed;
    if (!t.done && L.help && t.distanceM < L.helpM && Math.abs(t.closing) < 30) {
      const move = v => clamp(v * 0.35, -L.help, L.help) * dt, f = move(t.behindM), r = move(t.rightM), d = move(t.belowM);
      t.x += -Math.sin(h) * f + Math.cos(h) * r; t.z += Math.cos(h) * f + Math.sin(h) * r; t.y -= d; measure(j);
    }
    if (t.done) { t.connected = false; t.advice = 'Tanks are full. Slide away and climb.'; return 0; }
    t.connected = t.connected ? t.distanceM < L.keep : t.distanceM < L.reach && Math.abs(t.closing) < L.closing;
    if (t.connected) {
      const lb = Math.min(FLOW * dt, Math.max(0, j.fuelMaxLb - j.fuelLb), Math.max(0, 55000 - t.fuelAdded));
      t.fuelAdded += lb; t.advice = 'Connected! Hold it steady.';
      if (t.fuelAdded >= 55000 || j.fuelMaxLb - j.fuelLb - lb < 1) t.done = true;
      return lb;
    }
    t.advice = t.behindM < -30 ? 'You passed the tanker. Slow down and let it move ahead.'
      : t.behindM < 2500 && t.closing > 40 ? 'Too fast. Slow down.'
      : Math.abs(t.belowM) > 60 && t.behindM < 4000 ? (t.belowM > 0 ? 'Climb a little to the tanker.' : 'Come down a little to the tanker.')
      : Math.abs(t.rightM) > 60 && t.behindM < 4000 ? `Slide ${t.rightM > 0 ? 'left' : 'right'} to line up.`
      : t.behindM > 100 && t.closing < 5 ? 'Speed up a little to catch the tanker.' : 'Nice. Ease in gently.';
    return 0;
  }
  return t;
}
