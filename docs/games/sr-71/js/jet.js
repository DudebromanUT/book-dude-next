import { detailMap, detailed, joinShapes, place, createLamps } from './skin.js';
// The aircraft, drawn in code from published dimensions: 107 ft 5 in long, 55 ft 7 in span, 18 ft 6 in high.
// Local axes: x right, y up, -z forward. Station s = metres behind the nose tip; z = s - NOSE.
// Shapes between the published dimensions are estimated by eye from photographs.
const NOSE = 20, LEN = 32.74, HALF = 8.47, NAC_X = 4.75, NAC_Y = 0.05;

function lerpTable(rows, s) {
  if (s <= rows[0][0]) return rows[0].slice(1);
  for (let i = 1; i < rows.length; i++) if (s <= rows[i][0]) {
    const a = rows[i - 1], b = rows[i], p = rows[Math.max(0, i - 2)], n = rows[Math.min(rows.length - 1, i + 1)], t = (s - a[0]) / (b[0] - a[0]);
    return a.slice(1).map((v, k) => {           // smooth curve through the table
      const m0 = i > 1 ? (b[k + 1] - p[k + 1]) / (b[0] - p[0]) * (b[0] - a[0]) : b[k + 1] - v;
      const m1 = i < rows.length - 1 ? (n[k + 1] - v) / (n[0] - a[0]) * (b[0] - a[0]) : b[k + 1] - v;
      const t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k + 1] + (t3 - t2) * m1;
    });
  }
  return rows.at(-1).slice(1);
}

// station: chine half-width, height above the chine line, depth below it, chine line y
const BODY = [
  [0, 0.02, 0.02, 0.02, -0.10], [0.6, 0.16, 0.14, 0.13, -0.10], [2, 0.50, 0.40, 0.33, -0.08], [4, 0.98, 0.66, 0.52, -0.05], [6, 1.32, 0.86, 0.66, -0.03],
  [8, 1.55, 0.98, 0.76, -0.02], [11, 1.72, 1.02, 0.82, 0], [15, 1.88, 0.98, 0.84, 0], [18, 1.95, 0.95, 0.84, 0], [20, 1.62, 0.93, 0.80, 0],
  [23, 1.22, 0.88, 0.74, 0], [27, 1.02, 0.72, 0.60, 0], [30, 0.66, 0.46, 0.40, 0], [LEN, 0.04, 0.04, 0.04, 0.02]];

export function createJet(THREE) {
  const root = new THREE.Group(); root.rotation.order = 'YXZ'; root.name = 'SR-71';
  const V = (x, y, s) => [x, y, s - NOSE];

  // ---------- skin picture: panel lines, stains and markings, seen from above ----------
  const W = 1024, HH = 2048, cv = document.createElement('canvas'); cv.width = W * 1.5; cv.height = HH * 1.5;
  const c = cv.getContext('2d'), px = x => (x / (2 * HALF) + 0.5) * W, py = s => s / LEN * HH;
  let seed = 7; const rnd = () => (seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 3266489917 | 0, (seed >>> 0) / 4294967296);
  c.scale(1.5, 1.5); c.fillStyle = '#2d2e33'; c.fillRect(0, 0, W, HH);
  for (let i = 0; i < 900; i++) { const g = 30 + rnd() * 48 | 0; c.fillStyle = `rgba(${g},${g},${g + 5},0.13)`; c.fillRect(rnd() * W, rnd() * HH, 8 + rnd() * 60, 12 + rnd() * 150); }
  c.strokeStyle = 'rgba(12,12,14,0.55)'; c.lineWidth = 1.2;
  for (let s = 1.5; s < LEN; s += 1.05 + rnd() * 0.5) { c.beginPath(); c.moveTo(0, py(s)); c.lineTo(W, py(s)); c.stroke(); }
  for (const x of [0.9, 1.6, 2.6, 3.4, 6.1, 7.2]) for (const q of [-1, 1]) { c.beginPath(); c.moveTo(px(x * q), py(3)); c.lineTo(px(x * q), HH); c.stroke(); }
  c.strokeStyle = 'rgba(120,120,128,0.22)'; c.lineWidth = 1;            // wing corrugation
  for (let x = 2.4; x < 8.2; x += 0.17) for (const q of [-1, 1]) { c.beginPath(); c.moveTo(px(x * q), py(22.5)); c.lineTo(px(x * q), py(28.6)); c.stroke(); }
  c.strokeStyle = '#a8301f'; c.lineWidth = 3;                           // red "no step" outlines
  for (const q of [-1, 1]) { c.beginPath(); [[1.9, 19.2], [3.55, 22.4], [3.55, 28.2], [1.9, 28.6]].forEach(([x, s], i) => c[i ? 'lineTo' : 'moveTo'](px(x * q), py(s))); c.stroke();
    c.beginPath(); [[6.0, 24.2], [7.7, 26.6], [7.7, 27.6], [6.0, 28.0]].forEach(([x, s], i) => c[i ? 'lineTo' : 'moveTo'](px(x * q), py(s))); c.stroke(); }
  // star and bars on the left wing, as US aircraft carry it on top
  const star = (x, s, r) => { c.save(); c.translate(px(x), py(s)); c.scale(W / (2 * HALF), HH / LEN); c.fillStyle = '#b9bcc2';
    c.fillRect(-r * 1.95, -r * 0.27, r * 3.9, r * 0.54); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = '#20232c'; c.beginPath(); c.arc(0, 0, r * 0.9, 0, 7); c.fill();
    c.fillStyle = '#b9bcc2'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.36 : r * 0.9; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); c.restore(); };
  star(-6.75, 26.3, 0.52);
  for (const q of [-1, 1]) { c.save(); c.translate(px(0.98 * q), py(13.3)); c.rotate(q > 0 ? -Math.PI / 2 : Math.PI / 2); c.scale(HH / LEN, W / (2 * HALF)); c.fillStyle = '#c9cbd0'; c.font = '700 0.52px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('U.S. AIR FORCE', 0, 0, 4.4); c.restore(); }
  // refueling door behind the cockpit: the open slot, and the outline the boom operator aims for
  c.fillStyle = '#08080a'; c.fillRect(px(-0.2), py(10.72), px(0.2) - px(-0.2), py(11.3) - py(10.72)); c.fillStyle = '#8d8f92'; c.fillRect(px(-0.13), py(11.02), px(0.13) - px(-0.13), py(11.18) - py(11.02));
  c.strokeStyle = '#d9dbde'; c.lineWidth = 4; c.strokeRect(px(-0.46), py(10.45), px(0.46) - px(-0.46), py(11.75) - py(10.45));
  // heat-faded edges, fuel weeping from the wing tanks, and small stencils nobody can quite read
  { const e = c.createLinearGradient(0, py(28.6), 0, py(30.6)); e.addColorStop(0, 'rgba(120,112,104,0)'); e.addColorStop(1, 'rgba(120,112,104,.22)'); c.fillStyle = e; c.fillRect(0, py(28.6), W, py(2)); }
  for (let i = 0; i < 90; i++) { const x = (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 3.1), y = 17 + rnd() * 9, l = 0.5 + rnd() * 2.6, k = c.createLinearGradient(0, py(y), 0, py(y + l)); k.addColorStop(0, `rgba(8,8,10,${0.12 + rnd() * 0.25})`); k.addColorStop(1, 'rgba(8,8,10,0)'); c.fillStyle = k; c.fillRect(px(x), py(y), 1 + rnd() * 4, py(l)); }
  for (const q of [-1, 1]) { const e = c.createLinearGradient(px(q * 3.7), 0, px(q * 5.8), 0); for (const [a, b] of [[0, 0], [0.5, 0.26], [1, 0]]) e.addColorStop(a, `rgba(92,84,96,${b})`); c.fillStyle = e; c.fillRect(px(q * 3.7) - (q < 0 ? px(2.1) - px(0) : 0), py(22), px(2.1) - px(0), py(8)); }   // the skin over the hot engines
  c.fillStyle = 'rgba(170,60,44,.8)'; c.font = '700 5px Arial, sans-serif'; c.textAlign = 'center'; for (const [x, y] of [[1.3, 8.2], [-1.3, 8.2], [1.4, 11.9], [-1.4, 11.9], [2.9, 21.6], [-2.9, 21.6], [6.6, 25.6], [-6.4, 25.0], [0.9, 16.1], [-0.9, 18.4]]) { c.fillText('NO STEP', px(x), py(y)); c.fillRect(px(x) - 9, py(y) + 2.4, 18, 0.7); }
  const skin = new THREE.CanvasTexture(cv); skin.colorSpace = THREE.SRGBColorSpace; skin.anisotropy = 8; skin.flipY = false;

  // ---------- panel grooves, fasteners and the wing's famous corrugations, which let the hot skin grow ----------
  const wingLines = d => { for (let y = 1.5, k = 0; y < LEN; y += 1.05 + d.rnd() * 0.5, k++) { d.seam([[0, py(y)], [W, py(y)]]); if (y > 3) d.rivets(px(-1.8), py(y) + 3, px(1.8), py(y) + 3, 5, 0.6); if (y > 19 && y < 29.5) for (const q of [-1, 1]) d.rivets(px(q * 1.8), py(y) - 3, px(q * 8.2), py(y) - 3, 6, 0.6); }
    for (const x of [0.9, 1.6, 2.6, 3.4, 6.1, 7.2]) for (const q of [-1, 1]) { d.seam([[px(x * q), py(3)], [px(x * q), HH]]); d.rivets(px(x * q) + 3, py(18), px(x * q) + 3, py(29), 6, 0.6); } };
  const topMap = detailMap(THREE, W, HH, { rough: 0.62, metal: 0.16 }, d => { d.sheets(420, 14, 90, 20, 150, 0.32); const { c } = d;
    for (let x = 2.4; x < 8.2; x += 0.17) for (const q of [-1, 1]) { const a = px(x * q), g = c.createLinearGradient(a - 5, 0, a + 5, 0); g.addColorStop(0, 'rgba(86,140,70,0)'); g.addColorStop(0.5, 'rgba(210,118,80,.62)'); g.addColorStop(1, 'rgba(86,140,70,0)'); c.fillStyle = g; c.fillRect(a - 5, py(22.4), 10, py(6.2)); }
    wingLines(d); for (const [x, y, w, h] of [[-0.62, 5.0, 1.24, 2.7], [-0.62, 7.9, 1.24, 1.9], [-0.3, 14.4, 0.6, 1.6], [1.0, 9.2, 0.55, 1.5], [-1.55, 9.2, 0.55, 1.5]]) d.door(px(x), py(y), px(w) - px(0), py(h)); });
  const bellyCv = document.createElement('canvas'); bellyCv.width = W; bellyCv.height = HH; { const b = bellyCv.getContext('2d'); b.fillStyle = '#2b2c31'; b.fillRect(0, 0, W, HH);
    for (let i = 0; i < 700; i++) { const g = 26 + rnd() * 44 | 0; b.fillStyle = `rgba(${g},${g},${g + 4},.15)`; b.fillRect(rnd() * W, rnd() * HH, 8 + rnd() * 60, 12 + rnd() * 150); }
    for (let i = 0; i < 240; i++) { const x = (rnd() + rnd() - 1) * 3.4, y = 9 + rnd() * 18, l = 1 + rnd() * 5, k = b.createLinearGradient(0, py(y), 0, py(y + l)), w = rnd() < 0.3 ? 'rgba(104,96,88,' : 'rgba(6,6,8,'; k.addColorStop(0, w + (0.10 + rnd() * 0.25) + ')'); k.addColorStop(1, w + '0)'); b.fillStyle = k; b.fillRect(px(x), py(y), 1 + rnd() * 5, py(l)); }   // the tanks leaked until the skin warmed up
    b.fillStyle = '#07090c'; for (const [x, y, w, h] of [[-1.05, 11.4, 0.42, 0.42], [0.63, 11.4, 0.42, 0.42], [-1.1, 13.2, 0.36, 0.7], [0.74, 13.2, 0.36, 0.7], [-0.2, 3.3, 0.4, 0.55]]) b.fillRect(px(x), py(y), px(w) - px(0), py(h));   // camera windows
    b.strokeStyle = 'rgba(168,48,31,.75)'; b.lineWidth = 2; for (const [x, y, w, h] of [[-0.42, 8.9, 0.84, 2.9], [-3.4, 19.9, 1.75, 3.3], [1.65, 19.9, 1.75, 3.3]]) b.strokeRect(px(x), py(y), px(w) - px(0), py(h)); }
  const bellySkin = new THREE.CanvasTexture(bellyCv); bellySkin.colorSpace = THREE.SRGBColorSpace; bellySkin.anisotropy = 8; bellySkin.flipY = false;
  const bellyMap = detailMap(THREE, W, HH, { rough: 0.6, metal: 0.18 }, d => { d.sheets(380, 14, 90, 20, 150, 0.32); wingLines(d);
    for (const [x, y, w, h] of [[-0.42, 8.9, 0.42, 2.9], [0, 8.9, 0.42, 2.9], [-3.4, 19.9, 1.75, 3.3], [1.65, 19.9, 1.75, 3.3], [-1.35, 11.1, 0.95, 1.1], [0.4, 11.1, 0.95, 1.1], [-1.4, 12.9, 0.9, 2.6], [0.5, 12.9, 0.9, 2.6], [-0.35, 2.9, 0.7, 1.4]]) d.door(px(x), py(y), px(w) - px(0), py(h), 3); });
  // Engine pods: u runs round, v from tail to nose along the points of the shape.
  const podMap = detailMap(THREE, 512, 512, { rough: 0.50, metal: 0.34 }, d => { d.sheets(150, 20, 110, 20, 90, 0.4); for (const y of [64, 128, 192, 256, 320, 384, 448]) { d.seam([[0, y], [512, y]], 2); d.rivets(0, y + 5, 512, y + 5, 7, 0.8); } for (let x = 0; x < 512; x += 64) d.seam([[x, 0], [x, 512]], 2); for (let x = 16; x < 512; x += 32) d.door(x, 205, 16, 34, 1.6); });
  const finMap = detailMap(THREE, 512, 512, { rough: 0.52, metal: 0.28 }, d => { d.sheets(120, 20, 140, 20, 120, 0.34); for (const x of [70, 150, 236, 322, 408, 470]) { d.seam([[x, 0], [x, 512]], 2); d.rivets(x + 5, 0, x + 5, 512, 8, 0.8); } for (const y of [112, 210, 300, 392]) d.seam([[0, y], [512, y]], y === 112 ? 7 : 2, y === 112 ? 0.95 : 0.55); });   // the wide groove: above it the whole fin turns
  const paint = new THREE.MeshStandardMaterial({ map: skin, color: 0xf2f3f6, ...detailed(topMap, 0.05) }), belly = new THREE.MeshStandardMaterial({ map: bellySkin, color: 0xf6f6f8, ...detailed(bellyMap, 0.05) });
  const plain = new THREE.MeshStandardMaterial({ color: 0x2b2c31, ...detailed(podMap, 0.04) }), finLook = new THREE.MeshStandardMaterial({ color: 0x2c2d32, ...detailed(finMap, 0.035) });
  const dark = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9, metalness: 0.1, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ color: 0x6b6259, roughness: 0.42, metalness: 0.85, side: THREE.DoubleSide });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0b1016, roughness: 0.06, metalness: 0.7, envMapIntensity: 2.2 });

  const add = (geo, mat, parent = root) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  // grid of points -> smooth surface with top-down picture coordinates
  function sheet(rows, cols, at, flip, own) {                             // own: give it a picture of its own instead, corner to corner
    const p = [], uv = [], ix = [];
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const q = at(i / rows, j / cols); p.push(...q); own ? uv.push(j / cols, i / rows) : uv.push(q[0] / (2 * HALF) + 0.5, (q[2] + NOSE) / LEN); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; flip ? ix.push(a, b, a + 1, a + 1, b, b + 1) : ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }

  // ---------- fuselage with chines ----------
  const bodyAt = (s, k, top) => {                                        // k -1..1 across
    const [hw, up, dn, y0] = lerpTable(BODY, s), a = Math.abs(k);
    const round = Math.min(1, 0.86 / Math.max(hw, 0.01)), r = Math.min(1, a / Math.max(round, 0.55));
    const crown = Math.sqrt(Math.max(0, 1 - r * r)), flare = Math.pow(1 - a, 1.6);
    const y = top ? up * (0.62 * crown + 0.38 * flare) : -dn * (0.45 * Math.sqrt(1 - a * a) + 0.35 * crown + 0.2 * (1 - a));
    return V(k * hw, y0 + y, s);
  };
  const across = j => Math.sin((j - 0.5) * Math.PI);
  const stat = t => LEN * (t < 0.12 ? t * t / 0.12 * 0.6 + t * 0.4 : t);
  add(sheet(90, 36, (t, j) => bodyAt(stat(t), across(j), true), true), paint);
  add(sheet(90, 36, (t, j) => bodyAt(stat(t), across(j), false), false), belly);

  // canopy humps and their windows
  const CAN = [[4.9, 0.05, 0.0], [5.5, 0.34, 0.24], [6.4, 0.52, 0.50], [7.3, 0.56, 0.56], [8.6, 0.55, 0.53], [10, 0.50, 0.40], [12.5, 0.36, 0.17], [15, 0.1, 0.0]];
  const canopyAt = (s, ang, grow = 0) => { const [w, h] = lerpTable(CAN, s), base = bodyAt(s, 0, true)[1] - 0.16; return V(Math.cos(ang) * (w + grow), base + Math.sin(ang) * (h + 0.16 + grow), s); };
  add(sheet(48, 20, (t, j) => canopyAt(4.9 + t * 10.1, j * Math.PI), false), paint);
  const pane = (s0, s1, a0, a1, lean = 0) => add(sheet(8, 6, (t, j) => canopyAt(s0 + t * (s1 - s0) + lean * j, a0 + j * (a1 - a0), 0.012), false), glass);
  pane(5.55, 6.35, 0.55, 1.50, -0.12); pane(5.43, 6.23, Math.PI - 1.50, Math.PI - 0.55, 0.12);   // V windshield
  for (const s of [6.55, 8.35]) { pane(s, s + 0.95, 0.42, 1.12); pane(s, s + 0.95, Math.PI - 1.12, Math.PI - 0.42); }

  // ---------- wing ----------
  const LEw = x => x < 7.6 ? 17.4 + (x - 1.2) * 1.36 : 17.4 + 6.4 * 1.36 + (x - 7.6) * 1.36 + Math.pow((x - 7.6) / 0.87, 2.4) * 0.75;
  const TEw = x => x < 7.9 ? 30.2 - x * 0.20 : 30.2 - 1.58 - Math.pow((x - 7.9) / 0.57, 2) * 0.25;
  const thick = (x, u) => (0.36 - 0.035 * x) * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.8);
  for (const q of [-1, 1]) for (const top of [true, false]) add(sheet(34, 22, (i, j) => {
    const x = 0.7 + i * (HALF - 0.7), u = (1 - Math.cos(j * Math.PI)) / 2, l = LEw(x), t = TEw(x);
    const droop = -0.10 * Math.pow(Math.max(0, (x - 5.5) / 3), 2) * (1 - u);
    return V(q * x, droop + (top ? 1 : -1) * thick(x, u) * 0.8, l + u * (t - l));
  }, (q > 0) !== top), top ? paint : belly);

  // ---------- engine pods, spikes, exhausts, fins ----------
  const lathe = (pts, mat, parent, seg = 40) => { const g = new THREE.LatheGeometry((mat === plain ? pts.slice().reverse() : pts).map(([s, r]) => new THREE.Vector2(r, s - NOSE)), seg); g.rotateX(Math.PI / 2); return add(g, mat, parent); };
  const spikes = [], flames = [], glows = [];
  // the exhaust: heat-stained metal flaps outside, and a lining that glows when the afterburner is lit
  const petalMap = detailMap(THREE, 512, 64, { rough: 0.42, metal: 0.9 }, d => { d.sheets(60, 8, 30, 10, 60, 0.6); for (let x = 0; x < 512; x += 512 / 24) d.seam([[x, 0], [x, 64]], 4, 0.95); });
  const petals = new THREE.MeshStandardMaterial({ color: 0x7a6a60, ...detailed(petalMap, 0.05), side: THREE.DoubleSide }), hotPipe = new THREE.MeshStandardMaterial({ color: 0x4d443d, ...detailed(petalMap, 0.05), emissive: 0xff5a18, emissiveIntensity: 0, side: THREE.DoubleSide });
  const flameMat = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uPow: { value: 0 }, uT: { value: 0 }, uThin: { value: 0 }, uHot: { value: 17 } },   // uHot: how bright; the glow in post.js feeds on it
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vE; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.0); vN=normalMatrix*normal; vE=-m.xyz; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uPow,uT,uThin,uHot; varying vec3 vP; varying vec3 vN; varying vec3 vE;
      void main(){ float l=vP.z/11.0; float f=abs(dot(normalize(vN),normalize(vE)));
        float core=pow(f,1.7)*(1.0-smoothstep(0.25,1.0,l));
        float dia=0.60+0.75*pow(0.5+0.5*cos(l*44.0-0.5),3.0)*(1.0-l);
        float fl=0.93+0.07*sin(uT*71.0+l*19.0);
        vec3 c=mix(vec3(1.0,0.38,0.10),vec3(1.0,0.80,0.62),core*dia); c=mix(c,vec3(0.72,0.66,1.0),0.35*l);
        gl_FragColor=vec4(c*core*dia*fl*uPow*uHot,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const glowCv = document.createElement('canvas'); glowCv.width = glowCv.height = 64; { const g = glowCv.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,235,205,1)'); r.addColorStop(0.25, 'rgba(255,170,90,.5)'); r.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const glowTx = new THREE.CanvasTexture(glowCv); glowTx.colorSpace = THREE.SRGBColorSpace;
  // looking up the tailpipe: soot-dark walls, the flame holder's rings and spokes, and the turbine glowing behind them
  const pipeCv = document.createElement('canvas'); pipeCv.width = pipeCv.height = 256; { const g = pipeCv.getContext('2d'), r = g.createRadialGradient(128, 128, 8, 128, 128, 128); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    for (const [p, k] of [[0, '#5a5a5a'], [0.2, '#b8b8b8'], [0.42, '#ffffff'], [0.62, '#8a8a8a'], [0.8, '#2c2c2c'], [1, '#050505']]) r.addColorStop(p, k); g.fillStyle = r; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.62)'; g.lineWidth = 3; for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16; g.beginPath(); g.moveTo(128 + Math.cos(a) * 26, 128 + Math.sin(a) * 26); g.lineTo(128 + Math.cos(a) * 74, 128 + Math.sin(a) * 74); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 6; for (const q of [38, 57, 76]) { g.beginPath(); g.arc(128, 128, q, 0, 7); g.stroke(); } g.fillStyle = '#0c0c0c'; g.beginPath(); g.arc(128, 128, 22, 0, 7); g.fill(); }
  const pipeTx = new THREE.CanvasTexture(pipeCv); pipeTx.colorSpace = THREE.SRGBColorSpace;
  const hot = new THREE.MeshBasicMaterial({ color: 0x000000, map: pipeTx, fog: false });

  for (const q of [-1, 1]) {
    const pod = new THREE.Group(); pod.position.set(q * NAC_X, NAC_Y, 0); root.add(pod);
    lathe([[31.0, 0.66], [30.2, 0.76], [29.2, 0.86], [27.5, 0.97], [25, 1.0], [23, 0.98], [21.5, 0.92], [20.4, 0.84], [20.2, 0.815]], plain, pod);
    lathe([[20.2, 0.815], [20.6, 0.78], [22.6, 0.74], [22.6, 0.02]], dark, pod);
    lathe([[29.2, 0.01], [29.2, 0.55], [30.0, 0.62], [31.0, 0.655]], hotPipe, pod); lathe([[30.95, 0.655], [31.06, 0.66], [31.0, 0.672], [30.05, 0.772]], petals, pod);
    lathe([[24.02, 1.002], [23.86, 1.0]], dark, pod); lathe([[21.52, 0.926], [21.42, 0.92]], dark, pod);   // bypass door slots
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.56, 28), hot); face.position.z = 29.25 - NOSE; pod.add(face);
    const spike = new THREE.Group(); pod.add(spike); lathe([[22.6, 0.40], [21.6, 0.54], [20.9, 0.52], [18.25, 0.004]], plain, spike);
    spike.children[0].geometry.translate(0, 0, -(20.9 - NOSE)); spike.position.z = 20.9 - NOSE; spike.rotation.set(-0.05, q * 0.045, 0); spikes.push(spike);
    const fg = new THREE.CylinderGeometry(0.60, 0.10, 11, 24, 24, true); fg.rotateX(-Math.PI / 2); fg.translate(0, 0, 5.5);
    const flame = new THREE.Mesh(fg, flameMat); flame.position.z = 30.7 - NOSE; flame.renderOrder = 60; pod.add(flame); flames.push(flame);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTx, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); gl.position.z = 31.6 - NOSE; gl.renderOrder = 61; pod.add(gl); glows.push(gl);

    // fin: leans in 15 degrees
    const fin = new THREE.Group(); fin.position.set(q * NAC_X, NAC_Y + 0.78, 0); fin.rotation.z = q * 0.262; root.add(fin);
    const P = [[25.7, -0.25, 30.55], [26.15, 0.32, 30.5], [28.45, 2.42, 30.05]];
    for (const side of [1, -1]) add(sheet(14, 12, (i, j) => { const [l, y, t] = i < 0.22 ? P[0].map((v, k) => v + (P[1][k] - v) * i / 0.22) : P[1].map((v, k) => v + (P[2][k] - v) * (i - 0.22) / 0.78);
      return V(side * 0.12 * (1 - 0.55 * i) * Math.pow(Math.sin(Math.PI * Math.pow(j, 0.75)), 0.8), y, l + j * (t - l)); }, side > 0, 14, 12), finLook, fin);
    const nc = document.createElement('canvas'); nc.width = 256; nc.height = 64; const n = nc.getContext('2d'); n.fillStyle = '#d8dade'; n.font = '700 50px Arial, sans-serif'; n.textAlign = 'center'; n.fillText('17999', 128, 50);
    const nt = new THREE.CanvasTexture(nc); nt.colorSpace = THREE.SRGBColorSpace;
    for (const side of [1, -1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.31), new THREE.MeshStandardMaterial({ map: nt, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      d.position.set(side * 0.105, 1.66, 28.95 - NOSE); d.rotation.set(0, side * Math.PI / 2, 0); fin.add(d); }
  }

  // ---------- small parts: air probe, aerials, canopy frames, air scoops, wheel doors, lamps ----------
  const at = (...a) => place(THREE, ...a), rod = (r0, r1, l) => new THREE.CylinderGeometry(r0, r1, l, 10).rotateX(Math.PI / 2), cube = new THREE.BoxGeometry(1, 1, 1);
  const blade = (l, h) => { const g = new THREE.BoxGeometry(0.035, h, l).translate(0, h / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > h / 2) p.setZ(i, p.getZ(i) * 0.55 + l * 0.18); g.computeVertexNormals(); return g; }, top = s => bodyAt(s, 0, true)[1];
  const bits = [[rod(0.035, 0.018, 1.5), at(0, -0.10, -NOSE - 0.62)], [rod(0.018, 0.009, 0.5), at(0.13, -0.10, -NOSE - 0.55)], [new THREE.BoxGeometry(0.14, 0.02, 0.1), at(0.065, -0.10, -NOSE - 0.36)],
    [blade(0.5, 0.34), at(0, top(16.4) - 0.02, 16.4 - NOSE)], [blade(0.36, 0.24), at(0, top(22.5) - 0.02, 22.5 - NOSE)], [blade(0.42, -0.30), at(0, bodyAt(14.6, 0, false)[1] + 0.02, 14.6 - NOSE)], [blade(0.42, -0.30), at(0, bodyAt(18.2, 0, false)[1] + 0.02, 18.2 - NOSE)]];
  for (const q of [-1, 1]) { bits.push([new THREE.SphereGeometry(1, 12, 6), at(q * 0.62, top(12.6) - 0.16, 12.6 - NOSE, 0, 0, 0, 0.13, 0.09, 0.62)], [cube, at(q * (NAC_X - 1.0), NAC_Y + 0.02, 24.2 - NOSE, 0, 0, 0, 0.10, 0.24, 1.0)], [cube, at(q * (NAC_X + 1.0), NAC_Y + 0.02, 24.2 - NOSE, 0, 0, 0, 0.10, 0.24, 1.0)]);
    bits.push([rod(0.02, 0.02, 0.4), at(q * 8.4, -0.09, 28.5 - NOSE)], [rod(0.02, 0.02, 0.4), at(q * 7.7, -0.05, 28.8 - NOSE)]); }   // static wicks at the wingtips
  const smallParts = add(joinShapes(THREE, bits), dark); smallParts.name = 'small parts';
  // frames that hold the glass
  const frame = (s0, s1, a0, a1) => sheet(3, 10, (i, j) => canopyAt(s0 + i * (s1 - s0), a0 + j * (a1 - a0), 0.022), false, 1), frames = [];
  for (const s of [6.47, 7.50, 8.27, 9.30]) frames.push([frame(s, s + 0.085, 0.28, Math.PI - 0.28)]); for (const s of [6.47, 8.27]) for (const q of [0.36, 1.13]) { frames.push([frame(s, s + 1.1, q, q + 0.07)], [frame(s, s + 1.1, Math.PI - q - 0.07, Math.PI - q)]); }
  frames.push([frame(5.35, 6.4, Math.PI / 2 - 0.05, Math.PI / 2 + 0.05)]); add(joinShapes(THREE, frames), new THREE.MeshStandardMaterial({ color: 0x3a3b41, roughness: 0.38, metalness: 0.5, side: THREE.DoubleSide }));
  const lamps = createLamps(THREE, [[-8.36, -0.06, 27.4 - NOSE, 0xff2418, 0.07], [8.36, -0.06, 27.4 - NOSE, 0x18ff5a, 0.07], [0, 0.06, LEN - NOSE - 0.02, 0xfff2dc, 0.06], [0, top(19.4) + 0.05, 19.4 - NOSE, 0xff2010, 0.075, 3.4], [0, bodyAt(16.2, 0, false)[1] - 0.05, 16.2 - NOSE, 0xff2010, 0.075, 3.4]]); root.add(lamps.group);

  // ---------- landing gear ----------
  const tyre = new THREE.MeshStandardMaterial({ color: 0x77797c, roughness: 0.85 }), strutM = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.4, metalness: 0.6 });
  const legs = [], beamM = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 8.4, 7), fog: false });   // landing lights, bright enough to glow
  const leg = (x, s, top, r, wheels, w, fold) => { const g = new THREE.Group(); g.position.set(x, top, s - NOSE); root.add(g); const L = 2.55 + top - r;
    const st = add(new THREE.CylinderGeometry(0.09, 0.075, L, 10), strutM, g); st.position.y = -L / 2;
    const br = add(new THREE.CylinderGeometry(0.045, 0.045, L * 0.95, 8), strutM, g); br.position.set(0, -L * 0.42, -0.4); br.rotation.x = 0.75;
    for (const o of wheels) { const t = add(new THREE.CylinderGeometry(r, r, w, 22), tyre, g); t.rotation.z = Math.PI / 2; t.position.set(o, -L, 0); const h = add(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.02, 14), strutM, g); h.rotation.z = Math.PI / 2; h.position.copy(t.position);
      for (const e of [-1, 1]) { const k = add(new THREE.CylinderGeometry(r * 0.2, r * 0.26, 0.05, 10), dark, g); k.rotation.z = Math.PI / 2; k.position.set(o + e * (w / 2 + 0.02), -L, 0); } }
    const ram = add(new THREE.CylinderGeometry(0.05, 0.05, L * 0.42, 10), new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.12, metalness: 1 }), g); ram.position.y = -L * 0.74; ram.scale.set(1.75, 1, 1.75);
    for (const e of [-1, 1]) { const k = add(new THREE.CylinderGeometry(0.022, 0.022, L * 0.55, 6), strutM, g); k.position.set(e * 0.13, -L * 0.60, 0.16); k.rotation.x = -0.28 * e; }
    const hose = add(new THREE.CylinderGeometry(0.016, 0.016, L * 0.9, 6), dark, g); hose.position.set(0.11, -L * 0.48, -0.1);
    if (Math.abs(x) > 1) { const door = add(new THREE.BoxGeometry(0.05, 1.0, 2.5), belly, g); door.position.set(Math.sign(x) * 0.95, -0.62, 0.15); door.rotation.z = Math.sign(x) * 0.16; }
    else { for (const e of [-1, 1]) { const door = add(new THREE.BoxGeometry(0.035, 0.6, 2.3), belly, g); door.position.set(e * 0.44, -0.5, 0.3); door.rotation.z = e * 0.12; }
      for (const e of [-1, 1]) { const cup = add(new THREE.CylinderGeometry(0.12, 0.08, 0.12, 14).rotateX(Math.PI / 2), strutM, g); cup.position.set(e * 0.17, -L * 0.52, -0.16); const m = new THREE.Mesh(new THREE.CircleGeometry(0.10, 16), beamM); m.rotation.y = Math.PI; m.position.set(e * 0.17, -L * 0.52, -0.23); g.add(m); } }
    legs.push({ g, fold }); };
  leg(-2.55, 21.6, -0.1, 0.35, [-0.34, 0, 0.34], 0.24, ['z', 1.45]); leg(2.55, 21.6, -0.1, 0.35, [-0.34, 0, 0.34], 0.24, ['z', -1.45]); leg(0, 9.6, -0.45, 0.32, [-0.2, 0.2], 0.2, ['x', 1.5]);

  // ---------- drag chute ----------
  const chute = new THREE.Group(); chute.visible = false; root.add(chute);
  { const cc = document.createElement('canvas'); cc.width = 512; cc.height = 128; const g = cc.getContext('2d'); g.fillStyle = '#f0641e'; g.fillRect(0, 0, 512, 128); g.strokeStyle = 'rgba(110,30,5,.55)'; g.lineWidth = 2;
    for (let i = 0; i <= 512; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); } for (let i = 0; i < 128; i += 9) { g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
    const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace; const pts = []; for (let i = 0; i <= 14; i++) { const a = 0.13 + i / 14 * 1.55; pts.push(new THREE.Vector2(Math.sin(a) * 6, Math.cos(a) * 4)); }
    const lg = new THREE.LatheGeometry(pts, 32); lg.rotateX(Math.PI / 2); const m = add(lg, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9, emissive: 0x401000 }), chute); m.position.z = 24;
    const lp = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; lp.push(0, 0, 0, Math.cos(a) * 6, Math.sin(a) * 6, 24); }
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)), new THREE.LineBasicMaterial({ color: 0xd9762f })); chute.add(l); chute.position.set(0, 0.6, 27 - NOSE); }

  // ---------- shadow on the ground, used close to it ----------
  const sc = document.createElement('canvas'); sc.width = 128; sc.height = 256; { const g = sc.getContext('2d'); g.filter = 'blur(2px)'; g.fillStyle = '#000'; const X = x => (x / 20 + 0.5) * 128, Y = s => (s + 1) / 35 * 256;
    for (const q of [-1, 1]) { g.beginPath(); g.moveTo(X(0), Y(0)); for (let s = 1; s < 18; s++) g.lineTo(X(q * lerpTable(BODY, s)[0]), Y(s)); g.lineTo(X(q * 3.9), Y(21)); g.lineTo(X(q * 4.75), Y(18.3)); g.lineTo(X(q * 5.6), Y(21.5)); g.lineTo(X(q * 8.4), Y(27)); g.lineTo(X(q * 8), Y(28.6)); g.lineTo(X(q * 5.5), Y(30.8)); g.lineTo(X(q * 4), Y(30.8)); g.lineTo(X(q * 1.2), Y(29.8)); g.lineTo(X(0), Y(32.5)); g.fill(); } }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(20, 35).rotateX(-Math.PI / 2).translate(0, 0, 16.5 - NOSE), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60, fog: false }));
  shadow.renderOrder = 20;

  function update(s, dt) {
    root.position.set(0, s.y, 0); root.rotation.set(s.pitchRad, -s.headingRad, -s.bankDeg * Math.PI / 180);
    const ab = s.afterburnerLevel || 0, thin = Math.min(1, s.y / 24000);
    flameMat.uniforms.uT.value += dt; flameMat.uniforms.uPow.value = ab;
    flames.forEach((f, i) => { f.visible = ab > 0.01 && !s.engines[i].unstarted; f.scale.set(1 + thin * 0.55, 1 + thin * 0.55, (0.35 + 0.65 * ab) * (1 + thin * 0.5)); });
    glows.forEach((g, i) => { g.visible = ab > 0.01 && !s.engines[i].unstarted; g.scale.setScalar(2.2 + 2.6 * ab); g.material.opacity = 0.55 * ab; });
    lamps.update(dt, 0); hotPipe.emissiveIntensity = 0.012 * s.throttle + 2.6 * ab; petals.color.setRGB(0.19 + 0.10 * ab, 0.145, 0.12);
    hot.color.setRGB(0.25 * s.throttle + 5 * ab, 0.05 * s.throttle + 2.3 * ab, 0.02 + 0.9 * ab);
    spikes.forEach((k, i) => { k.position.z = 20.9 - NOSE + s.engines[i].spikeIn * 0.0254; });
    legs.forEach(l => { l.g.visible = s.gear > 0.02; l.g.rotation[l.fold[0]] = l.fold[1] * (1 - s.gear); });
    chute.visible = s.chute > 0.02; chute.scale.set(0.15 + 0.85 * s.chute, 0.15 + 0.85 * s.chute, 0.4 + 0.6 * s.chute);
  }
  return { root, shadow, update, materials: { paint, plain, glass, dark, metal }, dimensions: { NOSE, LEN, HALF, NAC_X } };
}
