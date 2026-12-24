// The SR-71 front cockpit. No libraries, no inline styles or scripts.
//   const cockpit = createCockpit({ parent, onAction });
//   cockpit.update(state, dtSeconds);   // once per frame
import { normalize, smooth, lamps } from './state.js';
import { DIALS, CONTROLS, FIRE, LAMPS, PANEL_H, fit } from './layout.js';
import { rounded, outline, face, glare, toggle, drawPanel, drawGlass, drawFrame, sunPatch } from './paint.js';
import { dials, text, INK, AMBER, GREEN, YELLOW } from './dials.js';

const css = (el, o) => Object.assign(el.style, o);
const el = (tag, parent, style) => { const n = document.createElement(tag); css(n, style); parent.append(n); return n; };
const PAD = 16; // room above the panel for the glare shield, in CSS pixels

const NOTES = {
  photo: 'Markings copied from a photo of the real panel.',
  part: 'Based on a photo of the real panel. Parts we could not read are our best guess.',
  game: 'Moved to the front seat for this game. The labels are ours.',
};

export function createCockpit({ parent = document.body, onAction = () => {} } = {}) {
  const root = el('div', parent, { position: 'absolute', inset: '0', overflow: 'hidden', pointerEvents: 'none', userSelect: 'none', webkitUserSelect: 'none' });
  // Four still pictures and one live one, stacked: canopy frame, sunlight on the frame, panel, needles, glass.
  const layer = (o) => el('canvas', root, { position: 'absolute', left: '0', ...o });
  const frame = layer({ top: '0' }), shine = layer({ top: '0', opacity: '0' }), still = layer({ bottom: '0' }), canvas = layer({ bottom: '0' }), cover = layer({ bottom: '0' });
  const ctx = canvas.getContext('2d'), patch = sunPatch();
  const hits = {};
  let box = fit(1, 1), ratio = 1, shown = null, latest = normalize(null), clock = 0, step = 0, lit = -1, zoomed = null, press = null, disposed = false;

  const button = (id, label, act) => {
    const b = el('button', root, { position: 'absolute', background: 'transparent', border: '0', padding: '0', margin: '0', borderRadius: '10px', pointerEvents: 'auto', touchAction: 'manipulation', cursor: 'pointer', webkitTapHighlightColor: 'transparent' });
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.addEventListener('click', (e) => {
      act();
      if (e.detail > 0) b.blur(); // a tapped button must not swallow later flight keys
    });
    hits[id] = b;
  };

  for (const id of Object.keys(DIALS)) button(id, `Look closer: ${dials[id].name}`, () => zoom(zoomed === id ? null : id));
  const send = (id, make) => () => { press = { id, until: clock + 0.18 }; onAction(make()); };
  button('gear', 'Landing gear', send('gear', () => ({ type: 'gear', down: !latest.gearDown })));
  button('chute', 'Landing parachute', send('chute', () => ({ type: 'chute', out: !latest.chuteOut })));
  button('ecm', 'Radar jammer', send('ecm', () => ({ type: 'ecm', on: !latest.threat.ecmOn })));
  button('cameraMode', 'Camera switch', send('cameraMode', () => ({ type: 'cameraMode', mode: latest.camera.mode === 'off' ? 'on' : 'off' })));
  button('shutter', 'Take photo', send('shutter', () => ({ type: 'shutter' })));

  // Close-up card, opened by tapping a dial.
  const card = el('div', root, { position: 'absolute', zIndex: '4', display: 'none', gap: '18px', alignItems: 'center', boxSizing: 'border-box', padding: '16px 18px', background: '#1b1d1e', border: '2px solid #5a5d5e', borderRadius: '14px', color: INK, pointerEvents: 'auto', font: '500 17px/1.4 Futura, "Avenir Next", "Trebuchet MS", sans-serif' });
  const big = el('canvas', card, { flex: 'none' });
  const words = el('div', card, { minWidth: '0' });
  const title = el('div', words, { fontSize: '20px', fontWeight: '700' });
  const value = el('div', words, { fontSize: '23px', color: YELLOW, margin: '2px 0 8px' });
  const help = el('div', words, {});
  const note = el('div', words, { fontSize: '14px', color: '#b5b3a8', marginTop: '8px' });
  const close = el('button', words, { font: 'inherit', minHeight: '44px', padding: '0 20px', marginTop: '10px', color: '#16181a', background: INK, border: '0', borderRadius: '8px', cursor: 'pointer' });
  close.type = 'button'; close.textContent = 'Close';
  close.addEventListener('click', () => zoom(null));

  function zoom(id) {
    const from = zoomed;
    zoomed = id;
    card.style.display = id ? 'flex' : 'none';
    if (!id) { if (from && document.activeElement === close) hits[from].focus({ preventScroll: true }); return; }
    title.textContent = dials[id].name;
    help.textContent = dials[id].help;
    note.textContent = NOTES[dials[id].source];
    paint();
  }

  function picture(cv, w, h, draw, panel) {
    cv.width = Math.round(w * ratio); cv.height = Math.round(h * ratio); css(cv, { width: `${w}px`, height: `${h}px` });
    const c = cv.getContext('2d'); if (panel) toPanel(c); else c.setTransform(ratio, 0, 0, ratio, 0, 0); draw(c);
  }
  const toPanel = (c) => c.setTransform(ratio * box.scale, 0, 0, ratio * box.scale, ratio * box.left, ratio * PAD);

  const moving = {}; // switches travel instead of jumping
  const slide = (id, to) => { const v = moving[id] ?? to; return (moving[id] = Math.abs(to - v) < 0.01 ? to : v + (to - v) * Math.min(1, step * 16)); };
  const words2 = (x, y, w, name, state, on) => { text(ctx, name, x, y - 13, 18, { max: w, color: '#dcd8ca' }); text(ctx, state, x, y + 13, 23, { max: w, weight: 700, color: on || INK }); };
  function lamp(x, y, w, h, lines, on, color, size) {
    const [hot, lit, edge] = { red: ['#ff8a6a', '#e8301f', '#a01408'], amber: ['#ffe39a', '#f5a92b', '#b56a08'], green: ['#c9ffd2', '#4fd06a', '#1d7a35'] }[color], dark = { red: '#351311', amber: '#33280f', green: '#142a18' }[color];
    rounded(ctx, x, y, w, h, 4); if (on) { const g = ctx.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w * 0.62); g.addColorStop(0, hot); g.addColorStop(0.45, lit); g.addColorStop(1, edge); ctx.fillStyle = g; } else ctx.fillStyle = dark; ctx.fill();
    ctx.fillStyle = on ? 'rgba(255,255,255,.22)' : 'rgba(255,255,255,.07)'; ctx.fillRect(x + 3, y + 2.5, w - 6, h * 0.3);
    const gap = size * 1.16; lines.forEach((l, i) => text(ctx, l, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * gap + 1, size, { weight: 700, color: on ? (color === 'red' ? '#fff' : '#140d02') : '#b5ada0', max: w - 10 }));
  }
  function drawControls(s) {
    const t = s.threat, k = s.camera, danger = t.level === 'track' || t.level === 'launch';
    { const [x, y, w, h] = CONTROLS.ecm; if (danger && !t.ecmOn) { rounded(ctx, x + 2, y + 2, w - 4, h - 4, 8); ctx.lineWidth = 5; ctx.strokeStyle = AMBER; ctx.stroke(); }
      toggle(ctx, x + 28, y + 42, slide('ecm', t.ecmOn ? 1 : 0)); words2(x + 92, y + 38, 82, 'JAMMER', t.ecmOn ? 'ON' : 'OFF', t.ecmOn && GREEN);
      if (t.ecmCharge !== null) { ctx.fillStyle = '#060707'; ctx.fillRect(x + 54, y + h - 20, 76, 9); ctx.fillStyle = t.ecmCharge > 0.25 ? GREEN : AMBER; ctx.fillRect(x + 55.5, y + h - 18.5, 73 * Math.max(0, Math.min(1, t.ecmCharge)), 6); } }
    { const [x, y, , h] = CONTROLS.gear, u = slide('gear', s.gearDown ? 0 : 1), ly = y + h - 24 - u * (h - 48); ctx.strokeStyle = '#9da19f'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x + 22, y + h / 2); ctx.lineTo(x + 22, ly); ctx.stroke(); // a clear plastic wheel on a lever, as in the photo
      const g = ctx.createRadialGradient(x + 17, ly - 6, 1, x + 22, ly, 17); g.addColorStop(0, '#fff'); g.addColorStop(0.4, s.gearDown ? '#a8e6b2' : '#cfd6d6'); g.addColorStop(1, s.gearDown ? '#2d7a40' : '#59605f'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + 22, ly, 16, 0, 7); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.stroke(); words2(x + 71, y + 38, 62, 'GEAR', s.gearDown ? 'DOWN' : 'UP', s.gearDown && GREEN);
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(x + 53 + i * 18, y + 76, 5.5, 0, 7); ctx.fillStyle = s.gearDown ? '#63ea82' : '#12261a'; ctx.fill(); } }
    { const [x, y, w] = CONTROLS.cameraMode; toggle(ctx, x + 24, y + 44, slide('camera', k.mode === 'off' ? 0 : 1)); words2(x + 76, y + 46, 60, 'CAMERA', k.mode === 'off' ? 'OFF' : k.mode === 'standby' ? 'WAIT' : 'ON', k.mode === 'on' && GREEN); void w; }
    { const [x, y, w, h] = CONTROLS.shutter, ready = k.mode === 'on' && k.inFrame, d = press && press.id === 'shutter' ? 3 : 0, g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, ready ? '#a5ffb6' : '#5a5e60'); g.addColorStop(0.5, ready ? '#4fd06a' : '#3b3e40'); g.addColorStop(1, ready ? '#219040' : '#26282a');
      rounded(ctx, x + 9 + d / 2, y + 9 + d, w - 18 - d, h - 20 - d, 8); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = ready ? '#e4ffe9' : 'rgba(220,226,226,.3)'; ctx.stroke(); ['TAKE', 'PHOTO'].forEach((l, i) => text(ctx, l, x + w / 2, y + 32 + i * 27 + d, 25, { weight: 700, color: ready ? '#07200d' : k.mode === 'on' ? INK : '#a7a9a5' })); }
    { const [x, y, w, h] = CONTROLS.chute, out = slide('chute', s.chuteOut ? 1 : 0), cy = y + h / 2 + out * 7, z = 1 + out * 0.05, m = x + w / 2; ctx.save(); ctx.translate(m, cy); ctx.scale(z, z); // the yellow T-handle
      const bar = () => { ctx.beginPath(); ctx.moveTo(-54, -9); ctx.quadraticCurveTo(-58, 0, -54, 9); ctx.quadraticCurveTo(-22, 19, 0, 19); ctx.quadraticCurveTo(22, 19, 54, 9); ctx.quadraticCurveTo(58, 0, 54, -9); ctx.quadraticCurveTo(22, -19, 0, -19); ctx.quadraticCurveTo(-22, -19, -54, -9); ctx.closePath(); };
      ctx.save(); ctx.translate(3 + out * 4, 7 + out * 6); bar(); ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fill(); ctx.restore(); const g = ctx.createLinearGradient(0, -19, 0, 19); g.addColorStop(0, '#fff0a0'); g.addColorStop(0.28, '#f0c433'); g.addColorStop(0.75, '#c3930f'); g.addColorStop(1, '#6f5106'); bar(); ctx.fillStyle = g; ctx.fill(); text(ctx, s.chuteOut ? 'CHUTE OUT' : 'CHUTE', 0, 1.5, 21, { weight: 700, color: '#221a04', max: 96 }); ctx.restore(); }
  }

  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function paint() {
    const s = shown || latest;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    toPanel(ctx);
    // With the sun behind, light comes over the pilot's shoulders onto the panel. With the sun ahead, the glare shield shades it.
    const sun = latest.sunRelDeg === null ? null : latest.sunRelDeg * Math.PI / 180, back = sun === null ? 0 : Math.max(0, -Math.cos(sun)), shineNow = sun === null ? 0 : Math.round((0.2 + 0.8 * Math.abs(Math.sin(sun))) * 20) / 20;
    if (back > 0.04) { ctx.save(); outline(ctx, box); ctx.clip(); ctx.globalAlpha = 0.24 * back; ctx.drawImage(patch, 120 - Math.sin(sun) * 900, 0, 1360, PANEL_H + box.apron / box.scale); ctx.restore(); }
    if (shineNow !== lit) { lit = shineNow; shine.style.opacity = lit; }
    for (const [id, [x, y, r]] of Object.entries(DIALS)) {
      ctx.save(); ctx.translate(x, y); ctx.scale(r / 100, r / 100); dials[id].live(ctx, s, clock); ctx.restore();
    }
    const blink = calm || Math.floor(clock * 2.5) % 2 === 0; // under 3 flashes a second
    FIRE.forEach(([x, y, w, h], i) => lamp(x, y, w, h, [`${i ? 'R' : 'L'} FIRE`], s.engines[i].fire, 'red', 17));
    const [lx, ly, lw, lh] = LAMPS;
    lamps(s).forEach((l, i) => lamp(lx + (i % 3) * (lw / 3) + 3, ly + (i > 2 ? lh / 2 : 0) + 2, lw / 3 - 6, lh / 2 - 4, l.text, l.on && (!l.flash || blink), l.color, 17));
    drawControls(s);

    if (zoomed) {
      const d = dials[zoomed], c = big.getContext('2d'), side = big.width;
      c.setTransform(side / 212, 0, 0, side / 212, side / 2, side / 2);
      c.clearRect(-106, -106, 212, 212);
      face(c, 100, d); d.live(c, s, clock); glare(c, 100, d);
      const v = d.value(latest);
      if (value.textContent !== v) value.textContent = v;
    }
  }

  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    if (!w || !h) return;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    box = fit(w, h);
    const put = (id, x, y, bw, bh) => css(hits[id], { left: `${box.left + x * box.scale}px`, top: `${box.top + y * box.scale}px`, width: `${bw * box.scale}px`, height: `${bh * box.scale}px` });
    for (const [id, [x, y, r]] of Object.entries(DIALS)) put(id, x - r, y - r, r * 2, r * 2);
    for (const [id, r] of Object.entries(CONTROLS)) put(id, ...r);
    // The card sits over the windshield and never covers the panel.
    const cw = Math.min(620, w - 24), dial = Math.min(230, cw * 0.38, box.top - 50);
    css(card, { left: `${(w - cw) / 2}px`, width: `${cw}px`, bottom: `${box.height + 10}px`, maxHeight: `${Math.max(150, box.top - 20)}px`, overflow: 'auto' });
    big.width = big.height = Math.round(dial * ratio);
    css(big, { width: `${dial}px`, height: `${dial}px` });
    const tall = box.top + 240 * box.scale;
    picture(frame, w, tall, (c) => drawFrame(c, box, false)); picture(shine, w, tall, (c) => drawFrame(c, box, true));
    picture(still, w, box.height + PAD, (c) => drawPanel(c, box, dials), true); picture(canvas, w, box.height + PAD, () => {}, true); picture(cover, w, box.height + PAD, (c) => drawGlass(c, dials), true); paint();
  }

  const watcher = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  if (watcher) watcher.observe(root);
  resize();

  return {
    element: root,
    update(state, dt = 1 / 60) {
      if (disposed) return;
      clock += dt; step = dt;
      if (press && clock > press.until) press = null;
      latest = normalize(state);
      shown = smooth(shown, latest, dt);
      paint();
    },
    resize,
    closeUp: zoom,
    // The clear view above the panel, in CSS pixels, for placing the horizon and flight controls.
    windshield: () => ({ left: 0, top: 0, width: box.width, height: box.top }),
    dispose() { disposed = true; if (watcher) watcher.disconnect(); root.remove(); },
  };
}
