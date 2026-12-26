// The map in a mission: where she is, where she has been, the target, the runway and the missiles. The flight waits while it is open.
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const N = 1024, FINE = 256, WAYS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
/** The colour of the made-up country at one spot: sea, lowland, hills, snow, and sand south of the Mediterranean. */
export function ground(h, z) { if (h <= 0) return mix([58, 112, 138], [30, 66, 98], -h / 200); const low = mix([104, 128, 82], [205, 178, 128], (z - 300000) / 60000); return h < 700 ? mix(low, [138, 128, 92], h / 700) : mix([138, 128, 92], [236, 238, 240], (h - 700) / 1300); }
/** What to do to face the next place, in words. */
export function steer(s, at) { const b = Math.atan2(at.x - s.x, -(at.z - s.z)) * 180 / Math.PI, d = ((b - s.headingDeg + 540) % 360) - 180, a = Math.abs(d); return { compass: WAYS[Math.round((b + 360) % 360 / 45) % 8], turn: a < 8 ? 'It is straight ahead.' : a > 150 ? 'It is behind you. Turn around.' : `Turn ${d > 0 ? 'right' : 'left'}${a < 30 ? ' a little' : ''}.`, miles: Math.hypot(at.x - s.x, at.z - s.z) / 1609.34 }; }

export function createMap(game, now) {
  const root = el('section', 'we-map'), sheet = el('div', 'we-sheet'), canvas = el('canvas'), side = el('div', 'we-side'), name = el('h2'), turn = el('p'), far = el('p', 'we-far'), key = el('p', 'we-key'), tabs = el('div', 'we-tabs'), views = ['Near you', 'Whole trip'], kept = new Map(); let zoom = 0, open = false, was = false, trail = [];
  const press = (text, fn, cls) => { const b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }, choices = views.map((t, i) => press(t, () => { zoom = i; draw(); })), close = press('Back to the flight', () => shut(), 'we-go');
  canvas.width = canvas.height = N; canvas.setAttribute('aria-hidden', 'true'); root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Mission map'); tabs.append(...choices); sheet.append(canvas); side.append(tabs, name, far, turn, key, close); root.append(sheet, side); document.body.append(root);
  const button = game.controls.addButton({ id: 'mission-map', label: 'Map', onPress: () => show() }); button.setVisible(false);

  function goal() { const { mission, plan } = now(), p = mission.state.phase, t = plan.sites.find(s => s.name === mission.state.camera.targetName) || plan.sites[0]; return p === 'exit' || p === 'landing' ? { name: 'Runway', x: 0, z: 0 } 
    : plan.gate && (p === 'takeoff' || p === 'climb') ? plan.gate : t; }
  function land(k, x, z, half) {
    const real = game.places[game.place]; if (real.paint) return real.paint(k, N, x, z, half);
    const id = [x, z, half].map(Math.round).join(); let c = kept.get(id);
    if (!c) { c = el('canvas'); c.width = c.height = FINE; const q = c.getContext('2d'), d = q.createImageData(FINE, FINE), H = new Float32Array((FINE + 1) ** 2), cell = half * 2 / FINE;
      for (let j = 0; j <= FINE; j++) for (let i = 0; i <= FINE; i++) H[j * (FINE + 1) + i] = game.terrain.baseHeightAt(x - half + i * cell, z - half + j * cell);
      for (let j = 0; j < FINE; j++) for (let i = 0; i < FINE; i++) { const h = H[j * (FINE + 1) + i], slope = h > 0 ? (H[j * (FINE + 1) + i + 1] - h + H[(j + 1) * (FINE + 1) + i] - h) / cell : 0, light = Math.max(.6, Math.min(1.35, 1 + slope * 1.6)), g = ground(h, z - half + j * cell); for (let n = 0; n < 3; n++) d.data[(j * FINE + i) * 4 + n] = g[n] * light; d.data[(j * FINE + i) * 4 + 3] = 255; }
      q.putImageData(d, 0, 0); if (kept.size > 5) kept.clear(); kept.set(id, c); }
    k.imageSmoothingQuality = 'high'; k.drawImage(c, 0, 0, N, N);
  }
  function draw() {
    const { mission, plan } = now(), s = game.state, to = goal(), k = canvas.getContext('2d'); let x = s.x, z = s.z, half = 40000;
    if (zoom) { const all = [...plan.sites, { x: 0, z: 0 }, s], xs = all.map(p => p.x), zs = all.map(p => p.z); x = (Math.min(...xs) + Math.max(...xs)) / 2; z = (Math.min(...zs) + Math.max(...zs)) / 2; half = Math.ceil(Math.max(Math.max(...xs) - x, Math.max(...zs) - z, 40000) * 1.22 / 20000) * 20000; x = Math.round(x / 5000) * 5000; z = Math.round(z / 5000) * 5000; }
    const at = (px, pz) => [((px - x) / half + 1) / 2 * N, ((pz - z) / half + 1) / 2 * N], line = (pts, w, style, dash = []) => { k.lineWidth = w; k.strokeStyle = style; k.setLineDash(dash); k.lineJoin = k.lineCap = 'round'; k.beginPath(); pts.forEach((p, i) => k[i ? 'lineTo' : 'moveTo'](...at(...p))); k.stroke(); k.setLineDash([]); };
    // Words go on last, each in the first free corner beside its mark. Less important ones are left out where it is crowded.
    const words = [], taken = [], word = (text, px, py, rank, size = 28, colour = '#fff') => words.push({ text, px, py, rank, size, colour }), clash = (r) => taken.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
    const write = () => { for (const { text, px, py, rank, size, colour } of words.sort((a, b) => a.rank - b.rank)) { k.font = `600 ${size}px system-ui, sans-serif`; const w = k.measureText(text).width, spots = [[24, -14], [24, 36], [-24 - w, -14], [-24 - w, 36], [-w / 2, -30], [-w / 2, 54], [-w / 2, -64], [-w / 2, 88]].map(([a, b]) => { const l = Math.max(8, Math.min(N - w - 8, px + a)), t = Math.max(size + 4, Math.min(N - 10, py + b)); return [l, t - size, l + w, t + 6]; }), at = spots.find(r => !clash(r)); if (!at) continue; taken.push(at); k.lineWidth = 7; k.strokeStyle = 'rgba(10,12,15,.85)'; k.lineJoin = 'round'; k.strokeText(text, at[0], at[3] - 6); k.fillStyle = colour; k.fillText(text, at[0], at[3] - 6); } };
    land(k, x, z, half); const seen = (px, pz) => px > 0 && px < N && pz > 0 && pz < N;
    if (plan.map?.river) line(plan.map.river, Math.max(5, 1300 / half * N / 2), '#6b5a4c'); for (const l of plan.map?.labels || []) { if (half > 120000 && l.name === 'Red River') continue; const p = at(l.x, l.z); if (seen(...p)) word(l.name, ...p, 3, 28, '#dfe6ea'); }
    if (game.place === 'west') for (const p of game.places.west.places) { if (!['Salt Lake City', 'Wendover', 'Great Salt Lake', 'Provo'].includes(p.name)) continue; const q = at(p.x, p.z); if (seen(...q)) word(p.name, ...q, 4, 26, '#dfe6ea'); }
    for (const r of plan.radars) { const p = at(r.x, r.z); if (!seen(...p)) continue; k.fillStyle = '#ff5747'; k.strokeStyle = '#14161a'; k.lineWidth = 3; k.beginPath(); k.moveTo(p[0], p[1] - 15); k.lineTo(p[0] + 14, p[1] + 11); k.lineTo(p[0] - 14, p[1] + 11); k.closePath(); k.fill(); k.stroke(); }
    if (trail.length > 1) line([...trail, [s.x, s.z]], 5, 'rgba(255,255,255,.85)'); line([[s.x, s.z], [to.x, to.z]], 5, '#ffd27a', [16, 14]);
    { const p = at(0, 0); if (seen(...p)) { k.fillStyle = '#f26a21'; k.strokeStyle = '#14161a'; k.lineWidth = 3; k.fillRect(p[0] - 11, p[1] - 11, 22, 22); k.strokeRect(p[0] - 11, p[1] - 11, 22, 22); taken.push([p[0] - 14, p[1] - 14, p[0] + 14, p[1] + 14]); word('Runway', ...p, 2); } }
    for (const t of plan.sites) { const p = at(t.x, t.z), hit = !!(mission.state.bomb?.runs[t.id] || mission.state.photos?.[t.id]); if (!seen(...p)) continue; k.save(); k.translate(...p); k.rotate(Math.PI / 4); k.strokeStyle = '#14161a'; k.lineWidth = 10; k.strokeRect(-13, -13, 26, 26); k.strokeStyle = hit ? '#9fe3b4' : '#ffd27a'; k.lineWidth = 5; k.strokeRect(-13, -13, 26, 26); k.restore(); taken.push([p[0] - 18, p[1] - 18, p[0] + 18, p[1] + 18]); word(t.name + (hit ? ', done' : ''), ...p, 1, 28, hit ? '#9fe3b4' : '#ffd27a'); }
    { const [jx, jy] = at(s.x, s.z); k.save(); k.translate(jx, jy); k.rotate(s.headingRad); k.fillStyle = '#0d0e10'; k.strokeStyle = '#fff'; k.lineWidth = 5; k.beginPath(); const shape = game.craft === 'sr-71' ? [[0, -34], [8, -4], [19, 18], [0, 12]] : [[0, -30], [5, -20], [5, -9], [38, 14], [38, 20], [5, 6], [4, 22], [14, 31], [14, 35], [0, 31]]; [...shape, ...shape.slice(1, -1).reverse().map(([a, b]) => [-a, b])].forEach((p, i) => k[i ? 'lineTo' : 'moveTo'](...p)); k.closePath(); k.stroke(); k.fill(); k.restore(); taken.push([jx - 34, jy - 34, jx + 34, jy + 34]); word('You', jx, jy, 0, 30); }
    { k.save(); k.translate(N - 52, 64); k.fillStyle = '#fff'; k.strokeStyle = '#14161a'; k.lineWidth = 6; k.beginPath(); k.moveTo(0, -36); k.lineTo(13, 0); k.lineTo(-13, 0); k.closePath(); k.stroke(); k.fill(); k.restore(); k.fillStyle = '#fff'; k.font = '600 32px system-ui, sans-serif'; k.textAlign = 'center'; k.strokeStyle = '#14161a'; k.lineWidth = 6; k.strokeText('N', N - 52, 98); k.fillText('N', N - 52, 98); k.textAlign = 'left'; taken.push([N - 90, 0, N, 110]); }
    write();
    choices.forEach((b, i) => b.setAttribute('aria-pressed', i === zoom)); const t = steer(s, to), mins = t.miles / Math.max(60, s.speed * 2.23694) * 60; name.textContent = to.name; far.textContent = `${t.miles < 10 ? t.miles.toFixed(1) : Math.round(t.miles)} miles ${t.compass}` + (s.speed > 60 ? `, ${mins < 1.5 ? 'about a minute' : `about ${Math.round(mins)} minutes`} away.` : '.'); turn.textContent = s.onGround ? 'Take off first.' : t.turn;
    key.textContent = `The white line is where you have been. The dashed line is the way to go.${plan.radars.length ? ' Red triangles are missiles.' : ''}`;
  }
  const ready = () => now().flying && !game.stage && !game.state.crashed;
  function show() { if (open || game.paused || !ready()) return; open = true; was = game.paused; game.paused = true; root.hidden = false; draw(); close.focus({ preventScroll: true }); }
  function shut() { if (!open) return; open = false; root.hidden = true; game.paused = was; }
  return { ready, show, toggle: () => open ? shut() : show(), jump() { trail = []; },
    update(s) { button.setVisible(ready()); if (s.onGround && s.speed < 1) return; const l = trail.at(-1); if (!l || Math.hypot(l[0] - s.x, l[1] - s.z) > 1500) { trail.push([s.x, s.z]); if (trail.length > 600) trail = trail.filter((_, i) => i % 2 === 0); } } };
}
