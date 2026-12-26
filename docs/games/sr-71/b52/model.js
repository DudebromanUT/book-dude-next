// The B-52D, drawn in code: 156 ft 7 in long, 185 ft span, 48 ft 4 in high, eight J57 engines in four pairs, wheels in a row under the body.
// Local axes: x right, y up, -z forward. Station s = metres behind the nose; z = s - NOSE. Shapes between published sizes are judged by eye.
// Painted as in Vietnam: green and tan on top, black below and on the tail, so that searchlights could not find it.
import { drawBadge } from '../suitup/noseart.js';
import { detailMap, detailed, createLamps } from '../js/skin.js';
export const NOSE = 21, LEN = 47.7, HALF = 28.2, RACK_X = 6.4;
const TAU = Math.PI * 2, PODS = [10.4, 18.2], TANK_X = 20.9, OUTRIGGER_X = 22.6;

// station, half width, height above the centre line, depth below it, centre line
const HULL = [[0, .02, .02, .02, -.62], [.12, .34, .32, .4, -.62], [.5, .74, .66, .84, -.56], [1.2, 1.06, .98, 1.16, -.44], [2.2, 1.28, 1.32, 1.46, -.3], [3.1, 1.4, 1.72, 1.64, -.17], [4, 1.47, 1.98, 1.76, -.06], [5.2, 1.5, 1.98, 1.86, 0], [8, 1.5, 1.9, 1.95, 0],
  [30, 1.5, 1.9, 1.95, 0], [34, 1.44, 1.84, 1.72, .06], [38, 1.26, 1.6, 1.32, .22], [42, 1.0, 1.22, .92, .42], [45, .8, .92, .7, .56], [47, .66, .74, .6, .62], [47.55, .46, .5, .42, .62], [LEN, .03, .03, .03, .62]];
function hullAt(s) { let i = 1; while (i < HULL.length - 1 && s > HULL[i][0]) i++; const a = HULL[i - 1], b = HULL[i], t = Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0]))), e = t * t * (3 - 2 * t) * .35 + t * .65; return a.slice(1).map((v, k) => v + (b[k + 1] - v) * e); }
/** A point on the skin. a = 0 on the spine, positive to the right, PI at the belly. The sides are flatter than a circle. */
export function skinAt(s, a, out = 0) { const [w, up, dn, y] = hullAt(s), c = Math.cos(a), n = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), 2.5) + Math.pow(Math.abs(n), 2.5), -1 / 2.5); return [n * k * (w + out), y + c * k * ((c > 0 ? up : dn) + out), s - NOSE]; }
export const wing = { y: x => 1.32 + x * .044, le: x => 12.4 + x * .752, te: x => x < 9 ? 22.2 + x * .47 : 26.43 + (x - 9) * .555 };

export function createB52(THREE) {
  const root = new THREE.Group(); root.rotation.order = 'YXZ'; root.name = 'B-52D';
  let seed = 52; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t; };

  // ---------- camouflage, seen from above ----------
  const skin = canvas(2048, 2048, (c, W, H) => {
    const px = x => (x / (2 * HALF) + .5) * W, py = s => s / LEN * H, kx = W / (2 * HALF), ky = H / LEN;
    c.fillStyle = '#4c5638'; c.fillRect(0, 0, W, H);
    const blob = (x, s, r, col) => { c.fillStyle = col; c.beginPath(); const n = 26, p = rnd() * 9, q = rnd() * 9; for (let i = 0; i <= n; i++) { const a = i / n * TAU, d = r * (1 + .28 * Math.sin(a * 2 + p) + .17 * Math.sin(a * 3 + q)); c.lineTo(px(x + Math.cos(a) * d * 1.25), py(s + Math.sin(a) * d)); } c.fill(); };
    for (const [x, s, r, k] of [[-22, 32, 4, 0], [-14, 26, 3.6, 1], [-8, 21, 3.3, 0], [-1, 9, 3, 1], [1, 17, 3.4, 0], [-1, 25, 2.6, 1], [0, 33, 3.4, 0], [7, 19, 3, 1], [13, 24, 3.8, 0], [19, 30, 3.2, 1], [25, 34, 3.4, 0], [-26, 36, 2.6, 1], [0, 2.4, 2, 0], [-5, 42, 2.4, 1], [5, 41, 2.2, 0], [-18, 29, 2.4, 1], [10, 28, 2, 1], [-4, 17, 1.8, 1], [0, 40, 1.8, 1]]) blob(x, s, r, k ? '#2f3b28' : '#8a7550');
    for (let i = 0; i < 1500; i++) { const g = rnd() > .5 ? 255 : 0; c.fillStyle = `rgba(${g},${g},${g},${.012 + rnd() * .03})`; c.fillRect(rnd() * W, rnd() * H, 5 + rnd() * 40, 10 + rnd() * 110); }
    c.strokeStyle = 'rgba(14,16,12,.42)'; c.lineWidth = 1.2; for (let s = 1.4; s < LEN; s += 1.5) { c.beginPath(); c.moveTo(px(-1.6), py(s)); c.lineTo(px(1.6), py(s)); c.stroke(); }
    for (let x = 2.4; x < HALF; x += 1.35) for (const q of [-1, 1]) { c.beginPath(); c.moveTo(px(x * q), py(wing.le(x))); c.lineTo(px((x - 1.1) * q), py(wing.te(x - 1.1))); c.stroke(); }
    for (const u of [.16, .42, .68, .74]) for (const q of [-1, 1]) { c.beginPath(); for (let x = 1.5; x < HALF; x += 1) { const l = wing.le(x), t = wing.te(x); c.lineTo(px(x * q), py(l + (t - l) * u)); } c.stroke(); }
    for (const [x, w] of [[5.4, 6], [15.2, 5]]) for (const q of [-1, 1]) { c.strokeRect(px(q * x) - w * kx / 2, py(wing.te(x) - 2.6), w * kx, 2.2 * ky); }
    for (const x of PODS) for (const q of [-1, 1]) for (const o of [-.62, .62]) { const g = c.createLinearGradient(0, py(wing.le(x)), 0, py(wing.te(x) + 1)); g.addColorStop(0, 'rgba(15,13,11,0)'); g.addColorStop(1, 'rgba(15,13,11,.34)'); c.fillStyle = g; c.fillRect(px(q * x + o) - .4 * kx, py(wing.le(x)), .8 * kx, 11 * ky); }
    const star = (x, s, r) => { c.save(); c.translate(px(x), py(s)); c.scale(kx, ky); c.fillStyle = '#c9c7b8'; c.fillRect(-r * 1.95, -r * .27, r * 3.9, r * .54); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = '#23262c'; c.beginPath(); c.arc(0, 0, r * .9, 0, 7); c.fill(); c.fillStyle = '#c9c7b8'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .36 : r * .9; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); c.restore(); };
    star(-23.6, 33.2, .8);
    c.fillStyle = '#0a0b0a'; c.fillRect(px(-.24), py(5.4), .48 * kx, .7 * ky); c.strokeStyle = '#c9c7b8'; c.lineWidth = 3; c.strokeRect(px(-.6), py(5.1), 1.2 * kx, 1.4 * ky);   // refueling door
  });
  const std = o => new THREE.MeshStandardMaterial({ roughness: .62, metalness: .12, ...o });
  // ---------- panel grooves, fasteners, hatches ----------
  const px = x => (x / (2 * HALF) + .5) * 2048, py = s => s / LEN * 2048, kx = px(1) - px(0), ky = py(1);
  const lines = d => { d.sheets(520, 10, 60, 14, 110, .34);
    for (let s = 1.4; s < LEN; s += 1.5) { d.seam([[px(-1.6), py(s)], [px(1.6), py(s)]]); d.rivets(px(-1.6), py(s) + 3, px(1.6), py(s) + 3, 4, .6); } for (const x of [-.95, -.4, .4, .95]) d.seam([[px(x), py(1)], [px(x), py(46)]], 1.2);
    for (let x = 2.4; x < HALF; x += 1.35) for (const q of [-1, 1]) { d.seam([[px(x * q), py(wing.le(x))], [px((x - 1.1) * q), py(wing.te(x - 1.1))]]); d.rivets(px(x * q) + 3, py(wing.le(x)), px((x - 1.1) * q) + 3, py(wing.te(x - 1.1)), 5, .6); }
    for (const u of [.16, .42, .68, .74]) for (const q of [-1, 1]) { const line = []; for (let x = 1.5; x < HALF; x += 1) { const l = wing.le(x), t = wing.te(x); line.push([px(x * q), py(l + (t - l) * u)]); } d.seam(line, u > .6 ? 3 : 1.6, u > .6 ? .9 : .5); }
    for (const q of [-1, 1]) for (const u of [.2, .5, .74]) d.seam([[px(q * .4), py(38.9 + 5.5 * u)], [px(q * 7.9), py(45.2 + 1.5 * u)]]); };
  const topMap = detailMap(THREE, 2048, 2048, { rough: .64, metal: .10 }, d => { lines(d); for (const [x, w] of [[5.4, 6], [15.2, 5]]) for (const q of [-1, 1]) d.door(px(q * x) - w * kx / 2, py(wing.te(x) - 2.6), w * kx, 2.2 * ky, 3); for (const x of [11.5, 13, 14.5, 16]) for (const q of [-1, 1]) d.door(px(q * x) - .6 * kx, py(wing.le(x) + (wing.te(x) - wing.le(x)) * .58), 1.2 * kx, .9 * ky, 2); d.door(px(-.5), py(4.9), kx, ky * .9); d.door(px(-.5), py(6.3), kx, ky * .9); });   // flaps, spoilers, escape hatches
  const lowMap = detailMap(THREE, 2048, 2048, { rough: .50, metal: .16, scale: .5 }, d => { lines(d); for (const s of [13.2, 28.6]) for (const q of [-1.3, .25]) d.door(px(q), py(s), 1.05 * kx, 2.6 * ky, 3.5); d.door(px(-1.05), py(18.1), 2.1 * kx, 8.6 * ky, 4); d.seam([[px(0), py(18.1)], [px(0), py(26.7)]], 4, .9); });
  const podMap = detailMap(THREE, 256, 256, { rough: .48, metal: .20 }, d => { d.sheets(60, 10, 70, 10, 50, .4); for (const y of [48, 96, 150, 205]) { d.seam([[0, y], [256, y]], 2); d.rivets(0, y + 4, 256, y + 4, 6, .7); } for (const x of [0, 85, 170]) d.seam([[x, 0], [x, 256]], 2); for (const x of [30, 120, 200]) d.door(x, 110, 24, 26, 1.5); });
  const finMap = detailMap(THREE, 512, 512, { rough: .5, metal: .16 }, d => { d.sheets(90, 20, 140, 20, 120, .34); for (let y = 40; y < 512; y += 52) { d.seam([[0, y], [512, y]], 1.8); d.rivets(0, y + 4, 512, y + 4, 7, .7); } for (const x of [90, 200, 300]) d.seam([[x, 0], [x, 512]], 1.6); d.seam([[430, 20], [430, 480]], 5, .95); });
  const paint = std({ map: skin, color: 0xffffff, ...detailed(topMap, .035) }), belly = std({ color: 0x17181c, ...detailed(lowMap, .06) }), finLook = std({ color: 0x17181c, ...detailed(finMap, .05) }), plain = std({ color: 0x15161a, ...detailed(podMap, .04) }), metal = std({ color: 0x77716a, roughness: .4, metalness: .8, side: THREE.DoubleSide }), dark = std({ color: 0x050506, roughness: .9, side: THREE.DoubleSide }), glass = std({ color: 0x0c1218, roughness: .06, metalness: .7, envMapIntensity: 2.2 }), olive = std({ color: 0x3c4230, roughness: .7 }), rubber = std({ color: 0x2b2c2e, roughness: .9 });
  // The long wings hang down when parked and bend upward in flight, taking engines and tanks with them.
  const flex = { value: 0 }, bend = m => { m.onBeforeCompile = sh => { sh.uniforms.uFlex = flex; sh.vertexShader = 'uniform float uFlex;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nif (position.z < 16.0 || abs(position.x) > 9.0) { float fx = max(0.0, abs(position.x) - 1.5) / 26.7; transformed.y += uFlex * fx * fx; }'); }; m.customProgramCacheKey = () => 'b52-flex'; return m; };
  for (const m of [paint, plain, metal, dark, olive, belly]) bend(m);

  // ---------- pieces that share a material become one mesh ----------
  const bins = new Map(), put = (mat, geo, m4) => { let g = geo.index ? geo.toNonIndexed() : geo; if (m4) g.applyMatrix4(m4); if (!bins.has(mat)) bins.set(mat, []); bins.get(mat).push(g); };
  const at = (x, y, z, rx = 0, ry = 0, rz = 0, k = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(k, k, k));
  function sheet(rows, cols, f, flip, own) {
    const p = [], uv = [], ix = []; for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const q = f(i / rows, j / cols); p.push(q[0], q[1], q[2]); own ? uv.push(j / cols, i / rows) : uv.push(q[0] / (2 * HALF) + .5, (q[2] + NOSE) / LEN); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; flip ? ix.push(a, b, a + 1, a + 1, b, b + 1) : ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }
  const turned = (pts, seg = 18) => new THREE.LatheGeometry(pts.map(([z, r]) => new THREE.Vector2(r, z)), seg).rotateX(Math.PI / 2);
  const st = t => LEN * (t < .16 ? t * t / .16 * .7 + t * .3 : t > .94 ? 1 - Math.pow((1 - t) / .06, 1.6) * .06 : t);

  const EDGE = 1.12;                                                     // how far around from the spine the camouflage goes
  put(paint, sheet(80, 20, (i, j) => { const s = st(i); return skinAt(s, (j * 2 - 1) * EDGE); }, true)); put(belly, sheet(80, 30, (i, j) => skinAt(st(i), EDGE + j * (TAU - 2 * EDGE)), true));
  put(plain, sheet(12, 20, (i, j) => skinAt(st(i * .145), (j * 2 - 1) * (EDGE + .03), .012), true));   // black radar nose
  const pane = (s0, s1, a0, a1, lean = 0) => { for (const q of [-1, 1]) put(glass, sheet(5, 5, (i, j) => { const k = j; return skinAt(s0 + i * (s1 - s0) + lean * k, q * (a0 + k * (a1 - a0)), .03); }, q > 0)); };
  pane(2.62, 3.35, .05, .5, .1); pane(2.8, 3.62, .56, .92, .12); pane(3.72, 4.42, .62, 1.0, .05); pane(4.52, 5.1, .66, .98); pane(3.5, 4.1, .1, .42);
  put(dark, turned([[-.35, .28], [.4, .2], [.42, .01]], 14), at(0, .62, 47.2 - NOSE)); for (const [x, y] of [[-.13, .1], [.13, .1], [-.13, -.1], [.13, -.1]]) put(metal, new THREE.CylinderGeometry(.03, .03, 1.1, 6).rotateX(Math.PI / 2), at(x, .62 + y, 48 - NOSE)); // the tail gunner's four guns
  for (const q of [-1, 1]) put(glass, sheet(3, 4, (i, j) => skinAt(45.9 + i * .6, q * (.35 + j * .7), .03), q > 0));

  // ---------- wings and tail ----------
  const foil = u => 1.45 * Math.sqrt(u) - .62 * u - 1.2 * u * u + .37 * u * u * u, cosine = j => (1 - Math.cos(j * Math.PI)) / 2;
  for (const q of [1, -1]) for (const top of [1, -1]) put(top > 0 ? paint : belly, sheet(34, 16, (i, j) => { const x = i * HALF, u = cosine(j), l = wing.le(x) + Math.max(0, i - .97) * 30, t = wing.te(x), c = t - l; return [q * x, wing.y(x) + top * c * (.105 - .055 * i) * foil(u) * (top > 0 ? 1.1 : .75) * (i > .985 ? .4 : 1) + (.5 - u) * c * .09, l + u * c - NOSE]; }, (q > 0) !== (top > 0)));
  for (const q of [1, -1]) for (const top of [1, -1]) put(top > 0 ? paint : belly, sheet(12, 12, (i, j) => { const x = .4 + i * 7.55, u = cosine(j), l = 38.6 + x * .84, t = 44.4 + x * .3; return [q * x, 1.0 + x * .03 + top * (.27 - .16 * i) * foil(u), l + u * (t - l) - NOSE]; }, (q > 0) !== (top > 0)));
  for (const q of [1, -1]) put(finLook, sheet(18, 14, (i, j) => { const h = i * 9.55, u = cosine(j), l = i < .1 ? 31.2 + i * 37 : 34.9 + (i - .1) * 7.9, t = 44.6 + i * 1.7; return [q * (.34 - .2 * i) * foil(u) * Math.min(1, (1.001 - i) * 40), 1.4 + h, l + u * (t - l) - NOSE]; }, q > 0, true));

  // ---------- small parts: window frames, aerials, sensor bumps, air scoops, little fins on the wing ----------
  for (const q of [-1, 1]) for (const [s0, a0, a1] of [[2.56, .03, .52], [3.36, .03, .96], [3.66, .54, 1.02], [4.43, .58, 1.02], [5.12, .62, 1.0]]) put(olive, sheet(1, 6, (i, j) => skinAt(s0 + i * .07 + .1 * j, q * (a0 + j * (a1 - a0)), .045), q > 0));
  const bump = (x, y, s, w, h, l, m = plain) => put(m, new THREE.SphereGeometry(1, 12, 8).scale(w, h, l), at(x, y, s - NOSE));
  bump(0, -1.42, 1.9, .42, .30, .62); for (const q of [-1, 1]) { bump(q * .72, -.95, 1.5, .24, .24, .5); bump(q * .95, .55, 1.35, .16, .16, .42); bump(q * 1.42, .55, 9.6, .12, .3, 1.5); bump(q * .78, .3, 45.4, .16, .16, .7); }
  for (const [s, h] of [[8.4, .5], [11.2, .38], [26, .5], [31.5, .42]]) { const y = skinAt(s, 0)[1]; put(plain, new THREE.BoxGeometry(.05, h, .5), at(0, y + h / 2 - .04, s - NOSE, -.35)); } for (const s of [9.8, 12.2, 33]) { const y = skinAt(s, Math.PI)[1]; put(plain, new THREE.BoxGeometry(.05, .4, .42), at(0, y - .16, s - NOSE, .35)); }
  for (const q of [-1, 1]) for (let i = 0; i < 9; i++) { const x = 14 + i * 1.3, l = wing.le(x), c = wing.te(x) - l; put(plain, new THREE.BoxGeometry(.03, .2, .3), at(q * x, wing.y(x) + c * .068 + .1, l + c * .34 - NOSE, 0, q * .35)); }
  const lamps = createLamps(THREE, [[0, 1.98, 27 - NOSE, 0xff2010, .13, 3.1], [0, -2.06, 12.5 - NOSE, 0xff2010, .13, 3.1], [0, 1.0, LEN - NOSE, 0xfff0d8, .09], [-HALF, 2.6, 33.9 - NOSE, 0xff2418, .12], [HALF, 2.6, 33.9 - NOSE, 0x18ff5a, .12]]), tips = lamps.group.children.slice(3); root.add(lamps.group);

  // ---------- engines, tanks, bomb racks ----------
  const exhaust = [];
  for (const q of [-1, 1]) for (const x of PODS) {
    const y = wing.y(x) - 1.75, z = wing.le(x) - 2.6 - NOSE;
    for (const o of [-.62, .62]) { const X = q * x + o; put(plain, turned([[-2.3, .5], [-2.1, .6], [-1.2, .69], [.4, .7], [1.5, .6], [2.5, .43]]), at(X, y, z)); put(metal, turned([[-2.05, .44], [-2.34, .47], [-2.3, .52], [-2.05, .61]]), at(X, y, z)); put(metal, turned([[2.45, .44], [2.95, .36], [2.9, .3], [2.4, .3]]), at(X, y, z)); put(dark, new THREE.CircleGeometry(.47, 18), at(X, y, z - 1.95, 0, Math.PI)); put(dark, new THREE.CircleGeometry(.32, 16), at(X, y, z + 2.6)); put(metal, turned([[-2.3, .02], [-1.95, .18]], 12), at(X, y, z)); exhaust.push([X, y, z + 3]); }
    put(plain, new THREE.BoxGeometry(1.1, .7, 3.4), at(q * x, y, z));
    for (const f of [1, -1]) put(plain, sheet(5, 8, (i, j) => { const l = -1.6 + i * 2.6, t = 2.2 + i * 3.6; return [q * x + f * .17 * Math.sin(Math.PI * Math.pow(j, .7)), y + .4 + i * 1.25, z + l + j * (t - l)]; }, f > 0));
  }
  for (const q of [-1, 1]) { const X = q * TANK_X, z = wing.le(TANK_X) + .4 - NOSE; put(plain, turned([[-3.9, .02], [-3.4, .3], [-2.2, .56], [0, .66], [2, .56], [3.6, .24], [4.1, .02]]), at(X, wing.y(TANK_X) - 1.05, z)); put(plain, new THREE.BoxGeometry(.14, .9, 3), at(X, wing.y(TANK_X) - .5, z + .4)); }
  for (const q of [-1, 1]) { const X = q * RACK_X, z = wing.le(RACK_X) + 2.2 - NOSE; put(plain, new THREE.BoxGeometry(.3, .8, 6), at(X, wing.y(RACK_X) - .85, z)); }
  const bombGeo = (() => { const list = [turned([[-1.1, .01], [-.8, .12], [-.35, .19], [.35, .19], [.95, .09], [1.2, .08]], 10), new THREE.BoxGeometry(.42, .03, .34).translate(0, 0, 1.05), new THREE.BoxGeometry(.03, .42, .34).translate(0, 0, 1.05)]; return join(list); })();
  function join(list) { const g = new THREE.BufferGeometry(), all = list.map(g => g.index ? g.toNonIndexed() : g); for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2]]) { let len = 0; for (const a of all) len += a.attributes[n].array.length; const out = new Float32Array(len); let i = 0; for (const a of all) { out.set(a.attributes[n].array, i); i += a.attributes[n].array.length; } g.setAttribute(n, new THREE.BufferAttribute(out, k)); } return g; }
  const mesh = (geo, mat, parent = root) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  const parts = new Map(); for (const [mat, list] of bins) parts.set(mat, mesh(join(list), mat));
  const racks = new THREE.InstancedMesh(bombGeo, olive, 24); { let n = 0; for (const q of [-1, 1]) for (const row of [0, 1]) for (const col of [-1, 0, 1]) for (const e of [0, 1]) racks.setMatrixAt(n++, at(q * RACK_X + col * .46, wing.y(RACK_X) - 1.3 - row * .45 - (col ? 0 : .12), wing.le(RACK_X) + .8 + e * 2.7 - NOSE)); } racks.frustumCulled = false; racks.castShadow = true; root.add(racks);

  // ---------- bomb bay: two long doors, and a dark hole behind them ----------
  const bay = new THREE.Group(), doors = []; root.add(bay); { const hole = mesh(new THREE.PlaneGeometry(2.0, 8.6).rotateX(Math.PI / 2), dark, bay); hole.position.set(0, -1.965, 22.4 - NOSE); for (const q of [-1, 1]) { const d = new THREE.Group(); d.position.set(q * 1.05, -1.86, 22.4 - NOSE); mesh(new THREE.BoxGeometry(1.04, .07, 8.6).translate(-q * .52, 0, 0), std({ color: 0x23251f, side: THREE.DoubleSide }), d); bay.add(d); doors.push([d, q]); } }

  // ---------- markings ----------
  const art = new THREE.Group(); root.add(art); { const badge = canvas(512, 512, c => drawBadge(c)); const m = new THREE.MeshStandardMaterial({ map: badge, transparent: true, depthWrite: false, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    for (const q of [-1, 1]) { const n = 12, P = [], U = [], I = []; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { P.push(...skinAt(6.3 + i / n * 1.9, q * (1.18 + j / n * 1.0), .02)); U.push(i / n, j / n); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; q < 0 ? I.push(a, b, a + 1, a + 1, b, b + 1) : I.push(a, a + 1, b, a + 1, b + 1, b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const b = new THREE.Mesh(g, m); b.receiveShadow = true; art.add(b); }
    const num = canvas(256, 64, c => { c.fillStyle = '#b5402c'; c.font = '700 54px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('60972', 128, 34); }); num.flipY = true; num.needsUpdate = true;
    for (const q of [-1, 1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(3.4, .85), new THREE.MeshStandardMaterial({ map: num, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 })); d.position.set(q * .36, 5.6, 42.2 - NOSE); d.rotation.set(0, q * Math.PI / 2, 0); art.add(d); } }

  // ---------- wheels: four pairs in line under the body, and a little one near each wingtip ----------
  const steel = std({ color: 0xaaadaf, roughness: .4, metalness: .6 }), legs = [];
  const leg = (x, s, top, r, wheels, w, fold) => { const g = new THREE.Group(), L = 3.75 + top - r; g.position.set(x, top, s - NOSE); root.add(g); mesh(new THREE.CylinderGeometry(.13, .11, L, 10), steel, g).position.y = -L / 2;
    for (const o of wheels) { const t = mesh(new THREE.CylinderGeometry(r, r, w, 22), rubber, g); t.rotation.z = Math.PI / 2; t.position.set(o, -L, 0); const h = mesh(new THREE.CylinderGeometry(r * .5, r * .5, w + .02, 14), steel, g); h.rotation.z = Math.PI / 2; h.position.copy(t.position); } legs.push({ g, fold }); return g; };
  for (const s of [14.4, 29.7]) for (const q of [-1, 1]) leg(q * 1.0, s + (q > 0 ? .35 : -.35), -1.6, .68, [-.32, .32], .36, ['x', 1.45]);
  const outer = [-1, 1].map(q => leg(q * OUTRIGGER_X, wing.te(OUTRIGGER_X) - 2.2, wing.y(OUTRIGGER_X) - .3, .4, [0], .26, ['z', q * 1.5]));

  // ---------- drag chute, engine smoke, soft shadow on the ground ----------
  const chute = new THREE.Group(); chute.visible = false; root.add(chute); { const pts = []; for (let i = 0; i <= 14; i++) { const a = .13 + i / 14 * 1.5; pts.push(new THREE.Vector2(Math.sin(a) * 6.7, Math.cos(a) * 4.2)); } const g = new THREE.LatheGeometry(pts, 32).rotateX(Math.PI / 2); mesh(g, std({ color: 0xe6e2d2, side: THREE.DoubleSide, roughness: .95 }), chute).position.z = 30; const lp = []; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; lp.push(0, 0, 0, Math.cos(a) * 6.7, Math.sin(a) * 6.7, 30); } chute.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)), new THREE.LineBasicMaterial({ color: 0xcfcab8 }))); chute.position.set(0, .8, 46.5 - NOSE); }
  const puff = canvas(16, 256, (c, w, h) => { for (let y = 0; y < h; y++) { const g = c.createLinearGradient(0, 0, w, 0), a = .52 * Math.min(1, y / 8) * Math.pow(1 - y / h, 1.3); g.addColorStop(0, 'rgba(38,34,30,0)'); g.addColorStop(.5, `rgba(38,34,30,${a})`); g.addColorStop(1, 'rgba(38,34,30,0)'); c.fillStyle = g; c.fillRect(0, y, w, 1); } }); puff.flipY = true; puff.needsUpdate = true;
  const smokeGeo = join(exhaust.flatMap(([x, y, z]) => [0, Math.PI / 2].map(r => new THREE.PlaneGeometry(1.7, 95).rotateX(-Math.PI / 2).rotateZ(r).translate(x, y, z + 47.5)))), smokeM = bend(new THREE.MeshBasicMaterial({ map: puff, transparent: true, depthWrite: false, side: THREE.DoubleSide })), smoke = new THREE.Mesh(smokeGeo, smokeM); smoke.frustumCulled = false; smoke.renderOrder = 55; root.add(smoke);
  const blob = canvas(256, 256, c => { c.filter = 'blur(2px)'; c.fillStyle = '#000'; const X = x => (x / 62 + .5) * 256, Y = s => (s + 4) / 56 * 256; c.fillRect(X(-1.5), Y(.6), X(1.5) - X(-1.5), Y(46) - Y(.6)); for (const q of [-1, 1]) { c.beginPath(); c.moveTo(X(0), Y(12.4)); c.lineTo(X(q * HALF), Y(wing.le(HALF))); c.lineTo(X(q * HALF), Y(wing.te(HALF))); c.lineTo(X(0), Y(22.5)); c.fill(); c.beginPath(); c.moveTo(X(0), Y(38.6)); c.lineTo(X(q * 7.9), Y(45.2)); c.lineTo(X(q * 7.9), Y(46.8)); c.lineTo(X(0), Y(44.5)); c.fill(); for (const x of PODS) c.fillRect(X(q * x - 1.2), Y(wing.le(x) - 5), X(2.4) - X(0), Y(6) - Y(0)); } });
  blob.flipY = true; blob.needsUpdate = true;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(62, 56).rotateX(-Math.PI / 2).translate(0, 0, 24 - NOSE), new THREE.MeshBasicMaterial({ map: blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60, fog: false })); shadow.renderOrder = 20;

  function update(s, dt) {
    root.position.set(0, s.y, 0); root.rotation.set(s.pitchRad, -s.headingRad, -s.rollRad); lamps.update(dt); for (const m of tips) m.position.y = wing.y(HALF) + flex.value;
    const lift = s.onGround ? Math.min(1, s.speed / 85) ** 2 : Math.min(1.35, Math.max(.6, s.g)); flex.value += (-1.0 + 2.9 * lift - flex.value) * Math.min(1, dt * 2.2 || 1);
    legs.forEach(l => { l.g.visible = s.gear > .02; l.g.rotation[l.fold[0]] = l.fold[1] * (1 - s.gear); });
    const tip = Math.pow((OUTRIGGER_X - 1.5) / 26.7, 2) * flex.value; for (const g of outer) { g.position.y = wing.y(OUTRIGGER_X) - .3 + tip; g.scale.y = s.onGround ? Math.max(.7, (wing.y(OUTRIGGER_X) - .3 + tip + 3.75) / (wing.y(OUTRIGGER_X) - .3 + 3.75)) : 1; }
    chute.visible = s.chute > .02; chute.scale.set(.15 + .85 * s.chute, .15 + .85 * s.chute, .4 + .6 * s.chute);
    const open = s.bay || 0; bay.visible = open > .02; for (const [d, q] of doors) d.rotation.z = q * 1.5 * open;
    racks.visible = (s.loadLb || 0) > 20000; smoke.visible = s.fuelLb > 0; smokeM.opacity = .25 + .75 * s.throttle; smoke.scale.z = .25 + .75 * Math.min(1, s.speed / 120);
  }
  /** Another bomber beside this one, wheels up. It shares every shape and paint, so it costs little. */
  function wingman() { const was = [...legs.map(l => l.g), chute, bay].map(o => [o, o.visible]); for (const [o] of was) o.visible = false; const seen = root.visible; root.visible = true; const g = root.clone(true); root.visible = seen; for (const [o, v] of was) o.visible = v; g.traverse(o => { o.castShadow = o.receiveShadow = false; }); return g; }
  return { root, shadow, update, wingman, bombGeo, bombMat: olive, materials: { paint, plain, glass, dark, metal }, dimensions: { NOSE, LEN, HALF, NAC_X: 14.3 }, cuts: { tip: 19.6, pod: 4.6, nose: 11.5, middle: 30 },
    view: { dist: 88, up: 5.5, size: 47, side: 58, eye: [.55, 1.75, 3.4 - NOSE], shadow: 40, show: 78 } };
}
