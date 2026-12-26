// The missions the player can pick, in order. To add one: a plan here, its words in a story file, and its places in a models file.
// Everything else (rules, tanker, missiles, camera, scoring) is shared. Never change an id once it is played: scores are saved under it.
// x is east and z is SOUTH, in metres from the home runway.
import { OPENING, BRIEFING, SITE_NOTES, DEBRIEF, THINK } from './story.js';
import { LIBYA_PAGES, LIBYA_NOTES, LIBYA_DEBRIEF, LIBYA_THINK } from './story-libya.js';
import { RANGE_PAGES, RANGE_NOTES, RANGE_THINK, HANOI_PAGES, HANOI_NOTES, HANOI_DEBRIEF, HANOI_THINK } from './story-hanoi.js';
import { place } from '../b52/bombs.js';

const LANDING = { x: 0, y: 1500, z: 26000, headingDeg: 0, speed: 140, fuelLb: 14000, throttle: 0.3 };
const HIGH = { y: 24400, speed: 900, throttle: 0.9 };
const SAY = {
  takeoff: 'Slide the power to full. When you are rolling fast, slide the stick {climb} to take off.',
  refuel: 'The tanker is waiting for you. Tap Refuel to join it.',
  exit: 'Pictures are done. Time to go home!',
  landing: 'The runway is straight ahead. Tap Gear to put the wheels down, then come down gently.'
};

// ---------- Libya, 1986: a real mission on a simplified map ----------
// The order is the real one: Benghazi first, then west across the Gulf of Sidra to Tripoli.
const BENINA = { id: 'benina', name: 'Benina airfield', called: 'Benina airfield', x: -330000, y: 0, z: 520000, frame: { x: 150, z: -40, wide: 640 }, then: 'Now turn right for Tripoli. Tap Time to speed up the trip.' };
const TRIPOLI = { id: 'tripoli', name: 'Tripoli airfield', called: 'Tripoli airfield', x: -720000, y: 0, z: 470000, frame: { x: 170, z: -60, wide: 800 }, then: 'The camp is just ahead.' };
const SIDIBILAL = { id: 'sidibilal', name: 'Sidi Bilal camp', called: 'the camp', x: -795000, y: 0, z: 448000, frame: { x: 0, z: 0, wide: 640 } };
export const LIBYA = {
  id: 'libya-1986', name: 'Libya, 1986', kind: 'A real mission',
  blurb: 'The morning after an air strike, find out what the bombs hit.',
  sites: [BENINA, TRIPOLI, SIDIBILAL],
  radars: [{ id: 'sirte', x: -540000, y: 0, z: 585000 }, { id: 'tripoli-sam', x: -738000, y: 0, z: 505000 }],
  crossed: jet => jet.z > 400000,
  places: {
    takeoff: 'runway',
    refuel: { x: -21000, y: 7300, z: 34000, headingDeg: 212, speed: 262, fuelLb: 25000, throttle: 0.55 },
    climb: { x: -53000, y: 7900, z: 84000, headingDeg: 212, speed: 280, fuelLb: 78000, throttle: 1 },
    cruise: { ...HIGH, x: -228000, z: 360000, headingDeg: 212.5, fuelLb: 55000 },
    exit: { ...HIGH, x: -840000, z: 420000, headingDeg: 45, fuelLb: 35000 },
    landing: LANDING
  },
  say: { ...SAY,
    climb: 'Tanks full! Full power and climb. Turn until the {goal} is ahead. Libya is that way.',
    cruise: 'The coast of Libya is just ahead. Turn your camera on.',
    recon: 'You are almost over Libya. Follow the {goal} to Benina airfield.'
  },
  skipLabel: 'Skip ahead to Libya',
  pages: LIBYA_PAGES, notes: LIBYA_NOTES, debrief: LIBYA_DEBRIEF, think: LIBYA_THINK
};

// ---------- Into the Soviet Union: made up ----------
// One place for each way of carrying nuclear weapons: sea, air and land.
// frame is what the printed photo shows: its centre, in metres from the site, and its width.
export const BORDER_Z = -600000;
const HARBOR = { id: 'harbor', name: 'Submarine harbor', x: 8000, y: 0, z: -760000, frame: { x: -250, z: -120, wide: 1150 } };
const AIRFIELD = { id: 'airfield', name: 'Bomber airfield', x: 0, y: 0, z: -900000, frame: { x: 190, z: -220, wide: 1050 } };
const SILOS = { id: 'silos', name: 'Missile silos', x: 14000, y: 0, z: -1040000, frame: { x: 0, z: 0, wide: 1450 } };
export const FIRST_RECON = {
  id: 'first-recon', name: 'Into the Soviet Union', kind: 'A made-up mission',
  blurb: 'Cross the border to count submarines, bombers and missiles.',
  sites: [HARBOR, AIRFIELD, SILOS],
  radars: [{ id: 'sam-1', x: 26000, y: 0, z: -905000 }, { id: 'sam-2', x: -14000, y: 0, z: -1050000 }],
  crossed: jet => jet.z < BORDER_Z,
  places: {
    takeoff: 'runway',
    refuel: { x: 0, y: 7300, z: -40000, headingDeg: 0, speed: 262, fuelLb: 25000, throttle: 0.55 },
    climb: { x: 0, y: 7900, z: -90000, headingDeg: 0, speed: 280, fuelLb: 78000, throttle: 1 },
    cruise: { ...HIGH, x: HARBOR.x, z: BORDER_Z + 40000, headingDeg: 0, fuelLb: 55000 },
    exit: { ...HIGH, x: SILOS.x, z: SILOS.z - 90000, headingDeg: 0, fuelLb: 35000 },
    landing: LANDING
  },
  say: { ...SAY,
    climb: 'Tanks full! Full power. Climb toward 80,000 feet and Mach 3.',
    cruise: 'The border is just ahead. Turn your camera on.',
    recon: 'You are over the border. Follow the {goal} to the first target.'
  },
  skipLabel: 'Skip ahead to the border',
  pages: [OPENING, ...BRIEFING], notes: SITE_NOTES, debrief: DEBRIEF, think: THINK
};

// ---------- the B-52 (rules in b52/raid.js, not mission.js) ----------
// headingDeg is the way the target is approached, and long and wide its size seen that way. homes: [along, across, long, wide].
// run: where a bomb run starts when skipping or trying again, `from` metres before the target.
const at = o => ({ y: 0, ...o });
export const RANGE = {
  id: 'bomb-range', name: 'Bomb school in Utah', kind: 'A practice flight in a B-52', raid: true, school: true, craft: 'b-52', place: 'west',
  blurb: 'Learn the bombsight with live bombs, on the real range west of the Great Salt Lake.',
  sites: [
    at({ id: 'ring', name: 'Big circle', x: -94038, z: -32308, headingDeg: 255, long: 920, wide: 920, frame: { x: 0, z: 0, wide: 1400 }, then: 'Clover Control: "The runway is next, 10 miles ahead." Keep going straight.' }),
    at({ id: 'runway', name: 'Practice runway', x: -111424, z: -26900, headingDeg: 255, long: 1200, wide: 260, frame: { x: 0, z: 0, wide: 1500 }, then: 'Clover Control: "One more, past the mountains." The old trucks are small, so be exact.' }),
    at({ id: 'convoy', name: 'Old trucks', x: -128000, z: -23200, headingDeg: 255, long: 620, wide: 150, frame: { x: 0, z: 0, wide: 900 } })
  ],
  map: { labels: [{ name: 'Eagle Range', x: -95800, z: -32800 }, { name: 'Lakeside', x: -73600, z: -48000 }, { name: 'Newfoundland Mountains', x: -118500, z: -40000 }] },   // the big circle is a real one: SOURCES.md
  gate: { name: 'Turn here', x: -66992, y: 1500, z: -39555 },                                 // where she turns onto the run
  radars: [], bombs: 24, gap: 0.08, loadLb: 18000, scatter: { cadet: 0.7, pilot: 1.6 },
  crossed: jet => jet.x < -62500, run: { from: 24000, y: 7400, speed: 205, throttle: 0.62, fuelLb: 110000 },
  places: { takeoff: 'runway', climb: { x: -20000, y: 4200, z: -14000, headingDeg: 295, speed: 170, fuelLb: 118000, throttle: 1 }, cruise: 'run', exit: 'run', landing: 'run' },
  say: { takeoff: 'Slide the power to full. She is heavy, so she needs a long roll. She lifts off flat.', climb: 'Clover Control: "Climb and head west over the lake." Tap Gear, then turn left and follow the {goal}.', recon: 'Clover Control: "The North Range is clear, and it is all yours." Turn left, point her at the {goal} and hold her steady.', exit: 'Clover Control: "Nice flying. Have a safe trip home." Turn around and follow the {goal} to the runway.' },
  minute: 'One minute to go. Steer until the target runs into the cross.', missed: 'You passed it without dropping. That is fine: better no drop than a bad one.',
  skipLabel: 'Skip ahead to the desert', pages: RANGE_PAGES, notes: RANGE_NOTES, debrief: [], think: RANGE_THINK
};
const KINHNO = at({ id: 'kinhno', name: 'Kinh No rail yard', x: 140000, z: -310000, headingDeg: 24, long: 1760, wide: 440, flat: 15000, homes: [[-60, 560, 2000, 480], [-150, -600, 1700, 520], [1400, 60, 620, 700]], frame: { x: 0, z: 0, wide: 2500 } });
export const RED_RIVER = [[-27000, -9000], [-15000, -4200], [-10500, -900], [-6500, 4600], [-1200, 6600], [3400, 7000], [5600, 9600], [6200, 14500], [9500, 27000]];   // metres east and south of the yard; a sketch
const sam = (id, along, across) => at({ id, ...place(KINHNO, along, across) });
export const HANOI = {
  id: 'hanoi-1972', name: 'Hanoi, December 1972', kind: 'A real raid in a B-52', raid: true, night: true, craft: 'b-52',
  blurb: 'A night raid through missiles, on a rail yard with homes all around it.',
  map: { river: RED_RIVER.map(([x, z]) => [x + KINHNO.x, z + KINHNO.z]), labels: [{ name: 'Hanoi', x: KINHNO.x + 2400, z: KINHNO.z + 12500 }, { name: 'Red River', x: KINHNO.x - 14000, z: KINHNO.z - 4000 }] },
  sites: [KINHNO], radars: [sam('s75-1', -36000, 13000), sam('s75-2', -11000, -11000), sam('s75-3', 9000, 12500)],
  bombs: 108, gap: 0.04, loadLb: 54000, scatter: { cadet: 1.6, pilot: 3.4 },
  crossed: jet => Math.hypot(jet.x - KINHNO.x, jet.z - KINHNO.z) < 78000, run: { from: 76000, y: 10515, speed: 238, throttle: 0.9, fuelLb: 105000 },
  places: { takeoff: 'runway', climb: { x: 9000, y: 3400, z: -22000, headingDeg: 24, speed: 175, fuelLb: 150000, throttle: 1 }, cruise: 'run', exit: { ...place(KINHNO, 30000, 0), y: 10515, headingDeg: 100, speed: 240, fuelLb: 80000, throttle: 0.9 }, landing: { x: 0, y: 1100, z: 19000, headingDeg: 0, speed: 98, fuelLb: 45000, throttle: 0.45 } },
  say: { takeoff: 'Slide the power to full. 108 bombs are heavy, so she needs a long roll. She lifts off flat.', climb: 'Fold the wheels with Gear, then climb. Hanoi is to the north-east. Follow the {goal}.', recon: 'Hanoi is ahead, and they know you are coming. Hold her on the {goal}. Jammer when a missile comes up.', exit: 'Turn right for the sea, and home.', landing: 'The runway is straight ahead. Tap Gear, and come down gently.' },
  minute: 'One minute. Hold her steady now: no dodging. Steer until the target runs into the cross.', missed: 'You passed it and kept your bombs. When you are not sure, that is the order.',
  dodge: 'Hold her steady.', skipLabel: 'Skip ahead to Hanoi', pages: HANOI_PAGES, notes: HANOI_NOTES, debrief: HANOI_DEBRIEF, think: HANOI_THINK
};

export const PLANS = [LIBYA, FIRST_RECON, RANGE, HANOI];
