import { shadowPaint, addTwin } from './shade.js';
/** Paints one runway, top edge = its first end. Used for home base and for the real airfields. */
export function paintRunway(THREE, { length: LENGTH, width: WIDTH, ends, rnd }) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 4096; const c = cv.getContext('2d'); c.scale(2, 1);
  const X = x => (x / 60 + 0.5) * 256, S = m => m / LENGTH * 4096;
  c.fillStyle = '#57585a'; c.fillRect(0, 0, 256, 4096);
  for (let i = 0; i < 2600; i++) { const v = 70 + rnd() * 40 | 0; c.fillStyle = `rgba(${v},${v},${v},.16)`; c.fillRect(rnd() * 256, rnd() * 4096, 6 + rnd() * 40, 4 + rnd() * 30); }
  // poured in slabs, with tar in the joints, then years of thin, fading tyre streaks where the wheels touch down
  c.fillStyle = 'rgba(24,24,26,.5)'; for (let x = -22.5; x <= 22.5; x += 7.5) c.fillRect(X(x), 0, 0.6, 4096); for (let y = 0; y < 4096; y += 9) { c.fillStyle = `rgba(24,24,26,${0.2 + rnd() * 0.25})`; c.fillRect(0, y, 256, 1); }
  for (let i = 0; i < 520; i++) { const e = rnd() < 0.5 ? 1 : -1, l = S(50 + rnd() * 210), y = 2048 + e * (2048 - S(270 + rnd() * 620)), lean = (rnd() - 0.5) * (rnd() - 0.5) * 9, x = X((rnd() < 0.5 ? -2.7 : 2.7) + (rnd() + rnd() + rnd() - 1.5) * 2.6), k = c.createLinearGradient(0, y, 0, y + l); k.addColorStop(0, 'rgba(14,14,15,0)'); k.addColorStop(0.12, `rgba(14,14,15,${0.10 + rnd() * 0.16})`); k.addColorStop(1, 'rgba(14,14,15,0)'); c.strokeStyle = k; c.lineWidth = 0.7 + rnd() * 0.8; c.beginPath(); c.moveTo(x, y); c.lineTo(x + lean, y + l); c.stroke(); }
  c.fillStyle = '#e4e4e0'; for (const x of [-28, 27]) c.fillRect(X(x), 0, 4, 4096);
  for (let m = 330; m < LENGTH - 330; m += 60) c.fillRect(X(-0.45), S(m), 4, S(36));
  for (const end of [0, 1]) { c.save(); if (end) { c.translate(256, 4096); c.rotate(Math.PI); }
    for (let i = 0; i < 8; i++) for (const q of [-1, 1]) c.fillRect(X(q * (3.4 + i * 2.9) - 0.9), S(8), 8, S(42));
    for (const q of [-1, 1]) c.fillRect(X(q * 11 - 4), S(320), 34, S(45));
    c.save(); c.translate(128, S(100)); c.scale(1, 1); c.font = '700 74px Arial, sans-serif'; c.textAlign = 'center'; c.rotate(Math.PI); c.scale(1, 0.5); const name = ends[end], side = name.slice(2); c.fillText(name.slice(0, 2), 0, side ? -34 : 26); if (side) c.fillText(side, 0, 92); c.restore(); c.restore(); }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 16;
  return tx;
}

// Home base: a made-up forward airfield with a north-south runway centred on (0, 0).
export function createAirfield(THREE, terrain) {
  const g = new THREE.Group(), Y = 30, LENGTH = 3600, WIDTH = 60;
  const flat = (m, o) => Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -o, polygonOffsetUnits: -o * 20 });
  let seed = 3; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const tx = paintRunway(THREE, { length: LENGTH, width: WIDTH, ends: ['18', '36'], rnd });
  const plane = (w, l, x, z, mat, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, l, 1, Math.max(1, l / 200 | 0)).rotateX(-Math.PI / 2), flat(mat, o)); m.position.set(x, Y + 0.02 * o, z); m.renderOrder = 12 + o; g.add(m); return m; };
  const conc = () => new THREE.MeshStandardMaterial({ color: 0x7d7e7c, roughness: 0.95 });
  plane(26, 3300, 260, 0, conc(), 1); for (const z of [-1640, 0, 1640]) plane(260, 26, 145, z, conc(), 1);
  plane(420, 900, 480, 250, conc(), 1);
  plane(WIDTH + 14, LENGTH + 120, 0, 0, new THREE.MeshStandardMaterial({ color: 0x4a4b4b, roughness: 0.95 }), 2);
  plane(WIDTH, LENGTH, 0, 0, new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 }), 3);

  // buildings
  const made = [];
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), wall = new THREE.MeshStandardMaterial({ color: 0xa9ada4, roughness: 0.85 }), roof = new THREE.MeshStandardMaterial({ color: 0x5c6660, roughness: 0.7, metalness: 0.2 }), doorM = new THREE.MeshStandardMaterial({ color: 0x33383a, roughness: 0.8 });
  const put = (geo, mat, x, y, z, sx, sy, sz, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, Y + y, z); m.scale.set(sx, sy, sz); m.rotation.y = ry; g.add(m); made.push(m); return m; };
  for (let i = 0; i < 6; i++) { const z = -120 + i * 130; put(box, wall, 700, 0, z, 60, 7, 46); const r = put(new THREE.CylinderGeometry(1, 1, 1, 24, 1, false, 0, Math.PI), roof, 700, 7, z, 24, 62, 9); r.rotation.set(0, 0, Math.PI / 2); r.scale.set(9, 62, 24); put(box, doorM, 669.6, 0, z, 1, 6.6, 34); }
  put(box, wall, 430, 0, -330, 12, 24, 12); put(box, new THREE.MeshStandardMaterial({ color: 0x14202a, roughness: 0.1, metalness: 0.6 }), 430, 24, -330, 15, 4, 15); put(box, roof, 430, 28, -330, 16, 1, 16);
  for (let i = 0; i < 9; i++) put(box, i % 2 ? wall : roof, 820 + (i % 3) * 70, 0, -300 + i * 95, 34, 6 + (i % 3) * 3, 18);
  for (let i = 0; i < 5; i++) put(new THREE.CylinderGeometry(1, 1, 1, 24).translate(0, 0.5, 0), wall, 560 + i * 44, 0, 860, 15, 10, 15);

  // trees
  const cone = new THREE.ConeGeometry(1, 1, 6).translate(0, 0.5, 0), N = 5200, trees = new THREE.InstancedMesh(cone, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), N);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), col = new THREE.Color();
  for (let i = 0; i < N; i++) { let x, z; do { const a = Math.floor(i / 40) * 2.399, r = 900 + Math.sqrt(Math.floor(i / 40)) * 430; x = Math.cos(a) * r + (rnd() - 0.5) * 520; z = Math.sin(a) * r * 1.1 + (rnd() - 0.5) * 520; } while (Math.abs(x) < 190 || (x > 0 && x < 1080 && Math.abs(z) < 1800));
    const h = 9 + rnd() * 11; P.set(x, terrain.surfaceAt(x, z) - 0.6, z); Sc.set(h * 0.27, h, h * 0.27); M.compose(P, Q, Sc); trees.setMatrixAt(i, M); trees.setColorAt(i, col.setRGB(0.028 + rnd() * 0.03, 0.055 + rnd() * 0.035, 0.028)); }
  trees.frustumCulled = false; g.add(trees);

  // runway edge lights
  const n = LENGTH / 60 * 2 + 2, lights = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshBasicMaterial({ color: 0xffe9b0 }), n);
  for (let i = 0; i < n; i++) { M.makeTranslation(i % 2 ? 32 : -32, Y + 0.4, -LENGTH / 2 + Math.floor(i / 2) * 60); lights.setMatrixAt(i, M); }
  lights.frustumCulled = false; g.add(lights);
  // shadows of the buildings and trees
  const shades = new THREE.Group(), dim = shadowPaint(THREE, { foot: Y + 0.1, reach: 4200 }); for (const m of made) shades.add(addTwin(THREE, m, dim)); shades.add(addTwin(THREE, trees, shadowPaint(THREE, { reach: 1700 }))); g.add(shades);
  g.traverse(o => { if (o.isMesh) o.matrixAutoUpdate = false, o.updateMatrix(); });
  return { group: g, setNear(near) { trees.visible = lights.visible = shades.visible = near; } };
}
