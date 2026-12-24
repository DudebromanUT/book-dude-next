// Engine sound made from filtered noise, so there is no audio file to load.
export function createSound() {
  let ctx, low, gain, crack, on = true, nextBeep = 0, beeps = 0;
  function start() {
    if (ctx) { ctx.resume?.(); return; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    try {
      ctx = new A(); const n = ctx.sampleRate * 3, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); let v = 0;
      for (let i = 0; i < n; i++) { v = (v + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = v * 3.5; }
      for (let i = 0; i < 4000; i++) { const t = i / 4000; d[n - 4000 + i] = d[n - 4000 + i] * (1 - t) + d[i] * t; }
      const src = ctx.createBufferSource(); src.buffer = b; src.loop = true; src.loopStart = 4000 / ctx.sampleRate;
      low = ctx.createBiquadFilter(); low.type = 'lowpass'; gain = ctx.createGain(); gain.gain.value = 0; src.connect(low).connect(gain).connect(ctx.destination);
      crack = ctx.createGain(); crack.gain.value = 0; const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 900; hp.Q.value = 0.5; src.connect(hp).connect(crack).connect(ctx.destination); src.start();
    } catch { ctx = null; }
  }
  /** Missile alarm. Call every frame: a burst at launch, then a beep every 2 seconds, faster in the last 10. Each beep ends by itself. */
  function alarm(live, secondsLeft) {
    if (!live) { beeps = 0; return; }
    if (!ctx || !on || ctx.currentTime < nextBeep) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), n = beeps++;
    o.type = 'triangle'; o.frequency.value = n % 2 && n < 8 ? 740 : 990; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.22, t + 0.015); g.gain.setValueAtTime(0.22, t + 0.13); g.gain.linearRampToValueAtTime(0, t + 0.17);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.18); nextBeep = t + (n < 8 ? 0.22 : secondsLeft != null && secondsLeft < 10 ? 0.6 : 2);
  }
  return { get context() { return ctx; }, get on() { return on; }, start, alarm, toggle() { on = !on; return on; },
    update(s, playing) { if (!ctx) return; const t = ctx.currentTime, live = on && playing && !s.crashed ? 1 : 0, thin = 0.45 + 0.55 * Math.exp(-s.y / 9000), ab = s.afterburnerLevel || 0;
      gain.gain.setTargetAtTime(live * thin * (0.12 + 0.45 * s.throttle + 0.35 * ab), t, 0.15); low.frequency.setTargetAtTime(170 + 500 * s.throttle + 500 * ab, t, 0.2); crack.gain.setTargetAtTime(live * thin * ab * 0.5, t, 0.1); } };
}
