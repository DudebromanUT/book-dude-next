// Fine surface detail for the aircraft: one picture holds height (red), roughness (green) and how metallic (blue) the skin is.
// three.js reads exactly those channels for bumps, roughness and metalness, so one picture does the work of three.
export function detailMap(THREE, w, h, { rough = 0.55, metal = 0.25, flipY = false, repeat = false, scale = 1 } = {}, draw) {
  if (typeof document === 'undefined') return null;
  const cv = document.createElement('canvas'); cv.width = w * scale; cv.height = h * scale; const c = cv.getContext('2d'); c.scale(scale, scale); const v = k => Math.round(Math.max(0, Math.min(1, k)) * 255);
  c.fillStyle = `rgb(128,${v(rough)},${v(metal)})`; c.fillRect(0, 0, w, h);
  let seed = 41; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  draw({ c, rnd, v,
    /** A line where two sheets of metal meet: a groove. */
    seam(pts, wide = 1.6, deep = 0.55) { c.strokeStyle = `rgba(20,${v(rough + 0.22)},${v(metal * 0.5)},${deep})`; c.lineWidth = wide; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, y)); c.stroke(); },
    /** Fasteners in a row. */
    rivets(x0, y0, x1, y1, step = 5, r = 0.8) { const n = Math.hypot(x1 - x0, y1 - y0) / step; c.fillStyle = `rgba(205,${v(rough - 0.12)},${v(metal + 0.15)},.5)`; for (let i = 0.5; i < n; i++) c.fillRect(x0 + (x1 - x0) * i / n - r, y0 + (y1 - y0) * i / n - r, r * 2, r * 2); },
    /** Sheets that differ slightly: some shinier, some a hair proud of the rest. */
    sheets(n, wMin, wMax, hMin, hMax, much = 0.2) { for (let i = 0; i < n; i++) { const g = v(rough + (rnd() - 0.5) * 0.5), k = 128 + (rnd() - 0.5) * 40 | 0; c.fillStyle = `rgba(${k},${g},${v(metal + (rnd() - 0.5) * 0.3)},${much})`; c.fillRect(rnd() * w, rnd() * h, wMin + rnd() * (wMax - wMin), hMin + rnd() * (hMax - hMin)); } },
    /** A door or hatch with a groove round it. */
    door(x, y, dw, dh, wide = 2.2) { c.fillStyle = `rgba(140,${v(rough - 0.08)},${v(metal + 0.05)},.6)`; c.fillRect(x, y, dw, dh); c.strokeStyle = `rgba(0,${v(rough + 0.25)},0,.85)`; c.lineWidth = wide; c.strokeRect(x, y, dw, dh); },
  });
  const t = new THREE.CanvasTexture(cv); t.flipY = flipY; t.anisotropy = 8; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** Material settings that use such a picture. deep: metres between the lowest and the highest point. */
export const detailed = (map, deep = 0.05) => map ? { bumpMap: map, bumpScale: deep, roughnessMap: map, metalnessMap: map, roughness: 1, metalness: 1 } : {};

/** Joins shapes into one, so that a hundred small parts cost one draw. Each entry: [geometry, matrix]. */
export function joinShapes(THREE, list) {
  const g = new THREE.BufferGeometry(), all = list.map(([q, m]) => { const o = q.index ? q.toNonIndexed() : q.clone(); if (m) o.applyMatrix4(m); return o; });
  for (const [name, k] of [['position', 3], ['normal', 3], ['uv', 2]]) { const out = new Float32Array(all.reduce((n, a) => n + a.attributes[name].array.length, 0)); let i = 0; for (const a of all) { out.set(a.attributes[name].array, i); i += a.attributes[name].array.length; } g.setAttribute(name, new THREE.BufferAttribute(out, k)); } return g;
}
export const place = (THREE, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

/** Small lamps that glow: red left, green right, white tail, and any others. Each entry: [x, y, z, colour, size, blinks]. */
export function createLamps(THREE, list) {
  const group = new THREE.Group(), geo = new THREE.SphereGeometry(1, 10, 6); let time = 0;
  const lamps = list.map(([x, y, z, color, size = 0.07, blinks = 0]) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, fog: false, transparent: true })); m.position.set(x, y, z); m.scale.setScalar(size); m.renderOrder = 62; m.userData = { base: new THREE.Color(color), blinks }; group.add(m); return m; });
  return { group, update(dt, night = 0) { time += dt; for (const m of lamps) { const b = m.userData.blinks, k = b ? Math.pow(Math.max(0, Math.sin(time * b)), 14) * 9 + 0.15 : 1.9; m.material.color.copy(m.userData.base).multiplyScalar(k * (1 + night)); } } };
}
