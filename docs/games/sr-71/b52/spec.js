// How a B-52D flies, for createFlight().setCraft(). Published figures are marked [pub]; the rest is tuned by feel to land near them.
const D2R = Math.PI / 180, smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const BOMB_LB = 54000;        // 108 bombs of about 500 lb each
export const B52 = {
  id: 'b-52', emptyLb: 178000, fuelMaxLb: 270000, gearH: 3.75, takeoffFuelLb: 170000,
  S: 371.6,                          // [pub] 4,000 sq ft of wing
  thrustSL: 8 * 53800, thin: 0.88,   // [pub] eight J57s, 12,100 lbf each with water injection
  level: spool => 0.04 + 0.96 * Math.pow(spool, 1.6), burner: false, spoolRate: 0.16, ram: () => 1,
  sfc: [0.85, 0.85], idleFlow: 5000,
  liftSlope: M => 4.7 + 0.8 * Math.min(M, 0.85), drag0: M => 0.0155 + 0.05 * smooth(0.82, 0.96, M), dragK: () => 0.047,
  alphaMax: 14 * D2R, incidence: 6 * D2R, // [pub] the wing is set 6 degrees up on the body, so she lifts off level instead of raising her nose
  machLimit: 0.9, keasLimit: 390, strainFrom: 430,
  maxBank: 32 * D2R, rollRate: 0.24, climb: 16 * D2R, gUp: 1.8, gammaRate: 0.45,
  control: [50, 130], rotate: [135, 175], flapLift: 0.55, gearKeas: 230, gearDrag: 0.05, dump: 0.25, // spoilers on the wing kill the lift once she is down
  chuteDrag: 0.09, brakeDrag: 0.035,
};
