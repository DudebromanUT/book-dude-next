// Bombs going off, bigger than life: flash, rolling fireballs, thrown earth, a wave running out over the ground, and one great explosion at the end when enough of them hit.
import { createParticles } from '../effects/particles.js';
import { createBoom } from '../effects/boom.js';
const rnd = (a, b) => a + Math.random() * (b - a), WAVES = 10;
const SOOT = { r: .05, g: .044, b: .038 }, SOIL = { r: .24, g: .18, b: .12 }, DUST = { r: .5, g: .42, b: .32 };
export function createBlast(game) {
  const T = game.THREE, P = createParticles(T, 1100), boom = createBoom(() => game.sound), group = new T.Group(), later = []; let quiet = 0, shake = 0;
  const wave = () => new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), new T.ShaderMaterial({ uniforms: { k: { value: 0 } }, transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'varying vec2 p; uniform float k; void main(){ float r=length(p), a=smoothstep(0.62,0.95,r)*(1.0-smoothstep(0.95,1.0,r)); gl_FragColor=vec4(vec3(1.0,0.86,0.66)*a*k,1.0); }' }));
  const waves = Array.from({ length: WAVES }, () => { const m = wave(); m.visible = false; m.renderOrder = 57; group.add(m); return { m, t: 9, life: 1 }; }); let nextWave = 0; group.add(P.mesh); game.scene.add(group);
  const light = (x, y, z, size, life, heat) => P.add({ x, y, z, drag: 1, s0: size, s1: size * 1.3, life, tile: -1, heat, r: 1, g: .66, b: .32, occ: 0, alpha: .9 });
  function ripple(x, y, z, reach, life, strong) { const w = waves[nextWave++ % WAVES]; Object.assign(w, { x, y: y + 6, z, reach, life, strong, t: 0 }); }
  function sound(level) { if (quiet > 0) return; quiet = .16; boom.blast(level); }
  // Flashes are kept small and dim enough that the whole screen never blinks: quick full-screen flashing can make some people ill.
  /** k is how big; few keeps the count down when a hundred go off together. */
  function hit(x, y, z, k, few) {
    P.setGround(y); P.add({ x, y: y + 30 * k, z, drag: 1, s0: (few ? 120 : 230) * k, s1: (few ? 170 : 300) * k, life: few ? .16 : .26, tile: -1, heat: few ? .8 : 1.5, r: 1, g: .62, b: .28, occ: 0, alpha: few ? .5 : .55 }); shake = Math.min(3, shake + .5 * k); if (!few || Math.random() < .12) ripple(x, y, z, 330 * k, .8, .5);
    const n = few ? 5 : 15, low = y + 6 * k;
    for (let i = 0; i < n; i++) { const a = rnd(0, 6.283), e = Math.asin(rnd(0, 1)), s = rnd(35, 120) * k, c = Math.cos(e); P.add({ x: x + rnd(-6, 6) * k, y: y + rnd(3, 12) * k, z: z + rnd(-6, 6) * k, vx: Math.cos(a) * c * s, vy: Math.sin(e) * s * 1.25 + 14 * k, vz: Math.sin(a) * c * s, drag: 2, rise: rnd(10, 22), s0: 13 * k, s1: rnd(32, 58) * k, grow: rnd(.35, .8), life: rnd(4, 8.5), heat: rnd(1, 1.5), cool: rnd(.3, .75), floor: true, lowest: low, ...SOOT }); }
    for (let i = 0; i < (few ? 2 : 6); i++) { const a = rnd(0, 6.283), s = rnd(8, 34) * k; P.add({ x, y: y + 4, z, vx: Math.cos(a) * s, vy: rnd(75, 135) * k, vz: Math.sin(a) * s, drag: .75, rise: -14, s0: 7 * k, s1: rnd(18, 32) * k, grow: 1, life: rnd(3.5, 6), streak: .1, floor: true, lowest: low, ...SOIL }); }
    if (!few) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rnd(-.2, .2), s = rnd(130, 190) * k; P.add({ x, y: y + 9 * k, z, vx: Math.cos(a) * s, vy: rnd(2, 7), vz: Math.sin(a) * s, drag: 1.5, s0: 12 * k, s1: rnd(34, 48) * k, grow: .9, life: rnd(4, 7), alpha: .5, ...DUST }); }
    if (!few) for (let i = 0; i < 8; i++) { const a = rnd(0, 6.283), e = rnd(.3, 1.4), s = rnd(120, 250) * k; P.add({ x, y: y + 5, z, vx: Math.cos(a) * Math.cos(e) * s, vy: Math.sin(e) * s, vz: Math.sin(a) * Math.cos(e) * s, drag: .5, rise: -12, s0: 2.2 * k, s1: 1, life: rnd(1.4, 3.2), heat: 1.6, tile: -1, r: 1, g: .55, b: .2, occ: 0, streak: .05 }); }
    sound(.55 + .3 * k);
  }
  /** Fuel going up all at once: a fireball that climbs on its own stalk of smoke and spreads into a cap. */
  function finale(x, y, z, k = 1) {
    P.setGround(y); light(x, y + 90 * k, z, 480 * k, .8, .8); light(x, y + 130 * k, z, 330 * k, 2.2, 1.1); shake = 5; ripple(x, y, z, 1500 * k, 2.1, 1.1); ripple(x, y, z, 900 * k, 1.5, .8);
    for (let i = 0; i < 70; i++) { const a = rnd(0, 6.283), e = Math.asin(rnd(.05, 1)), s = rnd(60, 230) * k, c = Math.cos(e); P.add({ x: x + rnd(-20, 20) * k, y: y + rnd(10, 50) * k, z: z + rnd(-20, 20) * k, vx: Math.cos(a) * c * s, vy: Math.sin(e) * s * .9 + 60 * k, vz: Math.sin(a) * c * s, drag: 1.25, rise: rnd(38, 56), s0: 30 * k, s1: rnd(75, 135) * k, grow: rnd(.6, 1.3), life: rnd(7, 13), heat: rnd(1, 1.6), cool: rnd(.2, .5), floor: true, lowest: y + 16 * k, ...SOOT }); }
    for (let i = 0; i < 26; i++) P.add({ x: x + rnd(-14, 14) * k, y: y + 10 * k, z: z + rnd(-14, 14) * k, vx: rnd(-7, 7), vy: rnd(45, 125) * k, vz: rnd(-7, 7), drag: .35, s0: 22 * k, s1: rnd(38, 58) * k, grow: 2, life: rnd(7, 12), heat: rnd(.9, 1.5), cool: .5, wait: i * .09, ...SOOT });
    for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283, s = rnd(300, 390) * k; P.add({ x, y: y + 20 * k, z, vx: Math.cos(a) * s, vy: rnd(3, 12), vz: Math.sin(a) * s, drag: .95, s0: 24 * k, s1: rnd(70, 105) * k, grow: 1.5, life: rnd(6, 10), alpha: .5, ...DUST }); }
    for (let i = 0; i < 36; i++) { const a = rnd(0, 6.283), e = rnd(.35, 1.45), s = rnd(170, 380) * k; P.add({ x, y: y + 20, z, vx: Math.cos(a) * Math.cos(e) * s, vy: Math.sin(e) * s, vz: Math.sin(a) * Math.cos(e) * s, drag: .32, rise: -14, s0: 4 * k, s1: 2, life: rnd(2.5, 5.5), heat: 1.8, tile: -1, r: 1, g: .55, b: .2, occ: 0, streak: .07 }); }
    boom.blast(1.5); boom.blast(1.1, .5); boom.burn(8);
  }
  return {
    group, hit, get shake() { return shake; }, finale: (x, y, z, k, wait = 0) => later.push({ t: wait, go: () => finale(x, y, z, k) }),
    clear() { P.clear(); later.length = 0; shake = 0; boom.stop(); for (const w of waves) { w.t = w.life + 1; w.m.visible = false; } },
    update(dt, s, camera) {
      quiet -= dt; shake *= Math.exp(-dt * 1.7); for (const l of later) l.t -= dt; while (later.length && later[0].t <= 0) later.shift().go();
      for (let d = Math.min(dt, .8); d > 0; d -= .1) P.step(Math.min(d, .1));
      for (const w of waves) { w.t += dt; const u = w.t / w.life; w.m.visible = u < 1; if (u < 1) { const r = w.reach * (1 - Math.pow(1 - u, 1.8)) + 5; w.m.scale.set(r, 1, r); w.m.position.set(w.x - s.x, w.y, w.z - s.z); w.m.material.uniforms.k.value = (1 - u) * w.strong * .55; } }
      P.draw(s, camera);
    }
  };
}
