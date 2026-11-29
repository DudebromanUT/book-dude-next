/* Maple's Big Day (Maple Madness): the whole game. It came from DudebromanUT/MapleMadness as one file; here its look is in
 * game.css and its scores go through the Book Dude arcade (../arcade.js). Nothing about how it plays was changed. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/* ============================== TEXT ============================== */
const T = {
  en: {
    kicker: 'Millcreek, Utah', title: "Maple's <em>Big Day</em>",
    lPlayer: "Who's playing?", playerDefault: 'Player 1',
    foot: 'Stars are saved on this phone, one set per player.',
    start: 'Start', levels: 'Levels', next: 'Next level', retry: 'Try again', allDone: 'All levels',
    newBest: 'New personal best', famTop: (n, s) => `Family best: ${n} ${s}`, noFam: 'Nobody has earned stars here yet.',
    lv: {
      poop: { name: 'Poop Patrol', place: 'Morning · Backyard', how: 'Maple is on turbo mode and it gets worse every level. Tap a poop to run over and scoop it. Tap a few in a row to line them up. If 7 poops pile up on the lawn, the yard is lost. Mom and Dad cross the yard on the dotted lines. If either one steps in poop, game over. If Dad mows over a poop, it splatters into 4 more.' },
      chase: { name: 'Catch Fig', place: 'Midday · Around the house', how: 'Fig is running laps around the house and Maple is right behind. Tap to jump over the mess, tap again in the air to jump higher, and grab treats to catch up.' },
      water: { name: 'Garden Duty', place: 'Afternoon · Front garden', how: 'Hold your finger on a plant to water it. Maple wants to jump on you. Hold on Maple to spray the hose and send Maple off on zoomies.' },
      tug: { name: 'Tug of War', place: 'Evening · Living room', how: 'Tap as fast as you can to pull. When Maple growls, keep tapping. Tap the gold ring when it lines up for a big pull.' }
    },
    hud: {
      poop: s => `Scooped ${s}`, chase: s => `Treats ${s}`, water: s => `Garden ${s}%`, tug: s => `Pulls ${s}`
    },
    pop: {
      scoop: 'Scooped!', ew: 'Ew! Maple stepped in it', fetch: 'Fetch!', bonk: 'Oops!', treat: 'Treat!', hiss: 'Hsss!',
      zoom: 'Zoomies!', down: 'Down, Maple!', grr: 'Grrr!', big: 'Big pull!', dry: 'Thirsty!',
      momWalk: 'Mom is crossing the yard!', dadWalk: 'Dad is crossing the yard!', dadMow: 'Dad is mowing!', mowed: 'Dad mowed over it! +4', momStep: 'Mom stepped in it!', dadStep: 'Dad stepped in it!'
    },
    cheers: ['Nice!', 'Good job!', 'Keep going!'],
    names: { mom: 'Mom', dad: 'Dad' },
    stages: ['Morning walk', 'Zoomies!', 'Maple ate something weird', 'Getting dark', 'Poop storm', 'Poop storm II', 'Poop storm III', 'Poop apocalypse'],
    end: {
      poop: (a, b, lv, why) => [why === 'dad' ? 'Dad stepped in it. Game over.' : why === 'mom' ? 'Mom stepped in it. Game over.' : a >= 30 ? 'The yard finally won. You put up a fight.' : 'The yard is lost.', `Scooped ${a} · Reached level ${lv} · Maple stepped in ${b}`],
      chase: (won, t, hits) => [won ? 'Fig escaped to the top of the bookshelf. Close enough.' : 'Fig got away under the bed.', won ? `Caught up in ${t}s · Bumped ${hits} times` : `Bumped ${hits} times`],
      water: (p, j, z) => [p >= 72 ? 'The garden made it.' : 'The plants would like a word.', `Garden health ${p}% · Jumped on ${j} times · Zoomies ${z}`],
      tug: (won, t, taps) => [won ? 'You won. Maple disagrees.' : 'Maple took the toy on a victory lap.', won ? `Won in ${t}s · ${taps} pulls` : `${taps} pulls`]
    }
  },
  es: {
    kicker: 'Millcreek, Utah', title: 'El gran día <em>de Maple</em>',
    lPlayer: '¿Quién juega?', playerDefault: 'Jugador 1',
    foot: 'Las estrellas se guardan en este teléfono, por jugador.',
    start: 'Empezar', levels: 'Niveles', next: 'Siguiente', retry: 'Otra vez', allDone: 'Niveles',
    newBest: 'Nuevo récord personal', famTop: (n, s) => `Récord familiar: ${n} ${s}`, noFam: 'Nadie ha ganado estrellas aquí todavía.',
    lv: {
      poop: { name: 'Patrulla de popó', place: 'Mañana · El patio', how: 'Maple está en modo turbo y cada nivel es peor. Toca un popó para correr a recogerlo. Toca varios seguidos para ponerlos en fila. Si se juntan 7 en la grama, se perdió el patio. Mamá y Papá cruzan el patio por las líneas punteadas. Si alguno pisa popó, se acabó. Si Papá le pasa la podadora a un popó, se convierte en 4.' },
      chase: { name: 'Atrapa a Fig', place: 'Mediodía · Por toda la casa', how: 'Fig está corriendo por toda la casa y Maple va detrás. Toca para saltar el desorden, toca otra vez en el aire para saltar más alto y agarra premios para alcanzar a Fig.' },
      water: { name: 'A regar el jardín', place: 'Tarde · El jardín', how: 'Mantén el dedo sobre una planta para regarla. Maple quiere saltarte encima. Mantén el dedo sobre Maple para echarle agua con la manguera y Maple saldrá corriendo.' },
      tug: { name: 'Jalar la cuerda', place: 'Noche · La sala', how: 'Toca lo más rápido que puedas para jalar. Cuando Maple gruña, sigue tocando. Toca el anillo dorado cuando coincida para un jalón fuerte.' }
    },
    hud: {
      poop: s => `Recogidos ${s}`, chase: s => `Premios ${s}`, water: s => `Jardín ${s}%`, tug: s => `Jalones ${s}`
    },
    pop: {
      scoop: '¡Recogido!', ew: '¡Guácala! Maple lo pisó', fetch: '¡Búscala!', bonk: '¡Epa!', treat: '¡Premio!', hiss: '¡Fsss!',
      zoom: '¡A correr!', down: '¡Abajo, Maple!', grr: '¡Grrr!', big: '¡Jalón!', dry: '¡Tengo sed!',
      momWalk: '¡Mamá cruza el patio!', dadWalk: '¡Papá cruza el patio!', dadMow: '¡Papá está cortando la grama!', mowed: '¡Papá le pasó la podadora! +4', momStep: '¡Mamá pisó popó!', dadStep: '¡Papá pisó popó!'
    },
    cheers: ['¡Chévere!', '¡Burda de bueno!', '¡Dale, dale!'],
    names: { mom: 'Mamá', dad: 'Papá' },
    stages: ['Paseo mañanero', '¡Carreras locas!', 'Maple comió algo raro', 'Está oscureciendo', 'Tormenta de popó', 'Tormenta de popó II', 'Tormenta de popó III', 'El fin del patio'],
    end: {
      poop: (a, b, lv, why) => [why === 'dad' ? 'Papá pisó popó. Se acabó.' : why === 'mom' ? 'Mamá pisó popó. Se acabó.' : a >= 30 ? 'Al final ganó el patio. Pero diste pelea.' : 'Se perdió el patio.', `Recogidos ${a} · Llegaste al nivel ${lv} · Maple pisó ${b}`],
      chase: (won, t, hits) => [won ? 'Fig se escapó encima del librero. Casi.' : 'Fig se escapó debajo de la cama.', won ? `Alcanzado en ${t}s · Choques ${hits}` : `Choques ${hits}`],
      water: (p, j, z) => [p >= 72 ? 'El jardín sobrevivió.' : 'Las plantas quieren hablar contigo.', `Salud del jardín ${p}% · Saltos encima ${j} · Carreras locas ${z}`],
      tug: (won, t, taps) => [won ? 'Ganaste. Maple no está de acuerdo.' : 'Maple se llevó el juguete de paseo.', won ? `Ganaste en ${t}s · ${taps} jalones` : `${taps} jalones`]
    }
  }
};

/* ============================== SAVE ============================== */
// Inside Book Dude the arcade (../arcade.js) keeps the scores: per reader when one is signed in, per device otherwise.
// A signed-in reader is the player; on a device that isn't signed in, anyone can type a name, as before.
const ARCADE = window.BookDudeArcade.open('maple-madness');
let prof = { player: '', lang: 'en' }, records = {}, muted = false;
try {
  Object.assign(prof, ARCADE.get('profile') || {});
  records = ARCADE.get('records') || {};
  muted = ARCADE.get('muted') === true;
} catch (e) {}
if (ARCADE.player) prof.player = ARCADE.player;
const save = () => { ARCADE.set('profile', prof); ARCADE.set('records', records); };
const L = () => T[prof.lang] || T.en;
const playerName = () => prof.player.trim() || L().playerDefault;
const starStr = n => '<span class="sr-only">' + (prof.lang === 'es' ? n + ' de 3 estrellas' : n + ' of 3 stars') + '</span>' +
  '<span aria-hidden="true"><b>' + '★'.repeat(n) + '</b>' + '☆'.repeat(3 - n) + '</span>';
// Motion that isn't the game itself (the leaping Maple on the menu) holds still when the device asks for less motion.
const LESS_MOTION = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
const stillNow = () => (LESS_MOTION && LESS_MOTION.matches ? 1.7 : now);
// For screen readers, which can't see the canvas: the level's start, its time every 15 seconds and at 10, and how it went.
let lastSaid = -1;
function say(text) { const s = document.getElementById('srStatus'); if (s && text) s.textContent = text; }

/* ============================== AUDIO ============================== */
let ac, noiseBuf;
function actx() { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); return ac; }
function tone(f, dur, type = 'sine', vol = 0.1, slide = 0, delay = 0) {
  if (muted) return;
  try {
    const a = actx(), t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch (e) {}
}
function noise(dur, vol = 0.08, freq = 3000, q = 1, delay = 0) {
  if (muted) return;
  try {
    const a = actx();
    if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = a.currentTime + delay, s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(a.destination); s.start(t); s.stop(t + dur + 0.02);
  } catch (e) {}
}
const sfx = {
  bark: () => { tone(420, 0.08, 'sawtooth', 0.06, -200); noise(0.08, 0.05, 900, 2); tone(400, 0.1, 'sawtooth', 0.06, -220, 0.14); noise(0.1, 0.05, 900, 2, 0.14); },
  jump: () => tone(380, 0.14, 'sine', 0.08, 280),
  scoop: () => { noise(0.12, 0.08, 4200, 0.8); tone(700, 0.08, 'triangle', 0.06, 300, 0.05); },
  plop: () => tone(260, 0.1, 'sine', 0.08, -150),
  squish: () => { noise(0.25, 0.1, 500, 1.5); tone(160, 0.2, 'sine', 0.06, -80); },
  bonk: () => tone(200, 0.2, 'square', 0.05, -110),
  treat: () => { tone(880, 0.07, 'triangle', 0.08); tone(1320, 0.1, 'triangle', 0.07, 0, 0.06); },
  hiss: () => noise(0.5, 0.09, 5000, 0.6),
  growl: () => { tone(90, 0.9, 'sawtooth', 0.05, -20); noise(0.9, 0.04, 300, 3); },
  pull: () => tone(300 + Math.random() * 60, 0.05, 'triangle', 0.04),
  big: () => { tone(520, 0.1, 'square', 0.05); tone(780, 0.16, 'square', 0.05, 0, 0.08); },
  spray: () => noise(0.12, 0.025, 6000, 0.7),
  win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.08, 0, i * 0.11)); },
  lose: () => { [392, 330, 262].forEach((f, i) => tone(f, 0.22, 'triangle', 0.08, 0, i * 0.16)); }
};
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
// iPhone: route sound as media so the silent switch doesn't mute it, and
// (re)start the audio engine on every tap since iOS suspends it freely.
let silentEl = null;
function silentWav() {
  const n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer);
  const w = (o, str) => { for (let i = 0; i < str.length; i++) b[o + i] = str.charCodeAt(i); };
  w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true);
  v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true);
  b.fill(128, 44);
  let bin = ''; for (let i = 0; i < b.length; i++) bin += String.fromCharCode(b[i]);
  return 'data:audio/wav;base64,' + btoa(bin);
}
function unlockAudio() {
  if (muted) return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
  try {
    if (!silentEl) { silentEl = new Audio(silentWav()); silentEl.loop = true; silentEl.setAttribute('playsinline', ''); silentEl.volume = 0.01; }
    if (silentEl.paused) { const p = silentEl.play(); if (p && p.catch) p.catch(() => {}); }
  } catch (e) {}
  try {
    const a = actx();
    if (a.state !== 'running') a.resume();
    const src = a.createBufferSource(); src.buffer = a.createBuffer(1, 1, 22050); src.connect(a.destination); src.start(0);
  } catch (e) {}
}
['pointerdown', 'touchend', 'click', 'keydown'].forEach(ev => document.addEventListener(ev, unlockAudio, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { if (document.hidden && silentEl) silentEl.pause(); });

/* ============================== CANVAS ============================== */
const cv = $('c'), cx = cv.getContext('2d');
let W, H, S, dpr, VW, VH, hudB = 70;
let now = 0;
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  S = Math.min(W / 360, H / 600);
  VW = W / S; VH = H / S;
  resizeHero();
}
function toLogical(c, x, y) { const p = c.getTransform().transformPoint(new DOMPoint(x, y)); return { x: p.x / (dpr * S), y: p.y / (dpr * S) }; }

/* ============================== ART: helpers ============================== */
function shag(c, x, y, rx, ry, rot, seed, fill, amp = 0.14, n = 30) {
  const cr = Math.cos(rot), sr = Math.sin(rot);
  c.beginPath();
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU;
    const k = i % 2 ? 1 + amp * (0.5 + hash(seed + i)) : 1 - amp * 0.25;
    const px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k;
    const X = x + px * cr - py * sr, Y = y + px * sr + py * cr;
    i ? c.lineTo(X, Y) : c.moveTo(X, Y);
  }
  c.closePath(); c.fillStyle = fill; c.fill();
}
function strokes(c, x, y, rx, ry, seed, color, count, len = 4, ang = 0.5, w = 1.2) {
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < count; i++) {
    const a = hash(seed + i * 1.7) * TAU, r = Math.sqrt(hash(seed + i * 2.3));
    const px = x + Math.cos(a) * rx * r, py = y + Math.sin(a) * ry * r;
    const aa = ang + (hash(seed + i * 3.1) - 0.5) * 0.8;
    c.moveTo(px, py); c.lineTo(px + Math.cos(aa) * len, py + Math.sin(aa) * len);
  }
  c.stroke();
}
function rr(c, x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); }
function circle(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); }
function ell(c, x, y, rx, ry, rot, fill) { c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = fill; c.fill(); }
function mix(a, b, f) {
  const A = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), B = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * f)).join(',')})`;
}

/* ============================== ART: MAPLE ============================== */
const MC = { tan: '#C68A4C', tanL: '#E2B077', tanD: '#9A5F2E', tanDD: '#74441F', blk: '#2A2421', blkH: '#54483F', nose: '#171212', collar: '#2FA35A', collarD: '#1C7038', tag: '#E8C04A', tongue: '#E9798A' };

function maplePose(name, t) {
  const P = { hipY: 34, tilt: 0, fn: [0, 0], ff: [0, 0], hn: [0, 0], hf: [0, 0], flen: 1, head: 0, tail: 0, mouth: 'closed', ear: 0 };
  switch (name) {
    case 'stand':
      P.tail = Math.sin(t * 12) * 0.18; P.head = Math.sin(t * 1.3) * 0.05; P.ff = [0.08, 0]; P.hf = [-0.08, 0]; break;
    case 'bark':
      P.tail = Math.sin(t * 16) * 0.25; P.head = -0.25 + Math.abs(Math.sin(t * 7)) * -0.12; P.mouth = Math.sin(t * 7) > 0 ? 'open' : 'closed';
      P.ff = [0.1, 0]; P.hf = [-0.1, 0]; P.fn = [0.18, 0]; break;
    case 'run': {
      const p = t * 15;
      const f = ph => [0.8 * Math.sin(ph), -1.0 * Math.max(0, -Math.cos(ph))];
      const h = ph => [-0.75 * Math.sin(ph), 1.0 * Math.max(0, Math.cos(ph))];
      P.fn = f(p); P.ff = f(p + 0.6); P.hn = h(p + 0.25); P.hf = h(p + 0.85);
      P.hipY = 33 + 3 * Math.sin(p * 2); P.tilt = 0.07 * Math.sin(p); P.head = -0.06 * Math.sin(p);
      P.tail = -0.35 + 0.12 * Math.sin(p * 2); P.mouth = 'open'; P.ear = -0.2 * Math.abs(Math.sin(p)); break;
    }
    case 'leap':
      P.fn = [1.3, 0.3]; P.ff = [1.1, 0.45]; P.hn = [-1.25, 0.2]; P.hf = [-1.05, 0.35];
      P.hipY = 36; P.tilt = -0.08; P.tail = -0.25; P.mouth = 'open'; P.ear = -0.55; P.head = 0.05; break;
    case 'sit':
      P.tilt = -0.62; P.hipY = 13; P.hn = [1.5, -2.55]; P.hf = [1.4, -2.45]; P.fn = [0.02, 0]; P.ff = [-0.05, 0];
      P.head = 0.55 + Math.sin(t * 1.4) * 0.05; P.tail = 0.75 + Math.sin(t * 12) * 0.2; break;
    case 'squat':
      P.tilt = -0.3; P.hipY = 17; P.hn = [0.95, -1.6]; P.hf = [0.85, -1.5]; P.fn = [-0.12, 0]; P.ff = [-0.17, 0];
      P.head = 0.3; P.tail = 0.35; P.flen = 1.03; break;
    case 'jumpup':
      P.tilt = -1.12; P.hipY = 32; P.hn = [0.08, 0]; P.hf = [-0.06, 0]; P.fn = [1.75, -0.6]; P.ff = [1.55, -0.4];
      P.head = 0.9; P.tail = 1.0 + Math.sin(t * 22) * 0.3; P.mouth = 'open'; P.ear = -0.1; break;
    case 'pull': case 'shake': {
      P.tilt = -0.14; P.hipY = 23; P.hn = [0.9, -1.45]; P.hf = [0.8, -1.35]; P.fn = [0.55, -0.1]; P.ff = [0.45, -0.1];
      P.head = 0.45; P.tail = -0.1 + Math.sin(t * 14) * 0.2; P.mouth = 'toy';
      if (name === 'shake') { P.head += Math.sin(t * 34) * 0.28; P.tilt += Math.sin(t * 34) * 0.03; }
      break;
    }
  }
  return P;
}

function mapleLeg(c, ax, ay, a, tilt, l1, l2, w, col, seed) {
  const A = a[0] + tilt, B = A + a[1];
  const kx = ax + Math.sin(A) * l1, ky = ay + Math.cos(A) * l1;
  const fx = kx + Math.sin(B) * l2, fy = ky + Math.cos(B) * l2;
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(ax, ay); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke();
  // wiry leg furnishings
  c.lineWidth = 1.3; c.beginPath();
  for (let i = 1; i < 6; i += 2) {
    const u = i / 5, seg = u < 0.5;
    const sx = seg ? ax + (kx - ax) * u * 2 : kx + (fx - kx) * (u - 0.5) * 2;
    const sy = seg ? ay + (ky - ay) * u * 2 : ky + (fy - ky) * (u - 0.5) * 2;
    const ang = (seg ? A : B);
    const nx = -Math.cos(ang), ny = Math.sin(ang);
    const side = i % 2 ? 1 : -1, l = w * 0.55 + hash(seed + i) * 2;
    c.moveTo(sx + nx * side * w * 0.35, sy + ny * side * w * 0.35);
    c.lineTo(sx + nx * side * l + Math.sin(ang) * 2, sy + ny * side * l + Math.cos(ang) * 2);
  }
  c.stroke();
  // paw, flat in world space
  c.beginPath(); c.ellipse(fx + Math.cos(-tilt) * 2, fy + Math.sin(-tilt) * 2, w * 0.62, w * 0.36, -tilt, 0, TAU); c.fillStyle = col; c.fill();
}

function drawMapleHead(c, P, t, out) {
  // skull
  shag(c, 4, -6, 13, 11.5, 0, 21, MC.tan, 0.06, 26);
  strokes(c, 3, -7, 8, 6, 23, 'rgba(154,95,46,.4)', 5, 3, 2.6, 1);
  // muzzle: long, rectangular
  c.fillStyle = MC.tan; c.beginPath();
  c.moveTo(6, -15); c.lineTo(28, -11.5); c.quadraticCurveTo(33, -9.5, 32, -4); c.lineTo(28, 2); c.lineTo(7, 4); c.closePath(); c.fill();
  if (P.mouth === 'open') {
    c.fillStyle = '#4A1F1F'; c.beginPath(); c.moveTo(13, 1); c.lineTo(30, -1.5); c.lineTo(27, 6); c.lineTo(15, 5); c.closePath(); c.fill();
    ell(c, 21, 7 + Math.sin(t * 14) * 1.2, 4, 6.5, 0.25, MC.tongue);
  }
  // beard
  shag(c, 22, 3.5, 9.5, 5.8, 0.12, 31, MC.tanL, 0.22, 24);
  strokes(c, 22, 5, 7, 3.5, 33, MC.tan, 6, 4, 1.7, 1);
  // nose
  ell(c, 31.5, -8.5, 4.2, 3.5, 0, MC.nose);
  ell(c, 30.3, -10, 1.5, 0.9, 0, 'rgba(255,255,255,.35)');
  // eye
  ell(c, 13, -10, 2.7, 2.9, 0, '#1B1311');
  circle(c, 13.9, -11, 0.95, '#fff');
  // bushy eyebrow
  shag(c, 15, -14.5, 7.5, 2.8, -0.12, 41, MC.tanL, 0.28, 16);
  // folded V ear, tip pointing down toward the eye
  c.save(); c.translate(1, -15); c.rotate(P.ear);
  c.fillStyle = MC.tanD; c.beginPath(); c.moveTo(-6, -1); c.quadraticCurveTo(3, -7, 10, -3); c.lineTo(8, 8); c.quadraticCurveTo(1, 4, -6, -1); c.closePath(); c.fill();
  c.strokeStyle = MC.tanDD; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-5, -1); c.quadraticCurveTo(3, -6, 9.5, -3); c.stroke();
  c.restore();
  if (out) { const p = toLogical(c, 27, 3); out.x = p.x; out.y = p.y; }
}

/* x,y = ground point below Maple's hips. s = scale. facing = 1 right, -1 left. */
function drawMaple(c, x, y, s, pose, t, facing = 1, opts = {}) {
  const P = maplePose(pose, t);
  c.save(); c.translate(x, y); c.scale(s * facing, s);
  if (!opts.noShadow) { const sh = opts.lift ? Math.max(0.3, 1 - opts.lift / 120) : 1; c.fillStyle = 'rgba(0,0,0,.16)'; c.beginPath(); c.ellipse(22, 1, 40 * sh, 5 * sh, 0, 0, TAU); c.fill(); }
  if (opts.lift) c.translate(0, -opts.lift);
  if (opts.dirty) { c.globalAlpha = 1; }
  c.translate(0, -P.hipY); c.rotate(P.tilt);
  const Tl = P.tilt;
  // far legs
  mapleLeg(c, 40, 6, P.ff, Tl, 15 * P.flen, 15 * P.flen, 8, MC.tanD, 11);
  mapleLeg(c, 2, 7, P.hf, Tl, 16, 16, 9, MC.tanD, 12);
  shag(c, 3, 0, 11, 13, 0.2, 5, MC.tanD, 0.08, 22);
  // tail: bushy, black, carried up
  c.save(); c.translate(-6, -9); c.rotate(P.tail - 0.2);
  c.strokeStyle = MC.blk; c.lineWidth = 9; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-5, -12, -2, -25); c.stroke();
  shag(c, -2.5, -21, 6.5, 10.5, 0.1, 44, MC.blk, 0.12, 22);
  strokes(c, -2, -18, 3, 9, 9, MC.blkH, 4, 4, -1.7, 1);
  c.restore();
  // torso
  shag(c, 22, -3, 32, 15, 0, 1, MC.tan, 0.04, 44);
  shag(c, 43, 3, 11, 14, 0.2, 2, MC.tan, 0.08, 24);
  c.strokeStyle = MC.tan; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath();
  for (let i = 0; i < 8; i++) { const bx = 8 + i * 4.6; c.moveTo(bx, 9); c.lineTo(bx - 1.5, 14 + hash(i + 3) * 3.5); }
  c.stroke();
  strokes(c, 24, 3, 22, 7, 3, 'rgba(154,95,46,.45)', 10, 3.5, 2.2, 1);
  // black saddle (jacket)
  shag(c, 19, -10, 30, 10.5, -0.02, 7, MC.blk, 0.06, 48);
  shag(c, 41, -13, 10, 6.5, -0.55, 8, MC.blk, 0.08, 18);
  shag(c, -2, -5, 8, 7, 0, 10, MC.blk, 0.08, 16);
  strokes(c, 19, -12, 24, 5, 4, MC.blkH, 14, 4.5, 3.0, 1);
  // tan thigh ("trousers")
  shag(c, 4, 2, 12, 14, 0.2, 6, MC.tan, 0.08, 24);
  strokes(c, 4, 4, 7, 9, 12, 'rgba(154,95,46,.45)', 5, 3.5, 1.9, 1);
  // near legs
  mapleLeg(c, 3, 9, P.hn, Tl, 16, 16, 10, MC.tan, 13);
  mapleLeg(c, 42, 7, P.fn, Tl, 15 * P.flen, 15 * P.flen, 9, MC.tan, 14);
  if (opts.dirty) { c.fillStyle = 'rgba(92,58,30,.75)'; }
  // neck
  shag(c, 48, -12, 11, 14, 0.35, 9, MC.tan, 0.07, 22);
  // green collar
  c.save(); c.translate(49, -12); c.rotate(-0.45);
  c.fillStyle = MC.collar; rr(c, -12, -3.5, 24, 7, 3); c.fill();
  c.fillStyle = MC.collarD; c.fillRect(-12, 1.5, 24, 1.6);
  c.fillStyle = '#C9CED6'; c.fillRect(-3, -3.5, 3, 7);
  c.restore();
  circle(c, 55, -5, 3.2, MC.tag); circle(c, 55, -5, 1.2, '#B8901E');
  // head
  c.save(); c.translate(52, -22); c.rotate(P.head); c.scale(1.15, 1.15); drawMapleHead(c, P, t, opts.mouthOut); c.restore();
  c.restore();
}

/* ============================== ART: FIG ============================== */
const FC = { g: '#9A9EA8', d: '#5C606A', l: '#D3D6DC', eye: '#B9CF4A', nose: '#E59AA5' };
function drawFigHead(c, x, y, s, mood) {
  c.save(); c.translate(x, y); c.scale(s, s);
  const flat = mood === 'hiss';
  c.fillStyle = FC.g;
  c.beginPath(); c.moveTo(-8, -4); c.lineTo(flat ? -13 : -8, flat ? -11 : -17); c.lineTo(-1, -8); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(1, -8); c.lineTo(flat ? 12 : 7, flat ? -13 : -17); c.lineTo(9, -3); c.closePath(); c.fill();
  c.fillStyle = FC.nose;
  c.beginPath(); c.moveTo(-6, -6); c.lineTo(flat ? -10 : -7, flat ? -9 : -13); c.lineTo(-3, -8); c.closePath(); c.fill();
  ell(c, 0, 0, 11, 9.5, 0, FC.g);
  c.strokeStyle = FC.d; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath();
  c.moveTo(-3, -8.5); c.lineTo(-2, -4.5); c.moveTo(0.5, -9.2); c.lineTo(0.5, -5); c.moveTo(4, -8.5); c.lineTo(3, -4.5);
  c.moveTo(-9, 1); c.lineTo(-5, 1.5); c.moveTo(-9, 4); c.lineTo(-5, 3.5); c.stroke();
  ell(c, 6, 4, 5.5, 3.8, 0, FC.l);
  ell(c, 4.5, -1.5, flat ? 3.2 : 2.9, flat ? 2.8 : 2.3, 0, FC.eye);
  c.fillStyle = '#1A1A1A'; c.fillRect(4, -3.4, 1, 3.8);
  c.fillStyle = FC.nose; c.beginPath(); c.moveTo(9, 1); c.lineTo(11, 0.5); c.lineTo(10.2, 2.5); c.closePath(); c.fill();
  if (flat) { ell(c, 8, 6, 3, 2.6, 0, '#4A2A2A'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(7, 3.8); c.lineTo(8, 6); c.lineTo(9, 3.8); c.fill(); }
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.8; c.beginPath();
  c.moveTo(9, 3); c.lineTo(17, 1); c.moveTo(9, 4); c.lineTo(17, 5); c.moveTo(8.5, 5); c.lineTo(15, 8); c.stroke();
  c.restore();
}
function drawFig(c, x, y, s, pose, t, facing = 1) {
  c.save(); c.translate(x, y); c.scale(s * facing, s);
  if (pose !== 'perch') ell(c, 0, 1, 28, 4, 0, 'rgba(0,0,0,.14)');
  if (pose === 'run') {
    const p = t * 16, bob = Math.sin(p * 2) * 1.5;
    c.lineCap = 'round';
    const legs = (col, off) => {
      c.strokeStyle = col; c.lineWidth = 5; c.beginPath();
      const a = 0.9 * Math.sin(p + off), b = -0.9 * Math.sin(p + off);
      c.moveTo(16, -16 + bob); c.lineTo(16 + Math.sin(a) * 15, -16 + bob + Math.cos(a) * 15);
      c.moveTo(-16, -16 + bob); c.lineTo(-16 + Math.sin(b) * 15, -16 + bob + Math.cos(b) * 15); c.stroke();
    };
    legs(FC.d, 0.7);
    c.strokeStyle = FC.g; c.lineWidth = 6.5; c.beginPath(); c.moveTo(-24, -20 + bob);
    c.bezierCurveTo(-40, -22, -46, -40 + 5 * Math.sin(p * 0.7), -36, -50); c.stroke();
    c.strokeStyle = FC.d; c.setLineDash([4, 5]); c.stroke(); c.setLineDash([]);
    ell(c, 0, -21 + bob, 26, 10.5, 0, FC.g);
    ell(c, 4, -15 + bob, 17, 4.5, 0, FC.l);
    c.strokeStyle = FC.d; c.lineWidth = 3;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(-17 + i * 8, -30 + bob); c.quadraticCurveTo(-14 + i * 8, -23 + bob, -18 + i * 8, -16 + bob); c.stroke(); }
    legs(FC.g, 0);
    drawFigHead(c, 28, -28 + bob, 1, 'calm');
  } else {
    const hiss = pose === 'hiss';
    c.strokeStyle = FC.g; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-8, -3); c.quadraticCurveTo(-26, 0, -24, -18 + Math.sin(t * 3) * 3); c.stroke();
    c.strokeStyle = FC.d; c.setLineDash([4, 5]); c.stroke(); c.setLineDash([]);
    ell(c, 0, -19, 14, hiss ? 22 : 19, 0, FC.g);
    if (hiss) { c.strokeStyle = FC.g; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 9; i++) { const a = -2.6 + i * 0.25; c.moveTo(Math.cos(a) * 13, -19 + Math.sin(a) * 21); c.lineTo(Math.cos(a) * 17, -19 + Math.sin(a) * 25); } c.stroke(); }
    c.strokeStyle = FC.d; c.lineWidth = 3;
    for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-4, -18 + i * 7, 9, -0.9, 0.9); c.stroke(); }
    ell(c, 6, -14, 6, 10, 0, FC.l);
    c.strokeStyle = FC.g; c.lineWidth = 5; c.beginPath(); c.moveTo(4, -8); c.lineTo(5, 0); c.moveTo(10, -8); c.lineTo(11, 0); c.stroke();
    drawFigHead(c, 5, hiss ? -46 : -42, 1, hiss ? 'hiss' : 'calm');
  }
  c.restore();
}

/* ============================== ART: PERSON (you) ============================== */
const PC = { skin: '#E7B48A', skinD: '#D39C72', hair: '#3A2A22', hood: '#3F7F76', hoodD: '#2E5F58', jeans: '#3E5A82', jeansD: '#2F4566', shoe: '#2A2421' };
function arm(c, sx, sy, a, col) {
  const A = a[0], B = A + a[1];
  const ex = sx + Math.sin(A) * 23, ey = sy + Math.cos(A) * 23;
  const hx = ex + Math.sin(B) * 21, hy = ey + Math.cos(B) * 21;
  c.strokeStyle = col; c.lineWidth = 10; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.lineTo(hx, hy); c.stroke();
  circle(c, hx, hy, 5.2, PC.skin);
  return { x: hx, y: hy, a: B };
}
function drawPerson(c, x, y, s, pose, t, facing = 1, opts = {}) {
  c.save(); c.translate(x, y); c.scale(s * facing, s);
  ell(c, 2, 1, 32, 5, 0, 'rgba(0,0,0,.16)');
  let lean = 0, fa = [0.5, 0.4], na = [0.35, 0.3], footN = 9, footF = -7;
  if (pose === 'hose') { na = [1.25, 0.25]; fa = [1.0, 0.55]; }
  if (pose === 'tug') { lean = -0.3 - (opts.jerk || 0) * 0.12; na = [1.72, 0.02]; fa = [1.62, 0.08]; footN = 26; footF = -16; }
  if (pose === 'oof') { lean = -0.42 + Math.sin(t * 25) * 0.05; na = [2.6, 0.5]; fa = [2.3, 0.7]; footN = 18; footF = -20; }
  if (pose === 'cheer') { na = [2.95, 0.15]; fa = [3.05, -0.2]; lean = Math.sin(t * 7) * 0.05; }
  const hipY = -70;
  c.lineCap = 'round';
  c.strokeStyle = PC.jeansD; c.lineWidth = 13; c.beginPath(); c.moveTo(-3, hipY); c.lineTo(footF, -4); c.stroke();
  ell(c, footF + 5, -3, 10, 5, 0, PC.shoe);
  c.strokeStyle = PC.jeans; c.lineWidth = 13; c.beginPath(); c.moveTo(3, hipY); c.lineTo(footN, -4); c.stroke();
  ell(c, footN + 5, -3, 10, 5, 0, PC.shoe);
  c.save(); c.translate(0, hipY); c.rotate(lean);
  arm(c, -2, -50, fa, PC.hoodD);
  c.fillStyle = PC.hood; rr(c, -16, -60, 32, 64, 13); c.fill();
  c.fillStyle = PC.hoodD; rr(c, -9, -16, 20, 10, 4); c.fill();
  c.strokeStyle = PC.hoodD; c.lineWidth = 1.5; c.beginPath(); c.moveTo(6, -56); c.lineTo(6, -18); c.stroke();
  // head
  ell(c, 0, -62, 10, 5, 0, PC.hoodD);
  circle(c, 3, -75, 14, PC.skin);
  c.fillStyle = PC.hair; c.beginPath(); c.arc(1, -77, 14.8, Math.PI * 0.92, Math.PI * 2.02); c.fill();
  rr(c, -14, -80, 9, 13, 4); c.fill();
  circle(c, -3, -73, 3.2, PC.skinD);
  circle(c, 11, -76, 1.9, '#2A2421');
  c.strokeStyle = '#2A2421'; c.lineWidth = 1.6; c.beginPath();
  if (pose === 'oof') { c.arc(11, -67, 2.6, 0, TAU); } else { c.arc(10, -69, 4, 0.2 * Math.PI, 0.75 * Math.PI); }
  c.stroke();
  if (opts.hat) {
    ell(c, 3, -86, 25, 5, -0.05, '#E4C57E');
    c.fillStyle = '#E4C57E'; rr(c, -9, -101, 24, 16, 8); c.fill();
    c.fillStyle = MC.collar; c.fillRect(-9, -90, 24, 4);
  }
  const hand = arm(c, 4, -50, na, PC.hood);
  if (pose === 'hose') {
    c.save(); c.translate(hand.x, hand.y); c.rotate(-hand.a + Math.PI / 2);
    c.fillStyle = '#5E6670'; rr(c, -2, -3, 16, 6, 2); c.fill(); c.fillStyle = '#E0673F'; c.fillRect(10, -3.5, 5, 7);
    c.restore();
    if (opts.out) { const p = toLogical(c, hand.x + Math.sin(hand.a) * 16, hand.y + Math.cos(hand.a) * 16); opts.out.x = p.x; opts.out.y = p.y; }
  } else if (opts.out) { const p = toLogical(c, hand.x, hand.y); opts.out.x = p.x; opts.out.y = p.y; }
  c.restore();
  c.restore();
}

/* ============================== ART: props ============================== */
function tennisBall(c, x, y, r) {
  circle(c, x, y, r, '#CFE04A');
  c.strokeStyle = '#F4F7E0'; c.lineWidth = Math.max(1, r * 0.2);
  c.beginPath(); c.arc(x - r, y, r * 0.85, -0.9, 0.9); c.stroke();
  c.beginPath(); c.arc(x + r, y, r * 0.85, Math.PI - 0.9, Math.PI + 0.9); c.stroke();
}
function poopShape(c, x, y, s, age) {
  const col = '#6B4423', hi = 'rgba(255,255,255,.22)';
  ell(c, x, y + 1 * s, 11 * s, 3 * s, 0, 'rgba(0,0,0,.15)');
  ell(c, x, y - 3 * s, 10 * s, 4.8 * s, 0, col);
  ell(c, x + 1 * s, y - 7.5 * s, 7 * s, 3.8 * s, 0, '#7A4F2A');
  ell(c, x - 0.5 * s, y - 11 * s, 4.2 * s, 2.9 * s, 0, col);
  c.fillStyle = col; c.beginPath(); c.moveTo(x - 2 * s, y - 12.5 * s); c.quadraticCurveTo(x + 1 * s, y - 17 * s, x + 3 * s, y - 15 * s); c.lineTo(x + 1.5 * s, y - 11 * s); c.fill();
  ell(c, x - 3 * s, y - 8.5 * s, 2 * s, 1 * s, -0.3, hi);
  if (age > 5) {
    c.strokeStyle = 'rgba(120,160,60,.7)'; c.lineWidth = 1.5 * s; c.lineCap = 'round';
    for (let k = -1; k <= 1; k++) {
      c.beginPath();
      for (let i = 0; i <= 8; i++) { const yy = y - 16 * s - i * 2.5 * s, xx = x + k * 6 * s + Math.sin(i * 0.9 + now * 5 + k) * 2 * s; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
      c.stroke();
    }
    for (let k = 0; k < 2; k++) {
      const fx = x + Math.cos(now * 7 + k * 3) * 13 * s, fy = y - 20 * s + Math.sin(now * 11 + k) * 6 * s;
      ell(c, fx - 1.5 * s, fy - 2 * s, 2 * s, 1.2 * s, -0.5, 'rgba(255,255,255,.8)');
      ell(c, fx + 1.5 * s, fy - 2 * s, 2 * s, 1.2 * s, 0.5, 'rgba(255,255,255,.8)');
      circle(c, fx, fy, 1.6 * s, '#1A1A1A');
    }
  }
}
function pawPrint(c, x, y, s, rot, col) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
  ell(c, 0, 3, 5, 4.2, 0, col);
  circle(c, -5, -3, 2.2, col); circle(c, -1.8, -6, 2.2, col); circle(c, 1.8, -6, 2.2, col); circle(c, 5, -3, 2.2, col);
  c.restore();
}
function bone(c, x, y, s) {
  c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-0.3);
  c.fillStyle = '#D9A566';
  rr(c, -9, -3.5, 18, 7, 3); c.fill();
  circle(c, -9, -3.5, 4, '#D9A566'); circle(c, -9, 3.5, 4, '#D9A566'); circle(c, 9, -3.5, 4, '#D9A566'); circle(c, 9, 3.5, 4, '#D9A566');
  c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-6, -2.5, 12, 1.6);
  c.restore();
}
function mountains(c, baseY, w, col, snow, seed, off = 0) {
  c.fillStyle = col; c.beginPath(); c.moveTo(-10, baseY);
  const pts = [];
  for (let i = 0; i <= 12; i++) { const x = i / 12 * (w + 20) - 10 - (off % 1); const h = 40 + hash(seed + i) * 70 + (i % 3 === 1 ? 25 : 0); pts.push([x, baseY - h]); c.lineTo(x, baseY - h); }
  c.lineTo(w + 10, baseY); c.closePath(); c.fill();
  if (snow) {
    c.fillStyle = snow;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i]; if (y > baseY - 70) continue;
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i + 1];
      const f = 0.3;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (x0 - x) * f, y + (y0 - y) * f); c.lineTo(x - 3, y + 12); c.lineTo(x + 4, y + 9); c.lineTo(x + (x1 - x) * f, y + (y1 - y) * f); c.closePath(); c.fill();
    }
  }
}

/* ============================== FX ============================== */
let pops = [], parts = [], mud = [];
function pop(x, y, text, color = '#2A2421', size = 18) { pops.push({ x, y, text, color, size, life: 1.3 }); }
function puff(x, y, color, n = 10, spd = 120, g = 300, size = 3) {
  for (let k = 0; k < n; k++) { const a = rand(0, TAU), v = rand(spd * 0.3, spd); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - spd * 0.3, g, life: 0.6, max: 0.6, color, size: rand(size * 0.5, size) }); }
}
function updateFx(dt) {
  for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; }
  parts = parts.filter(p => p.life > 0);
  for (const p of pops) { p.y -= 28 * dt; p.life -= dt; }
  pops = pops.filter(p => p.life > 0);
  for (const m of mud) m.life -= dt;
  mud = mud.filter(m => m.life > 0);
}
function drawFx(c) {
  for (const p of parts) { c.globalAlpha = Math.max(0, p.life / p.max); circle(c, p.x, p.y, p.size, p.color); }
  c.globalAlpha = 1;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const p of pops) {
    c.globalAlpha = Math.min(1, p.life * 1.6);
    c.font = `800 ${p.size}px "Baloo 2", "Trebuchet MS", sans-serif`;
    const full = c.measureText(p.text).width;
    if (full > VW - 28) c.font = `800 ${Math.floor(p.size * (VW - 28) / full)}px "Baloo 2", "Trebuchet MS", sans-serif`;
    const w = c.measureText(p.text).width / 2 + 8, x = clamp(p.x, w, VW - w);
    c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = '#FFF8EC'; c.strokeText(p.text, x, p.y);
    c.fillStyle = p.color; c.fillText(p.text, x, p.y);
  }
  c.globalAlpha = 1;
  for (const m of mud) { c.globalAlpha = Math.min(0.85, m.life); pawPrint(c, m.x, m.y, m.s, m.rot, '#6B4A2E'); }
  c.globalAlpha = 1;
}

/* ============================== ART: KID (daughter) ============================== */
function drawKid(c, x, y, s, pose, t, facing = 1) {
  c.save(); c.translate(x, y); c.scale(s * facing, s);
  ell(c, 0, 1, 22, 4, 0, 'rgba(0,0,0,.16)');
  const walking = pose === 'walk', p = t * 13;
  const sw = walking ? Math.sin(p) * 0.45 : 0;
  const hipY = -48, bob = walking ? -Math.abs(Math.cos(p)) * 2 : 0;
  c.lineCap = 'round'; c.lineJoin = 'round';
  // legs
  const legTo = (a, col) => { c.strokeStyle = col; c.lineWidth = 10; c.beginPath(); c.moveTo(0, hipY + bob); const fx = Math.sin(a) * 46, fy = hipY + bob + Math.cos(a) * 46; c.lineTo(fx, Math.min(-3, fy)); c.stroke(); return fx; };
  const f1 = legTo(-sw, PC.jeansD); ell(c, f1 + 4, -3, 8, 4, 0, '#1E1E22'); ell(c, f1 + 9, -3, 3, 3, 0, '#F3EFE6');
  const f2 = legTo(sw, PC.jeans); ell(c, f2 + 4, -3, 8, 4, 0, '#1E1E22'); ell(c, f2 + 9, -3, 3, 3, 0, '#F3EFE6');
  c.save(); c.translate(0, hipY + bob); c.rotate(pose === 'scoop' ? 0.55 : 0.04);
  // ponytail
  const pt = Math.sin(t * (walking ? 13 : 3)) * 0.25;
  c.save(); c.translate(-9, -52); c.rotate(0.5 + pt);
  ell(c, -6, 6, 5.5, 11, 0.3, '#E3C170'); c.restore();
  // far arm
  c.strokeStyle = PC.skinD; c.lineWidth = 7; c.beginPath(); c.moveTo(-2, -36); c.lineTo(-2 - Math.sin(sw) * 12, -18); c.stroke();
  // black band tee
  c.fillStyle = '#1E1E22'; rr(c, -12, -40, 25, 38, 7); c.fill();
  c.fillStyle = '#26262B'; rr(c, -14, -40, 10, 11, 4); c.fill();
  c.save(); c.translate(-1.5, -24); if (facing < 0) c.scale(-1, 1);
  c.strokeStyle = '#F3EFE6'; c.lineWidth = 0.9; c.beginPath(); c.arc(0, 1, 7, 0, TAU); c.stroke();
  c.fillStyle = '#F3EFE6'; c.font = '800 4.4px "Nunito", Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('RAMONES', 0, -8.5);
  c.fillRect(-3, 0, 6, 1); c.fillRect(-0.5, -2.5, 1, 6);
  c.restore();
  // head
  circle(c, 2, -51, 11, PC.skin);
  c.fillStyle = '#E3C170'; c.beginPath(); c.arc(1, -53, 11.6, Math.PI * 0.9, Math.PI * 2.05); c.fill();
  rr(c, -11, -56, 7, 10, 3); c.fill();
  circle(c, -2, -50, 2.4, PC.skinD);
  circle(c, 8, -52, 1.6, '#2A2421');
  c.strokeStyle = '#2A2421'; c.lineWidth = 1.3; c.beginPath(); c.arc(8, -46.5, 3, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke();
  // near arm with bag
  const ha = pose === 'scoop' ? 0.2 : 0.35 + Math.sin(sw) * 0.3;
  const hx = 11 + Math.sin(ha) * 22, hy = -36 + Math.cos(ha) * 22;
  c.strokeStyle = PC.skin; c.lineWidth = 7; c.beginPath(); c.moveTo(11, -36); c.lineTo(hx, hy); c.stroke();
  c.fillStyle = '#1E1E22'; rr(c, 6, -40, 9, 8, 3); c.fill();
  c.fillStyle = MC.collar; c.beginPath(); c.moveTo(hx - 5, hy); c.quadraticCurveTo(hx - 7, hy + 12, hx, hy + 12); c.quadraticCurveTo(hx + 7, hy + 12, hx + 5, hy); c.closePath(); c.fill();
  circle(c, hx, hy, 3.8, PC.skin);
  c.restore();
  c.restore();
}

/* ============================== ART: MOM & DAD ============================== */
const LOOK = {
  dad: { shirt: '#3A3D45', shirtD: '#2C2F36', text: 'RUSH', hair: 'bald', pants: '#3E5A82', pantsD: '#2F4566', tag: '#C7372F' },
  mom: { shirt: '#7B6BA8', shirtD: '#62548C', text: '', hair: '#CF8A57', pants: '#3E5A82', pantsD: '#2F4566', tag: '#CF8A57' }
};
function drawAdult(c, x, y, s, look, pose, t, facing = 1) {
  c.save(); c.translate(x, y); c.scale(s * facing, s);
  ell(c, 4, 1, 26, 5, 0, 'rgba(0,0,0,.16)');
  const walking = pose !== 'ew', p = t * 9;
  const sw = walking ? Math.sin(p) * 0.38 : 0, hipY = -62, bob = walking ? -Math.abs(Math.cos(p)) * 2 : 0;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const leg = (a, col, lift) => {
    c.strokeStyle = col; c.lineWidth = 12; c.beginPath(); c.moveTo(0, hipY + bob);
    const fx = Math.sin(a) * 60, fy = Math.min(-4, hipY + bob + Math.cos(a) * 60) - lift;
    c.lineTo(fx, fy); c.stroke(); ell(c, fx + 5, fy + 1, 10, 5, 0, '#2A2421');
  };
  leg(-sw, look.pantsD, 0);
  leg(pose === 'ew' ? 0.5 : sw, look.pants, pose === 'ew' ? 16 : 0);
  c.save(); c.translate(0, hipY + bob);
  const armTo = (col, tx, ty) => { c.strokeStyle = col; c.lineWidth = 9; c.beginPath(); c.moveTo(3, -44); c.lineTo(tx, ty); c.stroke(); circle(c, tx, ty, 4.6, PC.skin); };
  if (look.hair !== 'bald') { c.fillStyle = look.hair; rr(c, -12, -72, 13, 30, 6); c.fill(); }
  if (pose === 'mow') armTo(PC.skinD, 38, -30);
  else if (pose === 'ew') armTo(PC.skinD, -14, -78);
  else armTo(PC.skinD, 3 - Math.sin(sw) * 22, -22);
  c.fillStyle = look.shirt; rr(c, -15, -50, 31, 52, 9); c.fill();
  c.fillStyle = look.shirtD; rr(c, -17, -50, 12, 13, 5); c.fill();
  if (look.text) {
    c.save(); c.translate(-3, -32); if (facing < 0) c.scale(-1, 1);
    c.fillStyle = '#F3EFE6'; c.font = '900 7px "Baloo 2", "Arial Black", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(look.text, 0, 0); c.fillRect(-9, 6, 18, 1.2); c.restore();
  }
  // head
  circle(c, 3, -64, 13, PC.skin);
  if (look.hair === 'bald') {
    ell(c, -1, -73, 6, 2.6, -0.35, 'rgba(255,255,255,.4)');
  } else {
    c.fillStyle = look.hair; c.beginPath(); c.arc(2, -66, 13.8, Math.PI * 0.85, Math.PI * 2.02); c.fill();
    ell(c, 9, -74, 6, 3, 0.3, look.hair);
  }
  circle(c, -3, -63, 3, PC.skinD);
  circle(c, 10, -65, 1.8, '#2A2421');
  c.strokeStyle = '#2A2421'; c.lineWidth = 1.5; c.beginPath();
  if (pose === 'ew') { c.arc(10, -57, 2.6, 0, TAU); c.moveTo(7, -70); c.lineTo(12, -71.5); }
  else c.arc(9, -59, 3.6, 0.2 * Math.PI, 0.8 * Math.PI);
  c.stroke();
  if (pose === 'mow') armTo(PC.skin, 40, -28);
  else if (pose === 'ew') armTo(PC.skin, 18, -80);
  else armTo(PC.skin, 3 + Math.sin(sw) * 22, -22);
  c.restore();
  if (pose === 'mow') {
    c.strokeStyle = '#7A7F88'; c.lineWidth = 3; c.beginPath(); c.moveTo(38, -91); c.lineTo(64, -22); c.stroke();
    c.fillStyle = '#C7372F'; rr(c, 54, -26, 44, 20, 7); c.fill();
    c.fillStyle = '#A62C25'; rr(c, 54, -12, 44, 7, 3); c.fill();
    c.fillStyle = '#3A3F48'; rr(c, 68, -34, 16, 10, 3); c.fill();
    const vib = Math.sin(t * 60) * 0.6;
    circle(c, 60, -4 + vib, 6, '#1E1E22'); circle(c, 60, -4 + vib, 2.2, '#8A8F98');
    circle(c, 92, -4 + vib, 6, '#1E1E22'); circle(c, 92, -4 + vib, 2.2, '#8A8F98');
  }
  c.restore();
}

/* ============================== LEVEL 1: POOP PATROL (endless) ============================== */
const Poop = {
  id: 'poop', dur: Infinity, stageLen: 20, lawnMax: 7, turbo: 4,
  init() {
    this.t = 0; this.over = false; this.overT = 0;
    this.yTop = VH * 0.46; this.yBot = VH - 34;
    this.scooped = 0; this.squished = 0; this.poops = []; this.bags = []; this.prints = [];
    this.stage = 1; this.stageShown = 0; this.dark = 0;
    this.m = { x: VW * 0.6, y: (this.yTop + this.yBot) / 2, tx: 0, ty: 0, mode: 'run', timer: 0, face: 1, dirty: 0, printT: 0, ball: null, extra: 0 };
    this.kid = { x: VW * 0.25, y: this.yBot - 30, queue: [], scoop: 0, face: 1, walking: false };
    this.walkers = []; this.nextWalker = 7; this.reason = 'lawn'; this.trail = []; this.mowSnd = 0;
    this.target();
    this.nextPoop = 1.0;
    this.balls = Array.from({ length: 4 }, () => ({ x: rand(30, VW - 30), y: rand(this.yTop + 15, this.yBot - 10), z: 0, vx: 0, vy: 0, vz: 0 }));
    this.tufts = Array.from({ length: 140 }, (_, i) => ({ x: hash(i * 3.3) * VW, y: this.yTop - 6 + hash(i * 5.1) * (VH - this.yTop), h: 3 + hash(i) * 5 }));
    this.patches = Array.from({ length: 6 }, (_, i) => ({ x: hash(i * 9.1) * VW, y: this.yTop + 30 + hash(i * 4.7) * (this.yBot - this.yTop - 40), r: 18 + hash(i) * 26 }));
  },
  // difficulty for the current stage
  cfg() {
    const s = this.stage, storm = Math.max(0, s - 4);
    return {
      interval: Math.max(0.2, ([2.4, 1.95, 1.8, 1.6][Math.min(s, 4) - 1] - storm * 0.13) / this.turbo),
      speed: this.turbo * (s >= 2 ? 1.45 : 1) * (1 + storm * 0.08),
      double: s >= 3 ? Math.min(0.9, 0.45 + storm * 0.1) : 0,
      dark: s >= 4
    };
  },
  depth(y) { return 0.62 + 0.5 * (y - this.yTop) / (this.yBot - this.yTop); },
  target(x, y) { this.m.tx = x ?? rand(40, VW - 40); this.m.ty = y ?? rand(this.yTop + 12, this.yBot - 6); },
  hudTime() { return (prof.lang === 'es' ? 'Nivel ' : 'Level ') + this.stage; },
  hudScore() { return L().hud.poop(this.scooped, this.poops.length, this.lawnMax); },
  update(dt) {
    const m = this.m, k = this.kid;
    this.dark += ((this.cfg().dark ? 1 : 0) - this.dark) * Math.min(1, dt * 1.5);
    if (this.over) { this.overT += dt; m.mode = 'sit'; k.walking = false; return; }
    this.t += dt;
    const st = 1 + Math.floor(this.t / this.stageLen);
    if (st !== this.stage || this.stageShown === 0) {
      this.stage = st; this.stageShown = 1;
      const names = L().stages, nm = names[Math.min(st, names.length) - 1];
      pop(VW / 2, VH * 0.3, `${this.hudTime()}: ${nm}`, '#2A2421', 24);
      if (st > 1) { sfx.bark(); buzz([20, 30, 20]); }
    }
    const C = this.cfg();
    m.timer -= dt;
    const d = this.depth(m.y);
    if (m.mode === 'run' || m.mode === 'fetch') {
      let tx = m.tx, ty = m.ty;
      if (m.mode === 'fetch' && m.ball) { tx = m.ball.x; ty = m.ball.y; }
      const dx = tx - m.x, dy = ty - m.y, dd = Math.hypot(dx, dy);
      const sp = (m.mode === 'fetch' ? 250 : 165) * d * C.speed;
      if (dd > 4) { m.x += dx / dd * sp * dt; m.y += dy / dd * sp * dt * 0.8; if (Math.abs(dx) > 3) m.face = dx > 0 ? 1 : -1; }
      if (dd < 8) {
        if (m.mode === 'fetch') { if (m.ball && m.ball.z <= 0) { m.mode = 'run'; m.ball = null; this.target(); } }
        else this.target();
      }
      if (m.mode === 'run') { this.nextPoop -= dt; if (this.nextPoop <= 0) { m.mode = 'squat'; m.timer = 0.8 / Math.sqrt(this.turbo); } }
      if (m.dirty > 0) { m.dirty -= dt; m.printT -= dt; if (m.printT <= 0) { m.printT = 0.13; this.prints.push({ x: m.x + rand(-4, 4) + m.face * 30 * d * 0.8, y: m.y + rand(-2, 2), life: 4, rot: m.face * Math.PI / 2 }); } }
    } else if (m.mode === 'squat') {
      if (m.timer <= 0) {
        const s = 0.8 * d;
        this.poops.push({ x: m.x - m.face * 6 * s, y: m.y + 2, age: 0, own: 0.8 });
        sfx.plop();
        if (m.extra <= 0 && Math.random() < C.double) { m.extra = 1; m.timer = 0.55 / Math.sqrt(this.turbo); m.x += m.face * 14; }
        else { m.extra = 0; m.mode = 'run'; this.target(); this.nextPoop = C.interval * rand(0.8, 1.2); }
      }
    }
    // Maple stepping in poop
    for (const p of this.poops) {
      p.age += dt * (this.stage >= 3 ? 1.4 : 1); p.own -= dt;
      if (p.own <= 0 && p.age > 2 && m.mode !== 'squat' && Math.abs(p.x - (m.x + m.face * 22 * d * 0.8)) < 12 && Math.abs(p.y - m.y) < 9) {
        p.gone = true; this.squished++; m.dirty = 3.5;
        pop(p.x, p.y - 40, L().pop.ew, '#8A4B1E'); sfx.squish(); buzz(30);
        puff(p.x, p.y - 4, '#6B4423', 10, 90);
      }
    }
    this.poops = this.poops.filter(p => !p.gone);
    k.queue = k.queue.filter(p => !p.gone);
    // the scooper
    k.walking = false;
    if (k.scoop > 0) {
      k.scoop -= dt;
      if (k.scoop <= 0 && k.queue.length) {
        const p = k.queue.shift(); p.gone = true; this.scooped++;
        this.poops = this.poops.filter(q => !q.gone);
        this.bags.push({ x: p.x, y: p.y, life: 0.7 });
        pop(p.x, p.y - 36, L().pop.scoop, MC.collarD, 16); sfx.scoop(); buzz(10);
        if (this.scooped % 10 === 0) pop(VW / 2, VH * 0.36, pick(L().cheers), MC.collarD, 22);
      }
    } else if (k.queue.length) {
      const p = k.queue[0];
      const gx = p.x - k.face * 16, gy = p.y + 1;
      const dx = gx - k.x, dy = gy - k.y, dd = Math.hypot(dx, dy);
      if (Math.abs(p.x - k.x) > 20) k.face = p.x > k.x ? 1 : -1;
      if (dd < 8) { k.scoop = 0.22; k.face = p.x >= k.x ? 1 : -1; }
      else { const sp = 290 * this.depth(k.y); k.x += dx / dd * Math.min(dd, sp * dt); k.y += dy / dd * Math.min(dd, sp * dt); k.walking = true; }
    }
    for (const b of this.balls) {
      if (b.z > 0 || b.vz > 0) { b.x += b.vx * dt; b.y += b.vy * dt; b.vz -= 900 * dt; b.z += b.vz * dt; if (b.z <= 0) { b.z = 0; b.vz = Math.abs(b.vz) > 120 ? -b.vz * 0.4 : 0; b.vx *= 0.6; b.vy *= 0.6; } }
      b.x = clamp(b.x, 16, VW - 16); b.y = clamp(b.y, this.yTop + 8, this.yBot);
    }
    for (const b of this.bags) b.life -= dt;
    this.bags = this.bags.filter(b => b.life > 0);
    for (const p of this.prints) p.life -= dt;
    this.prints = this.prints.filter(p => p.life > 0);
    // Mom and Dad crossing the yard
    this.nextWalker -= dt;
    if (this.nextWalker <= 0 && this.walkers.length < (this.stage >= 3 ? 2 : 1)) {
      const kind = Math.random() < 0.45 ? 'mom' : 'dad', mow = kind === 'dad' && Math.random() < 0.6;
      const dir = Math.random() < 0.5 ? 1 : -1, y = rand(this.yTop + 28, this.yBot - 8);
      this.walkers.push({ kind, mow, dir, x: dir > 0 ? -60 : VW + 60, y, ew: false });
      this.nextWalker = rand(6, 10);
      pop(VW / 2, y - 105, kind === 'mom' ? L().pop.momWalk : mow ? L().pop.dadMow : L().pop.dadWalk, LOOK[kind].tag, 18);
    }
    for (const w of this.walkers) {
      const d = this.depth(w.y), s = 0.83 * d;
      w.x += w.dir * (w.mow ? 60 : 50) * d * dt;
      if (w.mow) {
        this.mowSnd -= dt; if (this.mowSnd <= 0) { this.mowSnd = 0.2; noise(0.22, 0.018, 160, 2); }
        const mx = w.x + w.dir * 76 * s;
        if (Math.random() < 0.5) this.trail.push({ x: mx, y: w.y, life: 8 });
        if (Math.random() < 0.3) puff(mx, w.y - 4, '#7FB24E', 1, 60, 300, 2);
        for (const p of this.poops) {
          if (p.gone || Math.abs(p.x - mx) > 22 * d || Math.abs(p.y - w.y) > 10) continue;
          p.gone = true;
          for (let i = 0; i < 4; i++) {
            const a = rand(0, TAU), r = rand(30, 65);
            this.poops.push({ x: clamp(mx + Math.cos(a) * r, 16, VW - 16), y: clamp(w.y + Math.sin(a) * r * 0.55, this.yTop + 10, this.yBot), age: 3, own: 0.4 });
          }
          pop(mx, w.y - 60, L().pop.mowed, '#8A4B1E', 18); sfx.squish(); buzz([40, 30, 40]); puff(mx, w.y - 6, '#6B4423', 22, 160);
        }
      } else {
        const fx = w.x + w.dir * 6 * s;
        for (const p of this.poops) {
          if (Math.abs(p.x - fx) < 11 * d && Math.abs(p.y - w.y) < 7) {
            w.ew = true; this.reason = w.kind; this.over = true;
            pop(w.x, w.y - 120, w.kind === 'dad' ? L().pop.dadStep : L().pop.momStep, '#C2364C', 22);
            puff(p.x, p.y - 4, '#6B4423', 16, 120); sfx.squish(); setTimeout(sfx.lose, 250); buzz([80, 40, 80]);
            return;
          }
        }
      }
    }
    this.poops = this.poops.filter(p => !p.gone);
    k.queue = k.queue.filter(p => !p.gone);
    this.walkers = this.walkers.filter(w => w.x > -90 && w.x < VW + 90);
    for (const tr of this.trail) tr.life -= dt;
    this.trail = this.trail.filter(tr => tr.life > 0);
    if (this.poops.length >= this.lawnMax) { this.reason = 'lawn'; this.over = true; sfx.lose(); buzz([60, 40, 60]); }
  },
  down(x, y) {
    if (this.over) return;
    let best = null, bd = 44;
    for (const p of this.poops) { if (p.claimed) continue; const d = Math.hypot(p.x - x, (p.y - 8) - y); if (d < bd) { bd = d; best = p; } }
    if (best) { best.claimed = true; this.kid.queue.push(best); sfx.pull(); return; }
    for (const b of this.balls) {
      if (Math.hypot(b.x - x, b.y - b.z - 4 - y) < 30) {
        const a = rand(0, TAU); b.vx = Math.cos(a) * 170; b.vy = Math.sin(a) * 110; b.vz = 380; b.z = 0.1;
        this.m.mode = 'fetch'; this.m.ball = b; pop(b.x, b.y - 30, L().pop.fetch, '#2A2421', 16); sfx.bark(); return;
      }
    }
  },
  result() {
    const n = this.scooped;
    const stars = n >= 50 ? 3 : n >= 30 ? 2 : n >= 15 ? 1 : 0;
    const [title, stat] = L().end.poop(n, this.squished, this.stage, this.reason);
    return { stars, score: n, title, stat };
  },
  draw(c) {
    const yT = this.yTop;
    const g = c.createLinearGradient(0, 0, 0, yT);
    g.addColorStop(0, '#8FCBEF'); g.addColorStop(1, '#DDF0F8'); c.fillStyle = g; c.fillRect(0, 0, VW, yT + 2);
    mountains(c, yT - 70, VW, '#8DA2C4', '#FFFFFF', 3);
    for (let i = 0; i < 7; i++) { const x = hash(i + 50) * VW, r = 30 + hash(i + 60) * 26; circle(c, x, yT - 92 - hash(i + 70) * 20, r, i % 2 ? '#5E8A3C' : '#4F7A33'); }
    c.fillStyle = '#6B4A33'; c.fillRect(VW * 0.78, yT - 110, 12, 60);
    const fTop = yT - 72;
    c.fillStyle = '#B98C5E'; c.fillRect(0, fTop, VW, 70);
    c.fillStyle = '#A67A4E'; for (let x = 0; x < VW; x += 22) c.fillRect(x, fTop, 2, 70);
    c.fillStyle = '#C99C6C'; c.fillRect(0, fTop + 10, VW, 5); c.fillRect(0, fTop + 50, VW, 5);
    c.fillStyle = '#ECE6DA'; c.fillRect(0, yT - 150, VW * 0.3, 150);
    c.strokeStyle = '#D8D0C2'; c.lineWidth = 1.5; for (let y = yT - 146; y < yT; y += 9) { c.beginPath(); c.moveTo(0, y); c.lineTo(VW * 0.3, y); c.stroke(); }
    c.fillStyle = '#B5654A'; c.fillRect(0, yT - 30, VW * 0.34, 30);
    c.strokeStyle = '#9A503A'; c.lineWidth = 1;
    for (let r = 0; r < 4; r++) for (let x = (r % 2) * 9; x < VW * 0.34; x += 18) { c.strokeRect(x, yT - 30 + r * 7.5, 18, 7.5); }
    for (let i = 0; i < 6; i++) circle(c, 12 + i * 20, yT - 34, 10, i % 2 ? '#6C9A45' : '#5E8A3C');
    const lg = c.createLinearGradient(0, yT - 8, 0, VH);
    lg.addColorStop(0, '#7DA84A'); lg.addColorStop(1, '#5A8633'); c.fillStyle = lg; c.fillRect(0, yT - 8, VW, VH - yT + 8);
    for (const p of this.patches) { c.fillStyle = 'rgba(150,118,80,.35)'; c.beginPath(); c.ellipse(p.x, p.y, p.r, p.r * 0.35, 0, 0, TAU); c.fill(); }
    c.strokeStyle = 'rgba(40,80,25,.45)'; c.lineWidth = 1.3; c.beginPath();
    for (const t of this.tufts) { c.moveTo(t.x, t.y); c.lineTo(t.x - 1.5, t.y - t.h); c.moveTo(t.x + 2, t.y); c.lineTo(t.x + 3, t.y - t.h * 0.8); }
    c.stroke();
    for (const p of this.prints) { c.globalAlpha = Math.min(0.7, p.life / 2); pawPrint(c, p.x, p.y, 0.55, p.rot, '#5A3A1E'); }
    c.globalAlpha = 1;
    for (const tr of this.trail) { c.globalAlpha = Math.min(0.35, tr.life / 8); ell(c, tr.x, tr.y - 2, 22, 7, 0, '#A6CF6A'); }
    c.globalAlpha = 1;
    if (!this.over) for (const w of this.walkers) {
      c.strokeStyle = LOOK[w.kind].tag; c.globalAlpha = 0.55; c.lineWidth = 3; c.setLineDash([8, 8]); c.lineDashOffset = -now * 30 * w.dir;
      c.beginPath(); c.moveTo(clamp(w.x, 0, VW), w.y); c.lineTo(w.dir > 0 ? VW : 0, w.y); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    }
    const things = [];
    for (const p of this.poops) things.push({ y: p.y, f: () => {
      poopShape(c, p.x, p.y, this.depth(p.y) * 1.35, p.age);
      if (p.claimed) { c.strokeStyle = MC.collar; c.lineWidth = 2.5; c.setLineDash([4, 4]); c.lineDashOffset = -now * 20; c.beginPath(); c.ellipse(p.x, p.y - 2, 18, 7, 0, 0, TAU); c.stroke(); c.setLineDash([]); }
    } });
    for (const b of this.balls) things.push({ y: b.y, f: () => { const s = this.depth(b.y); ell(c, b.x, b.y + 1, 7 * s, 2 * s, 0, 'rgba(0,0,0,.18)'); tennisBall(c, b.x, b.y - 6 * s - b.z, 6.5 * s); } });
    const m = this.m, d = this.depth(m.y);
    const pose = this.over ? 'sit' : m.mode === 'squat' ? 'squat' : 'run';
    things.push({ y: m.y, f: () => drawMaple(c, m.x - m.face * 20 * d * 0.8, m.y, 0.8 * d, pose, now, m.face) });
    const k = this.kid;
    things.push({ y: k.y, f: () => drawKid(c, k.x, k.y, 0.72 * this.depth(k.y), k.scoop > 0 ? 'scoop' : k.walking ? 'walk' : 'stand', now, k.face) });
    for (const w of this.walkers) things.push({ y: w.y + 0.5, f: () => {
      const s = 0.72 * this.depth(w.y);
      drawAdult(c, w.x, w.y, s * 1.15, LOOK[w.kind], w.ew ? 'ew' : w.mow ? 'mow' : 'walk', this.over && !w.ew ? 0 : now, w.dir);
      const label = L().names[w.kind], ty = w.y - 188 * s;
      c.font = '800 12px "Nunito", sans-serif'; const tw = c.measureText(label).width + 14;
      const tx = clamp(w.x, tw / 2 + 4, VW - tw / 2 - 4);
      c.fillStyle = LOOK[w.kind].tag; rr(c, tx - tw / 2, ty - 10, tw, 20, 10); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, tx, ty);
    } });
    things.sort((a, b) => a.y - b.y).forEach(o => o.f());
    for (const b of this.bags) {
      const u = 1 - b.life / 0.7, y = b.y - 10 - u * 50;
      c.globalAlpha = Math.min(1, b.life * 3);
      c.fillStyle = MC.collar; c.beginPath(); c.moveTo(b.x - 9, y - 6); c.quadraticCurveTo(b.x - 12, y + 12, b.x, y + 12); c.quadraticCurveTo(b.x + 12, y + 12, b.x + 9, y - 6); c.closePath(); c.fill();
      c.fillStyle = MC.collarD; c.fillRect(b.x - 3, y - 11, 6, 6);
      c.globalAlpha = 1;
    }
    // dusk: flashlight around the scooper, glow around Maple
    if (this.dark > 0.02) {
      if (!this.dk) this.dk = document.createElement('canvas');
      const dk = this.dk; if (dk.width !== cv.width || dk.height !== cv.height) { dk.width = cv.width; dk.height = cv.height; }
      const dc = dk.getContext('2d');
      dc.setTransform(1, 0, 0, 1, 0, 0); dc.globalCompositeOperation = 'source-over'; dc.clearRect(0, 0, dk.width, dk.height);
      dc.fillStyle = `rgba(16,20,52,${0.78 * this.dark})`; dc.fillRect(0, 0, dk.width, dk.height);
      dc.setTransform(dpr * S, 0, 0, dpr * S, 0, 0); dc.globalCompositeOperation = 'destination-out';
      const hole = (x, y, r) => { const gr = dc.createRadialGradient(x, y, r * 0.35, x, y, r); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); dc.fillStyle = gr; dc.beginPath(); dc.arc(x, y, r, 0, TAU); dc.fill(); };
      hole(k.x + k.face * 30, k.y - 20, 115);
      hole(m.x, m.y - 20, 55);
      for (const p of this.poops) if (p.age > 5) hole(p.x, p.y - 10, 20);
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(dk, 0, 0); c.restore();
      for (let i = 0; i < 12; i++) { const fx = (hash(i * 5.3) * VW + Math.sin(now * 0.7 + i) * 20), fy = yT + hash(i * 8.1) * (VH - yT) + Math.cos(now + i) * 10; c.globalAlpha = this.dark * (0.4 + 0.4 * Math.sin(now * 3 + i)); circle(c, fx, fy, 1.8, '#F4F08A'); }
      c.globalAlpha = 1;
    }
    // lawn meter
    const n = this.poops.length, bx = 22, bw = VW - 44, by = hudB + 16;
    c.fillStyle = 'rgba(255,248,236,.92)'; rr(c, bx - 6, by - 6, bw + 12, 26, 13); c.fill();
    c.strokeStyle = '#2A2421'; c.lineWidth = 2; rr(c, bx - 6, by - 6, bw + 12, 26, 13); c.stroke();
    const seg = bw / this.lawnMax;
    for (let i = 0; i < this.lawnMax; i++) {
      c.fillStyle = i < n ? (n >= this.lawnMax - 2 && Math.floor(now * 5) % 2 ? '#E0445A' : '#8A5A2E') : '#E9DCC4';
      rr(c, bx + i * seg + 2, by, seg - 4, 14, 6); c.fill();
    }
  }
};

/* ============================== LEVEL 2: CATCH FIG ============================== */
const OBS = {
  basket: [46, 34], shoes: [42, 16], cushion: [46, 22], robot: [42, 13], books: [34, 28], plant: [28, 40]
};
const Chase = {
  id: 'chase', dur: 60, mx: 58, ms: 0.72,
  init() {
    this.t = 0; this.over = false; this.overT = 0; this.won = false;
    this.GY = VH * 0.66; this.dist = 0; this.speed = 230; this.gap = 72;
    this.h = 0; this.vy = 0; this.jumps = 0; this.inv = 0;
    this.obs = []; this.treats = []; this.nextObs = 420; this.got = 0; this.hits = 0; this.catchT = 0;
    this.figX = 0;
  },
  hudScore() { return L().hud.chase(this.got); },
  spawn() {
    const type = pick(Object.keys(OBS)), [w, h] = OBS[type];
    const x = VW + 40;
    this.obs.push({ type, x, w, h, hit: false, seed: Math.random() });
    const gap = this.speed * rand(1.25, 2.2);
    if (Math.random() < 0.5) this.treats.push({ x: x + gap * 0.5, y: this.GY - rand(40, 115), got: false });
    if (Math.random() < 0.25) this.treats.push({ x: x + w / 2, y: this.GY - h - 55, got: false });
    this.nextObs = this.dist + gap;
  },
  update(dt) {
    const g = this.GY;
    this.vy += 1900 * dt; this.h -= this.vy * dt; if (this.h <= 0) { this.h = 0; this.vy = 0; this.jumps = 0; }
    if (this.over) { this.overT += dt; return; }
    this.t += dt;
    this.speed = 230 + Math.min(150, this.t * 3);
    const v = this.speed; this.dist += v * dt;
    this.gap -= 2.3 * dt;
    if (this.dist >= this.nextObs) this.spawn();
    this.inv = Math.max(0, this.inv - dt);
    const s = this.ms, x1 = this.mx + 4 * s, x2 = this.mx + 80 * s, y1 = g - this.h - 58 * s, y2 = g - this.h - 3;
    for (const o of this.obs) {
      o.x -= (v + (o.type === 'robot' ? 40 : 0)) * dt;
      if (!o.hit && this.inv === 0 && x1 < o.x + o.w - 5 && x2 > o.x + 5 && y2 > g - o.h + 4) {
        o.hit = true; this.gap += 15; this.hits++; this.inv = 1;
        pop(this.mx + 40, g - this.h - 70, L().pop.bonk, '#C2364C'); sfx.bonk(); buzz(40); puff(this.mx + 50, g - 20, '#fff', 8, 90);
      }
    }
    this.obs = this.obs.filter(o => o.x > -80);
    for (const tr of this.treats) {
      tr.x -= v * dt;
      if (!tr.got && tr.x > x1 - 8 && tr.x < x2 + 8 && tr.y > y1 - 10 && tr.y < y2 + 10) {
        tr.got = true; this.got++; this.gap -= 7; sfx.treat(); pop(tr.x, tr.y - 22, L().pop.treat, MC.collarD, 16); puff(tr.x, tr.y, '#D9A566', 8, 80);
      }
    }
    this.treats = this.treats.filter(tr => !tr.got && tr.x > -30);
    if (this.gap <= 0) { this.gap = 0; this.over = true; this.won = true; this.catchT = this.t; sfx.hiss(); pop(this.figX, g - 150, L().pop.hiss, '#5C606A', 22); setTimeout(sfx.win, 700); }
    else if (this.gap >= 100 || this.t >= this.dur) { this.over = true; this.won = false; sfx.lose(); }
  },
  down() {
    if (this.over) return;
    if (this.jumps < 2) { this.vy = this.jumps === 0 ? -650 : -560; this.jumps++; sfx.jump(); buzz(6); puff(this.mx + 20, this.GY - this.h, 'rgba(255,255,255,.8)', 4, 50); }
  },
  result() {
    const [title, stat] = L().end.chase(this.won, Math.round(this.catchT), this.hits);
    const stars = !this.won ? 0 : this.catchT <= 30 ? 3 : this.catchT <= 42 ? 2 : 1;
    return { stars, score: this.won ? Math.round(1000 - this.catchT * 10) : 0, title, stat };
  },
  drawObs(c, o) {
    const x = o.x, y = this.GY, w = o.w, h = o.h;
    switch (o.type) {
      case 'basket':
        c.fillStyle = '#D9B77E'; c.beginPath(); c.moveTo(x, y - h + 8); c.lineTo(x + w, y - h + 8); c.lineTo(x + w - 4, y); c.lineTo(x + 4, y); c.closePath(); c.fill();
        c.strokeStyle = '#B8935A'; c.lineWidth = 1.5; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x + 2, y - h + 8 + i * 6.5); c.lineTo(x + w - 2, y - h + 8 + i * 6.5); c.stroke(); }
        ell(c, x + 14, y - h + 7, 12, 6, 0.2, '#4F7BC0'); ell(c, x + 30, y - h + 5, 13, 7, -0.2, '#E0673F'); ell(c, x + 22, y - h + 2, 8, 4, 0, '#F3EFE6');
        break;
      case 'shoes':
        for (let k = 0; k < 2; k++) { const sx = x + k * 20; c.fillStyle = k ? '#3F7F76' : '#2E5F58'; rr(c, sx, y - h, 22, h, 6); c.fill(); c.fillStyle = '#fff'; c.fillRect(sx, y - 4, 22, 4); c.fillStyle = '#F3EFE6'; c.fillRect(sx + 6, y - h + 3, 8, 2); }
        break;
      case 'cushion':
        c.fillStyle = '#7F8FB5'; rr(c, x, y - h, w, h, 8); c.fill(); circle(c, x + w / 2, y - h / 2, 2.5, '#5E6C92');
        c.strokeStyle = '#6A7AA2'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + 6, y - h + 4); c.lineTo(x + w - 6, y - h + 4); c.stroke();
        break;
      case 'robot':
        ell(c, x + w / 2, y - h / 2, w / 2, h / 2 + 1, 0, '#3A3F48'); ell(c, x + w / 2, y - h / 2 - 2, w / 2 - 4, h / 2 - 2, 0, '#555B66');
        circle(c, x + w / 2 + 8, y - h / 2 - 2, 2, Math.sin(now * 8) > 0 ? '#5CE17A' : '#2C6B3A');
        break;
      case 'books':
        ['#C24A3C', '#E8C04A', '#3F7F76', '#7F6AA8'].forEach((col, i) => { c.fillStyle = col; rr(c, x + (i % 2) * 3, y - 7 * (i + 1), w - 4, 7, 1.5); c.fill(); });
        break;
      case 'plant':
        c.fillStyle = '#C96A43'; c.beginPath(); c.moveTo(x + 2, y - 20); c.lineTo(x + w - 2, y - 20); c.lineTo(x + w - 5, y); c.lineTo(x + 5, y); c.closePath(); c.fill();
        for (let i = 0; i < 5; i++) ell(c, x + w / 2 + (i - 2) * 5, y - 26 - Math.abs(i - 2) * -3 - (i % 2) * 6, 5, 10, (i - 2) * 0.35, i % 2 ? '#4E9A3E' : '#3F8531');
        break;
    }
  },
  drawRoom(c) {
    const g = this.GY, off = this.dist * 0.75;
    const walls = ['#D5E0C8', '#F2E4B8', '#E9CFC7', '#CBDCE6'];
    const roomW = 700;
    const r0 = Math.floor(off / roomW);
    for (let r = r0; r <= r0 + Math.ceil(VW / roomW) + 1; r++) {
      const x = r * roomW - off;
      c.fillStyle = walls[((r % 4) + 4) % 4]; c.fillRect(x, 0, roomW + 1, g);
      c.fillStyle = 'rgba(0,0,0,.035)'; for (let sx = x; sx < x + roomW; sx += 28) c.fillRect(sx, 0, 12, g - 60);
      c.fillStyle = '#F7F2E8'; c.fillRect(x, g - 60, roomW, 4);
      c.fillStyle = '#8A6446'; c.fillRect(x + roomW - 14, 0, 14, g);
    }
    const span = 170, k0 = Math.floor(off / span) - 1;
    for (let k = k0; k < k0 + VW / span + 3; k++) {
      const x = k * span - off + 30, typ = Math.floor(hash(k * 1.37) * 5);
      if (typ === 0) {
        const wy = g - 210;
        c.fillStyle = '#FFFFFF'; rr(c, x - 4, wy - 4, 88, 98, 4); c.fill();
        const sk = c.createLinearGradient(0, wy, 0, wy + 90); sk.addColorStop(0, '#8FCBEF'); sk.addColorStop(1, '#DDF0F8'); c.fillStyle = sk; c.fillRect(x, wy, 80, 90);
        c.save(); c.beginPath(); c.rect(x, wy, 80, 90); c.clip(); mountains(c, wy + 80, 80, '#8DA2C4', '#fff', k); c.restore();
        c.fillStyle = '#FFFFFF'; c.fillRect(x + 38, wy, 4, 90); c.fillRect(x, wy + 43, 80, 4);
        c.fillStyle = '#C98A6A'; rr(c, x - 14, wy - 10, 18, 112, 6); c.fill(); rr(c, x + 76, wy - 10, 18, 112, 6); c.fill();
      } else if (typ === 1) {
        const fy = g - 200;
        c.fillStyle = '#6B4A33'; c.fillRect(x, fy, 60, 46); c.fillStyle = '#F4EFE4'; c.fillRect(x + 5, fy + 5, 50, 36);
        c.save(); c.beginPath(); c.rect(x + 5, fy + 5, 50, 36); c.clip();
        drawMaple(c, x + 16, fy + 38, 0.34, 'stand', 0, 1, { noShadow: true }); c.restore();
        c.fillStyle = '#6B4A33'; c.fillRect(x + 72, fy + 14, 34, 28); c.fillStyle = '#F4EFE4'; c.fillRect(x + 76, fy + 18, 26, 20);
        c.save(); c.beginPath(); c.rect(x + 76, fy + 18, 26, 20); c.clip(); drawFig(c, x + 88, fy + 38, 0.4, 'sit', 0, 1); c.restore();
      } else if (typ === 2) {
        c.fillStyle = '#A65D48'; rr(c, x - 10, g - 70, 150, 50, 14); c.fill();
        c.fillStyle = '#B86B55'; rr(c, x - 2, g - 90, 134, 34, 12); c.fill();
        c.fillStyle = '#8E4E3C'; rr(c, x - 18, g - 76, 22, 56, 10); c.fill(); rr(c, x + 126, g - 76, 22, 56, 10); c.fill();
        c.fillStyle = '#E8C04A'; rr(c, x + 18, g - 86, 26, 22, 6); c.fill();
      } else if (typ === 3) {
        c.fillStyle = '#8A6446'; c.fillRect(x, g - 190, 80, 190);
        for (let sh = 0; sh < 4; sh++) {
          c.fillStyle = '#6E4F37'; c.fillRect(x + 5, g - 185 + sh * 46, 70, 42);
          for (let b = 0; b < 7; b++) { c.fillStyle = ['#C24A3C', '#E8C04A', '#3F7F76', '#7F6AA8', '#E0673F', '#4F7BC0', '#D9CFB8'][(b + sh * 3 + k) % 7]; c.fillRect(x + 8 + b * 9.5, g - 180 + sh * 46 + (b % 3) * 3, 8, 37 - (b % 3) * 3); }
        }
      } else {
        c.fillStyle = '#FFF4D8'; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(x + 10, g - 150); c.lineTo(x + 50, g - 150); c.lineTo(x + 70, g - 60); c.lineTo(x - 10, g - 60); c.closePath(); c.fill(); c.globalAlpha = 1;
        c.fillStyle = '#3A3F48'; c.fillRect(x + 28, g - 150, 4, 150); ell(c, x + 30, g - 2, 16, 4, 0, '#3A3F48');
        c.fillStyle = '#F4E3B5'; c.beginPath(); c.moveTo(x + 14, g - 150); c.lineTo(x + 46, g - 150); c.lineTo(x + 38, g - 180); c.lineTo(x + 22, g - 180); c.closePath(); c.fill();
      }
    }
    // floor
    const fg = c.createLinearGradient(0, g, 0, VH); fg.addColorStop(0, '#B98A5C'); fg.addColorStop(1, '#94693F');
    c.fillStyle = fg; c.fillRect(0, g, VW, VH - g);
    c.fillStyle = '#F7F2E8'; c.fillRect(0, g - 10, VW, 10);
    c.strokeStyle = 'rgba(80,50,25,.25)'; c.lineWidth = 1.2;
    for (let row = 0; row < 12; row++) {
      const y = g + 8 + row * 16; if (y > VH) break;
      c.beginPath(); c.moveTo(0, y); c.lineTo(VW, y); c.stroke();
      const o2 = (this.dist + row * 57) % 120;
      for (let x = -o2; x < VW; x += 120) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 16); c.stroke(); }
    }
  },
  draw(c) {
    const g = this.GY;
    this.drawRoom(c);
    for (const o of this.obs) this.drawObs(c, o);
    for (const tr of this.treats) bone(c, tr.x, tr.y + Math.sin(now * 5 + tr.x * 0.05) * 3, 1);
    // Fig
    let fx = this.mx + 110 + this.gap * 2.4, fy = g, fpose = 'run', ff = 1, fy2 = 0;
    for (const o of this.obs) { const dd = Math.abs(o.x + o.w / 2 - fx); if (dd < 40) fy2 = Math.max(fy2, (40 - dd) * 1.4); }
    if (this.over && this.won) {
      const shelfX = this.figX + 10, top = g - 160, u = clamp(this.overT / 0.5, 0, 1);
      c.globalAlpha = clamp(this.overT * 4, 0, 1);
      c.fillStyle = '#8A6446'; c.fillRect(shelfX - 26, top, 70, 160); c.fillStyle = '#6E4F37';
      for (let sh = 0; sh < 3; sh++) c.fillRect(shelfX - 21, top + 8 + sh * 50, 60, 44);
      c.globalAlpha = 1;
      fx = this.figX + (shelfX + 8 - this.figX) * u; fy = g + (top - g) * u - Math.sin(u * Math.PI) * 40; fpose = u >= 1 ? 'hiss' : 'run'; ff = -1; fy2 = 0;
    } else if (this.over && !this.won) { fx = this.figX + this.overT * 400; }
    else this.figX = fx;
    if (fx < VW + 60) drawFig(c, fx, fy - fy2, 0.78, fpose, now, fpose === 'hiss' ? -1 : ff);
    // Maple
    const blink = this.inv > 0 && Math.floor(this.inv * 12) % 2 === 0;
    if (!blink) {
      const pose = this.over && this.won && this.h === 0 ? 'bark' : this.h > 0 ? 'leap' : this.over ? 'stand' : 'run';
      drawMaple(c, this.mx, g, this.ms, pose, now, 1, { lift: this.h });
    }
    // chase meter
    const bx = 22, bw = VW - 44, by = hudB + 10;
    c.fillStyle = 'rgba(255,248,236,.92)'; rr(c, bx - 6, by - 6, bw + 12, 26, 13); c.fill();
    c.strokeStyle = '#2A2421'; c.lineWidth = 2; rr(c, bx - 6, by - 6, bw + 12, 26, 13); c.stroke();
    const f = clamp(1 - this.gap / 100, 0, 1);
    c.fillStyle = MC.collar; rr(c, bx, by, Math.max(14, bw * f), 14, 7); c.fill();
    c.save(); c.translate(bx + bw * f - 4, by + 9); c.scale(0.55, 0.55); drawMapleHead(c, { mouth: 'open', ear: 0 }, now); c.restore();
    drawFigHead(c, bx + bw - 2, by + 6, 0.8, 'calm');
  }
};

/* ============================== LEVEL 3: GARDEN DUTY ============================== */
const Garden = {
  id: 'water', dur: 45,
  init() {
    this.t = 0; this.over = false; this.overT = 0;
    this.GY = VH * 0.74; this.px = VW * 0.5; this.face = 1;
    const types = ['sunflower', 'tomato', 'lavender', 'rose'], thirst = [1.15, 0.95, 0.8, 1.05];
    this.plants = [0.1, 0.28, 0.72, 0.9].map((f, i) => ({ x: VW * f, type: types[i], moist: rand(62, 82), thirst: thirst[i], warned: false }));
    this.pointer = null; this.target = null; this.pts = 0; this.jumps = 0; this.zoomies = 0; this.sprayT = 0;
    this.m = { mode: 'wait', timer: 2.6, x: -80, side: -1, wet: 0, t: 0 };
    this.nozzle = { x: this.px + 30, y: this.GY - 100 };
    this.aim = null;
  },
  health() { return this.t > 0 ? Math.round(this.pts / (this.plants.length * this.t) * 100) : 100; },
  hudScore() { return L().hud.water(this.health()); },
  update(dt) {
    const m = this.m;
    m.t += dt;
    if (this.over) { this.overT += dt; return; }
    this.t += dt;
    if (this.t >= this.dur) { this.over = true; (this.health() >= 72 ? sfx.win : sfx.lose)(); return; }
    for (const p of this.plants) {
      p.moist = Math.max(0, p.moist - dt * (5.2 + this.t * 0.07) * p.thirst);
      if (p.moist > 35) this.pts += dt;
      if (p.moist < 20 && !p.warned) { p.warned = true; pop(p.x, this.GY - 120, L().pop.dry, '#C2364C', 15); }
      if (p.moist > 40) p.warned = false;
    }
    // what the finger is on
    this.target = null; this.aim = null;
    if (this.pointer && m.mode !== 'jump') {
      const { x, y } = this.pointer;
      if ((m.mode === 'charge' || m.mode === 'leave') && Math.abs(x - m.x) < 55 && y > this.GY - 120) this.target = 'maple';
      else { let best = null, bd = 1e9; for (const p of this.plants) { const d = Math.abs(p.x - x); if (d < bd) { bd = d; best = p; } } this.target = best; }
    }
    if (this.target === 'maple') {
      this.aim = { x: m.x, y: this.GY - 30 }; this.face = m.x > this.px ? 1 : -1;
      m.wet += dt; puff(m.x, this.GY - 34, '#8FD3FA', 2, 90, 400, 2.5);
      if (m.wet > 0.3) { m.mode = 'zoom'; m.wet = 0; this.zoomies++; pop(m.x, this.GY - 90, L().pop.zoom, MC.collarD, 20); sfx.bark(); }
    } else if (this.target) {
      const p = this.target; p.moist = Math.min(100, p.moist + 46 * dt);
      this.aim = { x: p.x, y: this.GY - 40 }; this.face = p.x > this.px ? 1 : -1;
      if (Math.random() < 0.6) puff(p.x + rand(-8, 8), this.GY - 34, '#8FD3FA', 1, 60, 400, 2.2);
    }
    if (this.aim) { this.sprayT -= dt; if (this.sprayT <= 0) { this.sprayT = 0.14; sfx.spray(); } }
    // Maple
    const dir = -m.side;
    if (m.mode === 'wait') {
      m.timer -= dt;
      if (m.timer <= 0) { m.side = Math.random() < 0.5 ? -1 : 1; m.x = m.side < 0 ? -50 : VW + 50; m.mode = 'charge'; m.wet = 0; }
    } else if (m.mode === 'charge') {
      m.x += dir * (118 + this.t * 1.6) * dt;
      if (Math.abs(m.x - this.px) < 44) {
        m.mode = 'jump'; m.timer = 1.4; this.jumps++; this.pointer = this.pointer ? this.pointer : null;
        pop(this.px, this.GY - 170, L().pop.down, '#C2364C', 20); sfx.bark(); buzz([30, 40, 30]);
        for (let i = 0; i < 4; i++) mud.push({ x: rand(40, VW - 40), y: rand(hudB + 60, VH - 80), s: rand(1.6, 2.4), rot: rand(-0.6, 0.6), life: 3.2 });
      }
    } else if (m.mode === 'jump') {
      m.timer -= dt; m.x = this.px + m.side * 34;
      if (m.timer <= 0) m.mode = 'leave';
    } else if (m.mode === 'leave' || m.mode === 'zoom') {
      m.x -= dir * (m.mode === 'zoom' ? 330 : 190) * dt;
      if (m.x < -70 || m.x > VW + 70) { m.mode = 'wait'; m.timer = Math.max(1.6, rand(2.6, 4.8) - this.t * 0.02); }
    }
  },
  down(x, y) { if (!this.over) this.pointer = { x, y }; },
  move(x, y) { if (this.pointer) this.pointer = { x, y }; },
  up() { this.pointer = null; },
  result() {
    const p = this.health();
    const stars = p >= 86 ? 3 : p >= 72 ? 2 : p >= 55 ? 1 : 0;
    const [title, stat] = L().end.water(p, this.jumps, this.zoomies);
    return { stars, score: p, title, stat };
  },
  drawPlant(c, p) {
    const x = p.x, y = this.GY, h = clamp(p.moist / 60, 0, 1), droop = (1 - h) * 1.0;
    const leaf = p.moist < 12 ? '#A39352' : mix('#8C9A45', '#3F8A34', h), stem = p.moist < 12 ? '#8C7D45' : '#3C7A30';
    // pot
    c.fillStyle = '#C96A43'; c.beginPath(); c.moveTo(x - 17, y - 26); c.lineTo(x + 17, y - 26); c.lineTo(x + 13, y); c.lineTo(x - 13, y); c.closePath(); c.fill();
    c.fillStyle = '#B25A36'; rr(c, x - 20, y - 31, 40, 8, 3); c.fill();
    ell(c, x, y - 31, 16, 3, 0, mix('#8A6A48', '#4A3526', clamp(p.moist / 100, 0, 1)));
    c.save(); c.translate(x, y - 31);
    const sway = Math.sin(now * 1.6 + x) * 0.04;
    if (p.type === 'sunflower') {
      c.rotate(sway + droop * 0.5);
      c.strokeStyle = stem; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(4, -40, droop * 18, -78 + droop * 20); c.stroke();
      ell(c, -8, -30, 9, 4, -0.5 - droop, leaf); ell(c, 9, -46, 9, 4, 0.5 + droop, leaf);
      c.save(); c.translate(droop * 18, -78 + droop * 20); c.rotate(droop * 1.2);
      const pr = 6 + h * 8;
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ell(c, Math.cos(a) * pr, Math.sin(a) * pr, 5 + h * 2, 2.6, a, p.moist < 12 ? '#C9A64A' : '#F2C230'); }
      circle(c, 0, 0, 5 + h * 3, '#6B4423'); c.restore();
    } else if (p.type === 'tomato') {
      c.rotate(sway);
      c.strokeStyle = stem; c.lineWidth = 3;
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(i * 12, -25, i * 16 + droop * i * 10, -52 + droop * 22); c.stroke(); }
      for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + (i - 3.5) * 0.35; ell(c, Math.cos(a) * 26, Math.sin(a) * (40 - droop * 16) - 8, 8, 5, a + droop, leaf); }
      if (h > 0.4) for (let i = 0; i < 4; i++) circle(c, -12 + i * 8, -22 - (i % 2) * 12 + droop * 8, 3.5 + h * 1.5, '#D83A2E');
    } else if (p.type === 'lavender') {
      c.rotate(sway);
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * 0.16 + (i - 3) * droop * 0.25;
        c.save(); c.rotate(a);
        c.strokeStyle = stem; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -52 + droop * 14); c.stroke();
        for (let j = 0; j < 6; j++) ell(c, (j % 2 ? 1.6 : -1.6), -52 + droop * 14 + j * 3.5, 2.2, 2.6, 0, p.moist < 12 ? '#9A8AA6' : mix('#A99BC4', '#7E5BB5', h));
        c.restore();
      }
      for (let i = 0; i < 6; i++) ell(c, (i - 2.5) * 5, -6, 2, 8, (i - 2.5) * 0.3, leaf);
    } else {
      c.rotate(sway);
      c.strokeStyle = stem; c.lineWidth = 3;
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(i * 14 + i * droop * 8, -44 + droop * 18); c.stroke(); }
      for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + (i - 4) * 0.3; ell(c, Math.cos(a) * 20, Math.sin(a) * (34 - droop * 12) - 6, 6, 4, a + droop, leaf); }
      if (h > 0.35) for (let i = -1; i <= 1; i++) {
        const rx = i * 14 + i * droop * 8, ry = -46 + droop * 18, r = 4 + h * 3;
        circle(c, rx, ry, r, '#E0527A'); circle(c, rx, ry, r * 0.55, '#C23A63'); circle(c, rx - 1, ry - 1, r * 0.25, '#F08AA8');
      }
    }
    c.restore();
    // water meter
    const bw = 40, bx = x - bw / 2, by = y - 118;
    c.fillStyle = 'rgba(255,248,236,.9)'; rr(c, bx - 2, by - 2, bw + 4, 10, 5); c.fill();
    const low = p.moist < 25 && Math.floor(now * 4) % 2;
    c.fillStyle = low ? '#E0445A' : p.moist < 35 ? '#E8A33A' : '#3E9BE0'; rr(c, bx, by, Math.max(4, bw * p.moist / 100), 6, 3); c.fill();
  },
  draw(c) {
    const g = this.GY;
    const sk = c.createLinearGradient(0, 0, 0, g); sk.addColorStop(0, '#9CCDEB'); sk.addColorStop(1, '#F6E6C8');
    c.fillStyle = sk; c.fillRect(0, 0, VW, g);
    circle(c, VW * 0.82, hudB + 60, 22, 'rgba(255,240,200,.9)');
    mountains(c, g - 150, VW, '#9AA7C8', '#FFFFFF', 11);
    mountains(c, g - 120, VW, '#7F92B6', null, 21);
    // house
    c.fillStyle = '#ECE6DA'; c.fillRect(0, g - 190, VW, 150);
    c.strokeStyle = '#D8D0C2'; c.lineWidth = 1.5; for (let y = g - 186; y < g - 40; y += 9) { c.beginPath(); c.moveTo(0, y); c.lineTo(VW, y); c.stroke(); }
    c.fillStyle = '#FFFFFF'; rr(c, VW * 0.12 - 4, g - 170, 78, 70, 3); c.fill(); rr(c, VW * 0.7 - 4, g - 170, 78, 70, 3); c.fill();
    c.fillStyle = '#9FC6DE'; c.fillRect(VW * 0.12, g - 166, 70, 62); c.fillRect(VW * 0.7, g - 166, 70, 62);
    c.fillStyle = '#FFFFFF'; c.fillRect(VW * 0.12 + 33, g - 166, 4, 62); c.fillRect(VW * 0.7 + 33, g - 166, 4, 62);
    c.fillStyle = '#6B4A33'; rr(c, VW * 0.44, g - 150, 46, 110, 3); c.fill(); circle(c, VW * 0.44 + 38, g - 95, 2.5, '#E8C04A');
    // lawn + bed + path
    c.fillStyle = '#7DA84A'; c.fillRect(0, g - 40, VW, VH - g + 40);
    c.fillStyle = '#6B4A33'; c.fillRect(0, g - 6, VW, 16);
    c.fillStyle = '#D8CDBB'; for (let i = 0; i < 5; i++) ell(c, this.px + (i % 2 ? 8 : -8), g + 24 + i * 22, 22, 7, 0, '#D8CDBB');
    c.strokeStyle = 'rgba(40,80,25,.4)'; c.lineWidth = 1.2; c.beginPath();
    for (let i = 0; i < 120; i++) { const x = hash(i * 7.7) * VW, y = g + 12 + hash(i * 3.9) * (VH - g); c.moveTo(x, y); c.lineTo(x - 1.5, y - 5); }
    c.stroke();
    for (const p of this.plants) this.drawPlant(c, p);
    // hose on the ground
    const m = this.m, jumping = m.mode === 'jump';
    const out = {};
    drawPerson(c, this.px, g + 6, 0.95, jumping ? 'oof' : 'hose', now, this.face, { hat: true, out });
    this.nozzle = out;
    c.strokeStyle = '#2E8A48'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath();
    c.moveTo(out.x, out.y); c.quadraticCurveTo(this.px - this.face * 10, g + 10, this.px - 40, g + 12); c.quadraticCurveTo(this.px - 120, g + 20, -10, g + 4); c.stroke();
    // water stream
    if (this.aim && !jumping) {
      const a = out, b = this.aim, cxp = (a.x + b.x) / 2, cyp = Math.min(a.y, b.y) - 70;
      c.fillStyle = 'rgba(110,195,245,.85)';
      for (let i = 0; i < 18; i++) {
        const u = (i / 18 + now * 2.2) % 1, iu = 1 - u;
        const x = iu * iu * a.x + 2 * iu * u * cxp + u * u * b.x, y = iu * iu * a.y + 2 * iu * u * cyp + u * u * b.y;
        circle(c, x, y, 2.4 + u * 1.2, 'rgba(110,195,245,.85)');
      }
    }
    // Maple
    if (m.mode !== 'wait') {
      const face = m.mode === 'leave' || m.mode === 'zoom' ? m.side : -m.side;
      const pose = m.mode === 'jump' ? 'jumpup' : (m.mode === 'zoom' && Math.sin(m.t * 9) > 0.3) ? 'leap' : 'run';
      const off = m.mode === 'jump' ? 0 : -face * 22 * 0.8;
      drawMaple(c, m.x + off, g + 8, 0.8, pose, now, face, { lift: pose === 'leap' ? 12 : 0 });
      if (m.mode === 'charge' && (m.x < 30 || m.x > VW - 30)) {
        const ex = clamp(m.x, 26, VW - 26);
        c.fillStyle = '#E0445A'; rr(c, ex - 14, g - 120, 28, 32, 10); c.fill();
        c.fillStyle = '#fff'; c.font = '800 24px "Baloo 2", sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('!', ex, g - 103);
      }
    }
  }
};

/* ============================== LEVEL 4: TUG OF WAR ============================== */
const Tug = {
  id: 'tug', dur: 40,
  init() {
    this.t = 0; this.over = false; this.overT = 0; this.won = false;
    this.m = 0; this.jerk = 0; this.growl = 0; this.nextGrowl = rand(2.6, 4); this.ring = null; this.nextRing = rand(2.2, 3.5);
    this.GY = VH * 0.7; this.hand = { x: 0, y: 0 }; this.mouth = { x: 0, y: 0 }; this.knot = { x: VW / 2, y: this.GY - 40 }; this.taps = 0;
  },
  hudScore() { return L().hud.tug(this.taps); },
  ringR() { return this.ring ? 46 - 36 * (this.ring.t / this.ring.dur) : 0; },
  update(dt) {
    this.jerk = Math.max(0, this.jerk - dt * 6);
    if (this.over) { this.overT += dt; return; }
    this.t += dt;
    let f = 0.17 + 0.0045 * this.t;
    if (this.growl > 0) { this.growl -= dt; f = 0.62; }
    else { this.nextGrowl -= dt; if (this.nextGrowl <= 0) { this.growl = 1.1; this.nextGrowl = rand(2.8, 4.6); pop(VW * 0.72, this.GY - 120, L().pop.grr, '#7C4A22', 22); sfx.growl(); buzz(80); } }
    this.m += f * dt;
    if (this.ring) { this.ring.t += dt; if (this.ring.t > this.ring.dur) { this.ring = null; this.nextRing = rand(2.6, 4.5); } }
    else { this.nextRing -= dt; if (this.nextRing <= 0) this.ring = { t: 0, dur: 1.3 }; }
    if (this.m <= -1) { this.over = true; this.won = true; this.winT = this.t; sfx.win(); }
    else if (this.m >= 1) { this.over = true; this.won = false; sfx.lose(); }
    else if (this.t >= this.dur) { this.over = true; this.won = this.m < 0; this.winT = this.t; (this.won ? sfx.win : sfx.lose)(); }
  },
  down(x, y) {
    if (this.over) return;
    this.taps++; this.m -= 0.042; this.jerk = 1; sfx.pull();
    if (this.ring) {
      const r = this.ringR();
      if (r < 30 && r > 12 && Math.hypot(x - this.knot.x, y - this.knot.y) < 90) {
        this.m -= 0.2; this.ring = null; this.nextRing = rand(2.6, 4.5);
        pop(this.knot.x, this.knot.y - 50, L().pop.big, MC.collarD, 22); sfx.big(); buzz(25); puff(this.knot.x, this.knot.y, '#E8C04A', 14, 140);
      }
    }
  },
  result() {
    const [title, stat] = L().end.tug(this.won, Math.round(this.winT || this.t), this.taps);
    const stars = !this.won ? 0 : this.winT <= 14 ? 3 : this.winT <= 24 ? 2 : 1;
    return { stars, score: this.won ? Math.round(1000 - this.winT * 10) : 0, title, stat };
  },
  draw(c) {
    const g = this.GY;
    // evening living room
    c.fillStyle = '#4E5A7E'; c.fillRect(0, 0, VW, g);
    const glow = c.createRadialGradient(VW * 0.15, g - 180, 10, VW * 0.15, g - 180, 260);
    glow.addColorStop(0, 'rgba(255,214,150,.55)'); glow.addColorStop(1, 'rgba(255,214,150,0)'); c.fillStyle = glow; c.fillRect(0, 0, VW, g);
    // window onto the Wasatch at night
    const wx = VW * 0.52, wy = g - 250, ww = VW * 0.38, wh = 120;
    c.fillStyle = '#F2EBDD'; rr(c, wx - 6, wy - 6, ww + 12, wh + 12, 4); c.fill();
    const ns = c.createLinearGradient(0, wy, 0, wy + wh); ns.addColorStop(0, '#1A1F45'); ns.addColorStop(1, '#3B3F78'); c.fillStyle = ns; c.fillRect(wx, wy, ww, wh);
    c.save(); c.beginPath(); c.rect(wx, wy, ww, wh); c.clip();
    for (let i = 0; i < 20; i++) c.fillStyle = '#FFF6D8', c.fillRect(wx + hash(i) * ww, wy + hash(i + 9) * wh * 0.5, 1.5, 1.5);
    circle(c, wx + ww * 0.78, wy + 24, 10, '#FFF3C4');
    mountains(c, wy + wh, ww + wx, '#2A2F5E', '#C9D2F0', 31);
    c.restore();
    c.fillStyle = '#F2EBDD'; c.fillRect(wx + ww / 2 - 2, wy, 4, wh);
    // lamp
    c.fillStyle = '#3A3F48'; c.fillRect(VW * 0.15 - 2, g - 170, 4, 170); ell(c, VW * 0.15, g - 2, 16, 4, 0, '#3A3F48');
    c.fillStyle = '#F4E3B5'; c.beginPath(); c.moveTo(VW * 0.15 - 18, g - 170); c.lineTo(VW * 0.15 + 18, g - 170); c.lineTo(VW * 0.15 + 10, g - 200); c.lineTo(VW * 0.15 - 10, g - 200); c.closePath(); c.fill();
    // couch behind
    c.fillStyle = '#A65D48'; rr(c, VW * 0.3, g - 100, VW * 0.6, 70, 16); c.fill();
    c.fillStyle = '#8E4E3C'; rr(c, VW * 0.27, g - 80, 28, 60, 12); c.fill(); rr(c, VW * 0.87, g - 80, 28, 60, 12); c.fill();
    c.fillStyle = '#E8C04A'; rr(c, VW * 0.34, g - 94, 30, 24, 8); c.fill();
    // floor + rug
    c.fillStyle = '#8E6440'; c.fillRect(0, g, VW, VH - g);
    c.strokeStyle = 'rgba(40,20,10,.25)'; c.lineWidth = 1.2;
    for (let y = g + 14; y < VH; y += 16) { c.beginPath(); c.moveTo(0, y); c.lineTo(VW, y); c.stroke(); }
    ell(c, VW / 2, g + 30, VW * 0.46, 38, 0, '#D9B88A'); ell(c, VW / 2, g + 30, VW * 0.38, 30, 0, '#C99A62'); ell(c, VW / 2, g + 30, VW * 0.28, 22, 0, '#E6CFA6');
    // win lines
    const lineOff = VW * 0.17;
    c.fillStyle = MC.collar; c.fillRect(VW / 2 - lineOff - 2, g + 6, 4, 50);
    c.fillStyle = '#E0673F'; c.fillRect(VW / 2 + lineOff - 2, g + 6, 4, 50);
    c.fillStyle = '#FFF8EC'; c.fillRect(VW / 2 - 1, g + 12, 2, 40);
    // actors
    const off = this.m * lineOff;
    let px = VW * 0.25 + off * 0.45, mx = VW * 0.72 + off;
    let mPose = this.growl > 0 ? 'shake' : 'pull', mFace = -1;
    let pPose = 'tug';
    if (this.over) {
      if (this.won) { mPose = 'sit'; pPose = 'cheer'; }
      else { mPose = 'run'; mFace = 1; mx += this.overT * 260; pPose = 'oof'; }
    }
    const hand = {}, mouth = {};
    drawPerson(c, px, g + 20, 1.15, pPose, now, 1, { jerk: this.jerk, out: hand });
    drawMaple(c, mx + (mFace < 0 ? 30 : -30), g + 20, 1.15, mPose, now, mFace, { mouthOut: mouth });
    // rope toy
    let ax = hand.x, ay = hand.y, bx = mouth.x, by = mouth.y;
    if (this.over && this.won) { ax = hand.x; ay = hand.y; bx = VW / 2 - lineOff; by = g + 14; }
    if (this.over && !this.won) { ax = mouth.x - 60; ay = g + 10; }
    const midx = (ax + bx) / 2, midy = (ay + by) / 2 + 8;
    const rope = (col, w, dash, offd) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.setLineDash(dash); c.lineDashOffset = offd; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(midx, midy + 6, bx, by); c.stroke(); c.setLineDash([]); };
    rope('#EFE6D2', 8, [], 0); rope(MC.collar, 8, [7, 7], 0); rope('#E0673F', 4, [7, 7], 7);
    this.knot = { x: midx, y: (ay + by) / 2 + 10 };
    circle(c, this.knot.x, this.knot.y, 9, '#EFE6D2'); circle(c, this.knot.x - 3, this.knot.y - 2, 4, MC.collar); circle(c, this.knot.x + 3, this.knot.y + 2, 4, '#E0673F');
    // gold ring
    if (this.ring && !this.over) {
      const r = this.ringR();
      c.strokeStyle = 'rgba(232,192,74,.45)'; c.lineWidth = 3; c.beginPath(); c.arc(this.knot.x, this.knot.y, 21, 0, TAU); c.stroke();
      c.strokeStyle = r < 30 && r > 12 ? '#FFD84A' : '#E8C04A'; c.lineWidth = 5; c.beginPath(); c.arc(this.knot.x, this.knot.y, r, 0, TAU); c.stroke();
    }
    // tug meter
    const bx0 = 22, bw = VW - 44, by0 = hudB + 10;
    c.fillStyle = 'rgba(255,248,236,.92)'; rr(c, bx0 - 6, by0 - 6, bw + 12, 26, 13); c.fill();
    c.strokeStyle = '#2A2421'; c.lineWidth = 2; rr(c, bx0 - 6, by0 - 6, bw + 12, 26, 13); c.stroke();
    c.fillStyle = MC.collar; rr(c, bx0, by0, bw / 2, 14, 7); c.fill();
    c.fillStyle = '#E0673F'; rr(c, bx0 + bw / 2, by0, bw / 2, 14, 7); c.fill();
    const mk = bx0 + bw / 2 + clamp(this.m, -1, 1) * bw / 2;
    circle(c, mk, by0 + 7, 11, '#FFF8EC'); c.strokeStyle = '#2A2421'; c.lineWidth = 2; c.beginPath(); c.arc(mk, by0 + 7, 11, 0, TAU); c.stroke();
    circle(c, mk, by0 + 7, 4, '#2A2421');
  }
};

const LEVELS = [Poop, Chase, Garden, Tug];

/* ============================== HERO (menu) ============================== */
const hero = $('hero'), hx = hero.getContext('2d');
let heroW = 300, heroH = 170;
function resizeHero() {
  const r = hero.getBoundingClientRect();
  heroW = r.width || 300; heroH = r.height || 170;
  hero.width = Math.round(heroW * dpr); hero.height = Math.round(heroH * dpr);
}
function drawHero() {
  if ($('menu').hidden) return;
  const c = hx, now = stillNow(); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const gy = heroH * 0.74;
  const sk = c.createLinearGradient(0, 0, 0, gy); sk.addColorStop(0, '#8FCBEF'); sk.addColorStop(1, '#DDF0F8'); c.fillStyle = sk; c.fillRect(0, 0, heroW, heroH);
  mountains(c, gy - 30, heroW, '#8DA2C4', '#FFFFFF', 7);
  c.fillStyle = '#B98C5E'; c.fillRect(0, gy - 44, heroW, 40); c.fillStyle = '#A67A4E'; for (let x = 0; x < heroW; x += 18) c.fillRect(x, gy - 44, 2, 40);
  c.fillStyle = '#7DA84A'; c.fillRect(0, gy - 6, heroW, heroH - gy + 6);
  c.strokeStyle = 'rgba(40,80,25,.4)'; c.lineWidth = 1.2; c.beginPath();
  for (let i = 0; i < 60; i++) { const x = (hash(i * 3.1) * heroW - now * 60) % heroW, y = gy + hash(i * 7.3) * (heroH - gy); const xx = x < 0 ? x + heroW : x; c.moveTo(xx, y); c.lineTo(xx - 1.5, y - 5); }
  c.stroke();
  for (let i = 0; i < 3; i++) { const x = ((i * 130 + 60 - now * 60) % (heroW + 60) + heroW + 60) % (heroW + 60) - 30; tennisBall(c, x, gy + 10 + i * 6, 6); }
  const cyc = (now * 1.1) % 1, lift = Math.sin(cyc * Math.PI) * 22;
  drawMaple(c, heroW * 0.36, gy + 16, 1.05, lift > 4 ? 'leap' : 'run', now, 1, { lift });
}

/* ============================== UI FLOW ============================== */
let state = 'menu', cur = null, curIdx = 0, endShown = false;

function recordFor(name, id) { return (records[name] || {})[id]; }
function familyTop(id) {
  let best = null;
  for (const [n, r] of Object.entries(records)) { const x = r[id]; if (x && (!best || x.stars > best.stars || (x.stars === best.stars && x.score > best.score))) best = { name: n, ...x }; }
  return best;
}

function renderMenu() {
  const t = L();
  $('playerField').hidden = !!ARCADE.player;
  $('playerFixed').hidden = !ARCADE.player;
  $('playerFixed').textContent = ARCADE.player;
  document.documentElement.lang = prof.lang;
  $('mKicker').textContent = t.kicker; $('mTitle').innerHTML = t.title;
  $('lPlayer').textContent = t.lPlayer; $('inPlayer').placeholder = t.playerDefault;
  $('mFoot').textContent = t.foot;
  $('langEn').setAttribute('aria-pressed', String(prof.lang === 'en'));
  $('langEs').setAttribute('aria-pressed', String(prof.lang === 'es'));
  const names = Object.keys(records);
  $('chips').innerHTML = names.map(n => `<button class="chip" data-n="${esc(n)}" aria-pressed="${n === playerName()}">${esc(n)}</button>`).join('');
  $('levels').innerHTML = LEVELS.map((lv, i) => {
    const info = t.lv[lv.id], mine = recordFor(playerName(), lv.id), top = familyTop(lv.id);
    return `<button class="lvl" data-i="${i}">
      <span class="num">${i + 1}</span>
      <span><div class="nm">${esc(info.name)}</div><div class="pl">${esc(info.place)}</div>${top ? `<div class="top">${esc(t.famTop(top.name, '★'.repeat(top.stars)))}</div>` : ''}</span>
      <span class="stars">${starStr(mine ? mine.stars : 0)}</span></button>`;
  }).join('');
}

function setHud() {
  if (!cur) return;
  $('hudTitle').textContent = L().lv[cur.id].name;
  $('hudTime').textContent = cur.hudTime ? cur.hudTime() : Math.max(0, Math.ceil(cur.dur - cur.t));
  $('hudScore').textContent = cur.hudScore();
  $('mute').textContent = muted ? 'OFF' : 'SND';
  if (state === 'play' && !cur.hudTime) {
    const left = Math.max(0, Math.ceil(cur.dur - cur.t));
    if (left !== lastSaid && left > 0 && (left % 15 === 0 || left === 10)) {
      lastSaid = left;
      say((prof.lang === 'es' ? left + ' segundos. ' : left + ' seconds left. ') + cur.hudScore());
    }
  }
}

function measureHud() { const r = $('hud').getBoundingClientRect(); hudB = (r.bottom || 70) / S; }

function openIntro(i) {
  curIdx = i; cur = LEVELS[i];
  pops = []; parts = []; mud = [];
  $('hud').hidden = false; measureHud();
  cur.init();
  const info = L().lv[cur.id];
  $('iKicker').textContent = info.place; $('iTitle').textContent = info.name; $('iHow').textContent = info.how;
  $('goBtn').textContent = L().start; $('backBtn').textContent = L().levels;
  $('menu').hidden = true; $('end').hidden = true; $('intro').hidden = false;
  state = 'intro'; setHud();
  $('goBtn').focus({ preventScroll: true });
}
function startLevel() {
  pops = []; parts = []; mud = [];
  cur.init();
  $('intro').hidden = true; $('end').hidden = true;
  state = 'play'; endShown = false; lastSaid = -1;
  say(L().lv[cur.id].name + '. ' + (cur.hudTime ? '' : Math.ceil(cur.dur) + (prof.lang === 'es' ? ' segundos.' : ' seconds.')));
  try { actx().resume && ac.resume(); } catch (e) {}
  sfx.bark();
}
function showEnd() {
  endShown = true; state = 'end';
  const r = cur.result(), name = playerName(), t = L();
  const prev = recordFor(name, cur.id);
  const better = !prev || r.stars > prev.stars || (r.stars === prev.stars && r.score > prev.score);
  if (better && (r.stars > 0 || !prev)) { records[name] = records[name] || {}; records[name][cur.id] = { stars: r.stars, score: r.score }; save(); }
  $('eStars').innerHTML = starStr(r.stars);
  $('eTitle').textContent = r.title; $('eStat').textContent = r.stat;
  $('eNew').textContent = t.newBest; $('eNew').hidden = !(better && prev && r.stars > 0);
  const top = familyTop(cur.id);
  $('eFam').textContent = top ? t.famTop(top.name, '★'.repeat(top.stars)) : t.noFam;
  const last = curIdx === LEVELS.length - 1;
  $('nextBtn').textContent = last ? t.allDone : t.next;
  $('retryBtn').textContent = t.retry; $('levelsBtn').textContent = t.levels;
  $('end').hidden = false;
  say(r.title + '. ' + r.stat);
}
function toMenu() {
  state = 'menu'; cur = null;
  $('hud').hidden = true; $('intro').hidden = true; $('end').hidden = true; $('menu').hidden = false;
  renderMenu(); resizeHero();
}

/* ============================== LOOP ============================== */
let lastT = 0;
function drawIdleBackdrop(c) {
  const sk = c.createLinearGradient(0, 0, 0, VH); sk.addColorStop(0, '#8FCBEF'); sk.addColorStop(0.6, '#DDF0F8'); sk.addColorStop(0.6, '#7DA84A'); sk.addColorStop(1, '#5A8633');
  c.fillStyle = sk; c.fillRect(0, 0, VW, VH);
  mountains(c, VH * 0.6, VW, '#8DA2C4', '#FFFFFF', 5);
}
function loop(ts) {
  const dt = Math.min(0.033, (ts - lastT) / 1000 || 0); lastT = ts; now += dt;
  cx.setTransform(dpr * S, 0, 0, dpr * S, 0, 0);
  if (cur && (state === 'play' || state === 'end')) {
    cur.update(dt); updateFx(dt);
    if (state === 'play') { setHud(); if (cur.over && !endShown && cur.overT > (cur.id === 'chase' && cur.won ? 1.8 : 1.3)) showEnd(); }
  } else updateFx(dt);
  if (cur) { cur.draw(cx); drawFx(cx); } else drawIdleBackdrop(cx);
  drawHero();
  requestAnimationFrame(loop);
}

/* ============================== INPUT ============================== */
const pt = e => ({ x: e.clientX / S, y: e.clientY / S });
cv.addEventListener('pointerdown', e => { e.preventDefault(); if (state !== 'play' || !cur) return; const p = pt(e); cur.down && cur.down(p.x, p.y); try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
cv.addEventListener('pointermove', e => { if (state === 'play' && cur && cur.move) { const p = pt(e); cur.move(p.x, p.y); } });
const up = () => { if (cur && cur.up) cur.up(); };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('lostpointercapture', up);
window.addEventListener('keydown', e => {
  if (state !== 'play' || !cur || e.target.tagName === 'INPUT') return;
  if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); if (cur.id === 'chase' || cur.id === 'tug') cur.down(cur.knot ? cur.knot.x : 0, cur.knot ? cur.knot.y : 0); }
});

$('inPlayer').value = prof.player;
$('inPlayer').addEventListener('input', () => { prof.player = $('inPlayer').value.trim(); save(); renderMenu(); });
$('chips').addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; prof.player = b.dataset.n; $('inPlayer').value = prof.player; save(); renderMenu(); });
$('levels').addEventListener('click', e => { const b = e.target.closest('.lvl'); if (b) openIntro(+b.dataset.i); });
$('langEn').addEventListener('click', () => { prof.lang = 'en'; save(); renderMenu(); });
$('langEs').addEventListener('click', () => { prof.lang = 'es'; save(); renderMenu(); });
$('goBtn').addEventListener('click', startLevel);
$('backBtn').addEventListener('click', toMenu);
$('retryBtn').addEventListener('click', () => { $('end').hidden = true; startLevel(); });
$('levelsBtn').addEventListener('click', toMenu);
$('nextBtn').addEventListener('click', () => { if (curIdx < LEVELS.length - 1) openIntro(curIdx + 1); else toMenu(); });
$('exitBtn').addEventListener('click', toMenu);
$('mute').addEventListener('click', () => { muted = !muted; ARCADE.set('muted', muted); if (muted && silentEl) silentEl.pause(); if (!muted) { unlockAudio(); sfx.bark(); } setHud(); renderMenuSound(); });
document.addEventListener('visibilitychange', () => { lastT = performance.now(); });
window.addEventListener('resize', () => { resize(); if (cur) measureHud(); });

function renderMenuSound() {
  const es = prof.lang === 'es';
  $('menuSound').textContent = muted ? (es ? 'Sonido apagado' : 'Sound off') : (es ? 'Sonido encendido' : 'Sound on');
  $('menuSound').setAttribute('aria-pressed', String(!muted));
}
$('menuSound').addEventListener('click', () => $('mute').click());
$('langEn').addEventListener('click', renderMenuSound); $('langEs').addEventListener('click', renderMenuSound);
resize(); renderMenu(); resizeHero(); renderMenuSound();
requestAnimationFrame(loop);
})();
