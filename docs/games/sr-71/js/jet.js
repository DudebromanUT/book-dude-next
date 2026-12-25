// The aircraft, drawn in code from published dimensions: 107 ft 5 in long, 55 ft 7 in span, 18 ft 6 in high.
// Local axes: x right, y up, -z forward. Station s = metres behind the nose tip; z = s - NOSE.
// Shapes between the published dimensions are estimated by eye from photographs.
const NOSE = 20, LEN = 32.74, HALF = 8.47, NAC_X = 4.75, NAC_Y = 0.05;

function lerpTable(rows, s) {
  if (s <= rows[0][0]) return rows[0].slice(1);
  for (let i = 1; i < rows.length; i++) if (s <= rows[i][0]) {
    const a = rows[i - 1], b = rows[i], p = rows[Math.max(0, i - 2)], n = rows[Math.min(rows.length - 1, i + 1)], t = (s - a[0]) / (b[0] - a[0]);
    return a.slice(1).map((v, k) => {           // smooth curve through the table
      const m0 = i > 1 ? (b[k + 1] - p[k + 1]) / (b[0] - p[0]) * (b[0] - a[0]) : b[k + 1] - v;
      const m1 = i < rows.length - 1 ? (n[k + 1] - v) / (n[0] - a[0]) * (b[0] - a[0]) : b[k + 1] - v;
      const t2 = t * t, t3 = t2 * t;
      return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * b[k + 1] + (t3 - t2) * m1;
    });
  }
  return rows.at(-1).slice(1);
}

// station: chine half-width, height above the chine line, depth below it, chine line y
const BODY = [
  [0, 0.02, 0.02, 0.02, -0.10], [0.6, 0.16, 0.14, 0.13, -0.10], [2, 0.50, 0.40, 0.33, -0.08], [4, 0.98, 0.66, 0.52, -0.05], [6, 1.32, 0.86, 0.66, -0.03],
  [8, 1.55, 0.98, 0.76, -0.02], [11, 1.72, 1.02, 0.82, 0], [15, 1.88, 0.98, 0.84, 0], [18, 1.95, 0.95, 0.84, 0], [20, 1.62, 0.93, 0.80, 0],
  [23, 1.22, 0.88, 0.74, 0], [27, 1.02, 0.72, 0.60, 0], [30, 0.66, 0.46, 0.40, 0], [LEN, 0.04, 0.04, 0.04, 0.02]];

export function createJet(THREE) {
  const root = new THREE.Group(); root.rotation.order = 'YXZ'; root.name = 'SR-71';
  const V = (x, y, s) => [x, y, s - NOSE];

  // ---------- skin picture: panel lines, stains and markings, seen from above ----------
  const W = 1024, HH = 2048, cv = document.createElement('canvas'); cv.width = W; cv.height = HH;
  const c = cv.getContext('2d'), px = x => (x / (2 * HALF) + 0.5) * W, py = s => s / LEN * HH;
  let seed = 7; const rnd = () => (seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 3266489917 | 0, (seed >>> 0) / 4294967296);
  c.fillStyle = '#2d2e33'; c.fillRect(0, 0, W, HH);
  for (let i = 0; i < 900; i++) { const g = 30 + rnd() * 48 | 0; c.fillStyle = `rgba(${g},${g},${g + 5},0.13)`; c.fillRect(rnd() * W, rnd() * HH, 8 + rnd() * 60, 12 + rnd() * 150); }
  c.strokeStyle = 'rgba(12,12,14,0.55)'; c.lineWidth = 1.2;
  for (let s = 1.5; s < LEN; s += 1.05 + rnd() * 0.5) { c.beginPath(); c.moveTo(0, py(s)); c.lineTo(W, py(s)); c.stroke(); }
  for (const x of [0.9, 1.6, 2.6, 3.4, 6.1, 7.2]) for (const q of [-1, 1]) { c.beginPath(); c.moveTo(px(x * q), py(3)); c.lineTo(px(x * q), HH); c.stroke(); }
  c.strokeStyle = 'rgba(120,120,128,0.22)'; c.lineWidth = 1;            // wing corrugation
  for (let x = 2.4; x < 8.2; x += 0.17) for (const q of [-1, 1]) { c.beginPath(); c.moveTo(px(x * q), py(22.5)); c.lineTo(px(x * q), py(28.6)); c.stroke(); }
  c.strokeStyle = '#a8301f'; c.lineWidth = 3;                           // red "no step" outlines
  for (const q of [-1, 1]) { c.beginPath(); [[1.9, 19.2], [3.55, 22.4], [3.55, 28.2], [1.9, 28.6]].forEach(([x, s], i) => c[i ? 'lineTo' : 'moveTo'](px(x * q), py(s))); c.stroke();
    c.beginPath(); [[6.0, 24.2], [7.7, 26.6], [7.7, 27.6], [6.0, 28.0]].forEach(([x, s], i) => c[i ? 'lineTo' : 'moveTo'](px(x * q), py(s))); c.stroke(); }
  // star and bars on the left wing, as US aircraft carry it on top
  const star = (x, s, r) => { c.save(); c.translate(px(x), py(s)); c.scale(W / (2 * HALF), HH / LEN); c.fillStyle = '#b9bcc2';
    c.fillRect(-r * 1.95, -r * 0.27, r * 3.9, r * 0.54); c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = '#20232c'; c.beginPath(); c.arc(0, 0, r * 0.9, 0, 7); c.fill();
    c.fillStyle = '#b9bcc2'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.36 : r * 0.9; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.fill(); c.restore(); };
  star(-6.75, 26.3, 0.52);
  for (const q of [-1, 1]) { c.save(); c.translate(px(0.98 * q), py(13.3)); c.rotate(q > 0 ? -Math.PI / 2 : Math.PI / 2); c.scale(HH / LEN, W / (2 * HALF)); c.fillStyle = '#c9cbd0'; c.font = '700 0.52px Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('U.S. AIR FORCE', 0, 0, 4.4); c.restore(); }
  // refueling door behind the cockpit: the open slot, and the outline the boom operator aims for
  c.fillStyle = '#08080a'; c.fillRect(px(-0.2), py(10.72), px(0.2) - px(-0.2), py(11.3) - py(10.72)); c.fillStyle = '#8d8f92'; c.fillRect(px(-0.13), py(11.02), px(0.13) - px(-0.13), py(11.18) - py(11.02));
  c.strokeStyle = '#d9dbde'; c.lineWidth = 4; c.strokeRect(px(-0.46), py(10.45), px(0.46) - px(-0.46), py(11.75) - py(10.45));
  const skin = new THREE.CanvasTexture(cv); skin.colorSpace = THREE.SRGBColorSpace; skin.anisotropy = 8; skin.flipY = false;

  const paint = new THREE.MeshStandardMaterial({ map: skin, color: 0xf2f3f6, roughness: 0.55, metalness: 0.25 });
  const plain = new THREE.MeshStandardMaterial({ color: 0x2b2c31, roughness: 0.55, metalness: 0.25 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x050506, roughness: 0.9, metalness: 0.1, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ color: 0x6b6259, roughness: 0.42, metalness: 0.85, side: THREE.DoubleSide });
  const glass = new THREE.MeshStandardMaterial({ color: 0x0b1016, roughness: 0.06, metalness: 0.7, envMapIntensity: 2.2 });

  const add = (geo, mat, parent = root) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  // grid of points -> smooth surface with top-down picture coordinates
  function sheet(rows, cols, at, flip) {
    const p = [], uv = [], ix = [];
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) { const q = at(i / rows, j / cols); p.push(...q); uv.push(q[0] / (2 * HALF) + 0.5, (q[2] + NOSE) / LEN); }
    for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) { const a = i * (cols + 1) + j, b = a + cols + 1; flip ? ix.push(a, b, a + 1, a + 1, b, b + 1) : ix.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }

  // ---------- fuselage with chines ----------
  const bodyAt = (s, k, top) => {                                        // k -1..1 across
    const [hw, up, dn, y0] = lerpTable(BODY, s), a = Math.abs(k);
    const round = Math.min(1, 0.86 / Math.max(hw, 0.01)), r = Math.min(1, a / Math.max(round, 0.55));
    const crown = Math.sqrt(Math.max(0, 1 - r * r)), flare = Math.pow(1 - a, 1.6);
    const y = top ? up * (0.62 * crown + 0.38 * flare) : -dn * (0.45 * Math.sqrt(1 - a * a) + 0.35 * crown + 0.2 * (1 - a));
    return V(k * hw, y0 + y, s);
  };
  const across = j => Math.sin((j - 0.5) * Math.PI);
  const stat = t => LEN * (t < 0.12 ? t * t / 0.12 * 0.6 + t * 0.4 : t);
  add(sheet(90, 36, (t, j) => bodyAt(stat(t), across(j), true), true), paint);
  add(sheet(90, 36, (t, j) => bodyAt(stat(t), across(j), false), false), plain);

  // canopy humps and their windows
  const CAN = [[4.9, 0.05, 0.0], [5.5, 0.34, 0.24], [6.4, 0.52, 0.50], [7.3, 0.56, 0.56], [8.6, 0.55, 0.53], [10, 0.50, 0.40], [12.5, 0.36, 0.17], [15, 0.1, 0.0]];
  const canopyAt = (s, ang, grow = 0) => { const [w, h] = lerpTable(CAN, s), base = bodyAt(s, 0, true)[1] - 0.16; return V(Math.cos(ang) * (w + grow), base + Math.sin(ang) * (h + 0.16 + grow), s); };
  add(sheet(48, 20, (t, j) => canopyAt(4.9 + t * 10.1, j * Math.PI), false), paint);
  const pane = (s0, s1, a0, a1, lean = 0) => add(sheet(8, 6, (t, j) => canopyAt(s0 + t * (s1 - s0) + lean * j, a0 + j * (a1 - a0), 0.012), false), glass);
  pane(5.55, 6.35, 0.55, 1.50, -0.12); pane(5.43, 6.23, Math.PI - 1.50, Math.PI - 0.55, 0.12);   // V windshield
  for (const s of [6.55, 8.35]) { pane(s, s + 0.95, 0.42, 1.12); pane(s, s + 0.95, Math.PI - 1.12, Math.PI - 0.42); }

  // ---------- wing ----------
  const LEw = x => x < 7.6 ? 17.4 + (x - 1.2) * 1.36 : 17.4 + 6.4 * 1.36 + (x - 7.6) * 1.36 + Math.pow((x - 7.6) / 0.87, 2.4) * 0.75;
  const TEw = x => x < 7.9 ? 30.2 - x * 0.20 : 30.2 - 1.58 - Math.pow((x - 7.9) / 0.57, 2) * 0.25;
  const thick = (x, u) => (0.36 - 0.035 * x) * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.8);
  for (const q of [-1, 1]) for (const top of [true, false]) add(sheet(34, 22, (i, j) => {
    const x = 0.7 + i * (HALF - 0.7), u = (1 - Math.cos(j * Math.PI)) / 2, l = LEw(x), t = TEw(x);
    const droop = -0.10 * Math.pow(Math.max(0, (x - 5.5) / 3), 2) * (1 - u);
    return V(q * x, droop + (top ? 1 : -1) * thick(x, u) * 0.8, l + u * (t - l));
  }, (q > 0) !== top), top ? paint : plain);

  // ---------- engine pods, spikes, exhausts, fins ----------
  const lathe = (pts, mat, parent, seg = 40) => { const g = new THREE.LatheGeometry(pts.map(([s, r]) => new THREE.Vector2(r, s - NOSE)), seg); g.rotateX(Math.PI / 2); return add(g, mat, parent); };
  const spikes = [], flames = [], glows = [];
  const flameMat = new THREE.ShaderMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { uPow: { value: 0 }, uT: { value: 0 }, uThin: { value: 0 } },
    vertexShader: `varying vec3 vP; varying vec3 vN; varying vec3 vE; void main(){ vP=position; vec4 m=modelViewMatrix*vec4(position,1.0); vN=normalMatrix*normal; vE=-m.xyz; gl_Position=projectionMatrix*m; }`,
    fragmentShader: `uniform float uPow,uT,uThin; varying vec3 vP; varying vec3 vN; varying vec3 vE;
      void main(){ float l=vP.z/11.0; float f=abs(dot(normalize(vN),normalize(vE)));
        float core=pow(f,1.7)*(1.0-smoothstep(0.25,1.0,l));
        float dia=0.60+0.75*pow(0.5+0.5*cos(l*44.0-0.5),3.0)*(1.0-l);
        float fl=0.93+0.07*sin(uT*71.0+l*19.0);
        vec3 c=mix(vec3(1.0,0.38,0.10),vec3(1.0,0.80,0.62),core*dia); c=mix(c,vec3(0.72,0.66,1.0),0.35*l);
        gl_FragColor=vec4(c*core*dia*fl*uPow*2.6,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const glowCv = document.createElement('canvas'); glowCv.width = glowCv.height = 64; { const g = glowCv.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,235,205,1)'); r.addColorStop(0.25, 'rgba(255,170,90,.5)'); r.addColorStop(1, 'rgba(255,90,20,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }
  const glowTx = new THREE.CanvasTexture(glowCv); glowTx.colorSpace = THREE.SRGBColorSpace;
  // looking up the tailpipe: soot-dark walls, the flame holder's rings and spokes, and the turbine glowing behind them
  const pipeCv = document.createElement('canvas'); pipeCv.width = pipeCv.height = 256; { const g = pipeCv.getContext('2d'), r = g.createRadialGradient(128, 128, 8, 128, 128, 128); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
    for (const [p, k] of [[0, '#5a5a5a'], [0.2, '#b8b8b8'], [0.42, '#ffffff'], [0.62, '#8a8a8a'], [0.8, '#2c2c2c'], [1, '#050505']]) r.addColorStop(p, k); g.fillStyle = r; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.62)'; g.lineWidth = 3; for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16; g.beginPath(); g.moveTo(128 + Math.cos(a) * 26, 128 + Math.sin(a) * 26); g.lineTo(128 + Math.cos(a) * 74, 128 + Math.sin(a) * 74); g.stroke(); }
    g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 6; for (const q of [38, 57, 76]) { g.beginPath(); g.arc(128, 128, q, 0, 7); g.stroke(); } g.fillStyle = '#0c0c0c'; g.beginPath(); g.arc(128, 128, 22, 0, 7); g.fill(); }
  const pipeTx = new THREE.CanvasTexture(pipeCv); pipeTx.colorSpace = THREE.SRGBColorSpace;
  const hot = new THREE.MeshBasicMaterial({ color: 0x000000, map: pipeTx, fog: false });

  for (const q of [-1, 1]) {
    const pod = new THREE.Group(); pod.position.set(q * NAC_X, NAC_Y, 0); root.add(pod);
    lathe([[31.0, 0.66], [30.2, 0.76], [29.2, 0.86], [27.5, 0.97], [25, 1.0], [23, 0.98], [21.5, 0.92], [20.4, 0.84], [20.2, 0.815]], plain, pod);
    lathe([[20.2, 0.815], [20.6, 0.78], [22.6, 0.74], [22.6, 0.02]], dark, pod);
    lathe([[29.2, 0.01], [29.2, 0.55], [30.0, 0.62], [31.0, 0.66]], metal, pod);
    lathe([[24.02, 1.002], [23.86, 1.0]], dark, pod); lathe([[21.52, 0.926], [21.42, 0.92]], dark, pod);   // bypass door slots
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.56, 28), hot); face.position.z = 29.25 - NOSE; pod.add(face);
    const spike = new THREE.Group(); pod.add(spike); lathe([[22.6, 0.40], [21.6, 0.54], [20.9, 0.52], [18.25, 0.004]], plain, spike);
    spike.children[0].geometry.translate(0, 0, -(20.9 - NOSE)); spike.position.z = 20.9 - NOSE; spike.rotation.set(-0.05, q * 0.045, 0); spikes.push(spike);
    const fg = new THREE.CylinderGeometry(0.60, 0.10, 11, 24, 24, true); fg.rotateX(-Math.PI / 2); fg.translate(0, 0, 5.5);
    const flame = new THREE.Mesh(fg, flameMat); flame.position.z = 30.7 - NOSE; flame.renderOrder = 60; pod.add(flame); flames.push(flame);
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTx, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); gl.position.z = 31.6 - NOSE; gl.renderOrder = 61; pod.add(gl); glows.push(gl);

    // fin: leans in 15 degrees
    const fin = new THREE.Group(); fin.position.set(q * NAC_X, NAC_Y + 0.78, 0); fin.rotation.z = q * 0.262; root.add(fin);
    const P = [[25.7, -0.25, 30.55], [26.15, 0.32, 30.5], [28.45, 2.42, 30.05]];
    for (const side of [1, -1]) add(sheet(14, 12, (i, j) => { const [l, y, t] = i < 0.22 ? P[0].map((v, k) => v + (P[1][k] - v) * i / 0.22) : P[1].map((v, k) => v + (P[2][k] - v) * (i - 0.22) / 0.78);
      return V(side * 0.12 * (1 - 0.55 * i) * Math.pow(Math.sin(Math.PI * Math.pow(j, 0.75)), 0.8), y, l + j * (t - l)); }, side > 0), plain, fin);
    const nc = document.createElement('canvas'); nc.width = 256; nc.height = 64; const n = nc.getContext('2d'); n.fillStyle = '#d8dade'; n.font = '700 50px Arial, sans-serif'; n.textAlign = 'center'; n.fillText('17999', 128, 50);
    const nt = new THREE.CanvasTexture(nc); nt.colorSpace = THREE.SRGBColorSpace;
    for (const side of [1, -1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.31), new THREE.MeshStandardMaterial({ map: nt, transparent: true, roughness: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
      d.position.set(side * 0.105, 1.66, 28.95 - NOSE); d.rotation.set(0, side * Math.PI / 2, 0); fin.add(d); }
  }

  // ---------- landing gear ----------
  const tyre = new THREE.MeshStandardMaterial({ color: 0x77797c, roughness: 0.85 }), strutM = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, roughness: 0.4, metalness: 0.6 });
  const legs = [];
  const leg = (x, s, top, r, wheels, w, fold) => { const g = new THREE.Group(); g.position.set(x, top, s - NOSE); root.add(g); const L = 2.55 + top - r;
    const st = add(new THREE.CylinderGeometry(0.09, 0.075, L, 10), strutM, g); st.position.y = -L / 2;
    const br = add(new THREE.CylinderGeometry(0.045, 0.045, L * 0.95, 8), strutM, g); br.position.set(0, -L * 0.42, -0.4); br.rotation.x = 0.75;
    for (const o of wheels) { const t = add(new THREE.CylinderGeometry(r, r, w, 22), tyre, g); t.rotation.z = Math.PI / 2; t.position.set(o, -L, 0); const h = add(new THREE.CylinderGeometry(r * 0.5, r * 0.5, w + 0.02, 14), strutM, g); h.rotation.z = Math.PI / 2; h.position.copy(t.position); }
    legs.push({ g, fold }); };
  leg(-2.55, 21.6, -0.1, 0.35, [-0.34, 0, 0.34], 0.24, ['z', 1.45]); leg(2.55, 21.6, -0.1, 0.35, [-0.34, 0, 0.34], 0.24, ['z', -1.45]); leg(0, 9.6, -0.45, 0.32, [-0.2, 0.2], 0.2, ['x', 1.5]);

  // ---------- drag chute ----------
  const chute = new THREE.Group(); chute.visible = false; root.add(chute);
  { const cc = document.createElement('canvas'); cc.width = 512; cc.height = 128; const g = cc.getContext('2d'); g.fillStyle = '#f0641e'; g.fillRect(0, 0, 512, 128); g.strokeStyle = 'rgba(110,30,5,.55)'; g.lineWidth = 2;
    for (let i = 0; i <= 512; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); } for (let i = 0; i < 128; i += 9) { g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
    const t = new THREE.CanvasTexture(cc); t.colorSpace = THREE.SRGBColorSpace; const pts = []; for (let i = 0; i <= 14; i++) { const a = 0.13 + i / 14 * 1.55; pts.push(new THREE.Vector2(Math.sin(a) * 6, Math.cos(a) * 4)); }
    const lg = new THREE.LatheGeometry(pts, 32); lg.rotateX(Math.PI / 2); const m = add(lg, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9, emissive: 0x401000 }), chute); m.position.z = 24;
    const lp = []; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; lp.push(0, 0, 0, Math.cos(a) * 6, Math.sin(a) * 6, 24); }
    const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)), new THREE.LineBasicMaterial({ color: 0xd9762f })); chute.add(l); chute.position.set(0, 0.6, 27 - NOSE); }

  // ---------- shadow on the ground, used close to it ----------
  const sc = document.createElement('canvas'); sc.width = 128; sc.height = 256; { const g = sc.getContext('2d'); g.filter = 'blur(2px)'; g.fillStyle = '#000'; const X = x => (x / 20 + 0.5) * 128, Y = s => (s + 1) / 35 * 256;
    for (const q of [-1, 1]) { g.beginPath(); g.moveTo(X(0), Y(0)); for (let s = 1; s < 18; s++) g.lineTo(X(q * lerpTable(BODY, s)[0]), Y(s)); g.lineTo(X(q * 3.9), Y(21)); g.lineTo(X(q * 4.75), Y(18.3)); g.lineTo(X(q * 5.6), Y(21.5)); g.lineTo(X(q * 8.4), Y(27)); g.lineTo(X(q * 8), Y(28.6)); g.lineTo(X(q * 5.5), Y(30.8)); g.lineTo(X(q * 4), Y(30.8)); g.lineTo(X(q * 1.2), Y(29.8)); g.lineTo(X(0), Y(32.5)); g.fill(); } }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(20, 35).rotateX(-Math.PI / 2).translate(0, 0, 16.5 - NOSE), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60, fog: false }));
  shadow.renderOrder = 20;

  function update(s, dt) {
    root.position.set(0, s.y, 0); root.rotation.set(s.pitchRad, -s.headingRad, -s.bankDeg * Math.PI / 180);
    const ab = s.afterburnerLevel || 0, thin = Math.min(1, s.y / 24000);
    flameMat.uniforms.uT.value += dt; flameMat.uniforms.uPow.value = ab;
    flames.forEach((f, i) => { f.visible = ab > 0.01 && !s.engines[i].unstarted; f.scale.set(1 + thin * 0.55, 1 + thin * 0.55, (0.35 + 0.65 * ab) * (1 + thin * 0.5)); });
    glows.forEach((g, i) => { g.visible = ab > 0.01 && !s.engines[i].unstarted; g.scale.setScalar(2.2 + 2.6 * ab); g.material.opacity = 0.55 * ab; });
    hot.color.setRGB(0.25 * s.throttle + 1.6 * ab, 0.05 * s.throttle + 0.75 * ab, 0.02 + 0.3 * ab);
    spikes.forEach((k, i) => { k.position.z = 20.9 - NOSE + s.engines[i].spikeIn * 0.0254; });
    legs.forEach(l => { l.g.visible = s.gear > 0.02; l.g.rotation[l.fold[0]] = l.fold[1] * (1 - s.gear); });
    chute.visible = s.chute > 0.02; chute.scale.set(0.15 + 0.85 * s.chute, 0.15 + 0.85 * s.chute, 0.4 + 0.6 * s.chute);
  }
  return { root, shadow, update, materials: { paint, plain, glass, dark, metal }, dimensions: { NOSE, LEN, HALF, NAC_X } };
}
