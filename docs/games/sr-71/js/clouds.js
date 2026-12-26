// Puffy clouds with a real inside. For each pixel of a small picture, the light along the line of sight is added up through
// the cloud layer (3,000 to 5,000 m deep in places). The picture is then laid into the scene at the clouds' true distance.
// They stand where the flat layer in sky.js has its clouds, which carries on beyond REACH, so shadows on the ground still fit.
import { HAZE_GLSL, EARTH_R, NIGHT } from './atmos.js';
import { CLOUD_GLSL } from './terrain.js';

export const BELOW = 350, ABOVE = 1900;                    // metres the layer reaches under and over its given height
export const REACH = [42000, 85000];                       // how far out it is drawn: seen from low down, and from 80,000 ft
export const SHAPE = 3400, DETAIL = 610;                   // metres before the noise repeats
const GAPS = 4;

/** A block of cloud noise that repeats without a seam: r = big puffs, g = small ones. */
export function cloudNoise(n = 64) {
  const out = new Uint8Array(n * n * n * 2), wrap = (i, f) => ((i % f) + f) % f;
  const rnd = (x, y, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ Math.imul(s, 974634777); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const cells = f => {                                      // one point in every cell; how near the closest one is
    const P = new Float32Array(f * f * f * 3); for (let i = 0, z = 0; z < f; z++) for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) for (let k = 0; k < 3; k++) P[i++] = rnd(x, y, z, k + f);
    return (u, v, w) => { const x = u * f, y = v * f, z = w * f, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let best = 9;
      for (let c = -1; c < 2; c++) { const kk = wrap(k + c, f) * f * f; for (let b = -1; b < 2; b++) { const jj = kk + wrap(j + b, f) * f; for (let a = -1; a < 2; a++) { const o = (jj + wrap(i + a, f)) * 3, X = i + a + P[o] - x, Y = j + b + P[o + 1] - y, Z = k + c + P[o + 2] - z, d = X * X + Y * Y + Z * Z; if (d < best) best = d; } } }
      return 1 - Math.min(1, Math.sqrt(best)); }; };
  const value = f => { const V = new Float32Array(f * f * f); for (let i = 0, z = 0; z < f; z++) for (let y = 0; y < f; y++) for (let x = 0; x < f; x++) V[i++] = rnd(x, y, z, 77 + f);
    const s = t => t * t * (3 - 2 * t); return (u, v, w) => { const x = u * f, y = v * f, z = w * f, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = s(x - i), b = s(y - j), c = s(z - k), i1 = (i + 1) % f, j0 = j * f, j1 = (j + 1) % f * f, k0 = k * f * f, k1 = (k + 1) % f * f * f, m = (p, q, t) => p + (q - p) * t;
      return m(m(m(V[k0 + j0 + i], V[k0 + j0 + i1], a), m(V[k0 + j1 + i], V[k0 + j1 + i1], a), b), m(m(V[k1 + j0 + i], V[k1 + j0 + i1], a), m(V[k1 + j1 + i], V[k1 + j1 + i1], a), b), c); }; };
  const w4 = cells(4), w8 = cells(8), w14 = cells(14), v4 = value(4), v9 = value(9), d6 = cells(6), d12 = cells(12);
  for (let i = 0, z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n, w = z / n, puff = w4(u, v, w) * 0.56 + w8(u, v, w) * 0.29 + w14(u, v, w) * 0.15, soft = v4(u, v, w) * 0.65 + v9(u, v, w) * 0.35;
    out[i++] = Math.max(0, Math.min(255, (puff * 0.78 + soft * 0.34 - 0.18) * 1.42 * 255)); out[i++] = Math.max(0, Math.min(255, (d6(u, v, w) * 0.62 + d12(u, v, w) * 0.38) * 1.25 * 255));
  }
  return out;
}

/** Where a line of sight is inside the layer, on a round earth: [near, far] in metres, or null. The shader does the same sum. */
export function span(height, dy, bottom, top) {
  const k = (1 - dy * dy) / (2 * EARTH_R), hit = a => { const c = height - a, q = dy * dy - 4 * k * c; if (q < 0) return [-1, -1]; const r = Math.sqrt(q), s = dy > 0 ? -dy - r : -dy + r, one = 2 * c / s, two = s / (2 * k); return one < two ? [one, two] : [two, one]; };
  const T = hit(top), B = hit(bottom); if (height > top) return T[0] <= 0 ? null : [T[0], B[0] > 0 ? B[0] : T[1]];
  if (height < bottom) return B[1] <= 0 ? null : [B[1], T[1]]; return [0, B[0] > 0 ? Math.min(B[0], T[1]) : T[1]];
}

export function createClouds(THREE, renderer, noise, sheet) {
  const ok = renderer.capabilities.isWebGL2 !== false && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float'));
  if (!ok) return { mesh: new THREE.Group(), prepare() {}, setQuality() {}, plain: fn => fn(), gaps: [], on: false };
  const N = 64, block = new THREE.Data3DTexture(cloudNoise(N), N, N, N); Object.assign(block, { format: THREE.RGFormat, type: THREE.UnsignedByteType, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, generateMipmaps: true, unpackAlignment: 1, needsUpdate: true });
  const S = sheet.uniforms, val = value => ({ value }), M4 = () => val(new THREE.Matrix4());
  const u = { uNoise: S.uNoise, uOA: S.uOA, uOB: S.uOB, uJet: S.uJet, uAlt: S.uAlt, uClear: S.uClear, uNight: NIGHT, uBlock: val(block), uUnproject: M4(), uTurn: M4(), uCam: val(new THREE.Vector3()), uS: val(new THREE.Vector3()), uD: val(new THREE.Vector3()), uReach: S.uReach, uFrame: val(0), uKeep: val(0), uWas: M4(), uMoved: val(new THREE.Vector3()), uOld: val(null), uOldFar: val(null), uGaps: val(Array.from({ length: GAPS }, () => new THREE.Vector3(0, 0, 0))) };
  const march = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: u, defines: { STEPS: 44 }, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: 'out vec2 vN; void main(){ vN = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`
      precision highp float; precision highp sampler3D;
      ${HAZE_GLSL}${CLOUD_GLSL.replace(/texture2D/g, 'texture')}
      layout(location=0) out vec4 oCol; layout(location=1) out vec4 oFar; in vec2 vN;
      uniform sampler2D uNoise, uOld, uOldFar; uniform sampler3D uBlock; uniform vec2 uOA,uOB,uJet; uniform vec3 uCam,uS,uD,uMoved; uniform float uAlt,uClear,uReach,uFrame,uKeep; uniform mat4 uUnproject,uTurn,uWas; uniform vec3 uGaps[${GAPS}];
      const float R2 = ${(2 * EARTH_R).toFixed(1)};
      vec2 hit(float height, float dy, float a){ float k = (1.0-dy*dy)/R2, c = height-a, q = dy*dy-4.0*k*c; if (q < 0.0) return vec2(-1.0); float r = sqrt(q), s = dy > 0.0 ? -dy-r : -dy+r, one = 2.0*c/s, two = s/(2.0*max(k,1e-12)); return one < two ? vec2(one,two) : vec2(two,one); }
      float bottom, thick;
      // How much cloud there may be here at all, from the same map that shades the ground; x = amount, y = height within the layer
      vec2 where(vec3 p){
        float alt = p.y + dot(p.xz-uCam.xz, p.xz-uCam.xz)/R2, h = (alt-bottom)/thick; if (h <= 0.0 || h >= 1.0) return vec2(0.0,h);
        float dry = 1.0-0.92*smoothstep(300000.0,360000.0,p.z+uJet.y), few = (1.0-uClear*dry)*0.78;
        float c = max(0.0, cloudCover(uNoise, p.xz, uOA, uOB, distance(p.xz+uJet, vec2(0.0))) - few)/(1.0-few);
        if (c > 0.0) for (int i=0;i<${GAPS};i++) if (uGaps[i].z > 0.0) c *= smoothstep(uGaps[i].z*0.55, uGaps[i].z, distance(p.xz, uGaps[i].xy));
        float top = 0.20 + 0.80*c; c = sqrt(c)*smoothstep(0.0,0.07,h)*(1.0-smoothstep(top*0.45,top,h));
        return vec2(c, h);
      }
      float thickness(vec3 p, float c, float lod){
        float n = textureLod(uBlock, p/${SHAPE.toFixed(1)} + uS, lod).r, d = c*1.28 - (1.0-n)*0.98; if (d <= 0.0) return 0.0;
        if (lod < 2.5) d -= (1.0 - textureLod(uBlock, p/${DETAIL.toFixed(1)} + uD, lod).g)*0.42*(1.0-min(d*1.2,1.0));
        return clamp(d*2.1, 0.0, 1.0);
      }
      float shade(vec3 p, float lod){                       // how much cloud lies between here and the sun
        float s = 0.0; vec3 q = p + SUN_DIR*70.0; vec2 w = where(q); if (w.x > 0.0) s += thickness(q,w.x,lod)*130.0;
        q = p + SUN_DIR*230.0; w = where(q); if (w.x > 0.0) s += thickness(q,w.x,lod+1.0)*240.0;
        q = p + SUN_DIR*620.0; w = where(q); if (w.x > 0.0) s += thickness(q,w.x,3.0)*520.0; return s;
      }
      float hg(float c, float g){ return (1.0-g*g)/pow(1.0+g*g-2.0*g*c, 1.5); }
      void main(){
        bottom = uAlt-${BELOW.toFixed(1)}; thick = ${(BELOW + ABOVE).toFixed(1)};
        vec4 v = uUnproject*vec4(vN,1.0,1.0); vec3 dir = normalize(mat3(uTurn)*(v.xyz/v.w));
        float H = uCam.y, t0 = 0.0, t1 = 0.0; vec2 T = hit(H,dir.y,bottom+thick), B = hit(H,dir.y,bottom);
        if (H > bottom+thick) { t0 = T.x; t1 = T.x <= 0.0 ? 0.0 : (B.x > 0.0 ? B.x : T.y); }
        else if (H < bottom) { t0 = B.y; t1 = T.y; }
        else t1 = B.x > 0.0 ? min(B.x,T.y) : T.y;
        t0 = max(t0,0.0); t1 = min(t1,uReach);
        vec3 light = vec3(0.0); float through = 1.0, sum = 0.0, far = t1 > t0 ? 0.5*(t0+t1) : uReach;
        if (t1 > t0) {
          float jit = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715))) + uFrame*0.61803399);
          float c0 = 900.0, ratio = pow((t1+c0)/(t0+c0), 1.0/float(STEPS)), a = t0+c0, was = t0;
          float mu = dot(dir,SUN_DIR), phase = mix(hg(mu,0.62), hg(mu,-0.18), 0.55); far = 0.0;
          for (int i=0;i<STEPS;i++) {
            float next = a*ratio-c0, dt = next-was, t = was+dt*jit; a *= ratio; was = next;
            vec3 p = uCam + dir*t; vec2 w = where(p); if (w.x <= 0.0) continue;
            float lod = clamp(log2(max(dt*0.22,t*0.003)/53.0), 0.0, 3.0), d = thickness(p, w.x*(1.0-smoothstep(uReach*0.72,uReach*0.98,t)), lod); if (d <= 0.0) continue;
            float ext = d*0.021, tau = shade(p,lod)*0.0155, lit = exp(-tau)*0.92 + exp(-tau*0.2)*0.30;
            vec3 col = vec3(1.66,1.49,1.25)*lit*(0.42+0.58*phase)*(1.0-0.45*exp(-d*7.0)) + mix(vec3(0.17,0.21,0.28), vec3(0.30,0.38,0.52), w.y);
            float pass = exp(-ext*dt), take = through*(1.0-pass); light += col*take; far += t*take; sum += take; through *= pass; if (through < 0.02) { through = 0.0; break; }
          }
          far = sum > 0.001 ? far/sum : 0.5*(t0+t1);
        }
        vec3 at = uCam + dir*far; float alpha = 1.0-through; light *= mix(vec3(1.0), vec3(0.028,0.038,0.060), uNight);
        if (alpha > 0.0) light = applyHaze(light/alpha, at, uCam)*alpha;
        vec4 col = vec4(light, alpha); vec4 q = uWas*vec4(at+uMoved,1.0); vec2 uv = q.xy/q.w*0.5+0.5;   // where this bit of cloud was in the last picture
        if (uKeep > 0.0 && q.w > 0.0 && all(greaterThan(uv,vec2(0.002))) && all(lessThan(uv,vec2(0.998)))) { vec4 old = texture(uOld,uv); if (old.a >= 0.0) { float k = uKeep*(1.0-0.5*smoothstep(0.25,0.8,abs(old.a-alpha))); col = mix(col,old,k); } }
        oCol = col; oFar = vec4(far*0.001);
      }` });
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), stage = new THREE.Scene(), eye = new THREE.Camera(), card = new THREE.Mesh(tri, march); card.frustumCulled = false; stage.add(card);
  const target = () => { const t = new THREE.WebGLRenderTarget(4, 4, { count: 2, type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); return t; }; let now = target(), old = target();
  const mesh = new THREE.Mesh(tri, new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uCol: val(null), uFar: val(null), uUnproject: u.uUnproject, uFront: val(90) },
    vertexShader: 'out vec2 vN; out vec4 vP; void main(){ vN = position.xy; vP = vec4(projectionMatrix[2][2], projectionMatrix[3][2], 0.0, 0.0); gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: /* glsl */`
      layout(location=0) out highp vec4 oOut; in vec2 vN; in vec4 vP; uniform sampler2D uCol,uFar; uniform mat4 uUnproject; uniform float uFront;
      #define gl_FragColor oOut
      void main(){
        vec2 uv = vN*0.5+0.5; vec4 c = texture(uCol,uv); if (c.a < 0.003) discard;
        vec4 v = uUnproject*vec4(vN,1.0,1.0); vec3 d = normalize(v.xyz/v.w); float z = d.z*max(texture(uFar,uv).r*1000.0, uFront);
        gl_FragDepth = clamp((vP.x*z+vP.y)/(-z)*0.5+0.5, 0.0, 1.0);
        gl_FragColor = vec4(c.rgb/c.a, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb*c.a, c.a);
      }` })); mesh.frustumCulled = false; mesh.renderOrder = 51;

  const was = { x: 0, z: 0, cam: new THREE.Vector3(), aim: new THREE.Vector3(), fov: 0, w: 0, h: 0, frame: -9 }, size = new THREE.Vector2(), aim = new THREE.Vector3(), VP = new THREE.Matrix4(), part = v => v - Math.floor(v); let div = 2, frame = 0;
  /** Draws the cloud picture for this camera. Call it just before the scene is drawn, once the camera is in place. */
  function prepare(camera, state, front = 46) {
    if (!api.on) return; frame++; camera.updateMatrixWorld(); renderer.getDrawingBufferSize(size); const w = Math.max(8, Math.ceil(size.x / div)), h = Math.max(8, Math.ceil(size.y / div)); if (now.width !== w || now.height !== h) { now.setSize(w, h); old.setSize(w, h); was.frame = -9; }
    [now, old] = [old, now]; const p = camera.position, high = Math.min(1, Math.max(0, (p.y - 4000) / 14000));
    u.uReach.value = REACH[0] + (REACH[1] - REACH[0]) * high; u.uCam.value.copy(p); u.uUnproject.value.copy(camera.projectionMatrixInverse); u.uTurn.value.copy(camera.matrixWorld);
    u.uGaps.value.forEach((v, i) => { const g = api.gaps[i]; g ? v.set(g.x - state.x, g.z - state.z, g.r) : v.set(0, 0, 0); });
    for (const [v, s] of [[u.uS, SHAPE], [u.uD, DETAIL]]) v.value.set(part(state.x / s), 0, part(state.z / s));
    camera.getWorldDirection(aim); const dx = state.x - was.x, dz = state.z - was.z, jump = Math.hypot(dx + p.x - was.cam.x, p.y - was.cam.y, dz + p.z - was.cam.z);
    const same = was.frame === frame - 1 && jump < 900 && aim.dot(was.aim) > 0.95 && Math.abs(camera.fov - was.fov) < 4;   // a new view starts a new picture
    u.uKeep.value = same ? 0.86 : 0; u.uFrame.value = frame % 64; u.uMoved.value.set(dx, 0, dz); u.uOld.value = old.textures[0]; u.uOldFar.value = old.textures[1];
    const before = renderer.getRenderTarget(); renderer.setRenderTarget(now); renderer.render(stage, eye); renderer.setRenderTarget(before);
    u.uWas.value.copy(VP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); was.x = state.x; was.z = state.z; was.cam.copy(p); was.aim.copy(aim); was.fov = camera.fov; was.frame = frame;
    mesh.material.uniforms.uCol.value = now.textures[0]; mesh.material.uniforms.uFar.value = now.textures[1]; mesh.material.uniforms.uFront.value = front * 1.9;
  }
  const api = { mesh, prepare, on: true, gaps: [],           // gaps: up to four places kept free of puffy clouds, { x, z, r }
    /** Runs fn with only the flat layer, for a picture taken with another camera. */
    plain(fn) { const seen = mesh.visible, r = u.uReach.value; mesh.visible = false; u.uReach.value = 0; try { return fn(); } finally { mesh.visible = seen; u.uReach.value = r; } },
    /** steps along each line of sight, and how many screen pixels share one cloud pixel. steps 0 leaves only the flat layer. */
    setQuality(steps, share = 2) { api.on = mesh.visible = steps > 0; if (!steps) u.uReach.value = 0; else if (march.defines.STEPS !== steps) { march.defines.STEPS = steps; march.needsUpdate = true; } div = share; was.frame = -9; } };
  return api;
}
