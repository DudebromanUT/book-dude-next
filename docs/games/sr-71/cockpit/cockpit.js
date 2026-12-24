// The SR-71 front cockpit. No libraries, no inline styles or scripts.
//   const cockpit = createCockpit({ parent, onAction });
//   cockpit.update(state, dtSeconds);   // once per frame
import { normalize, smooth, lamps } from './state.js';
import { DIALS, CONTROLS, FIRE, LAMPS, PANEL_W, PANEL_H, fit } from './layout.js';
import { dials, text, INK, RED, AMBER, GREEN, YELLOW } from './dials.js';

const css = (el, o) => Object.assign(el.style, o);
const el = (tag, parent, style) => { const n = document.createElement(tag); css(n, style); parent.append(n); return n; };
function rounded(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

const NOTES = {
  photo: 'Markings copied from a photo of the real panel.',
  part: 'Based on a photo of the real panel. Parts we could not read are our best guess.',
  game: 'Moved to the front seat for this game. The labels are ours.',
};

export function createCockpit({ parent = document.body, onAction = () => {} } = {}) {
  const root = el('div', parent, { position: 'absolute', inset: '0', overflow: 'hidden', pointerEvents: 'none', userSelect: 'none', webkitUserSelect: 'none' });
  const canvas = el('canvas', root, { position: 'absolute', left: '0', bottom: '0' });
  const frame = document.createElement('canvas');
  css(frame, { position: 'absolute', left: '0', top: '0' });
  root.prepend(frame);
  const ctx = canvas.getContext('2d');
  const still = document.createElement('canvas');
  const hits = {};
  let box = fit(1, 1), ratio = 1, shown = null, latest = normalize(null), clock = 0, zoomed = null, press = null, disposed = false;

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
  const card = el('div', root, { position: 'absolute', display: 'none', gap: '18px', alignItems: 'center', boxSizing: 'border-box', padding: '16px 18px', background: '#1b1d1e', border: '2px solid #5a5d5e', borderRadius: '14px', color: INK, pointerEvents: 'auto', font: '500 17px/1.4 Futura, "Avenir Next", "Trebuchet MS", sans-serif' });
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

  // Panel outline: a peak over the centre dials falling away to each side.
  function outline(c, over) {
    const x0 = -box.left / box.scale - 10, x1 = PANEL_W - x0;
    c.beginPath(); c.moveTo(x0, PANEL_H + 10 + box.apron / box.scale); c.lineTo(x0, 236 - over);
    c.lineTo(0, 226 - over);
    c.bezierCurveTo(170, 150 - over, 300, 62 - over, 420, 38 - over);
    c.bezierCurveTo(520, 22 - over, 640, 16 - over, 800, 16 - over);
    c.bezierCurveTo(960, 16 - over, 1080, 22 - over, 1180, 38 - over);
    c.bezierCurveTo(1300, 62 - over, 1430, 150 - over, PANEL_W, 226 - over);
    c.lineTo(x1, 236 - over); c.lineTo(x1, PANEL_H + 10 + box.apron / box.scale); c.closePath();
  }

  function mount(c, id) {
    const [x, y, r] = DIALS[id], d = dials[id], b = r + (r > 90 ? 13 : 7);
    c.save(); c.translate(x, y);
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 8; c.shadowOffsetY = 3;
    rounded(c, -b, -b, b * 2, b * 2, r > 90 || d.square ? 14 : b * 0.55);
    c.fillStyle = '#303335'; c.fill();
    c.shadowColor = 'transparent';
    c.lineWidth = 1.5; c.strokeStyle = '#47494a'; c.stroke();
    if (r > 90) for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) screw(c, sx * (b - 11), sy * (b - 11));
    glass(c, r, d); c.restore();
  }
  function screw(c, x, y) {
    c.beginPath(); c.arc(x, y, 5.5, 0, 7); c.fillStyle = '#141516'; c.fill();
    c.strokeStyle = '#5c5f60'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(x - 3.5, y - 2); c.lineTo(x + 3.5, y + 2); c.stroke();
  }
  function glass(c, r, d) {
    if (d.square) rounded(c, -r, -r, r * 2, r * 2, 9); else { c.beginPath(); c.arc(0, 0, r, 0, 7); }
    c.fillStyle = '#0e0f10'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#050505'; c.stroke();
    c.save(); c.scale(r / 100, r / 100); d.face(c); c.restore();
    // the bezel shades the top of the glass
    const sh = c.createLinearGradient(0, -r, 0, r);
    sh.addColorStop(0, 'rgba(0,0,0,.55)'); sh.addColorStop(0.16, 'rgba(0,0,0,0)'); sh.addColorStop(0.9, 'rgba(255,255,255,0)'); sh.addColorStop(1, 'rgba(255,255,255,.07)');
    if (d.square) rounded(c, -r, -r, r * 2, r * 2, 9); else { c.beginPath(); c.arc(0, 0, r, 0, 7); }
    c.fillStyle = sh; c.fill();
  }

  // The V-shaped canopy frame, behind the panel.
  function drawFrame() {
    const w = box.width, h = box.top + 240 * box.scale, m = w / 2, k = ratio;
    frame.width = Math.round(w * k); frame.height = Math.round(h * k);
    css(frame, { width: `${w}px`, height: `${h}px` });
    const c = frame.getContext('2d'); c.scale(k, k);
    for (const sx of [-1, 1]) {
      c.save(); c.translate(m, 0); c.scale(sx, 1);
      const foot = Math.min(m, 800 * box.scale), top = foot * 0.2, t = Math.max(16, w * 0.034);
      c.beginPath(); c.moveTo(top, -2); c.lineTo(foot * 0.93, h); c.lineTo(foot * 0.93 + t * 1.8, h); c.lineTo(top + t, -2); c.closePath();
      const g = c.createLinearGradient(foot * 0.5, h * 0.4, foot * 0.5 + t * 1.3, h * 0.4 - t * 0.5);
      g.addColorStop(0, '#0b0d0f'); g.addColorStop(0.3, '#23282c'); g.addColorStop(0.65, '#30363b'); g.addColorStop(1, '#0e1113');
      c.fillStyle = g; c.fill(); c.lineWidth = 2; c.strokeStyle = '#07090a'; c.stroke();
      c.beginPath(); c.moveTo(0, -2); c.lineTo(top + t, -2); c.lineTo(top + t * 0.8, 9); c.lineTo(0, 14); c.closePath(); c.fillStyle = '#121517'; c.fill();
      c.restore();
    }
  }

  function drawStill() {
    still.width = canvas.width; still.height = canvas.height;
    const c = still.getContext('2d');
    c.setTransform(ratio * box.scale, 0, 0, ratio * box.scale, ratio * box.left, 0);
    outline(c, 14); c.fillStyle = '#08090a'; c.fill();
    outline(c, 0);
    const g = c.createLinearGradient(0, 0, 0, PANEL_H);
    g.addColorStop(0, '#1c1e1f'); g.addColorStop(0.35, '#2a2c2d'); g.addColorStop(1, '#212324');
    c.fillStyle = g; c.fill();
    c.save(); c.clip(); // fine speckle, so the painted metal does not look like flat plastic
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.16)'; c.fillRect(rnd() * PANEL_W, rnd() * PANEL_H, 1.7, 1.7); }
    c.restore();
    c.strokeStyle = '#111213'; c.lineWidth = 3;
    for (const x of [434, 1168]) { c.beginPath(); c.moveTo(x, 44); c.lineTo(x, 526); c.stroke(); }
    for (const id of Object.keys(DIALS)) mount(c, id);
    text(c, 'MISSILE WARNING', 145, 407, 14, { max: 180 });
  }

  function key(id, lines, o = {}) {
    const [x, y, w, h] = CONTROLS[id];
    const down = press && press.id === id;
    ctx.save(); ctx.translate(0, down ? 2 : 0);
    rounded(ctx, x, y, w, h, 10);
    ctx.fillStyle = o.fill || '#3a3d3f'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = o.edge || '#606365'; ctx.stroke();
    const ys = lines.length === 1 ? [h / 2] : [h * 0.33, h * 0.69];
    lines.forEach((l, i) => text(ctx, l, x + w / 2, y + ys[i], i ? 24 : o.size || 21, { color: o.ink || INK, max: w - 14 }));
    ctx.restore();
  }

  function lamp(x, y, w, h, lines, on, color, size) {
    const lit = { red: '#ec3a28', amber: AMBER, green: '#58c76a' }[color];
    const dark = { red: '#3a1310', amber: '#372a11', green: '#142e19' }[color];
    rounded(ctx, x, y, w, h, 5); ctx.fillStyle = on ? lit : dark; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#0a0a0a'; ctx.stroke();
    const step = size * 1.2;
    lines.forEach((l, i) => text(ctx, l, x + w / 2, y + h / 2 + (i - (lines.length - 1) / 2) * step, size, { color: on ? (color === 'red' ? '#fff' : '#111') : '#a39c90', max: w - 10 }));
  }

  const calm = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function paint() {
    const s = shown || latest;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(still, 0, 0);
    ctx.setTransform(ratio * box.scale, 0, 0, ratio * box.scale, ratio * box.left, 0);
    for (const [id, [x, y, r]] of Object.entries(DIALS)) {
      ctx.save(); ctx.translate(x, y); ctx.scale(r / 100, r / 100); dials[id].live(ctx, s, clock); ctx.restore();
    }
    const blink = calm || Math.floor(clock * 2.5) % 2 === 0; // under 3 flashes a second
    FIRE.forEach(([x, y, w, h], i) => lamp(x, y, w, h, [`${i ? 'R' : 'L'} FIRE`], s.engines[i].fire, 'red', 16));
    const [lx, ly, lw, lh] = LAMPS;
    lamps(s).forEach((l, i) => lamp(lx + (i % 3) * (lw / 3) + 3, ly + (i > 2 ? lh / 2 : 0) + 2, lw / 3 - 6, lh / 2 - 4, l.text, l.on && (!l.flash || blink), l.color, 16));

    const t = s.threat, k = s.camera;
    key('ecm', ['JAMMER', t.ecmOn ? 'ON' : 'OFF'], t.ecmOn ? { fill: '#2f7a43', edge: GREEN } : t.level === 'track' || t.level === 'launch' ? { fill: '#8c5a10', edge: AMBER } : {});
    if (t.ecmCharge !== null) {
      const [x, y, w, h] = CONTROLS.ecm;
      ctx.fillStyle = '#101112'; ctx.fillRect(x + 12, y + h - 13, w - 24, 6);
      ctx.fillStyle = t.ecmCharge > 0.25 ? GREEN : AMBER; ctx.fillRect(x + 12, y + h - 13, (w - 24) * Math.max(0, Math.min(1, t.ecmCharge)), 6);
    }
    key('gear', ['GEAR', s.gearDown ? 'DOWN' : 'UP'], s.gearDown ? { fill: '#2f7a43', edge: GREEN } : {});
    key('cameraMode', ['CAMERA', k.mode === 'off' ? 'OFF' : k.mode === 'standby' ? 'STANDBY' : 'ON'], k.mode === 'on' ? { fill: '#2f7a43', edge: GREEN } : {});
    const ready = k.mode === 'on' && k.inFrame;
    key('shutter', ['TAKE', 'PHOTO'], ready ? { fill: '#58c76a', edge: '#d9ffe0', ink: '#0d1a10', size: 24 } : { size: 24, ink: k.mode === 'on' ? INK : '#9a9c98' });
    key('chute', [s.chuteOut ? 'CHUTE OUT' : 'CHUTE'], { fill: YELLOW, edge: '#8a6b0c', ink: '#1b1708', size: 22 });

    if (zoomed) {
      const d = dials[zoomed], c = big.getContext('2d'), side = big.width;
      c.setTransform(side / 212, 0, 0, side / 212, side / 2, side / 2);
      c.clearRect(-106, -106, 212, 212);
      glass(c, 100, d); d.live(c, s, clock);
      const v = d.value(latest);
      if (value.textContent !== v) value.textContent = v;
    }
  }

  function resize() {
    const w = root.clientWidth, h = root.clientHeight;
    if (!w || !h) return;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    box = fit(w, h);
    canvas.width = Math.round(w * ratio); canvas.height = Math.round(box.height * ratio);
    css(canvas, { width: `${w}px`, height: `${box.height}px` });
    const put = (id, x, y, bw, bh) => css(hits[id], { left: `${box.left + x * box.scale}px`, top: `${box.top + y * box.scale}px`, width: `${bw * box.scale}px`, height: `${bh * box.scale}px` });
    for (const [id, [x, y, r]] of Object.entries(DIALS)) put(id, x - r, y - r, r * 2, r * 2);
    for (const [id, r] of Object.entries(CONTROLS)) put(id, ...r);
    // The card sits over the windshield and never covers the panel.
    const cw = Math.min(620, w - 24), dial = Math.min(230, cw * 0.38, box.top - 50);
    css(card, { left: `${(w - cw) / 2}px`, width: `${cw}px`, bottom: `${box.height + 10}px`, maxHeight: `${Math.max(150, box.top - 20)}px`, overflow: 'auto' });
    big.width = big.height = Math.round(dial * ratio);
    css(big, { width: `${dial}px`, height: `${dial}px` });
    drawFrame(); drawStill(); paint();
  }

  const watcher = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  if (watcher) watcher.observe(root);
  resize();

  return {
    element: root,
    update(state, dt = 1 / 60) {
      if (disposed) return;
      clock += dt;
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
