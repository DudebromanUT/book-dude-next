// The rules every mission shares (plans.js says where each one goes): what happens in what order, what counts, and what the player is told. No graphics.
// step() is called with the jet's state and returns a list of things for the add-on to do:
//   { type: 'fuel', lb }  { type: 'place', at }  { type: 'say', text, secs }  { type: 'phase', phase }
//   { type: 'photo', photo }  { type: 'launch' | 'evaded' | 'hit', ... }  { type: 'normalTime' }
import { aim, scorePhoto } from './photo.js';
import { createTanker, verdict } from './tanker.js';
import { createDefences } from './missiles.js';
import { FIRST_RECON } from './plans.js';

const NM = 1852, NEEDED = 3, FILM = 12;
const CHECKPOINTS = { takeoff: 'takeoff', refuel: 'refuel', climb: 'climb', cruise: 'cruise', recon: 'cruise', exit: 'exit', landing: 'landing' };
const called = site => site.called || `the ${site.name.toLowerCase()}`;

/** Stars 0..3 and a score up to 1000. Photos are most of it, because the photos are why you flew. */
export function rate({ photos, refuelled, drops = 0, hits, touchdownFpm, onRunway, usedChute }) {
  const got = Object.values(photos), best = got.reduce((n, p) => n + p.quality, 0);
  if (!got.length) return { stars: 0, score: 0, photos: 0 };
  const gentle = touchdownFpm <= 400 ? 60 : touchdownFpm <= 800 ? 30 : 0;
  const score = Math.round(best * 2) + (refuelled ? 100 - Math.min(60, drops * 15) : 0) + Math.max(0, 150 - hits * 75) + (onRunway ? 50 : 0) + gentle + (usedChute ? 40 : 0);
  return { stars: got.length >= NEEDED && score >= 800 ? 3 : got.length >= 2 && score >= 550 ? 2 : 1, score: Math.min(1000, score), photos: got.length };
}

export function createMission({ difficulty = 'cadet', plan = FIRST_RECON } = {}) {
  const SITES = plan.sites, RADARS = plan.radars, PLACES = plan.places, SAY = plan.say;
  const defences = createDefences(difficulty, RADARS), queue = [];
  const camera = { mode: 'off', framesLeft: FILM, targetName: SITES[0].name, targetBearingDeg: 0, targetDistanceNm: 0, inFrame: false, photosTaken: 0, photosNeeded: NEEDED };
  const state = { id: plan.id, phase: 'briefing', message: '', threat: defences.threat, camera, tanker: null, canRefuel: false, target: null, photos: {}, hits: 0, canSkip: false, skipLabel: '', result: null, failReason: '' };
  const m = { plan, state, tanker: null, defences, step, action, goTo, landed(fpm) { touchdown = Math.max(touchdown, Math.abs(fpm)); } };
  let ecm = false, shutter = false, next = 0, since = 0, checkpoint = 'takeoff', refuelled = false, drops = 0, call = false, touchdown = 0, usedChute = false, stopped = 0, missed = false, nearest = Infinity, slowed = false;

  const say = (text, secs = 6) => { state.message = text; queue.push({ type: 'say', text, secs }); };
  function enter(phase, note = '') {
    state.phase = phase; since = 0; call = false; state.canSkip = state.canRefuel = false; state.target = null;
    if (CHECKPOINTS[phase]) checkpoint = CHECKPOINTS[phase];
    if (phase !== 'refuel') { m.tanker = null; state.tanker = null; }
    if (phase === 'recon') state.target = SITES[next] || null;
    if (phase === 'refuel' || phase === 'recon' || phase === 'landing') queue.push({ type: 'normalTime' });
    queue.push({ type: 'phase', phase }); if (SAY[phase]) say(note + SAY[phase], note ? 11 : 8);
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
    if (a.type === 'refuel') call = state.canRefuel;                                // brings the jet in behind the tanker
    if (a.type === 'leave' && m.tanker) { m.tanker = null; state.tanker = null; say('You left the tanker. Tap Refuel when you are ready to try again.'); }
    if (a.type === 'skip' && state.canSkip) goTo(state.phase === 'exit' ? 'landing' : 'cruise');
    if (a.type === 'retry' && state.phase === 'failed') goTo(checkpoint);
  }
  const fail = reason => { state.failReason = reason; defences.clear(); enter('failed'); say(reason, 10); };

  const onward = () => { next++; nearest = Infinity; slowed = false; };
  function watchCamera(jet) {
    let t = SITES[next];
    if (state.phase === 'recon' && t) {
      const a = aim(jet, t); nearest = Math.min(nearest, a.distanceM);
      if (!slowed && a.distanceM < 70000) { slowed = true; queue.push({ type: 'normalTime' }); } // no racing past a target at 8 times speed
    }
    if (state.phase === 'recon' && t && nearest < 60000 && aim(jet, t).alongM < -18000) { // well past it
      if (!state.photos[t.id]) { missed = true; say(`You missed ${called(t)}. ${t.then || 'Keep going to the next one.'}`, 8); }
      onward(); t = SITES[next];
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
    queue.push({ type: 'photo', photo, better }); const more = site === SITES[next] && site.then; say(`${site.name}: ${shot.quality} out of 100. ${shot.tip}${more ? ' ' + more : ''}`, more ? 9 : 5);
    if (site === SITES[next]) { onward(); state.target = SITES[next] || null; if (state.target) camera.targetName = state.target.name; }
  }

  function step(dt, jet) {
    // A move is applied by the add-on after this call, so the old position must not be judged first.
    if (queue.some(e => e.type === 'place')) return queue.splice(0);
    since += dt; const p = state.phase, flying = !['briefing', 'failed', 'debrief'].includes(p);
    if (flying && jet.crashed) fail('That was a rough one. The crew is safe. Try again from the last checkpoint.');
    else if (p === 'takeoff' && !jet.onGround && jet.y > 3000) enter('refuel');
    else if (p === 'refuel') {
      if (call && !m.tanker) m.tanker = createTanker(difficulty, jet);
      call = false; state.canRefuel = !m.tanker; const k = m.tanker;
      if (k) {
        const lb = k.step(dt, jet); if (lb > 0) queue.push({ type: 'fuel', lb });
        state.tanker = { distanceNm: k.distanceM / NM, connected: k.connected, fuelAdded: k.fuelAdded, advice: k.advice };
        if (k.done) { refuelled = true; drops = k.drops; enter('climb', verdict(drops) + ' '); }
      }
    } else if (p === 'climb' || p === 'cruise') {
      if (p === 'climb') { state.canSkip = since > 60 && jet.y > 7000; state.skipLabel = plan.skipLabel; }
      if (plan.crossed(jet)) enter('recon');
    } else if (p === 'recon' && next >= SITES.length && !defences.missiles.length) {
      enter('exit'); if (missed && camera.photosTaken < NEEDED) say('That was the last target. Take the pictures you have home.', 8);
    } else if (p === 'exit') {
      state.canSkip = !defences.missiles.length; state.skipLabel = 'Skip ahead to landing';
      if (Math.hypot(jet.x, jet.z) < 60000) enter('landing');
    } else if (p === 'landing' && jet.onGround) {
      usedChute = usedChute || jet.chute > 0; stopped = jet.speed < 8 ? stopped + dt : 0;
      if (stopped > 1.5) {
        const onRunway = Math.abs(jet.x) < 60 && Math.abs(jet.z) < 2500;
        state.result = rate({ photos: state.photos, refuelled, drops, hits: state.hits, touchdownFpm: touchdown, onRunway, usedChute }); enter('debrief');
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
