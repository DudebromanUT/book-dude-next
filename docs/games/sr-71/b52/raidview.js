// What a bombing raid looks like: the places, falling bombs, craters, the other two bombers, and the sky over Hanoi. The rules are in raid.js.
import { createFlashes } from './flashes.js';
import { createBlast } from './blast.js';
import { buildHanoi } from './places.js';
const CRATERS = 120, rnd = (a, b) => a + Math.random() * (b - a);
// The other two of the cell of three, in metres to the right, up and behind. The real ones kept about a mile apart; these are close enough to see.
const CELL = [[-170, 30, -330], [230, -45, 210]];

export function createRaidView(game) {
  const T = game.THREE, flashes = createFlashes(T), blast = createBlast(game), all = new T.Group(); all.visible = false; game.scene.add(flashes.points, all); let plan = null, hanoi = null, falling, craters, rims, cell = null, count = 0, dark = 0, flakIn = 0; const M = new T.Matrix4(), Q = new T.Quaternion(), V = new T.Vector3(), W = new T.Vector3(), Z = new T.Vector3(0, 0, -1), ONE = new T.Vector3(1, 1, 1);
  const disc = (r, color, up) => { const m = new T.InstancedMesh(new T.CircleGeometry(r, 9).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -up }), CRATERS); m.count = 0; m.frustumCulled = false; m.userData.place = 'any'; return m; };
  rims = disc(19, 0xb9a684, 300); craters = disc(11, 0x17130f, 400); const pits = new T.Group(); pits.add(rims, craters); game.world.add(pits);
  function pit(dy, dx, dz, on) { if (count >= CRATERS) return; const y = dy + (on === 'field' ? 3 : 10), k = rnd(.8, 1.2); M.makeScale(k, 1, k).setPosition(dx, y, dz); rims.setMatrixAt(count, M); M.setPosition(dx, y + .3, dz); craters.setMatrixAt(count, M); rims.count = craters.count = ++count; rims.instanceMatrix.needsUpdate = craters.instanceMatrix.needsUpdate = true; }
  function aircraft() { return game.addedCraft('b-52'); }
  function wing() { if (cell) return cell; const b = aircraft(); falling = new T.InstancedMesh(b.bombGeo, b.bombMat, CRATERS); falling.count = 0; falling.frustumCulled = false; all.add(falling); cell = CELL.map(() => { const g = b.wingman(); all.add(g); return { g, x: 0, y: 0, z: 0, h: 0, bank: 0 }; }); return cell; }
  /** Back to the points already bombed in this mission. */
  function restore(m) {
    count = rims.count = craters.count = 0; flashes.clear(); blast.clear(); const site = plan.sites.length === 1 ? plan.sites[0] : null, base = site || plan.sites[1]; pits.position.set(base.x, base.y, base.z);
    for (const s of plan.sites) for (const [dx, dz, on] of m.state.bomb.runs[s.id]?.points || []) pit(s.y - base.y, dx + s.x - base.x, dz + s.z - base.z, on); for (const c of cell || []) c.h = null;
  }
  return {
    flashes,
    choose(p) {
      plan = p.raid ? p : null; all.visible = pits.visible = !!plan; if (hanoi) hanoi.visible = false; flashes.clear(); blast.clear(); dark = 0; if (!plan) return; wing(); pits.userData.place = p.place || 'base';
      if (p.night) { if (!hanoi) { hanoi = buildHanoi(T); game.world.add(hanoi); } const s = p.sites[0]; hanoi.position.set(s.x, s.y, s.z); hanoi.userData.place = 'base'; hanoi.visible = true; hanoi.userData.lights(1); }
    },
    restore,
    boom(e) { const base = pits.position; pit(e.y - base.y, e.x - base.x, e.z - base.z, e.on); blast.hit(e.x, e.y, e.z, plan.school ? rnd(1.25, 1.6) : rnd(1.2, 1.55), !plan.school); if (Math.random() < .3) flashes.fire(e.x, e.y, e.z); },
    /** The last bomb is down: if enough of them hit, the fuel stored there goes up. */
    finale(e) { blast.finale(e.x, e.y, e.z, plan.school ? 1.45 : 1.8, .7); flashes.fire(e.x, e.y, e.z); }, get shake() { return blast.shake; },
    /** For the print: no smoke or aircraft in the way. */
    clean(fn) { const f = flashes.points.visible, a = all.visible; flashes.points.visible = all.visible = blast.group.visible = false; pits.visible = true; if (hanoi) hanoi.userData.lights(0); try { return fn(); } finally { flashes.points.visible = f; all.visible = a; blast.group.visible = true; } },
    update(dt, s, m, flying) {
      const phase = m.state.phase, bombs = m.state.bomb, up = flying && plan; flashes.update(dt, s, game.renderer.domElement.height); blast.update(dt, s, game.camera); all.visible = !!up; if (!up) return; pits.visible = game.night < .5;                       // the holes show in daylight, in the next day's photo
      // falling bombs
      falling.count = Math.min(CRATERS, bombs.falling.length); bombs.falling.forEach((b, i) => { if (i >= CRATERS) return; V.set(b.vx, b.vy, b.vz).normalize(); Q.setFromUnitVectors(Z, V); M.compose(W.set(b.x - s.x, b.y, b.z - s.z), Q, ONE); falling.setMatrixAt(i, M); }); falling.instanceMatrix.needsUpdate = true;
      // the rest of the cell follows her turns a little late
      const show = plan.night && !s.onGround && s.y > 2500 && phase !== 'landing' && !s.crashed;
      cell.forEach((c, i) => {
        c.g.visible = show; if (!show) { c.h = null; return; } const [r, u, b] = CELL[i], snap = c.h == null; if (snap) c.h = s.headingRad; const k = snap ? 1 : 1 - Math.exp(-dt * .35), turn = Math.atan2(Math.sin(s.headingRad - c.h), Math.cos(s.headingRad - c.h)); c.h += turn * k; c.bank += (Math.max(-.5, Math.min(.5, turn * 2.2)) - c.bank) * (snap ? 1 : 1 - Math.exp(-dt * .8));
        const sn = Math.sin(c.h), cs = Math.cos(c.h), y = u + Math.sin(s.time * .13 + i * 2) * 6; c.g.position.set(r * cs - b * sn, s.y + y, r * sn + b * cs); c.g.rotation.set(s.pitchRad * .6 + .02, -c.h, -c.bank);
      });
      if (!plan.night) return; const site = plan.sites[0], d = Math.hypot(site.x - s.x, site.z - s.z);
      // They know: the city goes dark, one part after another
      const want = phase === 'recon' || phase === 'exit' ? Math.max(0, Math.min(1, (72000 - d) / 34000)) : 0; dark = Math.max(dark, want); if (phase === 'takeoff' || phase === 'climb') dark = 0; hanoi.userData.lights(game.night > .5 ? 1 - dark : 0);
      if (d < 52000 && phase !== 'landing' && dt) { flakIn -= dt; if (flakIn < 0) { flakIn = rnd(.12, .9); const a = rnd(0, 6.283), r = rnd(1500, 13000); flashes.flak(site.x + Math.sin(a) * r, rnd(4500, 9000), site.z + 4000 + Math.cos(a) * r); if (Math.random() < .035) { const x = site.x + rnd(-24000, 24000), z = site.z + rnd(-14000, 22000); flashes.add({ x, y: 100, z, vy: rnd(900, 1100), vx: rnd(-160, 160), vz: rnd(-160, 160), s0: 70, s1: 55, life: rnd(11, 15), rgb: [5, 3.2, 1.4] }); } } }
    }
  };
}
