// Touch, tilt and keyboard, combined into one `input`.
export function createControls() {
  const $ = id => document.getElementById(id);
  const input = { stickX: 0, stickY: 0, throttle: 0, brake: 0 };
  const touch = { x: 0, y: 0, on: false }, keys = new Set(), look = { yaw: 0, pitch: 0, active: false };
  const opts = { invert: false, tilt: false }, tilt = { base: null, x: 0, y: 0 };
  const curve = v => { const a = Math.max(0, Math.abs(v) - 0.06) / 0.94; return Math.sign(v) * Math.pow(a, 1.4); };
  let brakeHeld = false;

  // stick: the thumb can land anywhere on the ring
  const stick = $('stick'), knob = $('knob'); let sid = null;
  const moveStick = e => { const r = stick.getBoundingClientRect(), R = r.width * 0.38; let x = (e.clientX - r.left - r.width / 2) / R, y = (e.clientY - r.top - r.height / 2) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    touch.x = curve(x); touch.y = curve(y); knob.style.transform = `translate(${x * R}px,${y * R}px)`; };
  stick.addEventListener('pointerdown', e => { sid = e.pointerId; stick.setPointerCapture(sid); touch.on = true; moveStick(e); e.preventDefault(); });
  stick.addEventListener('pointermove', e => { if (e.pointerId === sid) moveStick(e); });
  const endStick = e => { if (e.pointerId !== sid) return; sid = null; touch.x = touch.y = 0; touch.on = false; knob.style.transform = ''; };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stick.addEventListener(n, endStick);

  // throttle, with a small catch where the afterburners light
  const thr = $('throttle'); let tid = null, grab = 0, raw = 0;
  const showThrottle = () => { const t = input.throttle, h = thr.clientHeight; $('tfill').style.transform = `scaleY(${t})`; $('thandle').style.transform = `translateY(${-t * (h - 10)}px)`; thr.classList.toggle('ab', t > 0.8); thr.setAttribute('aria-valuenow', Math.round(t * 100)); };
  const setThrottle = v => { input.throttle = Math.min(1, Math.max(0, v)); showThrottle(); };
  const at = e => { const r = thr.getBoundingClientRect(); return 1 - (e.clientY - r.top - 8) / (r.height - 16); };
  thr.addEventListener('pointerdown', e => { tid = e.pointerId; thr.setPointerCapture(tid); const p = at(e); grab = Math.abs(p - input.throttle) < 0.12 ? input.throttle - p : 0; raw = p + grab; drag(e); e.preventDefault(); });
  const drag = e => { raw = Math.min(1, Math.max(0, at(e) + grab)); setThrottle(raw > 0.78 && raw < 0.85 ? 0.8 : raw); };
  thr.addEventListener('pointermove', e => { if (e.pointerId === tid) drag(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) thr.addEventListener(n, e => { if (e.pointerId === tid) tid = null; });

  // look around
  const area = $('look'); let lid = null, lx = 0, ly = 0;
  area.addEventListener('pointerdown', e => { lid = e.pointerId; area.setPointerCapture(lid); lx = e.clientX; ly = e.clientY; look.active = true; });
  area.addEventListener('pointermove', e => { if (e.pointerId !== lid) return; look.yaw -= (e.clientX - lx) * 0.006; look.pitch = Math.min(1.35, Math.max(-0.5, look.pitch + (e.clientY - ly) * 0.005)); lx = e.clientX; ly = e.clientY; });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) area.addEventListener(n, e => { if (e.pointerId === lid) { lid = null; look.active = false; } });

  // keyboard
  const press = {};
  addEventListener('keydown', e => { if (e.target.tagName === 'BUTTON' && (e.key === ' ' || e.key === 'Enter')) return; const k = e.key.toLowerCase(); if (k.startsWith('arrow') || k === ' ') e.preventDefault(); if (!e.repeat && press[k]) press[k](); keys.add(k); });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => { keys.clear(); brakeHeld = false; });

  // tilt
  const onTilt = e => { if (e.beta == null) return; const a = (screen.orientation?.angle ?? window.orientation ?? 0) * Math.PI / 180;
    const x = e.gamma * Math.cos(a) + e.beta * Math.sin(a), y = e.beta * Math.cos(a) - e.gamma * Math.sin(a);
    if (!tilt.base) tilt.base = { x, y }; const wrap = d => ((d + 540) % 360) - 180; const c = v => curve(Math.max(-1, Math.min(1, v)));
    tilt.x = c(wrap(x - tilt.base.x) / 28); tilt.y = c(wrap(y - tilt.base.y) / 22); };
  async function setTilt(on) {
    removeEventListener('deviceorientation', onTilt); opts.tilt = false; tilt.x = tilt.y = 0; tilt.base = null;
    if (!on) return { on: false };
    const D = window.DeviceOrientationEvent; if (!D) return { on: false, why: 'This device has no tilt sensor.' };
    try { if (D.requestPermission && await D.requestPermission() !== 'granted') return { on: false, why: 'Tilt was not allowed.' }; } catch { return { on: false, why: 'Tilt is blocked here. It can work once the game is inside Book Dude.' }; }
    const heard = await new Promise(ok => { const f = e => { if (e.beta != null) done(true); }, done = v => { removeEventListener('deviceorientation', f); clearTimeout(t); ok(v); }, t = setTimeout(() => done(false), 900); addEventListener('deviceorientation', f); });
    if (!heard) return { on: false, why: 'No tilt signal here, so use the stick.' };
    addEventListener('deviceorientation', onTilt); opts.tilt = true; return { on: true };
  }

  const smoothKeys = { x: 0, y: 0 };
  function update(dt) {
    const kx = (keys.has('arrowright') ? 1 : 0) - (keys.has('arrowleft') ? 1 : 0), ky = (keys.has('arrowdown') ? 1 : 0) - (keys.has('arrowup') ? 1 : 0), r = Math.min(1, dt * 5);
    smoothKeys.x += (kx - smoothKeys.x) * r; smoothKeys.y += (ky - smoothKeys.y) * r;
    if (!kx && Math.abs(smoothKeys.x) < 0.02) smoothKeys.x = 0; if (!ky && Math.abs(smoothKeys.y) < 0.02) smoothKeys.y = 0;
    const useTilt = opts.tilt && !touch.on, cl = v => Math.max(-1, Math.min(1, v));
    input.stickX = cl((useTilt ? tilt.x : touch.x) + smoothKeys.x);
    input.stickY = cl((useTilt ? tilt.y : touch.y * (opts.invert ? -1 : 1)) + smoothKeys.y);
    if (keys.has('w')) setThrottle(input.throttle + dt * 0.5); if (keys.has('s')) setThrottle(input.throttle - dt * 0.5);
    input.brake = brakeHeld || keys.has('b') ? 1 : 0;
    if (!look.active) { const f = Math.exp(-dt * 0.9); look.yaw = Math.atan2(Math.sin(look.yaw), Math.cos(look.yaw)) * f; look.pitch *= f; }
  }

  const row = $('actions');
  function addButton({ id, label, onPress, onRelease }) {
    const el = document.createElement('button'); el.type = 'button'; el.id = 'btn-' + id; el.textContent = label; let down = false;
    el.addEventListener('pointerdown', e => { e.preventDefault(); down = true; try { el.setPointerCapture(e.pointerId); } catch {} onPress?.(); });
    const up = () => { if (down) { down = false; onRelease?.(); } };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, up);
    el.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); down = true; onPress?.(); } }); el.addEventListener('keyup', up);
    row.appendChild(el);
    return { el, setVisible: v => { el.hidden = !v; }, setActive: v => el.classList.toggle('on', !!v), setLabel: t => { if (el.textContent !== t) el.textContent = t; } };
  }
  // Safari still zooms on double tap and pinch unless these are stopped
  for (const n of ['gesturestart', 'dblclick', 'contextmenu']) document.addEventListener(n, e => e.preventDefault());
  return { input, look, opts, update, setThrottle, setTilt, addButton, setBrake: v => { brakeHeld = v; }, onKey: (k, f) => { press[k] = f; }, setVisible: v => { $('controls').hidden = !v; if (v) showThrottle(); } };
}
