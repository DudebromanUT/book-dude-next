// The logbook: one line for each flight, written by itself. No graphics, so it also runs in Node tests.
// Kept small, because it is saved on the device next to everything else in Book Dude.
export const KEEP = 40, DOTS = 60;
const TOTALS = { flights: 0, secs: 0, miles: 0 }, BEST = { mach: 0, altFt: 0, landing: 0 }, r1 = v => Math.round(v * 10) / 10;
export const empty = () => ({ v: 1, flights: [], old: { ...TOTALS }, best: { ...BEST }, fields: [] });
/** Anything unreadable becomes an empty book instead of an error. */
export function open(saved) {
  if (!saved || typeof saved !== 'object' || !Array.isArray(saved.flights)) return empty(); const e = empty();
  return { v: 1, flights: saved.flights.filter(f => f && typeof f.id === 'string'), old: { ...e.old, ...saved.old }, best: { ...e.best, ...saved.best }, fields: Array.isArray(saved.fields) ? saved.fields : [] };
}
/** Adds a flight, or replaces the line that has the same id. Flights that no longer fit still count in the totals. */
export function write(book, f) {
  const i = book.flights.findIndex(x => x.id === f.id), flights = i < 0 ? [f, ...book.flights] : book.flights.map(x => x.id === f.id ? f : x), old = { ...book.old }, best = { ...book.best }, fields = [...book.fields];
  for (const x of flights.splice(KEEP)) { old.flights++; old.secs += x.secs; old.miles += x.miles; }
  best.mach = Math.max(best.mach, f.mach); best.altFt = Math.max(best.altFt, f.altFt);
  for (const l of f.landings) { best.landing = Math.max(best.landing, l.score); if (l.field && l.runway && !fields.includes(l.field)) fields.push(l.field); }
  return { v: 1, flights, old, best, fields };
}
export const totals = b => b.flights.reduce((t, f) => ({ flights: t.flights + 1, secs: t.secs + f.secs, miles: t.miles + f.miles }), { ...b.old });
/** The landings, oldest first. */
export const landings = b => b.flights.flatMap(f => [...f.landings].reverse()).reverse();
export const spell = secs => { const m = Math.round(secs / 60), h = Math.floor(m / 60); return secs < 60 ? 'under a minute' : h ? `${h} hr ${m % 60} min` : `${m} min`; };

/** Follows one flight. */
export function createRecorder({ id, at, craft, kind, place, from }) {
  const f = { id, at, craft, kind, place, from, to: null, end: 'air', secs: 0, miles: 0, mach: 0, altFt: 0, landings: [], track: [] }; let gap = 60, last = null;
  // The path: when it gets long, every second dot goes and the dots get farther apart. A null marks a jump.
  const dot = s => { const p = [Math.round(s.x / 100), Math.round(s.z / 100)]; f.track.push(p); last = s; if (f.track.length > DOTS) { gap *= 2; f.track = f.track.filter((q, i) => !q || i % 2 === 0 || i === f.track.length - 1); } };
  return {
    data: f, get flown() { return f.secs; },
    step(dt, s) {
      if (s.crashed) return; if (!last) dot({ x: s.x, z: s.z });
      if (s.onGround) return; f.secs += dt; f.miles += s.speed * dt / 1609.344; f.mach = Math.max(f.mach, s.mach); f.altFt = Math.max(f.altFt, s.altFt); f.end = 'air'; f.to = null;
      if (Math.hypot(s.x - last.x, s.z - last.z) > gap * 25) dot({ x: s.x, z: s.z });
    },
    jump() { if (f.track.length && f.track.at(-1)) f.track.push(null); last = null; },
    landed(r, s) { f.landings.push({ grade: r.letter, score: r.score, fpm: Math.round(r.sinkFpm), g: Math.round(r.g * 100) / 100, field: r.field, runway: r.spot?.runway || null, bounces: r.bounces }); f.end = 'landed'; f.to = r.field; dot({ x: s.x, z: s.z }); },
    crashed(s) { f.end = 'crash'; f.to = null; dot({ x: s.x, z: s.z }); },
    line: () => ({ ...f, secs: Math.round(f.secs), miles: r1(f.miles), mach: Math.round(f.mach * 100) / 100, altFt: Math.round(f.altFt / 100) * 100, landings: [...f.landings], track: [...f.track] }),
  };
}
