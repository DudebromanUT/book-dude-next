// The rules of a bombing mission: what happens in what order, when bombs may go, and what counts. No graphics.
// Has the same shape as mission/mission.js, so mission/plugin.js can run either. Extra events: { type: 'bomb', bomb } leaves the aircraft, { type: 'boom', x, z, on } reaches the ground.
import { createDefences } from '../mission/missiles.js';
import { predict, fall, local, landed, place } from './bombs.js';
const NM = 1852, DOORS = 12, PAST = 2500, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MISSILES = {                                     // S-75s against a high, slow, steady bomber: only the jammers save it
  cadet: { burst: 60, look: 2, g: 5, perSite: 1, ecmSecs: 60 }, pilot: { burst: 130, look: 1.5, g: 6, perSite: 2, ecmSecs: 45 },
};
const CHECK = { takeoff: 'takeoff', climb: 'climb', cruise: 'cruise', recon: 'cruise', exit: 'exit', landing: 'landing' };

/** Up to 1000 points and 3 stars. Bringing the bombs home because she wasn't sure is a success, not a failure. */
export function rateRaid({ runs, hits = 0, landing = 0, home = false, school = false }) {
  const total = runs.reduce((n, r) => n + r.total, 0), on = runs.reduce((n, r) => n + r.target, 0), homes = runs.reduce((n, r) => n + r.homes, 0);
  if (!total) return { stars: home ? 1 : 0, score: home ? 400 : 0, on, homes, total, home };
  const share = school ? runs.reduce((n, r) => n + r.target / r.total, 0) / runs.length : on / total;
  const score = Math.round(clamp(school ? share * 1000 : share * 650 + Math.max(0, 200 - hits * 100) + landing - homes * 15, 0, 1000));
  return { stars: homes ? (share > 0.4 ? 1 : 0) : share >= 0.75 ? 3 : share >= 0.4 ? 2 : share > 0 ? 1 : 0, score, on, homes, total, home: false };
}

export function createRaid({ difficulty = 'cadet', plan, random = Math.random } = {}) {
  const SITES = plan.sites, SAY = plan.say, defences = createDefences(difficulty, plan.radars, { search: 90000, track: 60000, fire: 36000, level: MISSILES[difficulty] || MISSILES.cadet }), queue = [];
  const camera = { mode: 'off', framesLeft: 0, targetName: SITES[0].name, targetBearingDeg: 0, targetDistanceNm: 0, inFrame: false, photosTaken: 0, photosNeeded: 0 };
  const bomb = { left: plan.bombs * SITES.length, doors: false, falling: [], aim: null, secs: null, steerDeg: 0, along: 0, across: 0, good: false, stage: 'far', landing: false, runs: {}, missedPasses: 0, ask: false };
  const state = { id: plan.id, raid: true, phase: 'briefing', message: '', threat: defences.threat, camera, bomb, tanker: null, canRefuel: false, target: null, photos: {}, hits: 0, canSkip: false, skipLabel: '', result: null, failReason: '' };
  const m = { plan, state, tanker: null, defences, step, action, goTo, landed(fpm) { touchdown = Math.max(touchdown, Math.abs(fpm)); } };
  let ecm = false, since = 0, checkpoint = 'takeoff', next = 0, dropping = 0, gap = 0, touchdown = 0, stopped = 0, told = {}, run = null, settle = 0, tried = 0;

  const say = (text, secs = 6) => { state.message = text; queue.push({ type: 'say', text, secs }); };
  function enter(phase, note = '') {
    state.phase = phase; since = 0; state.canSkip = false; if (CHECK[phase]) checkpoint = CHECK[phase]; state.target = phase === 'recon' ? SITES[next] : null; bomb.ask = false;
    if (phase === 'recon' || phase === 'landing') queue.push({ type: 'normalTime' });
    if (phase === 'recon') told = {};
    queue.push({ type: 'phase', phase }); if (SAY[phase]) say(note + SAY[phase], note ? 11 : 8);
  }
  const startOf = site => ({ ...plan.run, ...place(site, -plan.run.from, 0), headingDeg: site.headingDeg });
  function goTo(phase) {
    defences.clear(); ecm = false; touchdown = stopped = 0; clearRun(); const p = CHECK[phase] || phase;
    queue.push({ type: 'place', at: p === 'cruise' ? { ...startOf(SITES[Math.min(next, SITES.length - 1)]), loadLb: plan.loadLb * bomb.left / (plan.bombs * SITES.length) } : { ...(typeof plan.places[p] === 'string' ? { where: plan.places[p] } : plan.places[p]), loadLb: p === 'takeoff' || p === 'climb' ? plan.loadLb : bomb.left ? plan.loadLb : 0 } }); enter(phase);
  }
  function clearRun() { bomb.falling.length = 0; dropping = 0; run = null; bomb.doors = false; bomb.stage = 'far'; bomb.landing = false; settle = 0; }
  function action(a) {
    if (a.type === 'start' && state.phase === 'briefing') plan.places.takeoff === 'air' ? goTo('cruise') : enter('takeoff');
    if (a.type === 'ecm') ecm = !!a.on;
    if (a.type === 'drop') drop();
    if (a.type === 'again' && bomb.ask) goTo('cruise');                                       // round again, from the start of the run
    if (a.type === 'home' && bomb.ask) { bomb.ask = false; if (plan.school) finishSite(null); else { state.wentHome = true; enter('exit', 'Bombs stay on board. '); } }
    if (a.type === 'skip' && state.canSkip) goTo(state.phase === 'exit' ? 'landing' : 'cruise');
    if (a.type === 'retry' && state.phase === 'failed') goTo(checkpoint);
  }
  const fail = reason => { state.failReason = reason; defences.clear(); clearRun(); enter('failed'); say(reason, 10); };

  function drop() {
    if (state.phase !== 'recon' || run || bomb.ask) return;
    if (bomb.stage === 'far') return say(bomb.secs == null || bomb.secs > 60 ? 'Not yet. The target is still far ahead.' : 'Not yet. The bomb doors are still closed.', 3);
    if (!bomb.good && difficulty === 'cadet') { tried++; return say(bomb.along > SITES[next].long * 0.3 ? 'Wait... the target is not in the cross yet.' : 'Not lined up, so your radar navigator won\'t drop. Steer until the cross is on the target.', 3); }
    run = { site: SITES[next], total: 0, target: 0, homes: 0, field: 0, points: [], waiting: plan.bombs }; dropping = plan.bombs; gap = 0; say('Bombs away!', 3); queue.push({ type: 'away' });
  }
  function finishSite(r) {
    const site = SITES[next]; if (r) { queue.push({ type: 'down', site }); const { site: _, waiting, shown, over, ...rest } = r; bomb.runs[site.id] = rest; } next++; clearRun();
    if (next < SITES.length) { say(`${r ? `${r.target} of ${r.total} on the target.` : 'No drop on that one.'} ${site.then || 'Follow the {goal} to the next one.'}`, 8); state.target = SITES[next]; told = {}; bomb.along = Infinity; }
    else if (plan.school) finish(); else enter('exit', r ? 'The bombs have landed. ' : '');
  }
  function finish(extra = 0) { state.result = rateRaid({ runs: Object.values(bomb.runs), hits: state.hits, landing: extra, home: !!state.wentHome || !Object.keys(bomb.runs).length, school: plan.school }); enter('debrief'); }

  function watch(dt, jet) {
    const site = SITES[next]; if (!site) return;
    const aim = predict(jet, site.y || 0, plan.bombs * plan.gap), a = local(site, aim), speed = Math.hypot(jet.velocity.x, jet.velocity.z) || 1, h = site.headingDeg * Math.PI / 180;
    const closing = (jet.velocity.x * Math.sin(h) - jet.velocity.z * Math.cos(h)); bomb.aim = aim; bomb.along = -a.along; bomb.across = a.across;
    bomb.secs = closing > 20 ? bomb.along / closing : null;
    // Steer so that the cross runs onto the target: the angle between where it is moving and where the target lies.
    const to = Math.atan2(site.x - aim.x, -(site.z - aim.z)), going = Math.atan2(jet.velocity.x, -jet.velocity.z), d = to - going; bomb.steerDeg = bomb.along > 600 ? Math.atan2(Math.sin(d), Math.cos(d)) * 180 / Math.PI : clamp(-a.across / 40, -10, 10);
    bomb.good = Math.abs(a.along) < site.long * 0.22 + 60 && Math.abs(a.across) < site.wide * 0.32;
    if (run) return; const s = bomb.secs;
    if (s != null && s < 75 && !told.minute && s > 25) { told.minute = 1; queue.push({ type: 'normalTime' }, { type: 'sight' }); say(plan.minute, 8); }
    if (s != null && s < DOORS && s > -3 && !bomb.doors) { bomb.doors = true; bomb.stage = 'open'; say('Bomb doors open. Tap Drop when the target is in the cross.', 5); }
    if (bomb.doors && bomb.along < -site.long * 0.5 - 200) { bomb.doors = false; bomb.stage = 'far'; }
    if (bomb.along < -PAST && Math.abs(bomb.along) < 60000 && told.minute && !bomb.ask) { bomb.ask = true; bomb.missedPasses++; queue.push({ type: 'unsight' }); say(plan.missed, 9); }
  }
  function bombs(dt, jet) {
    if (dropping) {
      gap -= dt; while (dropping && gap <= 0) {
        gap += plan.gap; dropping--; bomb.left--; const s = plan.scatter[difficulty] || plan.scatter.cadet, w = () => (random() + random() + random() - 1.5) * s, v = jet.velocity;
        const b = { x: jet.x, y: jet.y - 2.5, z: jet.z, vx: v.x + w(), vy: v.y - 2, vz: v.z + w(), t: 0, n: dropping }; bomb.falling.push(b); queue.push({ type: 'bomb', bomb: b });
      }
      jet.loadLb = plan.loadLb * bomb.left / (plan.bombs * SITES.length); if (!dropping) bomb.stage = 'away';
    }
    const site = run?.site, floor = site?.y || 0;
    for (const b of [...bomb.falling]) { fall(b, dt); if (b.y > floor) continue; bomb.falling.splice(bomb.falling.indexOf(b), 1); if (!bomb.landing) queue.push({ type: 'normalTime' }); const on = landed(site, b); run.total++; run[on]++; bomb.landing = true; run.points.push([Math.round(b.x - site.x), Math.round(b.z - site.z), on]); queue.push({ type: 'boom', x: b.x, y: floor, z: b.z, on, n: run.total }); }
    if (run && !bomb.landing && !dropping && !run.shown && bomb.falling.length && bomb.falling[0].y - floor < -bomb.falling[0].vy * 2.6) { run.shown = true; queue.push({ type: 'normalTime' }, { type: 'strike', site }); }
    if (run && run.total === plan.bombs && !run.over) { run.over = true; const hits = run.points.filter(p => p[2] === 'target'), mid = i => hits.reduce((n, p) => n + p[i], 0) / hits.length; if (hits.length >= plan.bombs * .4) queue.push({ type: 'finale', x: site.x + mid(0), y: floor, z: site.z + mid(1) }); }
    if (run && !dropping && !bomb.falling.length) { settle += dt; bomb.doors = false; if (settle > 8.5) { const r = run; queue.push({ type: 'unsight' }); finishSite(r); } }
  }

  function step(dt, jet) {
    if (queue.some(e => e.type === 'place')) return queue.splice(0);
    since += dt; const p = state.phase, flying = !['briefing', 'failed', 'debrief'].includes(p);
    if (flying && jet.crashed) fail('That was a rough one. The crew is safe. Try again from the last checkpoint.');
    else if (p === 'takeoff' && !jet.onGround && jet.y > 1200) enter('climb');
    else if (p === 'climb') { state.canSkip = since > 15; state.skipLabel = plan.skipLabel; if (plan.crossed(jet)) enter('recon'); }
    else if (p === 'cruise') enter('recon');
    else if (p === 'exit') { state.canSkip = !defences.missiles.length && since > 6; state.skipLabel = 'Skip ahead to landing'; if (Math.hypot(jet.x, jet.z) < 60000) enter('landing'); }
    else if (p === 'landing' && jet.onGround) { stopped = jet.speed < 8 ? stopped + dt : 0; if (stopped > 1.5) finish((touchdown <= 500 ? 100 : 50) + (Math.abs(jet.x) < 60 && Math.abs(jet.z) < 2500 ? 50 : 0)); }
    if (['recon', 'exit'].includes(state.phase)) {
      bombs(dt, jet); if (state.phase === 'recon') watch(dt, jet);
      for (const e of defences.step(dt, jet, ecm)) {
        queue.push(e);
        if (e.type === 'launch') { queue.push({ type: 'normalTime' }); state.message = 'Missile launch!'; }
        if (e.type === 'evaded') say('It missed! Your jammers fooled it.', 4);
        if (e.type === 'hit') { state.hits++; fail('A missile hit the bomber. In this game the crew gets out safely. Try again, and tap Jammer as soon as you see a missile.'); break; }
      }
    }
    const site = SITES[Math.min(next, SITES.length - 1)]; const to = state.phase === 'climb' && plan.gate || site; camera.targetName = site.name; camera.targetDistanceNm = Math.hypot(to.x - jet.x, to.z - jet.z) / NM; camera.targetBearingDeg = (Math.atan2(to.x - jet.x, -(to.z - jet.z)) * 180 / Math.PI + 360) % 360;
    return queue.splice(0);
  }
  return m;
}
