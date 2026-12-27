// The live map: small in the corner, or filling the screen behind the stick and the power while she keeps flying.
import { ground, steer } from '../mission/map.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const set = (e, t) => { if (e.textContent !== t) e.textContent = t; }, set2 = (e, k, v) => { if (e[k] !== v) e[k] = v; };
const NEAREST = 5000, FARTHEST = 1280000, AMBER = '#ffd27a', GREEN = '#9fe3b4', ORANGE = '#f26a21', RED = '#ff5747', EDGE = '#0d1116';
const JET = [[0, -17], [4, -2], [9.5, 9], [0, 6]], BOMBER = [[0, -15], [2.5, -10], [2.5, -4.5], [19, 7], [19, 10], [2.5, 3], [2, 11], [7, 15.5], [7, 17.5], [0, 15.5]];

/** A dark picture of the ground, a bit larger than the view, made again when the view leaves it. */
export function createGround(game) {
  let done = null, making = null;
  function start(x, z, half) {
    const real = game.places[game.place]?.ground, c = el('canvas'), n = real ? 1024 : 320; c.width = c.height = n; const k = c.getContext('2d', { willReadFrequently: false }), t = { c, x, z, half, place: game.place, row: 0, n, k };
    if (!real) { t.H = new Float32Array((n + 1) ** 2); t.d = k.createImageData(n, n); making = t; return; }
    const L = real.meta.levels; k.imageSmoothingQuality = 'high'; k.fillStyle = '#1a2229'; k.fillRect(0, 0, n, n);
    for (const [q, i] of [['d', 3], ['c', 2], ['b', 1]]) { const h = L[q].half; if (Math.abs(x) - half > h || Math.abs(z) - half > h) continue; const m = n / 2 / half; k.drawImage(real.colours[i].image, (-h - x + half) * m, (-h - z + half) * m, 2 * h * m, 2 * h * m); }
    finish(t);
  }
  /** The made-up country has no picture, so it is worked out from its heights, a few rows at a time. */
  function work() {
    const t = making, { n, H } = t, cell = t.half * 2 / n, until = performance.now() + 6;
    while (t.row <= n && performance.now() < until) { for (let i = 0; i <= n; i++) H[t.row * (n + 1) + i] = game.terrain.baseHeightAt(t.x - t.half + i * cell, t.z - t.half + t.row * cell); t.row++; }
    if (t.row <= n) return;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, h = H[a], slope = h > 0 ? (H[a + 1] - h + H[a + n + 1] - h) / cell : 0, light = Math.max(.55, Math.min(1.45, 1 + slope * 2)), g = ground(h, t.z - t.half + j * cell), o = (j * n + i) * 4; for (let q = 0; q < 3; q++) t.d.data[o + q] = g[q] * light; t.d.data[o + 3] = 255; }
    t.k.putImageData(t.d, 0, 0); finish(t);
  }
  function finish(t) { const { k, n } = t; k.globalCompositeOperation = 'saturation'; k.fillStyle = 'rgba(128,128,128,.25)'; k.fillRect(0, 0, n, n); k.globalCompositeOperation = 'multiply'; k.fillStyle = '#7f95a8'; k.fillRect(0, 0, n, n); k.globalCompositeOperation = 'source-over'; t.H = t.d = null; done = t; making = null; }
  const fits = (t, x, z, reach) => t && t.place === game.place && Math.max(Math.abs(x - t.x), Math.abs(z - t.z)) + reach <= t.half * 1.001 && t.half < reach * 2.9;
  return { draw(k, x, z, half, w, h) {                 // half: metres from the middle to the nearer edge
    const m = Math.min(w, h) / 2 / half, reach = Math.max(w, h) / 2 / m; if (!fits(done, x, z, reach) && !fits(making, x, z, reach)) start(x, z, reach * 1.45); if (making) work();
    k.fillStyle = '#151c22'; k.fillRect(0, 0, w, h); if (!done || done.place !== game.place) return; k.imageSmoothingQuality = 'high'; k.drawImage(done.c, w / 2 + (done.x - done.half - x) * m, h / 2 + (done.z - done.half - z) * m, done.half * 2 * m, done.half * 2 * m);
  } };
}

/** Everything on the map besides the ground. `next` lists the stops still ahead, in order. */
export function chart(game) {
  const trip = game.trip?.(), west = game.places.west, out = { stops: [], next: [], radars: [], places: [], missiles: [], river: null, tanker: null };
  if (game.place === 'west') out.places = west.places || [];
  if (!trip?.flying) { const g = game.place === 'west' ? west.goal?.() : { name: 'Runway', x: 0, z: 0, kind: 'field' }; if (g) out.next = [g]; if (game.place !== 'west') out.places = out.next; out.tanker = trip?.tanker || null; return out; }
  const { mission, plan } = trip, s = mission.state, home = { name: 'Runway', x: 0, z: 0, kind: 'field' }, at = Math.max(0, plan.sites.findIndex(t => t.name === s.camera.targetName)), back = s.phase === 'exit' || s.phase === 'landing';
  out.stops = plan.sites.map(t => ({ name: t.name, x: t.x, z: t.z, done: !!(s.bomb?.runs[t.id] || s.photos?.[t.id]) })); out.next = back ? [home] : [...(plan.gate && ['takeoff', 'climb'].includes(s.phase) ? [plan.gate] : []), ...out.stops.slice(at).filter(t => !t.done), home];
  out.radars = plan.radars; out.missiles = mission.defences.missiles; out.tanker = trip.tanker; out.river = plan.map?.river || null; out.places = [home, ...(plan.map?.labels || []).map(l => ({ ...l, kind: 'label' })), ...out.places.filter(p => (p.kind !== 'field' || p.x * p.x + p.z * p.z > 1e8) && !plan.map?.labels?.some(l => l.name === p.name))]; return out;
}

function pen(k, w, h, x, z, half) {
  const m = Math.min(w, h) / 2 / half, at = p => [w / 2 + (p.x - x) * m, h / 2 + (p.z - z) * m], words = [], taken = [], clash = r => taken.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
  return { at, m, taken, seen: ([a, b], out = 0) => a > -out && a < w + out && b > -out && b < h + out,
    line(pts, width, style, dash = []) { k.lineWidth = width; k.strokeStyle = style; k.setLineDash(dash); k.lineJoin = k.lineCap = 'round'; k.beginPath(); let up = true; for (const p of pts) { if (!p) { up = true; continue; } k[up ? 'moveTo' : 'lineTo'](...at(p)); up = false; } k.stroke(); k.setLineDash([]); },
    shape(pts, [a, b], turn, fill, edge, width) { k.save(); k.translate(a, b); k.rotate(turn); k.beginPath(); [...pts, ...pts.slice(1, -1).reverse().map(([p, q]) => [-p, q])].forEach((p, i) => k[i ? 'lineTo' : 'moveTo'](...p)); k.closePath(); k.lineJoin = 'round'; k.lineWidth = width; k.strokeStyle = edge; k.stroke(); k.fillStyle = fill; k.fill(); k.restore(); },
    keep([a, b], r) { taken.push([a - r, b - r, a + r, b + r]); }, word(text, p, rank, colour = '#e8edf0', size = 15) { words.push({ text, p, rank, colour, size }); },
    // Names go on last, the important ones first, each in the first free spot beside its mark. Where it is crowded, some are left out.
    write() { for (const { text, p: [px, py], colour, size } of words.sort((a, b) => a.rank - b.rank)) { k.font = `600 ${size}px system-ui, sans-serif`; const l = k.measureText(text).width, r = [[13, 5], [-13 - l, 5], [-l / 2, -14], [-l / 2, 24]].map(([a, b]) => [px + a - 3, py + b - size, px + a + l + 3, py + b + 4]).find(q => q[0] > 4 && q[2] < w - 4 && q[1] > 4 && q[3] < h - 4 && !clash(q)); if (!r) continue; taken.push(r); k.lineWidth = 4; k.lineJoin = 'round'; k.strokeStyle = 'rgba(10,14,18,.85)'; k.strokeText(text, r[0] + 3, r[3] - 4); k.fillStyle = colour; k.fillText(text, r[0] + 3, r[3] - 4); } } };
}
/** Draws the route of a finished flight, for the logbook. */
export function drawTrack(game, land, canvas, f) {
  const pts = f.track.map(p => p && { x: p[0] * 100, z: p[1] * 100 }), real = pts.filter(Boolean), k = canvas.getContext('2d'), w = canvas.width / 2, h = canvas.height / 2; if (!real.length) return; k.setTransform(2, 0, 0, 2, 0, 0);
  const xs = real.map(p => p.x), zs = real.map(p => p.z), x = (Math.min(...xs) + Math.max(...xs)) / 2, z = (Math.min(...zs) + Math.max(...zs)) / 2, half = Math.max((Math.max(...zs) - Math.min(...zs)) / 2 * Math.min(w, h) / h, (Math.max(...xs) - Math.min(...xs)) / 2 * Math.min(w, h) / w, 5000) * 1.25;
  if (land) land.draw(k, x, z, half, w, h); else { k.fillStyle = '#151c22'; k.fillRect(0, 0, w, h); }
  const p = pen(k, w, h, x, z, half); p.line(pts, 6, 'rgba(10,14,18,.7)'); p.line(pts, 3, '#fff'); for (const [q, text, colour] of [[real[0], f.from || 'Start', '#fff'], [real.at(-1), f.end === 'landed' ? f.to || 'Landed' : f.end === 'crash' ? 'Crashed' : 'End', f.end === 'landed' ? GREEN : f.end === 'crash' ? RED : AMBER]]) { const c = p.at(q); k.fillStyle = colour; k.strokeStyle = EDGE; k.lineWidth = 2; k.beginPath(); k.arc(...c, 6, 0, 7); k.fill(); k.stroke(); p.keep(c, 8); if (text !== f.from || q === real[0]) p.word(text, c, 0, colour); } p.write();
}

export function createLiveMap(game) {
  const small = el('button', 'fl-mini'), smallCanvas = el('canvas'), big = el('section', 'fl-map'), canvas = el('canvas'), bar = el('div', 'fl-zoom'), card = el('div', 'fl-next'), name = el('b'), far = el('span'), turn = el('span'), go = el('button', 'fl-go', 'Fly there'), lines = el('p', 'fl-lines', 'White line: where you have been. Blue line: the next minute.'), credit = el('p', 'fl-credit', 'Map: ESA WorldCover, Copernicus Sentinel, © OpenStreetMap contributors');
  const press = (label, text, fn) => { const b = el('button', '', text); b.type = 'button'; b.setAttribute('aria-label', label); b.addEventListener('click', fn); bar.append(b); return b; };
  let open = false, half = 10000, follow = true, mine = false, cx = 0, cz = 0, trail = [], gap = 250, smallAge = 9, bigAge = 9, picked = null, before = null; const lands = [createGround(game), createGround(game)];
  small.type = 'button'; small.setAttribute('aria-label', 'Open the live map'); small.append(smallCanvas); small.hidden = big.hidden = true; big.setAttribute('aria-label', 'Live map'); canvas.setAttribute('aria-hidden', 'true'); go.type = 'button';
  const zoomBy = f => { mine = true; half = Math.min(FARTHEST, Math.max(NEAREST / 2, half * f)); bigAge = 9; };
  press('Zoom in', '+', () => zoomBy(0.5)); press('Zoom out', '−', () => zoomBy(2)); const whole = press('Show the whole trip', 'Trip', fit), me = press('Center on the jet', 'Me', () => { follow = true; mine = false; picked = null; bigAge = 9; }), places = press('List of places', 'Places', () => game.places.west.choose());
  card.append(name, far, turn, go, lines); big.append(canvas, bar, card, credit); game.hud.root.prepend(small, big);
  small.addEventListener('click', () => show()); go.addEventListener('click', () => { game.places.west.setGoal(picked); picked = null; });
  const button = game.controls.addButton({ id: 'map', label: 'Map', onPress: () => open ? shut() : show() }); button.setVisible(false); game.controls.onKey('m', () => { if (!game.paused) open ? shut() : show(); });
  const ready = () => !game.stage && !game.state.crashed && !game.guided && !document.body.classList.contains('mx-boom') && !['sight', 'strike', 'boom'].includes(game.view) && (game.place !== 'west' || !!game.places.west.ground);

  function show() { if (open || !ready()) return; open = true; follow = true; mine = false; picked = null; bigAge = 9; before = game.view === 'cockpit' ? 'cockpit' : null; if (before) game.setView('chase'); big.hidden = false; document.body.classList.add('fl-open'); }
  function shut() { if (!open) return; open = false; big.hidden = true; document.body.classList.remove('fl-open'); if (before && game.view === 'chase') game.setView(before); before = null; }
  game.on('pullup', shut); game.on('crash', shut);     // she needs to see outside
  /** The jet and every stop still ahead, in the part of the screen that no button or card covers. */
  function fit() {
    const all = [...chart(game).next, game.state], xs = all.map(p => p.x), zs = all.map(p => p.z), w = canvas.clientWidth, h = canvas.clientHeight, n = Math.min(w, h) / 2, wide = w > 700, l = 130, r = w - (wide ? 290 : 40), t = wide ? Math.min(100, h * .2) : 340, b = h - Math.min(230, h * .3);
    half = Math.min(FARTHEST, Math.max(9000, (Math.max(...xs) - Math.min(...xs)) / (r - l) * n, (Math.max(...zs) - Math.min(...zs)) / (b - t) * n)); const m = n / half;
    cx = (Math.min(...xs) + Math.max(...xs)) / 2 + (w / 2 - (l + r) / 2) / m; cz = (Math.min(...zs) + Math.max(...zs)) / 2 + (h / 2 - (t + b) / 2) / m; follow = false; mine = true; bigAge = 9;
  }

  // ---------- fingers on the big map: drag to look around, pinch to zoom, tap a place ----------
  const fingers = new Map(); let moved = 0, spread = 0;
  canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); if (!fingers.size) moved = 0; fingers.set(e.pointerId, [e.clientX, e.clientY]); spread = 0; });
  canvas.addEventListener('pointermove', e => {
    const p = fingers.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1], m = Math.min(canvas.clientWidth, canvas.clientHeight) / 2 / half; p[0] = e.clientX; p[1] = e.clientY; moved += Math.hypot(dx, dy); if (moved < 8) return;
    if (fingers.size === 1) { follow = false; cx -= dx / m; cz -= dy / m; } else { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (spread) zoomBy(spread / Math.max(20, d)); spread = d; } bigAge = 9;
  });
  const lift = e => { const one = fingers.size === 1; if (!fingers.delete(e.pointerId)) return; spread = 0; if (e.type === 'pointerup' && one && moved < 8) tap(e.clientX, e.clientY); }; for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, lift);
  /** Where a place is on the screen. */
  const where = q => { const r = canvas.getBoundingClientRect(), m = Math.min(r.width, r.height) / 2 / half; return [r.left + r.width / 2 + (q.x - cx) * m, r.top + r.height / 2 + (q.z - cz) * m]; };
  function tap(px, py) {
    picked = null; bigAge = 9; if (game.place !== 'west' || game.trip?.().flying) return; let best = 34;
    for (const q of game.places.west.places) { const [a, b] = where(q), d = Math.hypot(a - px, b - py); if (d < best) { best = d; picked = q; } }
  }

  function draw(c, land, detail, x, z, r) {
    const w = c.clientWidth, h = c.clientHeight, ratio = Math.min(devicePixelRatio || 1, detail ? 1.5 : 2); if (!w || !h) return; if (c.width !== Math.round(w * ratio) || c.height !== Math.round(h * ratio)) { c.width = Math.round(w * ratio); c.height = Math.round(h * ratio); }
    const k = c.getContext('2d'), s = game.state, info = chart(game); k.setTransform(ratio, 0, 0, ratio, 0, 0); land.draw(k, x, z, r, w, h); const p = pen(k, w, h, x, z, r), z1 = detail ? 1 : .72;
    if (info.river) p.line(info.river.map(([a, b]) => ({ x: a, z: b })), Math.max(1.5, 1300 * p.m), '#3f5f70');
    if (info.next.length) p.line([s, ...info.next], 2.5 * z1, AMBER, [8, 7]); p.line([...trail, s], 2.5 * z1, 'rgba(255,255,255,.9)');
    const jet = p.at(s), aims = new Set(info.next.map(q => q.name)); p.keep(jet, 20);
    for (const q of info.radars) { const a = p.at(q); if (p.seen(a)) p.shape([[0, -8], [8, 6], [0, 6]], a, 0, RED, EDGE, 2); if (detail && p.seen(a)) { p.keep(a, 9); p.word('Missiles', a, 3, '#ffb3aa'); } }
    for (const q of info.places) { const a = p.at(q), aim = aims.has(q.name) || q === picked; if (!p.seen(a)) continue; if (q.kind === 'field') { k.fillStyle = aim ? AMBER : ORANGE; k.strokeStyle = EDGE; k.lineWidth = 2; k.fillRect(a[0] - 5 * z1, a[1] - 5 * z1, 10 * z1, 10 * z1); k.strokeRect(a[0] - 5 * z1, a[1] - 5 * z1, 10 * z1, 10 * z1); } else if (q.kind !== 'label' && (detail || aim)) { k.fillStyle = aim ? AMBER : '#cfd8dd'; k.beginPath(); k.arc(...a, aim ? 5 : 3, 0, 7); k.fill(); } if (!detail) continue; p.keep(a, 5); p.word(q.name, a, aim ? 1 : q.kind === 'field' ? 2 : 4, aim ? AMBER : '#e8edf0', aim || q.kind === 'field' ? 15 : 14); }
    for (const q of [...info.stops, ...info.next.filter(n => !n.kind && !info.stops.some(t => t.name === n.name))]) { const a = p.at(q); if (!p.seen(a)) continue; k.save(); k.translate(...a); k.rotate(Math.PI / 4); k.strokeStyle = EDGE; k.lineWidth = 6 * z1; k.strokeRect(-6 * z1, -6 * z1, 12 * z1, 12 * z1); k.strokeStyle = q.done ? GREEN : AMBER; k.lineWidth = 3 * z1; k.strokeRect(-6 * z1, -6 * z1, 12 * z1, 12 * z1); k.restore(); if (detail) { p.keep(a, 9); p.word(q.done ? `${q.name}, done` : q.name, a, 1, q.done ? GREEN : AMBER); } }
    if (info.tanker) { const a = p.at(info.tanker); if (Math.hypot(a[0] - jet[0], a[1] - jet[1]) > 24) { p.shape(BOMBER, a, (info.tanker.headingDeg || 0) * Math.PI / 180, '#c9d6de', EDGE, 3); if (detail) p.word('Tanker', a, 1); } }
    for (const q of info.missiles) { const a = p.at(q); k.fillStyle = RED; k.strokeStyle = '#fff'; k.lineWidth = 2; k.beginPath(); k.arc(...a, 5, 0, 7); k.fill(); k.stroke(); if (detail) p.word('Missile', a, 0, '#ffb3aa'); }
    if (!s.onGround) { const reach = s.speed * 60; p.line([s, { x: s.x + Math.sin(s.headingRad) * reach, z: s.z - Math.cos(s.headingRad) * reach }], 2 * z1, '#8fd0ff'); }
    k.save(); k.scale(1, 1); const size = detail ? 1.25 : .85; p.shape((game.craft === 'sr-71' ? JET : BOMBER).map(([a, b]) => [a * size, b * size]), jet, s.headingRad, '#0d0e10', '#fff', 4 * size); k.restore();
    if (detail) { p.taken.push(...covered(c), scale(k, c, p.m)); p.write(); }
  }
  /** Where buttons and cards lie over the map, so that no name hides behind them. */
  const covered = c => { const o = c.getBoundingClientRect(); return [...document.querySelectorAll('.fl-next, .fl-zoom, #stick, #throttle, #actions button, .ra.on, #dials, #message.on')].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => [r.left - o.left, r.top - o.top, r.right - o.left, r.bottom - o.top]); };
  /** How far is far: a bar of a round number of miles. */
  function scale(k, c, m) { const mile = m * 1609.344, n = [0.5, 1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].findLast(v => v * mile < 130) || 0.5, o = c.getBoundingClientRect(), z = bar.getBoundingClientRect(), x = z.left - o.left + 1, y = z.bottom - o.top + 34; k.strokeStyle = '#fff'; k.lineWidth = 2; k.beginPath(); k.moveTo(x, y - 6); k.lineTo(x, y); k.lineTo(x + n * mile, y); k.lineTo(x + n * mile, y - 6); k.stroke(); k.font = '600 13px system-ui, sans-serif'; k.fillStyle = '#fff'; k.fillText(`${n} mile${n === 1 ? '' : 's'}`, x + 4, y - 7); return [x, y - 24, x + 130, y + 4]; }
  function words() {
    const s = game.state, info = chart(game), to = picked || info.next[0], free = game.place === 'west' && !game.trip?.().flying; set2(go, 'hidden', !picked || picked === info.next[0]); set2(places, 'hidden', !free); set2(whole, 'hidden', !info.next.length); set2(me, 'hidden', follow && !mine);
    set2(credit, 'hidden', game.place !== 'west');
    if (!to) { set(name, 'Where to?'); set(far, 'Tap a place on the map.'); set(turn, ''); return; } const t = steer(s, to), mins = t.miles / Math.max(60, s.speed * 2.23694) * 60;
    set(name, to.name); set(far, `${t.miles < 10 ? t.miles.toFixed(1) : Math.round(t.miles).toLocaleString('en-US')} miles ${t.compass}${s.speed > 60 && !s.onGround ? `, ${mins < 1.5 ? 'about a minute' : `about ${Math.round(mins)} minutes`}` : ''}`); set(turn, s.onGround ? (t.miles < 3 ? 'You are here.' : 'Take off, then turn that way.') : t.turn);
  }
  return { get open() { return open; }, where, show, shut, toggle: () => open ? shut() : show(), jump(lost) { if (lost) trail = []; else if (trail.length && trail.at(-1)) trail.push(null); if (lost) shut(); }, lands,
    update(real, s) {
      const on = ready() && !game.paused; if (!on && open && !game.paused) shut(); button.setVisible(ready()); button.setActive(open); set2(small, 'hidden', !on || open || game.view === 'cockpit'); if (!on) return;
      const l = trail.findLast(Boolean); if (!trail.at(-1) || !l || Math.hypot(l.x - s.x, l.z - s.z) > gap) { trail.push({ x: s.x, z: s.z }); if (trail.length > 600) { gap *= 2; trail = trail.filter((q, i) => !q || i % 2 === 0); } }
      // The faster she goes, the more the map shows: about three minutes ahead, changing in steps.
      if (!mine) { const want = Math.min(320000, Math.max(NEAREST * 2, s.speed * 180)); if (want > half * 1.15 || want < half * 0.42) half = NEAREST * 2 ** Math.ceil(Math.log2(want / NEAREST)); if (half > 320000) half = 320000; }
      if (open) { if (follow) { cx = s.x; cz = s.z; } if ((bigAge += real) > .09) { bigAge = 0; words(); draw(canvas, lands[0], true, cx, cz, half); } }
      else if (!small.hidden && (smallAge += real) > .22) { smallAge = 0; draw(smallCanvas, lands[1], false, s.x, s.z, half); }
    } };
}
