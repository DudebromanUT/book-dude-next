export function createHud() {
  const $ = id => document.getElementById(id), last = {}; let timer = 0;
  const set = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
  return {
    root: $('hud'),
    setVisible(v) { $('hud').hidden = !v; }, setDialsVisible(v) { $('dials').hidden = !v; },
    message(text, seconds = 4) { const m = $('message'); m.textContent = text; m.classList.add('on'); clearTimeout(timer); if (seconds) timer = setTimeout(() => m.classList.remove('on'), seconds * 1000); },
    clear() { clearTimeout(timer); $('message').classList.remove('on'); },
    update(s) {
      set('d-speed', Math.round(s.speed * 2.23694).toLocaleString('en-US')); set('d-mach', s.mach.toFixed(2)); set('d-alt', (Math.round(Math.max(0, s.altFt) / 10) * 10).toLocaleString('en-US'));
      set('d-hdg', String(Math.round(s.headingDeg) % 360).padStart(3, '0'));
      const f = s.fuel.toFixed(3); if (last.f !== f) { last.f = f; $('d-fuel').style.transform = `scaleX(${f})`; $('fuel').classList.toggle('low', s.fuel < 0.15); }
    },
  };
}
