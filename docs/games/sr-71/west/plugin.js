// Free flight over the real American West: takes off from Salt Lake City airport, with a map, places to visit and a pointer to each.
import { loadGround, CLOUDS, CLOUD_ALT } from './ground.js';
import { buildField, buildPaving, buildCity, buildAirliners } from './airport.js';
import { createStreets } from './streets.js';
import { travel, turnText, timeToStartDown, cruiseSpot, runwaySpot, EDGE } from './guide.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const button = (text, fn, cls) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
const ZOOMS = [['Salt Lake valley', 48000, 1], ['Utah', 210000, 2], ['The West', 1100000, 3]];
let game, ground, streets, outpost, loading, ui, mapBtn, V, goal = null, picked = null, zoom = 0, fields = [], labels = [], told = {}, open = false, resumeAfter = false;

const active = () => game.place === 'west' && !!ground;
const here = p => ({ name: p.name, x: p.x, y: ground.heightAt(p.x, p.z), z: p.z, kind: p.kind, note: p.note });

async function load() {
  const T = game.THREE, g = await loadGround(T), m = g.meta, spot = game.places.west;
  const city = new T.Group(); city.add(buildPaving(T, m.paving, m.fields[0].y), buildCity(T, m.buildings, g.heightAt, m), buildAirliners(T, m.gates, m.fields[0].y)); city.userData.place = 'west'; game.world.add(city);
  streets = createStreets(T, g.homes, m.homes, m.trees, g.heightAt); streets.group.userData.place = 'west'; streets.group.userData.around = true; game.world.add(streets.group); spot.streets = streets; g.homes = null;
  fields = m.fields.map(f => ({ f, group: null })); ground = g; spot.runway = runwaySpot(m.fields[0], '34R'); spot.cruise = cruiseSpot; spot.places = m.places.map(here);
  labels = spot.places.map(p => { const e = el('span', 'we-label', p.name); e.hidden = true; ui.root.prepend(e); return { p, e }; });
  spot.ground = g; return g;
}

// ---------- the map ----------
function openMap() { if (!active() || open || game.guided || game.mission && game.mission.state.phase !== 'briefing') return; open = true; resumeAfter = !game.paused; game.paused = true; picked = goal; zoom = Math.hypot(game.state.x, game.state.z) < 45000 ? zoom : Math.hypot(game.state.x, game.state.z) < 190000 ? Math.max(1, zoom) : 2; ui.map.hidden = false; drawMap(); ui.close.focus({ preventScroll: true }); }
/** Paints a square of the satellite picture, for a mission's own map. */
function paint(k, n, x, z, half) { const L = [['b', 1], ['c', 2], ['d', 3]].find(([q]) => Math.max(Math.abs(x), Math.abs(z)) + half < ground.meta.levels[q].half) || ['d', 3], full = ground.meta.levels[L[0]].half, img = ground.colours[L[1]].image, m = img.width / full / 2; k.filter = 'brightness(1.12) saturate(1.35)'; k.drawImage(img, (x - half + full) * m, (z - half + full) * m, half * 2 * m, half * 2 * m, 0, 0, n, n); k.filter = 'none'; }
function closeMap() { open = false; ui.map.hidden = true; if (resumeAfter) { game.paused = false; } }
function drawMap() {
  const [, half, level] = ZOOMS[zoom], c = ui.canvas, k = c.getContext('2d'), n = c.width, img = ground.colours[level].image, full = ground.meta.levels['abcd'[level]].half, w = img.width * half / full, s = game.state, at = (x, z) => [(x / half + 1) / 2 * 100, (z / half + 1) / 2 * 100];
  k.filter = 'brightness(1.12) saturate(1.35)'; k.drawImage(img, (img.width - w) / 2, (img.height - w) / 2, w, w, 0, 0, n, n); k.filter = 'none';
  const [jx, jy] = at(s.x, s.z).map(v => v / 100 * n);
  if (picked) { const [gx, gy] = at(picked.x, picked.z).map(v => v / 100 * n); k.strokeStyle = '#ffd27a'; k.lineWidth = 4; k.setLineDash([12, 10]); k.beginPath(); k.moveTo(jx, jy); k.lineTo(gx, gy); k.stroke(); k.setLineDash([]); }
  k.save(); k.translate(jx, jy); k.rotate(s.headingRad); k.fillStyle = '#0d0e10'; k.strokeStyle = '#fff'; k.lineWidth = 4; k.beginPath(); k.moveTo(0, -30); k.lineTo(7, -4); k.lineTo(17, 16); k.lineTo(0, 11); k.lineTo(-17, 16); k.lineTo(-7, -4); k.closePath(); k.stroke(); k.fill(); k.restore();
  ui.tabs.forEach((b, i) => b.setAttribute('aria-pressed', i === zoom));
  const pins = [], taken = [], wide = p => 5 + p.name.length * 1.5; ui.side.classList.toggle('we-none', !picked);
  for (const p of game.places.west.places) {                // close to home the valley's places show; on the big map only those far enough apart
    const [x, y] = at(p.x, p.z); if (x < 2 || x > 98 || y < 3 || y > 98) continue;
    const span = x > 70 ? [x - wide(p), x + 2] : [x - 2, x + wide(p)]; if (p !== picked && taken.some(t => t[0] < span[1] && t[1] > span[0] && Math.abs(t[2] - y) < 5)) continue; taken.push([...span, y]);
    const b = button('', () => { picked = p; drawMap(); ui.go.focus({ preventScroll: true }); }, 'we-pin we-' + p.kind); b.append(el('i'), el('span', '', p.name)); b.style.left = x + '%'; b.style.top = y + '%'; if (x > 70) b.classList.add('we-left'); b.setAttribute('aria-pressed', p === picked); pins.push(b);
  }
  ui.pins.replaceChildren(...pins);
  if (picked) { const t = travel(s, picked); ui.name.textContent = picked.name; ui.note.textContent = picked.note; ui.far.textContent = `${t.miles < 10 ? t.miles.toFixed(1) : Math.round(t.miles).toLocaleString('en-US')} miles ${t.compass}. ${t.time}`; } 
  else { ui.name.textContent = 'Where to?'; ui.note.textContent = 'Tap a place on the map. The little black jet is you.'; ui.far.textContent = 'You can land at the places marked with a square.'; }
  ui.go.hidden = !picked; ui.stop.hidden = !goal;
}
function setGoal(p) { goal = p; told = {}; closeMap(); if (p) game.hud.message(game.state.onGround ? `${p.name} it is. Take off, then follow the {goal}` : `${p.name}: ${turnText(game.state, p)} Follow the {goal}`, 6); }

// ---------- pointer and place names over the view ----------
function project(p) { V.set(p.x, p.y, p.z); game.world.localToWorld(V); const dx = V.x, dz = V.z; V.y -= (dx * dx + dz * dz) / 12742000; V.applyMatrix4(game.camera.matrixWorldInverse); const behind = V.z > 0; V.applyMatrix4(game.camera.projectionMatrix); return behind ? { x: -V.x, y: -Math.abs(V.y) - 1, behind } : { x: V.x, y: V.y }; }
function marker(state) {
  const e = ui.mark, w = innerWidth, h = innerHeight; if (!goal || game.stage || state.crashed) { e.hidden = true; return; }
  let { x, y } = project(goal); const out = Math.max(Math.abs(x) / 0.66, y / 0.42, -y / (w < h ? 0.12 : 0.4)); if (out > 1) { x /= out; y /= out; }
  if (game.view === 'cockpit' && y < 0.1) { e.hidden = true; return; }
  const t = travel(state, goal); e.hidden = false; const text = `${goal.name}, ${t.miles < 10 ? t.miles.toFixed(1) : Math.round(t.miles)} miles`; if (e.lastChild.textContent !== text) e.lastChild.textContent = text;
  e.style.transform = `translate(${((x + 1) / 2 * w).toFixed(1)}px, ${((1 - y) / 2 * h).toFixed(1)}px)`; e.lastChild.style.transform = x > 0.45 ? 'translateX(calc(-100% - 40px))' : '';
}
function names(state) {
  const show = !game.stage && !state.crashed && (game.view === 'chase' || game.view === 'cockpit'), reach = 60000 + Math.max(0, state.y - 1300) * 12, w = innerWidth, h = innerHeight, used = [];
  const near = show ? labels.map(l => [l, Math.hypot(l.p.x - state.x, l.p.z - state.z)]).filter(([l, d]) => l.p !== goal && d < reach && d > 2500).sort((a, b) => a[1] - b[1]) : [], on = new Set();
  for (const [l] of near) { if (on.size >= 6) break; const q = project(l.p); if (q.behind || Math.abs(q.x) > 0.8 || q.y > 0.55 || q.y < (game.view === 'cockpit' ? 0.12 : -0.35)) continue; const x = (q.x + 1) / 2 * w, y = (1 - q.y) / 2 * h; if (used.some(([a, b]) => Math.abs(a - x) < 150 && Math.abs(b - y) < 26)) continue; if (game.view === 'chase' && Math.abs(x - w / 2) < 230 && Math.abs(y - h * 0.61) < 85) continue; used.push([x, y]); on.add(l); l.e.style.transform = `translate(${x.toFixed(1)}px, ${(y - 8).toFixed(1)}px) translate(-50%, -100%)`; }
  for (const l of labels) if (l.e.hidden === on.has(l)) l.e.hidden = !on.has(l);
}

export default {
  id: 'west',
  init(g) {
    game = g; V = new g.THREE.Vector3(); const css = el('link'); css.rel = 'stylesheet'; css.href = new URL('./west.css', import.meta.url).href; document.head.append(css);
    const root = el('div', 'we'), mark = el('div', 'mx-mark'); mark.append(el('i'), el('span')); mark.hidden = true; root.append(mark); g.hud.root.append(root);
    const map = el('section', 'we-map'), sheet = el('div', 'we-sheet'), pins = el('div', 'we-pins'), canvas = el('canvas'), side = el('div', 'we-side'), name = el('h2'), note = el('p'), far = el('p', 'we-far'), tabs = ZOOMS.map(([t], i) => button(t, () => { zoom = i; drawMap(); })), row = el('div', 'we-tabs');
    canvas.width = canvas.height = 1024; canvas.setAttribute('aria-hidden', 'true'); map.hidden = true; map.setAttribute('role', 'dialog'); map.setAttribute('aria-label', 'Map'); row.append(...tabs); sheet.append(canvas, pins);
    const go = button('Fly there', () => setGoal(picked), 'we-go'), stop = button('Stop pointing', () => { goal = picked = null; drawMap(); }), close = button('Close the map', closeMap), credit = el('p', 'we-credit', 'Satellite colour: ESA WorldCover 2021, contains modified Copernicus Sentinel data 2021 and 2024. Heights: Mapzen terrain tiles (USGS and others). Buildings and taxiways: © OpenStreetMap contributors, Overture Maps. Runways: OurAirports.');
    side.append(row, name, note, far, go, stop, close, credit); map.append(sheet, side); document.body.append(map); ui = { root, mark, map, canvas, pins, side, name, note, far, tabs, go, stop, close };
    mapBtn = g.controls.addButton({ id: 'map', label: 'Map', onPress: openMap }); g.controls.onKey('m', () => g.missionMap?.ready() ? g.missionMap.toggle() : open ? closeMap() : !g.paused && openMap()); mapBtn.setVisible(false);
    g.places.west = { runway: 'runway', cruise: 'cruise', cloudAlt: CLOUD_ALT, clouds: CLOUDS, paint, ready: () => loading ||= load().catch(e => { loading = null; throw e; }) }; g.free = 'west';
    g.on('landing', () => { if (!active()) return; const f = ground.meta.fields.find(f => Math.hypot(f.x - g.state.x, f.z - g.state.z) < f.radius); if (f) setTimeout(() => { if (!g.state.crashed && active()) { g.hud.message(`Welcome to ${f.name}`, 5); if (goal?.name === f.name) goal = null; } }, 6200); });
  },
  reset() { told = {}; },
  update(dt, state) {
    const on = active(), duty = game.guided || !!game.mission && game.mission.state.phase !== 'briefing'; mapBtn.setVisible(on && !duty); if (!on || duty) { ui.mark.hidden = true; for (const l of labels) l.e.hidden = true; if (!on) return; }
    for (const [i, a] of fields.entries()) { const near = Math.hypot(a.f.x - state.x, a.f.z - state.z) < 70000; if (near && !a.group) { a.group = buildField(game.THREE, a.f, i); a.group.userData.place = 'west'; game.world.add(a.group); } if (a.group) a.group.visible = near; }
    if (!state.crashed) ground.follow(state.x, state.z, state.aglFt > 9000);
    const L = ground.levels[0]; if (outpost && outpost.level !== L) { outpost.clear(); game.world.remove(outpost.group); outpost = game.places.west.outpost = null; }          // the buildings of the close-up square we are in
    if (!outpost && L.homes) { outpost = game.places.west.outpost = Object.assign(createStreets(game.THREE, L.homes, L.count, 0, ground.heightAt, { x: L.x, z: L.z, half: L.half, unit: 1.5 }), { level: L }); outpost.group.userData.place = 'west'; game.world.add(outpost.group); }
    streets.update(state); outpost?.update(state); if (duty) return;          // a mission over real ground does its own pointing
    state.nav = null;
    if (goal) {
      const t = travel(state, goal); state.nav = { bearingDeg: t.bearing, distanceNm: t.miles / 1.15078, label: goal.name };
      if (!state.onGround && goal.kind === 'field' && !told.down && timeToStartDown(state, t.miles)) { told.down = true; game.normalTime(); game.hud.message(`${goal.name} is ${Math.round(t.miles)} miles ahead. Pull the power back and start down`, 7); }
      if (!state.onGround && goal.kind !== 'field' && t.miles < Math.max(4, state.aglFt / 5280 * 0.6)) { const p = goal; goal = null; game.normalTime(); game.hud.message(`You are over ${p.name}. ${p.note}`, 9); }
    }
    const far = Math.max(Math.abs(state.x), Math.abs(state.z)); if (far > EDGE && !told.edge) { told.edge = true; game.normalTime(); game.hud.message('This is the edge of the map. Turn around, or tap Map to pick a place', 8); } if (far < EDGE * 0.95) told.edge = false;
    marker(state); names(state);
  },
};
