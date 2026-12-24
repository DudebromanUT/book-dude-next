// The painted metal, glass, screws, knobs and canopy frame. Everything here is drawn once per screen size and kept, so detail costs nothing per frame.
import { text, INK } from './dials.js';
import { DIALS, CONTROLS, FIRE, LAMPS, LABELS, KNOBS, TOGGLES, PANEL_W, PANEL_H, bezel } from './layout.js';

export function rounded(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
const grad = (c, x0, y0, x1, y1, ...stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
const glow = (c, x, y, r0, r, ...stops) => { const g = c.createRadialGradient(x, y, r0, x, y, r); stops.forEach(([p, k]) => g.addColorStop(p, k)); return g; };
const disc = (c, x, y, r, fill) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = fill; c.fill(); };
const random = (seed) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// Panel outline: a peak over the centre dials falling away to each side.
export function outline(c, box, over = 0) {
  const x0 = -box.left / box.scale - 60, x1 = PANEL_W - x0, end = PANEL_H + 10 + box.apron / box.scale;
  c.beginPath(); c.moveTo(x0, end); c.lineTo(x0, 208 - over); c.lineTo(0, 200 - over);
  c.bezierCurveTo(170, 126 - over, 300, 54 - over, 420, 34 - over); c.bezierCurveTo(520, 20 - over, 640, 14 - over, 800, 14 - over);
  c.bezierCurveTo(960, 14 - over, 1080, 20 - over, 1180, 34 - over); c.bezierCurveTo(1300, 54 - over, 1430, 126 - over, PANEL_W, 200 - over);
  c.lineTo(x1, 208 - over); c.lineTo(x1, end); c.closePath();
}

export function screw(c, x, y, r = 6, turn = 0.6) {
  disc(c, x, y + 1.2, r + 1.4, 'rgba(0,0,0,.65)'); disc(c, x, y, r, grad(c, x - r, y - r, x + r, y + r, [0, '#7e8180'], [0.45, '#4a4d4d'], [1, '#1d1f1f']));
  c.save(); c.translate(x, y); c.rotate(turn); c.strokeStyle = '#0b0c0c'; c.lineWidth = r * 0.32; c.beginPath(); c.moveTo(-r * 0.7, 0); c.lineTo(r * 0.7, 0); c.moveTo(0, -r * 0.7); c.lineTo(0, r * 0.7); c.stroke(); c.restore();
}
function seam(c, ...pts) { for (const [d, k, w] of [[0, 'rgba(0,0,0,.85)', 3], [2.2, 'rgba(190,196,196,.13)', 1.2]]) { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x + d, y + d) : c.moveTo(x + d, y + d))); c.strokeStyle = k; c.lineWidth = w; c.stroke(); } }
/** A raised plate of painted metal, lit from above. */
function plate(c, x, y, w, h, r, top = '#3b3e40', low = '#232527') {
  c.save(); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 10; c.shadowOffsetY = 4; rounded(c, x, y, w, h, r); c.fillStyle = grad(c, 0, y, 0, y + h, [0, top], [1, low]); c.fill(); c.restore();
  rounded(c, x + 1, y + 1, w - 2, h - 2, r); c.lineWidth = 1.6; c.strokeStyle = grad(c, 0, y, 0, y + h, [0, 'rgba(214,220,220,.34)'], [0.25, 'rgba(214,220,220,.09)'], [1, 'rgba(0,0,0,.5)']); c.stroke();
}
const lens = (c, r, d) => { if (d.square) rounded(c, -r, -r, r * 2, r * 2, 9); else { c.beginPath(); c.arc(0, 0, r, 0, 7); } };

/** The dial's own face, sunk below its rim. */
export function face(c, r, d) {
  lens(c, r + 3, d); c.fillStyle = grad(c, 0, -r, 0, r, [0, '#020202'], [0.7, '#1b1d1e'], [1, '#6a6e6e']); c.fill();
  lens(c, r, d); c.fillStyle = glow(c, 0, r * 0.2, r * 0.1, r * 1.3, [0, '#17191a'], [1, '#070808']); c.fill();
  c.save(); c.scale(r / 100, r / 100); d.face(c); c.restore();
}
/** What lies on top of the needles: the rim's shadow, and the windows mirrored in the glass. */
export function glare(c, r, d) {
  c.save(); lens(c, r, d); c.clip();
  c.fillStyle = grad(c, 0, -r, 0, r, [0, `rgba(0,0,0,${d.square ? 0.4 : 0.62})`], [d.square ? 0.05 : 0.13, 'rgba(0,0,0,.10)'], [d.square ? 0.1 : 0.24, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0)']); c.fillRect(-r, -r, r * 2, r * 2);
  c.fillStyle = grad(c, -r, -r, r * 0.3, r * 0.5, [0, 'rgba(205,224,240,.20)'], [0.5, 'rgba(205,224,240,.07)'], [1, 'rgba(205,224,240,0)']);
  c.beginPath(); c.moveTo(-r, -r * 0.72); c.lineTo(-r * 0.12, -r); c.lineTo(r * 0.3, -r); c.quadraticCurveTo(-r * 0.2, -r * 0.1, -r, r * 0.42); c.closePath(); c.fill();
  c.fillStyle = 'rgba(205,224,240,.05)'; c.beginPath(); c.moveTo(r * 0.48, -r); c.lineTo(r * 0.72, -r); c.quadraticCurveTo(r * 0.1, r * 0.2, -r * 0.7, r); c.lineTo(-r * 0.95, r); c.quadraticCurveTo(-r * 0.05, r * 0.1, r * 0.48, -r); c.fill();
  c.restore(); c.save(); lens(c, r - 1, d); c.lineWidth = 1.6; c.strokeStyle = grad(c, 0, -r, 0, r, [0, 'rgba(0,0,0,.5)'], [0.6, 'rgba(210,222,230,0)'], [1, 'rgba(210,222,230,.42)']); c.stroke(); c.restore();
}
function mount(c, id, d) {
  const [x, y, r] = DIALS[id], b = bezel(id);
  c.save(); c.translate(x, y); plate(c, -b, -b, b * 2, b * 2, r > 80 ? 15 : d.square ? 10 : b * 0.42, '#404346', '#26282a');
  if (r > 80) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy], i) => screw(c, sx * (b - 12), sy * (b - 12), 6.2, i * 0.7 + x * 0.01));
  else if (!d.square) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy], i) => screw(c, sx * (b - 9), sy * (b - 9), 3.6, i + x));
  face(c, r, d); c.restore();
}
export function knob(c, x, y, r, turn = 0, color = '#2a2c2d') {
  c.save(); c.translate(x, y); c.shadowColor = 'rgba(0,0,0,.8)'; c.shadowBlur = 9; c.shadowOffsetY = 5; disc(c, 0, 0, r, '#0b0c0c'); c.shadowColor = 'transparent';
  c.rotate(turn); c.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, q = i % 2 ? r : r * 0.93; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath(); c.fillStyle = color; c.fill(); c.rotate(-turn);
  disc(c, 0, 0, r * 0.82, grad(c, -r, -r, r, r, [0, '#74787a'], [0.35, '#3a3d3e'], [1, '#121313'])); disc(c, 0, 0, r * 0.66, grad(c, -r, -r, r, r, [0, '#4e5152'], [0.5, '#2b2d2e'], [1, '#1a1b1c']));
  c.rotate(turn); c.fillStyle = INK; c.fillRect(-r * 0.055, -r * 0.8, r * 0.11, r * 0.52); c.restore();
}
/** A bat-handle switch. `up` is 0 to 1. */
export function toggle(c, x, y, up, size = 1) {
  c.save(); c.translate(x, y); c.scale(size, size); disc(c, 0, 2, 15, 'rgba(0,0,0,.55)'); c.beginPath(); for (let i = 0; i < 6; i++) c.lineTo(Math.cos(i * Math.PI / 3) * 14, Math.sin(i * Math.PI / 3) * 14); c.closePath(); c.fillStyle = grad(c, -12, -12, 12, 12, [0, '#b9bdbc'], [0.5, '#6b6f6e'], [1, '#2b2e2e']); c.fill(); disc(c, 0, 0, 8.5, '#0c0d0d');
  const t = 24 - up * 48, w0 = 4.2, w1 = 7.6; c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.moveTo(-w0 + 4, 2); c.lineTo(-w1 + 7, t + 8); c.arc(7, t + 8, w1, Math.PI, up > 0.5 ? 0 : -Math.PI, up <= 0.5); c.lineTo(w0 + 4, 2); c.fill();
  c.beginPath(); c.moveTo(-w0, 0); c.lineTo(-w1, t); c.lineTo(w1, t); c.lineTo(w0, 0); c.closePath(); c.fillStyle = grad(c, -w1, 0, w1, 0, [0, '#565a59'], [0.32, '#f1f3f1'], [0.55, '#a4a8a7'], [1, '#3a3d3d']); c.fill(); disc(c, 0, t, w1, glow(c, -2.5, t - 3, 0.5, w1 * 1.2, [0, '#ffffff'], [0.45, '#b4b8b7'], [1, '#4b4f4e'])); c.restore();
}
const engraved = (c, s, x, y, size, o = {}) => { text(c, s, x, y + 1.4, size, { ...o, color: 'rgba(0,0,0,.8)' }); text(c, s, x, y, size, { color: '#dcd8ca', ...o }); };

export function drawPanel(c, box, dials) {
  const L = -box.left / box.scale, R = PANEL_W - L, end = PANEL_H + box.apron / box.scale, rnd = random(7);
  // The padded glare shield: black leather with a stitched edge, lit along its top.
  outline(c, box, 20); c.fillStyle = '#060707'; c.fill(); c.save(); c.clip(); outline(c, box, 17); c.lineWidth = 6; c.strokeStyle = 'rgba(150,164,174,.30)'; c.stroke(); outline(c, box, 9); c.lineWidth = 7; c.strokeStyle = '#141617'; c.stroke();
  c.setLineDash([9, 6]); outline(c, box, 9.5); c.lineWidth = 1.7; c.strokeStyle = 'rgba(178,180,172,.5)'; c.stroke(); c.setLineDash([]); c.restore();
  // Charcoal paint, warmer than pure grey, brighter where light from the windows falls.
  c.save(); outline(c, box, 0); c.clip(); c.fillStyle = grad(c, 0, 0, 0, PANEL_H, [0, '#25272a'], [0.4, '#33353a'], [1, '#26282b']); c.fillRect(L - 10, 0, R - L + 20, end + 20);
  const area = (R - L) * end; for (let i = 0; i < area / 75; i++) { c.fillStyle = i % 2 ? `rgba(230,234,236,${0.02 + rnd() * 0.045})` : `rgba(0,0,0,${0.07 + rnd() * 0.14})`; const q = 0.9 + rnd() * 1.6; c.fillRect(L + rnd() * (R - L), rnd() * end, q, q); }
  for (let i = 0; i < 90; i++) { const x = L + rnd() * (R - L), y = rnd() * end, a = rnd() * 7, l = 5 + rnd() * 26; c.strokeStyle = `rgba(206,210,206,${0.04 + rnd() * 0.10})`; c.lineWidth = 0.7 + rnd(); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  c.fillStyle = grad(c, 0, 10, 0, 74, [0, 'rgba(0,0,0,.6)'], [1, 'rgba(0,0,0,0)']); c.fillRect(L, 0, R - L, 90);
  c.lineWidth = 34; c.strokeStyle = 'rgba(0,0,0,.42)'; outline(c, box, 0); c.stroke();
  // Separate plates, screwed on.
  seam(c, [434, 20], [434, 528]); seam(c, [1167, 20], [1167, 528]); seam(c, [L, 530], [R, 530]); seam(c, [196, 90], [196, 240], [300, 240], [300, 528]); seam(c, [1395, 70], [1395, 528]);
  for (const [x, y] of [[424, 66], [424, 516], [1178, 66], [1178, 340], [210, 226], [288, 254], [212, 366], [1406, 176], [1406, 356], [1450, 356], [1406, 516], [40, 196], [26, 340], [1566, 206], [1574, 340], [1350, 616], [1476, 616], [1350, 544], [1476, 544], [L + 16, 250], [R - 16, 250], [L + 16, 514], [R - 16, 514], [276, 548], [276, 616]]) screw(c, x, y, 5.4, x + y);
  c.restore();

  for (const [id, [x, y, r]] of Object.entries(DIALS)) { mount(c, id, dials[id]); void x; void y; void r; }
  for (const [s, x, y, max] of LABELS) engraved(c, s, x, y, 17, { max });
  // Small fittings from the photo. They are part of the scenery.
  for (const [x, y, r, t] of KNOBS) { c.strokeStyle = 'rgba(220,216,202,.75)'; c.lineWidth = 2; for (let a = -2.1; a < 2.2; a += 0.6) { c.beginPath(); c.moveTo(x + Math.sin(a) * (r + 5), y - Math.cos(a) * (r + 5)); c.lineTo(x + Math.sin(a) * (r + 11), y - Math.cos(a) * (r + 11)); c.stroke(); } knob(c, x, y, r, t); }
  for (const [x, y, up] of TOGGLES) toggle(c, x, y, up, 0.8);
  knob(c, 800 + 99, 156 + 99, 15, 0.7, '#8b8e8b'); knob(c, 800 - 98, 412 + 98, 16, -0.4, '#8b8e8b'); knob(c, 800 + 98, 412 + 98, 16, 0.9, '#8b8e8b'); knob(c, 1045 - 93, 164 + 93, 14, 0.3);

  // Recesses for the lamps and the plates the switches sit on.
  const [lx, ly, lw, lh] = LAMPS; plate(c, lx - 3, ly - 2, lw + 6, lh + 4, 9, '#17191a', '#0c0d0e'); FIRE.forEach(([x, y, w, h]) => plate(c, x - 4, y - 4, w + 8, h + 8, 6, '#17191a', '#0c0d0e'));
  for (const id of ['ecm', 'gear', 'cameraMode']) { const [x, y, w, h] = CONTROLS[id]; plate(c, x, y, w, h, 9, '#45484a', '#2a2c2e'); }
  { const [x, y, w, h] = CONTROLS.gear; rounded(c, x + 14, y + 12, 16, h - 24, 8); c.fillStyle = '#050606'; c.fill(); c.lineWidth = 1.5; c.strokeStyle = '#66696a'; c.stroke(); void w; }
  { const [x, y, w, h] = CONTROLS.shutter; plate(c, x, y, w, h, 12, '#6b6f70', '#2a2c2d'); rounded(c, x + 6, y + 6, w - 12, h - 12, 9); c.fillStyle = '#070808'; c.fill(); }
}

export function drawGlass(c, dials) { for (const [id, [x, y, r]] of Object.entries(DIALS)) { c.save(); c.translate(x, y); glare(c, r, dials[id]); c.restore(); } }

/** Sunlight through the windshield, with the frame's shadow across it. Moved over the panel as the jet turns. */
export function sunPatch() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const c = cv.getContext('2d');
  for (let i = 0; i < 9; i++) { const g = i * 2.2; c.fillStyle = 'rgba(255,238,206,.125)'; c.beginPath(); c.moveTo(96 + g, 0); c.lineTo(226 - g, 0); c.lineTo(170 - g, 256); c.lineTo(18 + g, 256); c.fill(); c.beginPath(); c.moveTo(252 + g, 0); c.lineTo(440 - g, 0); c.lineTo(470 - g, 256); c.lineTo(204 + g, 256); c.fill(); }
  return cv;
}

// The V-shaped canopy frame, behind the panel. lit = true draws only the warm light that sunshine adds to it.
export function drawFrame(c, box, lit) {
  const w = box.width, h = box.top + 240 * box.scale, m = w / 2, foot = Math.min(m, 800 * box.scale), top = foot * 0.2, t = Math.max(17, Math.min(w, 1500) * 0.036), y1 = h;
  const x = (y, k) => top + (foot * 0.93 - top) * (y / y1) + k * t * (1 + 0.8 * y / y1);   // k 0 = inner edge, 1 = outer edge
  const strip = (a, b, fill) => { c.beginPath(); c.moveTo(x(-4, a), -4); c.lineTo(x(y1, a), y1); c.lineTo(x(y1, b), y1); c.lineTo(x(-4, b), -4); c.closePath(); c.fillStyle = fill; c.fill(); };
  if (!lit) { // faint reflections on the curved glass
    c.fillStyle = grad(c, 0, 0, w * 0.5, h * 0.8, [0, 'rgba(210,228,245,.10)'], [0.4, 'rgba(210,228,245,.02)'], [1, 'rgba(210,228,245,0)']); c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.3, 0); c.quadraticCurveTo(w * 0.16, h * 0.4, 0, h * 0.75); c.fill();
    c.fillStyle = 'rgba(210,228,245,.035)'; c.beginPath(); c.moveTo(w * 0.93, 0); c.lineTo(w, 0); c.lineTo(w, h * 0.5); c.quadraticCurveTo(w * 0.93, h * 0.3, w * 0.87, h); c.lineTo(w * 0.83, h); c.quadraticCurveTo(w * 0.9, h * 0.3, w * 0.93, 0); c.fill();
  }
  for (const sx of [-1, 1]) {
    c.save(); c.translate(m, 0); c.scale(sx, 1); const across = (...s) => grad(c, x(h * 0.4, 0), h * 0.4, x(h * 0.4, 1), h * 0.4 - t * 0.6, ...s);
    if (lit) { strip(0.14, 0.5, across([0, 'rgba(255,226,178,0)'], [0.2, 'rgba(255,226,178,.55)'], [0.5, 'rgba(255,226,178,.10)'], [1, 'rgba(255,226,178,0)'])); c.restore(); continue; }
    c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 14; strip(0, 1, '#0b0d0f'); c.restore();
    strip(0, 0.13, '#050607'); strip(0.13, 0.46, across([0, '#4d555b'], [0.2, '#3b4247'], [0.5, '#23282c'])); strip(0.46, 0.52, '#090b0c'); strip(0.52, 0.86, across([0.45, '#262b2f'], [0.72, '#3a4045'], [0.9, '#1b1f22'])); strip(0.86, 1, '#060708');
    for (let y = 26; y < h - 8; y += 27) for (const k of [0.3, 0.69]) { const r = t * 0.05 + 1; disc(c, x(y, k), y + 0.8, r + 0.7, 'rgba(0,0,0,.6)'); disc(c, x(y, k), y, r, '#656d72'); }
    // Mirror on a short arm, showing the sky behind.
    const mx = x(34, 1) + t * 1.15, my = 40, mr = Math.max(15, t * 0.74); c.lineCap = 'round'; c.strokeStyle = '#14171a'; c.lineWidth = 7; c.beginPath(); c.moveTo(x(16, 0.8), 14); c.lineTo(mx, my); c.stroke();
    c.save(); c.translate(mx, my); c.rotate(0.35); c.scale(1.32, 1); disc(c, 0, 1.5, mr + 4, '#08090a'); disc(c, 0, 0, mr + 2.6, '#33393d'); disc(c, 0, 0, mr, grad(c, 0, -mr, 0, mr, [0, '#26436d'], [0.5, '#7fa3c4'], [0.58, '#d2dde3'], [0.62, '#5d7788'], [1, '#2f4655'])); c.beginPath(); c.moveTo(-mr * 0.5, mr); c.lineTo(-mr * 0.14, mr * 0.1); c.lineTo(mr * 0.14, mr * 0.1); c.lineTo(mr * 0.5, mr); c.fillStyle = '#0c0e10'; c.save(); c.clip(); disc(c, 0, 0, mr, '#0c0e10'); c.restore(); disc(c, -mr * 0.35, -mr * 0.4, mr * 0.28, 'rgba(255,255,255,.22)'); c.restore();
    // Red map lamp on a bendy metal neck.
    const lx = 800 * box.scale - 62 * box.scale, ly = box.top + 168 * box.scale, s = box.scale; c.lineCap = 'butt'; for (const [q, k] of [[13, '#0a0b0c'], [9, '#8b9092'], [4, '#d5d8d8']]) { c.beginPath(); c.moveTo(lx + 44 * s, ly + 30 * s); c.quadraticCurveTo(lx + 40 * s, ly - 58 * s, lx - 6 * s, ly - 66 * s); c.strokeStyle = k; c.lineWidth = q * s; c.stroke(); }
    c.setLineDash([2 * s, 3.4 * s]); c.lineWidth = 10 * s; c.strokeStyle = 'rgba(0,0,0,.5)'; c.stroke(); c.setLineDash([]);
    c.save(); c.translate(lx - 14 * s, ly - 62 * s); c.rotate(-0.5); rounded(c, -30 * s, -15 * s, 48 * s, 30 * s, 9 * s); c.fillStyle = grad(c, 0, -15 * s, 0, 15 * s, [0, '#5c6163'], [0.3, '#2b2e30'], [1, '#0a0b0b']); c.fill(); c.beginPath(); c.ellipse(-31 * s, 0, 7 * s, 14 * s, 0, 0, 7); c.fillStyle = glow(c, -33 * s, -3 * s, 1, 15 * s, [0, '#ff9a80'], [0.35, '#d62f20'], [1, '#5a0c08']); c.fill(); c.lineWidth = 2 * s; c.strokeStyle = '#1a1c1d'; c.stroke(); c.restore();
    // The heavy casting where the two sides meet.
    c.beginPath(); c.moveTo(-1, -4); c.lineTo(x(-4, 1.05), -4); c.lineTo(x(12, 0.9), 13); c.lineTo(top * 0.5, 22); c.lineTo(-1, 25); c.closePath(); c.fillStyle = grad(c, 0, 0, 0, 25, [0, '#0a0c0d'], [0.6, '#262b2f'], [1, '#0a0c0d']); c.fill();
    c.restore();
  }
  if (!lit) { rounded(c, m - t * 0.5, 4, t, 34, 6); c.fillStyle = grad(c, m - t / 2, 0, m + t / 2, 0, [0, '#101315'], [0.4, '#3f464b'], [1, '#0c0e10']); c.fill(); for (const y of [13, 28]) screw(c, m, y, 3.6, y); }
}
