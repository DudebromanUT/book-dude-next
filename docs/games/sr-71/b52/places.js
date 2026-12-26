// The bombers' targets and what stands around them. Built along the way the target is approached: -z is "along", +x is "across" (see bombs.js).
import { kit } from '../mission/models.js'; import { HANOI, RED_RIVER } from '../mission/plans.js';
const random = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
const disc = (T, g, m, r, y, r0 = 0, seg = 56) => { const d = new T.Mesh(r0 ? new T.RingGeometry(r0, r, seg) : new T.CircleGeometry(r, seg), kit.lift(m, y)); d.rotation.x = -Math.PI / 2; d.position.y = y; g.add(d); return d; };

// ---------- the practice range: painted circles, a scraped runway and old trucks on pale desert ----------
function ring(T) {
  const g = new T.Group(), { mat, pad, box } = kit, dark = mat(T, 0x3b3126), pale = mat(T, 0xf1ebdc), red = mat(T, 0xb8402a);
  // Three rings 155, 310 and 460 m from the middle, the size of the real ones at Eagle Range.
  for (const r of [155, 310, 460]) { disc(T, g, pale, r + 5, 2, r - 25); disc(T, g, dark, r, 2.4, r - 20); } disc(T, g, pale, 50, 2); disc(T, g, red, 42, 2.4);
  for (const a of [0, 1]) { pad(T, g, dark, a ? 1200 : 12, a ? 12 : 1200, 0, 0, 1.8); } for (const [x, z] of [[-620, 0], [620, 0], [0, -620], [0, 620]]) box(T, g, red, 26, 16, 26, x, 8, z);
  return g;
}
function mockRunway(T) {
  const g = new T.Group(), { mat, pad, box, shade, shadow } = kit, tar = mat(T, 0x4a443b), white = mat(T, 0xf3f0e6), hut = mat(T, 0x9b8c70), dark = shade(T);
  pad(T, g, tar, 90, 1200, 0, 0, 1.8); pad(T, g, tar, 40, 700, 95, 60, 1.8); for (const z of [-250, 60, 370]) pad(T, g, tar, 70, 36, 70, z, 1.8);
  for (let i = 0; i < 15; i++) pad(T, g, white, 4, 42, 0, -520 + i * 74, 2.1); for (const e of [-1, 1]) for (let i = 0; i < 8; i++) pad(T, g, white, 6, 46, -35 + i * 10, e * 560, 2.1);
  for (let i = 0; i < 5; i++) { box(T, g, hut, 34, 12, 26, -100, 6, -330 + i * 160); shadow(T, g, dark, 34, 26, 12, -100, -330 + i * 160); }
  return g;
}
function convoy(T) {
  const g = new T.Group(), { mat, pad, box, shade, shadow } = kit, road = mat(T, 0x6d5c43), paint = [mat(T, 0x4e5a35), mat(T, 0x7a5a34), mat(T, 0x37413a)], dark = shade(T), rnd = random(7);
  pad(T, g, road, 26, 1500, 0, 0, 1.8); for (let i = 0; i < 26; i++) { const z = -295 + Math.floor(i / 2) * 49 + rnd() * 10, x = (i % 2 ? 1 : -1) * (24 + rnd() * 16), m = paint[i % 3]; box(T, g, m, 9, 7, 19, x, 4.5, z); box(T, g, m, 8, 5, 6, x, 4, z - 14); shadow(T, g, dark, 9, 24, 8, x, z); }
  return g;
}

// ---------- the rail yard at Kinh No: tracks, box cars, sheds, and homes close by on three sides ----------
function kinhno(T) {
  const g = new T.Group(), { mat, pad, box, shade, shadow } = kit, rnd = random(26), dark = shade(T);
  const fields = [0x46562f, 0x505f37, 0x5d6a42, 0x3f5236, 0x4a5a30].map(c => mat(T, c)), gravel = mat(T, 0xa59d8d), rail = mat(T, 0x38322c), road = mat(T, 0xb4a586), yard = mat(T, 0x7f7466), tile = [mat(T, 0x9c4b32), mat(T, 0x7d4030)], thatch = mat(T, 0x8d7a4c), tin = mat(T, 0xc3c8c6), wood = [mat(T, 0x59382a), mat(T, 0x3d3f3a), mat(T, 0x6e5b42)], green = mat(T, 0x2f4526);
  // Rice fields: uneven plots that thin out toward the edge, so that they run into the country around them.
  for (let i = -16; i < 16; i++) for (let j = -16; j < 16; j++) { const x = (i + .5) * 210, z = (j + .5) * 210, r = Math.hypot(x, z) / 3300; if (rnd() < r * r * 1.15) continue; pad(T, g, fields[Math.floor(rnd() * fields.length)], 204 - rnd() * 22, 205 - rnd() * 16, x, z, .7); }
  pad(T, g, gravel, 440, 1760, 0, 0, 1.6); for (const x of [-20, 20]) pad(T, g, gravel, 24, 5600, x, 0, 1.6);
  for (let k = 0; k < 13; k++) { const x = -150 + k * 21, len = 1680 - Math.abs(k - 6) * 90; for (const o of [-1.6, 1.6]) pad(T, g, rail, 1.3, len, x + o, 0, 2.2); if (k % 3 !== 1) for (let c = 0, z = -len / 2 + 60 + rnd() * 160; z < len / 2 - 80; z += 19, c++) { if (rnd() < .13) z += 60 + rnd() * 160; box(T, g, wood[(k + (c / 7 | 0)) % 3], 6, 7, 16, x, 5.5, z); } }
  for (const x of [-21.6, -18.4, 18.4, 21.6]) pad(T, g, rail, 1.3, 5600, x, 0, 2.2);
  for (let i = 0; i < 7; i++) { const z = -720 + i * 225; box(T, g, tin, 44, 15, 150, 186, 7.5, z); shadow(T, g, dark, 44, 150, 15, 186, z); } for (let i = 0; i < 4; i++) { box(T, g, tin, 34, 12, 90, -194, 6, -600 + i * 330); shadow(T, g, dark, 34, 90, 12, -194, -600 + i * 330); }
  { const t = disc(T, g, yard, 42, 2.4); t.position.set(-188, 2.4, 560); const r = disc(T, g, rail, 36, 2.8, 32); r.position.set(-188, 2.8, 560); }
  for (const [a, c, long, wide] of HANOI.sites[0].homes) {   // rows of small houses with lanes and trees between
    pad(T, g, road, wide, 7, c, -a, 1.8); pad(T, g, road, 7, long, c, -a, 1.8); const rows = Math.floor(wide / 46), cols = Math.floor(long / 40);
    for (let r = 0; r < rows; r++) { const x = c - wide / 2 + (r + .5) * wide / rows; pad(T, g, road, 4, long, x + 15, -a, 1.7); for (let i = 0; i < cols; i++) { const z = -a - long / 2 + (i + .5) * long / cols, q = rnd(); if (q < .16) { const t = new T.Mesh(new T.ConeGeometry(8 + rnd() * 6, 10, 6), green); t.position.set(x + rnd() * 10 - 5, 5, z); g.add(t); continue; } box(T, g, q < .66 ? tile[r % 2] : q < .9 ? thatch : tin, 15 + rnd() * 6, 6, 17 + rnd() * 10, x, 3, z, rnd() * .16 - .08); } }
  }
  for (let i = 0; i < 130; i++) { const x = (rnd() - .5) * 5000, z = (rnd() - .5) * 5000; if (Math.abs(x) < 900 && Math.abs(z) < 1800) continue; const t = new T.Mesh(new T.ConeGeometry(14 + rnd() * 10, 13, 6), green); t.position.set(x, 6, z); g.add(t); }
  return g;
}
export const BOMB_PLACES = { ring, runway: mockRunway, convoy, kinhno };

/** The Red River, its long bridge and the lights of Hanoi, a few miles short of the yard. Compass axes, centred on the yard. The lights go out district by district: lights(0..1). */
export function buildHanoi(T) {
  const g = new T.Group(), rnd = random(1972), { mat, box, lift } = kit;
  const curve = new T.CatmullRomCurve3(RED_RIVER.map(([x, z]) => new T.Vector3(x, 1.2, z)));
  const strip = (w, y, m) => { const n = 130, P = [], I = []; for (let i = 0; i <= n; i++) { const p = curve.getPoint(i / n), t = curve.getTangent(i / n), k = w * (.82 + .3 * Math.sin(i * .37)) / 2; P.push(p.x - t.z * k, y, p.z + t.x * k, p.x + t.z * k, y, p.z - t.x * k); if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); const s = new T.Mesh(b, lift(m, y)); g.add(s); };
  strip(1900, 1.2, mat(T, 0x8f7a5a, { side: T.DoubleSide })); strip(1150, 2.4, mat(T, 0x6e5140, { side: T.DoubleSide, roughness: .25, metalness: .35 }));
  { const p = curve.getPoint(.56), t = curve.getTangent(.56), b = box(T, g, mat(T, 0x3a3a3a), 16, 14, 1900, p.x, 12, p.z); b.rotation.y = Math.atan2(-t.z, t.x); }
  { const spots = [], m4 = new T.Matrix4(), q = new T.Quaternion(), up = new T.Vector3(0, 1, 0), at = new T.Vector3(), size = new T.Vector3(); // blocks of houses, seen as roofs from above
    for (const [cx, cz, r, n] of [[2200, 11600, 2700, 420], [700, 13900, 1900, 150], [4000, 14400, 1800, 130], [-900, 11000, 1300, 80], [6600, 6000, 800, 50]]) for (let i = 0; i < n; i++) { const a = rnd() * 6.283, k = Math.sqrt(rnd()) * r; spots.push([cx + Math.round(Math.cos(a) * k / 170) * 170, cz + Math.round(Math.sin(a) * k / 150) * 150]); }
    const roofs = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat(T, 0xffffff), spots.length), c = new T.Color(); spots.forEach(([x, z], i) => { roofs.setMatrixAt(i, m4.compose(at.set(x, 5, z), q.setFromAxisAngle(up, .1), size.set(110 + rnd() * 45, 10, 90 + rnd() * 45))); roofs.setColorAt(i, c.setHSL(.05 + rnd() * .06, .18 + rnd() * .2, .2 + rnd() * .14)); }); g.add(roofs); }
  const P = [], C = [], c = new T.Color(), spots = [[2200, 11600, 2300, 1300], [700, 13600, 1700, 600], [4000, 14300, 1600, 500], [-900, 11000, 1300, 380], [6600, 6200, 1100, 260], [-7600, 9800, 900, 160], [-9500, -5600, 800, 110], [8600, -3600, 900, 130], [900, -9800, 800, 90], [-300, 700, 700, 120], [300, -900, 700, 100]];
  for (const [x, z, r, n] of spots.reverse()) { const turn = rnd() * .7 + .3, cs = Math.cos(turn), sn = Math.sin(turn); for (let i = 0; i < n; i++) { let u = (rnd() + rnd() - 1) * r, v = (rnd() + rnd() - 1) * r; if (rnd() < .75) { if (rnd() < .5) u = Math.round(u / 210) * 210; else v = Math.round(v / 260) * 260; } P.push(x + u * cs - v * sn, 12, z + u * sn + v * cs); c.setHSL(.09 + rnd() * .05, .75, .3 + rnd() * .35); C.push(c.r * 1.2, c.g * 1.2, c.b * 1.2); } }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const total = P.length / 3;
  const lights = new T.Points(geo, new T.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, depthWrite: false, toneMapped: true })); lights.frustumCulled = false; lights.renderOrder = 30; g.add(lights);
  g.userData.lights = k => { lights.visible = k > 0; geo.setDrawRange(Math.round(total * (1 - k)), total); };
  return g;
}
