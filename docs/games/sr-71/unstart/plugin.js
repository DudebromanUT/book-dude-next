// Engine surprises. At Mach 3 an SR-71 inlet could spit its shock wave out: a bang, a hard swing toward the dead engine, and half the power gone.
import { createBoom } from '../effects/boom.js';
import { LEVELS, calm, createClock } from './when.js';
const NAMES = ['left', 'right'], clock = createClock(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let ui, boom, side = null, age = 0, busy = 0, slip = 0, wrong = 0, level = 'free';

const levelOf = game => game.mission && game.mission.state.phase !== 'briefing' ? game.level || 'cadet' : 'free';
function begin(game, i) {
  level = levelOf(game); if (!game.flight.unstart(i)) return; const L = LEVELS[level]; side = i; age = busy = wrong = 0; game.normalTime(); boom.blast(0.55); boom.blast(0.35, 0.22);
  ui.buttons.forEach((b, k) => { b.hidden = !L.choose && k !== i; b.disabled = false; b.textContent = `Restart ${NAMES[k]}`; });
  game.hud.message(L.choose ? 'BANG! An engine quit. She swings toward the dead one. Which is it?' : `BANG! The ${NAMES[i]} engine quit. Hold her steady and tap Restart`, 0);
}
function press(game, i) {
  if (side === null || busy) return;
  if (i !== side) { wrong++; busy = 1.5; ui.buttons[i].disabled = true; game.hud.message(`The ${NAMES[i]} engine is running fine. Try the other one`, 0); return; }
  relight(game, `Restarting the ${NAMES[i]} engine...`);
}
function relight(game, text) { game.flight.restart(side); busy = 99; ui.buttons.forEach(b => { b.disabled = true; }); game.hud.message(text, 0); }

export default {
  id: 'unstart',
  init(game) {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('./unstart.css', import.meta.url).href; document.head.append(css);
    const box = document.createElement('div'); box.className = 'un-box'; box.hidden = true;
    const buttons = [0, 1].map(i => { const b = document.createElement('button'); b.type = 'button'; b.addEventListener('pointerdown', e => { e.preventDefault(); press(game, i); }); b.addEventListener('click', e => { if (!e.detail) press(game, i); }); box.append(b); return b; });
    game.hud.root.append(box); ui = { box, buttons }; boom = createBoom(() => game.sound);
    game.on('relit', () => { if (side === null) return; const quick = busy === 99 && age < 7 && !wrong; side = null; boom.blast(0.2); game.hud.message(quick ? 'Quick hands! Both engines are burning' : 'She is back. Both engines are burning', 4); });
    game.on('crash', () => { side = null; });
    game.unstart = i => begin(game, i);                                    // for tests, and for a mission that wants one on cue
  },
  reset() { side = null; slip = 0; clock.reset(); },
  step(dt, state, game) {
    if (side !== null) { if (game.timeScale !== 1) game.normalTime(); return; }
    if (game.guided) return;                                               // a challenge brings its own trouble
    const m = levelOf(game) === 'free' ? null : game.mission.state, i = clock.tick(dt / game.timeScale, calm(state, m), levelOf(game)); if (i !== null) begin(game, i);
  },
  update(dt, state, game) {
    if (side !== null && dt) {
      age += dt; if (busy && busy < 99) { busy = Math.max(0, busy - dt); if (!busy) ui.buttons.forEach((b, k) => { b.disabled = k !== side; }); }
      if (busy !== 99 && age > LEVELS[level].self) relight(game, 'The backup system is restarting it...');
    }
    ui.box.hidden = side === null || game.paused || !!game.stage; document.body.classList.toggle('un-on', side !== null);
    // The nose swings toward the dead engine: a hard first kick, then a steady lean. The jet turns under the chase camera, and the view turns in the cockpit.
    const want = side === null ? 0 : (side ? 1 : -1) * (0.07 + 0.14 * Math.exp(-age * 1.1)); slip += (want - slip) * (1 - Math.exp(-dt * (side === null ? 1.6 : 7)));
    if (Math.abs(slip) < 0.0005 || state.crashed) return;
    game.jet.root.rotation.y -= slip; const c = game.camera, jolt = side === null || still ? 0 : 0.012 * Math.exp(-age * 1.6);
    if (game.view === 'cockpit') c.rotation.y -= slip * (still ? 0.4 : 1);
    if (jolt > 0.0003 && (game.view === 'chase' || game.view === 'cockpit')) { c.rotateX(Math.sin(age * 58) * jolt); c.rotateZ(Math.sin(age * 41) * jolt); }
  },
};
