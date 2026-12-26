// Turns a shutter press into a black and white print of the place, seen from the jet's real direction.
// The camera is moved closer along that line, the way a long lens would frame it.
export function takePhoto(game, photo, size = 512) {
  const T = game.THREE, { site, from, heading, quality, blur } = photo, r = game.renderer;
  const f = site.frame, cam = new T.PerspectiveCamera(2 * Math.atan(f.wide / 2 / 5200) * 180 / Math.PI, 1, 1000, 30000), at = game.world.localToWorld(new T.Vector3(site.x + f.x, site.y || 0, site.z + f.z));
  const eye = new T.Vector3(from.x - site.x, from.y - (site.y || 0), from.z - site.z).normalize().multiplyScalar(5200).add(at);
  const h = heading * Math.PI / 180; cam.position.copy(eye); cam.up.set(Math.sin(h), 0, -Math.cos(h)); cam.lookAt(at); cam.updateMatrixWorld();
  const target = new T.WebGLRenderTarget(size, size, { colorSpace: T.SRGBColorSpace }), px = new Uint8Array(size * size * 4);
  const body = game.jet && (game.jet.root || game.jet), jetWas = body && body.visible, had = r.getRenderTarget(); if (body) body.visible = false;
  r.setRenderTarget(target); r.clear(); const snap = () => r.render(game.scene, cam); game.clouds ? game.clouds.plain(snap) : snap(); r.readRenderTargetPixels(target, 0, 0, size, size, px);
  r.setRenderTarget(had); if (body) body.visible = jetWas; target.dispose();
  return print(px, size, quality, blur);
}

/** Grey, stretched contrast, film grain, and softness when the photo was poor. */
export function print(px, size, quality, blur) {
  const grey = new Float32Array(size * size), hist = new Uint32Array(256);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = ((size - 1 - y) * size + x) * 4, v = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11; grey[y * size + x] = v; hist[v | 0]++; }
  let lo = 0, hi = 255, n = 0; while (n < grey.length * 0.01 && lo < 254) n += hist[lo++]; n = 0; while (n < grey.length * 0.005 && hi > lo + 1) n += hist[hi--];
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), img = g.createImageData(size, size), grain = 10 + (100 - quality) * 0.25;
  for (let i = 0; i < grey.length; i++) { const v = (grey[i] - lo) / (hi - lo) * 225 + 15 + (Math.random() - 0.5) * grain; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
  const soft = Math.round(blur * 6 + (100 - quality) / 35);
  if (soft > 0) { const copy = document.createElement('canvas'); copy.width = copy.height = size; copy.getContext('2d').drawImage(c, 0, 0); g.globalAlpha = 1 / (soft + 1); for (let k = 1; k <= soft; k++) for (const s of [-1, 1]) g.drawImage(copy, s * k * 0.8, s * k * 1.6); g.globalAlpha = 1; }
  return c;
}
