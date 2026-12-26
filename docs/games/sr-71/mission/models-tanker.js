// The KC-135Q, drawn in code: 128 ft 10 in fuselage, 130 ft 10 in span, four slim J57 engines, and a flying boom that moves.
// Nose along -z, metres, origin at the middle of the fuselage. The shapes between published sizes are judged by eye from photographs.
// The dark lines of the painted panels also serve as grooves.
const grooves = map => map ? { bumpMap: map, bumpScale: .09 } : {};
const TAIL = 19.5, LONG = 39.5, TAU = Math.PI * 2;
export const PIVOT = [0, -1.5, 12];             // where the boom hangs from the fuselage
export const RECEPTACLE = [0, 1.36, -9];        // the open fuel door on the SR-71, in the jet's own axes
export const BOOM = { rest: 9.6, min: 8.4, max: 15.4 };

// z, half width, height above the centre line, depth below it, centre line
const HULL = [[-20, .03, .03, .03, -.62], [-19.75, .36, .34, .34, -.6], [-19, .8, .74, .74, -.5], [-18.1, 1.14, 1.04, 1.1, -.38], [-17.3, 1.36, 1.42, 1.38, -.28], [-16.2, 1.6, 1.72, 1.66, -.14], [-14.5, 1.78, 1.82, 1.92, -.04], [-12, 1.83, 1.83, 2.12, 0],
  [7, 1.83, 1.83, 2.12, 0], [10, 1.79, 1.82, 1.9, .02], [13, 1.52, 1.66, 1.42, .16], [16, 1.06, 1.26, .86, .46], [18.4, .5, .62, .42, .84], [19.3, .2, .24, .18, 1.0], [TAIL, .02, .02, .02, 1.02]];
function hullAt(z) {
  let i = 1; while (i < HULL.length - 1 && z > HULL[i][0]) i++;
  const a = HULL[i - 1], b = HULL[i], t = Math.min(1, Math.max(0, (z - a[0]) / (b[0] - a[0]))), s = t * t * (3 - 2 * t) * .4 + t * .6;
  return a.slice(1).map((v, k) => v + (b[k + 1] - v) * s);
}
const wingY = x => -1.25 + x * .115 + x * x * .0016, wingLE = x => -8.3 + x * .765, wingTE = x => x < 7.4 ? 2.6 + x * .28 : 4.67 + (x - 7.4) * .36;

function canvas(w, h, draw) { if (typeof document === 'undefined') return null; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; }
function texture(T, cv, o = {}) { if (!cv) return null; const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return Object.assign(t, o); }
function random(seed) { return () => (seed = seed * 16807 % 2147483647) / 2147483647; }
function star(c, x, y, r) { // the US star and bars
  c.save(); c.translate(x, y); c.fillStyle = '#4a525c'; c.fillRect(-r * 2, -r * .32, r * 4, r * .64); c.fillStyle = '#d9dcdc'; c.fillRect(-r * 1.9, -r * .22, r * 3.8, r * .44); c.fillStyle = '#4a525c'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
  c.fillStyle = '#d9dcdc'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .37 : r * .93; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); c.restore();
}
function stains(c, w, h, rnd, n) { for (let i = 0; i < n; i++) { const g = rnd() > .5 ? 255 : 20; c.fillStyle = `rgba(${g},${g},${g},${.015 + rnd() * .03})`; c.fillRect(rnd() * w, rnd() * h, 20 + rnd() * 120, 10 + rnd() * 60); } }

// The fuselage picture: left edge is the tail, right edge the nose; top to bottom goes once around, starting at the spine.
const hullSkin = () => canvas(2048, 1024, (c, W, H) => {
  const X = z => (TAIL - z) / LONG * W, rnd = random(11), m = W / LONG;
  const g = c.createLinearGradient(0, 0, 0, H); for (const [p, k] of [[0, '#a9b0b1'], [.3, '#a1a8a9'], [.4, '#8d9596'], [.6, '#8d9596'], [.7, '#a1a8a9'], [1, '#a9b0b1']]) g.addColorStop(p, k); c.fillStyle = g; c.fillRect(0, 0, W, H); stains(c, W, H, rnd, 420);
  c.lineWidth = 1.4; for (let z = -18; z < 19; z += 1.45) { c.strokeStyle = 'rgba(40,46,48,.42)'; c.beginPath(); c.moveTo(X(z), 0); c.lineTo(X(z), H); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(X(z) + 2, 0); c.lineTo(X(z) + 2, H); c.stroke(); }
  for (const y of [.09, .19, .3, .38, .62, .7, .81, .91]) { c.strokeStyle = 'rgba(40,46,48,.34)'; c.beginPath(); c.moveTo(0, y * H); c.lineTo(W, y * H); c.stroke(); }
  for (let i = 0; i < 46; i++) { const x = rnd() * W, y = H * (.4 + rnd() * .2), l = 60 + rnd() * 210, k = c.createLinearGradient(x, 0, x - l, 0); k.addColorStop(0, 'rgba(36,32,28,.30)'); k.addColorStop(1, 'rgba(36,32,28,0)'); c.fillStyle = k; c.fillRect(x - l, y, l, 2 + rnd() * 5); } // oil streaks blown back along the belly
  c.fillStyle = '#17191b'; c.beginPath(); c.moveTo(W, 0); c.lineTo(X(-18.95), 0); c.lineTo(X(-18.95), H); c.lineTo(W, H); c.fill(); // black radar nose
  const side = draw => { for (const s of [0, 1]) { c.save(); if (s) { c.translate(W, H); c.rotate(Math.PI); } draw(s ? z => W - X(z) : X, s); c.restore(); } };
  side((x, s) => {
    const y = d => d / 360 * H, dir = s ? 1 : -1; c.fillStyle = '#0c1115'; // flight deck windows
    for (const [z0, z1, a, b, sl] of [[-18.05, -17.35, 8, 40, .25], [-17.25, -16.6, 44, 62, .1], [-16.5, -15.95, 46, 62, .05]]) { c.beginPath(); c.moveTo(x(z0 + sl), y(a)); c.lineTo(x(z1), y(a)); c.lineTo(x(z1), y(b)); c.lineTo(x(z0), y(b)); c.closePath(); c.fill(); c.strokeStyle = '#5b6264'; c.lineWidth = 3; c.stroke(); }
    c.strokeStyle = '#a8432c'; c.lineWidth = 3; for (const [z, h] of [[-13.4, 30], [-0.9, 22], [8.4, 24]]) c.strokeRect(x(z) - .46 * m, y(66), .92 * m, y(h)); // doors and hatches, outlined in red
    if (!s) { c.strokeStyle = 'rgba(35,40,42,.7)'; } // the big cargo door is on the left side only
    else { c.strokeStyle = 'rgba(35,40,42,.7)'; c.lineWidth = 2.5; c.strokeRect(x(-11.6), y(28), 3 * m, y(52)); }
    c.fillStyle = '#31383c'; c.font = `700 ${1.02 * m}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.translate(x(-6.4), y(70)); c.scale(1, .95); c.fillText('U.S. AIR FORCE', 0, 0, 10 * m); c.restore();
    star(c, x(10.4), y(76), .62 * m); void dir;
  });
});
const wingSkin = () => canvas(1024, 1024, (c, W, H) => {
  const rnd = random(5); c.fillStyle = '#989fa0'; c.fillRect(0, 0, W, H); stains(c, W, H, rnd, 260); c.lineWidth = 2;
  for (let i = 1; i < 14; i++) { c.strokeStyle = 'rgba(40,46,48,.32)'; c.beginPath(); c.moveTo(i * W / 14, 0); c.lineTo(i * W / 14, H); c.stroke(); } // u runs out along the span, v from front to back
  for (const v of [.14, .42, .68]) { c.strokeStyle = 'rgba(36,42,44,.5)'; c.beginPath(); c.moveTo(0, v * H); c.lineTo(W, v * H); c.stroke(); }
  for (const u of [.06, .34, .38, .5, .72, .93]) { c.beginPath(); c.moveTo(u * W, .68 * H); c.lineTo(u * W, H); c.stroke(); }
  c.fillStyle = 'rgba(214,218,218,.75)'; c.fillRect(0, 0, W, .045 * H); // bare metal front edge
  for (const u of [.4, .7]) { const k = c.createLinearGradient(0, .2 * H, 0, H); k.addColorStop(0, 'rgba(25,22,20,0)'); k.addColorStop(1, 'rgba(25,22,20,.42)'); c.fillStyle = k; c.fillRect((u - .02) * W, .2 * H, .04 * W, .8 * H); }
});
const decals = () => canvas(512, 256, c => {
  star(c, 128, 64, 56); c.save(); c.translate(270, 14); for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#e9e6df' : '#a5262b'; c.fillRect(0, i * 8, 200, 8.2); } c.fillStyle = '#26345e'; c.fillRect(0, 0, 84, 56); c.fillStyle = '#e9e6df'; for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++) c.fillRect(6 + k * 13, 6 + r * 10, 4, 4); c.restore();
  c.fillStyle = '#2b3236'; c.font = '700 62px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('71510', 128, 212);
});

// The Utah Air National Guard's tail stripe: red block letters on black.
const stripe = () => canvas(512, 256, (c, w, h) => { c.fillStyle = '#0b0c0d'; c.fillRect(0, 0, w, h); c.fillStyle = '#d3222a'; c.font = '700 186px "Arial Narrow", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('UTAH', w / 2, h / 2 + 10, 282); });

/** Collects shapes that share a material into one mesh, keeping their picture coordinates. */
function joiner(T) {
  const pos = [], nor = [], uv = [];
  return { add(geo, m) { let g = geo.index ? geo.toNonIndexed() : geo; if (m) { g = g === geo ? geo.clone() : g; g.applyMatrix4(m); } pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); return this; },
    mesh(material) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return new T.Mesh(g, material); } };
}
function sheet(T, rows, cols, at, flip) { // at(i, j) gives [x, y, z, u, v]
  const p = [], uv = [], ix = []; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const q = at(i / rows, j / cols); p.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); }
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; flip ? ix.push(a, b, a + 1, a + 1, b, b + 1) : ix.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const shift = (T, x, y, z, rx = 0, ry = 0, rz = 0) => new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1));
/** Turns a list of [z, radius] into a round body along z. */
function turned(T, pts, seg = 20) { const g = new T.LatheGeometry(pts.map(([z, r]) => new T.Vector2(r, z)), seg); g.rotateX(Math.PI / 2); return g; }

export function buildTanker(T) {
  const g = new T.Group(), std = (o) => new T.MeshStandardMaterial({ roughness: .52, metalness: .28, ...o }), wm = texture(T, wingSkin()), hm = texture(T, hullSkin(), { flipY: false });
  const M = { hull: std({ map: hm, color: hm ? 0xffffff : 0x9aa1a2, ...grooves(hm) }), wing: std({ map: wm, color: wm ? 0xffffff : 0x989fa0, ...grooves(wm) }), dark: std({ color: 0x15181a, roughness: .8, metalness: .1 }), metal: std({ color: 0x8d8a84, roughness: .34, metalness: .85 }), mark: std({ map: texture(T, decals()), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6, side: T.DoubleSide }) };
  const J = Object.fromEntries(Object.keys(M).map(k => [k, joiner(T)]));

  J.hull.add(sheet(T, 72, 36, (i, j) => { const e = i < .22 ? i * i / .22 * .7 + i * .3 : i, z = -20 + e * LONG, [w, up, dn, y] = hullAt(z), a = j * TAU, cs = Math.cos(a); return [Math.sin(a) * w, y + cs * (cs > 0 ? up : dn), z, (TAIL - z) / LONG, j]; }, true));

  // Lifting surfaces: a rounded front, thickest a third of the way back, thin at the rear.
  const foil = u => 1.45 * Math.sqrt(u) - .62 * u - 1.2 * u * u + .37 * u * u * u;
  const surface = (n, at, thick) => { for (const s of [1, -1]) for (const top of [1, -1]) J.wing.add(sheet(T, n, 14, (i, j) => { const u = (1 - Math.cos(j * Math.PI)) / 2, [x, y, l, t] = at(i), z = l + u * (t - l); return [s * x, y + top * thick(i) * foil(u), z, i, u]; }, (s > 0) !== (top > 0))); };
  surface(26, i => { const x = .9 + i * 19.04, tip = Math.max(0, (i - .97) / .03); return [x, wingY(x), wingLE(x) + tip * .7, wingTE(x) - tip * .3]; }, i => (.62 - .5 * i) * (i > .985 ? .3 : 1));
  surface(10, i => { const x = .3 + i * 5.85; return [x, 1.0 + x * .12, 13.9 + x * .72, 18.5 + x * .36]; }, i => .24 - .15 * i);
  for (const s of [1, -1]) J.wing.add(sheet(T, 12, 12, (i, j) => { const u = (1 - Math.cos(j * Math.PI)) / 2, h = i * 7.35, l = i < .1 ? 10.4 + i * 20 : 12.4 + (i - .1) * 7.1, t = 19.1 + i * 2.1; return [s * (.24 - .15 * i) * foil(u), 1.25 + h, l + u * (t - l), i, u]; }, s > 0));
  J.metal.add(new T.CylinderGeometry(.035, .06, 2.6, 6), shift(T, 0, 8.62, 18.2, Math.PI / 2)); // aerial on top of the fin

  for (const s of [1, -1]) for (const x of [8.5, 14.3]) { // engines on their struts
    const y = wingY(x) - 1.12, z = wingLE(x) - 1.5;
    J.wing.add(turned(T, [[-2.2, .5], [-2.05, .57], [-1.2, .64], [.2, .66], [1.3, .58], [2.1, .47]]), shift(T, s * x, y, z)); J.metal.add(turned(T, [[-1.95, .42], [-2.22, .45], [-2.2, .5], [-2.02, .575]]), shift(T, s * x, y, z)); J.metal.add(turned(T, [[2.1, .47], [2.75, .36], [2.7, .3], [2.2, .3]]), shift(T, s * x, y, z));
    J.dark.add(new T.CircleGeometry(.45, 20), shift(T, s * x, y, z - 1.9, 0, Math.PI)); J.dark.add(new T.CircleGeometry(.33, 18), shift(T, s * x, y, z + 2.35)); J.metal.add(turned(T, [[-2.15, .02], [-1.9, .16]]), shift(T, s * x, y, z));
    for (const f of [1, -1]) J.wing.add(sheet(T, 4, 6, (i, j) => { const yy = .45 + i * .75, l = -1.4 + i * 1.7, t = 1.2 + i * 2.6; return [s * x + f * .1 * Math.sin(Math.PI * Math.pow(j, .7)), y + yy, z + l + j * (t - l), .8, j]; }, f > 0));
  }
  // Aerials, air scoops, window frames, fuel dump pipe and wing-root lamps.
  for (const [z, h, up] of [[-12, .5, 1], [-6.5, .36, 1], [2, .5, 1], [-14.6, .34, -1], [-4.5, .42, -1], [4.6, .3, -1]]) J.wing.add(new T.BoxGeometry(.05, h, .5), shift(T, 0, up > 0 ? 1.8 + h / 2 : -2.1 - h / 2, z, up * -.35));
  for (const s of [1, -1]) { J.wing.add(new T.SphereGeometry(1, 10, 6).scale(.14, .2, .9), shift(T, s * 1.72, -1.0, -10.4)); for (let i = 0; i < 8; i++) { const x = 6 + i * 1.5; J.wing.add(new T.BoxGeometry(.03, .16, .26), shift(T, s * x, wingY(x) + .5 - i * .03, wingLE(x) + 2.1, 0, s * .35)); } J.metal.add(new T.CylinderGeometry(.03, .03, .7, 6), shift(T, s * 19.7, wingY(19.7), wingTE(19.7) + .2, Math.PI / 2)); }
  // Fairing where the wing meets the belly, and the boom operator's bay under the tail with its window.
  J.hull.add(sheet(T, 20, 16, (i, j) => { const a = Math.PI * (.5 + j), e = Math.pow(Math.sin(Math.PI * i), .5); return [Math.cos(a + Math.PI / 2) * 2.15 * e, -1.0 + Math.sin(a + Math.PI / 2) * 1.24 * e, -9.5 + i * 15, .4 + i * .3, .5]; }, false));
  J.hull.add(sheet(T, 14, 14, (i, j) => { const e = Math.pow(Math.sin(Math.PI * Math.min(1, i * .92 + .04)), .55); return [-Math.cos(Math.PI * j) * .82 * e, -1.2 - Math.sin(Math.PI * j) * 1.15 * e, 7.4 + i * 4.1, .22 + i * .06, .5]; }, false));
  J.dark.add(new T.PlaneGeometry(1.0, .55), shift(T, 0, -1.94, 11.2, .62)); for (const q of [-1, 1]) J.dark.add(new T.PlaneGeometry(.34, .4), shift(T, q * .64, -1.86, 10.95, .5, q * .8));
  const decal = (u, v, w, h, m) => { const p = new T.PlaneGeometry(w, h), a = p.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, u + a.getX(i) * .5, v + a.getY(i) * .5); J.mark.add(p, m); };
  decal(0, .5, 5, 2.5, shift(T, -13.4, wingY(13.4) + .42, 4.6, -Math.PI / 2, 0, -.12)); decal(0, .5, 5, 2.5, shift(T, 13.4, wingY(13.4) - .42, 4.6, Math.PI / 2, 0, .12)); // left wing on top, right wing below
  for (const s of [1, -1]) { decal(.5, .5, 1.9, .95, shift(T, s * .3, 5.95, 18.0, 0, s * Math.PI / 2)); decal(0, 0, 2.1, 1.05, shift(T, s * .32, 5.0, 17.7, 0, s * Math.PI / 2)); }
  const tail = joiner(T); for (const s of [1, -1]) tail.add(sheet(T, 3, 12, (i, j) => { const q = .74 + i * .2, u = (1 - Math.cos(j * Math.PI)) / 2, l = 12.4 + (q - .1) * 7.1, t = 19.1 + q * 2.1, z = l + u * (t - l), a = (z - 17.45) / 4.2; return [s * ((.24 - .15 * q) * foil(u) + .015), 1.25 + q * 7.35, z, s > 0 ? 1 - a : a, i]; }, s > 0));
  g.add(tail.mesh(std({ map: texture(T, stripe()), color: stripe() ? 0xffffff : 0x0b0c0d, roughness: .6, metalness: .1 })));
  for (const k of Object.keys(M)) { const o = J[k].mesh(M[k]); if (k === 'mark') o.renderOrder = 2; g.add(o); }

  // Two rows of lights under the nose tell the pilot where to go: left row up or down, right row forward or back.
  const lights = canvas(256, 512, () => {}), lt = texture(T, lights), rows = joiner(T); for (const q of [0, 1]) { const p = new T.PlaneGeometry(1, 9), a = p.attributes.uv; for (let i = 0; i < 4; i++) a.setX(i, q / 2 + a.getX(i) / 2); rows.add(p, shift(T, q ? .68 : -.68, -2.3, -9.6, Math.PI / 2)); }
  const lampMat = new T.MeshBasicMaterial({ map: lt, color: lt ? 0xffffff : 0xffb020 }); g.add(rows.mesh(lampMat)); let was = '';
  const COLORS = ['#ff4a36', '#ffb534', '#ffe07a', '#4dff86', '#ffe07a', '#ffb534', '#ff4a36'];
  function setLights(up, fwd, on) { // each -3..3; 0 is just right
    const key = `${up},${fwd},${on}`; if (key === was) return; was = key; if (!lights) return; const c = lights.getContext('2d'); c.fillStyle = '#0d0f10'; c.fillRect(0, 0, 256, 512);
    [up, fwd].forEach((v, q) => { for (let i = 0; i < 7; i++) { const lit = on ? i === 3 : i === 3 - v, x = q * 128 + 14, y = 8 + i * 72; c.fillStyle = COLORS[i]; c.globalAlpha = lit ? 1 : .16; c.fillRect(x, y, 100, 60); if (i === 0 || i === 6) { c.globalAlpha = 1; c.fillStyle = lit ? '#1a0503' : '#cfd3d0'; c.font = '700 54px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(q ? 'FA'[i ? 1 : 0] : 'UD'[i ? 1 : 0], x + 50, y + 32); } } c.globalAlpha = 1; }); lt.needsUpdate = true;
  }
  setLights(0, 3, false);

  // Smoke: these older engines left four thin brown trails.
  const smoke = canvas(16, 256, (c, w, h) => { for (let y = 0; y < h; y++) { const g = c.createLinearGradient(0, 0, w, 0), a = .56 * Math.min(1, y / 12) * Math.pow(1 - y / h, 1.3); g.addColorStop(0, 'rgba(60,54,48,0)'); g.addColorStop(.5, `rgba(60,54,48,${a})`); g.addColorStop(1, 'rgba(60,54,48,0)'); c.fillStyle = g; c.fillRect(0, y, w, 1); } }), trails = joiner(T);
  for (const s of [1, -1]) for (const x of [8.5, 14.3]) for (const r of [0, Math.PI / 2]) { const p = new T.PlaneGeometry(1.5, 60); p.rotateX(-Math.PI / 2); p.rotateZ(r); trails.add(p, shift(T, s * x, wingY(x) - 1.12, wingLE(x) + 31)); }
  const haze = trails.mesh(new T.MeshBasicMaterial({ map: texture(T, smoke), transparent: true, depthWrite: false, side: T.DoubleSide })); haze.visible = !!smoke; haze.renderOrder = 55; g.add(haze);

  // Red flashing beacons above and below.
  const spot = canvas(64, 64, c => { const k = c.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, '#fff'); k.addColorStop(.2, 'rgba(255,90,60,.9)'); k.addColorStop(1, 'rgba(255,30,10,0)'); c.fillStyle = k; c.fillRect(0, 0, 64, 64); });
  const beacon = new T.SpriteMaterial({ map: texture(T, spot), blending: T.AdditiveBlending, transparent: true, depthWrite: false, fog: false }), flashes = [[1.95, -3], [-2.36, 1.5]].map(([y, z]) => { const b = new T.Sprite(beacon); b.position.set(0, y, z); b.scale.setScalar(1.7); b.renderOrder = 56; g.add(b); return b; });

  // The flying boom. The outer tube swings on its hinge; the inner tube slides out of it to reach the jet.
  const boom = new T.Group(), inner = new T.Group(), tubeSkin = canvas(8, 256, c => { const at = (a, b, k) => { c.fillStyle = k; c.fillRect(0, a * 256, 8, (b - a) * 256); }; at(0, .74, '#4c5358'); at(.74, .93, '#dfe1dd'); at(.93, 1, '#2a2e31'); }), pipeSkin = canvas(8, 256, c => { const at = (a, b, k) => { c.fillStyle = k; c.fillRect(0, a * 256, 8, (b - a) * 256); }; at(0, 1, '#b7b4ab'); at(.42, .56, '#b7372c'); at(.56, .64, '#d9b53a'); at(.64, .76, '#3f8f57'); at(.76, .84, '#d9b53a'); at(.84, .92, '#b7372c'); });
  const alongZ = (r0, r1, len) => { const c = new T.CylinderGeometry(r0, r1, len, 14); c.rotateX(-Math.PI / 2); c.translate(0, 0, len / 2); return c; };
  const outer = new T.Mesh(alongZ(.3, .21, 8), std({ map: texture(T, tubeSkin), color: tubeSkin ? 0xffffff : 0x4c5358, metalness: .15 })); outer.scale.set(.82, 1.15, 1); boom.add(outer);
  const pipe = new T.Mesh(alongZ(.115, .105, 7.6), std({ map: texture(T, pipeSkin), color: pipeSkin ? 0xffffff : 0xb7b4ab, roughness: .35, metalness: .4 })); const tip = new T.Mesh(turned(T, [[7.55, .1], [7.6, .19], [7.82, .19], [7.86, .12], [8.02, .1], [8.04, .01]], 14), M.dark); inner.add(pipe, tip); boom.add(inner);
  const fins = joiner(T); for (const s of [1, -1]) for (const top of [1, -1]) fins.add(sheet(T, 5, 8, (i, j) => { const l = 5.8 + i * .55, t = 7.05 + i * .35, q = .18 + i * 1.75, y = top * .055 * Math.sin(Math.PI * Math.pow(j, .7)), a = .74; return [s * (q * Math.cos(a) - y * Math.sin(a)), q * Math.sin(a) + y * Math.cos(a), l + j * (t - l), i, j]; }, (s > 0) !== (top > 0)));
  boom.add(fins.mesh(std({ color: 0x23272a }))); boom.position.set(...PIVOT); g.add(boom); boom.traverse(o => { if (o.isMesh) o.castShadow = true; }); g.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial && !o.material.transparent) o.castShadow = o.receiveShadow = true; });
  // A puff of spilled fuel as the nozzle lets go.
  const mist = new T.Sprite(new T.SpriteMaterial({ map: texture(T, canvas(64, 64, c => { const k = c.createRadialGradient(32, 32, 2, 32, 32, 32); k.addColorStop(0, 'rgba(255,255,255,.8)'); k.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = k; c.fillRect(0, 0, 64, 64); })), transparent: true, depthWrite: false, opacity: 0 })); mist.renderOrder = 57; mist.visible = false; g.add(mist);

  const to = new T.Vector3(), pose = { pitch: .52, yaw: 0, len: BOOM.rest }; let time = 0, held = false, puff = 1;
  const level = (v, a) => Math.abs(v) < a ? 0 : Math.sign(v) * (Math.abs(v) < a * 3 ? 1 : Math.abs(v) < a * 8 ? 2 : 3);
  /** `at` is the jet's fuel door in the tanker's axes. The boom follows it whenever it is within reach. */
  function update(dt, { at, connected = false, below = 0, behind = 999, exact = 2.5, exactBack = 2.5 } = {}) {
    time += dt; const pulse = Math.pow(Math.max(0, Math.sin(time * 3.6)), 12); for (const f of flashes) f.scale.setScalar(.25 + 1.6 * pulse);
    let pitch = .52 + Math.sin(time * .7) * .012, yaw = Math.sin(time * .53) * .012, len = BOOM.rest;
    if (at) { to.set(at[0] - PIVOT[0], at[1] - PIVOT[1], at[2] - PIVOT[2]); const d = to.length(), p = Math.atan2(-to.y, to.z), y = Math.atan2(to.x, to.z);
      if (d < 45 && to.z > 0) { pitch = Math.max(.3, Math.min(.95, p)); yaw = Math.max(-.4, Math.min(.4, y)); len = connected || d < BOOM.max + .5 ? Math.max(BOOM.min, Math.min(BOOM.max, connected ? d : d - 1.1)) : BOOM.rest + 1.4; } }
    const k = 1 - Math.exp(-dt * (connected ? 9 : 2.2)); pose.pitch += (pitch - pose.pitch) * k; pose.yaw += (yaw - pose.yaw) * k; pose.len += (len - pose.len) * k;
    boom.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ'); inner.position.z = pose.len - 8.04;
    if (held && !connected) puff = 0; held = connected; puff = Math.min(1, puff + dt / 1.6); mist.visible = puff < 1;
    if (mist.visible) { boom.updateMatrix(); mist.position.set(0, 0, pose.len + puff * 9).applyMatrix4(boom.matrix); mist.scale.setScalar(.6 + puff * 4); mist.material.opacity = .7 * (1 - puff); }
    setLights(level(below, exact), level(behind, exactBack), connected);
  }
  update(0); g.userData = { update, pose, boom };
  return g;
}
