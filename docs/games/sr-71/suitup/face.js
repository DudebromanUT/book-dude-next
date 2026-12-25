// The pilot's head: face, eyes and hair, shaped by formulas like the suit. Nobody in particular. Same frame as pilot.js: metres, y up, facing +z.
import { surface, smin, limb, noise, settle } from './mesher.js';

const EYE = [0.0315, 1.7235, 0.0665], BALL = 0.0148, BUN = [0, 1.722, -0.106];
const egg = (x, y, z, cx, cy, cz, a, b, c) => (Math.hypot((x - cx) / a, (y - cy) / b, (z - cz) / c) - 1) * Math.min(a, b, c);
const smax = (a, b, k) => -smin(-a, -b, k), mix = (a, b, t) => a + (b - a) * t, step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const crown = (x, y, z, g = 0) => egg(x, y, z, 0, 1.747, -0.010, 0.0735 + g, 0.083 + g, 0.094 + g);

export function face(x, y, z) {
  const ax = Math.abs(x);
  let d = smin(crown(x, y, z), egg(x, y, z, 0, 1.694, 0.030, 0.0530, 0.069, 0.055), 0.032);
  d = smin(d, egg(ax, y, z, 0.036, 1.700, 0.054, 0.0205, 0.018, 0.0215), 0.026);                 // cheeks
  d = smin(d, egg(x, y, z, 0, 1.6325, 0.0690, 0.0135, 0.0125, 0.0160), 0.034);                    // chin
  d = smin(d, limb(ax, y, z, [0.044, 1.670, 0.002], [0.012, 1.633, 0.055], 0.009, 0.009), 0.026); // jaw
  d = smin(d, limb(x, y, z, [0, 1.665, -0.022], [0, 1.50, -0.020], 0.043, 0.052), 0.028);         // neck
  if (d > 0.03) return d;
  d = smax(d, -egg(ax, y, z, 0.0315, 1.7225, 0.098, 0.021, 0.0125, 0.021), 0.018);                // eye sockets
  d = smin(d, limb(x, y, z, [0, 1.732, 0.0775], [0, 1.6985, 0.0985], 0.0042, 0.0056), 0.015);     // nose
  d = smin(d, egg(x, y, z, 0, 1.6955, 0.1005, 0.0064, 0.0060, 0.0064), 0.008); d = smin(d, egg(ax, y, z, 0.0076, 1.6925, 0.0915, 0.0052, 0.0046, 0.0070), 0.006);
  d = smax(d, -egg(ax, y, z, 0.0050, 1.6885, 0.0955, 0.0026, 0.0024, 0.0040), 0.003);
  d = smin(d, limb(ax, y, z, [0.0045, 1.6700, 0.0862], [0.0245, 1.6692, 0.0745], 0.0034, 0.0014), 0.007); // lips, corners up
  d = smin(d, limb(ax, y, z, [0, 1.6612, 0.0850], [0.0200, 1.6672, 0.0752], 0.0036, 0.0016), 0.007);
  d = smax(d, -limb(ax, y, z, [0, 1.6655, 0.0920], [0.0275, 1.6712, 0.0760], 0.0012, 0.0008), 0.0032);
  // eyelids: a thin cover over each eyeball, with an almond cut out
  const ex = ax - EYE[0], ey = y - EYE[1], ez = z - EYE[2], r = Math.hypot(ex, ey, ez);
  d = smin(d, r - BALL - 0.0026, 0.006); d = smax(d, -(r - BALL + 0.0006), 0.001);
  const tilt = ey - ex * 0.12, lim = 1 - (ex / 0.0142) ** 2, open = Math.max(tilt - 0.0050 * lim, -tilt - 0.0050 * lim, 0.004 - ez);
  d = Math.max(d, -open * 0.8);
  // ears
  const u = ax - 0.0735 - (0.0 - z) * 0.25; d = smin(d, Math.max(egg(u, y, z, 0, 1.714, -0.008, 0.0065, 0.0270, 0.0155), -egg(u, y, z, 0.006, 1.717, -0.005, 0.0050, 0.0170, 0.0090)), 0.005);
  return d;
}
const faceOnly = (x, y, z) => Math.max(face(x, y, z), -0.076 - z, 1.553 - y);

// Hair: parted on her left, swept across the forehead, gathered in a low bun that fits inside the helmet.
const edge = (x, y) => mix(-0.022, 0.020, step(1.665, 1.700, y)) + mix(0, 0.052, step(1.735, 1.804, y)) + 0.010 * step(0.03, 0, Math.abs(x)) * step(1.77, 1.80, y);
export function hair(x, y, z) {
  const lift = 0.0085 + 0.004 * step(1.76, 1.82, y), shell = Math.max(smin(crown(x, y, z, lift), egg(x, y, z, 0, 1.705, -0.045, 0.062, 0.050, 0.055), 0.03), -(crown(x, y, z) + 0.004));
  let d = smax(shell, (z - edge(x, y)) * 0.75, 0.010);
  for (const [a, b, c, r] of [[[0.022, 1.826, 0.040], [-0.030, 1.806, 0.066], [-0.068, 1.752, 0.040], 0.0105], [[0.022, 1.827, 0.030], [-0.044, 1.803, 0.050], [-0.074, 1.745, 0.022], 0.011], [[0.024, 1.826, 0.040], [0.050, 1.803, 0.058], [0.073, 1.750, 0.034], 0.0095]]) d = smin(d, Math.min(limb(x, y, z, a, b, r * 0.7, r), limb(x, y, z, b, c, r, r * 0.6)), 0.010);
  // strands run from the hairline back to the bun
  const px = x, py = y - BUN[1] - (z - BUN[2]) * 0.18, a = Math.atan2(px, py); d += (Math.abs(Math.sin(a * 27 + noise(x * 30, y * 30, z * 18) * 2.2)) - 0.6) * 0.0009;
  const bx = x - BUN[0], by = y - BUN[1], bz = z - BUN[2], br = Math.hypot(bx, by), bun = egg(bx, by, bz, 0, 0, 0, 0.036, 0.034, 0.024) + Math.sin(br * 520 + Math.atan2(by, bx) * 2) * 0.0016;
  d = smin(d, bun, 0.004);
  return Math.max(d, (1.690 - y) * 0.9 - Math.max(0, -z) * 0.4);
}

/** Adds the head to `root`. Returns { group, live(t, at, still) }; `at` is a point the eyes follow. */
export function* buildHead(T, mesh, root) {
  const group = new T.Group(), S = 1.10, std = o => new T.MeshStandardMaterial(o); root.add(group); group.scale.setScalar(S); group.position.set(0, EYE[1] * (1 - S) - 0.008, 0.006);
  const skin = std({ color: 0xd9a583, roughness: 0.52, vertexColors: true });
  // brows, lips, lashes and color in the cheeks are painted per pixel, so they stay sharp up close
  skin.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vF; float bell(float v,float w){ v/=w; return exp(-v*v); }').replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 p=vF; float ax=abs(p.x), front=smoothstep(0.03,0.055,p.z); vec3 c=diffuseColor.rgb;
  c=mix(c,c*vec3(1.05,0.72,0.66),0.50*front*bell(length((vec2(ax,p.y)-vec2(0.040,1.692))*vec2(1.0,1.25)),0.017)); c=mix(c,c*vec3(1.04,0.80,0.74),0.45*front*bell(length(p-vec3(0.0,1.695,0.105)),0.011));
  float top=1.6728-0.0022*smoothstep(0.0,0.0260,ax)-0.0014*bell(ax,0.0028)+0.0010*bell(ax-0.0055,0.004), low=1.6570+0.0134*pow(ax/0.0262,2.0); float lip=smoothstep(-0.0006,0.0006,top-p.y)*smoothstep(-0.0006,0.0006,p.y-low)*smoothstep(0.0268,0.0250,ax)*step(0.06,p.z);
  c=mix(c,vec3(0.50,0.135,0.135)*vColor.r,lip*0.82); c*=1.0-0.45*lip*bell(p.y-1.6660-ax*0.17,0.0009);
  float b=ax-0.0335, arch=1.7462-7.0*b*b+0.07*b-0.0035*smoothstep(0.010,0.022,b), w=mix(0.0027,0.0009,smoothstep(-0.018,0.020,b)); float brow=smoothstep(w+0.0007,w-0.0007,abs(p.y-arch))*smoothstep(-0.0195,-0.0150,b)*smoothstep(0.0225,0.0190,b)*step(0.03,p.z);
  float hairs=0.75+0.25*sin((p.x*sign(p.x)*1.0+p.y*0.9)*2600.0); c=mix(c,vec3(0.070,0.034,0.020),brow*0.80*hairs);
  float ex=ax-0.0315, tilt=p.y-1.7235-ex*0.12, lim=max(0.0,1.0-pow(ex/0.0142,2.0)); float up=tilt-0.0050*lim, lash=smoothstep(0.0022,0.0007,up)*step(-0.0012,tilt)*step(0.070,p.z)*smoothstep(0.0180,0.0150,abs(ex)); c=mix(c,vec3(0.022,0.012,0.010),lash*0.93);
  c=mix(c,c*vec3(0.80,0.62,0.58),0.45*bell(up-0.0045,0.0030)*smoothstep(0.017,0.010,abs(ex))*step(0.0,tilt)*step(0.06,p.z));
  diffuseColor.rgb=c; }`);
  };
  mesh(yield* surface(faceOnly, [-0.094, 1.545, -0.080], [0.094, 1.836, 0.118], 0.0023), skin, group); yield;

  const eyeM = std({ color: 0xffffff, roughness: 0.08 }), eyes = [];
  eyeM.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vF;').replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 q=normalize(vF); float r=length(q.xy)/max(q.z,0.01), a=atan(q.y,q.x); vec3 iris=mix(vec3(0.30,0.15,0.055),vec3(0.13,0.055,0.022),smoothstep(0.20,0.46,r))*(0.8+0.35*sin(a*37.0)*sin(a*23.0+1.0)); iris*=0.55+0.75*smoothstep(0.3,-0.4,q.y/0.5);
  vec3 c=mix(vec3(0.80,0.78,0.76),iris,smoothstep(0.50,0.46,r)); c=mix(c,vec3(0.03,0.015,0.01),smoothstep(0.42,0.47,r)*smoothstep(0.52,0.47,r)*0.8); c=mix(c,vec3(0.004),smoothstep(0.20,0.17,r)); c*=1.0-0.55*smoothstep(0.10,0.42,q.y); diffuseColor.rgb=c; }`);
  };
  const lidM = std({ color: 0xc58f70, roughness: 0.55 }), dot = new T.MeshBasicMaterial({ color: new T.Color(1.6, 1.6, 1.6) }), lids = [];
  for (const k of [-1, 1]) {
    const e = mesh(new T.SphereGeometry(BALL - 0.0002, 40, 28), eyeM, group); e.position.set(EYE[0] * k, EYE[1], EYE[2]); e.castShadow = false; eyes.push(e);
    const g = mesh(new T.SphereGeometry(0.0010, 10, 8), dot, group); g.position.set(EYE[0] * k - 0.0030, EYE[1] + 0.0030, EYE[2] + BALL - 0.0008); g.castShadow = false;
    const l = mesh(new T.SphereGeometry(BALL + 0.0004, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), lidM, group); l.position.copy(e.position); l.castShadow = false; lids.push(l);
  }
  yield;
  const hairM = std({ color: 0x4a2a18, roughness: 0.42, vertexColors: true });
  hairM.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vF; float h1(float n){ return fract(sin(n)*43758.5); } float n1(float x){ float i=floor(x),f=fract(x); f=f*f*(3.0-2.0*f); return mix(h1(i),h1(i+1.0),f); }')
      .replace('#include <color_fragment>', `#include <color_fragment>
{ vec3 b=vF-vec3(0.0,1.722,-0.106); float a=atan(b.x,b.y-b.z*0.18), r=length(b.xy); float s=b.z<0.022&&r<0.045?r*900.0+a*4.0:a*70.0; float k=n1(s)*0.6+n1(s*3.1)*0.4; diffuseColor.rgb*=0.55+0.95*k; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.35,1.15,0.95),n1(a*13.0+4.0)*0.6); }`);
  };
  mesh(yield* surface(hair, [-0.095, 1.655, -0.142], [0.095, 1.850, 0.090], 0.0032), hairM, group);
  const lock = (pts, r) => { const curve = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), g = new T.TubeGeometry(curve, 40, r, 8), p = g.attributes.position; for (let i = 0; i <= 40; i++) { const c = curve.getPoint(i / 40), w = Math.sin(Math.PI * Math.min(1, 0.12 + i / 40 * 0.88)) ** 0.7; for (let j = 0; j <= 8; j++) { const q = i * 9 + j; p.setXYZ(q, c.x + (p.getX(q) - c.x) * w, c.y + (p.getY(q) - c.y) * w, c.z + (p.getZ(q) - c.z) * w); } } g.computeVertexNormals(); g.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(p.count * 3).fill(0.9), 3)); mesh(g, hairM, group); };
  for (const k of [-1, 1]) { lock([[0.066 * k, 1.768, 0.044], [0.077 * k, 1.735, 0.046], [0.074 * k, 1.700, 0.044], [0.069 * k, 1.670, 0.046], [0.073 * k, 1.645, 0.042]], 0.0030); lock([[0.068 * k, 1.762, 0.036], [0.079 * k, 1.728, 0.037], [0.076 * k, 1.694, 0.036], [0.074 * k, 1.672, 0.034]], 0.0024); }
  const mats = { skin, eyeM, lidM, dot, hairM };
  return { group, mats, live(t, at, still) {
    const look = at.clone().sub(group.position).divideScalar(S);
    const c = still ? 9 : t % 4.3, shut = c < 0.16 ? Math.sin(c / 0.16 * Math.PI) : 0; for (const l of lids) { l.visible = shut > 0.02; l.rotation.x = -0.75 + shut * 2.0; }
    for (const e of eyes) { const y = Math.atan2(look.x - e.position.x, look.z - e.position.z), p = Math.atan2(look.y - e.position.y, Math.hypot(look.x - e.position.x, look.z - e.position.z)); e.rotation.set(-Math.max(-0.2, Math.min(0.2, p)), Math.max(-0.42, Math.min(0.42, y)), 0, 'YXZ'); }
  } };
}
