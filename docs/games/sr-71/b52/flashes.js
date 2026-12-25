// Bomb flashes, fires, smoke, dust and distant flak: soft round dots in world coordinates, drawn in one go. Built to be seen from miles away.
import { HAZE_GLSL, BEND_GLSL, NIGHT } from '../js/atmos.js';
const MAX = 620;
export function createFlashes(THREE) {
  const live = [], pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 4), size = new Float32Array(MAX), geo = new THREE.BufferGeometry(), uH = { value: 800 };
  const at = (n, a, k) => { const b = new THREE.BufferAttribute(a, k); b.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(n, b); return b; }, P = at('position', pos, 3), C = at('aCol', col, 4), S = at('aSize', size, 1);
  const mat = new THREE.ShaderMaterial({ uniforms: { uH, uNight: NIGHT }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `uniform float uH; attribute vec4 aCol; attribute float aSize; varying vec4 vCol; varying vec3 vP; ${BEND_GLSL} void main(){ vCol=aCol; vP=(modelMatrix*vec4(position,1.0)).xyz; vec4 mv=viewMatrix*vec4(bendEarth(vP,cameraPosition),1.0); gl_Position=projectionMatrix*mv; float px=aSize*projectionMatrix[1][1]*uH*0.5/max(-mv.z,1.0); gl_PointSize=clamp(px,2.0,420.0); }`,
    fragmentShader: `varying vec4 vCol; varying vec3 vP; ${HAZE_GLSL} void main(){ float r=length(gl_PointCoord*2.0-1.0); if(r>1.0) discard; float a=pow(1.0-r*r,1.6); float solid=vCol.a; vec3 c=vCol.rgb*a; if(solid>0.0){ c=applyHaze(vCol.rgb,vP,cameraPosition)*a*solid; } gl_FragColor=vec4(c,a*solid); #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`.replace('; #include', ';\n#include') });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; points.renderOrder = 40; let ox = 0, oz = 0;
  const add = o => { if (live.length >= MAX) live.shift(); live.push({ vx: 0, vy: 0, vz: 0, t: -(o.wait || 0), ...o }); };
  const rnd = (a, b) => a + Math.random() * (b - a);
  return {
    points, add, clear() { live.length = 0; }, get count() { return live.length; },
    /** A bomb reaching the ground. dummy: only a puff of sand. */
    boom(x, y, z, dummy) {
      if (dummy) { add({ x, y: y + 6, z, vy: 7, vx: 3, s0: 16, s1: 78, life: 9, rgb: [.62, .53, .4], solid: .85 }); add({ x, y: y + 3, z, s0: 26, s1: 60, life: 5, rgb: [.55, .46, .34], solid: .9 }); return; }
      add({ x, y: y + 15, z, s0: 420, s1: 260, life: .3, rgb: [1.1, .66, .28] }); add({ x, y: y + 26, z, s0: 80, s1: 130, life: .45, rgb: [6, 4.4, 2.2] });
      add({ x, y: y + 26, z, s0: 105, s1: 62, life: rnd(12, 26), rgb: [2.1, .72, .14], flick: 1, wait: .2 }); if (Math.random() < .3) add({ x, y: y + 26, z, s0: 60, s1: 34, life: rnd(70, 150), rgb: [1.6, .6, .12], flick: 1, wait: 2 });
      add({ x, y: y + 20, z, vy: rnd(6, 12), vx: 4, s0: 50, s1: rnd(170, 260), life: rnd(22, 34), rgb: [.13, .115, .1], solid: .5, wait: .15 });
    },
    flak(x, y, z) { add({ x, y, z, s0: 60, s1: 90, life: .16, rgb: [4, 3, 1.6] }); add({ x, y, z, s0: 260, s1: 200, life: .12, rgb: [.35, .26, .16] }); add({ x, y, z, s0: 26, s1: 110, life: 9, rgb: [.1, .1, .11], solid: .35, wait: .1 }); },
    update(dt, state, height) {
      ox = state.x; oz = state.z; uH.value = height; const night = NIGHT.value; let n = 0;
      for (let i = live.length - 1; i >= 0; i--) { const p = live[i]; p.t += dt; if (p.t > p.life) live.splice(i, 1); }
      for (const p of live) {
        if (p.t < 0) continue; const u = p.t / p.life, solid = p.solid || 0, slow = (1 - Math.exp(-p.t * .12)) / .12; let k = solid ? Math.min(1, p.t * 1.5) * Math.pow(1 - u, 1.2) : 1 - u; if (p.flick) k = (.75 + .25 * Math.sin(p.t * 17 + p.x) * Math.sin(p.t * 7.3 + p.z)) * Math.min(1, (1 - u) * 3); const dim = solid ? 1 - .9 * night : 1;
        pos.set([p.x - ox + p.vx * slow, p.y + p.vy * slow, p.z - oz + p.vz * slow], n * 3); const c = solid ? dim : k; col.set([p.rgb[0] * c, p.rgb[1] * c, p.rgb[2] * c, solid * k], n * 4); size[n++] = p.s0 + (p.s1 - p.s0) * Math.sqrt(u);
      }
      geo.setDrawRange(0, n); points.visible = n > 0; P.needsUpdate = C.needsUpdate = S.needsUpdate = true;
    }
  };
}
