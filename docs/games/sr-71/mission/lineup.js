// Refuel mode on screen: the view from behind, the ring over the fuel door, the panel, and the switch into and out of the mode.
import { SPEED, BACK, BELOW, ALPHA, FULL } from './tanker.js';
import { RECEPTACLE } from './models-tanker.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const svg = (tag, cls) => { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); if (cls) e.setAttribute('class', cls); return e; };
// The fuel door when the jet sits in the perfect spot, in the tanker's own axes (right, up, back).
const DOOR = [0, -BELOW + RECEPTACLE[1] * Math.cos(ALPHA) - RECEPTACLE[2] * Math.sin(ALPHA), BACK + RECEPTACLE[2] * Math.cos(ALPHA) + RECEPTACLE[1] * Math.sin(ALPHA)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** now() gives the tanker the jet is lining up with, or null. */
export function createLineup(game, tanker, now) {
  const T = game.THREE, V = new T.Vector3(), R = new T.Vector3(), Q = new T.Quaternion(), D = new T.Vector3(), slider = document.getElementById('throttle');
  let on = null, before = 'chase', was = { connected: false, drops: 0, away: false }, shown = {}, parting = null, size = '';
  const root = el('div', 'mx-refuel'), sight = svg('svg', 'mx-sight'), link = svg('line', 'mx-link'), ring = svg('circle', 'mx-ring'), depth = svg('circle', 'mx-depth'), dot = svg('circle', 'mx-door');
  sight.append(link, depth, ring, dot); sight.setAttribute('aria-hidden', 'true');
  const card = el('div', 'mx-boomcard'), advice = el('b'), bar = el('div', 'mx-bar'), fill = el('i'), note = el('span'); advice.setAttribute('role', 'status'); bar.append(fill); card.append(advice, bar, note); root.append(sight, card); root.hidden = true;

  /** A soft clunk or thud, made from one falling note. */
  function knock(hz, secs, loud) {
    const c = game.sound?.context; if (!c || !game.sound.on) return; const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * 0.45, t + secs); g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.001, t + secs); o.connect(g).connect(c.destination); o.start(t); o.stop(t + secs);
  }
  // A point in the tanker's axes, as seen from the jet's spot on the ground (where the camera's zero is).
  const place = (out, t, x, y, z) => { const h = t.headingDeg * Math.PI / 180, s = game.state; return out.set(t.x - s.x - Math.sin(h) * z + Math.cos(h) * x, t.y + y, t.z - s.z + Math.cos(h) * z + Math.sin(h) * x); };
  const door = out => out.set(...RECEPTACLE).applyQuaternion(Q.setFromEuler(game.jet.root.rotation)).add(V.set(0, game.state.y, 0));

  // The camera stays with the tanker more than with the jet, so the jet can be seen to move.
  function view(c, s) {
    const t = now(); if (!t) return game.views.chase(c, s, 0, true);
    const tall = c.aspect < 1, pull = v => clamp(v * 0.55, -7, 7), look = game.controls.look, h = -t.headingDeg * Math.PI / 180 + look.yaw, d = tall ? 44 : 33, e = 0.2 + look.pitch;
    place(D, t, DOOR[0] + pull(t.off.right), DOOR[1] + pull(t.off.up), DOOR[2] + t.off.back - clamp(t.off.back * 0.2, -1.5, 3));
    c.position.set(D.x + Math.sin(h) * Math.cos(e) * d, D.y + Math.sin(e) * d, D.z + Math.cos(h) * Math.cos(e) * d); c.lookAt(D.x, D.y + (tall ? 5 : 2.6), D.z); c.fov = tall ? 58 : 46; c.near = 2;
  }
  const spot = (p, w, h) => { p.applyMatrix4(game.camera.matrixWorldInverse); const z = -p.z; p.applyMatrix4(game.camera.projectionMatrix); return { x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, z }; };
  const put = (e, o) => { for (const k in o) e.setAttribute(k, typeof o[k] === 'number' ? o[k].toFixed(1) : o[k]); };

  function enter(t, difficulty) {
    on = t; parting = null; was = { connected: false, drops: 0, away: false }; before = game.view === 'lineup' || game.view === 'boom' ? 'chase' : game.view;
    game.flight.setChute(false); game.flight.setGear(false); game.flight.ride((dt, input) => t.fly(dt, input)); game.normalTime(); game.controls.setThrottle(0.5); document.body.classList.add('mx-boom'); slider.dataset.level = difficulty; game.setView('lineup');
  }
  function leave() {
    const t = on; on = null; game.flight.ride(null); document.body.classList.remove('mx-boom'); root.hidden = true; game.controls.setThrottle(0.6); if (game.view === 'lineup' || game.view === 'boom') game.setView(before);
    if (t.done) { parting = { x: t.x, y: t.y, z: t.z, headingDeg: t.headingDeg, age: 0 }; knock(520, 0.25, 0.3); }
  }
  /** Called every physics step: takes hold of the jet when a tanker appears, and lets go when it is gone. */
  function sync(difficulty) { const t = now(); if (t === on) return; if (on) leave(); if (t) enter(t, difficulty); }
  /** A new flight or a retry: forget everything without moving the jet. */
  function clear() { parting = null; if (!on) return; on = null; game.flight.ride(null); document.body.classList.remove('mx-boom'); root.hidden = true; if (game.view === 'lineup' || game.view === 'boom') game.setView('chase'); }

  function pose(dt) { // the tanker model, its lights and its boom
    const t = on || parting; tanker.visible = !!t; if (!t) return;
    if (!on) { const h = t.headingDeg * Math.PI / 180, a = parting.age += dt, side = 1.4 * a * a; t.x += Math.sin(h) * SPEED * dt - Math.cos(h) * 2.8 * a * dt; t.z -= Math.cos(h) * SPEED * dt + Math.sin(h) * 2.8 * a * dt; t.y += Math.min(14, 3 * a) * dt; tanker.rotation.z = Math.min(0.35, a * 0.12); if (side > 2500) { parting = null; tanker.visible = false; tanker.rotation.z = 0; } }
    else tanker.rotation.z = 0;
    tanker.position.set(t.x, t.y, t.z); tanker.rotation.y = -t.headingDeg * Math.PI / 180;
    if (!on) return tanker.userData.update(dt, {});
    // Until it plugs in, the boom hangs at the perfect spot for her to come to; then it reaches out and follows the door.
    door(R); const h = t.headingDeg * Math.PI / 180, s = game.state, dx = R.x - (t.x - s.x), dz = R.z - (t.z - s.z), k = t.connected ? 1 : t.aim * t.aim, at = [dx * Math.cos(h) + dz * Math.sin(h), R.y - t.y, -dx * Math.sin(h) + dz * Math.cos(h)].map((v, i) => DOOR[i] + (v - DOOR[i]) * k);
    tanker.userData.update(dt, { at, connected: t.connected, below: -t.off.up, behind: t.off.back, exact: t.window, exactBack: t.windowBack });
  }
  function draw() {
    const t = on, busy = !t || game.paused; root.hidden = busy; if (busy) return;
    if (t.connected && !was.connected) knock(210, 0.28, 0.5); if (t.drops > was.drops) knock(140, 0.45, 0.5); was = { connected: t.connected, drops: t.drops };
    const up = game.controls.opts.invert, words = t.advice.replace('{climb}', up ? 'up' : 'down').replace('{dive}', up ? 'down' : 'up'), state = t.away > 0 ? 'bad' : t.connected ? (words.startsWith('Drifting') ? 'warn' : 'good') : t.aim > 0 ? 'near' : 'far';
    if (shown.words !== words) advice.textContent = shown.words = words; if (shown.state !== state) root.dataset.state = shown.state = state;
    const part = t.connected || t.fuelAdded > 0 && !t.aim ? game.state.fuel : t.aim; fill.style.transform = `scaleX(${part.toFixed(3)})`;
    const say = t.connected ? `Fuel ${Math.round(game.state.fuel * 100)}%` : t.aim > 0 ? 'The boom is reaching for you' : t.fuelAdded > 0 ? `Fuel ${Math.round(game.state.fuel * 100)}%. The boom slipped off. Line up again` : 'Steer the dot into the ring'; if (shown.say !== say) note.textContent = shown.say = say;
    const outside = game.view !== 'cockpit' && game.view !== 'belly'; sight.style.display = outside ? '' : 'none'; if (!outside) return;
    const w = innerWidth, h = innerHeight, a = `0 0 ${w} ${h}`; if (size !== a) sight.setAttribute('viewBox', size = a);
    // The ring is drawn level with the door, so it lines up on screen exactly when the jet is lined up. The outer ring closes in as she gets nearer.
    const p = spot(door(R), w, h), q = spot(place(D, t, DOOR[0], DOOR[1], DOOR[2] + t.off.back), w, h), scale = h / 2 / Math.tan(game.camera.fov * Math.PI / 360) / q.z, r = Math.max(15, t.window * scale), gap = Math.max(0, Math.abs(t.off.back) - t.windowBack * 0.6) * Math.sign(t.off.back);
    put(ring, { cx: q.x, cy: q.y, r }); put(depth, { cx: q.x, cy: q.y, r: r * (gap > 0 ? 1 + Math.min(3.2, gap * 0.2) : 1 / (1 - gap * 0.22)) }); put(dot, { cx: p.x, cy: p.y, r: 7 });
    const far = Math.hypot(p.x - q.x, p.y - q.y), cut = far > r ? r / far : 1; put(link, { x1: p.x, y1: p.y, x2: q.x + (p.x - q.x) * cut, y2: q.y + (p.y - q.y) * cut });
  }
  // In this mode the slider springs back to the middle, like the stick, so letting go means "stay here".
  const rest = () => { if (on) game.controls.setThrottle(0.5); };
  for (const n of ['pointerup', 'pointercancel']) slider.addEventListener(n, rest);
  addEventListener('keyup', e => { if (/^[ws]$/i.test(e.key)) rest(); });
  game.registerView('lineup', view, 'Behind', () => !!now());
  return { root, sync, clear, pose, draw, get active() { return on; } };
}
