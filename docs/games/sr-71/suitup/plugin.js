// The pilot suits up before the first flight each time the game is opened. Skippable, and in the menu to see again.
import { buildStage } from './stage.js';
import { paintNose } from './noseart.js';
import { STEPS, LADDER } from './story.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
let game, ui, work, stage, seen = false, open = false, fly = false, step = 0, jet, moving = false, waiting = false, last = 0;

/** Does up to `ms` of the building work. Returns true when the scene is ready. */
function build(ms) { if (stage) return true; if (!jet) return false; work ||= buildStage(game.THREE, game.renderer, jet); const end = performance.now() + ms; do { const r = work.next(); if (r.done) { stage = r.value; work = null; return true; } } while (performance.now() < end); return false; }
function button(text, fn, quiet) { const b = el('button', quiet ? 'su-quiet' : '', text); b.type = 'button'; b.addEventListener('click', fn); return b; }
function sound(id) {
  const s = game.sound, ctx = s?.context; if (!ctx || s.on === false) return;
  try { const long = id === 'air', n = ctx.sampleRate * (long ? 2.2 : 0.07) | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (long ? Math.min(1, i / n * 8) * (1 - i / n) * 0.25 : Math.exp(-i / n * 9) * 0.6);
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(); src.buffer = b; f.type = 'bandpass'; f.frequency.value = long ? 3200 : 1900; f.Q.value = long ? 0.6 : 3; src.connect(f).connect(ctx.destination); src.start(); } catch { /* silence is fine */ }
}
function page(i) {
  step = i; const s = STEPS[i], end = i === STEPS.length - 1, h = el('h2', '', s.title); h.tabIndex = -1;
  const kids = [el('p', 'su-count', `Suiting up, ${i + 1} of ${STEPS.length}`), h, ...s.text.map(t => el('p', '', t))];
  if (s.ladder) { const l = el('ul', 'su-ladder'); l.setAttribute('aria-label', 'How high each one flies'); for (const r of LADDER) { const e = el('li', r.you ? 'su-you' : ''), b = el('b', '', r.name); b.append(el('span', '', r.note)); e.append(b); e.style.bottom = r.feet / 328000 * 94 + '%'; b.style.transform = `translateY(${-r.nudge || 0}px)`; l.append(e); } kids.splice(3, 0, l); }
  const row = el('div', 'su-row'); row.append(button(end ? (fly ? 'Start the flight' : 'Done') : s.next, end ? finish : () => go(i + 1))); if (!end) row.append(button('Skip', finish, true)); kids.push(row);
  ui.card.replaceChildren(...kids); ui.card.scrollTop = 0; stage.set(s.shot); h.focus({ preventScroll: true });
}
const leap = i => ['helmet', 'dog', 'test', 'crew', 'high'].includes(STEPS[i].shot);                     // these change place, so fade between them
function go(i) { if (moving) return; if (!leap(i)) return page(i); moving = true; ui.fade.classList.add('on'); setTimeout(() => { moving = false; if (open) page(i); ui.fade.classList.remove('on'); }, 380); }
function show(thenFly) {
  open = seen = true; fly = thenFly; waiting = true; game.paused = true; game.preflight = fly; ui.root.hidden = false; document.body.classList.add('suiting'); ui.fade.classList.add('on');
  const row = el('div', 'su-row'); row.append(button('Skip', finish, true)); ui.card.replaceChildren(el('p', '', 'Getting the suits ready...'), row);
}
function ready() { waiting = false; ui.fade.classList.remove('on'); stage.setStill(matchMedia('(prefers-reduced-motion: reduce)').matches); game.stage = stage; last = 0; page(0); }
function finish() { if (!open) return; open = waiting = game.preflight = false; game.stage = null; ui.root.hidden = true; document.body.classList.remove('suiting'); ui.fade.classList.remove('on'); if (fly) game.paused = false; ui.card.replaceChildren(); if (game.view === VIEW) visit(true); }
// The view of the instructor's seat during a flight.
const VIEW = 'instructor';
function visit(on) { if (open) return; if (on) { build(Infinity); stage.setStill(matchMedia('(prefers-reduced-motion: reduce)').matches); stage.set('crew'); game.stage = stage; last = 0; } else if (game.stage === stage) game.stage = null; document.body.classList.toggle('visiting', on); }

export default {
  id: 'suitup',
  init(g) {
    game = g; try { paintNose(g.THREE, g.jet.root); } catch (e) { console.warn('nose art', e); }
    const css = el('link'); css.rel = 'stylesheet'; css.href = new URL('./suitup.css', import.meta.url).href; document.head.append(css);
    const root = el('div', 'su'), card = el('section', 'su-card'), fade = el('div', 'su-fade'); root.hidden = true; card.setAttribute('aria-live', 'polite'); root.append(card, fade); document.body.append(root); ui = { root, card, fade };
    g.registerView(VIEW, g.views.chase, 'Instructor', () => game.craft === 'sr-71'); g.on('view', e => visit(e.name === VIEW));
    // Leaving before takeoff needs no question. When looked at again mid-mission, the scene closes so the question in the menu can be seen.
    window.addEventListener('click', e => { if (open && !fly && e.target.closest?.('.bd-back')) finish(); }, true);
    const row = document.querySelector('#menu .row.small'); if (row) { const b = el('button', '', 'See the flight suit'); b.type = 'button'; b.id = 'opt-suit'; b.addEventListener('click', () => show(false)); row.append(b); }
  },
  update(dt, state) {
    if (!jet && game.craft === 'sr-71' && state.gear > 0.99 && state.onGround) { jet = game.jet.root.clone(true); jet.userData = { stand: state.y - game.terrain.surfaceAt(state.x, state.z) }; }
    if (!seen && !game.paused && game.craft === 'sr-71') { if (!jet) { jet = game.jet.root.clone(true); jet.userData = { stand: 0 }; } show(true); }
    const now = performance.now(), real = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    if (!open && game.stage && game.view === VIEW) { stage.frame(real); stage.view(Math.min(1, Math.max(0, state.altFt / 70000)), state.rollRad, state.pitchRad); stage.fit(innerWidth, innerHeight, { x: innerWidth * 0.12, y: 60, w: innerWidth * 0.76, h: innerHeight - 90 }); return; }
    if (!open) { if (!stage && game.paused) build(7); return; }
    if (!game.paused) { finish(); return; }                                                    // the keyboard's pause key also skips
    if (waiting) { if (build(14)) ready(); return; }
    stage.frame(real).forEach(sound);
    const r = ui.card.getBoundingClientRect(), w = innerWidth, h = innerHeight; stage.fit(w, h, w > h ? { x: 0, y: 0, w: r.left, h } : { x: 0, y: 0, w, h: r.top });
  },
};
