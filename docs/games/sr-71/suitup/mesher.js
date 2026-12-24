// Turns a distance function (negative inside, metres) into a smooth triangle mesh, in slices so the game never stalls.
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** Distance to a tapered limb from a to b. */
export function limb(x, y, z, a, b, ra, rb) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
  let t = (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz); t = t < 0 ? 0 : t > 1 ? 1 : t;
  return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (ra + (rb - ra) * t);
}
const hash = (x, y, z) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 1274126177) | 0; n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), m = (a, b, t) => a + (b - a) * t;
  return m(m(m(hash(i, j, k), hash(i + 1, j, k), u), m(hash(i, j + 1, k), hash(i + 1, j + 1, k), u), v), m(m(hash(i, j, k + 1), hash(i + 1, j, k + 1), u), m(hash(i, j + 1, k + 1), hash(i + 1, j + 1, k + 1), u), v), w) * 2 - 1;
}
export function gradient(f, x, y, z, e = 0.0025) {
  const a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(a, b, c) || 1; return [a / l, b / l, c / l];
}
/** Slides a point onto the surface of f. */
export function settle(f, p, steps = 4) { let [x, y, z] = p; for (let i = 0; i < steps; i++) { const d = f(x, y, z), g = gradient(f, x, y, z); x -= g[0] * d * 0.9; y -= g[1] * d * 0.9; z -= g[2] * d * 0.9; } return [x, y, z]; }

/** Yields while it works, and returns { position, normal, shade, index, morphPosition, morphNormal }. `puffed` is an optional second shape to morph to. */
export function* surface(f, lo, hi, h, puffed) {
  const n = lo.map((a, i) => Math.ceil((hi[i] - a) / h) + 1), [nx, ny, nz] = n, D = new Float32Array(nx * ny * nz), at = (i, j, k) => i + nx * (j + ny * k), B = 6, reach = h * B * 0.87 * 1.6;
  for (let k = 0; k < nz; k += B) { for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const c = f(lo[0] + (i + B / 2) * h, lo[1] + (j + B / 2) * h, lo[2] + (k + B / 2) * h), skip = Math.abs(c) > reach;
    for (let c3 = k; c3 < Math.min(nz, k + B); c3++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) D[at(a, b, c3)] = skip ? c : f(lo[0] + a * h, lo[1] + b * h, lo[2] + c3 * h);
  } yield; }
  const id = new Int32Array(D.length).fill(-1), P = [], I = [], E = []; for (let a = 0; a < 8; a++) for (const s of [1, 2, 4]) if (!(a & s)) E.push([a, a | s]);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let mask = 0; const v = []; for (let c = 0; c < 8; c++) { const d = D[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; v[c] = d; if (d < 0) mask |= 1 << c; }
    if (mask === 0 || mask === 255) continue;
    let x = 0, y = 0, z = 0, m = 0; for (const [a, b] of E) { if ((v[a] < 0) === (v[b] < 0)) continue; const t = v[a] / (v[a] - v[b]); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; m++; }
    id[at(i, j, k)] = P.length; P.push([lo[0] + (i + x / m) * h, lo[1] + (j + y / m) * h, lo[2] + (k + z / m) * h]);
  }
  yield;
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = D[at(i, j, k)] < 0;
    if (o !== D[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], !o);
    if (o !== D[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], !o);
    if (o !== D[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], !o);
  }
  yield;
  const N = P.length, out = { position: new Float32Array(N * 3), normal: new Float32Array(N * 3), shade: new Float32Array(N * 3), index: I };
  if (puffed) { out.morphPosition = new Float32Array(N * 3); out.morphNormal = new Float32Array(N * 3); }
  for (let q = 0; q < N; q++) {
    const p = settle(f, P[q], 1), g = gradient(f, ...p); let ao = 0;                    // corners and creases get less light
    for (const r of [0.012, 0.03, 0.065]) ao += Math.max(0, r - f(p[0] + g[0] * r, p[1] + g[1] * r, p[2] + g[2] * r)) / r;
    out.position.set(p, q * 3); out.normal.set(g, q * 3); out.shade.fill(Math.max(0.25, 1 - ao * 0.42), q * 3, q * 3 + 3);
    if (puffed) { const b = settle(puffed, p, 3); out.morphPosition.set(b, q * 3); out.morphNormal.set(gradient(puffed, ...b), q * 3); }
    if (q % 400 === 399) yield;
  }
  return out;
}
