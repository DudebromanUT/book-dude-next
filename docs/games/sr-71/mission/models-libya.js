// The three places in Libya, as they might have looked the morning after: burned aircraft, broken roofs, and craters that hit nothing.
import { kit } from './models.js';
const random = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function colors(T) {
  const { mat, shade } = kit;
  return { sand: mat(T, 0xb79c6c), tar: mat(T, 0x55534e), con: mat(T, 0xb9b2a0), white: mat(T, 0xf2f2ee), roof: mat(T, 0xd8cfb8), block: mat(T, 0xc7b48c), jet: mat(T, 0xd9dcda, { roughness: 0.5 }), burnt: mat(T, 0x17130f), char: mat(T, 0x33291f), dug: mat(T, 0xd9c595), dark: shade(T), road: mat(T, 0x7a6d55) };
}
/** A ragged flat patch: a burn mark or thrown-out sand. */
function patch(T, g, m, r, x, z, y, rnd) {
  const s = new T.Shape(), n = 22; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = r * (0.62 + rnd() * 0.5); i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0); }
  const p = new T.Mesh(new T.ShapeGeometry(s), kit.lift(m, y)); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); g.add(p);
}
function crater(T, g, c, r, x, z, rnd) { patch(T, g, c.dug, r * 2.1, x, z, 2.4, rnd); patch(T, g, c.char, r * 1.15, x, z, 2.8, rnd); patch(T, g, c.burnt, r * 0.7, x + r * 0.12, z - r * 0.1, 3.2, rnd); }

/** One parked plane. size 1 is a fighter about 17 m long; `wreck` breaks and burns it. */
function plane(T, g, c, x, z, ry, size, wreck, rnd) {
  if (wreck) { patch(T, g, c.burnt, 13 * size, x, z, 2.6, rnd); patch(T, g, c.char, 7 * size, x + 9 * size, z + 5 * size, 2.9, rnd); }
  const make = (m, y) => {
    const b = new T.Group(), k = size;
    if (!wreck) kit.tube(T, b, m, 1.1 * k, 1.1 * k, 12 * k, 0, y, 0, 8); else kit.tube(T, b, m, 1.1 * k, 1 * k, 5 * k, 0.8 * k, y * 0.6, 3.5 * k, 8).rotation.z = 0.5;
    if (!wreck) kit.tube(T, b, m, 0.1 * k, 1.1 * k, 4 * k, 0, y, -8 * k, 8);
    for (const s of wreck ? [1] : [-1, 1]) { kit.plate(T, b, m, [[s * 0.8 * k, -2.5 * k], [s * 7.5 * k, 2.6 * k], [s * 7.5 * k, 4.4 * k], [s * 0.8 * k, 2.6 * k]], y, 0.2 * k); kit.plate(T, b, m, [[s * 0.6 * k, 4.6 * k], [s * 3.2 * k, 6.6 * k], [s * 3.2 * k, 7.8 * k], [s * 0.6 * k, 6.8 * k]], y, 0.2 * k); }
    b.position.set(x, 0, z); b.rotation.y = ry; g.add(b); return b;
  };
  make(wreck ? c.char : c.jet, 2.2 * size + 2);
  if (!wreck) { const s = make(c.dark, 0); s.scale.y = 0.01; s.position.set(x + 2.6 * size, 2.6, z - 1.6 * size); }
}
function runway(T, g, c, x, len) {
  kit.pad(T, g, c.tar, 60, len, x, 0, 1.6); for (let i = 0; i < 36; i++) kit.pad(T, g, c.white, 1.6, 34, x, -len / 2 + 80 + i * (len - 160) / 35, 1.9);
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) kit.pad(T, g, c.white, 4, 40, x - 20 + i * 8, e * (len / 2 - 40), 1.9);
}
/** A building with walls, a shadow, and if hit, a hole burned through the roof. */
function building(T, g, c, w, h, d, x, z, hit, rnd) {
  kit.box(T, g, c.block, w, h, d, x, h / 2, z); kit.box(T, g, c.roof, w + 1, 0.8, d + 1, x, h + 0.4, z); kit.shadow(T, g, c.dark, w, d, h, x, z);
  if (!hit) return; const r = Math.min(w, d) * 0.4;
  patch(T, g, c.dug, r * 2.4, x - w * 0.3, z + d * 0.55, 2.3, rnd); patch(T, g, c.char, r * 1.25, x, z, h + 1.4, rnd); patch(T, g, c.burnt, r * 0.85, x, z, h + 1.8, rnd);
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.3, q = r * (1.6 + rnd() * 1.6); kit.box(T, g, i % 2 ? c.roof : c.char, 2 + rnd() * 5, 1.6, 2 + rnd() * 5, x + Math.cos(a) * q, 2.4, z + Math.sin(a) * q, rnd() * 3); }
}

function benina(T) {
  const g = new T.Group(), c = colors(T), rnd = random(86);
  kit.pad(T, g, c.sand, 3400, 3400, 0, 0, 0.5); runway(T, g, c, -260, 3000); kit.pad(T, g, c.con, 24, 2700, -110, 0, 1.6); for (const z of [-1300, -250, 420, 1300]) kit.pad(T, g, c.con, 170, 24, -180, z, 1.6);
  kit.pad(T, g, c.con, 300, 620, 90, -40, 1.7); kit.pad(T, g, c.road, 14, 1500, 420, 0, 1.4);
  const wrecks = new Set([1, 2, 5, 9, 11]); for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) { const n = r * 7 + i; if (n === 6 || n === 12) continue; plane(T, g, c, 10 + r * 100, -270 + i * 78, r ? Math.PI / 2 : -Math.PI / 2, 1.5, wrecks.has(n), rnd); }
  for (let i = 0; i < 4; i++) building(T, g, c, 62, 14, 74, 305, -270 + i * 145, i === 1, rnd);
  for (const [x, z, r] of [[190, -190, 8], [-60, 60, 9], [215, 150, 7], [-190, -150, 8], [380, -60, 7]]) crater(T, g, c, r, x, z, rnd);
  return g;
}
function tripoli(T) {
  const g = new T.Group(), c = colors(T), rnd = random(415);
  kit.pad(T, g, c.sand, 3400, 3400, 0, 0, 0.5); runway(T, g, c, -330, 3200); kit.pad(T, g, c.con, 30, 2900, -120, 0, 1.6); for (const z of [-1400, -300, 500, 1400]) kit.pad(T, g, c.con, 210, 30, -220, z, 1.6);
  kit.pad(T, g, c.con, 360, 860, 130, -60, 1.7);
  for (let i = 0; i < 6; i++) plane(T, g, c, 60 + (i % 2) * 130, -390 + i * 130, -Math.PI / 2, 3.3, i === 1 || i === 2 || i === 4, rnd);
  for (let i = 0; i < 4; i++) building(T, g, c, 90, 20, 110, 430, -400 + i * 200, i === 2, rnd); kit.box(T, g, c.con, 10, 30, 10, 330, 15, 330);
  for (const [x, z, r] of [[290, -240, 10], [-40, -60, 11], [-60, -330, 9], [330, 130, 9]]) crater(T, g, c, r, x, z, rnd);
  return g;
}
function sidibilal(T) {
  const g = new T.Group(), c = colors(T), rnd = random(1986);
  kit.pad(T, g, c.sand, 3400, 3400, 0, 0, 0.5); kit.pad(T, g, c.road, 14, 3000, -250, 0, 1.4); kit.pad(T, g, c.road, 620, 12, 40, 20, 1.5); kit.pad(T, g, c.con, 130, 90, 150, -30, 1.7);
  const hit = new Set([2, 5, 6, 11]); for (let i = 0; i < 14; i++) building(T, g, c, 46, 8, 18, -170 + (i % 5) * 78, -215 + Math.floor(i / 5) * 62, hit.has(i), rnd);
  for (let i = 0; i < 5; i++) building(T, g, c, 26, 10, 60, -160 + i * 76, 130, i === 3, rnd);
  for (const [x, z, r] of [[-215, 70, 9], [250, 90, 8], [235, -190, 10], [20, 235, 9], [-120, 225, 7]]) crater(T, g, c, r, x, z, rnd);
  for (const [x, z, w, d] of [[-10, -280, 560, 3], [-10, 280, 560, 3], [-290, 0, 3, 560], [270, 0, 3, 560]]) kit.box(T, g, c.con, w, 4, d, x, 3, z);
  return g;
}
export const LIBYA_PLACES = { benina, tripoli, sidibilal };
