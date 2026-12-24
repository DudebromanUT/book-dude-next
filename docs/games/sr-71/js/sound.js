// Engine sound made from filtered noise, so there is no audio file to load.
export function createSound() {
  let ctx, out, on = true, nextBeep = 0, beeps = 0, engine = null;
  // iPads mute web sound in silent mode unless the page says that it plays media. Safari has this from iOS 17.
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older Safari */ }
  function noise(c) {
    const n = c.sampleRate * 3, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let v = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; v = (v + 0.06 * w) / 1.06; d[i] = v * 1.9 + w * 0.10; }   // rumble with some hiss
    for (let i = 0; i < 4000; i++) { const t = i / 4000; d[n - 4000 + i] = d[n - 4000 + i] * (1 - t) + d[i] * t; }
    const src = c.createBufferSource(); src.buffer = b; src.loop = true; src.loopStart = 4000 / c.sampleRate; return src;
  }
  // A tablet speaker hardly plays anything below 200 Hz, so every layer has something above that.
  function build(c, to) {
    const src = noise(c), layer = (type, hz, q) => { const f = c.createBiquadFilter(), g = c.createGain(); f.type = type; f.frequency.value = hz; f.Q.value = q; g.gain.value = 0; src.connect(f).connect(g).connect(to); return { f: f.frequency, g: g.gain }; };
    const roar = layer('lowpass', 500, 0.5), burn = layer('bandpass', 700, 0.6), wind = layer('bandpass', 1800, 0.4);
    const whine = [1, 1.012].map(k => { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 900 * k; g.gain.value = 0; o.connect(g).connect(to); o.start(); return { f: o.frequency, g: g.gain, k }; });
    src.start(); return { roar, burn, wind, whine };
  }
  // Loudness of each layer for a flight state.
  function mix(e, s, live, t) {
    const thin = 0.6 + 0.4 * Math.exp(-s.y / 9000), ab = s.afterburnerLevel || 0, p = s.throttle, air = Math.min(1.3, (s.keas || 0) / 520), set = (a, v, k = 0.15) => a.setTargetAtTime(v, t, k);
    set(e.roar.g, live * thin * (0.38 + 0.50 * p + 0.30 * ab)); set(e.roar.f, 450 + 900 * p + 700 * ab, 0.2);
    set(e.burn.g, live * thin * ab * 0.8, 0.1); set(e.wind.g, live * air * air * 0.75); set(e.wind.f, 900 + 1500 * air, 0.3);
    for (const w of e.whine) { set(w.g, live * thin * (0.022 + 0.014 * p) * (1 - 0.5 * ab)); set(w.f, (700 + 1100 * Math.min(1, p / 0.8)) * w.k, 0.6); }
  }
  const wake = () => { if (ctx && ctx.state !== 'running') Promise.resolve(ctx.resume?.()).catch(() => {}); };
  function start() {
    if (!ctx) {
      const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      try { ctx = new A(); out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.connect(ctx.destination); engine = build(ctx, out); } catch { ctx = null; return; }
    }
    wake();                                                       // a new one can start asleep on an iPad, even after a tap
  }
  // Safari also puts sound to sleep after a call, a lock or an app switch, so any later tap wakes it.
  for (const n of ['touchend', 'click', 'keydown']) document.addEventListener(n, wake, true);
  /** Two short notes, so the Sound button can be heard to work. */
  function chime() {
    start(); if (!ctx) return; const t = ctx.currentTime + 0.05;
    [660, 990].forEach((hz, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), a = t + i * 0.16; o.type = 'triangle'; o.frequency.value = hz; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(0.3, a + 0.02); g.gain.linearRampToValueAtTime(0, a + 0.22); o.connect(g).connect(out); o.start(a); o.stop(a + 0.25); });
  }
  /** Missile alarm. Call every frame: a burst at launch, then a beep every 2 seconds, faster in the last 10. Each beep ends by itself. */
  function alarm(live, secondsLeft) {
    if (!live) { beeps = 0; return; }
    if (!ctx || !on || ctx.currentTime < nextBeep) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), n = beeps++;
    o.type = 'triangle'; o.frequency.value = n % 2 && n < 8 ? 740 : 990; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.015); g.gain.setValueAtTime(0.22, t + 0.13); g.gain.linearRampToValueAtTime(0, t + 0.17);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.18); nextBeep = t + (n < 8 ? 0.22 : secondsLeft != null && secondsLeft < 10 ? 0.6 : 2);
  }
  return { get context() { return ctx; }, get on() { return on; }, start, alarm, chime, build, mix, toggle() { on = !on; return on; },
    update(s, playing) { if (ctx) mix(engine, s, on && playing && !s.crashed ? 1 : 0, ctx.currentTime); } };
}
