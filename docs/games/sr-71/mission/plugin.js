// The missions as an add-on for the flight game (see ../README.md). Rules live in mission.js; this file draws and connects.
import { createMission } from './mission.js';
import { PLANS } from './plans.js';
import { buildTanker, buildSite, buildRadar, buildMissile } from './models.js';
import { takePhoto } from './darkroom.js';
import { createTanker, verdict } from './tanker.js';
import { createLineup } from './lineup.js';
import { createMap } from './map.js';
import { createRaid } from '../b52/raid.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const miles = nm => { const d = nm * 1.15078; return d < 10 ? d.toFixed(1) : Math.round(d); };
const para = t => el('p', '', t);
let m, ui, tanker, missiles, buttons, prints = {}, difficulty = 'cadet', V, wanted = false, moving = false, flying = false, plan = PLANS[0], SITES = plan.sites, levels = [], raidView, sight, map;
const built = new Map(); // the 3D places of each mission, made the first time it is picked

const show = (...kids) => { ui.card.replaceChildren(...kids); ui.panel.hidden = false; ui.card.scrollTop = 0; ui.card.querySelector('button.mx-go')?.focus({ preventScroll: true }); };
function button(text, fn, quiet) { const b = el('button', quiet ? 'mx-quiet' : 'mx-go', text); b.type = 'button'; b.addEventListener('click', fn); return b; }
const row = (...b) => { const r = el('div', 'mx-row'); r.append(...b); return r; };

// main.js owns the start menu and pausing, so its own buttons are used to start and go on.
const press = id => document.getElementById(id)?.click();
const hide = () => { ui.panel.hidden = true; };
const goOn = () => { hide(); press('go-resume'); };
function normalTime(game) { game.timeScale = 1; const b = document.getElementById('btn-time'); if (b) { b.textContent = 'Time 1×'; b.classList.remove('on'); } }

/** Shows one mission's places. The ground has a limited number of level spots, so missions take turns using the same ones. */
function choose(game, p) {
  const T = game.THREE, spots = [...p.sites.map(s => [s, 3200]), ...p.radars.map(s => [s, 600])]; plan = p; SITES = p.sites; const real = p.place && game.places[p.place];
  for (const l of levels) Object.assign(l, { x: 0, z: 5e6, radius: 1 });
  if (!real) spots.forEach(([s, r], i) => { const radius = s.flat || r, at = { x: s.x, z: s.z, radius, height: Math.max(15, game.terrain.baseHeightAt(s.x, s.z)) }; s.y = at.height; if (levels[i]) Object.assign(levels[i], at); else levels[i] = game.terrain.flatten(at); });
  if (!built.has(p)) built.set(p, spots.map(([s]) => { const g = p.radars.includes(s) ? buildRadar(T) : buildSite(T, s.id); g.rotation.y = -(s.headingDeg || 0) * Math.PI / 180; g.userData.place = p.place || 'base'; game.world.add(g); return g; }));
  if (real?.ground) for (const s of p.sites) { let top = 0; for (let x = -600; x <= 600; x += 60) for (let z = -600; z <= 600; z += 60) top = Math.max(top, real.ground.heightAt(s.x + x, s.z + z)); s.y = top + 1; }
  spots.forEach(([s], i) => built.get(p)[i].position.set(s.x, s.y, s.z));
  for (const [q, groups] of built) for (const g of groups) g.visible = q === p;
  raidView?.choose(p); if (game.clouds) game.clouds.gaps = p.sites.map(s => ({ x: s.x, z: s.z, r: p.school ? 70000 : p.raid ? 26000 : 15000 }));   // puffy clouds must not hide a target, and Bomb school has clear skies
}
function pick(game) {
  game.paused = true; const all = records(game), mine = all[who(game)] || {}, list = el('div', 'mx-list');
  PLANS.forEach((p, i) => {
    const b = button('', () => { choose(game, p); start(game); briefing(game); }, true), r = mine[p.id]; b.classList.add('mx-pick');
    b.append(el('b', '', `Mission ${i + 1}: ${p.name}`), el('span', '', p.blurb), el('small', '', `${p.kind}. ${r ? `Best score: ${r.score.toLocaleString('en-US')}` : 'Not flown yet'}`)); list.append(b);
  });
  show(el('h2', '', 'Choose a mission'), list, row(button('Back to the menu', hide, true)));
}
function briefing(game, i = 0) {
  const pages = plan.pages, p = pages[i], last = i === pages.length - 1; game.paused = true;
  const go = level => { difficulty = level; begin(game); };
  show(el('h2', '', p.title), ...p.text.map(para),
    last ? row(button('Fly: easier', () => go('cadet')), button('Fly: harder', () => go('pilot'), true), button('Back', () => briefing(game, i - 1), true))
      : row(button('Next', () => briefing(game, i + 1)), i ? button('Back', () => briefing(game, i - 1), true) : button('Skip to the flight', () => briefing(game, pages.length - 1), true), ...(i ? [] : [button('Back', () => pick(game), true)])));
}
function start(game) { m = (plan.raid ? createRaid : createMission)({ difficulty, plan }); game.mission = m; game.level = difficulty; prints = {}; wanted = false; }
async function begin(game) {
  const place = game.places[plan.place || 'base'];
  if (place.ready && !place.ground) {              // a real map has to arrive first
    const waiting = para('Unrolling the map...'); show(el('h2', '', plan.name), waiting); const mine = plan;
    try { await place.ready(); } catch { show(el('h2', '', plan.name), para('The map did not load. Check the internet connection, or choose another mission.'), row(button('Choose a mission', () => pick(game)))); return; }
    if (plan !== mine || ui.panel.hidden || !waiting.isConnected) return; choose(game, plan);
  }
  start(game); hide(); moving = true; game.begin('runway', plan.place || 'base', plan.craft); moving = false; flying = true; if (plan.raid) { game.state.loadLb = plan.loadLb; raidView.restore(m); } m.action({ type: 'start' });
}

function failed(game) {
  game.paused = true;
  show(el('h2', '', 'Let\'s try that again'), para(m.state.failReason), row(button('Try again', () => { m.action({ type: 'retry' }); goOn(); })));
}
const arcadeOf = game => game.arcade || (window.BookDudeArcade && window.BookDudeArcade.open ? window.BookDudeArcade.open('sr-71') : null);
const who = game => (arcadeOf(game) && arcadeOf(game).player) || 'Pilot';
function records(game) { const arcade = arcadeOf(game); try { return (arcade ? arcade.get('records') : JSON.parse(localStorage.getItem('sr-71:records'))) || {}; } catch { return {}; } }
function save(game, r) {
  const arcade = arcadeOf(game), all = records(game), name = who(game), mine = { ...all[name] }, old = mine[plan.id];
  if (!old || r.score > old.score) {
    mine[plan.id] = { stars: Math.max(r.stars, old ? old.stars : 0), score: r.score }; all[name] = mine;
    try { if (arcade) arcade.set('records', all); else localStorage.setItem('sr-71:records', JSON.stringify(all)); } catch { /* full or private storage: the flight still counts on screen */ }
  }
  return old ? old.score : 0;
}
function debrief(game) {
  if (plan.raid) return raidDebrief(game);
  game.paused = true; const r = m.state.result, best = save(game, r), wall = el('div', 'mx-photos');
  for (const s of SITES) {
    const f = el('figure'), p = m.state.photos[s.id]; f.append(prints[s.id] || el('div', 'mx-none', 'No photo'), el('figcaption', '', p ? `${s.name}: ${p.quality} out of 100` : s.name)); wall.append(f);
  }
  const stars = ['No stars yet', '1 star', '2 stars', '3 stars'][r.stars];
  show(el('h2', '', r.photos ? 'Mission complete' : 'Safely home'), para(r.photos ? `${stars}. Score: ${r.score} out of 1,000.${best && r.score > best ? ' A new best!' : ''}` : 'You landed, but there are no photos to study. Fly again and try for one.'), wall,
    row(button('What the photos show', () => notes(game)), button('Fly again', () => briefing(game, plan.pages.length - 1), true), button('Choose a mission', () => pick(game), true)));
}
/** What the bombs hit, counted plainly. Homes are never left out, and coming back with the bombs is not a failure. */
function raidDebrief(game) {
  game.paused = true; const r = m.state.result, best = save(game, r), wall = el('div', 'mx-photos'), runs = m.state.bomb.runs, target = plan.school ? 'the target' : 'the rail yard', kids = [], stars = ['No stars yet', '1 star', '2 stars', '3 stars'][r.stars];
  for (const s of SITES) { const f = el('figure'), q = runs[s.id]; f.append(prints[s.id] || el('div', 'mx-none', 'No bombs dropped'), el('figcaption', '', q ? `${s.name}: ${q.target} of ${q.total} on it` : s.name)); wall.append(f); }
  if (SITES.length === 1) wall.classList.add('mx-one');
  if (r.home) kids.push(para(plan.school ? 'You didn\'t drop on any target this time. Fly again and try one.' : 'You brought all your bombs home. When a crew was not sure of the target, that was the order. The rail yard is still there, and so are the homes around it.'));
  else {
    const field = r.total - r.on - r.homes; if (!plan.school) kids.push(para('The next day, a plane took this photo. Each dark spot is a bomb.')); const list = el('ul', 'mx-count'); for (const [n, where] of [[r.on, `on ${target}`], ...(plan.school ? [] : [[r.homes, 'on people\'s homes']]), [field, plan.school ? 'in the empty desert' : 'in the fields']]) { const li = el('li'); li.append(el('b', '', String(n)), ` ${where}`); list.append(li); } kids.push(list);
    if (r.homes) kids.push(para('Families lived in those homes. Nobody can take a bomb back once it is dropped.'));
  }
  show(el('h2', '', plan.school ? 'Bomb school is over' : r.home ? 'Home with your bombs' : 'What the bombs hit'), ...kids, ...(r.home ? [] : [wall]), para(`${stars}. Score: ${r.score.toLocaleString('en-US')} out of 1,000.${best && r.score > best ? ' A new best!' : ''}`),
    row(button(plan.debrief.length ? 'What really happened' : 'What you hit', () => notes(game)), button('Fly again', () => briefing(game, plan.pages.length - 1), true), button('Choose a mission', () => pick(game), true)));
}
function notes(game) {
  const got = SITES.filter(s => plan.raid ? prints[s.id] : m.state.photos[s.id]), pages = [...got.map(s => ({ ...plan.notes[s.id], print: prints[s.id] })), ...plan.debrief, { title: 'Something to Think About', text: plan.think }];
  const page = i => {
    const p = pages[i], pic = el('div', 'mx-photos mx-one'); if (p.print) pic.append(p.print);
    show(el('h2', '', p.title), ...(p.print ? [pic] : []), ...[].concat(p.text).map(para), row(i < pages.length - 1 ? button('Next', () => page(i + 1)) : button('Done', () => debrief(game)), button('Back', () => i ? page(i - 1) : debrief(game), true)));
  };
  page(0);
}

/** Puts a marker over a point in the world, or pins it to the edge of the screen when the point is out of view. */
function mark(game, k, at, text, danger) {
  const e = ui.marks[k]; if (!at || !ui.panel.hidden) { e.hidden = true; return; }
  const w = ui.root.clientWidth, h = ui.root.clientHeight; V.set(at.x, at.y || 0, at.z); game.world.localToWorld(V); V.applyMatrix4(game.camera.matrixWorldInverse);
  const behind = V.z > 0; V.applyMatrix4(game.camera.projectionMatrix); let x = V.x, y = V.y; if (behind) { x = -x; y = -Math.abs(y) - 1; }
  // Kept clear of the dials and message above, and the stick, power and buttons below.
  const out = Math.max(Math.abs(x) / 0.66, y / 0.42, -y / (w < h ? 0.12 : 0.4)); if (out > 1) { x /= out; y /= out; }
  if (game.view === 'cockpit' && y < 0.1) { e.hidden = true; return; } // the panel's own compass and warning scope show it
  e.hidden = false; e.classList.toggle('mx-danger', !!danger); e.lastChild.textContent = text; e.style.transform = `translate(${((x + 1) / 2 * w).toFixed(1)}px, ${((1 - y) / 2 * h).toFixed(1)}px)`;
  e.lastChild.style.transform = x > 0.45 || danger ? 'translateX(calc(-100% - 40px))' : '';
}
function finder(game, state) {
  const c = m.state.camera, t = SITES.find(s => s.name === c.targetName), on = c.mode === 'on' && t && c.targetDistanceNm < 40 && game.view !== 'cockpit' && ui.panel.hidden;
  ui.finder.hidden = !on; if (!on) return;
  const h = state.headingDeg * Math.PI / 180, dx = t.x - state.x, dz = t.z - state.z, up = state.y - t.y;
  const ahead = Math.atan2(dx * Math.sin(h) - dz * Math.cos(h), up) * 180 / Math.PI, side = Math.atan2(dx * Math.cos(h) + dz * Math.sin(h), up) * 180 / Math.PI + state.bankDeg;
  ui.dot.style.left = Math.max(4, Math.min(96, 50 + side / 45 * 50)) + '%'; ui.dot.style.top = Math.max(4, Math.min(96, 50 - ahead / 22 * 50)) + '%';
  ui.finder.classList.toggle('mx-ready', c.inFrame); ui.finderText.textContent = c.inFrame ? 'Take the photo!' : ahead > 22 ? 'Coming up...' : 'Not in view'; ui.film.textContent = `Film left: ${c.framesLeft}`;
}
// The tanker she is lining up with: the mission's, or her own in free flight.
const FUEL_ROOM = 0.92, LOWEST = 1200;                 // free flight offers Refuel with some room in the tanks, this many metres up
let solo = null, joining = 0, lineup, near = 0, side = 0;
const now = () => m?.tanker || solo;
const canJoin = (game, s) => !now() && !joining && !s.onGround && !s.crashed && !s.engines.some(e => e.unstarted) && !game.stage && (flying ? m.state.canRefuel : s.fuel < FUEL_ROOM && s.aglFt * 0.3048 > LOWEST);
/** A quick fade hides the climb to the tanker. */
function join(game) {
  if (!canJoin(game, game.state)) return; game.normalTime(); ui.fade.classList.add('mx-on'); ui.fade.textContent = 'Joining the tanker...';
  const mine = joining = setTimeout(() => {
    if (joining !== mine) return; joining = 0; ui.fade.classList.remove('mx-on'); if (game.paused || !canJoin(game, game.state)) return;
    if (flying) m.action({ type: 'refuel' }); else solo = createTanker(difficulty, game.state);
  }, 420);
}
function quit(game) { if (solo) { solo = null; m.state.tanker = null; game.hud.message('You left the tanker', 3); } else m.action({ type: 'leave' }); }
function stepSolo(dt, state, game) {
  const lb = solo.step(dt, state); if (lb) game.flight.addFuel(lb); m.state.tanker = { connected: solo.connected };
  if (solo.done) { game.hud.message(`${verdict(solo.drops)} Tanks are full.`, 6); solo = null; m.state.tanker = null; }
}
function refuelView(game, dt) { // the pilot looks up at the guide lights, and the chase view moves aside
  const t = now(), ease = (v, to, rate) => v + (to - v) * (1 - Math.exp(-dt * rate));
  near = ease(near, t ? 1 : 0, 1.1); side = ease(side, t?.connected ? 1 : 0, .9); game.lookUp = near < .002 ? 0 : near; game.swing = side < .002 ? 0 : side * .42;
}
function boomCamera(game) { // lying in the boom operator's bay, looking back at the jet
  return (c, s) => { const t = now(); if (!t) return game.views.chase(c, s, 0, true); const h = tanker.rotation.y, z = 9.4, x = 1.5; c.position.set(t.x - s.x + Math.sin(h) * z + Math.cos(h) * x, t.y - 2.5, t.z - s.z + Math.cos(h) * z - Math.sin(h) * x); c.lookAt(0, s.y + 2.2, 0); c.rotateY(-game.controls.look.yaw * .5); c.rotateX(-game.controls.look.pitch * .5); c.fov = c.aspect < 1 ? 62 : 46; c.near = 1; };
}
function formation(game, usual) { // the fly-by view keeps station beside the pair instead of being left behind
  return (c, s, dt, snap) => { const t = now(); if (!t) return usual(c, s, dt, snap);
    const h = tanker.rotation.y - 1.3 + game.controls.look.yaw, x = (t.x - s.x) * .62, z = (t.z - s.z) * .62, y = (s.y + t.y) / 2, d = c.aspect < 1 ? 104 : 70; c.position.set(x - Math.sin(h) * d, y + 7 + Math.sin(game.controls.look.pitch) * d, z - Math.cos(h) * d); c.lookAt(x, y, z); c.fov = 46; c.near = 4; };
}
function handle(e, state, game) {
  if (e.type === 'say') game.hud.message(e.text, e.secs);
  if (e.type === 'fuel') game.flight.addFuel(e.lb);
  if (e.type === 'normalTime') normalTime(game);
  if (e.type === 'hit') game.flight.lose('A missile got too close', 'missile');
  if (e.type === 'evaded') game.emit('missile-gone', e);   // effects/ shows it blowing itself up
  if (e.type === 'place') { const { where, loadLb } = e.at; moving = true; game.flight.reset(where ? game.places[game.place][where] || where : e.at); moving = false; if (plan.raid) { state.loadLb = loadLb; raidView.restore(m); sight.close(); } game.controls.setThrottle?.(state.throttle); }
  if (e.type === 'boom') raidView.boom(e);
  if (e.type === 'strike') sight.film(e.site);
  if (e.type === 'finale') raidView.finale(e);
  if (e.type === 'sight') sight.open();
  if (e.type === 'unsight') sight.close();
  if (e.type === 'down') { const s = e.site, night = game.night; game.setNight(0); try { prints[s.id] = raidView.clean(() => takePhoto(game, { site: s, from: { x: s.x + 900, y: (s.y || 0) + 9000, z: s.z + 600 }, heading: s.headingDeg, quality: 100, blur: 0 })); } finally { game.setNight(night); } }
  if (e.type === 'phase' && plan.raid && e.phase !== 'recon') sight.close();
  if (e.type === 'photo' && (e.better || !prints[e.photo.site.id])) prints[e.photo.site.id] = takePhoto(game, e.photo);
  if (e.type === 'phase' && e.phase === 'failed') wanted = 'failed';
  if (e.type === 'phase' && e.phase === 'debrief') wanted = 'debrief';
}

export default {
  id: 'mission',
  init(game) {
    const T = game.THREE; V = new T.Vector3();
    tanker = buildTanker(T); tanker.visible = false; game.world.add(tanker); lineup = createLineup(game, tanker, now);
    missiles = [0, 1, 2, 3].map(() => { const g = buildMissile(T); g.visible = false; game.world.add(g); return { g, id: 0 }; });

    const css = el('link'); css.rel = 'stylesheet'; css.href = new URL('./mission.css', import.meta.url).href; document.head.append(css);
    const root = el('div', 'mx'), panel = el('div', 'mx-panel'), card = el('section', 'mx-card'); panel.append(card);
    const marks = {}; for (const k of ['goal', 'missile']) { const d = el('div', 'mx-mark'); d.append(el('i'), el('span')); d.hidden = true; root.append(d); marks[k] = d; }
    const find = el('div', 'mx-finder'), glass = el('div', 'mx-glass'), dot = el('div', 'mx-dot'), finderText = el('b'), film = el('div'); glass.append(dot); find.append(glass, finderText, film); find.hidden = true;
    const skip = button('', () => m.action({ type: 'skip' })); skip.className = 'mx-skip'; skip.hidden = true; const alert = el('div', 'mx-alert-box'), alertTime = el('b'), alertDo = el('span'); alertDo.setAttribute('role', 'alert'); alert.append(alertTime, alertDo); alert.hidden = true; const fade = el('div', 'mx-fade'); document.body.append(fade); root.append(find, skip, alert); const again = button('Try that again', () => m.action({ type: 'again' })), home = button('', () => m.action({ type: 'home' }), true), ask = el('div', 'mx-skip mx-ask'); ask.append(again, home); ask.hidden = true; root.append(ask); game.hud.root.append(root); const over = el('div', 'mx mx-over'); over.append(panel); document.body.append(over);
    const first = document.querySelector('#menu .row'); if (first) { const b = el('button', 'main', 'Fly a mission'); b.type = 'button'; b.addEventListener('click', () => pick(game)); first.prepend(b); document.getElementById('go-runway')?.classList.remove('main'); }
    ui = { root, panel, card, marks, finder: find, dot, finderText, film, skip, alert, alertTime, alertDo, fade, ask, home };

    const act = a => () => m.action(a());
    buttons = {
      refuel: game.controls.addButton({ id: 'refuel', label: 'Refuel', onPress: () => now() ? quit(game) : join(game) }),
      camera: game.controls.addButton({ id: 'camera', label: 'Camera', onPress: act(() => ({ type: 'cameraMode', mode: m.state.camera.mode === 'on' ? 'off' : 'on' })) }),
      shutter: game.controls.addButton({ id: 'shutter', label: 'Photo', onPress: act(() => ({ type: 'shutter' })) }),
      jammer: game.controls.addButton({ id: 'jammer', label: 'Jammer', onPress: act(() => ({ type: 'ecm', on: !m.state.threat.ecmOn })) })
    };
    game.on('landing', e => m.landed(e.sinkFpm || 0));
    game.views.flyby = formation(game, game.views.flyby); game.registerView('boom', boomCamera(game), 'Tanker', () => !!now()); game.hud.root.prepend(lineup.root);
    raidView = game.raid.createView(); sight = game.raid.createSight(() => m, () => plan, () => raidView.shake); game.hud.root.prepend(sight.root); game.registerView('sight', sight.view, 'Bombsight', () => flying && !!plan.raid && m.state.phase === 'recon'); game.registerView('strike', sight.strike, 'Target', () => game.view === 'strike'); game.bare.sight = game.bare.strike = true;
    buttons.sight = game.controls.addButton({ id: 'sight', label: 'Bombsight', onPress: () => sight.toggle() }); buttons.drop = game.controls.addButton({ id: 'drop', label: 'Drop', onPress: act(() => ({ type: 'drop' })) }); game.controls.onKey('d', () => { if (plan.raid && flying && !game.paused) m.action({ type: 'drop' }); });
    map = game.missionMap = createMap(game, () => ({ mission: m, plan, flying: flying && !['briefing', 'failed', 'debrief'].includes(m.state.phase) && ui.panel.hidden }));
    choose(game, plan); hide(); start(game);
  },
  // Starting a free flight from the menu ends the mission.
  reset(state, game) { map?.jump(); solo = null; clearTimeout(joining); joining = 0; ui.fade.classList.remove('mx-on'); lineup.clear(); if (!moving && flying) { flying = false; start(game); } },
  step(dt, state, game) { if (flying) for (const e of m.step(dt, state)) handle(e, state, game); if (solo) stepSolo(dt, state, game); lineup.sync(difficulty); },
  update(dt, state, game) {
    const s = m.state, t = now(), busy = flying && ['cruise', 'recon', 'exit'].includes(s.phase), own = game.view !== 'cockpit', raid = !!plan.raid;
    if (wanted && !game.crashing?.()) { const w = wanted; wanted = false; if (w === 'failed') failed(game); else debrief(game); }
    if (t) game.timeScale = 1; game.shadowReach = t ? 40 : 0; lineup.pose(dt); lineup.draw(); refuelView(game, dt);
    const ask = !game.guided && canJoin(game, state) && ui.panel.hidden; buttons.refuel.setVisible(!!t || ask); buttons.refuel.setLabel(t ? 'Leave tanker' : 'Refuel'); buttons.refuel.el.classList.toggle('mx-use', ask && (flying || state.fuel < 0.25));
    for (const slot of missiles) {
      const live = m.defences.missiles.find(x => x.id === slot.id) || m.defences.missiles.find(x => !missiles.some(o => o.id === x.id)); slot.g.visible = !!live;
      if (live) { if (slot.id !== live.id) { slot.id = live.id; slot.g.userData.reset(); } slot.g.userData.update(dt, live, live.age < 22); } else slot.id = 0;
    }
    buttons.camera.setVisible(own && busy && !raid); buttons.shutter.setVisible(own && busy && !raid); buttons.jammer.setVisible(own && busy && plan.radars.length > 0);
    const over = raid && flying && s.phase === 'recon', ready = over && s.bomb.doors && !s.bomb.falling.length; buttons.drop.setVisible(over && !s.bomb.ask && !s.bomb.falling.length && !s.bomb.landing); buttons.sight.setVisible(over && !s.bomb.ask); buttons.sight.setActive(game.view === 'sight'); buttons.drop.el.classList.toggle('mx-use', ready && s.bomb.good);
    sight.update(state, over, !ui.panel.hidden || game.paused); raidView.update(dt, state, m, raid && flying); if (raid) state.bay = (state.bay || 0) + ((s.bomb.doors ? 1 : 0) - (state.bay || 0)) * Math.min(1, dt * 1.6);
    const dark = raid && plan.night && flying && (game.view !== 'sight' || sight.eyes()) ? 1 : 0; if (game.night !== dark && (raid || game.night)) game.setNight(dark);
    ui.ask.hidden = !(over && s.bomb.ask) || !ui.panel.hidden; if (over) ui.home.textContent = plan.school ? 'Skip this target' : 'Take the bombs home';
    buttons.camera.setActive(s.camera.mode === 'on'); buttons.shutter.setActive(s.camera.inFrame && s.camera.mode === 'on'); buttons.jammer.setActive(s.threat.ecmOn);
    buttons.jammer.setLabel(s.threat.ecmOn || s.threat.ecmCharge > 0.99 ? 'Jammer' : `Jammer ${Math.round(s.threat.ecmCharge * 100)}%`);
    const danger = flying && s.threat.level === 'launch' && ui.panel.hidden, left = s.threat.timeToImpactS, low = !s.threat.ecmOn && s.threat.ecmCharge < 0.35;
    ui.alert.hidden = !danger; document.body.classList.toggle('mx-danger-on', danger); buttons.jammer.el.classList.toggle('mx-use', danger && !s.threat.ecmOn && !low); if (!game.guided) game.sound?.alarm?.(danger && !game.paused, left);
    if (danger) {
      const time = left == null ? 'Missile!' : `Missile! ${Math.max(0, Math.round(left))} seconds`, todo = (s.threat.ecmOn ? 'Jammer is on.' : low ? 'Jammer is charging.' : 'Tap Jammer!') + (plan.dodge ? ` ${plan.dodge}` : ' Full power, and turn gently.');
      if (ui.alertTime.textContent !== time) ui.alertTime.textContent = time; if (ui.alertDo.textContent !== todo) ui.alertDo.textContent = todo;
    }
    ui.skip.hidden = !s.canSkip || !ui.panel.hidden; if (s.canSkip) ui.skip.textContent = s.skipLabel;

    const near = m.defences.missiles.slice().sort((a, b) => a.distanceM - b.distanceM)[0], goal = t ? null : flying && (busy || s.phase === 'climb') && s.phase !== 'exit' ? (at => ({ at, name: at.name, nm: Math.hypot(at.x - state.x, at.z - state.z) / 1852 }))(s.phase === 'climb' && plan.gate || SITES.find(x => x.name === s.camera.targetName))
      : flying && (s.phase === 'landing' || s.phase === 'exit') ? { at: { x: 0, y: 0, z: 0 }, name: 'Runway', nm: Math.hypot(state.x, state.z) / 1852 } : null;
    mark(game, 'goal', goal && !(s.phase === 'landing' && state.onGround) ? goal.at : null, goal ? `${goal.name}, ${miles(goal.nm)} miles` : '');
    mark(game, 'missile', near, '', true); // the banner has the countdown
    state.nav = goal ? { distanceNm: goal.nm, label: goal.name, bearingDeg: (Math.atan2(goal.at.x - state.x, -(goal.at.z - state.z)) * 180 / Math.PI + 360) % 360 } : t ? { tankerContact: t.connected } : null;
    finder(game, state); map.update(state);
  }
};
