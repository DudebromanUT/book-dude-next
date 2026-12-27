// What the harder level watches for in the SR-71. No graphics, tested in Node. The jet's own limits are REAL in js/flight.js.
export const HOT_C = 427;            // [pub] compressor inlet limit
export const HOT_SECONDS = 40;       // tuned: how long an inlet puts up with being too hot
export const FAST = 2.4;             // Mach: above this the inlets are doing most of the work
const EASE = 0.05;                   // tuned: how much power can come off each second without upsetting the inlets
const CHOP = 0.4;                    // tuned: this much power off at once is a chop
const HANG = 8;                      // seconds stuck just below Mach 1 before the tip

/** Is this flight the harder level? Only the SR-71, and only while a mission runs. */
export const isReal = game => game.craft === 'sr-71' && game.level === 'pilot' && !!game.mission && game.mission.state.phase !== 'briefing';

export function createWatch() {
  let lag, heat, chopped, wait, hang, said;
  const w = {
    get heat() { return heat; },
    /** keep: tips already given stay given, after a retry in the same mission. */
    reset(keep) { lag = null; heat = 0; wait = 0; hang = 0; if (!keep) { chopped = false; said = new Set(); } else for (const k of ['speed', 'flare']) said.delete(k); },
    /** dt in simulated seconds, own in the player's own. busy: a missile is coming, so nothing new goes wrong. Returns a list of names. */
    step(dt, own, s, busy) {
      const out = [], tell = k => { if (!said.has(k)) { said.add(k); out.push(k); } };
      lag = lag === null || s.throttle > lag ? s.throttle : Math.max(s.throttle, lag - EASE * dt); wait = Math.max(0, wait - own);
      const down = s.engines.some(e => e.unstarted);
      if (s.crashed || down || busy) { if (busy || down) lag = s.throttle; hang = 0; return out; }
      if (!s.onGround && s.mach > FAST && lag - s.throttle > CHOP) {               // the first one is only a warning
        lag = s.throttle; if (!chopped) { chopped = true; out.push('chop'); } else if (!wait) { wait = 30; out.push('chop-unstart'); }
      }
      if (s.citC > HOT_C) { if (!heat) out.push('hot'); heat += own / HOT_SECONDS; if (heat >= 1) { heat = 0; out.push('hot-unstart'); } }
      else heat = Math.max(0, heat - own / 10);
      hang = !s.onGround && s.mach > 0.92 && s.mach < 1.08 && s.throttle > 0.8 && s.gammaDeg > -2 ? hang + own : 0; if (hang > HANG) tell('hang');
      if (s.onGround && s.keas > 120 && s.throttle > 0.8) tell('rotate');
      if (!s.onGround && s.gear > 0.5 && s.vsFpm < -100 && s.time > 5) { if (s.aglFt < 2200) tell('speed'); if (s.aglFt < 170) tell('flare'); }
      if (Math.min(...s.teb) <= 4) tell('teb');
      return out;
    },
  };
  w.reset(); return w;
}
