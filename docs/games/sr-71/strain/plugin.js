// What happens when she flies too fast in thick air, and the air brake that helps. The numbers are in js/flight.js (state.strain, state.airBrake);
// this file shows, shakes, sounds and explains them.
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// Said once each on the way up. Every line says what to do.
const WARN = [[0.02, 'She is creaking! Ease the power back or tap Air brake'], [0.4, 'Panels are shaking loose! Power back and Air brake, now'], [0.72, 'She is about to break apart! Slow down!']];
const REAL_WARN = ['She is creaking! Ease the power back and climb', 'Panels are shaking loose! Power back and nose up, now', WARN[2][1]];   // the harder level has no air brake
let ui, brake, flaps = [], told = 0, worst = 0, nextCreak = 0;

function toggle(game) {
  const s = game.state, out = !s.airBrakeOut;
  if (!game.flight.setAirBrake(out)) game.hud.message(s.onGround ? 'The air brake stays folded for takeoff' : 'You are already slow enough. The air brake stays folded', 3);
  else if (out && s.throttle > 0.6) game.hud.message('Air brake out. Pull the power back too', 3);
}
/** Two doors on her back, between the fins, hinged at the front. Hidden when shut, so the wreck and the parked jet are unchanged. */
function doors(game) {
  const T = game.THREE, { NOSE } = game.jet.dimensions, skin = new T.MeshStandardMaterial({ color: 0x2b2c31, roughness: 0.55, metalness: 0.25 }), inside = new T.MeshStandardMaterial({ color: 0x9c2f1c, roughness: 0.7 });
  for (const q of [-1, 1]) {
    const g = new T.Group(), box = new T.BoxGeometry(1.15, 0.07, 2.6).translate(0, 0, 1.3), m = new T.Mesh(box, [skin, skin, skin, inside, skin, inside]); m.castShadow = true;
    const strut = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 1.5, 8).translate(0, -0.75, 0), skin); strut.position.set(0, 0, 1.4); strut.rotation.x = 0.5; g.add(m, strut);
    g.position.set(q * 0.72, 0.62, 22.6 - NOSE); g.visible = false; game.jet.root.add(g); flaps.push(g);
  }
}
/** A metal groan with a warning note over it, closer together as the strain grows. */
function creak(game, k) {
  const ctx = game.sound?.context; if (!ctx || !game.sound.on || ctx.currentTime < nextCreak) return;
  const t = ctx.currentTime; nextCreak = t + 1.1 - 0.75 * k;
  const tone = (type, f0, f1, secs, peak) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + secs); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + secs); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + secs + 0.02); };
  tone('sawtooth', 260 + Math.random() * 120, 170, 0.45, 0.05 + 0.07 * k); tone('triangle', 480, 480, 0.16, 0.12 + 0.08 * k);
}

export default {
  id: 'strain',
  init(game) {
    const css = el('link'); css.rel = 'stylesheet'; css.href = new URL('./strain.css', import.meta.url).href; document.head.append(css);
    const edge = el('div', 'st-edge'), meter = el('div', 'st-meter', 'Jet strain'), bar = el('i'), fill = el('u'); bar.append(fill); meter.append(bar); meter.hidden = true; game.hud.root.append(edge, meter); ui = { edge, meter, fill };
    brake = game.controls.addButton({ id: 'airbrake', label: 'Air brake', onPress: () => toggle(game) }); game.controls.onKey('x', () => { if (!game.paused && !game.flight.real) toggle(game); }); brake.setVisible(false);
    doors(game);
    game.on('airbrake', d => { if (d.auto && !game.state.onGround) game.hud.message('Slow enough. The air brake folded itself away', 3); });
  },
  reset() { told = 0; worst = 0; nextCreak = 0; },
  // Sped-up time would leave no time to react, so it stops while she is straining.
  step(dt, state, game) { if (state.strain > 0 && game.timeScale !== 1) game.normalTime(); },
  update(dt, state, game) {
    const k = state.crashed ? 0 : state.strain, show = k > 0 && !game.paused;
    for (const g of flaps) { g.visible = state.airBrake > 0.02; g.rotation.x = -0.98 * state.airBrake; }
    brake.setVisible(!game.flight.real && !state.crashed && (!state.onGround || state.speed > 15 && state.throttle < 0.5)); brake.setActive(state.airBrakeOut); brake.el.classList.toggle('st-use', k > 0 && !state.airBrakeOut);
    ui.meter.hidden = !show; if (show) { ui.fill.style.transform = `scaleX(${k.toFixed(3)})`; ui.meter.classList.toggle('st-bad', k > 0.4); }
    ui.edge.style.opacity = show ? Math.min(1, k * 1.3).toFixed(2) : 0;
    if (!dt || state.crashed) return;
    if (k > 0) {
      worst = Math.max(worst, k); while (told < WARN.length && k >= WARN[told][0]) { game.hud.message(game.flight.real ? REAL_WARN[told] : WARN[told][1], 4); told++; }
      if (state.keas > 560) creak(game, k);
      if (!still && (game.view === 'chase' || game.view === 'cockpit')) { const q = 0.0015 + 0.0075 * k, t = state.time; game.camera.rotateX(Math.sin(t * 67) * q); game.camera.rotateZ(Math.sin(t * 53 + 1) * q); }
    } else if (worst) { if (worst > 0.35) game.hud.message('Nice save. She held together', 4); worst = 0; told = 0; }
  },
};
