// The live map, landing grades and the logbook. The rules are in landing.js and book.js; this file shows and saves them.
import { BASE, createWatcher } from './landing.js';
import { open as openBook, write, createRecorder, totals, landings, spell } from './book.js';
import { createLiveMap, createGround, drawTrack } from './map.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const button = (text, fn, cls) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }, num = v => Math.round(v).toLocaleString('en-US');
const CRAFT = { 'sr-71': 'SR-71 Blackbird', 'b-52': 'B-52 bomber' }, KINDS = { run: 'Canyon run', chase: 'MiG chase' }, SHORTEST = 20;   // seconds in the air before a flight counts
let game, ui, map, watch, cur = null, book, still = 0, left = 0, challenge = '';

// ---------- the book on this device, one for each player ----------
const load = () => { try { return openBook(game.arcade ? game.arcade.get('logbook') : JSON.parse(localStorage.getItem('sr-71:logbook'))); } catch { return openBook(null); } };
const store = () => { try { game.arcade ? game.arcade.set('logbook', book) : localStorage.setItem('sr-71:logbook', JSON.stringify(book)); } catch { /* full or private storage */ } };
function keep() { if (!cur || cur.flown < SHORTEST) return; book = write(book, cur.line()); store(); }

// ---------- following the flight ----------
const fields = () => game.place === 'west' ? game.places.west.ground?.meta.fields || [] : [BASE], fieldAt = (x, z) => fields().find(f => Math.hypot(f.x - x, f.z - z) < f.radius) || null;
function begin(s) { const now = Date.now(); cur = Object.assign(createRecorder({ id: now.toString(36) + Math.floor(Math.random() * 1296).toString(36), at: now, craft: game.craft, kind: 'Free flight', place: game.place, from: s.onGround ? fieldAt(s.x, s.z)?.name || null : null }), { mission: null, over: false }); still = 0; challenge = ''; }
function report(r) {
  const c = ui.card; c.dataset.grade = r.letter; ui.letter.textContent = r.letter; ui.verdict.textContent = r.verdict; const line = (label, value) => { const d = el('div'); d.append(el('dt', '', label), el('dd', '', value)); return d; };
  ui.facts.replaceChildren(line('Descent', `${num(r.sinkFpm)} feet/min`), line('Bump', `${r.g.toFixed(1)} g`), line('Flare', `${r.flareS.toFixed(1)} seconds`), ...(r.bounces ? [line('Hops', String(r.bounces))] : [])); ui.tip.textContent = r.tip; left = 12;
}

// ---------- the logbook ----------
const chip = l => { const b = el('b', 'fl-chip', l); b.dataset.grade = l; b.setAttribute('aria-label', 'Landing grade ' + l); return b; }, day = at => new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const route = f => f.end === 'crash' ? f.from ? `From ${f.from} to a crash` : 'Ended in a crash' : f.end !== 'landed' ? f.from ? `From ${f.from}, not landed` : 'Not landed' : !f.from ? `Landed at ${f.to || 'open ground'}` : f.from === f.to ? `Around ${f.from}` : `${f.from} to ${f.to || 'open ground'}`;
const show = (...kids) => { ui.page.replaceChildren(...kids); ui.panel.hidden = false; ui.page.scrollTop = 0; };
const shut = () => { ui.panel.hidden = true; ui.open.focus({ preventScroll: true }); };
function contents() {
  if (cur && !cur.over) keep(); const t = totals(book), stats = el('dl', 'fl-stats'), stat = (label, value) => { const d = el('div'); d.append(el('dt', '', label), el('dd', '', value)); stats.append(d); }, row = el('div', 'mx-row'), back = button('Back to the menu', shut, 'mx-quiet'); row.append(back);
  if (!t.flights) { show(el('h2', '', 'Logbook'), el('p', '', 'Nothing here yet. Take off and fly, and your flight writes itself into this book.'), row); back.focus({ preventScroll: true }); return; }
  stat('Flights', num(t.flights)); stat('In the air', spell(t.secs)); stat('Miles', num(t.miles)); stat('Fastest', `Mach ${book.best.mach.toFixed(2)}`); stat('Highest', `${num(book.best.altFt)} feet`);
  const last = landings(book).slice(-12), marks = el('p', 'fl-marks'), all = game.places.west.ground?.meta.fields.map(f => f.name) || [], been = all.filter(n => book.fields.includes(n)), list = el('div', 'mx-list');
  marks.append(...last.map(l => chip(l.grade))); const visited = el('ul', 'fl-fields'); for (const n of all) { const li = el('li', been.includes(n) ? 'on' : '', n); if (been.includes(n)) li.setAttribute('aria-label', n + ', landed there'); visited.append(li); }
  for (const f of book.flights) { const b = button('', () => page(f), 'mx-quiet fl-flight'), l = f.landings.at(-1); b.append(el('span', '', day(f.at)), el('b', '', route(f)), l ? chip(l.grade) : el('i'), el('small', '', `${f.kind}, ${spell(f.secs)}, ${num(f.miles)} miles, Mach ${f.mach.toFixed(2)}`)); list.append(b); }
  show(el('h2', '', 'Logbook'), stats, ...(last.length ? [el('h3', '', last.length > 1 ? 'Your last landings, newest on the right' : 'Your last landing'), marks] : []), ...(all.length ? [el('h3', '', `Real airfields you have landed at: ${been.length} of ${all.length}`), visited] : []), el('h3', '', 'Flights'), list, row); back.focus({ preventScroll: true });
}
function page(f) {
  const c = el('canvas', 'fl-route'), row = el('div', 'mx-row'), back = button('Back', contents, 'mx-go'), here = game.place; c.width = 1240; c.height = 620; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Map of this flight: ' + route(f)); row.append(back);
  show(el('h2', '', route(f)), el('p', '', `${day(f.at)}. ${CRAFT[f.craft] || f.craft}, ${f.kind.toLowerCase() === 'free flight' ? 'free flight' : f.kind}.`), c, el('p', '', `Time in the air: ${spell(f.secs)}. Distance: ${num(f.miles)} miles. Fastest: Mach ${f.mach.toFixed(2)}. Highest: ${num(f.altFt)} feet.`),
    ...f.landings.map(l => { const p = el('p', 'fl-landed'); p.append(chip(l.grade), ` ${l.field || 'Open ground'}${l.runway ? `, runway ${l.runway}` : ''}: ${num(l.fpm)} feet a minute, ${l.g.toFixed(1)} g${l.bounces ? `, ${l.bounces} hop${l.bounces > 1 ? 's' : ''}` : ''}.`); return p; }), row);
  // The ground picture belongs to the country she is in now, so a flight in the other one is drawn on a plain sheet.
  if (f.place === here) { const land = createGround(game), go = () => { if (!c.isConnected) return; drawTrack(game, land, c, f); if (here === 'base' && n++ < 60) requestAnimationFrame(go); }; let n = 0; go(); } else drawTrack(game, null, c, f); back.focus({ preventScroll: true });
}

export default {
  id: 'flightlog',
  init(g) {
    game = g; const css = el('link'); css.rel = 'stylesheet'; css.href = new URL('./flightlog.css', import.meta.url).href; document.head.append(css); book = load(); watch = createWatcher(fieldAt); map = g.liveMap = createLiveMap(g);
    const card = el('section', 'fl-card'), letter = el('b'), verdict = el('strong'), facts = el('dl'), tip = el('p'); card.setAttribute('role', 'status'); card.setAttribute('aria-label', 'Landing report'); card.append(letter, verdict, facts, tip); g.hud.root.append(card);
    const over = el('div', 'mx mx-over'), panel = el('div', 'mx-panel'), page = el('section', 'mx-card fl-book'); page.setAttribute('role', 'dialog'); page.setAttribute('aria-label', 'Logbook'); panel.append(page); over.append(panel); document.body.append(over); panel.hidden = true;
    const row = el('div', 'fl-menu'), open = button('Logbook', contents); row.append(open); document.getElementById('leave').after(row); ui = { card, letter, verdict, facts, tip, panel, page, open };
    g.on('crash', () => { left = 0; if (cur && !cur.over) { cur.crashed(g.state); cur.over = true; keep(); } }); g.on('challenge', d => { challenge = KINDS[d.kind] || 'Challenge'; });
    addEventListener('pagehide', keep); document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); });
  },
  reset(s) {
    left = 0; watch.clear(); const t = game.trip?.(), same = !!cur && !cur.over && !!cur.mission && t?.flying && t.mission === cur.mission;
    if (same) { cur.jump(); map.jump(false); return; }                                       // the mission skipped ahead: still the same flight
    keep(); cur = null; map.jump(true);
  },
  step(dt, s) {
    if (s.crashed) return; if (!cur || cur.over && !s.onGround) begin(s); const t = game.trip?.();
    if (t?.flying) { cur.mission = t.mission; cur.data.kind = t.plan.name; } else if (game.guided) cur.data.kind = challenge || 'Challenge';
    cur.step(dt, s); const r = watch.step(dt, s); if (r) { cur.landed(r, s); report(r); keep(); }
    still = s.onGround && s.speed < 3 ? still + dt : 0; if (still > 1 && cur.data.end === 'landed') cur.over = true;      // the next takeoff is a new flight
  },
  update(dt, s) {
    const real = Math.min(.1, dt / game.timeScale || 0); if (left > 0) left = Math.max(0, left - real); ui.card.classList.toggle('on', left > 0); document.body.classList.toggle('fl-graded', left > 0); map.update(real, s);
  },
};
