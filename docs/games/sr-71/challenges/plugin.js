// Challenges: short flights with one clear goal. Canyon runs (canyon.js) and the MiG chase (chase.js). This file draws them and connects them to the game.
import { RUNS, LATE, createRun, clock } from './canyon.js';
import { createChase, START, TOP } from './chase.js';
import { buildGates, buildMig } from './models.js';
import { buildMissile } from '../mission/models.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const button = (text, fn, quiet) => { const b = el('button', quiet ? 'mx-quiet' : 'mx-go', text); b.type = 'button'; b.addEventListener('click', fn); return b; };
const para = t => el('p', '', t), row = (...b) => { const r = el('div', 'mx-row'); r.append(...b); return r; }, set = (e, t) => { if (e.textContent !== t) e.textContent = t; };
const MIG = 'mig-chase', MIG_NAMES = { easier: 'MiG chase: easier', harder: 'MiG chase: harder' };
let game, ui, V, on = null, gates = null, migs = [], missile, moving = false, ended = null, spin = 0, homeAgain = false, tries = 0;

const show = (...kids) => { ui.card.replaceChildren(...kids); ui.panel.hidden = false; ui.card.scrollTop = 0; ui.card.querySelector('button.mx-go')?.focus({ preventScroll: true }); };
const hide = () => { ui.panel.hidden = true; };
const stars = n => { const p = el('p', 'ch-stars'); p.setAttribute('aria-label', `${n} of 3 stars`); p.append('★'.repeat(n), el('i', '', '★'.repeat(3 - n))); return p; };

// ---------- saved scores: the same list the missions use, so they reach the family scoreboard ----------
const arcade = () => game.arcade || null, who = () => arcade()?.player || 'Pilot';
function records() { try { return (arcade() ? arcade().get('records') : JSON.parse(localStorage.getItem('sr-71:records'))) || {}; } catch { return {}; } }
const mine = id => (records()[who()] || {})[id];
function save(id, r) {
  const all = records(), old = mine(id), best = !old || r.score > old.score, keep = { stars: Math.max(r.stars, old?.stars || 0), score: best ? r.score : old.score };
  const time = r.time && r.missed === 0 ? Math.min(r.time, old?.time ?? 1e9) : old?.time; if (time) keep.time = Math.round(time * 10) / 10; all[who()] = { ...all[who()], [id]: keep };
  try { if (arcade()) arcade().set('records', all); else localStorage.setItem('sr-71:records', JSON.stringify(all)); } catch { /* full or private storage */ } return old;
}

// ---------- panels ----------
function pick() {
  game.paused = true; const canyons = el('div', 'mx-list'), chase = el('div', 'mx-list');
  const card = (name, text, id, go) => { const b = button('', go, true), r = mine(id); b.classList.add('mx-pick'); b.append(el('b', '', name), el('span', '', text), el('small', '', r ? `Best: ${'★'.repeat(r.stars) || 'no stars yet'}${r.time ? `, ${clock(r.time)} with no misses` : `, ${r.score} points`}` : 'Not flown yet')); return b; };
  for (const r of RUNS) canyons.append(card(`${r.name} (${r.level.toLowerCase()})`, r.blurb, r.id, () => startRun(r)));
  chase.append(card(MIG_NAMES.easier, 'Two Soviet fighters find you before you are back up to speed. Get away.', MIG + '-easier', () => brief('easier')), card(MIG_NAMES.harder, 'Four fighters, and missiles that turn much harder.', MIG + '-harder', () => brief('harder')));
  show(el('h2', '', 'Challenges'), el('h3', '', 'Canyon runs: fly through the rings, fast and low'), canyons, el('h3', '', 'MiG chase: outrun them'), chase, row(button('Back to the menu', back, true)));
}
function back() { hide(); if (on) stop(); game.menu.open('The fastest jet ever to serve. Where to next?'); }
function brief(level) {
  show(el('h2', '', 'Outrun the MiGs'), para('The Soviet MiG-25 was one of the few jets that could even try to catch a Blackbird. It could reach about Mach 2.8, but only for a short time, and it could not climb as high.'),
    para('You have just come down to refuel, so you are slower and lower than usual. Fly faster than Mach 2.85 and climb above 72,000 feet to leave them behind.'), para('When a missile comes, push the stick all the way left or right and hold it until the missile has gone by.'),
    el('p', 'mx-small', 'This chase is made up. Soviet jets did go up after Blackbirds, but none was ever shot down.'), row(button('Fly', () => startChase(level)), button('Back', pick, true)));
}
async function startRun(run) {
  const place = game.places.west, wait = para('Unrolling the map...'); show(el('h2', '', run.name), wait); const token = ++tries, gone = () => token !== tries || !wait.isConnected;
  try {
    if (place.ready && !place.ground) await place.ready(); if (gone()) return;
    // The canyon needs its close-up ground, which may still have to be fetched. The jet waits there meanwhile.
    launch({ ...run.start, speed: run.speed, throttle: run.throttle, fuelLb: 25000 }, 'west'); game.paused = true; ui.panel.hidden = false;
    for (let i = 0; place.ground.levels[0].name !== run.square; i++) { if (i > 300) throw new Error('slow'); place.ground.follow(run.start.x, run.start.z, true); await new Promise(ok => setTimeout(ok, 100)); if (gone()) return; }
  } catch { if (!gone()) { if (on) stop(); show(el('h2', '', run.name), para('The map of this canyon did not load. Check the internet connection, or pick another challenge.'), row(button('Back', pick))); } return; }
  begin(run);
}
function begin(run) {
  launch({ ...run.start, speed: run.speed, throttle: run.throttle, fuelLb: 25000 }, 'west'); on = { kind: 'run', run, r: createRun(run) }; game.guided = true; ended = null; homeAgain = true; hide();
  gates?.dispose(); if (gates) game.world.remove(gates.group); gates = buildGates(game.THREE, run); game.world.add(gates.group); game.hud.message('Fly through the orange ring. The clock starts there', 5);
}
function startChase(level) { tries++; launch(START, 'base'); on = { kind: 'chase', level, c: createChase(level) }; game.guided = true; ended = null; hide(); migs.forEach(m => { m.visible = false; }); missile.visible = false; }
function launch(at, place) { moving = true; on = null; game.guided = false; try { game.begin(at, place); } finally { moving = false; } }
function again() { on.kind === 'run' ? begin(on.run) : startChase(on.level); }
function stop() { on = null; ended = null; game.guided = false; for (const m of migs) m.visible = false; missile.visible = false; if (gates) { game.world.remove(gates.group); gates.dispose(); gates = null; } if (game.view === 'back') game.setView('chase'); clearUi(); }
function clearUi() { ui.box.hidden = ui.alert.hidden = true; document.body.classList.remove('ch-danger'); for (const m of ui.marks) m.hidden = true; }

function finish(r) {
  game.paused = true; clearUi(); const run = on.kind === 'run', id = run ? on.run.id : `${MIG}-${on.level}`, old = save(id, r), best = old && r.score > old.score ? ' A new best!' : '';
  if (run) {
    const next = RUNS[RUNS.indexOf(on.run) + 1], n = on.run.gates.length;
    show(el('h2', '', on.run.name), stars(r.stars), para(`${clock(r.time)}, with ${r.passed} of ${n} rings.${best}`), ...(r.missed ? [para(`Each missed ring added ${LATE} seconds.`)] : []),
      para(r.stars === 3 ? 'A perfect run: every ring, and fast.' : r.clean ? `Every ring! For three stars, do it in ${clock(on.run.par)}.` : 'For three stars, hit every ring and finish in ' + clock(on.run.par) + '. Slow down for the bends and speed up on the straights.'),
      row(button('Fly it again', again), ...(next ? [button('Next canyon', () => startRun(next), true)] : []), button('Challenges', () => { stop(); pick(); }, true)));
  } else show(el('h2', '', 'You got away!'), stars(r.stars), para(`You dodged ${r.dodged} missile${r.dodged === 1 ? '' : 's'}. Score: ${r.score} out of 1,000.${best}`),
    para(`${r.fast ? 'You flew faster than a MiG-25 can.' : 'One more star: fly faster than Mach 2.85.'} ${r.high ? 'You climbed higher than they can.' : 'One more star: climb above 72,000 feet.'}`),
    row(button('Fly it again', again), button('Challenges', () => { stop(); pick(); }, true)));
}
function failed(lost) {
  game.paused = true; const run = on.kind === 'run', s = game.state; clearUi();
  const why = lost ? 'You left the canyon. Follow the orange ring, and the marker that points to it.' : s.strain >= 1 ? 'Too fast in thick air, so the jet broke apart. The crew is safe.' : run ? 'You hit the canyon wall. The crew is safe. A slower jet turns tighter.' : on.c.state === 'hit' ? 'The missile got too close. The crew is safe. Bank hard as soon as you see the red box, and hold it.' : 'The jet was lost. The crew is safe.';
  show(el('h2', '', 'Let\'s try that again'), para(why), row(button('Try again', again), button('Challenges', () => { stop(); pick(); }, true)));
}

// ---------- pointers over the view ----------
function point(e, at, text, danger) {
  if (!at || game.stage) { e.hidden = true; return; } const w = innerWidth, h = innerHeight; V.set(at.x, at.y, at.z); game.world.localToWorld(V); V.y -= (V.x * V.x + V.z * V.z) / 12742000; V.applyMatrix4(game.camera.matrixWorldInverse); const behind = V.z > 0; V.applyMatrix4(game.camera.projectionMatrix);
  let x = V.x, y = V.y; if (behind) { x = -x; y = -Math.abs(y) - 1; } const out = Math.max(Math.abs(x) / 0.62, y / 0.42, -y / (w < h ? 0.12 : 0.4)); if (out > 1) { x /= out; y /= out; } if (game.view === 'cockpit' && y < 0.1) { e.hidden = true; return; }
  e.hidden = false; e.classList.toggle('mx-danger', !!danger); set(e.lastChild, text); e.style.transform = `translate(${((x + 1) / 2 * w).toFixed(1)}px, ${((1 - y) / 2 * h).toFixed(1)}px)`; e.lastChild.style.transform = x > 0.4 ? 'translateX(calc(-100% - 40px))' : '';
}
const miles = m => (m / 1609.344).toFixed(1), bearing = (s, p) => (Math.atan2(p.x - s.x, -(p.z - s.z)) * 180 / Math.PI + 360) % 360;

function drawRun(dt, state) {
  const r = on.r, g = r.aim; gates.draw(dt, r, spin); set(ui.big, clock(r.time)); set(ui.small, `Ring ${Math.min(r.next + 1, on.run.gates.length)} of ${on.run.gates.length}${r.missed ? `, ${r.missed} missed` : ''}`); set(ui.more, `3 stars: ${clock(on.run.par)}`);
  point(ui.marks[0], g, g ? `Ring ${r.next + 1}, ${miles(r.far || 0)} miles` : ''); if (g) state.nav = { bearingDeg: bearing(state, g), distanceNm: (r.far || 0) / 1852, label: 'Ring ' + (r.next + 1) };
}
function drawChase(dt, state) {
  const c = on.c, near = c.nearest, left = c.migs.filter(m => !m.gone); set(ui.big, `Mach ${state.mach.toFixed(2)}`); set(ui.small, 'MiGs stop at 2.83'); set(ui.more, `${left.length} still after you`);
  c.migs.forEach((m, i) => { const g = migs[i]; g.visible = m.dist < 40000; g.userData.update(m, spin); point(ui.marks[i + 1], m.gone || m.dist < 700 ? null : m, `MiG, ${miles(m.dist || 0)} miles`); });
  const shot = c.missiles[0]; missile.visible = !!shot; if (shot) { if (missile.userData.id !== shot.id) { missile.userData.id = shot.id; missile.userData.reset(); } missile.userData.update(dt, shot, shot.age < 16); }
  point(ui.marks[0], near, '', true); ui.alert.hidden = !near; document.body.classList.toggle('ch-danger', !!near); game.sound?.alarm?.(!!near && !game.paused, near?.left);
  if (near) { const t = Math.max(0, Math.round(near.left)), hard = Math.abs(state.bankDeg) > 45; set(ui.alertTime, t > 20 ? 'Missile behind you!' : `Missile! ${t} second${t === 1 ? '' : 's'}`); set(ui.alertDo, hard ? 'Good. Hold that turn!' : 'Turn hard! Stick all the way left or right'); }
  const m = left[0]; if (m) state.nav = { bearingDeg: bearing(state, m), distanceNm: (m.dist || 0) / 1852, label: 'MiG' };
}

export default {
  id: 'challenges',
  init(g) {
    game = g; V = new g.THREE.Vector3(); const css = el('link'); css.rel = 'stylesheet'; css.href = new URL('./challenges.css', import.meta.url).href; document.head.append(css);
    const root = el('div', 'mx'), box = el('div', 'ch-box'), big = el('b'), small = el('span'), more = el('span'), alert = el('div', 'ch-alert'), alertTime = el('b'), alertDo = el('span'); alertDo.setAttribute('role', 'alert'); box.append(big, small, more); alert.append(alertTime, alertDo);
    const marks = Array.from({ length: 5 }, () => { const m = el('div', 'mx-mark'); m.append(el('i'), el('span')); m.hidden = true; root.append(m); return m; }); root.append(box, alert); g.hud.root.append(root);
    const over = el('div', 'mx mx-over'), panel = el('div', 'mx-panel'), card = el('section', 'mx-card'); panel.append(card); over.append(panel); document.body.append(over); panel.hidden = box.hidden = alert.hidden = true; ui = { box, big, small, more, alert, alertTime, alertDo, marks, panel, card };
    const b = el('button', '', 'Challenges'); b.type = 'button'; b.id = 'go-challenges'; b.addEventListener('click', () => { if (on) stop(); pick(); }); document.getElementById('go-runway').before(b);
    migs = [0, 1, 2, 3].map(() => { const m = buildMig(g.THREE); m.visible = false; g.world.add(m); return m; }); missile = buildMissile(g.THREE); missile.visible = false; g.world.add(missile);
    // Looking back over the tail, to see who is there.
    g.registerView('back', (c, s) => { const h = s.headingRad + g.controls.look.yaw, d = c.aspect < 1 ? 60 : 44; c.position.set(Math.sin(h) * d, s.y + 7 + Math.sin(g.controls.look.pitch) * d, -Math.cos(h) * d); c.lookAt(0, s.y + 3, 0); c.fov = 50; c.near = 5; }, 'Look back', () => on?.kind === 'chase');
  },
  reset(state) {
    if (moving) return; tries++; if (on) stop();
    if (homeAgain) { homeAgain = false; if (game.place === 'west') game.places.west.ground.follow(state.x, state.z, true); }      // the ground around Salt Lake City again
  },
  step(dt, state) {
    if (!on || ended || state.crashed || !ui.panel.hidden) return; game.timeScale = 1;
    for (const e of on.kind === 'run' ? on.r.step(dt, state) : on.c.step(dt, state)) {
      if (e.type === 'say') game.hud.message(e.text, e.secs);
      else if (e.type === 'gate' && e.left) game.hud.message(e.left === 1 ? 'Last ring!' : ['Through!', 'Clean!', 'Got it!'][e.i % 3], 1.4);
      else if (e.type === 'missed' && e.left) game.hud.message(`Missed. ${LATE} seconds added`, 2);
      else if (e.type === 'hit') game.flight.lose('A missile got too close', 'missile');
      else if (e.type === 'dodged') { game.emit('missile-gone', e); game.hud.message('It went by! Full power, keep climbing', 4); }
      else if (e.type === 'away') game.hud.message({ height: 'A MiG gave up. It can\'t climb that high', speed: 'A MiG gave up. You are too fast', fuel: 'A MiG turned for home, low on fuel' }[e.why], 4);
      else if (e.type === 'done' || e.type === 'won' || e.type === 'lost') ended = { ...e, wait: e.type === 'lost' ? 0 : 1.2 };
      game.emit('challenge', { type: e.type, kind: on.kind });
    }
  },
  update(dt, state) {
    spin += dt; if (!on) return; const playing = !game.paused && !game.stage && !state.crashed;
    if (state.crashed) { clearUi(); if (ui.panel.hidden && !game.crashing?.()) failed(false); return; }
    if (ended && !game.paused && (ended.wait -= dt) <= 0) { const e = ended; e.type === 'lost' ? failed(true) : finish(e); return; }
    ui.box.hidden = !playing; if (game.paused || game.stage) { ui.alert.hidden = true; return; }
    on.kind === 'run' ? drawRun(dt, state) : drawChase(dt, state);
  },
};
