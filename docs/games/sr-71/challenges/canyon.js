// Canyon runs: the gates, the clock and the stars. No graphics, tested in Node.
import { GATES } from './gates.js';
export const SLACK = 12;                      // metres: how far outside a ring still counts
export const LATE = 4;                                    // seconds added for a missed gate
/** par: seconds for the third star, a little slower than a careful autopilot. square: the close-up ground the run needs. */
export const RUNS = [
  { id: 'canyon-little', name: 'Little Cottonwood Canyon', level: 'Easier', square: 'b', speed: 165, throttle: 0.52, par: 66, ring: 110, ...GATES.little,
    blurb: 'A nearly straight climb from the valley up to the ski town of Alta. A glacier carved this one, so it is wide.' },
  { id: 'canyon-big', name: 'Big Cottonwood Canyon', level: 'Harder', square: 'b', speed: 165, throttle: 0.52, par: 92, ring: 115, ...GATES.big,
    blurb: 'The next canyon north. A stream cut the lower part, so it is narrow and it bends.' },
  { id: 'canyon-grand', name: 'Grand Canyon', level: 'Hardest', square: 'canyon', speed: 175, throttle: 0.5, par: 185, ring: 150, ...GATES.grand,
    blurb: 'Over the state line in Arizona, between walls about a mile high. Follow the Colorado River through every bend.' },
];
export function createRun(run) {
  const n = run.gates.length, r = { run, next: 0, passed: 0, missed: 0, clock: 0, time: 0, state: 'fly', marks: run.gates.map(() => ''), step, get aim() { return at(r.next); } };
  let going = false, before = null;
  const at = i => { const g = run.gates[i]; return g && { x: g[0], y: g[1], z: g[2], heading: g[3] }; };
  function step(dt, s) {
    if (r.state !== 'fly') return [];
    const g = r.aim, sx = Math.sin(g.heading), cz = -Math.cos(g.heading), dx = s.x - g.x, dy = s.y - g.y, dz = s.z - g.z, along = dx * sx + dz * cz, side = -dx * cz + dz * sx, out = [];
    if (going) r.clock += dt; r.time = r.clock + r.missed * LATE; r.far = Math.hypot(dx, dy, dz);
    if (along >= 0 && r.far < 6000) {
      const k = before !== null && before.along < 0 ? before.along / (before.along - along) : 1, w = before && before.along < 0 ? [before.side + (side - before.side) * k, before.dy + (dy - before.dy) * k] : [side, dy], ok = Math.hypot(...w) < run.ring + SLACK && along < 400;
      going = true; r.marks[r.next] = ok ? 'hit' : 'miss'; ok ? r.passed++ : r.missed++; out.push({ type: ok ? 'gate' : 'missed', i: r.next, left: n - r.next - 1 }); r.next++; before = null;
      if (r.next === n) { r.state = 'done'; r.time = r.clock + r.missed * LATE; out.push({ type: 'done', ...result() }); }
    } else { before = { along, side, dy }; if (r.far > 12000) { r.state = 'lost'; out.push({ type: 'lost' }); } }
    return out;
  }
  function result() {
    const clean = r.missed === 0, quick = r.time <= run.par, stars = r.passed < n / 2 ? 0 : 1 + (clean || r.missed <= 2 && quick) + (clean && quick);
    return { stars, clean, quick, time: r.time, passed: r.passed, missed: r.missed, score: Math.round(Math.max(0, Math.min(1000, 600 * r.passed / n + 400 * Math.min(1, (run.par * 0.72) / Math.max(1, r.time))))) };
  }
  return r;
}
export const clock = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
