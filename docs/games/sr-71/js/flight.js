// Flight model for the SR-71, and for any other aircraft handed to setCraft() (b52/spec.js). No graphics here, so it also runs in Node tests.
// Point-mass physics with a stability system on top: the stick asks for a bank angle and a climb angle,
// and the model finds the angle of attack that gives them, within what the wing can do.
// Published figures are marked [pub]; everything else is a tuned guess chosen to land near them.

const G = 9.80665, D2R = Math.PI / 180, R2D = 180 / Math.PI;
const LB = 0.45359237, FT = 0.3048, KT = 0.514444;
export const EMPTY_LB = 67500;       // [pub] roughly, varies by tail number
export const FUEL_MAX_LB = 80280;    // [pub] 12,219 US gallons of JP-7
const GEAR_H = 2.55;                 // aircraft reference point above ground when parked, matches jet.js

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

/** Everything that makes the SR-71 fly like an SR-71. Another aircraft gives its own values; what it leaves out stays as here. */
export const SR71 = {
  id: 'sr-71', emptyLb: EMPTY_LB, fuelMaxLb: FUEL_MAX_LB, gearH: GEAR_H, takeoffFuelLb: 45000,
  S: 167,                            // [pub] wing area m2 (1,800 sq ft)
  thrustSL: 302000, thin: 0.7,       // [pub] two J58s in afterburner at sea level, N; how fast that fades with height
  level: spool => { const dry = Math.min(spool / 0.8, 1); return 0.02 + 0.62 * dry * dry + 0.36 * clamp((spool - 0.8) / 0.2, 0, 1); },
  burner: true, spoolRate: 0.35, liftSlope, drag0, dragK, ram,
  sfc: [0.8, 1.9], idleFlow: 3000,   // [pub] about 1.9 lb/lbf/h in afterburner, 0.8 dry
  alphaMax: 14 * D2R, incidence: 0,  // incidence: how far the wing is tilted up on the body
  machLimit: 3.3, keasLimit: 500,    // [pub] about Mach 3.2-3.3, set by inlet temperature; about 500 knots equivalent
  strainFrom: 560,                   // the airframe starts to give here, some way past the warning
  maxBank: 60 * D2R, rollRate: 0.9, climb: 50 * D2R, gUp: 3, gammaRate: 1.25,
  control: [60, 190], rotate: [110, 170], flapLift: 0, gearKeas: 330, gearDrag: 0.022, dump: 1, chuteDrag: 0.16, brakeDrag: 0.07,
};

/** Flying the SR-71 the hard way (real/README.md says where each number comes from). Used only after setReal(true). */
export const REAL = {
  gearKeas: 300,                     // [pub]
  shots: 16,                         // [pub] squirts of TEB, the fluid that lights the engines. One starts each engine.
  wave: M => 0.018 * smooth(0.9, 1.0, M) * (1 - smooth(1.05, 1.17, M)),   // tuned: heavy, she hangs just below Mach 1 unless the nose goes down
  bank: M => lerp(60, 45, smooth(2.4, 3, M)) * D2R,                        // [pub] 45 degrees at Mach 3 and above
  g: (M, fuelLb) => lerp(fuelLb > 64000 ? 2 : 2.5, 1.5, smooth(2.4, 3, M)),// [pub] 1.5 g at Mach 3 and above
};

export function createFlight(groundAt = () => 0, waterAt = (x, z) => groundAt(x, z) <= 0) {
  const listeners = {};
  const on = (n, f) => { (listeners[n] ||= []).push(f); return () => { listeners[n] = listeners[n].filter(g => g !== f); }; };
  const emit = (n, d = {}) => (listeners[n] || []).forEach(f => f(d));

  const engine = () => ({ rpm: 3975, egtC: 400, nozzle: 0, nozzlePct: 0, spikeIn: 0, thrustN: 0, unstarted: false, fire: false });
  const s = { engines: [engine(), engine()], velocity: { x: 0, y: 0, z: 0 }, nav: null, teb: [REAL.shots - 1, REAL.shots - 1] };
  let K = SR71;                                                           // the aircraft being flown
  let gamma, heading, bank, alpha, spool, gammaCmd, gearTarget, chuteTarget, pitchGround, airborneFor, lowFuelSent, overspeedSent, pullUp, airBrakeTarget, dead, relight, trimLoad, real = false, lit = [1, 1], lighting = [0, 0];

  function reset(where = 'runway') {
    const base = { x: 0, z: 0, headingDeg: 0, speed: 0, fuelLb: K.takeoffFuelLb, throttle: 0, loadLb: 0 };
    let o;
    if (where === 'runway') o = { ...base, z: 1450 };
    else if (where === 'cruise') o = { ...base, z: -20000, y: 78000 * FT, speed: 885, fuelLb: 60000, throttle: 0.9 };
    else o = { ...base, throttle: 0.7, ...where };
    const ground = groundAt(o.x, o.z);
    const air = o.y !== undefined && o.y > ground + K.gearH + 1;
    s.x = o.x; s.z = o.z; s.y = air ? o.y : ground + K.gearH;
    s.speed = o.speed; s.fuelLb = o.fuelLb; s.loadLb = trimLoad = o.loadLb; s.throttle = o.throttle;
    heading = o.headingDeg * D2R; gamma = gammaCmd = bank = 0; pitchGround = 0;
    alpha = air ? 0.08 : 0; spool = o.throttle; airborneFor = air ? 99 : 0;
    s.gear = gearTarget = air && !o.gearDown ? 0 : 1; s.chute = chuteTarget = 0; s.brakes = 0; s.airBrake = airBrakeTarget = 0; s.airBrakeOut = false; s.strain = 0; dead = [0, 0]; relight = [0, 0];
    s.craft = K.id; s.onGround = !air; s.crashed = false; s.crashReason = ''; s.time = 0; s.g = 1; s.skinC = null; lit = o.throttle > 0.8 ? [1, 1] : [0, 0]; lighting = [0, 0];
    rider = null; lowFuelSent = overspeedSent = pullUp = s.pullUp = false;
    publish(0, 0, 0);
    emit('reset', {});
  }

  // One fixed physics step. input: {stickX, stickY, throttle, brake}; stickY > 0 pulls the nose up.
  function step(dt, input) {
    if (s.crashed) return;
    s.time += dt;
    if (rider) return ride(dt, input);
    const air = atmosphere(s.y);
    const M = s.speed / air.a, q = 0.5 * air.rho * s.speed * s.speed;
    const mass = (K.emptyLb + s.fuelLb + s.loadLb) * LB, W = mass * G;
    trimLoad += (s.loadLb - trimLoad) * Math.min(1, dt * 0.45);          // when bombs drop, the wing still lifts for their weight for a few seconds
    const trimW = W + (trimLoad - s.loadLb) * LB * G;

    // engines
    s.throttle = clamp(input.throttle, 0, 1);
    const want = s.fuelLb > 0 ? s.throttle : 0;
    spool = approach(spool, want, dt * K.spoolRate);
    const ab = K.burner ? clamp((spool - 0.8) / 0.2, 0, 1) : 0, level = K.level(spool);
    if (real) burners(dt);
    const dry = real && ab ? K.level(0.8) : level, give = i => (1 - dead[i]) * (real ? lerp(dry, level, lit[i]) : level);
    // An unstarted engine gives nothing until it is relit: 1.6 s to get the inlet right, then the power comes back.
    for (const i of [0, 1]) if (relight[i]) {
      relight[i] += dt; if (relight[i] > 1.6) dead[i] = approach(dead[i], 0, dt / 0.8);
      if (!dead[i]) { relight[i] = 0; emit('relit', { side: i }); }
    }
    const thrust = (s.fuelLb > 0 ? K.thrustSL * Math.pow(air.rho / 1.225, K.thin) * K.ram(M) * 0.5 * (give(0) + give(1)) * lerp(1, 0.25, smooth(K.keasLimit, K.keasLimit + 300, Math.sqrt(2 * q / 1.225) / KT)) : 0); // the inlets are throttled back in air this thick
    const flow = thrust / 4.448 * lerp(K.sfc[0], K.sfc[1], real ? ab * (lit[0] + lit[1]) / 2 : ab) + (s.fuelLb > 0 ? K.idleFlow : 0);
    const before = s.fuelLb;
    s.fuelLb = Math.max(0, s.fuelLb - flow / 3600 * dt);
    if (!lowFuelSent && s.fuelLb < 12000 && before >= 12000) { lowFuelSent = true; emit('lowfuel'); }
    if (s.fuelLb > 14000) lowFuelSent = false;

    // slow moving parts
    s.gear = approach(s.gear, gearTarget, dt / 6);
    s.chute = approach(s.chute, chuteTarget, dt / (chuteTarget ? 1.2 : 0.6));
    s.brakes = s.onGround ? clamp(input.brake || 0, 0, 1) : 0;
    if (chuteTarget && !s.onGround && s.speed > 130) chuteTarget = 0;    // it would tear away
    s.airBrake = approach(s.airBrake, airBrakeTarget, dt / 0.8);

    // lift asked for, then angle of attack
    const nearGround = clamp(1 - (s.y - K.gearH - groundAt(s.x, s.z)) / 14, 0, 1);
    const cla = K.liftSlope(M) * (s.onGround ? 1 : 1 + 0.18 * nearGround);  // the cushion under a big wing
    const stickX = clamp(input.stickX || 0, -1, 1), stickY = clamp(input.stickY || 0, -1, 1);
    const keas = Math.sqrt(2 * q / 1.225) / KT;
    const control = smooth(...K.control, keas), flap = K.flapLift * s.gear; // the flaps come down with the wheels

    if (s.onGround) {
      // rolling: the stick steers, and pulling back lifts the nose once fast enough
      const steer = stickX * lerp(0.28, 0.025, smooth(5, 70, s.speed)) * smooth(0, 4, s.speed);
      heading += steer * dt;
      bank = approach(bank, 0, dt * 0.5);
      const nose = Math.max(0, stickY) * 13 * D2R * smooth(...K.rotate, keas);
      pitchGround += (nose - pitchGround) * Math.min(1, dt * 1.6);
      alpha = pitchGround + K.incidence; gamma = gammaCmd = 0;
    } else {
      const maxBank = real ? REAL.bank(M) : K.maxBank;
      const bankWant = clamp(stickX * maxBank + (dead[1] - dead[0]) * (real ? 0.24 : 0.14) + (real && ab ? (lit[0] - lit[1]) * 0.07 : 0), -maxBank, maxBank); // she leans toward a dead engine
      const rate = (stickX ? 1.6 : 1.0) * control;
      bank += clamp((bankWant - bank) * rate, -K.rollRate, K.rollRate) * dt;
      // Climb-angle change is limited by g, so the same stick feels right at 200 knots and at Mach 3.
      const strong = smooth(400, 650, keas);                               // thick fast air lets the wing pull harder
      const gammaRate = lerp(K.gammaRate, stickY > 0 ? K.gammaRate * 1.84 : K.gammaRate, strong) * G / Math.max(s.speed, 90);
      gammaCmd += stickY * gammaRate * dt * control;
      if (!stickY && Math.abs(gammaCmd) < (real ? 0.25 : 0.9) * D2R) gammaCmd = approach(gammaCmd, 0, 0.004 * dt); // settles level
      gammaCmd = clamp(gammaCmd, Math.max(-K.climb, gamma - 0.12), Math.min(K.climb, gamma + 0.12));
      // Landing help: with the gear down near the ground, ease the descent so a gentle approach flares itself.
      const agl = s.y - K.gearH - groundAt(s.x, s.z);
      if (gearTarget && agl < 30 && !real) gammaCmd = Math.max(gammaCmd, -(1.2 + agl * 0.13) / s.speed);
      const nLimit = real ? REAL.g(M, s.fuelLb) : M > 1.2 ? lerp(2.2, 3.3, strong) : K.gUp;
      let n = (Math.cos(gamma) + (gammaCmd - gamma) * s.speed * 1.1 / G) / Math.max(0.45, Math.cos(bank));
      n = clamp(n, -0.3, nLimit);
      const alphaWant = clamp((n * trimW - q * K.S * flap) / Math.max(1, q * K.S * cla + thrust), -4 * D2R, K.alphaMax);
      alpha += (alphaWant - alpha) * Math.min(1, dt * 2.6);
    }

    const cl = cla * alpha + flap;
    const L = q * K.S * cl * (s.onGround && s.throttle < 0.4 ? K.dump : 1) + thrust * Math.sin(alpha);
    let cd = K.drag0(M) + K.dragK(M) * cl * cl * (1 - 0.35 * nearGround) + K.gearDrag * s.gear + K.chuteDrag * s.chute + K.brakeDrag * s.airBrake;
    cd += 0.008 * (1 - Math.min(1, spool / 0.5)) * smooth(0.9, 1.4, M);   // engines pulled back spill air at the inlets
    // No drag wall above K.keasLimit, so a steep dive runs at its natural speed. Speeding strains the airframe instead, see below.
    if (real) cd += REAL.wave(M);
    if (M > K.machLimit) cd += (M - K.machLimit) * 0.3;
    const over = M > K.machLimit || keas > K.keasLimit + 15;
    if (over && !overspeedSent) emit('overspeed');
    overspeedSent = over;
    // Will a firm pull-up still clear the ground? Warn while there is time to do it.
    if (!s.onGround && gamma < -0.09) {
      const room = s.y - K.gearH - groundAt(s.x, s.z), pull = (M > 1.2 ? 1.7 : 1.5) * G;
      const need = s.speed * s.speed * (1 - Math.cos(gamma)) / pull - s.speed * Math.sin(gamma) * 4;
      const low = room < need && !(gearTarget && s.speed < 140);
      if (low && !pullUp) emit('pullup'); if (low || room > need * 1.3) pullUp = low;
    } else pullUp = false;
    s.pullUp = pullUp;
    // Folds itself away before she gets too slow to fly, and when the power goes up for a takeoff.
    if (airBrakeTarget && (s.onGround ? s.throttle > 0.5 : keas < 200)) { airBrakeTarget = 0; emit('airbrake', { out: false, auto: true }); }
    s.airBrakeOut = airBrakeTarget === 1;
    // Strain 0..1: about 20 s from the first creak to breaking up at 600 KEAS, 7 s at 800 and above. It heals once she slows down.
    // A game choice: it only builds below 20,000 ft, in full below 10,000, so a steep dive from cruise is a thrill and not a death sentence.
    // Doing the right thing (power back, air brake out) slows it right away, even before the speed has come off.
    const thick = (1 - smooth(10000 * FT, 20000 * FT, s.y)) * (1 - 0.35 * (s.throttle < 0.4) - 0.35 * s.airBrake);
    if (!s.onGround) {
      const had = s.strain;
      s.strain = clamp(had + dt * (keas > K.strainFrom && thick > 0 ? thick * Math.min(0.15, 0.026 + (keas - K.strainFrom) * 0.00055) : keas > K.strainFrom - 20 ? -0.03 : -0.12), 0, 1);
      if (!had && s.strain) emit('strain');
    } else s.strain = 0;
    const D = q * K.S * cd;
    let vdot = (thrust * Math.cos(alpha) - D) / mass - G * Math.sin(gamma);

    if (s.onGround) {
      const load = Math.max(0, W - L);
      const idleHold = s.speed < 1 && s.throttle < 0.03 ? 1 : 0;
      const friction = (0.018 + 0.30 * s.brakes + 0.3 * idleHold) * load / mass;
      s.speed = Math.max(0, s.speed + (vdot - friction) * dt);
      s.y = groundAt(s.x, s.z) + K.gearH;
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
    if (s.strain >= 1) crash('Too fast in thick air, so the jet broke apart', 'overspeed');
    else if (!s.onGround) {
      s.y += s.velocity.y * dt;
      const floor = groundAt(s.x, s.z) + K.gearH;
      if (s.y <= floor) touch(floor);
      if (s.y > 27500) { s.y = 27500; gamma = Math.min(gamma, 0); gammaCmd = Math.min(gammaCmd, 0); } // about 90,000 ft
    } else if (s.speed > 45 && !level4(s.x, s.z)) crash('Off the runway');
    publish(thrust, flow, real ? ab * (lit[0] + lit[1]) / 2 : ab);
  }

  // The harder level: each afterburner takes its own squirt of TEB, and the two hardly ever catch at the same instant.
  function burners(dt) {
    for (const i of [0, 1]) {
      if (spool < 0.78 || dead[i]) { lit[i] = 0; lighting[i] = 0; continue; }
      if (spool < 0.82 || lit[i] || lighting[i] < 0) continue;
      if (!lighting[i]) { lighting[i] = 0.15 + Math.random() * 0.9; continue; }
      lighting[i] -= dt; if (lighting[i] > 0) continue;
      const ok = s.teb[i] > 0; lighting[i] = ok ? 0 : -1; if (ok) { lit[i] = 1; s.teb[i]--; } emit('burner', { side: i, ok });
    }
  }

  // Is the ground flat enough here to roll on at speed?
  function level4(x, z) { return Math.abs(groundAt(x + 25, z) - groundAt(x - 25, z)) < 2 && !waterAt(x, z); }

  function touch(floor) {
    const sink = -s.velocity.y;
    s.y = floor;
    if (waterAt(s.x, s.z)) return crash(floor - K.gearH > 1 ? 'Into the lake' : 'Into the sea');
    if (s.gear < 0.95) return crash('Landing gear was up');
    if (sink > 6.5) return crash('Touched down too hard');
    if (Math.abs(bank) > 14 * D2R) return crash('A wingtip touched');
    if (!level4(s.x, s.z)) return crash('Hit rough ground');
    s.onGround = true; pitchGround = clamp(alpha - K.incidence + gamma, 0, 0.23); alpha = pitchGround + K.incidence; gamma = gammaCmd = 0;
    if (airborneFor > 2) emit('landing', { sinkFpm: sink / FT * 60, speedKt: s.speed / KT });
  }
  // An add-on can hold the jet in formation, for example behind the tanker: it says where the jet is, and the physics wait.
  let rider = null;
  function ride(dt, input) {
    const p = rider(dt, input, s), cg = Math.cos(p.gamma);
    s.x = p.x; s.y = p.y; s.z = p.z; s.speed = p.speed; heading = p.headingRad; gamma = gammaCmd = p.gamma; bank = p.bank; alpha = p.alpha; pullUp = s.pullUp = false;
    s.velocity.x = s.speed * cg * Math.sin(heading); s.velocity.y = s.speed * Math.sin(gamma); s.velocity.z = -s.speed * cg * Math.cos(heading);
    s.throttle = p.power; spool = approach(spool, p.power, dt * 0.35); s.gear = approach(s.gear, gearTarget, dt / 6); s.brakes = 0; s.g = 1; s.onGround = false;
    publish(90000, 18000, 0);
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
    s.altFt = s.altitudeFt = (s.y - K.gearH) / FT;
    s.aglFt = (s.y - K.gearH - ground) / FT;
    s.vsFpm = s.verticalSpeedFpm = s.velocity.y / FT * 60;
    s.headingRad = heading; s.headingDeg = heading * R2D;
    s.pitchRad = gamma + (alpha - K.incidence) * Math.cos(bank); s.pitchDeg = s.pitchRad * R2D;
    s.rollRad = bank; s.bankDeg = s.rollDeg = bank * R2D;
    s.aoaDeg = alpha * R2D; s.gammaDeg = gamma * R2D; s.gLoad = s.g;
    s.fuelMaxLb = K.fuelMaxLb; s.fuel = s.fuelLb / K.fuelMaxLb; s.fuelFlowPph = flow;
    s.afterburner = ab > 0.01; s.afterburnerLevel = ab;
    s.gearDown = gearTarget === 1; s.chuteOut = s.chute > 0.5;
    const total = air.T * (1 + 0.2 * M * M) - 273.15;                    // [pub] about 427 C at Mach 3.2
    s.citC = s.compressorInletTempC = total;
    const skin = total * 0.82;
    s.skinC = s.skinC === null ? skin : s.skinC + (skin - s.skinC) * 0.003;
    const run = s.fuelLb > 0 ? 1 : 0;
    s.engines.forEach((e, i) => {
      const w = Math.sin(s.time * 1.7 + i * 2) * 4;
      const live = 1 - dead[i], fire = real && s.throttle > 0.8 ? lit[i] : 1;
      e.unstarted = dead[i] > 0; e.lit = ab > 0 && live > 0 && (!real || !!lit[i]);
      e.rpm = run * (1 - 0.35 * dead[i]) * (3975 + 3425 * Math.min(1, spool / 0.75) + w);       // [pub] 3,975 idle, 7,400 military
      e.egtC = run ? 400 + 405 * live * Math.min(1, spool / 0.8) + w * 0.5 : 20; // [pub] 805 C limit
      e.nozzle = run ? clamp(0.1 + 0.25 * (1 - spool) + 0.75 * ab * live * fire, 0, 1) : 0;
      e.nozzlePct = e.nozzle * 100;
      e.spikeIn = 26 * clamp((M - 1.6) / 1.6, 0, 1) * live;                     // [pub] 26 in travel from Mach 1.6
      e.thrustN = live ? thrust * live / (2 - dead[0] - dead[1]) : 0;
    });
  }

  const flight = {
    state: s, step, reset, on, emit,
    get craft() { return K; },
    /** Changes the aircraft. Call reset() next: nothing carries over from the last one. */
    setCraft(spec) { K = spec ? { ...SR71, ...spec } : SR71; if (K.id !== 'sr-71') real = false; },
    ride(fn) { rider = fn || null; if (rider) { airBrakeTarget = chuteTarget = s.airBrake = s.chute = s.strain = 0; s.airBrakeOut = false; } },                                    // fn(dt, input, state) places the jet instead of the physics; null lets go
    addFuel(lb) { s.fuelLb = clamp(s.fuelLb + lb, 0, K.fuelMaxLb); s.fuel = s.fuelLb / K.fuelMaxLb; },
    lose(reason, cause) { if (!s.crashed) crash(reason, cause); },       // the jet is gone, for example to a missile
    setGear(down) {
      if (s.onGround && !down) return false;
      if (down && s.keas > (real ? REAL.gearKeas : K.gearKeas)) return false;                     // [pub] 300 KEAS gear limit for the SR-71, with a margin
      gearTarget = down ? 1 : 0; return true;
    },
    /** Side 0 is left, 1 is right. The shock wave pops out of the inlet and that engine quits. */
    unstart(side) { if (s.onGround || s.crashed || dead[0] || dead[1]) return false; dead[side] = 1; relight[side] = 0; emit('unstart', { side }); return true; },
    /** Starts bringing an engine back. False when it is running or already on its way. */
    restart(side) { if (!dead[side] || relight[side]) return false; relight[side] = 1e-6; if (real) s.teb[side] = Math.max(0, s.teb[side] - 1); return true; },
    /** The harder level: the real jet's limits, two separate afterburners, no air brake and no help with the flare. SR-71 only. */
    get real() { return real; },
    setReal(v) { real = !!v && K.id === 'sr-71'; s.teb = [REAL.shots - 1, REAL.shots - 1]; lit = s.throttle > 0.8 && !s.onGround ? [1, 1] : [0, 0]; lighting = [0, 0]; if (real) airBrakeTarget = 0; },
    /** A made-up extra: the real SR-71 had no flaps or air brake. */
    setAirBrake(out) {
      if (out && real) return false;
      if (out && (s.onGround ? s.throttle > 0.5 : s.keas < 220)) return false;
      airBrakeTarget = out ? 1 : 0; s.airBrakeOut = !!out; return true;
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
