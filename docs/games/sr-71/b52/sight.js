// The bombsight: a view straight at where the bombs would land, and a small card that says which way to steer and when to drop.
// By day it is a lens. At night it stands in for the radar picture the real crew bombed by.
import { predict, place } from './bombs.js';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export function createSight(game, getMission, getPlan, shake) {
  const T = game.THREE, V = new T.Vector3(), root = el('div', 'bs'), glass = el('div', 'bs-glass'), card = el('div', 'bs-card'), big = el('b'), line = el('span'), bar = el('div', 'bs-pdi'), needle = el('i'), box = el('div', 'bs-box'); let fov = 30, before = 'chase', near = null, watched = 0;
  glass.innerHTML = '<svg viewBox="-100 -100 200 200" aria-hidden="true"><circle r="96"/><circle r="26"/><path d="M-96 0H-8M8 0H96M0 -96V-8M0 8V96"/><path d="M-26 -4V4M26 -4V4M-52 -3V3M52 -3V3M-4 -26H4M-4 26H4M-3 -52H3M-3 52H3"/></svg>'; box.append(el('span', '', 'Target')); glass.append(box); const NS = 'http://www.w3.org/2000/svg', homes = document.createElementNS(NS, 'svg'), blocks = [0, 1, 2].map(() => { const q = document.createElementNS(NS, 'polygon'); homes.append(q); return q; }), word = el('span', 'bs-word', 'Homes'); homes.classList.add('bs-homes'); glass.prepend(homes); glass.append(word); bar.append(el('u'), needle); card.append(big, line, bar); root.append(glass, card); root.hidden = true; card.hidden = glass.hidden = true;
  const target = () => { const m = getMission(), p = getPlan(); return p.raid ? p.sites.find(s => s.name === m.state.camera.targetName) : null; };
  const eyes = () => { const r = getMission().state.bomb; return getPlan().night && r?.landing; };   // at night the crew watches the flashes themselves
  const looking = () => { const m = getMission(); return m.state.bomb?.stage === 'away' || m.state.bomb?.falling.length > 0; };
  function view(c, s, dt, snap) {
    const site = target(), m = getMission(), k = snap ? 1 : 1 - Math.exp(-dt * 3), h = s.headingRad; c.position.set(0, s.y - 3, 0); c.near = 60; if (!site) return;
    const aim = looking() ? site : predict(s, site.y || 0, getPlan().bombs * getPlan().gap); V.set(aim.x - s.x, site.y || 0, aim.z - s.z); const far = V.distanceTo(c.position), off = Math.hypot(site.x - aim.x, site.z - aim.z);
    c.up.set(Math.sin(h), 0, -Math.cos(h)); c.lookAt(V); c.up.set(0, 1, 0);
    const want = clamp(Math.max(2 * Math.atan(off * 1.25 / far), 2 * Math.atan(Math.max(site.long, site.wide, 700) * (eyes() ? 1.5 : .75) / far)) * 57.3 * (c.aspect < 1 ? 1.5 : 1), 4, 52); fov += (want - fov) * k; if (snap) fov = want; c.fov = fov;
  }
  /** Beside the far end of the target and close to the ground, looking back along it as the bombs come walking toward the camera. */
  function strike(c, s, dt) {
    const site = getPlan().sites.find(q => q === near) || target(); if (!site) return; const plan = getPlan(), p = place(site, plan.bombs * plan.gap * 110 + 560, 420), y = Math.max(site.y || 0, game.terrain.surfaceAt(p.x, p.z)) + 125; watched += dt; const tall = c.aspect < 1 ? 1.35 : 1, k = Math.min(1, watched / 9), look = place(site, -site.long * .1, 0);
    c.position.set((p.x - look.x) * tall + look.x - s.x, y + 30 * k, (p.z - look.z) * tall + look.z - s.z); c.lookAt(look.x - s.x, (site.y || 0) + 60 + 150 * k, look.z - s.z); c.fov = 52; c.near = 4; const q = still ? 0 : shake() * .006, t = performance.now() / 1000; if (q > .0002) { c.rotateX(Math.sin(t * 61) * q); c.rotateY(Math.sin(t * 47) * q); c.rotateZ(Math.sin(t * 39) * q * .7); }
    game.focus = { x: p.x, y: site.y || 0, z: p.z };
  }
  /** The four corners, in screen pixels, of a rectangle on the ground in the target's own measure. */
  function corners(s, site, along, across, long, wide) {
    const w = innerWidth, h = innerHeight, c = game.camera; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([l, r]) => { const p = place(site, along + l * long / 2, across + r * wide / 2); V.set(p.x - s.x, site.y || 0, p.z - s.z).applyMatrix4(c.matrixWorldInverse); const z = V.z; V.applyMatrix4(c.projectionMatrix); return z > 0 ? null : [(V.x + 1) / 2 * w, (1 - V.y) / 2 * h]; });
  }
  function frame(s, site) {
    const w = innerWidth, h = innerHeight; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of corners(s, site, 0, 0, site.long, site.wide)) { if (!q) return null; const [x, y] = q; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return x1 < 0 || y1 < 0 || x0 > w || y0 > h ? null : [x0 - 8, y0 - 8, x1 - x0 + 16, y1 - y0 + 16];
  }
  const text = (e, t) => { if (e.textContent !== t) e.textContent = t; };
  return {
    root, view, eyes, strike, film(site) { near = site; watched = 0; if (game.view !== 'sight' && game.view !== 'strike') before = game.view; game.setView('strike'); },
    open() { if (game.view !== 'sight') { before = game.view; game.setView('sight'); } }, close() { if (game.view === 'sight' || game.view === 'strike') game.setView(before); }, toggle() { game.view === 'sight' ? this.close() : this.open(); },
    update(s, active, panelUp) {
      if (game.view !== 'strike') game.focus = null; document.body.classList.toggle('bs-strike', game.view === 'strike');
      const m = getMission(), p = getPlan(), b = m.state.bomb, site = target(), sight = active && game.view === 'sight', run = active && !!site && !b.ask && m.state.phase === 'recon' && (b.stage !== 'far' || b.secs != null && b.secs < 100 && b.secs > -8 || b.falling.length > 0), on = !panelUp && (run || sight && !b.ask);
      document.body.classList.toggle('bs-night', sight && !!p.night && !panelUp && !eyes()); document.body.classList.toggle('bs-on', sight && !panelUp); document.body.classList.toggle('bs-run', on); root.hidden = !on && !sight || panelUp; card.hidden = !on; glass.hidden = !sight; if (root.hidden || !site) return run;
      const falling = looking(), d = b.steerDeg, way = d > 0 ? 'right' : 'left', close = Math.abs(b.across) < site.wide * .2, secs = b.secs == null ? null : Math.max(0, Math.round(b.secs));
      let a = '', t = '', tone = '';
      if (falling) { const n = b.falling[0], left = n ? Math.max(0, Math.ceil(predict({ x: n.x, y: n.y, z: n.z, velocity: { x: n.vx, y: n.vy, z: n.vz } }, site.y || 0).t)) : 0; a = b.landing ? 'Bombs landing' : `Bombs falling: ${left} ${left === 1 ? 'second' : 'seconds'}`; t = b.landing || p.school ? 'Watch where they land.' : 'There is no calling them back now.'; }
      else if (secs == null || m.state.phase !== 'recon') { a = 'Bombsight'; t = 'The target is still far away.'; }
      else {
        const steer = close ? 'Lined up. Hold her there.' : Math.abs(d) < .35 ? `A touch ${way}.` : `Steer ${way}.`; t = steer;
        if (b.good && b.doors) { a = 'Drop now!'; tone = 'good'; } else if (b.along < -site.long * .3 && b.doors) { a = 'Too late. Don\'t drop.'; tone = 'bad'; t = 'You are past the target.'; } else { a = secs > 99 ? `Target in ${Math.round(secs / 60)} minutes` : `Drop in ${secs}`; tone = close ? 'near' : ''; }
      }
      text(big, a); text(line, t); card.dataset.tone = tone; bar.hidden = falling; needle.style.transform = `translateX(${(clamp(d / 5, -1, 1) * 50).toFixed(1)}cqw) translateX(-50%)`;
      if (sight) { glass.dataset.tone = falling ? 'falling' : tone; const f = frame(s, site); box.hidden = !f || f[2] > innerWidth * 1.5; if (!box.hidden) Object.assign(box.style, { transform: `translate(${f[0].toFixed(1)}px, ${f[1].toFixed(1)}px)`, width: f[2].toFixed(1) + 'px', height: f[3].toFixed(1) + 'px' }); let named = false; blocks.forEach((q, i) => { const r = !eyes() && site.homes?.[i], k = r && corners(s, site, ...r); q.style.display = k && k.every(Boolean) ? '' : 'none'; if (q.style.display) return; q.setAttribute('points', k.map(v => v.map(n => n.toFixed(1)).join()).join(' ')); if (!i) { named = true; word.style.transform = `translate(${((k[0][0] + k[2][0]) / 2 - 32).toFixed(1)}px, ${((k[0][1] + k[2][1]) / 2 - 12).toFixed(1)}px)`; } }); word.hidden = !named; box.hidden ||= eyes(); }
      return run;
    }
  };
}
