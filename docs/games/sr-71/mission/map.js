// Sums the live map uses (flightlog/map.js): the colours of the made-up country, and which way to turn.
const WAYS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * Math.max(0, Math.min(1, t)));
/** The colour of the made-up country at one spot: sea, lowland, hills, snow, and sand south of the Mediterranean. */
export function ground(h, z) { if (h <= 0) return mix([58, 112, 138], [30, 66, 98], -h / 200); const low = mix([104, 128, 82], [205, 178, 128], (z - 300000) / 60000); return h < 700 ? mix(low, [138, 128, 92], h / 700) : mix([138, 128, 92], [236, 238, 240], (h - 700) / 1300); }
/** What to do to face the next place, in words. */
export function steer(s, at) { const b = Math.atan2(at.x - s.x, -(at.z - s.z)) * 180 / Math.PI, d = ((b - s.headingDeg + 540) % 360) - 180, a = Math.abs(d); return { compass: WAYS[Math.round((b + 360) % 360 / 45) % 8], turn: a < 8 ? 'It is straight ahead.' : a > 150 ? 'It is behind you. Turn around.' : `Turn ${d > 0 ? 'right' : 'left'}${a < 30 ? ' a little' : ''}.`, miles: Math.hypot(at.x - s.x, at.z - s.z) / 1609.34 }; }
