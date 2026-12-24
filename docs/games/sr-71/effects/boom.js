// Explosion, splash and scraping sounds, made from noise so there is no audio file to load.
export function createBoom(sound) {
  let hiss, curve, playing = [];
  function kit() {
    const ctx = sound()?.on === false ? null : sound()?.context; if (!ctx) return null;
    if (!hiss) { hiss = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; curve = new Float32Array(257).map((_, i) => Math.tanh((i - 128) / 128 * 2.6)); }
    return ctx;
  }
  function noise(ctx, t, secs, type, f0, f1, peak, attack = 0.005) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), w = ctx.createWaveShaper(); s.buffer = hiss; s.loop = true; w.curve = curve; f.type = type;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + secs * 0.7); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + secs);
    s.connect(f).connect(w).connect(g).connect(ctx.destination); s.start(t, Math.random() * 3); s.stop(t + secs + 0.05); playing.push(s); s.onended = () => { playing = playing.filter(q => q !== s); };
  }
  const go = fn => { try { const ctx = kit(); if (ctx) fn(ctx, ctx.currentTime); } catch (e) { console.warn('Sound effect skipped:', e); } };
  return {
    blast: (level = 1, wait = 0) => go((c, now) => { const t = now + wait, loud = level * 0.6; noise(c, t, 0.35, 'lowpass', 7000, 500, 0.5 * loud); noise(c, t, 3.6, 'lowpass', 1500, 55, 0.85 * loud, 0.015); noise(c, t + 0.25, 3.8, 'bandpass', 420, 90, 0.28 * loud, 0.3);
      const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(82, t); o.frequency.exponentialRampToValueAtTime(26, t + 1.1); g.gain.setValueAtTime(0.7 * loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.5); }),
    splash: () => go((c, t) => { noise(c, t, 0.5, 'lowpass', 900, 90, 0.8); noise(c, t + 0.05, 3.2, 'bandpass', 2600, 700, 0.45, 0.12); noise(c, t + 0.9, 3, 'highpass', 2500, 4200, 0.12, 0.7); }),
    scrape: secs => go((c, t) => { noise(c, t, 0.3, 'lowpass', 1200, 100, 0.7); noise(c, t, secs, 'bandpass', 2300, 700, 0.3, 0.05); noise(c, t, secs, 'lowpass', 300, 90, 0.5, 0.05); }),
    burn: secs => go((c, t) => noise(c, t, secs, 'lowpass', 420, 240, 0.16, 0.6)),
    stop() { for (const s of playing) try { s.stop(); } catch { /* already over */ } playing = []; },
  };
}
