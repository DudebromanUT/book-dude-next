// Grades a landing from what was measured at the wheels. No graphics, so it also runs in Node tests.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), G = 9.80665, STRUT = 0.32;      // metres the landing gear gives way, a guess
export const BASE = { name: 'Home base', x: 0, z: 0, radius: 5200, runways: [{ ends: ['18', '36'], from: [0, -1800], to: [0, 1800], width: 60 }] };

/** Where on a runway a point is: { runway, along, across, length, width } in metres. along counts from the end she is coming from; across is + to her right. */
export function onRunway(field, x, z, headingDeg) {
  const h = headingDeg * Math.PI / 180; let best = null;
  for (const r of field?.runways || []) for (const back of [false, true]) {
    const [ax, az] = back ? r.to : r.from, [bx, bz] = back ? r.from : r.to, length = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / length, uz = (bz - az) / length;
    if (ux * Math.sin(h) - uz * Math.cos(h) < 0.8) continue;                              // not flying along it
    const along = (x - ax) * ux + (z - az) * uz, across = (z - az) * ux - (x - ax) * uz; if (along < 0 || along > length || Math.abs(across) > r.width / 2) continue;
    if (!best || Math.abs(across) < Math.abs(best.across)) best = { runway: r.ends[back ? 1 : 0], along, across, length, width: r.width };
  }
  return best;
}
/** The force of the touchdown in g, worked out from how fast she came down. */
export const bump = sinkFpm => 1 + (sinkFpm * 0.00508) ** 2 / (2 * G * STRUT);
const VERDICT = { A: 'Smooth as butter', B: 'A good landing', C: 'A bumpy landing', D: 'A rough landing' };
/** { sinkFpm, bounces, spot } from the flight, where spot comes from onRunway() and is null off the runway. 100 points: softness 55, middle 20, spot 15, no bounces 10. */
export function grade({ sinkFpm, bounces = 0, spot = null }) {
  const parts = { soft: 55 * clamp(1 - (sinkFpm - 120) / 580, 0, 1), middle: spot ? 20 * clamp(1 - (Math.abs(spot.across) - 3) / (spot.width / 2 - 3), 0, 1) : 0, place: spot ? 15 * clamp(spot.along < 100 ? spot.along / 100 : 1 - (spot.along - 1000) / 1200, 0, 1) : 0, steady: Math.max(0, 10 - bounces * 5) };
  const score = Math.round(parts.soft + parts.middle + parts.place + parts.steady), letter = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 55 ? 'C' : 'D';
  const lost = { soft: 55 - parts.soft, middle: 20 - parts.middle, place: 15 - parts.place, steady: 10 - parts.steady }, [worst, by] = Object.entries(lost).sort((a, b) => b[1] - a[1])[0];
  const tip = !spot ? 'You missed the runway. Line up with it from far away.' : by < 4 ? 'Hard to do any better than that.' : { soft: 'Pull up a little sooner, just above the runway, to touch down softly.', middle: `You were ${Math.round(Math.abs(spot.across) * 3.281)} feet ${spot.across > 0 ? 'right' : 'left'} of the middle. Line up with the white stripes.`,
    place: spot.along < 100 ? 'You landed right at the edge of the runway. Aim a little farther along.' : 'You used up a lot of runway before the wheels touched. Come in lower and slower.', steady: 'She hopped. Let the stick go once the wheels touch.' }[worst];
  return { letter, score, verdict: VERDICT[letter], tip };
}

/** Watches the flight one physics step at a time. step() gives back a finished landing report once she has stayed down for 2.5 seconds, otherwise null. */
export function createWatcher(fieldAt) {
  let air = 0, sink = 0, flare = null, open = null, down = 0;
  const clear = () => { air = 0; flare = open = null; down = 0; };
  return { clear, get pending() { return !!open; }, step(dt, s) {
    if (s.crashed) { clear(); return null; }
    if (!s.onGround) {
      if (air > 6 && open) open = null;                                                     // up and away again: a touch and go starts afresh
      air += dt; down = 0; sink = Math.max(0, -s.vsFpm); flare = s.aglFt < 50 && s.vsFpm < 0 ? (flare ?? 0) + dt : s.aglFt > 60 ? null : flare; return null;
    }
    if (air > 0) {
      // vsFpm still holds the last moment in the air on the step where the wheels touch
      sink = Math.max(0, -s.vsFpm) || sink;
      if (!open) { if (air > 2) { const f = fieldAt(s.x, s.z), spot = onRunway(f, s.x, s.z, s.headingDeg); open = { sinkFpm: sink, mph: s.speed * 2.23694, flareS: flare || 0, field: f?.name || null, spot, bounces: 0 }; } }
      else { if (air > 0.15) open.bounces++; open.sinkFpm = Math.max(open.sinkFpm, sink); }
      air = 0; flare = null;
    }
    if (!open || (down += dt) < 2.5) return null;
    const r = { ...open, g: bump(open.sinkFpm), ...grade(open) }; open = null; return r;
  } };
}
