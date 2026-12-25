// Flight model for the SR-71. No graphics here, so it also runs in Node tests.
// Point-mass physics with a stability system on top: the stick asks for a bank angle and a climb angle,
// and the model finds the angle of attack that gives them, within what the wing can do.
// Published figures are marked [pub]; everything else is a tuned guess chosen to land near them.

const G = 9.80665, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const LB = 0.45359237, FT = 0.3048, KT = 0.514444;
export const EMPTY_LB = 67500;       // [pub] roughly, varies by tail number
export const FUEL_MAX_LB = 80280;    // [pub] 12,219 US gallons of JP-7
const S = 167;                       // [pub] wing area m2 (1,800 sq ft)
const THRUST_SL = 302000;            // [pub] two J58s in afterburner at sea level, N
const GEAR_H = 2.55;                 // aircraft reference point above ground when parked, matches jet.js
const ALPHA_MAX = 14 * D2R;
const MACH_LIMIT = 3.3;              // [pub] about Mach 3.2-3.3, set by inlet temperature
const KEAS_LIMIT = 500;              // [pub] about 500 knots equivalent

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const approach = (v, to, step) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));
const wrapPi = a => a - 2 * Math.PI * Math.floor((a + Math.PI) / (2 * Math.PI));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Standard atmosphere up to 32 km.
export function atmosphere(h) {
  h = Math.max(0, h);
  let T, p;
  if (h < 11000) { T = 288.15 - 0.0065 * h; p = 101325 * Math.pow(T / 288.15, 5.2559); }
  else if (h < 20000) { T = 216.65; p = 22632 * Math.exp(-(h - 11000) / 6341.6); }
  else { T = 216.65 + 0.001 * (h - 20000); p = 5474.9 * Math.pow(T / 216.65, -34.1632); }
  return { T, p, rho: p / (287.05 * T), a: Math.sqrt(401.87 * T) };
}

const liftSlope = M => M < 1 ? 2.3 + 0.5 * M * M : Math.max(1.35, 2.8 - 0.62 * (M - 1));
const drag0 = M => 0.0125 + 0.0125 * smooth(0.88, 1.08, M) - 0.0125 * smooth(1.15, 2.6, M);
const dragK = M => M < 1 ? 0.26 : lerp(0.30, 0.42, smooth(1, 3, M));
// The inlets make the engines stronger with speed until the inlet temperature limit.
const ram = M => (1 + 0.34 * M * M) * (1 - 0.85 * smooth(3.2, 3.45, M));

export function createFlight(groundAt = () => 0, waterAt = (x, z) => groundAt(x, z) <= 0) {
  const listeners = {};
  const on = (n, f) => { (listeners[n] ||= []).push(f); return () => { listeners[n] = listeners[n].filter(g => g !== f); }; };
  const emit = (n, d = {}) => (listeners[n] || []).forEach(f => f(d));

  const engine = () => ({ rpm: 3975, egtC: 400, nozzle: 0, nozzlePct: 0, spikeIn: 0, thrustN: 0, unstarted: false, fire: false });
  const s = { engines: [engine(), engine()], velocity: { x: 0, y: 0, z: 0 }, nav: null };
  let gamma, heading, bank, alpha, spool, gammaCmd, gearTarget, chuteTarget, pitchGround, airborneFor, lowFuelSent, overspeedSent, pullUp;

  function reset(where = 'runway') {
    const base = { x: 0, z: 0, headingDeg: 0, speed: 0, fuelLb: 45000, throttle: 0 };
    let o;
    if (where === 'runway') o = { ...base, z: 1450 };
    else if (where === 'cruise') o = { ...base, z: -20000, y: 78000 * FT, speed: 885, fuelLb: 60000, throttle: 0.9 };
    else o = { ...base, throttle: 0.7, ...where };
    const ground = groundAt(o.x, o.z);
    const air = o.y !== undefined && o.y > ground + GEAR_H + 1;
    s.x = o.x; s.z = o.z; s.y = air ? o.y : ground + GEAR_H;
    s.speed = o.speed; s.fuelLb = o.fuelLb; s.throttle = o.throttle;
    heading = o.headingDeg * D2R; gamma = gammaCmd = bank = 0; pitchGround = 0;
    alpha = air ? 0.08 : 0; spool = o.throttle; airborneFor = air ? 99 : 0;
    s.gear = gearTarget = air && !o.gearDown ? 0 : 1; s.chute = chuteTarget = 0; s.brakes = 0;
    s.onGround = !air; s.crashed = false; s.crashReason = ''; s.time = 0; s.g = 1; s.skinC = null;
    lowFuelSent = overspeedSent = pullUp = s.pullUp = false;
    publish(0, 0, 0);
    emit('reset', {});
  }

  // One fixed physics step. input: {stickX, stickY, throttle, brake}; stickY > 0 pulls the nose up.
  function step(dt, input) {
    if (s.crashed) return;
    s.time += dt;
    const air = atmosphere(s.y);
    const M = s.speed / air.a, q = 0.5 * air.rho * s.speed * s.speed;
    const mass = (EMPTY_LB + s.fuelLb) * LB, W = mass * G;

    // engines
    s.throttle = clamp(input.throttle, 0, 1);
    const want = s.fuelLb > 0 ? s.throttle : 0;
    spool = approach(spool, want, dt * 0.35);
    const ab = clamp((spool - 0.8) / 0.2, 0, 1), dry = Math.min(spool / 0.8, 1);
    const level = 0.02 + 0.62 * dry * dry + 0.36 * ab;
    const thrust = s.fuelLb > 0 ? THRUST_SL * Math.pow(air.rho / 1.225, 0.7) * ram(M) * level * lerp(1, 0.25, smooth(KEAS_LIMIT, KEAS_LIMIT + 300, Math.sqrt(2 * q / 1.225) / KT)) : 0; // the inlets are throttled back in air this thick
    // [pub] about 1.9 lb/lbf/h in afterburner, 0.8 dry
    const flow = thrust / 4.448 * lerp(0.8, 1.9, ab) + (s.fuelLb > 0 ? 3000 : 0);
    const before = s.fuelLb;
    s.fuelLb = Math.max(0, s.fuelLb - flow / 3600 * dt);
    if (!lowFuelSent && s.fuelLb < 12000 && before >= 12000) { lowFuelSent = true; emit('lowfuel'); }
    if (s.fuelLb > 14000) lowFuelSent = false;

    // slow moving parts
    s.gear = approach(s.gear, gearTarget, dt / 6);
    s.chute = approach(s.chute, chuteTarget, dt / (chuteTarget ? 1.2 : 0.6));
    s.brakes = s.onGround ? clamp(input.brake || 0, 0, 1) : 0;
    if (chuteTarget && !s.onGround && s.speed > 130) chuteTarget = 0;    // it would tear away

    // lift asked for, then angle of attack
    const nearGround = clamp(1 - (s.y - GEAR_H - groundAt(s.x, s.z)) / 14, 0, 1);
    const cla = liftSlope(M) * (s.onGround ? 1 : 1 + 0.18 * nearGround);  // the cushion under a big wing
    const stickX = clamp(input.stickX || 0, -1, 1), stickY = clamp(input.stickY || 0, -1, 1);
    const keas = Math.sqrt(2 * q / 1.225) / KT;
    const control = smooth(60, 190, keas);

    if (s.onGround) {
      // rolling: the stick steers, and pulling back lifts the nose once fast enough
      const steer = stickX * lerp(0.28, 0.025, smooth(5, 70, s.speed)) * smooth(0, 4, s.speed);
      heading += steer * dt;
      bank = approach(bank, 0, dt * 0.5);
      const nose = Math.max(0, stickY) * 13 * D2R * smooth(110, 170, keas);
      pitchGround += (nose - pitchGround) * Math.min(1, dt * 1.6);
      alpha = pitchGround; gamma = gammaCmd = 0;
    } else {
      const maxBank = 60 * D2R;
      const bankWant = stickX * maxBank;
      const rate = (stickX ? 1.6 : 1.0) * control;
      bank += clamp((bankWant - bank) * rate, -0.9, 0.9) * dt;
      // Climb-angle change is limited by g, so the same stick feels right at 200 knots and at Mach 3.
      const strong = smooth(400, 650, keas);                               // thick fast air lets the wing pull harder
      const gammaRate = lerp(1.25, stickY > 0 ? 2.3 : 1.25, strong) * G / Math.max(s.speed, 90);
      gammaCmd += stickY * gammaRate * dt * control;
      if (!stickY && Math.abs(gammaCmd) < 0.9 * D2R) gammaCmd = approach(gammaCmd, 0, 0.004 * dt); // settles level
      gammaCmd = clamp(gammaCmd, Math.max(-50 * D2R, gamma - 0.12), Math.min(50 * D2R, gamma + 0.12));
      // Landing help: with the gear down near the ground, ease the descent so a gentle approach flares itself.
      const agl = s.y - GEAR_H - groundAt(s.x, s.z);
      if (gearTarget && agl < 30) gammaCmd = Math.max(gammaCmd, -(1.2 + agl * 0.13) / s.speed);
      const nLimit = M > 1.2 ? lerp(2.2, 3.3, strong) : 3;
      let n = (Math.cos(gamma) + (gammaCmd - gamma) * s.speed * 1.1 / G) / Math.max(0.45, Math.cos(bank));
      n = clamp(n, -0.3, nLimit);
      const alphaWant = clamp((n * W) / Math.max(1, q * S * cla + thrust), -4 * D2R, ALPHA_MAX);
      alpha += (alphaWant - alpha) * Math.min(1, dt * 2.6);
    }

    const cl = cla * alpha;
    const L = q * S * cl + thrust * Math.sin(alpha);
    let cd = drag0(M) + dragK(M) * cl * cl * (1 - 0.35 * nearGround) + 0.022 * s.gear + 0.16 * s.chute;
    cd += 0.008 * (1 - Math.min(1, spool / 0.5)) * smooth(0.9, 1.4, M);   // engines pulled back spill air at the inlets
    // No drag wall above KEAS_LIMIT: a real one would shake and then break up. Here it only warns, so a steep dive runs at its natural speed.
    if (M > MACH_LIMIT) cd += (M - MACH_LIMIT) * 0.3;
    const over = M > MACH_LIMIT || keas > KEAS_LIMIT + 15;
    if (over && !overspeedSent) emit('overspeed');
    overspeedSent = over;
    // Will a firm pull-up still clear the ground? Warn while there is time to do it.
    if (!s.onGround && gamma < -0.09) {
      const room = s.y - GEAR_H - groundAt(s.x, s.z), pull = (M > 1.2 ? 1.7 : 1.5) * G;
      const need = s.speed * s.speed * (1 - Math.cos(gamma)) / pull - s.speed * Math.sin(gamma) * 4;
      const low = room < need && !(gearTarget && s.speed < 140);
      if (low && !pullUp) emit('pullup'); if (low || room > need * 1.3) pullUp = low;
    } else pullUp = false;
    s.pullUp = pullUp;
    const D = q * S * cd;
    let vdot = (thrust * Math.cos(alpha) - D) / mass - G * Math.sin(gamma);

    if (s.onGround) {
      const load = Math.max(0, W - L);
      const idleHold = s.speed < 1 && s.throttle < 0.03 ? 1 : 0;
      const friction = (0.018 + 0.30 * s.brakes + 0.3 * idleHold) * load / mass;
      s.speed = Math.max(0, s.speed + (vdot - friction) * dt);
      s.y = groundAt(s.x, s.z) + GEAR_H;
      s.g = 1; airborneFor = 0;
      if (L * Math.cos(alpha) > W && alpha > 0.05) { s.onGround = false; gamma = 0.004; gammaCmd = 0.05; }
    } else {
      const V = Math.max(s.speed, 40);
      s.g = L / W;
      gamma += (L * Math.cos(bank) / (mass * V) - G * Math.cos(gamma) / V) * dt;
      gamma = clamp(gamma, -80 * D2R, 80 * D2R);
      heading += L * Math.sin(bank) / (mass * V * Math.max(0.2, Math.cos(gamma))) * dt;
      s.speed = Math.max(30, s.speed + vdot * dt);
      const was = airborneFor; airborneFor += dt;
      if (was < 2 && airborneFor >= 2) emit('takeoff');
    }

    const cg = Math.cos(gamma);
    s.velocity.x = s.speed * cg * Math.sin(heading);
    s.velocity.y = s.speed * Math.sin(gamma);
    s.velocity.z = -s.speed * cg * Math.cos(heading);
    s.x += s.velocity.x * dt; s.z += s.velocity.z * dt;
    if (!s.onGround) {
      s.y += s.velocity.y * dt;
      const floor = groundAt(s.x, s.z) + GEAR_H;
      if (s.y <= floor) touch(floor);
      if (s.y > 27500) { s.y = 27500; gamma = Math.min(gamma, 0); gammaCmd = Math.min(gammaCmd, 0); } // about 90,000 ft
    } else if (s.speed > 45 && !level4(s.x, s.z)) crash('Off the runway');
    publish(thrust, flow, ab);
  }

  // Is the ground flat enough here to roll on at speed?
  function level4(x, z) { return Math.abs(groundAt(x + 25, z) - groundAt(x - 25, z)) < 2 && !waterAt(x, z); }

  function touch(floor) {
    const sink = -s.velocity.y;
    s.y = floor;
    if (waterAt(s.x, s.z)) return crash(floor - GEAR_H > 1 ? 'Into the lake' : 'Into the sea');
    if (s.gear < 0.95) return crash('Landing gear was up');
    if (sink > 6.5) return crash('Touched down too hard');
    if (Math.abs(bank) > 14 * D2R) return crash('A wingtip touched');
    if (!level4(s.x, s.z)) return crash('Hit rough ground');
    s.onGround = true; pitchGround = alpha + gamma; alpha = pitchGround; gamma = gammaCmd = 0;
    if (airborneFor > 2) emit('landing', { sinkFpm: sink / FT * 60, speedKt: s.speed / KT });
  }
  function crash(reason, cause) { s.crashed = true; s.crashReason = reason; s.speed = 0; emit('crash', { reason, cause }); }

  function publish(thrust, flow, ab) {
    const air = atmosphere(s.y);
    const q = 0.5 * air.rho * s.speed * s.speed, M = s.speed / air.a;
    const ground = groundAt(s.x, s.z);
    heading = (heading % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
    s.mach = M;
    s.keas = Math.sqrt(2 * q / 1.225) / KT;
    // indicated speed from impact pressure, subsonic formula held above Mach 1
    const qc = air.p * (Math.pow(1 + 0.2 * Math.min(M, 1) ** 2, 3.5) - 1) * (M > 1 ? M * M : 1);
    s.kias = Math.sqrt(5 * (Math.pow(qc / 101325 + 1, 2 / 7) - 1)) * 340.29 / KT;
    s.altFt = s.altitudeFt = (s.y - GEAR_H) / FT;
    s.aglFt = (s.y - GEAR_H - ground) / FT;
    s.vsFpm = s.verticalSpeedFpm = s.velocity.y / FT * 60;
    s.headingRad = heading; s.headingDeg = heading * R2D;
    s.pitchRad = gamma + alpha * Math.cos(bank); s.pitchDeg = s.pitchRad * R2D;
    s.rollRad = bank; s.bankDeg = s.rollDeg = bank * R2D;
    s.aoaDeg = alpha * R2D; s.gammaDeg = gamma * R2D; s.gLoad = s.g;
    s.fuelMaxLb = FUEL_MAX_LB; s.fuel = s.fuelLb / FUEL_MAX_LB; s.fuelFlowPph = flow;
    s.afterburner = ab > 0.01; s.afterburnerLevel = ab;
    s.gearDown = gearTarget === 1; s.chuteOut = s.chute > 0.5;
    const total = air.T * (1 + 0.2 * M * M) - 273.15;                    // [pub] about 427 C at Mach 3.2
    s.citC = s.compressorInletTempC = total;
    const skin = total * 0.82;
    s.skinC = s.skinC === null ? skin : s.skinC + (skin - s.skinC) * 0.003;
    const run = s.fuelLb > 0 ? 1 : 0;
    s.engines.forEach((e, i) => {
      const w = Math.sin(s.time * 1.7 + i * 2) * 4;
      e.rpm = run * (3975 + 3425 * Math.min(1, spool / 0.75) + w);       // [pub] 3,975 idle, 7,400 military
      e.egtC = run ? 400 + 405 * Math.min(1, spool / 0.8) + w * 0.5 : 20; // [pub] 805 C limit
      e.nozzle = run ? clamp(0.1 + 0.25 * (1 - spool) + 0.75 * ab, 0, 1) : 0;
      e.nozzlePct = e.nozzle * 100;
      e.spikeIn = 26 * clamp((M - 1.6) / 1.6, 0, 1);                     // [pub] 26 in travel from Mach 1.6
      e.thrustN = thrust / 2;
    });
  }

  const flight = {
    state: s, step, reset, on, emit,
    addFuel(lb) { s.fuelLb = clamp(s.fuelLb + lb, 0, FUEL_MAX_LB); s.fuel = s.fuelLb / FUEL_MAX_LB; },
    lose(reason, cause) { if (!s.crashed) crash(reason, cause); },       // the jet is gone, for example to a missile
    setGear(down) {
      if (s.onGround && !down) return false;
      if (down && s.keas > 330) return false;                            // [pub] 300 KEAS gear limit, with a margin
      gearTarget = down ? 1 : 0; return true;
    },
    setChute(out) {
      if (out && !(s.onGround || s.aglFt < 60)) return false;
      chuteTarget = out ? 1 : 0; return true;
    },
  };
  reset('runway');
  return flight;
}
export { GEAR_H, clamp, lerp, smooth, wrapPi };
