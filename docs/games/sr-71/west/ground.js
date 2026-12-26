// The real American West as game ground: measured heights and satellite colour, centred on Salt Lake City airport.
// Squares, each inside the next: a = the airport and city, e = the foothills (31 m heights), b = the valley and mountains, c = Utah, d = the West.
// b and a are swapped for a close-up elsewhere (see follow), so their middles and sizes are uniforms.
// heightAt() here and heightW() in the shader read the same numbers, so wheels meet what you see.
import { HAZE_GLSL, BEND_GLSL } from '../js/atmos.js';
import { CLOUD_GLSL } from '../js/terrain.js';

const file = n => new URL('./data/' + n, import.meta.url).href;
const get = async n => { const r = await fetch(file(n)); if (!r.ok) throw new Error(n + ': ' + r.status); return r; };
const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const PAD = 1.7;                                    // level ground under an airfield eases out to this many radii

/** Undoes pack.py: low bytes, high bytes, then one bit per point for water. Returns eighths of a metre above -200 m. */
export function unpack(raw, n, scale) {
  const N = n * n, h = new Uint16Array(N), wet = new Uint8Array(N);
  for (let y = 0; y < n; y++) { let v = 0; for (let x = 0, i = y * n; x < n; x++, i++) { v = (v + (raw[i] | raw[N + i] << 8)) & 65535; h[i] = v * scale; } }
  for (let i = 0; i < N; i++) wet[i] = raw[2 * N + (i >> 3)] >> (i & 7) & 1;
  return { h, wet };
}

/** Height and water lookups. levels: [{ half, n, h, wet }] from small to large. */
export function createHeights(levels, fields, near) {                // levels[0] can be swapped for another close-up square: { x, z } is its middle
  const read = (L, x, z) => { const k = (L.n - 1) / (2 * L.half), m = L.n - 1.001, px = Math.min(m, Math.max(0, (x - (L.x || 0) + L.half) * k)), pz = Math.min(m, Math.max(0, (z - (L.z || 0) + L.half) * k)), i = px | 0, j = pz | 0, u = px - i, v = pz - j, o = j * L.n + i, h = L.h;
    return ((h[o] * (1 - u) + h[o + 1] * u) * (1 - v) + (h[o + L.n] * (1 - u) + h[o + L.n + 1] * u) * v) / 8 - 200; };
  const [, C, D] = levels;
  function heightAt(x, z) {
    const B = levels[0], near = Math.max(Math.abs(x - (B.x || 0)), Math.abs(z - (B.z || 0))); let h;
    if (near < 0.86 * B.half) h = read(B, x, z);
    else if (near < 0.97 * B.half) { const w = step(0.86, 0.97, near / B.half); h = read(B, x, z) * (1 - w) + wide(x, z) * w; }
    else h = wide(x, z);
    if (near) { const e = Math.max(Math.abs(x), Math.abs(z)) / near.half; if (e < 0.97) { const w = step(0.86, 0.97, e); h = (w < 1 ? read(near, x, z) * (1 - w) : 0) + h * w; } }
    for (const f of fields) { const d = Math.hypot(x - f.x, z - f.z); if (d < f.radius * PAD) { const w = step(f.radius, f.radius * PAD, d); h = f.y + (h - f.y) * w; } }
    return h;
  }
  function wide(x, z) {
    const far = Math.max(Math.abs(x), Math.abs(z)); let h;
    if (far < 0.86 * C.half) h = read(C, x, z);
    else { const w = step(0.86, 0.97, far / C.half); h = w < 1 ? read(C, x, z) * (1 - w) + read(D, x, z) * w : read(D, x, z); }
    return h;
  }
  function waterAt(x, z) {
    for (const f of fields) if (Math.hypot(x - f.x, z - f.z) < f.radius) return false;
    const B = levels[0], bx = B.x || 0, bz = B.z || 0, far = Math.max(Math.abs(x), Math.abs(z)), L = near && far < 0.9 * near.half ? near : Math.max(Math.abs(x - bx), Math.abs(z - bz)) < 0.9 * B.half ? B : far < 0.9 * C.half ? C : D, k = (L.n - 1) / (2 * L.half), i = Math.min(L.n - 1, Math.max(0, Math.round((x - (L.x || 0) + L.half) * k))), j = Math.min(L.n - 1, Math.max(0, Math.round((z - (L.z || 0) + L.half) * k)));
    return !!L.wet[j * L.n + i];
  }
  return { heightAt, waterAt };
}

const inflate = async r => new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());

const MAP = { flipY: false, anisotropy: 4, wrapS: 1001, wrapT: 1001 };                                    // 1001 = clamp to edge
const picture = async (THREE, n) => { const t = await new Promise((ok, no) => new THREE.TextureLoader().load(file(n), ok, undefined, () => no(new Error(n)))); await t.image.decode?.().catch(() => {}); return Object.assign(t, MAP, { colorSpace: THREE.NoColorSpace }); };   // unpacked beforehand, so it doesn't stutter when first drawn

/** One square of ground as numbers for the wheels and textures for the eye. */
async function square(THREE, name, info) {
  const [colour, raw, fine, homes] = await Promise.all([picture(THREE, name + '.jpg'), get(name + '.bin').then(inflate), info.fine && picture(THREE, name + '2.jpg'), info.homes && get(name + '-homes.bin').then(inflate)]), { half, n, step, x = 0, z = 0 } = info, L = { name, half, n, x, z, colour, fine, area: info.fine, homes, count: info.homes, ...unpack(raw, n, step * 8) }, { h, wet } = L;
  L.heights = Object.assign(new THREE.DataTexture(h, n, n, THREE.RedIntegerFormat, THREE.UnsignedShortType), { internalFormat: 'R16UI', unpackAlignment: 2, needsUpdate: true });
  // which way each patch of ground leans, for light and shade finer than the mesh; B = water
  const d = new Uint8Array(n * n * 4), k = (n - 1) / (2 * half) / 16;
  for (let j = 0; j < n; j++) { for (let q = 0; q < n; q++) { const i = j * n + q, sx = (h[q ? i - 1 : i] - h[q < n - 1 ? i + 1 : i]) * k, sz = (h[j ? i - n : i] - h[j < n - 1 ? i + n : i]) * k, l = 127.5 / Math.hypot(sx, 1, sz), o = i * 4; d[o] = 127.5 + sx * l + 0.5; d[o + 1] = 127.5 + sz * l + 0.5; d[o + 2] = wet[i] * 255; d[o + 3] = 255; }
    if (j % 128 === 127) await new Promise(ok => setTimeout(ok)); }                                      // a slice at a time, so nothing stutters
  L.slopes = Object.assign(new THREE.DataTexture(d, n, n, THREE.RGBAFormat), { magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, needsUpdate: true });
  return L;
}

export async function loadGround(THREE, renderer) {
  const meta = await (await get('west.json')).json(), [city, homes, near, ...levels] = await Promise.all([picture(THREE, 'a.jpg'), get('homes.bin').then(inflate), ...['e', 'b', 'c', 'd'].map(k => square(THREE, k, meta.levels[k]))]);
  const home = levels[0], close = { uHB: { value: home.heights }, uCB: { value: home.colour }, uSB: { value: home.slopes }, uBC: { value: new THREE.Vector2() }, uBN: { value: home.n }, uBH: { value: home.half }, uCA: { value: city }, uAC: { value: new THREE.Vector2() }, uAH: { value: new THREE.Vector2(meta.levels.a.half, meta.levels.a.half) } }, look = createHeights(levels, meta.fields, near);
  let busy = false, ready = null, failed = 0;
  function use(L) { const old = levels[0]; levels[0] = L; close.uHB.value = L.heights; close.uCB.value = L.colour; close.uSB.value = L.slopes; close.uBC.value.set(L.x, L.z); close.uBN.value = L.n; close.uBH.value = L.half;
    const [ax, az, aw, ah] = L.area || [0, 0, meta.levels.a.half, meta.levels.a.half]; close.uCA.value = L.fine || city; close.uAC.value.set(ax, az); close.uAH.value.set(aw, ah);
    if (old !== home && old !== L) free(old); }
  /** Brings in the close-up square that the jet is in or nearest to; the one around Salt Lake City always stays in memory.
   * A square is fetched a little early. It is swapped in only where neither shows under the jet (their edges fade out), or from high up, so the ground never moves under a low jet. */
  const EARLY = 14000, out = (L, x, z) => Math.max(Math.abs(x - (L.x || 0)), Math.abs(z - (L.z || 0))) - L.half * 0.975;
  const spots = Object.entries(meta.levels).filter(([k, v]) => k === 'b' || v.x !== undefined), free = L => { for (const t of [L.heights, L.colour, L.slopes, L.fine]) t?.dispose(); };
  function follow(x, z, high) {
    const on = levels[0]; let best = on.name, d = out(on, x, z), next = best, e = d;
    for (const [k, v] of spots) { if (k === on.name) continue; const q = out(v, x, z); if (q > 200000) continue; if (q < d) { best = k; d = q; } if (q - EARLY < e) { next = k; e = q - EARLY; } }
    if (best !== on.name) next = best;
    const L = best === 'b' ? home : ready?.name === best ? ready : null;
    if (L && best !== on.name && (high || out(on, x, z) > 0 && d > 0)) { if (L === ready) ready = null; use(L); return; }
    if (next === 'b' || next === on.name || busy || ready?.name === next || performance.now() < failed) return;
    busy = true; square(THREE, next, meta.levels[next]).then(q => { if (ready) free(ready); ready = q; }, () => { failed = performance.now() + 20000; }).finally(() => { busy = false; });
  }
  return { meta, levels, homes, cell: 30, colours: [city, home.colour, levels[1].colour, levels[2].colour], follow, ...look, base: 1290, material: (shared, own, H) => material(THREE, { meta, city, near, levels, close }, shared, own, H) };
}

function material(THREE, { meta, city, near, levels, close }, shared, own, H) {
  const E = near;
  const F = meta.fields.length, [B, C, D] = levels, f1 = v => v.toFixed(1);
  const vertexShader = /* glsl */`
    ${BEND_GLSL}
    precision highp usampler2D;
    uniform usampler2D uHE, uHB, uHC, uHD; uniform vec4 uFields[${F}]; uniform vec2 uBC; uniform int uBN; uniform float uBH; uniform float uCell; uniform vec2 uCenter, uRel;
    varying vec3 vPos; varying vec3 vN; varying vec2 vRel; varying float vCell;
    float rd(usampler2D t, vec2 p, float half_, int n){
      vec2 q = clamp((p+half_)*(float(n-1)/(2.0*half_)), 0.0, float(n)-1.001); ivec2 i = ivec2(q); vec2 f = q-vec2(i);
      float a = float(texelFetch(t,i,0).r), b = float(texelFetch(t,i+ivec2(1,0),0).r), c = float(texelFetch(t,i+ivec2(0,1),0).r), d = float(texelFetch(t,i+ivec2(1,1),0).r);
      return mix(mix(a,b,f.x),mix(c,d,f.x),f.y)/8.0-200.0;
    }
    float heightW(vec2 p, float cell){
      float far = max(abs(p.x),abs(p.y)); vec2 pb = p-uBC;
      float wb = max(smoothstep(0.86,0.97,max(abs(pb.x),abs(pb.y))/uBH), smoothstep(900.0,1900.0,cell)), wc = max(smoothstep(0.86,0.97,far/${f1(C.half)}), smoothstep(2500.0,6000.0,cell));
      float h = 0.0, we = max(smoothstep(0.86,0.97,far/${f1(E.half)}), smoothstep(400.0,900.0,cell));
      if (we < 1.0) h = rd(uHE,p,${f1(E.half)},${E.n});
      if (we > 0.0) { float n = h; h = 0.0;
      if (wb < 1.0) h += (1.0-wb)*rd(uHB,pb,uBH,uBN);
      if (wb > 0.0) { float g = 0.0; if (wc < 1.0) g += (1.0-wc)*rd(uHC,p,${f1(C.half)},${C.n}); if (wc > 0.0) g += wc*rd(uHD,p,${f1(D.half)},${D.n}); h += wb*g; }
      h = mix(n, h, we); }
      for (int i=0;i<${F};i++){ vec4 s = uFields[i]; h = mix(s.w, h, smoothstep(s.z, s.z*${PAD}, distance(p,s.xy))); }
      return h;
    }
    void main(){
      vec2 i = position.xz, r0 = uRel + i*uCell;
      float d = max(abs(r0.x),abs(r0.y))/(${H}.0*uCell), a = clamp((d-0.65)/0.27,0.0,1.0);
      i -= mod(i,2.0)*a;
      vec2 w = uCenter + i*uCell; float cell = uCell*(1.0+a), h = heightW(w,cell), e = cell*0.75;
      vN = normalize(vec3(h-heightW(w+vec2(e,0.0),cell), e, h-heightW(w+vec2(0.0,e),cell)));
      vRel = uRel + i*uCell; vec3 p = vec3(vRel.x, h, vRel.y); vPos = p; p = bendEarth(p, cameraPosition);
      gl_Position = projectionMatrix * viewMatrix * vec4(p,1.0);
    }`;
  const fragmentShader = /* glsl */`
    ${HAZE_GLSL.replace('/ 100000.0', '/ 170000.0')}   // dry mountain air is clearer
    ${CLOUD_GLSL}
    uniform sampler2D uNoise,uCA,uCE,uSE,uCB,uCC,uCD,uSB,uSC,uSD; uniform vec2 uO1,uO2,uO3,uO4,uOA,uOB,uJet,uBC,uAC,uAH; uniform float uBH; uniform float uTime,uClear;
    varying vec3 vPos; varying vec3 vN; varying vec2 vRel;
    void main(){
      float dist = distance(vPos, cameraPosition); vec2 world = vRel + uJet; float far = max(abs(world.x),abs(world.y)); vec2 pb = world-uBC, pa = (world-uAC)/uAH;
      float wa = 1.0-smoothstep(0.88,0.99,max(abs(pa.x),abs(pa.y))), wb = 1.0-smoothstep(0.86,0.97,max(abs(pb.x),abs(pb.y))/uBH), wc = 1.0-smoothstep(0.86,0.97,far/${f1(C.half)});
      // Only the pictures that show here are read, which keeps this as cheap as the made-up ground. Each fades in from nothing, so the edges of these ifs don't show.
      vec3 col = vec3(0.0), sl = vec3(0.0);
      float we = 1.0-smoothstep(0.86,0.97,far/${f1(E.half)}), kr = (1.0-wa)*(1.0-we), lr = 1.0-we;
      float ka = wa, ke = (1.0-wa)*we, kb = kr*wb, kc = kr*(1.0-wb)*wc, kd = kr*(1.0-wb)*(1.0-wc), lb = lr*wb, lc = lr*(1.0-wb)*wc, ld = lr*(1.0-wb)*(1.0-wc);
      const float ie = 1.0/${f1(2 * E.half)}, ic = 1.0/${f1(2 * C.half)}, id = 1.0/${f1(2 * D.half)};
      if (ka > 0.0) col += ka*texture2D(uCA, pa*0.5+0.5).rgb;
      if (ke > 0.0) col += ke*texture2D(uCE, world*ie+0.5).rgb;
      if (kb > 0.0) col += kb*texture2D(uCB, pb/(2.0*uBH)+0.5).rgb;
      if (kc > 0.0) col += kc*texture2D(uCC, world*ic+0.5).rgb;
      if (kd > 0.0) col += kd*texture2D(uCD, world*id+0.5).rgb;
      if (we > 0.0) sl += we*texture2D(uSE, world*ie+0.5).rgb;
      if (lb > 0.0) sl += lb*texture2D(uSB, pb/(2.0*uBH)+0.5).rgb;
      if (lc > 0.0) sl += lc*texture2D(uSC, world*ic+0.5).rgb;
      if (ld > 0.0) sl += ld*texture2D(uSD, world*id+0.5).rgb;
      col = pow(col, vec3(2.2))*0.7;                          // the satellite's own measure of how bright the ground is
      float lum = dot(col, vec3(0.3,0.6,0.1)); col = max(mix(vec3(lum), col, 1.35), 0.0)*vec3(0.97,1.0,0.98);
      float near3 = smoothstep(16000.0,2500.0,dist), near4 = smoothstep(1800.0,150.0,dist); vec4 n3 = vec4(0.5), n4 = vec4(0.5);
      if (near3 > 0.0) n3 = texture2D(uNoise, vRel/610.0+uO3);
      if (near4 > 0.0) n4 = texture2D(uNoise, vRel/47.0+uO4);
      vec2 s = (sl.rg-0.5019608)*2.0; vec3 N = normalize(vec3(s.x, sqrt(max(0.05,1.0-dot(s,s))), s.y));
      vec3 V = normalize(cameraPosition - vPos); float water = smoothstep(0.35,0.65,sl.b);
      float rough = 1.0-smoothstep(0.90,0.985,N.y);           // steep ground gets rock texture
      vec3 G = normalize(N + vec3(-(n3.b-0.5),0.0,-(n3.a-0.5))*(0.18+0.5*rough)*near3);
      float playa = smoothstep(0.185,0.30,lum)*(1.0-rough)*(1.0-we); col *= mix(1.0, 0.74*pow(max(lum,0.05)/0.3,0.7), smoothstep(0.12,0.30,lum)*(1.0-we));   // white salt is too bright to show its patterns otherwise
      vec3 land = col*(1.0 + (n3.r-0.5)*(0.35+0.5*rough)*(1.0-0.65*playa)*near3 + (n4.r-0.5)*0.4*(1.0-0.6*playa)*near4);
      vec4 n6 = vec4(0.5); if (dist < 5000.0) n6 = texture2D(uNoise, vRel/163.0+uO3*3.7423313);
      if (dist < 3200.0) {                                     // dry grass, tufts and stones, close by; only on open ground, not on streets and roofs
        float open_ = smoothstep(0.004,0.022,col.r-col.b)*(1.0-0.88*playa); vec4 n5 = texture2D(uNoise, vRel/9.7+uO4*4.8453608);
        land *= 1.0 + open_*((n6.g-0.5)*0.95*smoothstep(3200.0,700.0,dist) + (n5.r-0.5)*1.25*smoothstep(1000.0,60.0,dist));
        land = mix(land, land*vec3(0.80,1.04,0.70), open_*smoothstep(0.50,0.66,n6.r)*mix(0.25,0.7,we)*smoothstep(3200.0,900.0,dist));
      }
      if (playa > 0.0 && dist < 5000.0) {                      // salt and dried mud: cracked into plates, with a crust that catches the light
        float seam = 1.0-smoothstep(0.0,0.055,abs(n6.r-0.5)), seam2 = 1.0-smoothstep(0.0,0.06,abs(n4.g-0.5));
        land *= 1.0 + playa*((n6.b-0.5)*0.16 - seam*0.10)*smoothstep(5000.0,1200.0,dist) + playa*(seam2*0.13*smoothstep(1500.0,150.0,dist));
      }
      float sun = max(dot(G,SUN_DIR),0.0);
      land *= vec3(2.7,2.5,2.15)*mix(sun, 0.62, 0.25) + vec3(0.36,0.46,0.62)*(0.6+0.4*G.y);
      vec3 c = land;
      if (water > 0.0) {
        vec2 rip = (texture2D(uNoise, vRel/610.0+uO3+uTime*0.0011).ba + texture2D(uNoise, vRel/47.0+uO4-uTime*0.004).ba*near4 - 0.5 - 0.5*near4)*0.10*near3;
        vec3 W = normalize(vec3(rip.x,1.0,rip.y)); float fr = 0.03 + 0.97*pow(1.0-max(dot(W,V),0.0),5.0);
        vec3 sea = mix(col*1.5, vec3(0.30,0.45,0.66), fr*0.75) + vec3(1.0,0.9,0.72)*pow(max(dot(W,normalize(V+SUN_DIR)),0.0),mix(140.0,700.0,near3))*mix(0.32,2.2,near3);
        c = mix(land, sea, water);
      }
      c *= 1.0 - 0.5*uClear*cloudCover(uNoise, vRel + SUN_DIR.xz/SUN_DIR.y*3400.0, uOA, uOB, length(world));
      gl_FragColor = vec4(applyHaze(c, vPos, cameraPosition), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  return new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...shared, ...own,
    ...close, uHC: { value: C.heights }, uHD: { value: D.heights }, uHE: { value: E.heights }, uCE: { value: E.colour }, uSE: { value: E.slopes }, uCC: { value: C.colour }, uCD: { value: D.colour }, uSC: { value: C.slopes }, uSD: { value: D.slopes }, uClear: { value: CLOUDS }, uFields: { value: meta.fields.map(f => new THREE.Vector4(f.x, f.z, f.radius, f.y)) } } });
}
export const CLOUDS = 0.45, CLOUD_ALT = 5600;
