// The real airfields: runways where they truly are, Salt Lake City's taxiways and parking areas, and the city's larger buildings.
import { paintRunway } from '../js/airfield.js';
import { shadowPaint, addTwin } from '../js/shade.js';

const flat = (m, o) => Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -o, polygonOffsetUnits: -o * 20 });
const random = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** One airfield's runways, with edge lights. Positions are relative to the airfield's centre. */
export function buildField(THREE, f, i) {
  const g = new THREE.Group(), rnd = random(7 + i * 31), M = new THREE.Matrix4(); g.position.set(f.x, 0, f.z);
  for (const r of f.runways) {
    const [ax, az] = r.from, [bx, bz] = r.to, len = Math.hypot(bx - ax, bz - az), turn = Math.atan2(-(ax - bx), -(az - bz)), cx = (ax + bx) / 2 - f.x, cz = (az + bz) / 2 - f.z;
    const plane = (w, l, mat, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l, 1, Math.max(1, l / 200 | 0)).rotateX(-Math.PI / 2), flat(mat, o)); m.position.set(cx, f.y + 0.02 * o, cz); m.rotation.y = turn; m.renderOrder = 12 + o; m.receiveShadow = true; g.add(m); };
    plane(r.width + 16, len + 120, new THREE.MeshStandardMaterial({ color: 0x4a4b4b, roughness: 0.95 }), 2);
    plane(r.width, len, new THREE.MeshStandardMaterial({ map: paintRunway(THREE, { length: len, width: r.width, ends: r.ends, rnd }), roughness: 0.9 }), 3);
    const n = (Math.floor(len / 60) + 1) * 2, lights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0xffe9b0 }), n), ux = (bx - ax) / len, uz = (bz - az) / len, side = r.width / 2 + 2;
    for (let k = 0; k < n; k++) { const s = Math.floor(k / 2) * 60 - len / 2, q = k % 2 ? side : -side; M.makeTranslation(cx + ux * s - uz * q, f.y + 0.4, cz + uz * s + ux * q); lights.setMatrixAt(k, M); }
    lights.frustumCulled = false; g.add(lights);
  }
  return g;
}

/** Taxiways and parking areas, from their real outlines. */
export function buildPaving(THREE, polygons, y) {
  const ring = r => { const p = []; for (let i = 0; i < r.length; i += 2) p.push(new THREE.Vector2(r[i], -r[i + 1])); return p; };
  const shapes = polygons.map(([outer, ...holes]) => { const s = new THREE.Shape(ring(outer)); s.holes = holes.map(h => new THREE.Path(ring(h))); return s; });
  const m = new THREE.Mesh(new THREE.ShapeGeometry(shapes, 1).rotateX(-Math.PI / 2), flat(new THREE.MeshStandardMaterial({ color: 0x7d7c78, roughness: 0.95 }), 1)); m.position.y = y + 0.02; m.renderOrder = 13; return m;
}

/** Airliners parked at the real gates: [x, z, heading in degrees] each. */
export function buildAirliners(THREE, gates, y) {
  const parts = [], add = (g, hex, x, yy, z) => { const c = new THREE.Color(hex), n = (g = g.index ? g.toNonIndexed() : g).translate(x, yy, z).attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat(), 3)); parts.push(g); };
  const slab = pts => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(...p))); return new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false }); };
  add(new THREE.CylinderGeometry(1.95, 1.95, 27, 10).rotateX(Math.PI / 2), 0xf1f2f0, 0, 3.7, 0); add(new THREE.SphereGeometry(1.95, 10, 5).scale(1, 1, 1.7), 0xf1f2f0, 0, 3.7, -13.5); add(new THREE.CylinderGeometry(0.4, 1.95, 8, 10).rotateX(Math.PI / 2), 0xf1f2f0, 0, 4.1, 17.5);
  add(slab([[0, 5], [17.5, -5], [17.5, -7], [0, -3.5], [-17.5, -7], [-17.5, -5]]).rotateX(-Math.PI / 2), 0xb9bdc1, 0, 3, 0); add(slab([[0, 2], [6.5, -2], [6.5, -3.4], [0, -2], [-6.5, -3.4], [-6.5, -2]]).rotateX(-Math.PI / 2), 0xb9bdc1, 0, 4.7, 17);
  add(slab([[0, 0], [5.5, 0], [6.6, 7], [4.2, 7]]).rotateY(-Math.PI / 2), 0x1d3461, 0.17, 5, 14.5); for (const q of [-5.8, 5.8]) add(new THREE.CylinderGeometry(1.05, 0.85, 4, 8).rotateX(-Math.PI / 2), 0x2a3c5c, q, 2, -2.5);
  add(new THREE.BoxGeometry(3, 0.55, 0.9), 0x1b2028, 0, 4.7, -14.6); for (const [x, z] of [[0, -11], [-3, 2], [3, 2]]) add(new THREE.BoxGeometry(0.6, 2, 1), 0x222222, x, 0.9, z);
  const geo = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) geo.setAttribute(k, new THREE.Float32BufferAttribute(parts.flatMap(p => Array.from(p.attributes[k].array)), 3));
  const m = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }), gates.length), M = new THREE.Matrix4(); gates.forEach(([x, z, deg], i) => m.setMatrixAt(i, M.makeRotationY(-deg * Math.PI / 180).setPosition(x, y, z))); m.computeBoundingSphere(); const g = new THREE.Group(); g.add(m, addTwin(THREE, m, shadowPaint(THREE, { reach: 3500 }))); return g;
}

/** Boxes for the real buildings: [x, z, width, depth, turn in degrees, height] each, joined into one shape. */
export function buildCity(THREE, list, groundAt, marks) {
  const pos = [], uv = [], col = [], nor = [], foot = [], walls = [], roofs = [], rnd = random(11), c = new THREE.Color();
  const TINTS = [0x9aa3ab, 0xb7ab9b, 0x8c8f93, 0xc2bdb3, 0x7d8a96, 0xa08a78];
  let g0 = 0; const quad = (out, p, n, t, tint) => { const o = pos.length / 3; for (let i = 0; i < 4; i++) { pos.push(...p[i]); nor.push(...n); uv.push(...t[i]); col.push(tint.r, tint.g, tint.b); foot.push(g0); } out.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (let i = 0; i < list.length; i += 6) {
    const [x, z, w, d, deg, h] = list.slice(i, i + 6), a = deg * Math.PI / 180, ux = Math.cos(a), uz = -Math.sin(a), vx = -uz, vz = ux, g = groundAt(x, z), y0 = g - 4, y1 = g + h; g0 = g;
    const at = (p, q, y) => [x + ux * w / 2 * p + vx * d / 2 * q, y, z + uz * w / 2 * p + vz * d / 2 * q], tall = h > 24; c.setHex(tall ? TINTS[rnd() * TINTS.length | 0] : 0xb9b6ae).multiplyScalar(0.75 + rnd() * 0.4);
    const corners = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
    for (let k = 0; k < 4; k++) { const [p, q] = corners[k], [r, s] = corners[(k + 1) % 4], len = k % 2 ? d : w, n = k === 0 ? [vx, 0, vz] : k === 1 ? [ux, 0, uz] : k === 2 ? [-vx, 0, -vz] : [-ux, 0, -uz], U = Math.max(1, Math.round(len / 28)), S = (h + 4) / 28;
      quad(walls, [at(p, q, y0), at(r, s, y0), at(r, s, y1), at(p, q, y1)], n, [[0, 0], [U, 0], [U, S], [0, S]], c); }
    quad(roofs, [at(-1, 1, y1), at(1, 1, y1), at(1, -1, y1), at(-1, -1, y1)], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], c.lerp(new THREE.Color(0xd8d6d0), 0.45));
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('aFoot', new THREE.Float32BufferAttribute(foot, 1)); geo.setIndex([...walls, ...roofs]); geo.addGroup(0, walls.length, 0); geo.addGroup(walls.length, roofs.length, 1);
  const cv = document.createElement('canvas'); cv.width = cv.height = 128; const k = cv.getContext('2d'); k.fillStyle = '#fff'; k.fillRect(0, 0, 128, 128); // eight floors by eight windows, 28 m square
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 60 + rnd() * 60 | 0; k.fillStyle = `rgb(${v},${v + 14},${v + 28})`; k.fillRect(x * 16 + 3, y * 16 + 4, 10, 8); }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 8;
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, [new THREE.MeshStandardMaterial({ map: tx, vertexColors: true, roughness: 0.55, metalness: 0.15 }), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 })]));
  g.add(addTwin(THREE, new THREE.Mesh(geo), shadowPaint(THREE, { attribute: true, reach: 9000 })));
  // Two shapes everyone knows: the capitol's dome and the temple's spires.
  const stone = new THREE.MeshStandardMaterial({ color: 0xd9d4c8, roughness: 0.8 }), add = (geometry, x, y, z, sx, sy, sz, mat = stone) => { const m = new THREE.Mesh(geometry, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); };
  const drum = new THREE.CylinderGeometry(1, 1, 1, 24).translate(0, 0.5, 0), dome = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), spire = new THREE.ConeGeometry(1, 1, 8).translate(0, 0.5, 0), box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  if (marks.capitol) { const [x, z] = marks.capitol, y = groundAt(x, z); add(drum, x, y + 22, z, 15, 27, 15); add(dome, x, y + 49, z, 15, 19, 15, new THREE.MeshStandardMaterial({ color: 0x8f8d80, roughness: 0.5, metalness: 0.4 })); add(drum, x, y + 66, z, 3, 12, 3); add(spire, x, y + 78, z, 2.5, 9, 2.5); }
  if (marks.temple) { const [x, z] = marks.temple, y = groundAt(x, z); for (const e of [-1, 1]) for (const q of [-1, 0, 1]) { const top = (e > 0 ? 40 : 36) - Math.abs(q) * 5; add(box, x + e * 25, y, z + q * 13, 8, top, 8); add(spire, x + e * 25, y + top, z + q * 13, 4.5, 23, 4.5); } }
  return g;
}
