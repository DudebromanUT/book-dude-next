// The mission's 3D objects: the tanker, the three places to photograph, the radar sites, and missiles with smoke.
// Each builder takes THREE and returns a Group with its own origin. Nose and north point along -z.
import { LIBYA_PLACES } from './models-libya.js';
const mat = (T, color, o = {}) => new T.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.05, ...o });
function box(T, g, m, w, h, d, x, y, z, ry = 0) { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.rotation.y = ry; g.add(b); return b; }
function tube(T, g, m, r1, r2, len, x, y, z, seg = 14) { const c = new T.Mesh(new T.CylinderGeometry(r1, r2, len, seg), m); c.rotation.x = -Math.PI / 2; c.position.set(x, y, z); g.add(c); return c; }
/** A flat wing from four [x, z] corners, a little thick so it catches the light. */
function plate(T, g, m, pts, y, thick) {
  const s = new T.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z));
  const w = new T.Mesh(new T.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false }), m); w.rotation.x = -Math.PI / 2; w.position.y = y; g.add(w); return w;
}

/** Joins all pieces that share a material into one mesh each, so a site costs a few draw calls instead of hundreds. */
function merge(T, g) {
  g.updateMatrixWorld(true); const groups = new Map();
  g.traverse(o => { if (o.isMesh) { if (!groups.has(o.material)) groups.set(o.material, []); groups.get(o.material).push(o); } });
  const out = new T.Group(); out.userData = g.userData;
  for (const [material, meshes] of groups) {
    const pos = [], nor = [], v = new T.Vector3(), nm = new T.Matrix3();
    for (const o of meshes) {
      const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = geo.attributes.position, n = geo.attributes.normal; nm.getNormalMatrix(o.matrixWorld);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); }
      o.geometry.dispose(); if (geo !== o.geometry) geo.dispose();
    }
    const joined = new T.BufferGeometry(); joined.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); joined.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.add(new T.Mesh(joined, material));
  }
  return out;
}

export function buildTanker(T) {
  const g = new T.Group(), body = mat(T, 0xb9bec4, { metalness: 0.35, roughness: 0.45 }), dark = mat(T, 0x3a3f45), glass = mat(T, 0x10151a, { roughness: 0.15 });
  tube(T, g, body, 1.85, 1.85, 28, 0, 0, 0, 20); tube(T, g, body, 0.5, 1.85, 5, 0, -0.2, -16.5, 20); tube(T, g, body, 1.85, 0.5, 9, 0, 0.7, 18.3, 20);
  box(T, g, glass, 2, 0.6, 1.2, 0, 1, -15.2);
  for (const s of [-1, 1]) {
    plate(T, g, body, [[s * 1.5, -6], [s * 20, 8], [s * 20, 10.5], [s * 1.5, 3]], -0.6, 0.45); plate(T, g, body, [[s * 0.8, 16], [s * 6.5, 20.5], [s * 6.5, 22.3], [s * 0.8, 20]], 1.1, 0.25);
    for (const [x, z] of [[8, -1.5], [14, 3]]) { tube(T, g, body, 0.8, 0.65, 4.2, s * x, -1.7, z); tube(T, g, dark, 0.66, 0.66, 0.1, s * x, -1.7, z - 2.15); box(T, g, body, 0.2, 1, 2, s * x, -1, z + 0.8); }
  }
  const fin = plate(T, g, body, [[1.5, 14.5], [8.5, 20], [8.5, 22.5], [1.5, 21.5]], 0, 0.3); fin.rotation.set(-Math.PI / 2, -Math.PI / 2, 0); fin.position.x = 0.15;
  // The boom, ending where tanker.js expects the jet: 32 m back and 11 m down.
  const boom = new T.Group(); boom.position.set(0, -1.6, 17); const len = Math.hypot(15, 9.4); tube(T, boom, dark, 0.16, 0.2, len, 0, 0, len / 2, 8); box(T, boom, body, 2, 0.08, 0.7, 0, 0.1, len * 0.62); boom.rotation.x = Math.atan2(9.4, 15); g.add(boom);
  // Lights on the belly that the pilot lines up with: they turn green when connected.
  const lamp = new T.MeshBasicMaterial({ color: 0xffb020 }); for (const x of [-0.7, 0.7]) box(T, g, lamp, 0.25, 0.1, 5, x, -1.88, -5);
  g.userData.setConnected = on => lamp.color.setHex(on ? 0x30ff70 : 0xffb020);
  return merge(T, g);
}

function bomber(T, g, m, dark, x, z, ry) {
  const make = m => { const b = new T.Group(); tube(T, b, m, 2, 2, 42, 0, 4, 0, 10); tube(T, b, m, 0.3, 2, 6, 0, 4, -24, 10);
  for (const s of [-1, 1]) { plate(T, b, m, [[s, -10], [s * 25, 8], [s * 25, 12], [s, 1]], 4.6, 0.6); plate(T, b, m, [[s * 0.5, 14], [s * 8, 20], [s * 8, 22], [s * 0.5, 19]], 5.5, 0.4); }
  b.position.set(x, 0, z); b.rotation.y = ry; g.add(b); return b; };
  make(m); const s = make(dark); s.scale.set(1, 0.01, 1); s.position.set(x + 7, 2.2, z - 4);
}
// Flat ground pieces lie almost on top of each other. Seen from 15 miles up the depth buffer can't tell them apart,
// so each material is nudged toward the camera by its height.
const lift = (m, y) => { const k = Math.round(y * 10); if (m.polygonOffsetUnits === -8 * k && m.polygonOffset) return m; const c = (m.userData.lift ||= {}); if (!c[k]) { c[k] = m.clone(); c[k].userData = {}; Object.assign(c[k], { polygonOffset: true, polygonOffsetFactor: -k / 10, polygonOffsetUnits: -8 * k }); } return c[k]; };
const pad = (T, g, m, w, d, x, z, y = 0.6, ry = 0) => box(T, g, lift(m, y), w, 1, d, x, y - 0.5, z, ry);

// Flat dark shapes on the ground beside tall things. In a photo from above, the shadow is what shows how tall something is.
const shade = T => new T.MeshBasicMaterial({ color: 0x0a0c0e, transparent: true, opacity: 0.55, depthWrite: false });
function shadow(T, g, m, w, d, h, x, z, y = 2.1) { const L = h * 1.3, s = new T.Mesh(new T.PlaneGeometry(w + L, d + L * 0.5), lift(m, y)); s.rotation.x = -Math.PI / 2; s.position.set(x + L / 2, y, z - L * 0.25); g.add(s); }

function harbor(T) {
  const g = new T.Group(), land = mat(T, 0x6f6a58), sea = mat(T, 0x3f6877, { roughness: 0.6 }), pier = mat(T, 0xb7b2a4), sub = mat(T, 0x0b0d0f), dark = shade(T), roof = mat(T, 0x8c5a48), road = mat(T, 0x4b4b49), ice = mat(T, 0xe8eef0);
  pad(T, g, land, 3200, 3200, 0, 0, 0.5); pad(T, g, sea, 1500, 3200, -850, 0, 1.5); pad(T, g, road, 26, 3000, 160, 0, 1.6);
  for (let i = 0; i < 5; i++) {
    const z = -700 + i * 340; pad(T, g, pier, 520, 34, -350, z, 7);
    if (i !== 2) for (const s of [-1, 1]) if (i !== 4 || s > 0) { // long black hulls tied up beside the piers
      const h = new T.Group(); tube(T, h, sub, 7, 7, 120, 0, 0, 0); tube(T, h, sub, 1.5, 7, 20, 0, 0, -70); tube(T, h, sub, 7, 1, 28, 0, 0, 74); box(T, h, sub, 5, 11, 16, 0, 9, -22); box(T, h, sub, 26, 1.2, 6, 0, 9, -22);
      for (let k = 0; k < 8; k++) for (const e of [-1, 1]) box(T, h, pier, 3, 0.6, 3, e * 2.6, 6.8, 2 + k * 6);
      h.rotation.y = Math.PI / 2; h.position.set(-370, 4, z + s * 32); g.add(h);
    }
    for (let k = 0; k < 3; k++) { const x = 30 + k * 130 + (k ? 80 : 0); box(T, g, roof, 70, 16, 38, x, 8, z); shadow(T, g, dark, 70, 38, 16, x, z); }
  }
  box(T, g, roof, 150, 46, 260, 420, 23, 900); for (let i = 0; i < 6; i++) { const t = new T.Mesh(new T.CylinderGeometry(28, 28, 18, 20), pier); t.position.set(560 + (i % 3) * 90, 9, -760 + (i > 2 ? 90 : 0)); g.add(t); }
  for (let i = 0; i < 24; i++) pad(T, g, ice, 40 + i * 5 % 60, 30 + i * 11 % 50, -900 - (i * 97 % 600), -1500 + i * 124, 2.2, i);
  return g;
}
function airfield(T) {
  const g = new T.Group(), land = mat(T, 0x76785c), tar = mat(T, 0x4f5253), con = mat(T, 0xa9a79c), white = mat(T, 0xf2f2ee), silver = mat(T, 0xdfe3e6, { metalness: 0.3, roughness: 0.4 }), roof = mat(T, 0x8d9ca2), apron = mat(T, 0x6e6d66), dark = shade(T);
  pad(T, g, land, 3600, 3600, 0, 0, 0.5); pad(T, g, tar, 80, 3200, -300, 0, 1.6); pad(T, g, con, 34, 3000, -60, 0, 1.6); pad(T, g, apron, 420, 1300, 220, -100, 1.6);
  for (const z of [-1450, -500, 500, 1450]) pad(T, g, con, 240, 34, -180, z, 1.6);
  for (let i = 0; i < 40; i++) pad(T, g, white, 2, 36, -300, -1500 + i * 77, 1.9); for (const e of [-1, 1]) for (let i = 0; i < 8; i++) pad(T, g, white, 4, 45, -328 + i * 8, e * 1540, 1.9);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) if ((r * 9 + i) % 7 !== 5) bomber(T, g, silver, dark, 130 + r * 170, -660 + i * 135, r ? Math.PI / 2 : -Math.PI / 2);
  for (let i = 0; i < 4; i++) { box(T, g, roof, 120, 30, 150, 540, 15, -560 + i * 250); shadow(T, g, dark, 120, 150, 30, 540, -560 + i * 250); } box(T, g, con, 14, 38, 14, 60, 19, 640);
  for (let i = 0; i < 14; i++) box(T, g, roof, 60, 9, 18, 760 + (i % 2) * 90, 4.5, -520 + i * 80);
  return g;
}
function silos(T) {
  const g = new T.Group(), land = mat(T, 0x5f6b48), dark = shade(T), dirt = mat(T, 0x847a62), con = mat(T, 0xc4c1b5), hole = mat(T, 0x0b0c0d), nose = mat(T, 0xe9ebec), roof = mat(T, 0x59615a), road = mat(T, 0x8a7d62);
  pad(T, g, land, 3600, 3600, 0, 0, 0.5);
  const at = [[-480, -420], [20, -560], [500, -380], [-560, 130], [540, 170], [-270, 540], [300, 560]];
  at.forEach(([x, z], i) => {
    pad(T, g, road, 16, Math.hypot(x, z), x / 2, z / 2, 1.3, Math.atan2(x, z)); pad(T, g, dirt, 210, 210, x, z, 1.8); 
    const ring = new T.Mesh(new T.CylinderGeometry(24, 24, 5, 28), con); ring.position.set(x, 3, z); g.add(ring);
    const open = i === 1 || i === 4, lid = new T.Mesh(new T.CylinderGeometry(15, 15, 5, 8), open ? roof : con); lid.position.set(x + (open ? 38 : 0), 7, z); g.add(lid); shadow(T, g, dark, 34, 34, 9, x + (open ? 26 : 0), z);
    if (open) { const h = new T.Mesh(new T.CylinderGeometry(14, 14, 0.6, 24), hole); h.position.set(x, 5.8, z); g.add(h); const n = new T.Mesh(new T.ConeGeometry(6, 9, 16), nose); n.position.set(x, 9, z); g.add(n); }
    for (const [ax, az, w, d] of [[-95, 0, 2, 190], [95, 0, 2, 190], [0, -95, 190, 2], [0, 95, 190, 2]]) box(T, g, con, w, 4, d, x + ax, 3, z + az);
    box(T, g, roof, 22, 7, 12, x - 60, 4, z + 60); shadow(T, g, dark, 22, 12, 7, x - 60, z + 60);
  });
  pad(T, g, dirt, 360, 300, 0, 0, 1.9); for (let i = 0; i < 6; i++) { const x = -90 + (i % 2) * 150, z = -80 + Math.floor(i / 2) * 75; box(T, g, roof, 80, 14, 26, x, 8, z); shadow(T, g, dark, 80, 26, 14, x, z, 2.3); }
  return g;
}
// What other missions' model files build with.
export const kit = { mat, box, tube, plate, pad, lift, shade, shadow };
export const buildSite = (T, id) => merge(T, { harbor, airfield, silos, ...LIBYA_PLACES }[id](T));

export function buildRadar(T) {
  const g = new T.Group(), dirt = mat(T, 0x94866a), green = mat(T, 0x4c5a3a), white = mat(T, 0xe6e6e0);
  pad(T, g, dirt, 500, 500, 0, 0, 1);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3, x = Math.sin(a) * 170, z = Math.cos(a) * 170; pad(T, g, green, 34, 34, x, z, 3); const r = tube(T, g, white, 0.9, 1.1, 24, x, 9, z, 8); r.rotation.set(-0.8, a, 0, 'YXZ'); }
  box(T, g, green, 14, 9, 18, 0, 5, 0); box(T, g, white, 26, 9, 1.5, 0, 15, 0); return merge(T, g);
}

/** One missile body plus a smoke trail that is reused. The trail is dots kept near the missile, never far-away vertices. */
export function buildMissile(T) {
  const g = new T.Group(), body = new T.Group(), white = mat(T, 0xe9e9e4), fire = new T.MeshBasicMaterial({ color: 0xffc860 });
  tube(T, body, white, 0.5, 0.5, 16, 0, 0, 0, 10); tube(T, body, white, 0.05, 0.5, 3, 0, 0, -9.5, 10); for (const r of [0, Math.PI / 2]) { const f = box(T, body, white, 6, 0.15, 2, 0, 0, 6); f.rotation.z = r; }
  const flame = tube(T, body, fire, 0.7, 0.05, 9, 0, 0, 12.5, 10); body.scale.setScalar(4); // bigger than life, so it can be seen coming
  g.add(body); const puffs = [], geo = new T.SphereGeometry(1, 8, 6);
  for (let i = 0; i < 36; i++) { const p = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xf4f4f2, transparent: true, opacity: 0, depthWrite: false })); p.visible = false; g.add(p); puffs.push(p); }
  let n = 0, since = 0; const back = new T.Vector3(), look = new T.Vector3();
  g.userData = {
    reset() { puffs.forEach(p => { p.visible = false; p.userData = {}; }); },
    update(dt, m, burning) {
      g.position.set(m.x, m.y, m.z); look.set(-m.dir.x, -m.dir.y, -m.dir.z); body.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), look); flame.visible = burning; since += dt;
      if (burning && since > 0.12) { since = 0; const p = puffs[n++ % puffs.length]; p.visible = true; p.userData = { x: m.x, y: m.y, z: m.z, age: 0 }; }
      for (const p of puffs) if (p.visible) { const u = p.userData; u.age += dt; p.position.set(u.x - m.x, u.y - m.y, u.z - m.z).add(back); p.scale.setScalar(14 + u.age * 22); p.material.opacity = Math.max(0, 0.7 - u.age / 6); if (u.age > 4.3) p.visible = false; }
    }
  };
  return g;
}
