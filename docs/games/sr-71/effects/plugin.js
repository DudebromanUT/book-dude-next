// Crashes and explosions as an add-on. It listens for 'crash' (every kind) and 'missile-gone' (a missile that missed and blew itself up),
// and tells the rest of the game to hold the "try again" screen for a few seconds through game.crashing().
import { createParticles, createMark } from './particles.js';
import { cutJet, makeShards, makeParachute } from './pieces.js';
import { createBoom } from './boom.js';
import { crashKind } from './kind.js';

const LAST = { blast: 6, sea: 5.5, slide: 7, air: 6.5 };       // seconds before the retry screen
const rnd = (a, b) => a + Math.random() * (b - a), ease = t => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
const SOOT = { r: 0.035, g: 0.032, b: 0.03 }, GREY = { r: 0.16, g: 0.155, b: 0.15 }, WHITE = { r: 0.62, g: 0.66, b: 0.7 }, SOIL = { r: 0.17, g: 0.125, b: 0.085 };
let T, P, mark, pieces, wrecks, shards, chutes, boom, ground, show = null, last = 0, spare, spare2;
const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const glowAt = (x, y, z, size, life, heat = 1, v = [0, 0, 0]) => P.add({ x, y, z, vx: v[0], vy: v[1], vz: v[2], drag: 1.2, s0: size, s1: size * 1.25, life, tile: -1, heat, r: 1, g: 0.62, b: 0.28, occ: 0, alpha: 0.9 });

/** A fuel explosion: flash, rolling fireball that cools into black smoke, and burning bits. v is the speed it carries along with it. */
function fireball(x, y, z, k, v = [0, 0, 0], { up = 1, count = 30, drag = 2.6, thin = 1 } = {}) {
  const lowest = up ? ground.y + 2 * k : -1e9; glowAt(x, y + 6 * k * up, z, 75 * k, 0.28, 1.6, v);
  for (let i = 0; i < count; i++) {
    const a = rnd(0, 6.283), e = up ? Math.asin(rnd(-0.05, 1)) : Math.asin(rnd(-1, 1)), s = rnd(12, 62) * k, c = Math.cos(e);
    P.add({ x: x + rnd(-3, 3) * k, y: y + rnd(0, 4) * k, z: z + rnd(-3, 3) * k, vx: Math.cos(a) * c * s + v[0] * rnd(0.75, 1), vy: Math.sin(e) * s * 1.05 + v[1], vz: Math.sin(a) * c * s + v[2] * rnd(0.75, 1), drag, rise: up ? rnd(13, 34) : 0,
      s0: 5 * k, s1: rnd(13, 27) * k, grow: rnd(0.4, 1.1), life: rnd(3.2, 7) * thin, heat: rnd(1.05, 1.5), cool: rnd(0.55, 1.15) / thin, floor: !!up, lowest, ...SOOT });
  }
  for (let i = 0; i < 26; i++) { const a = rnd(0, 6.283), e = up ? rnd(0.15, 1.4) : rnd(-1.5, 1.5), s = rnd(45, 120) * k; P.add({ x, y: y + 2, z, vx: Math.cos(a) * Math.cos(e) * s + v[0], vy: Math.sin(e) * s + v[1], vz: Math.sin(a) * Math.cos(e) * s + v[2], drag: 0.55, rise: -9.8, s0: 0.35 * k, s1: 0.2, life: rnd(0.8, 2.4), heat: 1.5, tile: -1, r: 1, g: 0.55, b: 0.2, occ: 0, streak: 0.018 }); }
}
/** The warhead: a hard white flash and a ragged grey ball of smoke, much smaller and quicker than burning fuel. */
function warhead(x, y, z, k, v = [0, 0, 0]) {
  glowAt(x, y, z, 60 * k, 0.16, 2.6, v);
  for (let i = 0; i < 15; i++) { const a = rnd(0, 6.283), e = Math.asin(rnd(-1, 1)), s = rnd(25, 75) * k; P.add({ x, y, z, vx: Math.cos(a) * Math.cos(e) * s + v[0], vy: Math.sin(e) * s + v[1], vz: Math.sin(a) * Math.cos(e) * s + v[2], drag: 3.4, s0: 4 * k, s1: rnd(10, 18) * k, grow: 0.3, life: rnd(3, 5.5), heat: rnd(0.8, 1.4), cool: 4.5, alpha: 0.8, ...GREY }); }
  for (let i = 0; i < 22; i++) { const a = rnd(0, 6.283), e = Math.asin(rnd(-1, 1)), s = rnd(120, 260) * k; P.add({ x, y, z, vx: Math.cos(a) * Math.cos(e) * s + v[0], vy: Math.sin(e) * s + v[1], vz: Math.sin(a) * Math.cos(e) * s + v[2], drag: 1.4, s0: 0.3, s1: 0.15, life: rnd(0.35, 0.9), heat: 1.6, tile: -1, r: 1, g: 0.75, b: 0.45, occ: 0, streak: 0.02 }); }
}
function dirt(x, y, z, k, v) {
  for (let i = 0; i < 18; i++) { const a = rnd(0, 6.283), s = rnd(4, 20) * k; P.add({ x, y, z, vx: Math.cos(a) * s + v[0] * 0.3, vy: rnd(22, 58) * k, vz: Math.sin(a) * s + v[2] * 0.3, drag: 0.7, rise: -11, s0: 2 * k, s1: rnd(6, 11) * k, grow: 0.9, life: rnd(1.8, 3.6), streak: 0.05, floor: true, lowest: y + 1, ...SOIL }); }
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283 + rnd(-0.1, 0.1), s = rnd(55, 85) * k; P.add({ x, y: y + 3 * k, z, vx: Math.cos(a) * s, vy: rnd(1, 4), vz: Math.sin(a) * s, drag: 1.7, rise: 0.8, s0: 4 * k, s1: rnd(11, 17) * k, grow: 0.8, life: rnd(2.5, 5), alpha: 0.5, r: 0.32, g: 0.27, b: 0.21 }); }
}
function splash(x, z, k, v) {
  for (let i = 0; i < 70; i++) { const a = rnd(0, 6.283), s = rnd(1, 13) * k; P.add({ x: x + Math.cos(a) * 4, y: 1, z: z + Math.sin(a) * 4, vx: Math.cos(a) * s + v[0] * 0.18, vy: rnd(16, 58) * k, vz: Math.sin(a) * s + v[2] * 0.18, drag: 0.5, rise: -12, s0: 2 * k, s1: rnd(7, 14) * k, grow: 1.3, life: rnd(1.8, 4), streak: 0.09, alpha: 0.6, ...WHITE }); }
  for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283, s = rnd(24, 38) * k; P.add({ x: x + Math.cos(a) * 6, y: 1, z: z + Math.sin(a) * 6, vx: Math.cos(a) * s, vy: rnd(12, 26) * k, vz: Math.sin(a) * s, drag: 0.8, rise: -11, s0: 2 * k, s1: rnd(5, 8) * k, grow: 0.9, life: rnd(1.4, 2.5), streak: 0.06, alpha: 0.5, ...WHITE }); }
  for (let i = 0; i < 16; i++) { const a = rnd(0, 6.283); P.add({ x, y: 4, z, vx: Math.cos(a) * rnd(10, 34) * k, vy: rnd(2, 14), vz: Math.sin(a) * rnd(10, 34) * k, drag: 1.3, rise: 0.4, s0: 6 * k, s1: rnd(16, 28) * k, grow: 1.4, life: rnd(4, 7.5), alpha: 0.34, wait: rnd(0, 0.5), ...WHITE }); }
}
const fire = (x, y, z, k, v = [0, 0, 0]) => P.add({ x: x + rnd(-1, 1) * k, y, z: z + rnd(-1, 1) * k, vx: v[0] + rnd(-2, 2), vy: v[1] + rnd(4, 11) * k ** 0.5, vz: v[2] + rnd(-2, 2), drag: 0.7, rise: 3.4, s0: 1.8 * k, s1: rnd(7, 11) * k, grow: 2.2, life: rnd(4.5, 8), heat: rnd(0.95, 1.35), cool: rnd(1.1, 1.8), alpha: 0.88, floor: v[1] === 0, lowest: ground.y + k, ...SOOT });

/** Burning fuel pulled back off something fast: long overlapping streaks, not separate balls. */
const trail = (at, v, k, life) => P.add({ x: at.x, y: at.y, z: at.z, vx: v[0] * 0.96 + rnd(-3, 3), vy: v[1] + rnd(-3, 3), vz: v[2] * 0.96 + rnd(-3, 3), drag: 0.85, s0: 1.3 * k, s1: rnd(4, 7) * k, grow: 0.9, life: rnd(0.8, 1.2) * life, heat: rnd(0.95, 1.4), cool: 1.7 / life, alpha: 0.7, streak: 0.045, ...SOOT });

function breakUp(s, v, spread, onGround) {
  const q = s.jetRot; for (const p of pieces) { p.live = p.group.visible = true; p.rest = false; p.fuel = /pod|middle|tail/.test(p.name) ? rnd(0.6, 1) : 0; p.old = null; p.next = 0; p.drag = s.kind === 'air' ? rnd(0.36, 0.6) : 0.12; p.group.quaternion.copy(q); p.pos.copy(p.home).applyQuaternion(q).add(s.at);
    p.vel.copy(p.home).applyQuaternion(q).normalize().multiplyScalar(spread * rnd(0.5, 1.2)); p.vel.x += v[0] + rnd(-1, 1) * spread * 0.4; p.vel.y += s.kind === 'sea' ? rnd(3, 13) : onGround ? rnd(10, 30) : v[1] + rnd(-0.3, 0.6) * spread; p.vel.z += v[2] + rnd(-1, 1) * spread * 0.4; if (onGround) p.vel.y = Math.abs(p.vel.y); p.spin.set(rnd(-3, 3), rnd(-3, 3), rnd(-4, 4)); }
  for (const b of shards.list) { b.pos.copy(s.at).add(spare.set(rnd(-6, 6), rnd(0, 3), rnd(-6, 6))); const a = rnd(0, 6.283), k = rnd(0.5, 2) * spread; b.vel.set(Math.cos(a) * k + v[0], onGround ? rnd(12, 55) : v[1] + rnd(-1, 1) * k, Math.sin(a) * k + v[2]); b.spin.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); b.size = rnd(0.2, 0.95); b.rest = false; b.drag = rnd(0.3, 0.7); } shards.mesh.visible = true;
}
function stepPieces(s, dt) {
  const floorAt = (x, z) => s.kind === 'sea' ? ground.y - 60 : ground.at(x, z);
  for (const p of pieces) { if (!p.live) continue;
    if (!p.rest) {
      p.vel.multiplyScalar(Math.exp(-p.drag * dt)); p.vel.y -= 9.8 * dt; if (s.kind === 'sea' && p.pos.y < ground.y) p.vel.multiplyScalar(Math.exp(-3 * dt));
      p.pos.addScaledVector(p.vel, dt); spare2.set(p.spin.x * dt, p.spin.y * dt, p.spin.z * dt); p.group.quaternion.multiply(s.tmpQ.setFromEuler(s.tmpE.set(spare2.x, spare2.y, spare2.z)));
      const f = floorAt(p.pos.x, p.pos.z) + 0.9; if (p.pos.y < f) { p.pos.y = f; if (p.vel.length() < 7) { p.rest = true; p.group.rotation.set(rnd(-0.12, 0.12), p.group.rotation.y, rnd(-0.12, 0.12)); } else { p.vel.y = Math.abs(p.vel.y) * 0.3; p.vel.x *= 0.62; p.vel.z *= 0.62; p.spin.multiplyScalar(0.55); } }
    }
    p.next -= dt; if (p.next <= 0 && p.fuel > 0 && p.pos.y > (s.kind === 'sea' ? ground.y : -1e3) && s.t < 14) { p.next = p.rest ? rnd(0.3, 0.55) : s.kind === 'air' ? 0.05 : 0.04; p.fuel -= p.rest ? 0.02 : 0.004;
      if (s.kind === 'air') trail(p.pos, [p.vel.x, p.vel.y, p.vel.z], 1, 1.6);
      else if (p.rest) fire(p.pos.x, p.pos.y, p.pos.z, 0.7); else trail(p.pos, [p.vel.x * 0.55, p.vel.y * 0.55, p.vel.z * 0.55], 0.85, 1.9); }
  }
  for (const b of shards.list) { if (b.rest) continue; b.vel.multiplyScalar(Math.exp(-b.drag * dt)); b.vel.y -= 9.8 * dt; b.pos.addScaledVector(b.vel, dt); b.rot.x += b.spin.x * dt; b.rot.y += b.spin.y * dt; b.rot.z += b.spin.z * dt; if (b.pos.y < floorAt(b.pos.x, b.pos.z) + 0.2) { b.rest = true; b.pos.y = floorAt(b.pos.x, b.pos.z) + 0.2; } }
}
function drawPieces(s, state) {
  for (const p of pieces) if (p.live) p.group.position.set(p.pos.x - state.x, p.pos.y, p.pos.z - state.z);
  if (shards.mesh.visible) { shards.list.forEach((b, i) => { s.tmpM.compose(spare.set(b.pos.x - state.x, b.pos.y, b.pos.z - state.z), s.tmpQ.setFromEuler(b.rot), spare2.setScalar(b.size)); shards.mesh.setMatrixAt(i, s.tmpM); }); shards.mesh.instanceMatrix.needsUpdate = true; }
}

/** Each aircraft is cut up the first time it is flown, so its wreck looks like itself. */
function useWreck(game) { const id = game.craft; if (!wrecks[id]) { wrecks[id] = cutJet(T, game.jet); game.scene.add(...wrecks[id].map(p => p.group)); } pieces = wrecks[id]; }
function crash(state, game, d) {
  if (show) return; useWreck(game); const g = game.terrain.surfaceAt, v = { ...state.velocity }, k = crashKind(state, g, d.cause, game.terrain.waterAt), sp = Math.hypot(v.x, v.z) || 1;
  ground.at = g; ground.y = g(state.x, state.z); P.setGround(k.kind === 'air' ? -1e6 : ground.y);
  const dirX = sp > 3 ? v.x / sp : Math.sin(state.headingRad), dirZ = sp > 3 ? v.z / sp : -Math.cos(state.headingRad);
  const s = show = { ...k, t: 0, wall: performance.now(), over: false, v, dirX, dirZ, at: new T.Vector3(state.x, state.y, state.z), from: { x: state.x, y: state.y, z: state.z }, size: Math.min(1.3, 0.8 + state.fuelLb / 160000), view: game.view, camera: new T.Vector3(state.x + game.camera.position.x, game.camera.position.y, state.z + game.camera.position.z), next: 0, shake: 0,
    jetRot: new T.Quaternion().setFromEuler(new T.Euler(state.pitchRad, -state.headingRad, -state.rollRad, 'YXZ')), tmpQ: new T.Quaternion(), tmpE: new T.Euler(), tmpM: new T.Matrix4(), roll: state.rollRad, pitch: state.pitchRad, side: Math.sin(state.headingRad * 3) >= 0 ? 1 : -1 };
  s.last = LAST[s.kind]; document.body.classList.add('crashing');
  s.cut = still || game.view !== 'chase';
  game.view = 'crash'; game.emit('view', { name: 'crash' }); game.hud.clear?.(); game.hud.message(d.cause === 'overspeed' ? 'Too fast for thick air, so the jet broke apart. The crew is safe' : 'The crew is safe', 6);
  if (s.kind === 'blast') {
    const w = [v.x * 0.16, 0, v.z * 0.16], y = ground.y; s.at.y = y + 2; fireball(s.at.x, y + 2, s.at.z, s.size, w, { count: 40 }); dirt(s.at.x, y, s.at.z, s.size, [v.x, 0, v.z]);
    fireball(s.at.x + v.x * 0.12, y + 3, s.at.z + v.z * 0.12, s.size * 0.7, w, { count: 18 }); breakUp(s, [v.x * 0.3, 0, v.z * 0.3], 22, true); mark.place(s.at.x, s.at.z, 95 * s.size, false, g); s.shake = 3; boom.blast(1); boom.burn(9);
  } else if (s.kind === 'sea') {
    const big = Math.min(1.35, 0.75 + s.speed / 420); splash(s.at.x, s.at.z, big, [v.x, 0, v.z]); if (s.speed > 110) fireball(s.at.x, ground.y + 4, s.at.z, 0.45 * s.size, [v.x * 0.15, 0, v.z * 0.15], { count: 14 });
    breakUp(s, [v.x * 0.2, 0, v.z * 0.2], 12, true); mark.place(s.at.x, s.at.z, 130 * big, true, g); s.shake = 1.6; boom.splash(); if (s.speed > 110) boom.blast(0.5);
  } else if (s.kind === 'air') {
    const a = Math.random() * 6.283; if (d.cause === 'overspeed') { for (let i = 0; i < 8; i++) P.add({ x: s.at.x + rnd(-6, 6), y: s.at.y + rnd(-1, 2), z: s.at.z + rnd(-6, 6), vx: v.x * 0.9, vy: v.y, vz: v.z * 0.9, drag: 1.2, s0: 2, s1: rnd(8, 14), grow: 0.4, life: rnd(0.8, 1.6), alpha: 0.5, ...WHITE }); boom.scrape(0.8); } else warhead(s.at.x + v.x * 0.03 + Math.cos(a) * 22, s.at.y - 14, s.at.z + v.z * 0.03 + Math.sin(a) * 22, 1, [v.x * 0.92, v.y, v.z * 0.92]); s.shake = 2; s.broken = false; if (d.cause !== 'overspeed') boom.blast(0.7);
  } else { mark.place(s.at.x, s.at.z, 10, false, g); mark.mesh.visible = false; s.speedNow = Math.max(12, Math.hypot(v.x, v.z)); s.slow = Math.max(9, s.speedNow / 4.2); s.shake = 0.8; s.gearUp = d.reason === 'Off the runway' ? 1 : 0; boom.scrape(s.speedNow / s.slow); }
  if (s.kind === 'blast' || s.kind === 'sea') for (const [i, c] of chutes.entries()) { c.on = true; c.visible = false; c.at = null; c.wait = 0.15 + i * 0.1; }
}

function step(s, dt, state, game) {
  s.t += dt; const t = s.t; ground.at ||= game.terrain.surfaceAt; ground.wet = game.terrain.waterAt;
  if (s.kind === 'air') {
    const tau = 2.3, m = tau * (1 - Math.exp(-t / tau)); s.at.set(s.from.x + s.v.x * m, s.from.y + s.v.y * m - (t > 0.6 ? 2.2 * (t - 0.6) ** 2 : 0), s.from.z + s.v.z * m); s.at.y = Math.max(s.at.y, ground.at(s.at.x, s.at.z) + 3); const q = Math.exp(-t / tau), v = [s.v.x * q, s.v.y * q, s.v.z * q]; [P.frame.x, P.frame.y, P.frame.z] = v;
    if (!s.broken) {
      s.jetRot.multiply(s.tmpQ.setFromEuler(s.tmpE.set(-0.25 * dt, 0.5 * dt * s.side, (0.6 + t * 4) * s.side * dt)));
      spare.set(4.75 * s.side, 0, 9).applyQuaternion(s.jetRot).add(s.at); for (let i = 0; i < 2; i++) trail(spare, v, 1.1, 1.3);
      if (t > 0.75) { s.broken = true; fireball(s.at.x, s.at.y, s.at.z, 0.95, v, { up: 0, count: 46, drag: 1.5, thin: 1.1 }); breakUp(s, v, 30, false); s.shake = 3; boom.blast(1); boom.burn(5);
        for (const [i, c] of chutes.entries()) { c.on = true; c.visible = false; c.wait = 0.25 + i * 0.45; c.at = null; } }
    } else if (t < 4.5 && (s.next -= dt) <= 0) { s.next = 0.05; P.add({ streak: 0.05, x: s.at.x + rnd(-8, 8), y: s.at.y + rnd(-8, 8), z: s.at.z + rnd(-8, 8), vx: v[0] * 0.95, vy: v[1], vz: v[2] * 0.95, drag: 0.9, s0: 5, s1: rnd(13, 22), grow: 0.8, life: rnd(2, 4), heat: rnd(0.7, 1.15), cool: 1.5, alpha: 0.8, ...SOOT }); }
  } else if (s.kind === 'slide') slide(s, dt, state);
  else if (s.kind === 'blast') {
    mark.u.uGlow.value = 2.2 * Math.exp(-t * 1.6) + (0.22 + 0.06 * Math.sin(t * 17)) * Math.min(1, t) * Math.max(0, 1 - t / 25);
    if (t < 22 && (s.next -= dt) <= 0) { s.next = 0.09; fire(s.at.x + rnd(-10, 10) * s.size, ground.y + 3, s.at.z + rnd(-10, 10) * s.size, rnd(1.4, 2.6) * s.size); }
  }
  if (s.kind !== 'slide' && (s.kind !== 'air' || s.broken)) stepPieces(s, dt);
  mark.u.uAge.value += dt; stepChutes(s, dt); s.shake *= Math.exp(-dt * 1.9);
}
function slide(s, dt, state) {
  const g = ground.at, moving = s.speedNow > 0; s.speedNow = Math.max(0, s.speedNow - s.slow * dt); s.at.x += s.dirX * s.speedNow * dt; s.at.z += s.dirZ * s.speedNow * dt; ground.y = g(s.at.x, s.at.z);
  const e = 8, up = (g(s.at.x + s.dirX * e, s.at.z + s.dirZ * e) - g(s.at.x - s.dirX * e, s.at.z - s.dirZ * e)) / (2 * e), rest = ground.y + (s.gearUp ? 2.55 - 1.4 * ease(s.t / 0.7) : 1.12 + Math.max(0, 1.43 * (1 - ease(s.t / 0.35)))), k = 1 - Math.exp(-dt * 5);
  s.at.y = rest; s.roll += (0.045 * s.side - s.roll) * k; s.pitch += (Math.atan(up) + 0.01 - s.pitch) * k; s.yaw = (s.yaw || 0) + s.side * 0.16 * dt * Math.min(1, s.speedNow / 30); s.jetRot.setFromEuler(s.tmpE.set(s.pitch, -(state.headingRad + s.yaw), -s.roll, 'YXZ'));
  state.gear = s.gearUp ? 1 - ease(s.t / 0.7) : 0; P.setGround(ground.y);
  if (ground.wet(s.at.x, s.at.z) && moving) { s.speedNow = 0; splash(s.at.x, s.at.z, 0.5, [0, 0, 0]); mark.place(s.at.x, s.at.z, 60, true, g); s.wet = true; boom.splash(); }
  if (s.wet) { s.sink = (s.sink || 0) + dt; s.at.y = ground.y - 0.35 * s.sink; return; }
  const v = [s.dirX * s.speedNow, 0, s.dirZ * s.speedNow], n = Math.min(5, Math.ceil(s.speedNow / 22));
  for (let i = 0; i < n; i++) { spare.set(rnd(-1, 1) < 0 ? -4.75 : 4.75, -0.9, rnd(2, 10)).applyQuaternion(s.jetRot).add(s.at); const lag = Math.random() * dt; spare.x -= v[0] * lag; spare.z -= v[2] * lag;
    if (i < 3) P.add({ x: spare.x, y: ground.y + 0.3, z: spare.z, vx: v[0] * rnd(0.4, 0.8) + rnd(-7, 7), vy: rnd(1.5, 11), vz: v[2] * rnd(0.4, 0.8) + rnd(-7, 7), drag: 0.6, rise: -9.8, s0: 0.12, s1: 0.06, life: rnd(0.35, 1.1), heat: 1.7, tile: -1, r: 1, g: 0.68, b: 0.3, occ: 0, streak: 0.022, floor: true, lowest: ground.y + 0.15 });
    if (i % 2 === 0 || Math.random() < 0.4) P.add({ x: spare.x, y: ground.y + 1, z: spare.z, vx: v[0] * 0.25 + rnd(-3, 3), vy: rnd(1, 5), vz: v[2] * 0.25 + rnd(-3, 3), drag: 1.1, rise: 0.9, s0: 1.4, s1: rnd(6, 11), grow: 1, life: rnd(2, 4), alpha: 0.42, r: 0.36, g: 0.32, b: 0.27 }); }
  const pod = spare.set(4.75 * s.side, 0.2, 7.5).applyQuaternion(s.jetRot).add(s.at), burning = s.t > 0.8 && s.t < 24;
  if (burning && (s.next -= dt) <= 0) { s.next = s.speedNow > 25 ? 0.02 : 0.12; if (s.speedNow > 25) P.add({ x: pod.x, y: pod.y + 0.5, z: pod.z, vx: v[0] * 0.75 + rnd(-1, 1), vy: rnd(1, 4), vz: v[2] * 0.75 + rnd(-1, 1), drag: 1.6, rise: 3, s0: 0.7, s1: rnd(2.5, 4.5), grow: 0.9, life: rnd(1.2, 2.2), heat: rnd(0.9, 1.3), cool: 1.7, alpha: 0.7, streak: 0.03, ...SOOT }); else fire(pod.x, pod.y + 0.5, pod.z, 0.55); }
  if (s.speedNow === 0 && !s.whoomp) { s.whoomp = s.t; }
  if (s.whoomp && !s.lit && s.t > s.whoomp + 0.7) { s.lit = true; fireball(pod.x, pod.y, pod.z, 0.26, [0, 0, 0], { count: 18 }); mark.place(pod.x, pod.z, 26, false, g); s.shake = 0.7; boom.blast(0.45); boom.burn(8); }
  if (s.lit) mark.u.uGlow.value = 0.9 * Math.exp(-(s.t - s.whoomp - 0.7) * 1.5) + 0.2;
}

/** The two crew members, coming down safely. */
function stepChutes(s, dt) {
  chutes.forEach((c, i) => {
    if (!c.on) return; c.wait -= dt; if (c.wait > 0) return;
    if (!c.at) {
      c.age = 0; c.visible = true; c.at = new T.Vector3(); c.vel = new T.Vector3();
      if (s.kind === 'air') { c.at.copy(pieces[0].pos); const q = Math.exp(-s.t / 2.3); c.vel.set(s.v.x * q, s.v.y + 24 + i * 9, s.v.z * q).add(spare.set(-s.dirZ, 0, s.dirX).multiplyScalar(-s.side * (6 + i * 18))); c.userData.open(0); boom.scrape(0.4); }
      else { const r = -s.side * (42 + i * 26); c.at.set(s.from.x - s.dirZ * r - s.dirX * 34, ground.y + 78 - i * 15, s.from.z + s.dirX * r - s.dirZ * 34); c.vel.set(0, -5, 0); c.userData.open(1); }
    }
    c.age += dt;
    if (s.kind === 'air') { const open = ease((c.age - 0.9) / 0.8), q = Math.exp(-s.t / 2.3); c.userData.open(c.age > 0.9 ? open : 0); c.vel.x = s.v.x * q + -s.dirZ * -s.side * (8 + i * 18) * Math.exp(-c.age * 0.5); c.vel.z = s.v.z * q + s.dirX * -s.side * (8 + i * 18) * Math.exp(-c.age * 0.5); c.vel.y += (-7 - c.vel.y) * (1 - Math.exp(-dt * (0.5 + open)));
      if (c.age < 0.5) P.add({ x: c.at.x, y: c.at.y - 1.5, z: c.at.z, vx: c.vel.x * 0.9, vy: c.vel.y - 25, vz: c.vel.z * 0.9, drag: 1.5, s0: 0.5, s1: 3, life: 1.2, heat: 1.3, cool: 5, ...WHITE }); }
    c.at.addScaledVector(c.vel, dt); if (s.kind === 'air') c.at.y = Math.max(c.at.y, ground.at(c.at.x, c.at.z) + 1); if (s.kind !== 'air') { c.at.x += 2.5 * dt; const f = ground.at(c.at.x, c.at.z) + 1; if (c.at.y < f) c.at.y = f; }
    c.rotation.set(Math.sin(c.age * 1.3 + i) * 0.13, i, Math.cos(c.age * 1.1 + i) * 0.13);
  });
}

/** Films the crash from outside: pulls back from where the player was, then watches it unfold. */
function film(c, state, dt) {
  const s = show; if (!s) return; const t = s.t, g = ground.at, rx = -s.dirZ * s.side, rz = s.dirX * s.side, k = s.size, tall = c.aspect < 1 ? 1.35 : 1;
  const [back, side, up, lookUp] = s.kind === 'blast' ? [108 * k, 100 * k, 26 * k, 28 + 18 * ease(t / 4)] : s.kind === 'sea' ? [105, 90, 22, 26] : s.kind === 'air' ? [0, 0, 20, 4 + 14 * ease((t - 2) / 4)] : [20, 42, 7.5, 3];
  const f = s.film ||= { d: s.cut ? 1 : 0 }; f.d = s.cut ? 1 : ease(t / 0.9); if (s.kind === 'air') { f.w ??= 0; f.w += ((s.broken ? 1 : 0) - f.w) * (1 - Math.exp(-dt * 3)); }
  const w = f.w ?? 1, b = s.kind === 'air' ? 40 + 20 * w : back, sd = s.kind === 'air' ? 48 + 92 * w : side, x = s.at.x, z = s.at.z;
  const goal = spare.set(x + (-s.dirX * b + rx * sd) * tall, (s.kind === 'air' ? s.at.y : ground.y) + up * tall, z + (-s.dirZ * b + rz * sd) * tall);
  if (s.kind !== 'air') for (let i = 1; i <= 6; i++) { const q = i / 6, need = g(x + (goal.x - x) * q, z + (goal.z - z) * q) + 7; if (ground.y + (goal.y - ground.y) * q < need) goal.y = ground.y + (need - ground.y) / q; }   // never behind a hill
  // Start from the player's own camera, carried along with the wreck so that the move is smooth at any speed.
  const sx = s.camera.x - s.from.x + x, sy = s.camera.y - s.from.y + s.at.y, sz = s.camera.z - s.from.z + z; c.position.set(sx + (goal.x - sx) * f.d - state.x, sy + (goal.y - sy) * f.d, sz + (goal.z - sz) * f.d - state.z);
  c.position.y = Math.max(c.position.y, g(c.position.x + state.x, c.position.z + state.z) + 2.5);
  c.lookAt(x - state.x, (s.kind === 'air' || s.kind === 'slide' ? s.at.y : ground.y) + lookUp, z - state.z); const q = still ? 0 : s.shake * 0.011;
  if (q > 0.0003) { c.rotateX(Math.sin(t * 61) * q); c.rotateY(Math.sin(t * 47 + 1) * q); c.rotateZ(Math.sin(t * 38 + 2) * q * 0.7); } c.fov = 50; c.near = 3;
}

function clear(game) {
  if (show && game.view === 'crash') game.setView(game.views[show.view] ? show.view : 'chase');
  show = null; P.clear(); mark.mesh.visible = false; shards.mesh.visible = false; boom.stop(); for (const p of pieces) p.live = p.group.visible = false; for (const c of chutes) { c.on = false; c.visible = false; } document.body.classList.remove('crashing');
}

export default {
  id: 'effects',
  init(game) {
    T = game.THREE; spare = new T.Vector3(); spare2 = new T.Vector3(); ground = { y: 0, at: game.terrain.surfaceAt }; P = createParticles(T); mark = createMark(T); wrecks = { 'sr-71': cutJet(T, game.jet) }; pieces = wrecks['sr-71']; shards = makeShards(T); chutes = [makeParachute(T), makeParachute(T)]; boom = createBoom(() => game.sound);
    game.scene.add(P.mesh, mark.mesh, shards.mesh, ...pieces.map(p => p.group), ...chutes);
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('./effects.css', import.meta.url).href; document.head.append(css);
    game.views.crash = (c, s, dt) => film(c, s, dt);
    /** True while the crash is still playing, so the retry screen should wait. The clock limit means it can never wait for ever. */
    game.crashing = () => !!show && !show.over && performance.now() - show.wall < 15000;
    game.on('crash', d => crash(game.state, game, d || {}));
    game.on('missile-gone', e => { const m = e.missile; if (m.y > 300) { warhead(m.x, m.y, m.z, 1.5); boom.blast(Math.min(0.45, 700 / Math.max(700, m.closest)), 0.25); } });
    const skip = () => { if (show && show.t > 1.5) show.over = true; }; addEventListener('pointerdown', skip); addEventListener('keydown', skip);   // a tap goes straight to "try again"
  },
  reset(state, game) { clear(game); },
  update(dt, state, game) {
    const now = performance.now(), real = Math.min(0.05, (now - last) / 1000); last = now;
    // The fire keeps burning behind the retry screen, although the game itself is paused there.
    const d = Math.min(0.1, dt || (show?.over ? real : 0));
    if (d) { P.step(d); if (show) { step(show, d, state, game); if (show.t > show.last) show.over = true; } }
    if (show) {
      if (!game.crashing()) show.over = true;
      if (show.over) document.body.classList.remove('crashing');
      const s = show, whole = s.kind === 'slide' || s.kind === 'air' && !s.broken, jet = game.jet.root; jet.visible = whole && game.view !== 'cockpit' && game.view !== 'belly'; state.throttle = state.afterburnerLevel = 0; state.afterburner = false;
      if (whole) { jet.position.set(s.at.x - state.x, s.at.y, s.at.z - state.z); jet.quaternion.copy(s.jetRot); }
      const sh = game.jet.shadow; sh.visible = s.kind === 'slide'; if (sh.visible) { sh.position.set(s.at.x - state.x, ground.y + 0.12, s.at.z - state.z); sh.rotation.y = -(state.headingRad + (s.yaw || 0)); sh.material.opacity = 0.6; }
      drawPieces(s, state); mark.draw(state); for (const c of chutes) if (c.visible) c.position.set(c.at.x - state.x, c.at.y, c.at.z - state.z);
    }
    P.draw(state, game.camera);
  },
};
