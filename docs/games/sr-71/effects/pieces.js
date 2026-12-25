// Cuts the real jet model into broken pieces, so the wreck is recognisably a Blackbird. Also the two parachutes.
const PARTS = ['nose', 'middle', 'tail', 'podL', 'podR', 'tipL', 'tipR'];

export function cutJet(THREE, jet) {
  const { NOSE, NAC_X } = jet.dimensions, cut = jet.cuts || { tip: NAC_X + 1.25, pod: 2.15, nose: 9.6, middle: 19.5 }, root = jet.root, bins = Object.fromEntries(PARTS.map(p => [p, { skin: [], plain: [] }]));
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = [0, 1, 2].map(() => new THREE.Vector3()), nn = new THREE.Vector3();
  const skip = o => { for (let p = o; p && p !== root; p = p.parent) if (!p.visible) return true; return false; };
  const jag = (a, b) => Math.sin(a * 1.3) * 0.3 + Math.sin(a * 3.1 + b * 4) * 0.13;        // torn edges, not saw cuts
  root.traverse(o => {
    const g = o.geometry; if (!o.isMesh || o.isInstancedMesh || !g?.attributes.normal || o.material.isShaderMaterial || o.material.transparent || skip(o)) return;
    M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M);
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, ix = g.index, count = ix ? ix.count : p.count, skin = o.material === jet.materials.paint;
    for (let i = 0; i < count; i += 3) {
      const k = [0, 1, 2].map(j => ix ? ix.getX(i + j) : i + j); k.forEach((q, j) => v[j].fromBufferAttribute(p, q).applyMatrix4(M));
      const x = (v[0].x + v[1].x + v[2].x) / 3, y = (v[0].y + v[1].y + v[2].y) / 3, s = (v[0].z + v[1].z + v[2].z) / 3 + NOSE, ax = Math.abs(x) + jag(s, y);
      const part = ax > cut.tip ? (x < 0 ? 'tipL' : 'tipR') : ax > cut.pod ? (x < 0 ? 'podL' : 'podR') : s + jag(x, y) < cut.nose ? 'nose' : s + jag(x, y) < cut.middle ? 'middle' : 'tail';
      const bin = bins[part][skin ? 'skin' : 'plain'];
      k.forEach((q, j) => { nn.fromBufferAttribute(n, q).applyMatrix3(N).normalize(); bin.push(v[j].x, v[j].y, v[j].z, nn.x, nn.y, nn.z, uv ? uv.getX(q) : 0, uv ? uv.getY(q) : 0); });
    }
  });
  const skinM = new THREE.MeshStandardMaterial({ map: jet.materials.paint.map, color: 0x9a948c, roughness: 0.85, metalness: 0.15, side: THREE.DoubleSide });
  const plainM = new THREE.MeshStandardMaterial({ color: 0x17161a, roughness: 0.9, metalness: 0.2, side: THREE.DoubleSide });
  return PARTS.map(name => {
    const group = new THREE.Group(), c = new THREE.Vector3(); let n = 0; group.name = name; group.visible = false;
    for (const b of Object.values(bins[name])) for (let i = 0; i < b.length; i += 8) { c.x += b[i]; c.y += b[i + 1]; c.z += b[i + 2]; n++; } c.divideScalar(n || 1);
    for (const [kind, b] of Object.entries(bins[name])) { if (!b.length) continue;
      const a = new Float32Array(b); for (let i = 0; i < a.length; i += 8) { a[i] -= c.x; a[i + 1] -= c.y; a[i + 2] -= c.z; }
      const ib = new THREE.InterleavedBuffer(a, 8), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 3)); g.setAttribute('uv', new THREE.InterleavedBufferAttribute(ib, 2, 6));
      group.add(new THREE.Mesh(g, kind === 'skin' ? skinM : plainM)); }
    return { name, group, home: c, pos: new THREE.Vector3(), vel: new THREE.Vector3(), spin: new THREE.Vector3(), live: false };
  });
}

/** Small torn sheets of skin, drawn together. */
export function makeShards(THREE, count = 46) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-0.8, 0, -0.5, 0.7, 0.12, -0.6, 0.9, -0.1, 0.5, -0.8, 0, -0.5, 0.9, -0.1, 0.5, -0.4, 0.15, 0.7], 3)); g.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: 0.6, metalness: 0.4, side: THREE.DoubleSide }), count); mesh.frustumCulled = false; mesh.visible = false;
  return { mesh, list: Array.from({ length: count }, () => ({ pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Euler(), spin: new THREE.Vector3(), size: 1 })) };
}

export function makeParachute(THREE) {
  const g = new THREE.Group(), pts = []; for (let i = 0; i <= 10; i++) { const a = 0.06 + i / 10 * 1.42; pts.push(new THREE.Vector2(Math.sin(a) * 4.6, Math.cos(a) * 3.1)); }
  const geo = new THREE.LatheGeometry(pts, 24), col = [], p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const seg = Math.floor((Math.atan2(p.getZ(i), p.getX(i)) / (Math.PI * 2) + 1) * 12 + 0.01) % 2; col.push(...(seg ? [0.95, 0.30, 0.05] : [0.93, 0.92, 0.88])); }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const top = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.9, emissive: 0x241c14 })); top.position.y = 7; g.add(top);
  const lp = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; lp.push(0, 0.7, 0, Math.cos(a) * 4.55, 7.4, Math.sin(a) * 4.55); }
  const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)), new THREE.LineBasicMaterial({ color: 0xd8d4c8, transparent: true, opacity: 0.6 })); g.add(lines);
  const suit = new THREE.MeshStandardMaterial({ color: 0xb98a3c, roughness: 0.8 }), white = new THREE.MeshStandardMaterial({ color: 0xeeeeee, roughness: 0.4 }), part = (geo2, m, x, y) => { const q = new THREE.Mesh(geo2, m); q.position.set(x, y, 0); g.add(q); return q; };
  part(new THREE.CapsuleGeometry(0.3, 0.55, 3, 8), suit, 0, 0.2); part(new THREE.SphereGeometry(0.27, 10, 8), white, 0, 0.95);
  for (const q of [-1, 1]) { part(new THREE.CapsuleGeometry(0.13, 0.7, 2, 6), suit, q * 0.17, -0.65); part(new THREE.CapsuleGeometry(0.1, 0.6, 2, 6), suit, q * 0.38, 0.75).rotation.z = -q * 0.3; }
  g.visible = false; g.userData.open = k => { top.scale.set(0.12 + 0.88 * k, 0.6 + 0.4 * k, 0.12 + 0.88 * k); lines.scale.set(top.scale.x, 1, top.scale.z); top.visible = lines.visible = k > 0; };
  return g;
}
