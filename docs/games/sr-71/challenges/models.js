// The ring gates and the MiG-25, drawn in code. The MiG's nose points to -z like the Blackbird's; sizes from published figures (about 24 m long, 14 m across).
export function buildGates(T, run) {
  const geo = new T.TorusGeometry(run.ring, 5.5, 8, 48), thin = new T.TorusGeometry(run.ring - 14, 1.6, 6, 48), group = new T.Group(), [X, , Z] = run.gates[0]; group.userData.place = 'west'; group.position.set(X, 0, Z);   // the game hides whatever stands more than 160 km from the jet
  const gates = run.gates.map(([x, y, z, h]) => {
    const g = new T.Group(), m = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true }), n = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true }); g.add(new T.Mesh(geo, m), new T.Mesh(thin, n)); g.position.set(x - X, y, z - Z); g.rotation.y = -h; g.visible = false; group.add(g); return { g, m, n, age: 0 };
  });
  return { group, dispose() { geo.dispose(); thin.dispose(); for (const q of gates) { q.m.dispose(); q.n.dispose(); } },
    draw(dt, run, time) { gates.forEach((q, i) => {
      const k = i - run.next, mark = run.marks[i]; q.g.visible = k < 0 ? (q.age += dt) < 1.2 : k < 4;
      if (k < 0) { q.m.color.set(mark === 'hit' ? 0x3ddc7a : 0xd8402a); q.n.color.copy(q.m.color); q.m.opacity = q.n.opacity = 1 - q.age / 1.2; q.g.scale.setScalar(1 + (mark === 'hit' ? q.age * 0.25 : 0)); return; }
      q.age = 0; q.g.scale.setScalar(1); q.m.color.set(k ? 0xf3f1ea : 0xff7a1c); q.n.color.set(k ? 0xf3f1ea : 0xffd27a); q.m.opacity = k ? 0.75 - k * 0.15 : 1; q.n.opacity = k ? 0.3 : 0.6 + 0.4 * Math.sin(time * 6);
    }); } };
}
export function buildMig(T) {
  const root = new T.Group(), g = new T.Group(); root.rotation.order = 'YXZ'; root.add(g); root.userData.place = 'base';
  const skin = new T.MeshStandardMaterial({ color: 0x8e959b, roughness: 0.5, metalness: 0.45 }), dark = new T.MeshStandardMaterial({ color: 0x17181a, roughness: 0.8 }), nose = new T.MeshStandardMaterial({ color: 0x3c4146, roughness: 0.6 }), glass = new T.MeshStandardMaterial({ color: 0x0c1116, roughness: 0.1, metalness: 0.6 }), red = new T.MeshBasicMaterial({ color: 0xb8251a, side: T.DoubleSide }), white = new T.MeshStandardMaterial({ color: 0xdfe0dd, roughness: 0.6 });
  const add = (geo, m, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); g.add(o); return o; }, H = Math.PI / 2;
  const plate = (pts, t, m) => { const s = new T.Shape(); pts.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); const q = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); q.rotateX(-H); const o = new T.Mesh(q, m); g.add(o); return o; };
  add(new T.CylinderGeometry(0.75, 0.95, 9, 20), skin, 0, 0, -4.5, -H); add(new T.ConeGeometry(0.75, 3.6, 20), nose, 0, 0, -10.8, -H); add(new T.BoxGeometry(2.6, 1.5, 10), skin, 0, 0, 4.5);
  const cap = add(new T.SphereGeometry(0.62, 16, 10), glass, 0, 0.66, -6.4); cap.scale.set(0.85, 0.8, 2.3); add(new T.BoxGeometry(0.7, 0.55, 8), skin, 0, 0.82, -1.4);
  const wedge = new T.BoxGeometry(1.35, 1.9, 10); { const p = wedge.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) < 0 && p.getY(i) < 0) p.setZ(i, p.getZ(i) + 1.9); wedge.computeVertexNormals(); }   // the big raked air intakes
  const flames = [];
  for (const q of [-1, 1]) {
    add(wedge, skin, q * 1.72, 0, 0.6); add(new T.PlaneGeometry(1.2, 2.3), dark, q * 1.72, 0.02, -3.55, 0.82, Math.PI, 0);
    add(new T.CylinderGeometry(0.88, 0.78, 3.4, 20), skin, q * 0.98, 0, 9.6, -H); add(new T.CylinderGeometry(0.72, 0.72, 0.3, 20), dark, q * 0.98, 0, 11.25, -H);
    const w = plate([[1.3 * q, -1.2], [7 * q, 3.9], [7 * q, 5.5], [1.3 * q, 6]], 0.18, skin); w.position.y = 0.55; w.rotation.z = -q * 0.087;
    plate([[1.5 * q, 7.6], [4.3 * q, 10.2], [4.3 * q, 11.4], [1.5 * q, 10.6]], 0.14, skin).position.y = -0.1;
    const fin = new T.Shape(); fin.moveTo(0, 0); fin.lineTo(-4.4, 0); fin.lineTo(-0.6, 3.6); fin.lineTo(1, 3.6); const f = new T.Mesh(new T.ExtrudeGeometry(fin, { depth: 0.14, bevelEnabled: false }), skin); f.rotation.set(0, -H, 0); const F = new T.Group(); F.add(f); F.position.set(q * 1.5, 0.7, 10); F.rotation.z = -q * 0.14; g.add(F);
    const star = new T.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? 0.27 : 0.7; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); } const sg = new T.ShapeGeometry(star); const st = new T.Mesh(sg, red); st.position.set(q * 5, 0.52, 4); st.rotation.x = -H; g.add(st); const sf = new T.Mesh(sg, red); sf.position.set(q * 0.16, 2, -0.6); sf.rotation.y = q * H; F.add(sf);
    for (const x of [3.6, 5.4]) add(new T.CylinderGeometry(0.15, 0.15, 5, 10), white, q * x, 0.02 - x * 0.05, 3.4, -H);
    const fl = new T.Mesh(new T.ConeGeometry(0.62, 8, 16, 1, true), new T.MeshBasicMaterial({ color: 0xffa04a, transparent: true, opacity: 0.75, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); fl.rotation.x = H; fl.position.set(q * 0.98, 0, 15.3); g.add(fl); flames.push(fl);
  }
  g.scale.setScalar(1.35);                                // a little bigger than life, so it can be made out
  root.userData.update = (m, t) => { root.position.set(m.x, m.y, m.z); root.rotation.set(Math.atan2(m.climb, m.speed) + 0.03, -m.heading, -m.bank); for (const f of flames) { f.visible = m.burn || m.dist < 900; f.scale.set(1, 0.9 + Math.sin(t * 50 + m.i) * 0.1, 1); } };
  return root;
}
