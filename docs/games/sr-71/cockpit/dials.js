// Every dial is drawn in its own space where the edge of the glass is radius 100.
// face() is drawn once and cached. live() is drawn every frame.
// source says where the markings came from: 'photo', 'part' or 'game'.
import { turn, LIMITS } from './state.js';

export const INK = '#ece7d8';
export const RED = '#d8382a';
export const AMBER = '#f2ab35';
export const GREEN = '#86dc92';
export const YELLOW = '#e6b822';
const FONT = 'Futura, "Avenir Next", "Trebuchet MS", sans-serif';
const RAD = Math.PI / 180;

export function text(c, str, x, y, size, o = {}) {
  c.font = `${o.weight || 600} ${size}px ${FONT}`;
  c.textAlign = o.align || 'center';
  c.textBaseline = 'middle';
  c.fillStyle = o.color || INK;
  c.fillText(str, x, y, o.max);
}
const polar = (deg, r) => [Math.sin(deg * RAD) * r, -Math.cos(deg * RAD) * r];

// Reads an angle from a table of [value, clockwise degrees from the top].
export function angleFor(table, v) {
  if (v <= table[0][0]) return table[0][1];
  for (let i = 1; i < table.length; i++) {
    const [v0, a0] = table[i - 1], [v1, a1] = table[i];
    if (v <= v1) return a0 + ((a1 - a0) * (v - v0)) / (v1 - v0);
  }
  return table[table.length - 1][1];
}

function tick(c, deg, r0, r1, w, color = INK) {
  const [x0, y0] = polar(deg, r0), [x1, y1] = polar(deg, r1);
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1);
  c.lineWidth = w; c.strokeStyle = color; c.stroke();
}
function scale(c, table, minor, labels, o = {}) {
  const first = table[0][0], last = table[table.length - 1][0];
  for (let v = first; v <= last + 1e-6; v += minor) tick(c, angleFor(table, v), 84, 94, 2);
  for (const [v, label] of labels) {
    const a = angleFor(table, v);
    tick(c, a, 78, 94, 4);
    const [x, y] = polar(a, o.labelR || 61);
    text(c, label, x, y, o.size || 20);
  }
}
function band(c, a0, a1, color, r = 91, w = 7) {
  c.beginPath(); c.arc(0, 0, r, (a0 - 90) * RAD, (a1 - 90) * RAD);
  c.lineWidth = w; c.strokeStyle = color; c.stroke();
}
function needle(c, deg, len, w, o = {}) {
  c.save(); c.rotate(deg * RAD);
  c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 4; c.shadowOffsetY = 2;
  c.beginPath();
  c.moveTo(-w / 2, o.tail || 14); c.lineTo(-w / 2, -len + w * 1.4); c.lineTo(0, -len);
  c.lineTo(w / 2, -len + w * 1.4); c.lineTo(w / 2, o.tail || 14); c.closePath();
  c.fillStyle = o.color || INK; c.fill(); c.restore();
}
function hub(c, r = 9) {
  c.beginPath(); c.arc(0, 0, r, 0, 7); c.fillStyle = '#0c0d0e'; c.fill();
  c.lineWidth = 1.5; c.strokeStyle = '#4a4c4c'; c.stroke();
}
function windowBox(c, x, y, w, h) {
  c.fillStyle = '#050606'; c.fillRect(x - w / 2, y - h / 2, w, h);
  c.strokeStyle = '#55585a'; c.lineWidth = 1.5; c.strokeRect(x - w / 2, y - h / 2, w, h);
}
export function offFlag(c) {
  c.fillStyle = RED; c.fillRect(-32, -16, 64, 32);
  text(c, 'OFF', 0, 1, 24);
}
// Two needles marked L and R, as on the photo's paired gauges.
function pair(c, table, l, r, len = 80) {
  if (l === null && r === null) return offFlag(c);
  for (const [v, name] of [[l, 'L'], [r, 'R']]) {
    if (v === null) continue;
    const a = angleFor(table, v);
    needle(c, a, len, 11);
    const [x, y] = polar(a, len * 0.55);
    text(c, name, x, y, 13, { color: '#111' });
  }
  hub(c);
}
const whole = (v) => Math.round(v).toLocaleString('en-US');
const plural = (n, one, many) => (n === 1 ? one : many);

const SPEED = [[0, 5], [100, 60], [200, 160], [300, 222], [400, 270], [500, 308], [600, 345], [650, 358]];
const CIT = [[0, 200], [200, 250], [300, 285], [350, 338], [400, 382], [450, 445], [500, 495]];
const CIP = [[0, 190], [5, 250], [10, 303], [15, 360], [20, 413], [25, 463], [30, 515]];
const SPIKE = [[0, 240], [5, 285], [10, 333], [15, 385], [20, 435], [25, 480]];
const GLOAD = [[-1, 95 + 0], [0, 180], [1, 270], [2, 360], [3, 435]];
const RPM = [[0, 0], [11000, 319]];
const FUEL = [[0, -95], [80000, 105]];
const CLIMB = [[0, 0], [1000, 48], [2000, 90], [4000, 135], [6000, 172]];
const climbAngle = (v) => 270 + Math.sign(v) * angleFor(CLIMB, Math.abs(v));

function rpmDial(i) {
  const side = i ? 'Right' : 'Left';
  return {
    name: `${side} engine speed`, source: 'part',
    help: 'How fast this engine is spinning. The number on the dial times 100 is turns per minute.',
    value: (s) => (s.engines[i].rpm === null ? 'No reading' : `${whole(s.engines[i].rpm)} turns a minute`),
    face(c) {
      scale(c, RPM, 500, [0, 20, 40, 60, 80, 100].map((n) => [n * 100, String(n)]), { size: 22 });
      band(c, angleFor(RPM, 6000), angleFor(RPM, 7300), '#4f9a5c');
      tick(c, angleFor(RPM, 7400), 74, 96, 6, RED);
      text(c, i ? 'R' : 'L', 0, -26, 24); text(c, 'RPM', 0, 26, 17);
    },
    live(c, s) {
      const v = s.engines[i].rpm;
      if (v === null) return offFlag(c);
      needle(c, angleFor(RPM, v), 82, 11); hub(c);
    },
  };
}
function egtDial(i) {
  return {
    name: `${i ? 'Right' : 'Left'} exhaust temperature`, source: 'photo',
    help: 'How hot the gas leaving this engine is, in degrees Celsius. EGT is short for exhaust gas temperature.',
    value: (s) => (s.engines[i].egtC === null ? 'No reading' : `${whole(s.engines[i].egtC)} °C`),
    face(c) {
      windowBox(c, 0, -14, 132, 58);
      text(c, `${i ? 'R' : 'L'} EGT °C`, 0, 42, 26);
    },
    live(c, s) {
      const v = s.engines[i].egtC;
      text(c, v === null ? 'OFF' : String(Math.round(v)).padStart(3, '0'), 0, -12, 52, { color: v === null ? RED : INK });
    },
  };
}

export const dials = {
  speed: {
    name: 'Airspeed', source: 'part',
    help: 'How hard the air is pushing on the jet, in hundreds of knots. The little window shows Mach. High up, the air is thin, so this can read low while you are going very fast.',
    value: (s) => (s.keas === null ? 'No reading' : `${whole(s.keas)} knots${s.mach === null ? '' : `, Mach ${s.mach.toFixed(2)}`}`),
    face(c) {
      scale(c, SPEED, 20, [1, 2, 3, 4, 5, 6].map((n) => [n * 100, String(n)]), { size: 26, labelR: 62 });
      windowBox(c, 0, 23, 62, 25);
      text(c, 'KNOTS × 100', 0, -24, 10); text(c, 'MACH', -7, 44, 10);
    },
    live(c, s) {
      if (s.keas === null) return offFlag(c);
      text(c, s.mach === null ? '--' : s.mach.toFixed(2), 0, 24, 23);
      needle(c, angleFor(SPEED, s.keas), 86, 10); hub(c);
    },
  },
  attitude: {
    name: 'Attitude', square: true, source: 'part',
    help: 'Which way up you are. Light is sky and dark is ground. If the light part fills the ball, your nose is pointing up.',
    value(s) {
      if (s.pitchDeg === null || s.rollDeg === null) return 'No reading';
      const p = Math.round(s.pitchDeg), r = Math.round(turn(0, s.rollDeg));
      return `Nose ${p === 0 ? 'level' : `${Math.abs(p)}° ${p > 0 ? 'up' : 'down'}`}, ${r === 0 ? 'wings level' : `leaning ${Math.abs(r)}° ${r > 0 ? 'right' : 'left'}`}`;
    },
    face() {},
    live(c, s) {
      if (s.pitchDeg === null || s.rollDeg === null) return offFlag(c);
      const px = 1.9; // units per degree of pitch
      const R = 84;
      c.save();
      c.beginPath(); c.arc(0, 0, R, 0, 7); c.clip();
      c.rotate(-s.rollDeg * RAD);
      const y = Math.max(-R + 6, Math.min(R - 6, s.pitchDeg * px));
      const sky = c.createLinearGradient(0, -R, 0, y);
      sky.addColorStop(0, '#8fa3ad'); sky.addColorStop(1, '#d3d9d7');
      c.fillStyle = sky; c.fillRect(-R * 1.5, -R * 1.5, R * 3, R * 1.5 + y);
      c.fillStyle = '#1b1c1c'; c.fillRect(-R * 1.5, y, R * 3, R * 3);
      c.fillStyle = INK; c.fillRect(-R * 1.5, y - 1.2, R * 3, 2.4);
      const base = Math.round(s.pitchDeg / 10) * 10;
      for (let p = base - 40; p <= base + 40; p += 10) {
        if (p === 0 || Math.abs(p) > 90) continue;
        const yy = (s.pitchDeg - p) * px;
        c.fillStyle = p > 0 ? '#23282a' : INK;
        c.fillRect(-20, yy - 1, 40, 2);
        text(c, String(Math.abs(p)), 33, yy, 13, { color: p > 0 ? '#23282a' : INK });
      }
      // ground lines running to the horizon, as on the photo
      c.strokeStyle = 'rgba(236,231,216,.35)'; c.lineWidth = 1.2;
      for (const x of [-120, -60, 0, 60, 120]) { c.beginPath(); c.moveTo(x * 0.15, y); c.lineTo(x, y + 90); c.stroke(); }
      c.restore();
      for (const a of [-60, -30, -20, -10, 0, 10, 20, 30, 60]) tick(c, 180 + a, 86, a % 30 ? 92 : 97, 2.5);
      c.save(); c.rotate((180 - s.rollDeg) * RAD);
      c.beginPath(); c.moveTo(0, -86); c.lineTo(-7, -73); c.lineTo(7, -73); c.closePath(); c.fillStyle = YELLOW; c.fill(); c.restore();
      // the fixed aeroplane
      c.strokeStyle = '#111'; c.lineWidth = 8; const wing = () => {
        c.beginPath(); c.moveTo(-58, 0); c.lineTo(-22, 0); c.lineTo(-11, 10); c.lineTo(0, 0); c.lineTo(11, 10); c.lineTo(22, 0); c.lineTo(58, 0); c.stroke();
      };
      c.lineJoin = 'round'; wing(); c.strokeStyle = YELLOW; c.lineWidth = 4.5; wing();
    },
  },
  altimeter: {
    name: 'Altimeter', source: 'photo',
    help: 'Height above the sea on three hands. The long hand is hundreds of feet, the short fat one is thousands, and the thin one with a triangle is tens of thousands.',
    value: (s) => (s.altitudeFt === null ? 'No reading' : `${whole(s.altitudeFt)} feet`),
    face(c) {
      for (let i = 0; i < 50; i++) tick(c, i * 7.2, i % 5 ? 86 : 80, 94, i % 5 ? 2 : 4);
      for (let i = 0; i < 10; i++) { const [x, y] = polar(i * 36, 65); text(c, String(i), x, y, 26); }
      text(c, 'ALT', -30, 16, 13);
    },
    live(c, s) {
      const a = s.altitudeFt;
      if (a === null) return offFlag(c);
      const ten = (a / 100000) * 360;
      needle(c, ten, 80, 4);
      const [x, y] = polar(ten, 84);
      c.save(); c.translate(x, y); c.rotate(ten * RAD); c.beginPath(); c.moveTo(0, 9); c.lineTo(-8, -7); c.lineTo(8, -7); c.closePath(); c.fillStyle = INK; c.fill(); c.restore();
      needle(c, ((a % 10000) / 10000) * 360, 48, 15);
      needle(c, ((a % 1000) / 1000) * 360, 84, 8); hub(c);
    },
  },
  triple: {
    name: 'Triple display', square: true, source: 'part',
    help: 'The three numbers that matter most: speed, height and Mach. Mach 1 is the speed of sound. Mach 3 is three times that.',
    value: (s) => (s.mach === null || s.altitudeFt === null ? 'No reading' : `Mach ${s.mach.toFixed(2)} at ${whole(s.altitudeFt)} feet`),
    face(c) {
      for (const [y, label] of [[-62, 'KEAS (KNOTS)'], [0, 'ALTITUDE (FT)'], [62, 'MACH']]) {
        windowBox(c, 0, y - 8, 164, 38); text(c, label, 0, y + 20, 12);
      }
    },
    live(c, s) {
      const rows = [
        [-62, s.keas, (v) => String(Math.round(v))],
        [0, s.altitudeFt, (v) => whole(Math.round(v / 100) * 100)],
        [62, s.mach, (v) => v.toFixed(2)],
      ];
      for (const [y, v, f] of rows) text(c, v === null ? 'OFF' : f(v), 0, y - 7, 37, { color: v === null ? RED : INK });
    },
  },
  compass: {
    name: 'Compass', square: true, source: 'part',
    help: 'The letter at the top is the way you are flying. The arrow points to where the mission wants you to go. Turn until the arrow points straight up.',
    value(s) {
      if (s.headingDeg === null) return 'No reading';
      const names = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
      const go = s.navDistanceNm === null ? '' : `, ${whole(s.navDistanceNm)} miles to go`;
      return `Flying ${names[Math.round(s.headingDeg / 45) % 8]} (${Math.round(s.headingDeg) % 360}°)${go}`;
    },
    face() {},
    live(c, s) {
      if (s.headingDeg === null) return offFlag(c);
      if (s.navDistanceNm !== null) { text(c, whole(s.navDistanceNm), -76, -88, 19); text(c, 'MILES', -76, -73, 11); }
      c.save(); c.rotate(-s.headingDeg * RAD);
      for (let i = 0; i < 72; i++) tick(c, i * 5, i % 2 ? 82 : 78, 88, i % 2 ? 1.6 : 2.6);
      const names = { 0: 'N', 9: 'E', 18: 'S', 27: 'W' };
      for (let i = 0; i < 36; i += 3) {
        c.save(); c.rotate(i * 10 * RAD); text(c, names[i] || String(i), 0, -65, names[i] ? 24 : 16); c.restore();
      }
      c.beginPath(); c.arc(0, 0, 51, 0, 7); c.strokeStyle = '#55585a'; c.lineWidth = 1.5; c.stroke();
      if (s.navBearingDeg !== null) {
        c.rotate(s.navBearingDeg * RAD);
        c.fillStyle = AMBER;
        c.fillRect(-2.5, -34, 5, 82);
        c.beginPath(); c.moveTo(0, -50); c.lineTo(-11, -28); c.lineTo(11, -28); c.closePath(); c.fill();
      }
      c.restore();
      c.beginPath(); c.moveTo(0, -80); c.lineTo(-7, -96); c.lineTo(7, -96); c.closePath(); c.fillStyle = YELLOW; c.fill();
      c.beginPath(); c.moveTo(0, -12); c.lineTo(3, 12); c.lineTo(-3, 12); c.closePath(); c.fillStyle = INK; c.fill();
    },
  },
  climb: {
    name: 'Climb and dive', source: 'photo',
    help: 'How quickly you are going up or down, in thousands of feet a minute. Needle to the left means you are staying level.',
    value(s) {
      const v = s.verticalSpeedFpm;
      if (v === null) return 'No reading';
      return Math.abs(v) < 100 ? 'Level' : `${v > 0 ? 'Climbing' : 'Diving'} ${whole(Math.abs(v))} feet a minute`;
    },
    face(c) {
      for (const sgn of [1, -1]) {
        for (let v = 0; v <= 6000; v += v < 1000 ? 100 : 500) tick(c, climbAngle(sgn * v), 86, 94, 2);
        for (const v of [0, 1, 2, 4]) {
          tick(c, climbAngle(sgn * v * 1000), 78, 94, 4);
          const [x, y] = polar(climbAngle(sgn * v * 1000), 62);
          if (v || sgn > 0) text(c, String(v), x, y, 24);
        }
      }
      tick(c, climbAngle(6000), 78, 94, 4); tick(c, climbAngle(-6000), 78, 94, 4);
      text(c, '6', 66, 0, 24); text(c, 'UP', 0, -30, 14); text(c, 'DOWN', 0, 30, 14);
    },
    live(c, s) {
      if (s.verticalSpeedFpm === null) return offFlag(c);
      needle(c, climbAngle(s.verticalSpeedFpm || 0.001), 84, 10); hub(c);
    },
  },
  inletTemp: {
    name: 'Inlet temperature', source: 'photo',
    help: 'How hot the air is as it reaches the engines. Flying faster heats it up. Slow down before the needle reaches the red mark.',
    value: (s) => (s.citC === null ? 'No reading' : `${whole(s.citC)} °C (limit ${LIMITS.citC})`),
    face(c) {
      scale(c, CIT, 25, [0, 200, 300, 400, 500].map((n) => [n, String(n)]), { size: 21, labelR: 58 });
      tick(c, angleFor(CIT, LIMITS.citC), 74, 97, 9, RED);
      text(c, 'INLET', 0, 24, 13); text(c, '°C', 4, 42, 15);
    },
    live(c, s) { if (s.citC === null) return offFlag(c); needle(c, angleFor(CIT, s.citC), 82, 11); hub(c); },
  },
  inletPressure: {
    name: 'Inlet pressure', source: 'photo',
    help: 'How hard the air is being squeezed into the engines. The red bands at each end mean too little or too much.',
    value: (s) => (s.cipPsi === null ? 'No reading' : `${s.cipPsi.toFixed(1)} pounds per square inch`),
    face(c) {
      band(c, 190, 240, '#c9482f'); band(c, 482, 515, '#c9482f');
      scale(c, CIP, 1, [5, 10, 15, 20, 25].map((n) => [n, String(n)]), { size: 22 });
      text(c, 'PSIA', 0, 34, 16);
    },
    live(c, s) { if (s.cipPsi === null) return offFlag(c); needle(c, angleFor(CIP, s.cipPsi), 82, 11); hub(c); },
  },
  spike: {
    name: 'Inlet spikes', source: 'photo',
    help: 'The pointed cones in front of the engines slide backwards as you go faster. They slow the air down so the engines can use it. This shows how many inches they have moved.',
    value: (s) => { const [l, r] = s.engines.map((e) => e.spikeIn); return l === null || r === null ? 'No reading' : `Left ${l.toFixed(0)} in, right ${r.toFixed(0)} in`; },
    face(c) {
      scale(c, SPIKE, 1, [0, 5, 10, 15, 20, 25].map((n) => [n, String(n)]), { size: 21 });
      text(c, 'SPIKE', 0, 34, 17); text(c, 'IN AFT', 0, 54, 14);
    },
    live(c, s) { pair(c, SPIKE, s.engines[0].spikeIn, s.engines[1].spikeIn, 82); },
  },
  g: {
    name: 'G force', source: 'photo',
    help: 'How heavy you feel. At 1 you feel normal. At 2 you feel twice as heavy.',
    value: (s) => (s.gLoad === null ? 'No reading' : `${s.gLoad.toFixed(1)} times your normal weight`),
    face(c) {
      scale(c, GLOAD.slice(1), 0.2, [0, 1, 2, 3].map((n) => [n, String(n)]), { size: 28, labelR: 58 });
      tick(c, 112, 78, 94, 4); text(c, '-1', 54, 30, 22);
      text(c, 'G', 0, 26, 22);
    },
    live(c, s) {
      if (s.gLoad === null) return offFlag(c);
      const v = s.gLoad;
      needle(c, v < 0 ? 180 + Math.max(-1, v) * 68 : angleFor(GLOAD.slice(1), v), 82, 11); hub(c);
    },
  },
  rpmL: rpmDial(0), rpmR: rpmDial(1), egtL: egtDial(0), egtR: egtDial(1),
  fuel: {
    name: 'Fuel', source: 'part',
    help: 'Fuel left, in thousands of pounds. The SR-71 burns it quickly, which is why you meet a tanker in the air.',
    value: (s) => (s.fuelLb === null ? 'No reading' : `${whole(s.fuelLb)} pounds (${Math.round((s.fuelLb / LIMITS.fuelFullLb) * 100)}% full)`),
    face(c) {
      band(c, angleFor(FUEL, 0), angleFor(FUEL, LIMITS.fuelLowLb), RED);
      scale(c, FUEL, 5000, [0, 20, 40, 60, 80].map((n) => [n * 1000, String(n)]), { size: 23, labelR: 60 });
      windowBox(c, 0, 44, 98, 32);
      text(c, 'FUEL LB × 1000', 0, 74, 11);
    },
    live(c, s) {
      if (s.fuelLb === null) return offFlag(c);
      text(c, whole(Math.round(s.fuelLb / 100) * 100), 0, 45, 25);
      needle(c, angleFor(FUEL, s.fuelLb), 82, 9, { tail: 10 }); hub(c);
    },
  },
  warning: {
    name: 'Missile warning', source: 'game',
    help: 'You are in the middle and up is ahead. A line shows where the enemy radar or missile is coming from. Turn on the jammer, speed up and turn away. On the real jet, the officer in the back seat worked this.',
    value(s) {
      const t = s.threat;
      if (t.level === 'none') return 'All clear';
      if (t.level === 'search') return 'A radar can see you';
      if (t.level === 'track') return 'A radar is following you';
      return t.timeToImpactS === null ? 'Missile launched' : `Missile launched, ${Math.max(0, Math.ceil(t.timeToImpactS))} ${plural(Math.ceil(t.timeToImpactS), 'second', 'seconds')} away`;
    },
    face(c) {
      const g = c.createRadialGradient(0, 0, 10, 0, 0, 100);
      g.addColorStop(0, '#12281a'); g.addColorStop(1, '#07100a');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, 94, 0, 7); c.fill();
      c.strokeStyle = 'rgba(134,220,146,.32)'; c.lineWidth = 1.5;
      for (const r of [32, 62]) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
      for (let i = 0; i < 12; i++) tick(c, i * 30, 86, 94, 2, 'rgba(134,220,146,.6)');
      text(c, 'MISSILE', 0, -56, 14, { color: '#a9c9ae' }); text(c, 'WARNING', 0, -40, 14, { color: '#a9c9ae' });
    },
    live(c, s, now) {
      const t = s.threat;
      const col = t.level === 'launch' ? '#ff5a45' : t.level === 'track' ? AMBER : GREEN;
      if (t.level !== 'none' && t.bearingDeg !== null && s.headingDeg !== null) {
        const a = turn(s.headingDeg, t.bearingDeg);
        const dash = t.level === 'search' ? [7, 7] : [];
        c.save(); c.setLineDash(dash); tick(c, a, 16, 88, t.level === 'launch' ? 9 : 5, col); c.restore();
        if (t.level === 'launch') {
          const near = t.timeToImpactS === null ? 0.5 : Math.max(0, Math.min(1, t.timeToImpactS / 30));
          const [x, y] = polar(a, 20 + near * 60);
          c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill();
        }
      }
      c.fillStyle = GREEN; c.beginPath(); c.moveTo(0, -15); c.lineTo(4, 0); c.lineTo(11, 12); c.lineTo(-11, 12); c.lineTo(-4, 0); c.closePath(); c.fill();
      const lines = { none: 'CLEAR', search: 'RADAR SEES YOU', track: 'RADAR LOCK', launch: 'MISSILE' };
      let label = lines[t.level];
      if (t.level === 'launch' && t.timeToImpactS !== null) label += ` ${Math.max(0, Math.ceil(t.timeToImpactS))}s`;
      c.fillStyle = 'rgba(5,12,8,.88)'; c.fillRect(-70, 38, 140, 27);
      text(c, label, 0, 52, 19, { color: col, max: 134 });
    },
  },
  camera: {
    name: 'Spy camera', square: true, source: 'game',
    help: 'Switch the camera on, fly over the target and take the photo when the box turns green. On the real jet, the officer in the back seat ran the cameras.',
    value(s) {
      const k = s.camera;
      if (k.mode === 'off') return 'Camera off';
      if (k.mode === 'standby') return 'Camera warming up';
      return k.inFrame ? 'Target in view' : `Looking for ${k.targetName || 'the target'}`;
    },
    face(c) {
      c.fillStyle = '#07100a'; c.fillRect(-94, -94, 188, 188);
    },
    live(c, s) {
      const k = s.camera;
      if (k.mode === 'off') { text(c, 'CAMERA OFF', 0, 0, 22, { color: '#8f9490' }); return; }
      const ready = k.mode === 'on' && k.inFrame;
      const col = ready ? GREEN : k.mode === 'on' ? INK : '#8f9490';
      text(c, k.targetName || 'NO TARGET', 0, -78, 18, { color: col, max: 176 });
      c.strokeStyle = col; c.lineWidth = ready ? 5 : 2.5;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        c.beginPath(); c.moveTo(sx * 48, sy * 28 - 12); c.lineTo(sx * 48, sy * 48 - 12); c.lineTo(sx * 26, sy * 48 - 12); c.stroke();
      }
      // The dot is the target: up is ahead, middle is straight below.
      if (k.targetBearingDeg !== null && k.targetDistanceNm !== null && s.headingDeg !== null) {
        const [x, y] = polar(turn(s.headingDeg, k.targetBearingDeg), Math.min(1, k.targetDistanceNm / 60) * 40);
        c.fillStyle = col; c.beginPath(); c.arc(x, y - 12, 8, 0, 7); c.fill();
      }
      const line = k.mode === 'standby' ? 'STANDBY' : ready ? 'IN VIEW' : k.targetDistanceNm !== null ? `${whole(k.targetDistanceNm)} MILES` : 'SEARCHING';
      text(c, line, 0, 53, 21, { color: col, max: 176 });
      const bits = [];
      if (k.photosTaken !== null && k.photosNeeded !== null) bits.push(`PHOTOS ${k.photosTaken} OF ${k.photosNeeded}`);
      if (k.framesLeft !== null) bits.push(`FILM ${k.framesLeft}`);
      text(c, bits.join('   '), 0, 80, 14, { max: 180 });
    },
  },
};
