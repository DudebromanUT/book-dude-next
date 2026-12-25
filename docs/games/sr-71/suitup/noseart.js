// The Welsh terrier painted on both sides of the Blackbird's nose. Drawn in code; faces forward on each side.
const TAU = Math.PI * 2;

/** Draws the badge on a 512 x 512 canvas, terrier facing left. */
export function drawBadge(c) {
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, path = f => { const p = new Path2D(); f(p); return p; };
  // short brush strokes that follow the coat, kept inside a shape
  const fur = (shape, n, box, dir, len, colors, width = 2.6) => { c.save(); c.clip(shape); c.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = box[0] + rnd() * box[2], y = box[1] + rnd() * box[3], a = dir(x, y) + (rnd() - 0.5) * 0.5, l = len * (0.6 + rnd() * 0.7);
    c.strokeStyle = colors[rnd() * colors.length | 0]; c.lineWidth = width * (0.6 + rnd() * 0.7); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + 2, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); } c.restore(); };
  c.clearRect(0, 0, 512, 512); c.lineJoin = 'round';
  c.fillStyle = '#86c9a6'; c.beginPath(); c.arc(256, 256, 250, 0, TAU); c.fill(); c.fillStyle = '#23262b'; c.beginPath(); c.arc(256, 256, 226, 0, TAU); c.fill();
  const disc = path(p => p.arc(256, 256, 218, 0, TAU)); c.fillStyle = '#f0e8d4'; c.fill(disc);
  c.save(); c.clip(disc); c.translate(-14, 6);
  const scarfTail = path(p => { p.moveTo(352, 330); p.bezierCurveTo(400, 296, 432, 330, 492, 268); p.lineTo(500, 318); p.bezierCurveTo(446, 366, 410, 346, 356, 384); p.closePath(); });
  const tail2 = path(p => { p.moveTo(350, 350); p.bezierCurveTo(400, 340, 420, 392, 486, 352); p.lineTo(474, 398); p.bezierCurveTo(420, 428, 396, 380, 344, 392); p.closePath(); });
  c.fillStyle = '#5da283'; c.fill(tail2); c.fillStyle = '#86c9a6'; c.fill(scarfTail); c.strokeStyle = '#2f5a47'; c.lineWidth = 4; c.stroke(tail2); c.stroke(scarfTail);
  // neck and chest: black coat behind, tan in front
  const neck = path(p => { p.moveTo(236, 262); p.bezierCurveTo(232, 330, 214, 390, 196, 490); p.lineTo(408, 490); p.bezierCurveTo(400, 390, 396, 250, 362, 176); p.bezierCurveTo(330, 130, 280, 180, 236, 262); });
  c.fillStyle = '#24211f'; c.fill(neck); fur(neck, 420, [190, 140, 240, 350], () => 1.75, 26, ['#171514', '#322d2a', '#3d3733', '#0f0e0d']);
  const chest = path(p => { p.moveTo(236, 250); p.bezierCurveTo(230, 330, 212, 400, 190, 490); p.lineTo(276, 490); p.bezierCurveTo(290, 400, 296, 330, 300, 250); p.closePath(); }); c.fillStyle = '#a9642f'; c.fill(chest); fur(chest, 200, [185, 250, 115, 240], () => 1.8, 24, ['#8f5024', '#bd7a40', '#cd8d52', '#9c5b2a']);
  // head: long and rectangular, with a full beard
  const head = path(p => { p.moveTo(360, 176); p.bezierCurveTo(350, 134, 300, 120, 232, 126); p.bezierCurveTo(210, 126, 196, 134, 188, 150); p.bezierCurveTo(150, 158, 110, 166, 84, 180); p.bezierCurveTo(66, 190, 66, 210, 74, 224);
    p.bezierCurveTo(70, 250, 62, 280, 76, 314); p.lineTo(90, 300); p.lineTo(98, 328); p.lineTo(114, 306); p.lineTo(130, 332); p.lineTo(144, 304); p.lineTo(166, 318); p.lineTo(176, 292); p.lineTo(204, 298); p.bezierCurveTo(240, 292, 280, 300, 312, 286); p.bezierCurveTo(350, 262, 366, 214, 360, 176); });
  c.fillStyle = '#b8733a'; c.fill(head); fur(head, 520, [66, 120, 300, 210], (x, y) => y > 215 && x < 215 ? 1.75 : x < 215 ? 2.7 : 2.0, 20, ['#a5622d', '#c88548', '#d49a60', '#b06c35', '#bd7a40']);
  const beard = path(p => { p.moveTo(74, 226); p.bezierCurveTo(110, 238, 160, 244, 206, 226); p.bezierCurveTo(214, 262, 206, 290, 176, 296); p.lineTo(166, 318); p.lineTo(144, 304); p.lineTo(130, 332); p.lineTo(114, 306); p.lineTo(98, 328); p.lineTo(90, 300); p.lineTo(76, 314); p.bezierCurveTo(62, 280, 70, 250, 74, 226); });
  fur(beard, 260, [62, 222, 150, 110], () => 1.65, 34, ['#d9a56c', '#c88b50', '#e4ba86', '#b3753d'], 3);
  c.strokeStyle = '#5b3316'; c.lineWidth = 4; c.beginPath(); c.moveTo(78, 228); c.bezierCurveTo(112, 242, 150, 246, 192, 232); c.quadraticCurveTo(202, 228, 206, 218); c.stroke();
  c.strokeStyle = '#4a2a13'; c.lineWidth = 5; c.stroke(head);
  // nose, eye, brow
  c.fillStyle = '#17130f'; c.beginPath(); c.ellipse(81, 194, 18, 15, -0.3, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(78, 187, 7, 3.6, -0.4, 0, TAU); c.fill();
  c.fillStyle = '#1a100a'; c.beginPath(); c.ellipse(204, 182, 14, 13, 0, 0, TAU); c.fill(); c.fillStyle = '#5b2f14'; c.beginPath(); c.arc(202, 183, 8, 0, TAU); c.fill(); c.fillStyle = '#100a06'; c.beginPath(); c.arc(201, 183, 5, 0, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(198, 177, 4.4, 0, TAU); c.fill();
  const brow = path(p => { p.moveTo(228, 160); p.quadraticCurveTo(196, 146, 172, 172); p.lineTo(184, 168); p.lineTo(182, 178); p.quadraticCurveTo(204, 160, 228, 172); p.closePath(); }); c.fillStyle = '#dca872'; c.fill(brow);
  // goggles pushed up on the forehead, with their strap
  c.strokeStyle = '#3b2a1c'; c.lineWidth = 15; c.beginPath(); c.moveTo(232, 128); c.quadraticCurveTo(300, 150, 352, 208); c.stroke(); c.strokeStyle = '#5a4230'; c.lineWidth = 8; c.stroke();
  for (const [x, y, r] of [[243, 112, 24], [213, 118, 29]]) { c.fillStyle = '#c9a24b'; c.beginPath(); c.ellipse(x, y, r, r * 0.86, -0.25, 0, TAU); c.fill(); c.strokeStyle = '#4a3413'; c.lineWidth = 3.5; c.stroke(); c.fillStyle = '#4c7f95'; c.beginPath(); c.ellipse(x - 1, y, r * 0.70, r * 0.58, -0.25, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.75)'; c.beginPath(); c.ellipse(x - 7, y - 6, r * 0.26, r * 0.13, -0.6, 0, TAU); c.fill(); }
  // the ear folds forward over the strap
  const ear = path(p => { p.moveTo(284, 118); p.bezierCurveTo(312, 102, 348, 116, 356, 146); p.bezierCurveTo(336, 178, 304, 206, 270, 232); p.bezierCurveTo(262, 192, 266, 150, 284, 118); }); c.fillStyle = '#96551f'; c.fill(ear); fur(ear, 150, [258, 100, 100, 135], () => 2.15, 18, ['#86491a', '#a5652c', '#7b4116', '#b4753a']); c.strokeStyle = '#4a2a13'; c.lineWidth = 5; c.stroke(ear);
  // scarf
  const scarf = path(p => { p.moveTo(212, 322); p.bezierCurveTo(270, 344, 340, 342, 388, 306); p.bezierCurveTo(402, 330, 404, 352, 394, 368); p.bezierCurveTo(340, 410, 256, 410, 200, 380); p.bezierCurveTo(194, 356, 198, 338, 212, 322); }); c.fillStyle = '#86c9a6'; c.fill(scarf);
  c.strokeStyle = '#5da283'; c.lineWidth = 5; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(214, 338 + k * 15); c.bezierCurveTo(270, 358 + k * 16, 340, 356 + k * 16, 384, 322 + k * 15); c.stroke(); } c.strokeStyle = '#2f5a47'; c.lineWidth = 4.5; c.stroke(scarf);
  c.restore();
}

/** Lays the badge on both sides of the nose, following the skin. `root` is the jet: x right, y up, nose towards -z. */
export function paintNose(T, root, { station = 4.6, size = 1.04, nose = 20 } = {}) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; drawBadge(cv.getContext('2d')); const map = new T.CanvasTexture(cv); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
  const mat = new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.6, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }), art = new T.Group(); art.name = 'nose art';
  const solid = root.children.filter(o => o.isMesh && !o.material.transparent && !o.material.isShaderMaterial), ray = new T.Raycaster(), at = new T.Vector3(), dir = new T.Vector3(), up = new T.Vector3(), N = 14; if (!solid.length) return null;
  const old = [root.position.clone(), root.quaternion.clone(), root.parent]; root.position.set(0, 0, 0); root.quaternion.identity(); root.updateMatrixWorld(true); // measure with the jet level at the origin
  for (const side of [-1, 1]) {
    dir.set(-side * 0.62, -0.785, 0).normalize(); up.set(-side * 0.785, 0.62, 0).normalize(); const P = [], U = [], I = []; let ok = true;
    const hit = (u, v) => { at.set(side * 0.50, 0.34, station - nose + u * size).addScaledVector(up, v * size).addScaledVector(dir, -3); ray.set(at, dir); const h = ray.intersectObjects(solid, false)[0]; if (!h) ok = false; else P.push(h.point.x - dir.x * 0.010, h.point.y - dir.y * 0.010, h.point.z); };
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { hit(i / N - 0.5, j / N - 0.5); U.push(i / N, j / N); }
    if (!ok) continue;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; side < 0 ? I.push(a, a + 1, b, a + 1, b + 1, b) : I.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.receiveShadow = true; art.add(m);
  }
  root.position.copy(old[0]); root.quaternion.copy(old[1]); root.updateMatrixWorld(true); root.add(art); return art;
}
