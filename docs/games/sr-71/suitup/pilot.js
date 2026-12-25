// The pilot in the pressure suit, drawn in code. The shape is estimated by eye from photographs. No photograph is used in the game.
// Metres, y up, facing +z, feet at y = 0. Left and right match, so shapes are worked out for one side and mirrored.
import { surface, smin, limb, noise, settle, gradient } from './mesher.js';
import { buildHead, face, hair } from './face.js';

const SHO = [0.166, 1.425, -0.01], ELB = [0.303, 1.165, -0.02], WRI = [0.345, 0.925, 0.09], HIP = [0.096, 0.93, 0], KNE = [0.118, 0.51, 0.015], ANK = [0.13, 0.14, -0.015];
const HEAD = [0, 1.715, 0.012], SHELL = [0.139, 0.166, 0.163];
const bump = (v, at, w) => { const t = (v - at) / w; return Math.exp(-t * t); };
const crease = v => { const s = 0.5 + 0.5 * Math.cos(2 * v); return s * s; };        // soft ridges with wider valleys between

function body(x, y, z, puff) {
  const ax = Math.abs(x), g = puff ? 0.013 * Math.min(1, Math.max(0, (y - 0.335) / 0.05)) : 0;
  // torso: wider than it is deep, so it is measured in squashed space
  let d = smin(limb(ax * 0.80, y, z, [0, 1.32, 0], [0, 1.12, 0], 0.135, 0.111), limb(ax * 0.80, y, z, [0, 1.12, 0], [0, 0.955, -0.012], 0.111, 0.146), 0.04);
  d = smin(d, limb(ax, y, z, [0.04, 1.435, -0.015], [0.135, 1.425, -0.015], 0.076, 0.070), 0.09);
  d = smin(d, limb(ax, y, z, [0, 1.44, 0], [0, 1.56, 0.005], 0.112, 0.108), 0.05);
  const up = limb(ax, y, z, SHO, ELB, 0.075, 0.060), fore = limb(ax, y, z, ELB, WRI, 0.060, 0.049), arm = smin(up, fore, 0.03);
  const th = limb(ax, y, z, HIP, KNE, 0.108, 0.075), sh = limb(ax, y, z, KNE, ANK, 0.075, 0.054); let leg = smin(th, sh, 0.03);
  if (y < 0.345) leg += Math.min(0.018, (0.345 - y) * 0.7);                               // tucked into the boot
  d = smin(d, arm, 0.045); d = smin(d, leg, 0.05);
  if (d - g > 0.035 || d < -0.05) return d - g;
  // cloth folds: run across each limb, and bunch up at elbows, waist, hips, knees and ankles
  const w = noise(x * 7 + 3, y * 7, z * 7) * 1.1 + noise(x * 15, y * 15, z * 15 + 7) * 0.18, inArm = arm < leg && arm < d + 0.02 && ax > 0.17;
  let s, amp;
  if (inArm) { s = y * 1.05 - z * 0.35; amp = 0.0035 + 0.0085 * bump(y, 1.17, 0.085) + 0.004 * bump(y, 1.00, 0.03) + 0.003 * bump(y, 1.36, 0.05) - 0.0045 * bump(y, 0.925, 0.022); }
  else if (y < 0.9) { s = y + z * 0.35 + ax * 0.2; amp = 0.0045 + 0.0085 * bump(y, 0.53, 0.09) + 0.010 * bump(y, 0.40, 0.05) + 0.008 * bump(y, 0.86, 0.06); }
  else { s = y + ax * 0.55; amp = 0.003 + 0.007 * bump(y, 1.09, 0.07) + 0.006 * bump(y, 0.93, 0.05) + 0.004 * bump(y, 1.5, 0.04); }
  if (y < 0.36) amp *= Math.max(0.1, (y - 0.31) / 0.05);                                  // smooth where it goes into the boot
  const f = crease(s * 58 + w * 3.0) * (0.55 + 0.45 * noise(x * 11, y * 11, z * 11 + 4)) + crease(s * 31 - ax * 16 + w * 3.6 + 1.3) * (0.6 + 0.5 * noise(x * 8 + 9, y * 8, z * 8));
  return d - g + (f - 0.35) * amp * (puff ? 0.18 : 1);
}
const suit = (x, y, z) => Math.max(body(x, y, z, false), 0.285 - y, y - 1.555, cutWrist(x, y, z));
const suitFull = (x, y, z) => Math.max(body(x, y, z, true), 0.285 - y, y - 1.555, cutWrist(x, y, z));
const AX = (() => { const v = WRI.map((a, i) => a - ELB[i]), l = Math.hypot(...v); return v.map(a => a / l); })();
const cutWrist = (x, y, z) => Math.abs(x) < 0.25 || y < 0.8 ? -1 : (Math.abs(x) - WRI[0]) * AX[0] + (y - WRI[1]) * AX[1] + (z - WRI[2]) * AX[2] - 0.002;

// Hand: fingers hang down (-y), thumb to the front (+z), palm towards the leg (-x). Loosely closed, ready for a handle.
function hand(x, y, z) {
  let d = smin(limb(x, y, z, [0, 0.03, 0], [0, -0.03, 0], 0.040, 0.030), limb(x, y * 1, z, [0, -0.045, 0.022], [0.002, -0.088, 0.026], 0.021, 0.018), 0.025);
  d = smin(d, limb(x, y, z, [0, -0.045, -0.016], [0.002, -0.084, -0.028], 0.021, 0.017), 0.022); d = smin(d, limb(x, y, z, [0, -0.05, 0.002], [0.002, -0.09, 0], 0.021, 0.018), 0.02);
  let f = 1; for (const [fz, l] of [[0.034, 0.94], [0.0115, 1.03], [-0.0115, 0.98], [-0.0335, 0.82]]) {
    const y0 = -0.088 + Math.abs(fz) * 0.12, a = [0.002, y0, fz], b = [-0.008, y0 - 0.042 * l, fz], c = [-0.034, y0 - 0.060 * l, fz * 0.97], e = [-0.054, y0 - 0.044 * l, fz * 0.95];
    f = Math.min(f, smin(smin(limb(x, y, z, a, b, 0.0125, 0.0118), limb(x, y, z, b, c, 0.0118, 0.0112), 0.006), limb(x, y, z, c, e, 0.0112, 0.0100), 0.006)); }
  const t = smin(limb(x, y, z, [-0.004, -0.028, 0.026], [-0.016, -0.068, 0.054], 0.019, 0.0145), limb(x, y, z, [-0.016, -0.068, 0.054], [-0.034, -0.100, 0.046], 0.0145, 0.0112), 0.008);
  d = smin(smin(d, f, 0.010), t, 0.016);
  return d + (crease(y * 120 + noise(x * 40, y * 40, z * 40) * 2) - 0.3) * 0.0016;
}
function boot(x, y, z) {
  let d = smin(limb(x, y, z, [0, 0.335, -0.012], [0, 0.11, -0.012], 0.081, 0.058), limb(x * 0.92, y, z, [0, 0.062, -0.040], [0, 0.056, 0.02], 0.050, 0.052), 0.05);
  d = smin(d, limb(x * 0.84, y * 1.08, z, [0, 0.058, 0.02], [0, 0.046, 0.158], 0.050, 0.046), 0.05);
  d += (crease(y * 95 + z * 30 + noise(x * 25, y * 25, z * 25) * 2.4) - 0.3) * 0.0045 * (bump(y, 0.115, 0.04) + 0.3);
  const w = 0.040 + 0.010 * Math.min(1, Math.max(0, (z + 0.02) / 0.1)), q = [Math.abs(x) - w, 0, z < 0.055 ? -0.052 - z : z - 0.155], sole = Math.max(Math.hypot(Math.max(q[0], 0), Math.max(q[2], 0)) + Math.min(Math.max(q[0], q[2]), 0) - 0.012 + (z < -0.01 || z > 0.03 || y > 0.022 ? 0 : 0.01), y - 0.026, -y + 0.001);
  return Math.min(Math.max(d, 0.02 - y, y - 0.325), sole);
}
// The helmet is hollow, with an opening for the face. `outline` is the edge of the opening at 1.
const LON = 1.36, LAT = 0.70, MID = 0.13;
const inOpening = (x, y, z) => { const dx = x / SHELL[0], dy = (y - HEAD[1]) / SHELL[1], dz = (z - HEAD[2]) / SHELL[2], u = Math.atan2(dx, dz) / LON, v = (Math.atan2(dy, Math.hypot(dx, dz)) - MID) / LAT / (1 - 0.10 * Math.min(1, u * u)); return (Math.abs(u) ** 2.7 + Math.abs(v) ** 2.7) ** (1 / 2.7); };
const outer = (x, y, z) => { const k = Math.hypot(x / SHELL[0], (y - HEAD[1]) / SHELL[1], (z - HEAD[2]) / SHELL[2]); return smin((k - 1) * 0.15, limb(x, y, z, [0, 1.66, 0.006], [0, 1.57, 0.006], 0.119, 0.121), 0.05); };
const helmet = (x, y, z) => { const d = outer(x, y, z); return Math.max(d, -d - 0.018, (1.0 - inOpening(x, y, z)) * 0.10, 1.575 - y); };

/** Fine weave and small wrinkles, worked out per pixel, so no picture files are needed. */
export function cloth(mat, scale, strength) {
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCloth;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCloth = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vCloth;
float ch(vec3 p){ p=fract(p*vec3(0.1031,0.1030,0.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float cn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z); }
float clothH(vec3 p){ p*=${scale.toFixed(1)}; return cn(p*vec3(28.0,60.0,28.0))*0.55+cn(p*vec3(90.0,150.0,90.0))*0.25+cn(p*520.0)*0.14; }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= 0.86 + 0.28*cn(vCloth*14.0);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ float hh=clothH(vCloth)*${strength.toFixed(4)}; vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition); vec3 r1=cross(py,normal),r2=cross(normal,px); float dt=dot(px,r1);
  vec3 g=sign(dt)*(dFdx(hh)*r1+dFdy(hh)*r2); normal=normalize(abs(dt)*normal-g); }`);
  };
  mat.customProgramCacheKey = () => `cloth${scale}/${strength}`; return mat;
}

/** Helpers for one figure whose suit has the shape `f`, or `full` when filled with air. */
export function tailor(T, root, mats, f, full) {
  const geo = m => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(m.position, 3)); g.setAttribute('normal', new T.BufferAttribute(m.normal, 3)); if (m.shade) g.setAttribute('color', new T.BufferAttribute(m.shade, 3)); if (m.uv) g.setAttribute('uv', new T.BufferAttribute(m.uv, 2)); g.setIndex(m.index);
    if (m.morphPosition) { g.morphAttributes.position = [new T.BufferAttribute(m.morphPosition, 3)]; g.morphAttributes.normal = [new T.BufferAttribute(m.morphNormal, 3)]; } return g; };
  const puffers = [], mesh = (g, m, to = root) => { const o = new T.Mesh(g.isBufferGeometry ? g : geo(g), m); o.castShadow = o.receiveShadow = true; to.add(o); if (o.geometry.morphAttributes.position) puffers.push(o); return o; };

  // ---------- webbing that lies on the suit and moves out with it ----------
  const snug = (on, p) => { const q = settle(on, p, 5), g = gradient(on, ...q, 0.02); return [q, g]; };
  function strap(points, width, mat, { lift = 0.006, n = 40, close = false, to = root } = {}) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), close), M = {}, across = 6;
    for (const [key, on] of [['', f], ['morph', full]]) {
      let pts = []; for (let i = 0; i <= n; i++) { const p = curve.getPoint(i / n), t = curve.getTangent(i / n); pts.push([p, t]); }
      const P = new Float32Array((n + 1) * (across + 1) * 3), rows = [];
      for (const [p, t] of pts) { const [q, g] = snug(on, p.toArray()), side = new T.Vector3(...g).cross(t).normalize(), row = []; for (let j = 0; j <= across; j++) { const o = (j / across - 0.5) * width, e = Math.abs(j / across - 0.5) > 0.49 ? 0.0035 : 0, s = settle(on, [q[0] + side.x * o, q[1] + side.y * o, q[2] + side.z * o], 3); row.push(s.map((v, c) => v + g[c] * (lift - e))); } rows.push(row); }
      for (let pass = 0; pass < 5; pass++) for (let i = 1; i < n; i++) for (let j = 0; j <= across; j++) for (let c = 0; c < 3; c++) rows[i][j][c] = rows[i][j][c] * 0.5 + (rows[i - 1][j][c] + rows[i + 1][j][c]) * 0.25;
      rows.forEach((r, i) => r.forEach((v, j) => P.set(v, (i * (across + 1) + j) * 3)));
      const g = new T.BufferGeometry(), I = []; for (let i = 0; i < n; i++) for (let j = 0; j < across; j++) { const a = i * (across + 1) + j; I.push(a, a + 1, a + across + 1, a + 1, a + across + 2, a + across + 1); }
      g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); M[key ? 'morphPosition' : 'position'] = P; M[key ? 'morphNormal' : 'normal'] = g.attributes.normal.array; M.index = I;
    }
    M.uv = new Float32Array((n + 1) * (across + 1) * 2); for (let i = 0; i <= n; i++) for (let j = 0; j <= across; j++) M.uv.set([i / n, j / across], (i * (across + 1) + j) * 2);
    return mesh(M, mat, to);
  }
  const place = (p, parts, tilt = 0) => { const [q, g] = snug(f, p), o = new T.Group(); o.position.set(...q).addScaledVector(new T.Vector3(...g), 0.010); o.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(...g)); o.rotateZ(tilt); for (const [w, h, d, x, y, z, m] of parts) { const b = mesh(slab(w, h, d), mats[m], o); b.position.set(x, y, z); } root.add(o); return o; };
  const slab = (w, h, d) => { const r = Math.min(w, h) * 0.18, s = new T.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); const b = Math.min(d * 0.25, 0.004); const g = new T.ExtrudeGeometry(s, { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 4 }); g.translate(0, 0, b - d / 2); return g; };
  const lathe = (prof, m, to) => mesh(new T.LatheGeometry(prof.map(p => new T.Vector2(...p)), 72), m, to);
  return { geo, puffers, mesh, snug, strap, place, slab, lathe };
}

/** Builds the figure a slice at a time: run it to the end with `next()`. Returns the parts the scene moves. */
export function* buildPilot(T, visorMaterial, plateMaterial) {
  const root = new T.Group(), helm = new T.Group(), std = o => new T.MeshStandardMaterial(o), mats = {
    suit: cloth(std({ color: 0x86c9a6, roughness: 0.78, vertexColors: true }), 1, 0.0016), glove: cloth(std({ color: 0x5b4a33, roughness: 0.62, vertexColors: true }), 1.6, 0.0009),
    boot: cloth(std({ color: 0x1c1917, roughness: 0.42, vertexColors: true }), 1.2, 0.0005), skin: std({ color: 0xd9a583, roughness: 0.6, vertexColors: true }), 
    shell: new T.MeshPhysicalMaterial({ color: 0xe9e9e4, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.12, vertexColors: true }), metal: std({ color: 0xb9bec4, roughness: 0.3, metalness: 1 }), steel: std({ color: 0x6f757b, roughness: 0.38, metalness: 1 }),
    web: cloth(std({ color: 0x5d6358, roughness: 0.85, side: T.DoubleSide }), 2.2, 0.0010), dark: cloth(std({ color: 0x272b2b, roughness: 0.8, side: T.DoubleSide }), 1.5, 0.0010), hose: std({ color: 0x4c5150, roughness: 0.55 }), box: std({ color: 0xd9dad3, roughness: 0.42 }), black: std({ color: 0x15171a, roughness: 0.5 }), red: std({ color: 0xa32018, roughness: 0.5 }) };
  mats.glove2 = std({ color: 0x4a3c2a, roughness: 0.8 });
  const { geo, puffers, mesh, snug, strap, place, slab, lathe } = tailor(T, root, mats, suit, suitFull);

  mesh(yield* surface(suit, [-0.46, 0.18, -0.21], [0.46, 1.58, 0.21], 0.0095, suitFull), mats.suit);
  const handGeo = geo(yield* surface(hand, [-0.09, -0.18, -0.07], [0.06, 0.08, 0.09], 0.0042)), bootGeo = geo(yield* surface(boot, [-0.10, -0.01, -0.12], [0.10, 0.34, 0.23], 0.0075));
  const shellGeo = geo(yield* surface(helmet, [-0.17, 1.56, -0.18], [0.17, 1.90, 0.20], 0.0075));

  // ---------- hands, boots ----------
  const gloves = [], down = new T.Vector3(0, -1, 0), ax = new T.Vector3();
  for (const side of [-1, 1]) {
    const arm = new T.Group(); arm.position.set(WRI[0] * side, WRI[1], WRI[2]); arm.quaternion.setFromUnitVectors(down, ax.set(AX[0] * side, AX[1], AX[2])); arm.scale.x = side; root.add(arm);
    const bare = mesh(handGeo, mats.skin, arm); bare.scale.setScalar(0.86);
    const g = new T.Group(); arm.add(g); mesh(handGeo, mats.glove, g); const ring = new T.Group(); g.add(ring); ring.position.y = 0.006;
    for (const [y, r, h, m] of [[0, 0.0635, 0.013, 'metal'], [0.013, 0.061, 0.013, 'steel'], [-0.012, 0.058, 0.012, 'steel'], [-0.024, 0.049, 0.014, 'glove2']]) { const c = mesh(new T.CylinderGeometry(r, r, h, 48), mats[m], ring); c.position.y = y; }
    const tab = mesh(new T.BoxGeometry(0.018, 0.012, 0.010), mats.red, ring); tab.position.set(0, 0.002, 0.064);
    gloves.push({ group: g, ring, bare });
    const b = mesh(bootGeo, mats.boot); b.position.set(ANK[0] * side, 0, -0.003); b.rotation.y = 0.14 * side; b.scale.x = side;
    const zip = mesh(new T.TorusGeometry(0.0805, 0.006, 8, 40), mats.boot, b); zip.rotation.x = Math.PI / 2; zip.position.set(0, 0.322, -0.012);
  }
  yield;

  for (const k of [-1, 1]) {
    strap([[0.075 * k, 1.05, -0.14], [0.09 * k, 1.25, -0.15], [0.115 * k, 1.42, -0.12], [0.118 * k, 1.51, -0.02], [0.118 * k, 1.44, 0.09], [0.112 * k, 1.30, 0.13], [0.105 * k, 1.12, 0.13], [0.13 * k, 0.98, 0.11]], 0.044, mats.web, { n: 96 });
    strap([[0.13 * k, 0.99, 0.11], [0.18 * k, 0.92, 0.04], [0.17 * k, 0.88, -0.07], [0.08 * k, 0.86, -0.10]], 0.042, mats.web, { n: 34 }); yield;
    place([0.114 * k, 1.385, 0.13], [[0.056, 0.026, 0.016, 0, 0.022, 0.004, 'metal'], [0.050, 0.044, 0.013, 0, -0.012, 0.003, 'steel'], [0.030, 0.010, 0.020, 0, -0.012, 0.006, 'metal']]);
    place([0.115 * k, 1.03, 0.13], [[0.052, 0.030, 0.014, 0, 0, 0.004, 'steel'], [0.056, 0.008, 0.018, 0, 0.012, 0.005, 'metal']]);
    strap([[0.118 * k, 1.335, 0.13], [0.116 * k, 1.27, 0.135], [0.113 * k, 1.19, 0.13]], 0.082, mats.dark, { lift: 0.012, n: 22 });       // life-vest pouches
    strap([[0.150 * k, 0.76, 0.10], [0.150 * k, 0.70, 0.10], [0.145 * k, 0.61, 0.09]], 0.115, mats.suit2 ||= cloth(std({ color: 0x68ad8b, roughness: 0.8, side: T.DoubleSide }), 1, 0.0014), { lift: 0.009, n: 16 }); yield; // thigh pockets
  }
  strap([[-0.13, 1.225, 0.12], [0, 1.225, 0.15], [0.13, 1.225, 0.12]], 0.036, mats.web, { lift: 0.008, n: 30 }); place([0, 1.225, 0.16], [[0.060, 0.042, 0.016, 0, 0, 0.010, 'steel'], [0.022, 0.026, 0.022, 0, 0, 0.012, 'metal']]);
  strap([[-0.20, 1.03, 0.0], [-0.12, 1.03, 0.12], [0, 1.03, 0.15], [0.12, 1.03, 0.12], [0.20, 1.03, 0.0]], 0.040, mats.web, { lift: 0.010, n: 44 });
  yield;
  // shoulder flag
  const cv = document.createElement('canvas'); cv.width = 380; cv.height = 200; const c = cv.getContext('2d'); for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#d8d3c6' : '#94242a'; c.fillRect(0, i * 200 / 13, 380, 200 / 13 + 1); }
  c.fillStyle = '#27345c'; c.fillRect(0, 0, 152, 108); c.fillStyle = '#e2ded2'; for (let r = 0; r < 9; r++) for (let q = 0; q < (r % 2 ? 5 : 6); q++) { c.beginPath(); c.arc(13 + q * 25.2 + (r % 2 ? 12.6 : 0), 11 + r * 10.8, 3.6, 0, 7); c.fill(); }
  const flagTex = new T.CanvasTexture(cv); flagTex.colorSpace = T.SRGBColorSpace; flagTex.anisotropy = 4;
  const flag = strap([[0.268, 1.34, 0.075], [0.305, 1.345, 0.0], [0.268, 1.35, -0.085]], 0.072, std({ map: flagTex, roughness: 0.9, side: T.DoubleSide }), { lift: 0.007, n: 24 }); mats.flag = flag.material;

  // ---------- neck ring, tie-down cable, air ports ----------
  const neck = new T.Group(); neck.position.set(0, 1.548, 0.006); root.add(neck);
  lathe([[0.108, -0.020], [0.131, -0.018], [0.134, -0.014], [0.134, 0.002], [0.131, 0.005], [0.112, 0.006]], mats.steel, neck);
  const cable = pts => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 48, 0.0030, 8), mats.steel);
  const pulley = settle(suit, [0, 1.30, 0.17], 5); for (const k of [-1, 1]) cable([[0.129 * k, 1.545, 0.045], [0.112 * k, 1.495, 0.112], [0.062 * k, 1.405, pulley[2] + 0.016], [0.008 * k, 1.318, pulley[2] + 0.018]]);
  const wheel = mesh(new T.CylinderGeometry(0.023, 0.023, 0.009, 36), mats.metal); wheel.rotation.x = Math.PI / 2; wheel.position.set(0, 1.312, pulley[2] + 0.016); place([0, 1.30, 0.16], [[0.018, 0.074, 0.010, 0, -0.012, 0.014, 'steel']]);
  const port = (p, r) => { const [q, g] = snug(suit, p), o = new T.Group(); o.position.set(...q).addScaledVector(new T.Vector3(...g), 0.020); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...g)); root.add(o); lathe([[r * 1.25, -0.026], [r * 1.25, 0.008], [r, 0.010], [r, 0.022], [r * 0.7, 0.024], [r * 0.6, 0.020], [0, 0.020]], mats.metal, o); return new T.Vector3(...q).addScaledVector(new T.Vector3(...g), 0.04); };
  const air = port([0.052, 1.135, 0.16], 0.023); port([-0.055, 1.135, 0.16], 0.027);
  yield;

  // ---------- head and helmet ----------
  const head = yield* buildHead(T, mesh, root), collar = mesh(new T.CircleGeometry(0.112, 48), mats.dark); collar.rotation.x = -Math.PI / 2; collar.position.set(0, 1.5562, 0.006);
  { const p = shellGeo.attributes.position, col = shellGeo.attributes.color; for (let i = 0; i < p.count; i++) if (outer(p.getX(i), p.getY(i), p.getZ(i)) < -0.003 || p.getZ(i) > 0 && inOpening(p.getX(i), p.getY(i), p.getZ(i)) < 1.05) col.setXYZ(i, 0.10, 0.105, 0.11); }   // dark lining
  root.add(helm); mesh(shellGeo, mats.shell, helm);
  const on = (lon, lat, grow) => [HEAD[0] + (SHELL[0] + grow) * Math.sin(lon) * Math.cos(lat), HEAD[1] + (SHELL[1] + grow) * Math.sin(lat), HEAD[2] + (SHELL[2] + grow) * Math.cos(lon) * Math.cos(lat)];
  const plate = new T.Group(), shade = new T.Group(), outline = (a, r) => { const c0 = Math.cos(a), s0 = Math.sin(a), k = (Math.abs(c0) ** 2.7 + Math.abs(s0) ** 2.7) ** (-1 / 2.7) * r; return [c0 * k * LON, MID + s0 * k * LAT * (1 - 0.10 * (c0 * k) ** 2)]; };
  { const R = 26, A = 96, P = [], I = []; for (let r = 0; r <= R; r++) for (let a = 0; a <= A; a++) P.push(...on(...outline(a / A * Math.PI * 2, r / R), 0)); for (let r = 0; r < R; r++) for (let a = 0; a < A; a++) { const q = r * (A + 1) + a; I.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); const Nn = []; for (let i = 0; i < P.length; i += 3) { const v = new T.Vector3((P[i] - HEAD[0]) / SHELL[0] ** 2, (P[i + 1] - HEAD[1]) / SHELL[1] ** 2, (P[i + 2] - HEAD[2]) / SHELL[2] ** 2).normalize(); Nn.push(v.x, v.y, v.z); } g.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g.setIndex(I); g.translate(-HEAD[0], -HEAD[1], -HEAD[2]); for (const [to, m, grow] of [[plate, plateMaterial, 1.05], [shade, visorMaterial, 1.115]]) { to.position.set(...HEAD); helm.add(to); const o = mesh(g, m, to); o.scale.setScalar(grow); o.castShadow = m === visorMaterial; }
    const rim = (r, thick, m, grow) => { const pts = []; for (let a = 0; a < 90; a++) pts.push(new T.Vector3(...on(...outline(a / 90 * Math.PI * 2, r), grow))); mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 160, thick, 8, true), m, helm); };
    { const P2 = [], I2 = [], prof = [[0.99, 0.004], [0.972, 0.001], [0.965, -0.005], [0.970, -0.014], [1.0, -0.020]], w = prof.length; for (let i = 0; i <= 120; i++) for (const [r, grow] of prof) P2.push(...on(...outline(i / 120 * Math.PI * 2, r), grow)); for (let i = 0; i < 120; i++) for (let j = 0; j < w - 1; j++) { const q = i * w + j; I2.push(q, q + 1, q + w, q + 1, q + w + 1, q + w); }
      const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(P2, 3)); e.setIndex(I2); e.computeVertexNormals(); mats.seal = std({ color: 0x24272a, roughness: 0.7, side: T.DoubleSide }); mesh(e, mats.seal, helm); }   // rubber seal around the opening
    rim(1.0, 0.0048, mats.metal, 0.009); rim(1.055, 0.0062, mats.black, 0.003); }
  for (const k of [-1, 1]) { const h = mesh(new T.CylinderGeometry(0.023, 0.026, 0.016, 32), mats.metal, helm); h.rotation.z = Math.PI / 2; h.position.set((SHELL[0] + 0.009) * k, 1.705, -0.004); const b = mesh(new T.CylinderGeometry(0.010, 0.010, 0.022, 20), mats.steel, helm); b.rotation.z = Math.PI / 2; b.position.set((SHELL[0] + 0.012) * k, 1.705, -0.004); }
  { const pts = []; for (let i = 0; i <= 40; i++) { const a = (i / 40 * 2 - 1) * Math.PI / 2, e = Math.cos(a); pts.push(new T.Vector3(Math.sin(a) * 0.157, 1.703 - 0.100 * Math.min(1, e * 1.35) ** 0.9, -0.004 + e * 0.176)); } mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 90, 0.0068, 10), mats.metal, helm);   // the bar that clamps the visor shut
    const l = mesh(slab(0.052, 0.024, 0.016), mats.steel, helm); l.position.set(0, 1.601, 0.176); const l2 = mesh(slab(0.026, 0.034, 0.014), mats.metal, helm); l2.position.set(0, 1.596, 0.182); }
  const lock = new T.Group(); lock.position.set(0, 1.565, 0.006); helm.add(lock); lathe([[0.112, -0.008], [0.129, -0.008], [0.132, -0.004], [0.132, 0.010], [0.128, 0.014], [0.121, 0.018], [0.112, 0.018]], mats.metal, lock); const latch = mesh(slab(0.046, 0.020, 0.012), mats.black, lock); latch.position.set(0, 0.002, 0.134); for (const x of [-0.012, 0.012]) { const s = mesh(new T.SphereGeometry(0.0028, 10, 8), mats.metal, lock); s.position.set(x, 0.002, 0.141); }
  yield;

  // ---------- the portable cooler and its hose ----------
  const cooler = new T.Group(); root.add(cooler); const grip = new T.Vector3(-0.036, -0.122, 0).applyMatrix4(gloves[1].group.parent.updateWorldMatrix(true, false) || gloves[1].group.parent.matrixWorld); cooler.position.copy(grip);
  const bar = mesh(new T.CylinderGeometry(0.010, 0.010, 0.13, 16), mats.black, cooler); bar.rotation.x = Math.PI / 2; for (const k of [-1, 1]) { const s = mesh(new T.CylinderGeometry(0.006, 0.006, 0.06, 12), mats.metal, cooler); s.position.set(0, -0.03, 0.062 * k); }
  const crate = mesh(slab(0.30, 0.25, 0.17), mats.box, cooler); crate.rotation.y = Math.PI / 2; crate.position.y = -0.185; const lid = mesh(slab(0.306, 0.016, 0.176), mats.steel, cooler); lid.rotation.y = Math.PI / 2; lid.position.y = -0.098; const vent = mesh(slab(0.10, 0.07, 0.006), mats.black, cooler); vent.position.set(0, -0.20, 0.156); const dial = mesh(new T.CylinderGeometry(0.018, 0.018, 0.012, 24), mats.metal, cooler); dial.rotation.x = Math.PI / 2; dial.position.set(0, -0.135, 0.152);
  { const a = air, b = grip.clone().add(new T.Vector3(0, -0.10, 0.11)), path = new T.CatmullRomCurve3([a, a.clone().add(new T.Vector3(0.01, -0.02, 0.07)), new T.Vector3(0.13, 0.93, 0.30), new T.Vector3(0.24, 0.78, 0.30), b.clone().add(new T.Vector3(-0.02, 0.05, 0.05)), b]), g = new T.TubeGeometry(path, 260, 0.0135, 12), p = g.attributes.position, nn = g.attributes.normal; for (let i = 0; i <= 260; i++) for (let j = 0; j <= 12; j++) { const q = i * 13 + j, o = i % 4 < 2 ? 0.0018 : -0.0008; p.setXYZ(q, p.getX(q) + nn.getX(q) * o, p.getY(q) + nn.getY(q) * o, p.getZ(q) + nn.getZ(q) * o); } g.computeVertexNormals(); const h = mesh(g, mats.hose); cooler.userData.hose = h; }

  return { root, mats, helm, plate, shade, lock, gloves, cooler, head, showCooler(v) { cooler.visible = cooler.userData.hose.visible = v; },
    puff(v) { for (const o of puffers) o.morphTargetInfluences[0] = v; for (const g of gloves) g.group.scale.setScalar(1 + 0.05 * v); },
    dispose() { root.traverse(o => { o.geometry?.dispose(); }); for (const m of [...Object.values(mats), ...Object.values(head.mats)]) m.dispose(); flagTex.dispose(); } };
}
export const shapes = { suit, suitFull, hand, boot, face, hair, helmet };
