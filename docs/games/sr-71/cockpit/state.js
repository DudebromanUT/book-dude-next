// Turns whatever the game reports into a complete, safe set of readings.
// Missing or broken numbers become null and the dial shows OFF. Nothing here throws.

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
export const wrap360 = (d) => ((d % 360) + 360) % 360;
// Shortest signed turn from a to b, -180..180.
export const turn = (a, b) => ((b - a + 540) % 360 + 360) % 360 - 180;

export const THREAT_LEVELS = ['none', 'search', 'track', 'launch'];
export const CAMERA_MODES = ['off', 'standby', 'on'];

export const LIMITS = {
  citC: 427, // red mark on the reference photo sits between 400 and 450
  fuelFullLb: 80000,
  fuelLowLb: 10000, // chosen for the game
};

function engine(e = {}) {
  e = e || {};
  return {
    rpm: num(e.rpm),
    egtC: num(e.egtC),
    spikeIn: num(e.spikeIn),
    unstarted: !!e.unstarted,
    fire: !!e.fire,
  };
}

// Total temperature at the inlet, used only when the flight code does not send it.
export function inletTempC(mach, altitudeFt) {
  const m = altitudeFt * 0.3048;
  const t = m < 11000 ? 288.15 - 0.0065 * m : m < 20000 ? 216.65 : 216.65 + 0.001 * (m - 20000);
  return t * (1 + 0.2 * mach * mach) - 273.15;
}

// Pressure at the engine face, used only when the flight code does not send it.
export function inletPressurePsi(mach, altitudeFt) {
  const m = altitudeFt * 0.3048;
  const p = m < 11000 ? 14.696 * (1 - 2.25577e-5 * m) ** 5.2559 : 3.283 * Math.exp(-(m - 11000) / 6341.6);
  const recovery = mach < 1 ? 1 : Math.max(0.6, 1 - 0.115 * (mach - 1));
  return p * (1 + 0.2 * mach * mach) ** 3.5 * recovery;
}

export function normalize(raw) {
  const s = raw || {};
  const eng = Array.isArray(s.engines) ? s.engines : [];
  const t = s.threat || {};
  const c = s.camera || {};
  const mach = num(s.mach);
  const alt = num(s.altitudeFt);
  const hdg = num(s.headingDeg);
  const cit = num(s.compressorInletTempC);
  const cip = num(s.compressorInletPressurePsi);
  return {
    altitudeFt: alt,
    keas: num(s.keas),
    mach,
    verticalSpeedFpm: num(s.verticalSpeedFpm),
    pitchDeg: num(s.pitchDeg),
    rollDeg: num(s.rollDeg),
    headingDeg: hdg === null ? null : wrap360(hdg),
    gLoad: num(s.gLoad),
    fuelLb: num(s.fuelLb),
    gearDown: !!s.gearDown,
    chuteOut: !!s.chuteOut,
    tankerContact: !!s.tankerContact,
    sunRelDeg: num(s.sunRelDeg),
    navBearingDeg: num(s.navBearingDeg),
    navDistanceNm: num(s.navDistanceNm),
    citC: cit !== null ? cit : mach !== null && alt !== null ? inletTempC(mach, alt) : null,
    cipPsi: cip !== null ? cip : mach !== null && alt !== null ? inletPressurePsi(mach, alt) : null,
    engines: [engine(eng[0]), engine(eng[1])],
    threat: {
      level: THREAT_LEVELS.includes(t.level) ? t.level : 'none',
      bearingDeg: num(t.bearingDeg),
      timeToImpactS: num(t.timeToImpactS),
      ecmOn: !!t.ecmOn,
      ecmCharge: num(t.ecmCharge),
    },
    camera: {
      mode: CAMERA_MODES.includes(c.mode) ? c.mode : 'off',
      framesLeft: num(c.framesLeft),
      targetName: typeof c.targetName === 'string' ? c.targetName : '',
      targetBearingDeg: num(c.targetBearingDeg),
      targetDistanceNm: num(c.targetDistanceNm),
      inFrame: !!c.inFrame,
      photosTaken: num(c.photosTaken),
      photosNeeded: num(c.photosNeeded),
    },
  };
}

// Needles lag slightly, as real ones do. Compass-type values take the short way round.
const LINEAR = ['altitudeFt', 'keas', 'mach', 'verticalSpeedFpm', 'pitchDeg', 'gLoad', 'fuelLb', 'citC', 'cipPsi'];
const ANGULAR = ['rollDeg', 'headingDeg', 'navBearingDeg'];
export function smooth(prev, next, dt) {
  if (!prev) return next;
  const k = 1 - Math.exp(-Math.max(0, dt) * 9);
  const lin = (a, b) => (a === null || b === null ? b : a + (b - a) * k);
  const out = { ...next };
  for (const f of LINEAR) out[f] = lin(prev[f], next[f]);
  for (const f of ANGULAR) {
    const a = prev[f], b = next[f];
    out[f] = a === null || b === null ? b : a + turn(a, b) * k;
    if (out[f] !== null && f !== 'rollDeg') out[f] = wrap360(out[f]);
  }
  out.engines = next.engines.map((e, i) => ({
    ...e,
    rpm: lin(prev.engines[i].rpm, e.rpm),
    egtC: lin(prev.engines[i].egtC, e.egtC),
    spikeIn: lin(prev.engines[i].spikeIn, e.spikeIn),
  }));
  return out;
}

export function lamps(s) {
  return [
    { id: 'missile', text: ['MISSILE', 'LAUNCH'], color: 'red', on: s.threat.level === 'launch', flash: true },
    { id: 'unstartL', text: ['L ENGINE', 'UNSTART'], color: 'red', on: s.engines[0].unstarted },
    { id: 'unstartR', text: ['R ENGINE', 'UNSTART'], color: 'red', on: s.engines[1].unstarted },
    { id: 'hot', text: ['TOO', 'HOT'], color: 'amber', on: s.citC !== null && s.citC >= LIMITS.citC },
    { id: 'fuel', text: ['FUEL', 'LOW'], color: 'amber', on: s.fuelLb !== null && s.fuelLb <= LIMITS.fuelLowLb },
    { id: 'tanker', text: ['TANKER', 'CONNECTED'], color: 'green', on: s.tankerContact },
  ];
}
