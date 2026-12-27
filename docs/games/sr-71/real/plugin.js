// The harder level flies the SR-71 closer to the real one. The jet's limits are in js/flight.js (REAL), the rules in rules.js; this file explains and shows them.
import { createWatch, isReal, HOT_C } from './rules.js';
import { createBoom } from '../effects/boom.js';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const watch = createWatch(), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SAY = {
  rotate: ['At 180 knots, ease the nose up. She lifts off at about 210', 5],
  hang: ['Stuck near Mach 1? Dip the nose 5 to 10 degrees, dive through to Mach 1.2, then climb', 8],
  hot: [`Engine inlets are over ${HOT_C} °C, the real limit. Ease the power back`, 6],
  chop: ['Easy! At this speed, pull the power back slowly or an engine will quit', 6],
  speed: ['Hold about 175 knots. On this level you do the landing yourself', 6],
  flare: ['Now raise the nose gently and let her settle', 5],
  teb: ['Only 4 TEB shots left. Each afterburner light uses one', 5],
};
const WHY = { 'chop-unstart': 'That engine quit because the power came off too fast. Ease it back', 'hot-unstart': `That engine quit because it ran too hot. Stay under ${HOT_C} °C` };
const LESSON = [
  'This is closer to how the real jet flew. Here is what changes.',
  ['Mach 1', 'With full tanks she hangs just below it. Dip the nose, dive through, then climb.'],
  ['Turns', 'At Mach 3 she can bank only 45 degrees. Turning around takes over 100 miles, so turn early.'],
  ['Heat', `Keep the inlet under ${HOT_C} °C. Too hot for too long, and an engine quits.`],
  ['Power', 'At high speed, move it slowly. Each afterburner light uses one shot of TEB, a fluid that catches fire in air. You have 15 for each engine.'],
  ['Landing', 'There is no air brake, and nobody raises the nose for you. Come in at about 175 knots.'],
];
let ui, boom, mission = null, told = false, why = null, whyAt = 0, slip = 0;

function lesson(game) {
  told = true; game.paused = true; const card = el('section', 'mx-card'), list = el('dl', 're-list'), go = el('button', 'mx-go', 'Fly'), row = el('div', 'mx-row'); go.type = 'button';
  for (const [a, b] of LESSON.slice(1)) list.append(el('dt', '', a), el('dd', '', b));
  go.addEventListener('click', () => { ui.panel.hidden = true; game.resume(); }); row.append(go); card.append(el('h2', '', 'Flying her for real'), el('p', '', LESSON[0]), list, row); ui.panel.replaceChildren(card); ui.panel.hidden = false; go.focus({ preventScroll: true });
}
function sync(game) {
  const real = isReal(game), now = real ? game.mission : null; if (now === mission && game.flight.real === real) return;
  if (now !== mission || !real) { mission = now; game.flight.setReal(real); watch.reset(); why = null; }
  else game.flight.setReal(real);
  document.body.classList.toggle('real-on', real);
}

export default {
  id: 'real',
  init(game) {
    const css = el('link'); css.rel = 'stylesheet'; css.href = new URL('./real.css', import.meta.url).href; document.head.append(css);
    const cell = label => { const d = el('div', 're-cell'), b = el('b', '', '0'); d.append(b, el('span', '', label)); document.getElementById('dials').append(d); return b; };
    const over = el('div', 'mx mx-over'), panel = el('div', 'mx-panel'); panel.hidden = true; over.append(panel); document.body.append(over);
    ui = { panel, keas: cell('knots'), cit: cell('inlet °C'), teb: cell('TEB shots') }; boom = createBoom(() => game.sound);
    game.on('burner', d => { if (d.ok) boom.blast(0.12); else game.hud.message(`No TEB left. The ${d.side ? 'right' : 'left'} afterburner will not light`, 5); });
    game.on('relit', () => { if (why) whyAt = 4.2; });
    game.on('crash', () => { why = null; whyAt = 0; });
  },
  reset(state, game) { slip = 0; why = null; whyAt = 0; if (game.flight.real) { watch.reset(true); for (const i of [0, 1]) state.teb[i] = Math.max(6, state.teb[i]); } },   // a retry never starts without enough to get home
  step(dt, state, game) {
    sync(game); if (!game.flight.real) return;
    const t = game.mission.state, busy = !!t.tanker || ['track', 'launch'].includes(t.threat.level);
    for (const e of watch.step(dt, dt / game.timeScale, state, busy)) {
      if (WHY[e]) { game.unstart?.(Math.random() < 0.5 ? 0 : 1); why = WHY[e]; }
      else { if (e === 'hot' || e === 'hang') game.normalTime(); game.hud.message(...SAY[e]); }
    }
  },
  update(dt, state, game) {
    sync(game); const real = game.flight.real;
    if (real && !told && !game.paused && !game.preflight && !game.stage) lesson(game);
    if (!game.paused || !real) ui.panel.hidden = true;                       // the keyboard's pause key also closes it
    if (!real) return;
    const put = (b, v) => { if (b.textContent !== v) b.textContent = v; };
    put(ui.keas, String(Math.round(state.keas))); put(ui.cit, String(Math.round(state.citC))); put(ui.teb, String(Math.min(...state.teb)));
    ui.cit.parentElement.classList.toggle('re-hot', state.citC > HOT_C); ui.teb.parentElement.classList.toggle('re-hot', Math.min(...state.teb) <= 4);
    if (whyAt && dt && (whyAt -= dt / game.timeScale) <= 0) { whyAt = 0; if (why) game.hud.message(why, 6); why = null; }
    // One afterburner lit and the other not yet: the nose swings away from the one that caught.
    const [l, r] = state.engines, want = state.crashed || l.unstarted || r.unstarted ? 0 : (l.lit - r.lit) * 0.035; slip += (want - slip) * (1 - Math.exp(-dt * 6));
    if (Math.abs(slip) > 0.0005 && !state.crashed) { game.jet.root.rotation.y -= slip; if (game.view === 'cockpit' && !still) game.camera.rotation.y -= slip; }
  },
};
