// A Welsh terrier in a pressure suit, sitting. Metres, y up, facing +z, floor at y = 0. Shapes are by eye from the breed's description:
// long square muzzle with a beard, bushy brows, small ears folded forward, tan head, black back (hidden by the suit).
import { surface, smin, limb, noise } from './mesher.js';
import { tailor, cloth } from './pilot.js';

const wave = v => { const s = 0.5 + 0.5 * Math.cos(2 * v); return s * s; }, egg = (x, y, z, c, r) => (Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]) - 1) * Math.min(...r);
function shape(x, y, z, puff) {
  const ax = Math.abs(x);
  let d = smin(limb(x, y, z, [0, 0.135, -0.085], [0, 0.315, 0.035], 0.108, 0.094), limb(x, y, z, [0, 0.33, 0.04], [0, 0.425, 0.070], 0.086, 0.112), 0.07);
  d = smin(d, limb(ax, y, z, [0.060, 0.30, 0.062], [0.064, 0.05, 0.092], 0.045, 0.033), 0.035);
  d = smin(d, limb(ax, y, z, [0.088, 0.115, -0.045], [0.098, 0.105, 0.020], 0.078, 0.062), 0.04); d = smin(d, limb(ax, y, z, [0.108, 0.045, -0.02], [0.112, 0.036, 0.085], 0.036, 0.034), 0.03);
  d = smin(d, limb(x, y, z, [0, 0.13, -0.175], [0, 0.30, -0.235], 0.027, 0.018), 0.03);
  const g = puff ? 0.009 : 0; if (d > 0.03 || d < -0.04) return d - g;
  const w = noise(x * 13, y * 13, z * 13 + 5) * 1.1, s = y + z * 0.3 + ax * 0.3;
  const f = wave(s * 95 + w * 2.6) * (0.6 + 0.4 * noise(x * 20, y * 20, z * 20)) + wave(s * 52 - ax * 25 + w * 3 + 1) * 0.5;
  return d - g + (f - 0.35) * 0.0036 * (puff ? 0.15 : 1);
}
const suit = (x, y, z) => Math.max(shape(x, y, z, false), y - 0.428, 0.030 - y), full = (x, y, z) => Math.max(shape(x, y, z, true), y - 0.428, 0.030 - y);
const paw = (x, y, z) => Math.max(Math.min(smin(smin(limb(x, y, z, [0, 0.075, 0], [0, 0.030, 0.008], 0.037, 0.035), limb(x, y, z, [-0.016, 0.024, 0.036], [0.016, 0.024, 0.036], 0.022, 0.022), 0.02), limb(x, y, z, [0, 0.024, 0.040], [0, 0.026, 0.044], 0.022, 0.022), 0.01)), 0.002 - y, y - 0.078);

// The head is drawn about its own joint, the top of the neck.
const MUZ = (x, y, z) => { const t = Math.min(1, Math.max(0, (z - 0.03) / 0.115)), qx = Math.abs(x) - (0.024 - 0.004 * t), qy = Math.abs(y - (0.046 + 0.001 * t)) - (0.021 - 0.003 * t), qz = Math.abs(z - 0.085) - 0.060; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - 0.012; };
function head(x, y, z) {
  const ax = Math.abs(x); let d = smin(egg(x, y, z, [0, 0.078, -0.004], [0.058, 0.050, 0.064]), limb(x, y, z, [0, 0.05, -0.012], [0, -0.075, -0.020], 0.052, 0.062), 0.03);
  d = smin(d, MUZ(x, y, z), 0.022); d = smin(d, egg(x, y, z, [0, 0.026, 0.122], [0.030, 0.030, 0.030]), 0.018); d = smin(d, egg(ax, y, z, [0.030, 0.045, 0.050], [0.026, 0.032, 0.036]), 0.02);
  d = smin(d, limb(ax, y, z, [0.041, 0.108, 0.043], [0.017, 0.112, 0.058], 0.0065, 0.0080), 0.010);
  return Math.max(d, -egg(ax, y, z, [0.0270, 0.088, 0.066], [0.0125, 0.0110, 0.013]), -0.075 - y);
}
const ear = (x, y, z) => { const ax = Math.abs(x), T = [0.060, 0.076, 0.052]; let d = 1; for (const b of [[0.030, 0.124, 0.014], [0.046, 0.124, 0.002], [0.060, 0.112, -0.012]]) d = smin(d, limb(ax, y, z, b, T, 0.0075, 0.0042), 0.022); return smin(d, limb(ax, y, z, [0.030, 0.114, 0.004], [0.056, 0.104, -0.016], 0.010, 0.010), 0.02); };

/** Short coat, drawn as thin layers with holes, so the edges look wiry. */
function coat(T, layers) {
  const m = new T.MeshStandardMaterial({ roughness: 0.85, vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float hair; attribute vec3 comb; varying vec3 vRoot; varying float vLayer;')
      .replace('#include <begin_vertex>', `vRoot = position; vLayer = float(gl_InstanceID) / ${(layers - 1).toFixed(1)}; vec3 transformed = position + (normal * vLayer + comb * vLayer * vLayer) * hair;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vRoot; varying float vLayer;
float fh(vec3 p){ p=fract(p*vec3(0.1031,0.1030,0.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 q = vRoot*vec3(980.0,900.0,820.0), i = floor(q); float tuft = fh(floor(vRoot*130.0)+7.0), a = fh(i); if (vLayer > 0.01 && a*0.75+tuft*0.35 < vLayer*1.02) discard; diffuseColor.rgb *= (0.42 + 0.62*vLayer) * (0.74 + 0.5*fh(i+3.0)); }`);
  };
  m.customProgramCacheKey = () => 'coat' + layers; return m;
}

export function* buildTerrier(T, shared, glassMaterial) {
  const root = new T.Group(), kit = tailor(T, root, shared, suit, full), { geo, mesh, strap, place, slab, lathe, puffers } = kit, own = [];
  mesh(yield* surface(suit, [-0.20, 0.0, -0.30], [0.20, 0.46, 0.20], 0.0072, full), shared.suit);
  const pawGeo = geo(yield* surface(paw, [-0.05, -0.006, -0.05], [0.05, 0.09, 0.08], 0.0045)); for (const k of [-1, 1]) for (const [x, z, t] of [[0.064, 0.092, 0.05], [0.112, 0.085, 0.25]]) { const p = mesh(pawGeo, shared.boot); p.position.set(x * k, 0, z); p.rotation.y = t * k; p.scale.x = k; }
  strap([[-0.088, 0.40, -0.02], [-0.084, 0.36, 0.09], [-0.045, 0.27, 0.13], [0, 0.215, 0.13]], 0.022, shared.web, { lift: 0.005, n: 26 }); strap([[0.088, 0.40, -0.02], [0.084, 0.36, 0.09], [0.045, 0.27, 0.13], [0, 0.215, 0.13]], 0.022, shared.web, { lift: 0.005, n: 26 }); yield;
  strap([[-0.115, 0.20, -0.03], [-0.085, 0.205, 0.08], [0, 0.21, 0.13], [0.085, 0.205, 0.08], [0.115, 0.20, -0.03]], 0.022, shared.web, { lift: 0.006, n: 34 }); place([0, 0.212, 0.14], [[0.036, 0.028, 0.010, 0, 0, 0.006, 'steel'], [0.014, 0.016, 0.014, 0, 0, 0.008, 'metal']]);
  { // paw badge on the chest
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), dot = (x, y, rx, ry, t = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, t, 0, 7); g.fill(); }; g.fillStyle = '#1d2a4d'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#e8c15a'; g.lineWidth = 7; g.strokeRect(5, 5, 118, 118); g.fillStyle = '#f0ead8'; dot(64, 82, 24, 19); dot(33, 56, 9, 13, -0.4); dot(53, 38, 9, 14, -0.1); dot(75, 38, 9, 14, 0.1); dot(95, 56, 9, 13, 0.4);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; const m = new T.MeshStandardMaterial({ map: t, roughness: 0.9, side: T.DoubleSide }); own.push(t, m); strap([[0, 0.335, 0.15], [0, 0.312, 0.15], [0, 0.289, 0.15]], 0.046, m, { lift: 0.006, n: 12 }); }
  const collar = new T.Group(); collar.position.set(0, 0.428, 0.070); root.add(collar); lathe([[0.100, -0.014], [0.121, -0.013], [0.124, -0.009], [0.124, 0.002], [0.121, 0.005], [0.104, 0.006]], shared.steel, collar); { const d = mesh(new T.CircleGeometry(0.118, 48), shared.dark, collar); d.rotation.x = -Math.PI / 2; d.position.y = 0.003; } yield;

  // ---------- head ----------
  const neck = new T.Group(); neck.position.set(0, 0.488, 0.050); neck.scale.setScalar(1.16); neck.rotation.order = 'YXZ'; root.add(neck);
  const LAYERS = 22, fur = coat(T, LAYERS); own.push(fur); const tan = new T.Color(0x9c6233), light = new T.Color(0xbd8a55), dark = new T.Color(0x6e3d1a), black = new T.Color(0x17130f), col = new T.Color();
  const grow = (m, paint) => { const g = geo(m), n = m.position.length / 3, hair = new Float32Array(n), comb = new Float32Array(n * 3), c = g.attributes.color; for (let i = 0; i < n; i++) { const o = i * 3, x = m.position[o], y = m.position[o + 1], z = m.position[o + 2], r = paint(Math.abs(x), y, z); hair[i] = r[0]; comb.set(r[1], o); col.copy(r[2]).multiplyScalar(0.45 + 0.55 * m.shade[o]); c.setXYZ(i, col.r, col.g, col.b); }
    g.setAttribute('hair', new T.BufferAttribute(hair, 1)); g.setAttribute('comb', new T.BufferAttribute(comb, 3)); const s = new T.InstancedMesh(g, fur, LAYERS), id = new T.Matrix4(); for (let i = 0; i < LAYERS; i++) s.setMatrixAt(i, id); s.frustumCulled = false; s.receiveShadow = true; neck.add(s); return s; };
  const k = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = new T.Color();
  const face = grow(yield* surface(head, [-0.085, -0.085, -0.10], [0.085, 0.15, 0.19], 0.0042), (x, y, z) => {
    const beard = k(z, 0.055, 0.115) * k(-y, -0.050, -0.022), brow = Math.exp(-(((x - 0.026) / 0.016) ** 2 + ((y - 0.111) / 0.009) ** 2 + ((z - 0.060) / 0.018) ** 2)), nose = k(z, 0.138, 0.150) * k(y, 0.040, 0.052), eye = Math.exp(-(((x - 0.0275) / 0.017) ** 2 + ((y - 0.088) / 0.014) ** 2 + ((z - 0.066) / 0.020) ** 2));
    mix.copy(tan).lerp(light, Math.min(1, beard * 0.8 + brow * 0.7 + k(z, 0.05, 0.12) * 0.25)).lerp(dark, 0.55 * k(-z, -0.02, 0.05) + 0.45 * eye).lerp(black, k(-y, -0.02, 0.03) * k(-z, -0.01, 0.035));
    return [Math.max(0.0006, (0.0050 + 0.015 * beard + 0.007 * brow + 0.004 * k(-y, -0.03, 0.02)) * (1 - 0.9 * eye) * (1 - nose)), [0, -0.35 - 0.45 * beard, 0.10 + 0.55 * brow + 0.30 * beard], mix]; });
  grow(yield* surface(ear, [-0.085, 0.06, -0.045], [0.085, 0.145, 0.075], 0.0032), (x, y) => [0.0030, [0, -0.6, 0.1], mix.copy(tan).lerp(dark, 0.45 + 0.3 * k(-y, -0.12, -0.08))]);
  const wet = new T.MeshPhysicalMaterial({ color: 0x120b07, roughness: 0.08, clearcoat: 1 }), noseM = new T.MeshPhysicalMaterial({ color: 0x0c0b0b, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 }), lidM = new T.MeshStandardMaterial({ color: 0x4a2a14, roughness: 0.8 }), glintM = new T.MeshBasicMaterial({ color: 0xffffff }); own.push(wet, noseM, lidM, glintM);
  const nose = mesh(new T.SphereGeometry(0.0125, 24, 18), noseM, neck); nose.scale.set(1.12, 0.86, 0.85); nose.position.set(0, 0.062, 0.156);
  const eyes = [-1, 1].map(s => { const g = new T.Group(); g.position.set(0.0265 * s, 0.0880, 0.0625); neck.add(g); mesh(new T.SphereGeometry(0.0118, 24, 18), wet, g); const h = mesh(new T.SphereGeometry(0.0022, 10, 8), glintM, g); h.position.set(-0.0035, 0.0052, 0.0100); const lid = mesh(new T.SphereGeometry(0.0126, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM, g); lid.rotation.x = -0.9; return lid; });
  yield;

  // ---------- clear bubble helmet ----------
  const helm = new T.Group(); root.add(helm); const R = 0.176, glass = new T.Mesh(new T.SphereGeometry(R, 64, 40, 0, Math.PI * 2, 0, 2.36), glassMaterial); glass.position.set(0, 0.558, 0.082); glass.renderOrder = 5; helm.add(glass);
  const rim = new T.Group(); rim.position.set(0, 0.436, 0.076); helm.add(rim); lathe([[0.112, -0.004], [0.127, -0.004], [0.130, 0.000], [0.130, 0.010], [0.126, 0.014], [0.116, 0.015]], shared.metal, rim); const latch = mesh(slab(0.034, 0.016, 0.010), shared.black, rim); latch.position.set(0, 0.005, 0.132);

  return { root, helm, rim, neck, face,
    puff(v) { for (const o of puffers) o.morphTargetInfluences[0] = v; },
    /** Small living movements. `lean` is the jet's bank in radians. */
    live(t, lean = 0, still = false) { const q = still ? 0 : 1, tilt = Math.max(0, Math.sin(t * 0.42 - 1.2) - 0.55) / 0.45; neck.rotation.set(-0.02 + q * 0.025 * Math.sin(t * 0.9), q * (0.16 * Math.sin(t * 0.33) + 0.05 * Math.sin(t * 1.1)), q * 0.30 * tilt * tilt * (3 - 2 * tilt) + lean); const b = still ? 1 : (t + 1.4) % 4.3, shut = b < 0.16 ? Math.sin(b / 0.16 * Math.PI) : 0; for (const l of eyes) l.rotation.x = -0.9 + 1.75 * shut; },
    dispose() { root.traverse(o => o.geometry?.dispose()); for (const o of own) o.dispose(); } };
}
export const shapes = { suit, full, head, ear, paw };
