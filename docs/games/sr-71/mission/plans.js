// The missions the player can pick, in order. To add one: a plan here, its words in a story file, and its places in a models file.
// Everything else (rules, tanker, missiles, camera, scoring) is shared. Never change an id once it is played: scores are saved under it.
// x is east and z is SOUTH, in metres from the home runway.
import { OPENING, BRIEFING, SITE_NOTES, DEBRIEF, THINK } from './story.js';
import { LIBYA_PAGES, LIBYA_NOTES, LIBYA_DEBRIEF, LIBYA_THINK } from './story-libya.js';

const LANDING = { x: 0, y: 1500, z: 26000, headingDeg: 0, speed: 140, fuelLb: 14000, throttle: 0.3 };
const HIGH = { y: 24400, speed: 900, throttle: 0.9 };
const SAY = {
  takeoff: 'Slide the power to full. When you are rolling fast, slide the stick {climb} to take off.',
  refuel: 'The tanker is ahead at 25,000 feet. Catch up to it slowly.',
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

export const PLANS = [LIBYA, FIRST_RECON];
