// The terrier instructor on the radio: a bubble with a short remark, and a small woof. What it says is in lines.js.
import { drawBadge } from '../suitup/noseart.js';
import { LINES, createTalker } from './lines.js';
const KEY = 'terrier-talks', talk = createTalker(); let game, ui, now = 0, until = 0, on = true, was = {}, idle = 0;

const load = () => { try { const v = game.arcade ? game.arcade.get(KEY) : JSON.parse(localStorage.getItem('sr-71:' + KEY)); return v !== false; } catch { return true; } };
const store = v => { try { game.arcade ? game.arcade.set(KEY, v) : localStorage.setItem('sr-71:' + KEY, JSON.stringify(v)); } catch { /* not saved */ } };
const aboard = () => on && game.craft === 'sr-71' && !game.paused && !game.stage && !game.state.crashed && !document.body.classList.contains('mx-boom');
function woof(urgent) {
  const c = game.sound?.context; if (!c || !game.sound.on) return; const t = c.currentTime + 0.02;
  for (let i = 0; i < (urgent ? 2 : 1); i++) { const a = t + i * 0.19, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(330, a); o.frequency.exponentialRampToValueAtTime(520, a + 0.03); o.frequency.exponentialRampToValueAtTime(210, a + 0.13); f.type = 'bandpass'; f.frequency.value = 850; f.Q.value = 1.1; g.gain.setValueAtTime(0.0001, a); g.gain.linearRampToValueAtTime(0.22, a + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, a + 0.15); o.connect(f).connect(g).connect(c.destination); o.start(a); o.stop(a + 0.17); }
}
function put(r) { if (!r) return; ui.text.textContent = r.text; ui.box.classList.add('on'); ui.box.classList.toggle('ra-now', r.urgent); until = now + r.secs; idle = 0; woof(r.urgent); }
const flying = () => !!game.mission && game.mission.state.phase !== 'briefing';
// In a mission over real history the terrier only helps with the flying. No jokes there.
const say = key => { if (aboard() && (!flying() || LINES[key]?.p === 3 || key === 'lowfuel')) put(talk.say(key, now)); };
const quiet = () => { until = 0; talk.hush(); ui.box.classList.remove('on'); };

export default {
  id: 'radio',
  init(g) {
    game = g; const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('./radio.css', import.meta.url).href; document.head.append(css);
    const box = document.createElement('div'), face = document.createElement('canvas'), text = document.createElement('p'); box.className = 'ra'; box.setAttribute('role', 'status'); box.setAttribute('aria-label', 'Terrier instructor on the radio'); face.width = face.height = 512; drawBadge(face.getContext('2d')); box.append(face, text); g.hud.root.append(box); ui = { box, text }; on = load();
    const b = document.createElement('button'), name = () => { b.textContent = 'Terrier on the radio: ' + (on ? 'on' : 'off'); }; b.type = 'button'; name(); b.addEventListener('click', () => { on = !on; store(on); name(); if (!on) quiet(); }); document.getElementById('opt-sound').after(b);
    for (const [event, key] of [['takeoff', 'takeoff'], ['strain', 'strain'], ['unstart', 'unstart'], ['relit', 'relit'], ['pullup', 'pullup'], ['lowfuel', 'lowfuel']]) g.on(event, () => say(key));
    g.on('landing', d => say(d.sinkFpm < 180 ? 'soft' : d.sinkFpm < 480 ? 'firm' : 'hard')); g.on('crash', quiet);
    g.on('challenge', d => say({ gate: 'ringsGood', missed: 'ringsMiss', done: 'ringsDone', launch: 'missile', dodged: 'dodged', won: 'gotaway' }[d.type]));
  },
  reset() { quiet(); was = {}; idle = 0; },
  update(dt, s) {
    if (game.paused || game.stage) { ui.box.classList.remove('on'); return; } const real = dt / game.timeScale; now += real; idle += real;
    if (now >= until || !aboard()) ui.box.classList.remove('on'); else ui.box.classList.add('on'); if (!aboard()) return;
    const once = (key, is) => { if (is && !was[key]) say(key); was[key] = is; }, busy = flying() || game.guided;
    once('waiting', s.onGround && s.speed < 1 && idle > 14 && !busy); once('gear', !s.onGround && s.gearDown && s.aglFt > 1500 && s.vsFpm > 500);
    once('gearUpLow', !s.onGround && !s.gearDown && s.aglFt < 700 && s.keas < 210 && s.vsFpm < -200 && !game.guided); if (was.mach !== undefined || s.mach < 1) once('sound', s.mach > 1.02); else was.sound = true; was.mach = s.mach; once('mach3', s.mach > 3); once('high', s.altFt > 70000);
    once('saved', !s.strain && was.peak > 0.35); was.peak = s.strain ? Math.max(was.peak || 0, s.strain) : 0; once('bank', Math.abs(s.bankDeg) > 52 && !game.guided); once('low', !s.onGround && s.aglFt < 450 && s.keas > 300); once('slow', !s.onGround && !s.gearDown && s.keas < 165 && s.aglFt > 800);
    once('fuelled', s.fuel > 0.97 && !s.onGround && was.fuel < 0.97); was.fuel = s.fuel; once('migs', !!game.guided && game.place === 'base' && s.time > 1.5);
    // Small talk only in free flight: a mission over real history is no place for jokes.
    if (!busy && !s.onGround && idle > 50 && !s.strain && !s.pullUp && !s.engines.some(e => e.unstarted)) put(talk.chat(s.mach > 2.5 ? 'fast' : 'slow', now));
  },
};
