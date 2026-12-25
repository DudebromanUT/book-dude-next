// The ground. heightAt() here and heightW() in the shader are the same function, so wheels meet what you see.
import { HAZE_GLSL, BEND_GLSL, NIGHT } from './atmos.js';

export const HOME = { x: 0, z: 0, radius: 5200, height: 30 };
const MAX_SITES = 13;
const sites = [HOME];

// ---------- height, JavaScript side ----------
const fl = Math.floor, sm = t => t * t * t * (t * (t * 6 - 15) + 10);
function hash(x, z) {
  let h = (Math.imul(x, 374761393) + Math.imul(z, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h & 0xffffff) / 8388607.5 - 1;
}
function vn(x, z) {
  const ix = fl(x), iz = fl(z), u = sm(x - ix), v = sm(z - iz);
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ridge = n => { const r = 1 - Math.abs(n); return r * r; };

// Far to the south (z above 360 km) the land is Libya: sea, a coast that dips into the Gulf of Sidra, then dry, low desert.
export const coastAt = x => { const t = Math.min(1, Math.max(0, (x + 690000) / 320000)), s = Math.sin(Math.PI * t); return 535000 + 0.1026 * x + 90000 * s * s; };
export function baseHeightAt(x, z) {
  const d2 = x * x + z * z;
  let c = vn(x / 390000 + 3.3, z / 390000 + 7.7) * 0.75 + vn(x / 130000 + 11.2, z / 130000 + 4.1) * 0.32
        + vn(x / 31000, z / 31000) * 0.10 + vn(x / 8200 + 5, z / 8200) * 0.035
        + 0.16 + 0.55 * Math.exp(-d2 / 8.1e9);
  const dry = ss(300000, 360000, z);
  if (dry > 0) c += (Math.min(1, Math.max(-1, (z - coastAt(x)) / 40000)) * 0.6 + vn(x / 31000, z / 31000) * 0.06 + vn(x / 8200 + 5, z / 8200) * 0.02 - c) * dry;
  const land = ss(0, 0.22, c);
  const m = ss(0.05, 0.65, vn(x / 210000 + 21.4, z / 210000 + 2.6)) * land * (1 - 0.88 * dry);
  let h = c < 0 ? c * 500 : 5 + 170 * land;
  h += land * (vn(x / 14000, z / 14000) * 70 + vn(x / 3100, z / 3100) * 26 + vn(x / 900, z / 900) * 7);
  h += m * 2500 * (ridge(vn(x / 27000 + 9, z / 27000)) * 0.55 + ridge(vn(x / 11000, z / 11000 + 3)) * 0.30 + ridge(vn(x / 4300, z / 4300 + 8)) * 0.15);
  if (c >= 0) h = Math.max(h, 3 * Math.min(1, c * 40));
  for (const s of sites) {
    const w = 1 - ss(s.radius, s.radius * 2.2, Math.hypot(x - s.x, z - s.z));
    if (w > 0) h += (s.height - h) * w;
  }
  return h;
}
// Another ground can stand in for the made-up one: the real American West (west/ground.js). null = the made-up one.
let other = null;
export const heightAt = (x, z) => other ? other.heightAt(x, z) : baseHeightAt(x, z);
// The surface you can hit: ground, or sea level.
export const surfaceAt = (x, z) => other ? other.heightAt(x, z) : Math.max(0, baseHeightAt(x, z));
export const waterAt = (x, z) => other ? other.waterAt(x, z) : baseHeightAt(x, z) <= 0;

export function flatten({ x, z, radius = 1500, height }) {
  if (sites.length >= MAX_SITES) throw new Error('terrain.flatten: only ' + (MAX_SITES - 1) + ' extra sites');
  const site = { x, z, radius, height: height ?? Math.max(12, baseHeightAt(x, z)) };
  sites.push(site); return site;
}

// ---------- height, GPU side ----------
const HEIGHT_GLSL = /* glsl */`
uniform vec4 uSites[${MAX_SITES}]; uniform int uSiteCount;
float hash(ivec2 p){
  uint h = uint(p.x)*374761393u + uint(p.y)*668265263u;
  h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16;
  return float(h & 0xffffffu) / 8388607.5 - 1.0;
}
float vn(vec2 p){
  vec2 f = floor(p); ivec2 i = ivec2(f); f = p - f; f = f*f*f*(f*(f*6.0-15.0)+10.0);
  return mix(mix(hash(i),hash(i+ivec2(1,0)),f.x), mix(hash(i+ivec2(0,1)),hash(i+ivec2(1,1)),f.x), f.y);
}
float rdg(float n){ n = 1.0-abs(n); return n*n; }
// k fades out detail finer than the mesh can carry
float k(float period, float cell){ return clamp(period/(cell*2.5) - 0.6, 0.0, 1.0); }
float heightW(vec2 p, float cell){
  float c = vn(p/390000.0+vec2(3.3,7.7))*0.75 + vn(p/130000.0+vec2(11.2,4.1))*0.32
          + vn(p/31000.0)*0.10*k(31000.0,cell) + vn(p/8200.0+vec2(5.0,0.0))*0.035*k(8200.0,cell)
          + 0.16 + 0.55*exp(-dot(p,p)/8.1e9);
  float dry = smoothstep(300000.0,360000.0,p.y);
  if (dry > 0.0) { float gs = sin(3.14159265*clamp((p.x+690000.0)/320000.0,0.0,1.0));
    c = mix(c, clamp((p.y-(535000.0+0.1026*p.x+90000.0*gs*gs))/40000.0,-1.0,1.0)*0.6 + vn(p/31000.0)*0.06*k(31000.0,cell) + vn(p/8200.0+vec2(5.0,0.0))*0.02*k(8200.0,cell), dry); }
  float land = smoothstep(0.0,0.22,c);
  float m = smoothstep(0.05,0.65,vn(p/210000.0+vec2(21.4,2.6)))*land*(1.0-0.88*dry);
  float h = c < 0.0 ? c*500.0 : 5.0+170.0*land;
  h += land*(vn(p/14000.0)*70.0*k(14000.0,cell) + vn(p/3100.0)*26.0*k(3100.0,cell) + vn(p/900.0)*7.0*k(900.0,cell));
  if (m > 0.0) h += m*2500.0*( mix(0.4,rdg(vn(p/27000.0+vec2(9.0,0.0))),k(27000.0,cell))*0.55
    + mix(0.4,rdg(vn(p/11000.0+vec2(0.0,3.0))),k(11000.0,cell))*0.30 + mix(0.4,rdg(vn(p/4300.0+vec2(0.0,8.0))),k(4300.0,cell))*0.15);
  if (c >= 0.0) h = max(h, 3.0*min(1.0,c*40.0));
  for (int i=0;i<${MAX_SITES};i++){ if (i>=uSiteCount) break; vec4 s=uSites[i];
    h = mix(s.w, h, smoothstep(s.z, s.z*2.2, distance(p,s.xy))); }
  return h;
}`;

// Small tiling noise picture used for ground texture and clouds: R, G two patterns, B, A the slope of R.
export function makeNoise(THREE, n = 512) {
  const rnd = (x, z, s) => hash(x + s * 57, z + s * 131);
  const layer = (seed, f0, oct) => {
    const out = new Float32Array(n * n); let amp = 1, tot = 0;
    for (let o = 0, f = f0; o < oct; o++, f *= 2, amp *= 0.52) {
      tot += amp; const st = f / n;
      for (let y = 0; y < n; y++) {
        const fy = y * st, iy = fl(fy), v = sm(fy - iy), iy1 = (iy + 1) % f;
        for (let x = 0; x < n; x++) {
          const fx = x * st, ix = fl(fx), u = sm(fx - ix), ix1 = (ix + 1) % f;
          const a = rnd(ix, iy, seed + o), b = rnd(ix1, iy, seed + o), c = rnd(ix, iy1, seed + o), d = rnd(ix1, iy1, seed + o);
          out[y * n + x] += amp * (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v);
        }
      }
    }
    return out.map(v => v / tot * 1.5);
  };
  const R = layer(1, 4, 7), Gc = layer(20, 6, 6), data = new Uint8Array(n * n * 4);
  const to8 = v => Math.max(0, Math.min(255, Math.round((v * 0.5 + 0.5) * 255)));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * n + x, sx = R[y * n + (x + 1) % n] - R[y * n + (x + n - 1) % n], sy = R[((y + 1) % n) * n + x] - R[((y + n - 1) % n) * n + x];
    data.set([to8(R[i]), to8(Gc[i]), to8(sx * 5), to8(sy * 5)], i * 4);
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// Cloud cover, shared by the cloud layer and the shadows it drops on the ground.
export const CLOUD_GLSL = /* glsl */`
float cloudCover(sampler2D tx, vec2 rel, vec2 oA, vec2 oB, float homeDist){
  float a = texture2D(tx, rel/170000.0 + oA).r, b = texture2D(tx, rel/23000.0 + oB).g;
  float c = a*0.72 + b*0.42 - 0.08*smoothstep(26000.0, 9000.0, homeDist);
  return smoothstep(0.60, 0.80, c);
}`;

const SCALES = { uO1: 61000, uO2: 7300, uO3: 610, uO4: 47, uOA: 170000, uOB: 23000 };
export const wrapOffsets = (u, x, z) => {
  for (const n in SCALES) if (u[n]) { const s = SCALES[n]; u[n].value.set(x / s - fl(x / s), z / s - fl(z / s)); }
};

export function createTerrain(THREE, noise) {
  const LEVELS = 10, BASE = 60;
  const grid = N => { const H = N / 2, pos = [], idx = (hole) => {
    const out = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      if (hole) { const a = i - H - hole[0], b = j - H - hole[1]; if (a >= -H / 2 && a < H / 2 && b >= -H / 2 && b < H / 2) continue; }
      const p = j * (N + 1) + i; out.push(p, p + N + 1, p + 1, p + 1, p + N + 1, p + N + 2);
    }
    return out;
  };
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pos.push(i - H, 0, j - H);
  const attr = new THREE.Float32BufferAttribute(pos, 3);
  const geo = hole => { const g = new THREE.BufferGeometry(); g.setAttribute('position', attr); g.setIndex(idx(hole)); return g; };
  return { H, full: geo(null), rings: [[0, 0], [1, 0], [0, 1], [1, 1]].map(geo) }; };
  const coarse = grid(64), H = coarse.H; let mesh = coarse, fine = null, cell0 = BASE;   // real mountains need twice the points across

  const v2 = () => ({ value: new THREE.Vector2() });
  const shared = {
    uNoise: { value: noise }, uSites: { value: Array.from({ length: MAX_SITES }, () => new THREE.Vector4()) }, uSiteCount: { value: 1 },
    uO1: v2(), uO2: v2(), uO3: v2(), uO4: v2(), uOA: v2(), uOB: v2(), uJet: v2(), uField: v2(), uFieldId: v2(), uTime: { value: 0 }, uNight: NIGHT,
  };
  const vertexShader = /* glsl */`
    ${BEND_GLSL}${HEIGHT_GLSL}
    uniform float uCell; uniform vec2 uCenter, uRel;
    varying vec3 vPos; varying vec3 vN; varying float vH; varying vec2 vRel;
    void main(){
      vec2 i = position.xz, r0 = uRel + i*uCell;
      float d = max(abs(r0.x),abs(r0.y))/(${H}.0*uCell);
      float a = clamp((d-0.65)/0.27,0.0,1.0);
      i -= mod(i,2.0)*a;
      vec2 w = uCenter + i*uCell; float cell = uCell*(1.0+a);
      float h = heightW(w,cell), e = cell*0.75;
      float hx = heightW(w+vec2(e,0.0),cell), hz = heightW(w+vec2(0.0,e),cell);
      vN = normalize(vec3(max(h,0.0)-max(hx,0.0), e, max(h,0.0)-max(hz,0.0)));
      vH = h; vRel = uRel + i*uCell;
      vec3 p = vec3(vRel.x, max(h,0.0), vRel.y);
      vPos = p; p = bendEarth(p, cameraPosition);
      gl_Position = projectionMatrix * viewMatrix * vec4(p,1.0);
    }`;
  const fragmentShader = /* glsl */`
    ${HAZE_GLSL}${CLOUD_GLSL}
    uniform sampler2D uNoise; uniform vec2 uO1,uO2,uO3,uO4,uOA,uOB,uJet,uField,uFieldId; uniform float uTime;
    varying vec3 vPos; varying vec3 vN; varying float vH; varying vec2 vRel;
    float h21(vec2 p){ p = fract(p*vec2(0.1031,0.1137)); p += dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.31); }
    void main(){
      float dist = distance(vPos, cameraPosition);
      vec2 world = vRel + uJet;
      vec4 n1 = texture2D(uNoise, vRel/61000.0+uO1), n2 = texture2D(uNoise, vRel/7300.0+uO2);
      float near3 = smoothstep(26000.0,4000.0,dist);
      vec4 n3 = mix(vec4(0.5), texture2D(uNoise, vRel/610.0+uO3), 0.15+0.85*near3), n4 = texture2D(uNoise, vRel/47.0+uO4); float near4 = smoothstep(1800.0,150.0,dist);
      vec3 N = normalize(vN);
      N = normalize(N + vec3(-(n2.b-0.5),0.0,-(n2.a-0.5))*0.55 + vec3(-(n3.b-0.5),0.0,-(n3.a-0.5))*0.45*near3);
      float slope = 1.0 - normalize(vN).y;
      vec3 V = normalize(cameraPosition - vPos);
      vec3 col;
      float shore = vH + (n2.r-0.5)*5.0;
      float river = abs(n1.g-0.5 + (n2.r-0.5)*0.10);
      float low = smoothstep(420.0,120.0,vH);
      float home = distance(world, vec2(0.0));
      float dry = smoothstep(300000.0, 360000.0, world.y);
      float isRiver = (1.0-dry)*smoothstep(0.0055,0.0030,river)*low*smoothstep(9000.0,14000.0,home);
      if (shore < 0.0 || isRiver > 0.5) {
        vec3 deep = mix(vec3(0.012,0.055,0.085), vec3(0.05,0.13,0.14), isRiver > 0.5 ? 0.4 : smoothstep(-40.0,0.0,vH));
        vec2 rip = (texture2D(uNoise, vRel/610.0+uO3+uTime*0.0011).ba + texture2D(uNoise, vRel/47.0+uO4-uTime*0.004).ba*near4 - 0.5 - 0.5*near4)*0.10*near3;
        vec3 W = normalize(vec3(rip.x,1.0,rip.y));
        float fr = 0.03 + 0.97*pow(1.0-max(dot(W,V),0.0),5.0);
        vec3 Hv = normalize(V+SUN_DIR);
        float rough = mix(140.0, 700.0, near3);
        col = mix(deep, vec3(0.30,0.45,0.66), fr*0.75) + vec3(1.0,0.9,0.72)*pow(max(dot(W,Hv),0.0),rough)*mix(0.32,2.2,near3);
      } else {
        float t = n1.r*0.6 + n2.g*0.4;
        vec3 forest = mix(vec3(0.030,0.055,0.022), vec3(0.060,0.088,0.032), n3.r);
        vec3 grass  = mix(vec3(0.095,0.115,0.045), vec3(0.175,0.160,0.080), n2.r);
        vec3 bog    = vec3(0.105,0.095,0.060);
        col = mix(grass, forest, smoothstep(0.40,0.60,t + (n3.g-0.5)*0.12));
        col = mix(col, bog, smoothstep(0.60,0.70,n1.b*0.5+n2.b*0.5)*0.6);
        // farmland: strips in low country
        vec2 fp = vRel/vec2(720.0,410.0) + uField; vec2 id = floor(fp)+uFieldId; vec2 fe = abs(fract(fp)-0.5);
        float r = h21(id);
        vec3 fc = r<0.28 ? vec3(0.23,0.19,0.09) : r<0.55 ? vec3(0.09,0.13,0.04) : r<0.78 ? vec3(0.14,0.105,0.065) : vec3(0.17,0.18,0.07);
        fc *= 0.85 + 0.3*n3.r; fc = mix(fc, vec3(0.05,0.07,0.03), smoothstep(0.475,0.49,max(fe.x,fe.y))*smoothstep(30000.0,8000.0,dist));
        float farm = smoothstep(0.50,0.56,n1.g+(n2.g-0.5)*0.22)*low*(1.0-smoothstep(0.004,0.02,slope));
        farm *= smoothstep(5000.0,8000.0,home);
        // desert: pale sand, stony plains, and a thin green strip by the coast
        if (dry > 0.0) {
          vec3 sand = mix(vec3(0.25,0.175,0.09), vec3(0.34,0.25,0.14), n2.r), stone = mix(vec3(0.15,0.112,0.072), vec3(0.21,0.16,0.105), n3.r);
          sand = mix(sand, stone, smoothstep(0.46,0.62,n1.r*0.65 + n2.g*0.35));
          sand = mix(sand, vec3(0.15,0.15,0.075), smoothstep(95.0,30.0,vH)*smoothstep(0.42,0.60,n2.g + (n3.g-0.5)*0.2)*0.75);
          col = mix(col, sand, dry); farm *= 1.0-dry;
        }
        col = mix(col, fc, farm);
        // base grounds: mown grass
        col = mix(vec3(0.105,0.125,0.050)*(0.8+0.4*n3.r), col, smoothstep(3000.0,5200.0,home + (n2.r-0.5)*2500.0));
        vec3 rock = mix(vec3(0.13,0.115,0.10), vec3(0.21,0.19,0.17), n3.g);
        col = mix(col, rock, smoothstep(0.035,0.12,slope + (n2.g-0.5)*0.03 + smoothstep(700.0,1500.0,vH)*0.05));
        float snow = smoothstep(1250.0,1700.0, vH + (n2.r-0.5)*600.0 - slope*1500.0);
        col = mix(col, vec3(0.78,0.82,0.88), snow);
        col = mix(vec3(0.21,0.19,0.13), col, smoothstep(0.3,3.0,shore + dist/9000.0));
        col *= 0.72 + 0.56*mix(n3.r, n4.r, 0.6*near4);
        float sun = max(dot(N,SUN_DIR),0.0);
        col *= vec3(2.7,2.5,2.15)*sun + vec3(0.36,0.46,0.62)*(0.6+0.4*N.y);
      }
      float cs = cloudCover(uNoise, vRel + vec2(2600.0,2950.0), uOA, uOB, home)*(1.0-0.92*dry);
      col *= 1.0 - 0.52*cs;
      col *= mix(vec3(1.0), vec3(0.052,0.072,0.110), uNight);
      gl_FragColor = vec4(applyHaze(col, vPos, cameraPosition), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;

  const group = new THREE.Group(), levels = [], looks = new Map(); let base = 0;
  for (let l = 0; l < LEVELS; l++) {
    const m = new THREE.ShaderMaterial({ vertexShader, fragmentShader,
      uniforms: { ...shared, uCell: { value: BASE * 2 ** l }, uCenter: v2(), uRel: v2() } });
    const part = new THREE.Mesh(coarse.full, m); part.frustumCulled = false; part.matrixAutoUpdate = false; part.renderOrder = LEVELS - l;
    levels.push(part); group.add(part);
  }
  /** Swaps the whole ground: { heightAt, waterAt, base, material(shared, uCell) }, or null for the made-up country. */
  function setGround(g) {
    other = g; base = g ? g.base : 0; mesh = g ? fine ||= grid(128) : coarse; cell0 = g?.cell || BASE;
    if (!looks.has(g)) looks.set(g, levels.map((m, l) => g ? g.material(shared, { uCell: { value: cell0 * 2 ** l }, uCenter: v2(), uRel: v2() }, mesh.H) : m.material));
    levels.forEach((m, l) => { m.material = looks.get(g)[l]; });
  }
  /** focus: a far-off spot to draw in fine detail instead of the ground under the aircraft, while a camera is there. */
  function update(state, dt, focus) {
    const { x, z } = state, at = focus || state;
    shared.uTime.value += dt; shared.uJet.value.set(x, z); wrapOffsets(shared, x, z);
    const fx = x / 720, fz = z / 410; shared.uField.value.set(fx - fl(fx), fz - fl(fz)); shared.uFieldId.value.set(fl(fx) & 4095, fl(fz) & 4095);
    shared.uSiteCount.value = sites.length;
    sites.forEach((s, i) => shared.uSites.value[i].set(s.x, s.z, s.radius, s.height));
    // From high up the finest rings are smaller than a pixel, so skip them.
    const h = at.y - base, first = (h > 16000 ? 3 : h > 7000 ? 2 : h > 2500 ? 1 : 0) + (cell0 < BASE && h > 900 ? 1 : 0);
    levels.forEach((part, l) => {
      part.visible = l >= first; if (!part.visible) return;
      const c = cell0 * 2 ** l, cx = fl(at.x / (2 * c)) * 2 * c, cz = fl(at.z / (2 * c)) * 2 * c, u = part.material.uniforms;
      u.uCenter.value.set(cx, cz); u.uRel.value.set(cx - x, cz - z);
      if (l === first) part.geometry = mesh.full;
      else part.geometry = mesh.rings[(fl(at.x / c) * c - cx) / c + 2 * ((fl(at.z / c) * c - cz) / c)];
    });
  }
  looks.set(null, levels.map(m => m.material));
  return { group, update, heightAt, surfaceAt, flatten, setGround };
}
