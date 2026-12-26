// Fire, smoke, dust, spray and sparks: soft pictures that always face the camera, drawn in one go.
// Positions are true world coordinates; they are moved close to the camera just before drawing.
import { HAZE_GLSL, NIGHT } from '../js/atmos.js';
export const PUFFS = 460;
const STRIDE = 15;                                         // numbers sent to the graphics chip for each puff

// ---------- a sheet of four billowing puffs: r thickness, g and b surface direction, a heat pattern ----------
function puffSheet(THREE, n = 128) {
  const N = n * 2, H = new Float32Array(n * n), out = new Uint8Array(N * N * 4), rnd = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (rnd(i, j) * (1 - a) + rnd(i + 1, j) * a) * (1 - b) + (rnd(i, j + 1) * (1 - a) + rnd(i + 1, j + 1) * a) * b; };
  const billow = (x, y) => { let v = 0, w = 0.5; for (let o = 0; o < 5; o++) { v += w * (1 - Math.abs(noise(x, y) * 2 - 1)); x = x * 2.03 + 7.7; y = y * 2.03 + 3.1; w *= 0.5; } return v; };
  for (let t = 0; t < 4; t++) {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1, r = Math.hypot(u, v), b = billow(u * 2.1 + t * 13.7 + 40, v * 2.1 + t * 5.3 + 40);
      const edge = Math.min(1, Math.max(0, (0.98 - r) * 4));                 // never touches the edge of its square
      H[y * n + x] = Math.max(0, Math.min(1, (1.12 - r * 1.28 + (b - 0.55) * 0.62))) * edge;
    }
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const at = (a, b) => H[Math.min(n - 1, Math.max(0, b)) * n + Math.min(n - 1, Math.max(0, a))], h = at(x, y);
      const gx = (at(x - 2, y) - at(x + 2, y)) * 3.6, gy = (at(x, y - 2) - at(x, y + 2)) * 3.6, l = Math.hypot(gx, gy, 0.8), k = ((y + (t >> 1) * n) * N + x + (t & 1) * n) * 4;
      out[k] = h * 255; out[k + 1] = (gx / l * 0.5 + 0.5) * 255; out[k + 2] = (gy / l * 0.5 + 0.5) * 255; out[k + 3] = Math.min(1, billow(x / n * 5 + t * 9 + 20, y / n * 5 + 20)) * 255;
    }
  }
  const tx = new THREE.DataTexture(out, N, N); tx.minFilter = THREE.LinearMipmapLinearFilter; tx.magFilter = THREE.LinearFilter; tx.generateMipmaps = true; tx.needsUpdate = true; return tx;
}

export function createParticles(THREE, MAX = PUFFS) {
  const live = [], frame = { x: 0, y: 0, z: 0 }, data = new Float32Array(MAX * STRIDE), buf = new THREE.InstancedInterleavedBuffer(data, STRIDE); buf.setUsage(THREE.DynamicDrawUsage);
  const geo = new THREE.InstancedBufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]);
  const at = (name, size, off) => geo.setAttribute(name, new THREE.InterleavedBufferAttribute(buf, size, off));
  at('iPos', 3, 0); at('iA', 4, 3); at('iB', 4, 7); at('iC', 4, 11); geo.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uSheet: { value: puffSheet(THREE) }, uGround: { value: -1e6 }, uNight: NIGHT },
    // iA: size, turn, see-through, picture (-1 = plain glow). iB: heat, worn-away, stretch, blocks light. iC: colour, streak angle in view
    vertexShader: /* glsl */`
      attribute vec3 iPos; attribute vec4 iA, iB, iC; varying vec2 vUv, vQ; varying vec4 vA, vB; varying vec3 vC, vW;
      void main(){
        vQ = position.xy; vA = iA; vB = iB; vC = iC.rgb;
        float a = iB.z > 0.0 ? iC.w : iA.y, c = cos(a), s = sin(a);
        vec2 q = position.xy * vec2(iA.x + iB.z, iA.x); q = vec2(c*q.x - s*q.y, s*q.x + c*q.y);
        vec4 m = viewMatrix * vec4(iPos, 1.0); m.xy += q; vW = cameraPosition + transpose(mat3(viewMatrix)) * m.xyz;
        float t = max(iA.w, 0.0); vUv = (position.xy*0.5 + 0.5 + vec2(mod(t,2.0), floor(t/2.0))) * 0.5;
        gl_Position = projectionMatrix * m;
        // A big flash is light, not a flat card, so the ground must not slice through it.
        if (iA.w < 0.0 && iA.x > 8.0) { m.z = min(m.z + iA.x, -4.0); vec4 n = projectionMatrix * m; gl_Position.z = n.z / n.w * gl_Position.w; }
      }`,
    fragmentShader: /* glsl */`
      ${HAZE_GLSL}
      uniform sampler2D uSheet; uniform float uGround; varying vec2 vUv, vQ; varying vec4 vA, vB; varying vec3 vC, vW;
      vec3 glow(float h){ return vec3(1.0,0.20,0.025)*smoothstep(0.08,0.42,h)*1.3 + vec3(1.0,0.46,0.09)*smoothstep(0.34,0.85,h)*1.7 + vec3(1.0,0.82,0.50)*smoothstep(0.85,1.5,h)*2.6; }
      void main(){
        float soft = smoothstep(uGround - 0.5, uGround + 1.0 + vA.x*0.35, vW.y), a, occ = vB.w; vec3 col;
        if (vA.w < 0.0) { float r = 1.0 - min(1.0, length(vQ)); a = r*r*vA.z; col = vC*vB.x*(0.4 + 2.0*r); soft = 1.0; }
        else {
          vec4 t = texture2D(uSheet, vUv);
          a = smoothstep(vB.y, vB.y + 0.46, t.r) * vA.z;
          float h = vB.x * (0.35 + 0.95*t.a) * (0.62 + 0.5*t.r), hot = smoothstep(0.08, 0.5, h), c = cos(vA.y), s = sin(vA.y);
          vec2 n2 = t.gb*2.0 - 1.0; n2 = vec2(c*n2.x - s*n2.y, s*n2.x + c*n2.y); vec3 n = vec3(n2, sqrt(max(0.0, 1.0 - dot(n2,n2))));
          float sun = clamp(dot(n, mat3(viewMatrix)*SUN_DIR)*0.62 + 0.38, 0.0, 1.0);
          vec3 smoke = vC * (vec3(0.30,0.36,0.45) + vec3(1.75,1.55,1.28)*sun) * (0.55 + 0.6*t.a) * mix(1.0, 0.07, uNight);
          col = mix(smoke, glow(h), hot); occ *= mix(1.0, 0.62, hot);
        }
        a *= soft; if (a < 0.004) discard;
        gl_FragColor = vec4(applyHaze(col, vW, cameraPosition), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb*a, a*occ);
      }` });
  const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.renderOrder = 58; mesh.visible = false;

  const base = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, drag: 1, rise: 0, s0: 4, s1: 10, grow: 0.6, life: 2, age: 0, heat: 0, cool: 1, alpha: 1, turn: 0, spin: 0, tile: 0, r: 0.1, g: 0.1, b: 0.1, occ: 1, streak: 0, floor: false, wait: 0 };
  /** Adds one puff. When the sheet is full the oldest one goes, so the cost on an iPad has a ceiling. */
  function add(o) { if (live.length >= MAX) live.shift(); live.push(Object.assign({}, base, { turn: Math.random() * 6.28, spin: (Math.random() - 0.5) * 0.5, tile: Math.floor(Math.random() * 4) }, o)); }
  function step(dt, groundAt) {
    for (const p of live) {
      if (p.wait > 0) { p.wait -= dt; continue; }
      p.age += dt; const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k + p.rise * dt;
      p.x += (p.vx + 2.5) * dt; p.y += p.vy * dt; p.z += (p.vz + 1) * dt; p.turn += p.spin * dt;       // light wind
      if (p.floor && p.y < p.lowest) { p.y = p.lowest; p.vy = Math.abs(p.vy) * 0.25; p.vx *= 0.5; p.vz *= 0.5; }
    }
    let n = 0; for (const p of live) if (p.age < p.life) live[n++] = p; live.length = n;
  }
  const view = new THREE.Vector3(), dir = new THREE.Vector3();
  function draw(state, camera) {
    mesh.visible = live.length > 0; if (!mesh.visible) { geo.instanceCount = 0; return; }
    camera.updateMatrixWorld(); const e = camera.matrixWorldInverse.elements, list = [];
    for (const p of live) if (p.wait <= 0) { view.set(p.x - state.x, p.y, p.z - state.z); p.depth = e[2] * view.x + e[6] * view.y + e[10] * view.z; list.push(p); }
    list.sort((a, b) => a.depth - b.depth); let i = 0;
    for (const p of list) {
      const t = p.age / p.life, size = p.s0 + (p.s1 - p.s0) * (1 - Math.exp(-p.age / p.grow)); let stretch = 0, ang = 0;
      if (p.streak) { dir.set(p.vx - frame.x, p.vy - frame.y, p.vz - frame.z); ang = Math.atan2(e[1] * dir.x + e[5] * dir.y + e[9] * dir.z, e[0] * dir.x + e[4] * dir.y + e[8] * dir.z); stretch = dir.length() * p.streak; }
      data[i++] = p.x - state.x; data[i++] = p.y; data[i++] = p.z - state.z;
      data[i++] = size; data[i++] = p.turn; data[i++] = p.alpha * Math.min(1, p.age / 0.05 + 0.3) * (1 - Math.max(0, (t - 0.65) / 0.35)); data[i++] = p.tile;
      data[i++] = p.tile < 0 ? p.heat * (1 - t) : p.heat * Math.exp(-p.age * p.cool); data[i++] = 0.02 + t * 0.5; data[i++] = stretch; data[i++] = p.occ;
      data[i++] = p.r; data[i++] = p.g; data[i++] = p.b; data[i++] = ang;
    }
    geo.instanceCount = list.length; buf.clearUpdateRanges(); buf.addUpdateRange(0, i); buf.needsUpdate = true;
  }
  return { mesh, add, step, draw, live, frame, clear() { frame.x = frame.y = frame.z = 0; live.length = 0; mesh.visible = false; }, setGround(y) { mat.uniforms.uGround.value = y; } };
}

// ---------- the mark left on the ground (scorched earth) or the sea (foam), draped over the hills ----------
export function createMark(THREE) {
  const n = 28, geo = new THREE.PlaneGeometry(2, 2, n, n).rotateX(-Math.PI / 2), pos = geo.attributes.position, flat = pos.array.slice();
  const u = { uGlow: { value: 0 }, uAge: { value: 0 }, uSea: { value: 0 }, uSize: { value: 1 }, uNight: NIGHT };
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60,
    vertexShader: 'varying vec2 vP; varying vec3 vW; uniform float uSize; void main(){ vP = position.xz/uSize; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */`
      ${HAZE_GLSL}
      uniform float uGlow, uAge, uSea; varying vec2 vP; varying vec3 vW;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float vn2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float fb(vec2 p){ return vn2(p)*0.5 + vn2(p*2.1)*0.27 + vn2(p*4.3)*0.15 + vn2(p*9.0)*0.08; }
      void main(){
        float r = length(vP), a, edge = 1.0 - smoothstep(0.8, 1.0, r); vec3 col, add;
        if (uSea > 0.5) {
          float grow = 1.0 - exp(-uAge*0.55), n = fb(vP*24.0 + uAge*0.15), disc = 1.0 - smoothstep(grow*0.45, grow*0.62, r + (n-0.5)*0.25);
          float ring = exp(-pow((r - grow*0.72)*26.0, 2.0)) + 0.6*exp(-pow((r - grow*0.5)*30.0, 2.0));
          a = clamp(disc*smoothstep(0.42, 0.66, n + 0.3*exp(-uAge*0.45) - 0.02*uAge) + ring*(0.4 + n)*0.8, 0.0, 1.0)*edge*0.62; col = vec3(0.86,0.92,0.95)*1.2;
        } else {
          vec2 d = vP/max(r, 0.001); float rays = fb(d*3.5 + 7.0), n = fb(vP*7.0);
          a = (1.0 - smoothstep(0.10, 0.34 + rays*0.42, r + (n-0.5)*0.16))*0.93*min(1.0, uAge*4.0)*edge; col = mix(vec3(0.012,0.011,0.010), vec3(0.075,0.055,0.04), n*r*2.0);
        }
        add = vec3(1.0,0.42,0.10)*uGlow*exp(-r*r*7.0)*edge;
        gl_FragColor = vec4(applyHaze(col, vW, cameraPosition), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb*a + add, a);
      }` }));
  mesh.renderOrder = 19; mesh.visible = false; mesh.frustumCulled = false; let ox = 0, oz = 0;
  return { mesh, u,
    place(x, z, size, sea, groundAt) {
      ox = x; oz = z; for (let i = 0; i < pos.count; i++) { const px = flat[i * 3] * size, pz = flat[i * 3 + 2] * size; pos.setXYZ(i, px, sea ? groundAt(x, z) + 0.3 : groundAt(x + px, z + pz) + 0.25, pz); }
      pos.needsUpdate = true; u.uSize.value = size; u.uSea.value = sea ? 1 : 0; u.uAge.value = 0; u.uGlow.value = 0; mesh.visible = true;
    },
    draw(state) { mesh.position.set(ox - state.x, 0, oz - state.z); } };
}
