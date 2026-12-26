// Houses and trees around the airport, where they really stand (data/homes.bin). They come and go in tiles as the jet moves.
import { shadowPaint, addTwin } from '../js/shade.js';
const TILE = 750, SHADES = 1500, BLOCKS = 5200, HOMES = 3000, TREES = 1900, TOP = 2600;   // metres: how far larger buildings, houses and trees are drawn, and how high the jet can be. Beyond that the painted ground carries it. SHADES: how far away houses and trees still have a shadow.

/** Splits the columns written by pack.py, and lists what stands in each tile. */
export function readHomes(raw, n, t, unit = 0.5) {
  const v = new DataView(raw.buffer, raw.byteOffset, raw.byteLength), b = 4 * n + 4 * t, half = (at, i) => v.getInt16(at + i * 2, true) * unit, byte = (k, i) => raw[b + k * n + i];
  const home = i => ({ x: half(0, i), z: half(2 * n, i), w: byte(0, i) / 2, d: byte(1, i) / 2, turn: byte(2, i) * Math.PI / 256, h: byte(3, i) / 4, r: byte(4, i), g: byte(5, i), b: byte(6, i) }), tree = i => ({ x: half(4 * n, i), z: half(4 * n + 2 * t, i) });
  const lists = (count, get) => { const m = new Map(); for (let i = 0; i < count; i++) { const p = get(i), k = key(p.x, p.z), r = m.get(k); if (r) r.push(i); else m.set(k, [i]); } return m; };
  return { home, tree, homes: lists(n, home), trees: lists(t, tree) };
}
const key = (x, z) => Math.floor(x / TILE) + ',' + Math.floor(z / TILE);

/** middle: for a set that is not round the airport, { x, z, half, unit }: its middle, its reach, and metres per step. */
export function createStreets(THREE, raw, homeCount, treeCount, groundAt, middle = { x: 0, z: 0, half: 9000, unit: 0.5 }) {
  const data = readHomes(raw, homeCount, treeCount, middle.unit), here = (x, z) => groundAt(x + middle.x, z + middle.z), group = new THREE.Group(), tiles = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), C = new THREE.Color();
  // One house, 1 x 1 x 1, with a pitched roof; and a flat-topped block. Walls are lighter than the roof colour that each one is given.
  const build = (faces) => { const pos = [], nor = [], col = []; for (const [pts, shade] of faces) { const a = new THREE.Vector3(...pts[0]), n = new THREE.Vector3(...pts[1]).sub(a).cross(new THREE.Vector3(...pts[2]).sub(a)).normalize(); for (let i = 1; i < pts.length - 1; i++) for (const p of [pts[0], pts[i], pts[i + 1]]) { pos.push(...p); nor.push(n.x, n.y, n.z); col.push(...shade); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; };
  const a = 0.5, e = 0.62, wall = [1.75, 1.65, 1.5], side = [1.45, 1.38, 1.28], roof = [1, 1, 1];
  const walls = (t, y) => [[[[-a, -0.6, a], [a, -0.6, a], [a, y, a], [-a, y, a]], t], [[[a, -0.6, -a], [-a, -0.6, -a], [-a, y, -a], [a, y, -a]], t]], ends = y => [[[a, -0.6, a], [a, -0.6, -a], [a, y, -a], [a, y, a]], [[-a, -0.6, -a], [-a, -0.6, a], [-a, y, a], [-a, y, -a]]];
  const pitched = build([...walls(wall, e), [[...ends(e)[0].slice(0, 3), [a, 1, 0], ends(e)[0][3]], side], [[...ends(e)[1].slice(0, 3), [-a, 1, 0], ends(e)[1][3]], side], [[[-0.53, e - 0.03, 0.55], [0.53, e - 0.03, 0.55], [0.53, 1, 0], [-0.53, 1, 0]], roof], [[[0.53, e - 0.03, -0.55], [-0.53, e - 0.03, -0.55], [-0.53, 1, 0], [0.53, 1, 0]], roof]]);
  const block = build([...walls([0.8, 0.8, 0.8], 1), ...ends(1).map(f => [f, [0.72, 0.72, 0.74]]), [[[-a, 1, a], [a, 1, a], [a, 1, -a], [-a, 1, -a]], roof]]);
  const crown = new THREE.SphereGeometry(1, 5, 3).translate(0, 1.15, 0), homeLook = new THREE.MeshLambertMaterial({ vertexColors: true }), treeLook = new THREE.MeshLambertMaterial({ flatShading: false });
  const flat = o => o.w * o.d > 420, put = (list, geometry, look, place) => { if (!list.length) return null; const m = new THREE.InstancedMesh(geometry, look, list.length); list.forEach((o, i) => { place(o, i); m.setMatrixAt(i, M); m.setColorAt(i, C); }); m.computeBoundingSphere(); m.matrixAutoUpdate = false; group.add(m); return m; };
  const house = o => { Q.setFromAxisAngle(UP, o.turn); const h = Math.max(3.2, o.h * (flat(o) ? 1 : 1.15)); M.compose(P.set(o.x, here(o.x, o.z), o.z), Q, S.set(o.w, h, o.d)); const l = v => (v / 255) ** 2.2 * 0.8; C.setRGB(l(o.r), l(o.g), l(o.b)); };
  const leaf = (o, i) => { const k = ((i * 7919 + Math.round(o.x * 13)) % 97) / 97, s = 2.1 + k * k * 3.2; Q.setFromAxisAngle(UP, k * 6); M.compose(P.set(o.x, here(o.x, o.z) - 0.4, o.z), Q, S.set(s, s * (1 + k * 0.35), s)); const m = ((i * 31) % 17) / 17; C.setRGB(0.055 + m * 0.10, 0.105 + m * 0.075 + k * 0.03, 0.035 + k * 0.02); };
  const dim = shadowPaint(THREE, { reach: SHADES }), shade = m => { if (m && !m.userData.shade) { const t = m.userData.shade = addTwin(THREE, m, dim); group.add(t); } };
  const span = (list, get) => (list || []).map(get);
  const want = [['blocks', BLOCKS, k => put(span(data.homes.get(k), data.home).filter(flat), block, homeLook, house)], ['homes', HOMES, k => put(span(data.homes.get(k), data.home).filter(o => !flat(o)), pitched, homeLook, house)], ['trees', TREES, k => put(span(data.trees.get(k), data.tree), crown, treeLook, leaf)]];
  /** Makes the next thing a tile lacks. False when it has everything. */
  function fill(t, k) { for (const [name, reach, make] of want) if (t.near < reach && t[name] === undefined) { t[name] = make(k); return true; } return false; }
  const drop = m => { if (m) { group.remove(m); if (m.userData.shade) group.remove(m.userData.shade); m.dispose(); } };
  function update({ x, z, aglFt }, all) {
    const state = { x: x - middle.x, z: z - middle.z }, high = aglFt * 0.3048 > TOP || Math.max(Math.abs(state.x), Math.abs(state.z)) > middle.half + BLOCKS; group.visible = !high; if (high) return;
    const ci = Math.floor(state.x / TILE), cj = Math.floor(state.z / TILE), R = Math.ceil(BLOCKS / TILE);
    for (let i = ci - R; i <= ci + R; i++) for (let j = cj - R; j <= cj + R; j++) { const k = i + ',' + j; if (!tiles.has(k) && (data.homes.has(k) || data.trees.has(k))) tiles.set(k, { i, j, near: 1e9 }); }
    const todo = [];
    for (const [k, t] of tiles) {
      const dx = Math.max(t.i * TILE - state.x, 0, state.x - (t.i + 1) * TILE), dz = Math.max(t.j * TILE - state.z, 0, state.z - (t.j + 1) * TILE); t.near = Math.hypot(dx, dz);
      if (t.near > BLOCKS * 1.4) { for (const [name] of want) drop(t[name]); tiles.delete(k); continue; }
      let lacks = false; for (const [name, reach] of want) { if (t[name]) { t[name].visible = t.near < reach; const low = t.near < SHADES; if (low) shade(t[name]); if (t[name].userData.shade) t[name].userData.shade.visible = low; } else if (t[name] === undefined && t.near < reach) lacks = true; } if (lacks) todo.push([t.near, k, t]);
    }
    todo.sort((p, q) => p[0] - q[0]); let left = all ? 1e9 : 3; for (const [, k, t] of todo) { while (left > 0 && fill(t, k)) left--; if (left <= 0) break; }   // a few small jobs a frame, nearest first
  }
  group.position.set(middle.x, 0, middle.z);
  return { group, update, clear() { for (const [k, t] of tiles) { for (const [name] of want) drop(t[name]); tiles.delete(k); } } };
}
