// The mission's rules: what happens in what order, what counts, and what the player is told. No graphics.
// step() is called with the jet's state and returns a list of things for the add-on to do:
//   { type: 'fuel', lb }  { type: 'place', at }  { type: 'say', text, secs }  { type: 'phase', phase }
//   { type: 'photo', photo }  { type: 'launch' | 'evaded' | 'hit', ... }  { type: 'normalTime' }
import { aim, scorePhoto } from './photo.js';
import { createTanker } from './tanker.js';
import { createDefences } from './missiles.js';

export const MISSION_ID = 'first-recon';
export const BORDER_Z = -600000;
// Made-up places, one for each way of carrying nuclear weapons: sea, air and land.
// frame is what the printed photo shows: its centre, in metres from the site, and its width.
export const SITES = [
  { id: 'harbor', name: 'Submarine harbor', x: 8000, y: 0, z: -760000, frame: { x: -250, z: -120, wide: 1150 } },
  { id: 'airfield', name: 'Bomber airfield', x: 0, y: 0, z: -900000, frame: { x: 190, z: -220, wide: 1050 } },
  { id: 'silos', name: 'Missile silos', x: 14000, y: 0, z: -1040000, frame: { x: 0, z: 0, wide: 1450 } }
];
export const RADARS = [
  { id: 'sam-1', x: 26000, y: 0, z: -905000 },
  { id: 'sam-2', x: -14000, y: 0, z: -1050000 }
];
const NM = 1852, NEEDED = 3, FILM = 12;
const CHECKPOINTS = { takeoff: 'takeoff', refuel: 'refuel', climb: 'climb', cruise: 'cruise', recon: 'cruise', exit: 'exit', landing: 'landing' };
const PLACES = {
  takeoff: 'runway',
  refuel: { x: 0, y: 7300, z: -40000, headingDeg: 0, speed: 262, fuelLb: 25000, throttle: 0.55 },
  climb: { x: 0, y: 7900, z: -90000, headingDeg: 0, speed: 280, fuelLb: 78000, throttle: 1 },
  cruise: { x: SITES[0].x, y: 24400, z: BORDER_Z + 40000, headingDeg: 0, speed: 900, fuelLb: 55000, throttle: 0.9 },
  exit: { x: SITES[2].x, y: 24400, z: SITES[2].z - 90000, headingDeg: 0, speed: 900, fuelLb: 35000, throttle: 0.9 },
  landing: { x: 0, y: 1500, z: 26000, headingDeg: 0, speed: 140, fuelLb: 14000, throttle: 0.3 }
};
const SAY = {
  takeoff: 'Slide the power to full. When you are rolling fast, slide the stick {climb} to take off.',
  refuel: 'The tanker is ahead at 25,000 feet. Catch up to it slowly.',
  climb: 'Tanks full! Full power. Climb toward 80,000 feet and Mach 3.',
  cruise: 'The border is just ahead. Turn your camera on.',
  recon: 'You are over the border. Follow the {goal} to the first target.',
  exit: 'Pictures are done. Time to go home!',
  landing: 'The runway is straight ahead. Tap Gear to put the wheels down, then come down gently.'
};

/** Stars 0..3 and a score up to 1000. Photos are most of it, because the photos are why you flew. */
export function rate({ photos, refuelled, hits, touchdownFpm, onRunway, usedChute }) {
  const got = Object.values(photos), best = got.reduce((n, p) => n + p.quality, 0);
  if (!got.length) return { stars: 0, score: 0, photos: 0 };
  const gentle = touchdownFpm <= 400 ? 60 : touchdownFpm <= 800 ? 30 : 0;
  const score = Math.round(best * 2) + (refuelled ? 100 : 0) + Math.max(0, 150 - hits * 75) + (onRunway ? 50 : 0) + gentle + (usedChute ? 40 : 0);
  return { stars: got.length >= NEEDED && score >= 800 ? 3 : got.length >= 2 && score >= 550 ? 2 : 1, score: Math.min(1000, score), photos: got.length };
}

export function createMission({ difficulty = 'cadet' } = {}) {
  const defences = createDefences(difficulty, RADARS), queue = [];
  const camera = { mode: 'off', framesLeft: FILM, targetName: SITES[0].name, targetBearingDeg: 0, targetDistanceNm: 0, inFrame: false, photosTaken: 0, photosNeeded: NEEDED };
  const state = { id: MISSION_ID, phase: 'briefing', message: '', threat: defences.threat, camera, tanker: null, target: null, photos: {}, hits: 0, canSkip: false, skipLabel: '', result: null, failReason: '' };
  const m = { state, tanker: null, defences, step, action, goTo, landed(fpm) { touchdown = Math.max(touchdown, Math.abs(fpm)); } };
  let ecm = false, shutter = false, next = 0, since = 0, checkpoint = 'takeoff', refuelled = false, touchdown = 0, usedChute = false, stopped = 0, advice = '', missed = false;

  const say = (text, secs = 6) => { state.message = text; queue.push({ type: 'say', text, secs }); };
  function enter(phase) {
    state.phase = phase; since = 0; state.canSkip = false; state.target = null;
    if (CHECKPOINTS[phase]) checkpoint = CHECKPOINTS[phase];
    if (phase !== 'refuel') { m.tanker = null; state.tanker = null; }
    if (phase === 'recon') state.target = SITES[next] || null;
    if (phase === 'refuel' || phase === 'recon' || phase === 'landing') queue.push({ type: 'normalTime' });
    queue.push({ type: 'phase', phase }); if (SAY[phase]) say(SAY[phase], 8);
  }
  /** Moves to a phase and puts the jet where it starts. Used by skipping, retrying and testing. */
  function goTo(phase) {
    defences.clear(); ecm = false; touchdown = 0; usedChute = false; stopped = 0;
    const p = CHECKPOINTS[phase] || phase; queue.push({ type: 'place', at: PLACES[p] }); enter(phase);
  }
  function action(a) {
    if (a.type === 'start' && state.phase === 'briefing') enter('takeoff');
    if (a.type === 'ecm') ecm = !!a.on;
    if (a.type === 'cameraMode') camera.mode = a.mode;
    if (a.type === 'shutter') shutter = true;
    if (a.type === 'skip' && state.canSkip) goTo(state.phase === 'exit' ? 'landing' : 'cruise');
    if (a.type === 'retry' && state.phase === 'failed') goTo(checkpoint);
  }
  const fail = reason => { state.failReason = reason; defences.clear(); enter('failed'); say(reason, 10); };

  function watchCamera(jet) {
    let t = SITES[next];
    if (state.phase === 'recon' && t && jet.z < t.z - 18000) { // well past it
      if (!state.photos[t.id]) { missed = true; say(`You missed the ${t.name.toLowerCase()}. Keep going to the next one.`); }
      next++; t = SITES[next];
    }
    const look = t || SITES[SITES.length - 1], a = aim(jet, look);
    state.target = state.phase === 'recon' ? t || null : null;
    camera.targetName = look.name; camera.targetDistanceNm = a.distanceM / NM;
    camera.targetBearingDeg = (Math.atan2(look.x - jet.x, -(look.z - jet.z)) * 180 / Math.PI + 360) % 360;
    // Any target in view counts, so the player can turn back for one that was missed.
    const best = SITES.map(site => ({ site, shot: scorePhoto(jet, site) })).filter(o => o.shot.inFrame).sort((x, y) => y.shot.quality - x.shot.quality)[0];
    camera.inFrame = !!best;
    if (!shutter) return;
    shutter = false;
    if (camera.mode !== 'on') return say('Turn the camera on first.', 4);
    if (camera.framesLeft < 1) return say('The film is used up.', 4);
    camera.framesLeft--;
    if (!best) return say(scorePhoto(jet, look).tip, 4);
    const { site, shot } = best, old = state.photos[site.id], photo = { site, quality: shot.quality, stars: shot.stars, blur: shot.blur, sideDeg: shot.sideDeg, heading: jet.headingDeg, from: { x: jet.x, y: jet.y, z: jet.z } };
    const better = !old || photo.quality > old.quality;
    if (better) state.photos[site.id] = photo;
    camera.photosTaken = Object.keys(state.photos).length;
    queue.push({ type: 'photo', photo, better }); say(`${site.name}: ${shot.quality} out of 100. ${shot.tip}`, 5);
    if (site === SITES[next]) { next++; state.target = SITES[next] || null; if (state.target) camera.targetName = state.target.name; }
  }

  function step(dt, jet) {
    // A move is applied by the add-on after this call, so the old position must not be judged first.
    if (queue.some(e => e.type === 'place')) return queue.splice(0);
    since += dt; const p = state.phase, flying = !['briefing', 'failed', 'debrief'].includes(p);
    if (flying && jet.crashed) fail('That was a rough one. The crew is safe. Try again from the last checkpoint.');
    else if (p === 'takeoff' && !jet.onGround && jet.y > 5500) enter('refuel');
    else if (p === 'refuel') {
      m.tanker = m.tanker || createTanker(difficulty, jet);
      const lb = m.tanker.step(dt, jet); if (lb > 0) queue.push({ type: 'fuel', lb });
      state.tanker = { distanceNm: m.tanker.distanceM / NM, bearingDeg: (Math.atan2(m.tanker.x - jet.x, -(m.tanker.z - jet.z)) * 180 / Math.PI + 360) % 360, connected: m.tanker.connected, fuelAdded: m.tanker.fuelAdded, advice: m.tanker.advice };
      if (m.tanker.advice !== advice && m.tanker.distanceM < 6000) { advice = m.tanker.advice; say(advice, 4); }
      if (m.tanker.done) { refuelled = true; enter('climb'); }
    } else if (p === 'climb' || p === 'cruise') {
      if (p === 'climb') { state.canSkip = since > 60 && jet.y > 7000; state.skipLabel = 'Skip ahead to the border'; }
      if (jet.z < BORDER_Z) enter('recon');
    } else if (p === 'recon' && next >= SITES.length && !defences.missiles.length) {
      enter('exit'); if (missed && camera.photosTaken < NEEDED) say('That was the last target. Take the pictures you have home.', 8);
    } else if (p === 'exit') {
      state.canSkip = !defences.missiles.length; state.skipLabel = 'Skip ahead to landing';
      if (jet.z > -60000) enter('landing');
    } else if (p === 'landing' && jet.onGround) {
      usedChute = usedChute || jet.chute > 0; stopped = jet.speed < 8 ? stopped + dt : 0;
      if (stopped > 1.5) {
        const onRunway = Math.abs(jet.x) < 60 && Math.abs(jet.z) < 2500;
        state.result = rate({ photos: state.photos, refuelled, hits: state.hits, touchdownFpm: touchdown, onRunway, usedChute }); enter('debrief');
      }
    }
    if (['cruise', 'recon', 'exit'].includes(state.phase)) {
      for (const e of defences.step(dt, jet, ecm)) {
        queue.push(e);
        if (e.type === 'launch') { queue.push({ type: 'normalTime' }); state.message = 'Missile launch! Jammer on, full power, and turn gently.'; } // the add-on's banner says it for as long as the missile flies
        if (e.type === 'evaded') say(e.closestM < 2000 ? 'It missed! That was close.' : 'It missed! Well flown.', 5);
        if (e.type === 'hit') { state.hits++; fail('A missile got too close. The crew is safe. Try again from the last checkpoint.'); break; }
      }
      if (['cruise', 'recon', 'exit'].includes(state.phase)) watchCamera(jet);
    } else shutter = false;
    return queue.splice(0);
  }
  return m;
}
