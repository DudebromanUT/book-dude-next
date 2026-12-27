import * as THREE from '../lib/three.module.min.js';
import { patchThree, SUN_DIR, NIGHT } from './atmos.js';
import { createFlight } from './flight.js';
import { createTerrain, makeNoise, surfaceAt, heightAt, baseHeightAt, waterAt, flatten } from './terrain.js';
import { createSky } from './sky.js';
import { createClouds } from './clouds.js';
import { createPost } from './post.js';
import { createCast } from './shade.js';
import { createJet } from './jet.js';
import { createAirfield } from './airfield.js';
import { createControls } from './controls.js';
import { createHud } from './hud.js';
import { createSound } from './sound.js';
import { plugins as pluginList } from './plugins.js';

patchThree(THREE);
const $ = id => document.getElementById(id);
const canvas = $('view');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('menu-text').textContent = 'This browser cannot show 3D graphics, which the game needs.'; for (const b of document.querySelectorAll('#menu button')) b.hidden = true; throw e; }
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.autoClear = false;

const scene = new THREE.Scene(); scene.fog = new THREE.FogExp2(0xffffff, 1);   // switches on our own haze
const camera = new THREE.PerspectiveCamera(50, 1, 5, 1.4e6); camera.rotation.order = 'YXZ';
const world = new THREE.Group(); scene.add(world);
const cockpitScene = new THREE.Scene(), cockpitCamera = new THREE.PerspectiveCamera(62, 1, 0.05, 60);

const noise = makeNoise(THREE), terrain = createTerrain(THREE, noise), sky = createSky(THREE, noise);
scene.add(terrain.group, sky.group);
const clouds = createClouds(THREE, renderer, noise, sky), post = createPost(THREE, renderer); scene.add(clouds.mesh);
const airfield = createAirfield(THREE, terrain); world.add(airfield.group);
const blackbird = createJet(THREE); let jet = blackbird; scene.add(jet.root, jet.shadow);
blackbird.view = { dist: 46, up: 3.2, size: 26, side: 34, eye: [0, 1.15, -12.6], shadow: 21, show: 34 };   // what the cameras need to know about an aircraft

const sunV = new THREE.Vector3(...SUN_DIR).normalize();
const sun = new THREE.DirectionalLight(0xfff0da, 3.4); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.025;
Object.assign(sun.shadow.camera, { left: -21, right: 21, top: 21, bottom: -21, near: 10, far: 90 }); scene.add(sun, sun.target); const cast = createCast(THREE, sun); scene.add(cast.mesh);
const fill = new THREE.HemisphereLight(0x9fc0ea, 0x7d7b68, 0.95); scene.add(fill);
{ // soft sky picture for reflections on the jet
  const env = new THREE.Scene(); env.add(new THREE.Mesh(new THREE.SphereGeometry(10, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: `varying vec3 d; void main(){ vec3 n=normalize(d); vec3 up=mix(vec3(0.62,0.74,0.90),vec3(0.10,0.22,0.48),smoothstep(0.0,0.6,n.y)); vec3 dn=mix(vec3(0.50,0.58,0.66),vec3(0.12,0.14,0.12),smoothstep(0.0,0.35,-n.y)); vec3 c=n.y>0.0?up:dn; c+=vec3(6.0,5.0,3.8)*pow(max(dot(n,normalize(vec3(${SUN_DIR.join(',')}))),0.0),90.0); gl_FragColor=vec4(c,1.0); }` })));
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.03).texture; scene.environmentIntensity = 0.75; cockpitScene.environment = scene.environment; pm.dispose(); }

const flight = createFlight(surfaceAt, waterAt), state = flight.state, controls = createControls(), hud = createHud(), sound = createSound();

// Messages can say {climb} (which way the stick slides to climb) and {goal} (what points to the target in this view).
const say = hud.message; hud.message = (text, seconds) => say(text.replace('{climb}', () => controls.opts.invert ? 'up' : 'down').replace('{goal}', () => game.view === 'cockpit' ? 'orange compass arrow' : 'yellow diamond'), seconds);

// ---------- cameras ----------
const views = {}, tmp = new THREE.Vector3(), cam = { yaw: 0, pitch: 0, shake: 0, fly: null };
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
views.chase = (c, s, dt, snap) => {
  const k = snap ? 1 : 1 - Math.exp(-dt * 2.4);
  cam.yaw += angle(s.headingRad - cam.yaw) * k; cam.pitch += (s.pitchRad * 0.75 - cam.pitch) * k;
  const portrait = c.aspect < 1 ? 1.45 : 1, look = controls.look, yaw = cam.yaw + look.yaw + game.swing, el = 0.17 - cam.pitch + look.pitch, d = jet.view.dist * portrait;
  c.position.set(-Math.sin(yaw) * Math.cos(el) * d, s.y + Math.sin(el) * d + 1.5, Math.cos(yaw) * Math.cos(el) * d);
  c.position.y = Math.max(c.position.y, surfaceAt(s.x + c.position.x, s.z + c.position.z) + 2.2);
  if (s.afterburnerLevel && !still) c.position.y += Math.sin(s.time * 47) * 0.025 * s.afterburnerLevel;
  tmp.set(Math.sin(cam.yaw) * 5, s.y + jet.view.up, -Math.cos(cam.yaw) * 5); c.lookAt(tmp); c.near = 6;
  // Speed you can feel: the view widens in fast thick air, and past the jet's limit the airframe shakes.
  const rush = still ? 0 : Math.min(1, Math.max(0, (s.keas - 380) / 700)), t = s.time;
  cam.rush = snap ? rush : (cam.rush || 0) + (rush - (cam.rush || 0)) * Math.min(1, dt * 1.5); c.fov = 50 + 16 * cam.rush;
  const q = still ? 0 : Math.min(1, Math.max(0, (s.keas - 520) / 700)) * 0.0045; if (q) { c.rotateX(Math.sin(t * 61) * q); c.rotateY(Math.sin(t * 47 + 1) * q); }
};
views.cockpit = (c, s) => {
  const e = new THREE.Euler(s.pitchRad, -s.headingRad, -s.rollRad, 'YXZ'); c.quaternion.setFromEuler(e);
  c.position.set(...jet.view.eye).applyQuaternion(c.quaternion).add(tmp.set(0, s.y, 0));
  c.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-controls.look.pitch, controls.look.yaw, 0, 'YXZ'))); c.fov = 62 + 5 * game.lookUp; c.near = 1.5;
};
views.flyby = (c, s, dt, snap) => {
  const f = cam.fly, far = f && Math.hypot(f.x - s.x, f.y - s.y, f.z - s.z);
  if (!f || snap || far > cam.flyMax) { const lead = Math.max(60, s.speed * 1.6), h = s.headingRad, side = jet.view.side; cam.fly = { x: s.x + Math.sin(h) * lead + Math.cos(h) * side, y: s.y + s.velocity.y * 1.6 + (s.onGround ? 1 : -7), z: s.z - Math.cos(h) * lead + Math.sin(h) * side }; cam.fly.y = Math.max(cam.fly.y, surfaceAt(cam.fly.x, cam.fly.z) + 2); cam.flyMax = lead * 1.5 + 60; }
  c.position.set(cam.fly.x - s.x, cam.fly.y, cam.fly.z - s.z); c.lookAt(0, s.y, 0); const d = c.position.distanceTo(tmp.set(0, s.y, 0)); c.fov = Math.max(6, Math.min(55, 2 * Math.atan(jet.view.size / d) * 57.3)); c.near = 3;
};
views.belly = (c, s) => { c.position.set(0, s.y - 3, 0); c.rotation.set(-Math.PI / 2 + controls.look.pitch * 0.6, -s.headingRad + controls.look.yaw, 0); c.fov = 24; c.near = 5; };
const only = {}, order = ['chase', 'cockpit', 'flyby', 'belly'], names = { chase: 'Behind', cockpit: 'Cockpit', flyby: 'Fly-by', belly: 'Look down' };

const game = {
  THREE, renderer, scene, camera, world, get jet() { return jet; }, craft: 'sr-71', cockpitScene, cockpitCamera, state, flight, controls, input: controls.input, hud, sound, views, view: 'chase',
  terrain: { heightAt, surfaceAt, baseHeightAt, waterAt, flatten }, place: 'base', free: 'base', places: { base: { runway: 'runway', cruise: 'cruise' } }, setPlace: p => setPlace(p), timeScale: 1, paused: true, guided: false, begin: (w, p, c) => begin(w, p, c), resume: () => resume(), normalTime: () => normalTime(), on: flight.on, emit: flight.emit,
  /** Another aircraft: { id, spec, jet }, with the same parts as createJet() gives. Then game.setCraft(id) before flight.reset(). */
  addCraft(c) { crafts[c.id] = c; c.jet.root.visible = c.jet.shadow.visible = false; scene.add(c.jet.root, c.jet.shadow); }, addedCraft: id => crafts[id]?.jet, setCraft: id => setCraft(id), setNight: k => setNight(k), night: 0,
  inside: {}, bare: { cockpit: true, belly: true },    // inside[view] = { scene, camera } drawn over the world in that view; bare[view] hides the aircraft itself
  clouds, focus: null, shadowReach: 0, lookUp: 0, swing: 0,                                 // set by the mission near the tanker: 0..1 to look up from the cockpit, radians to swing the chase view aside
  registerView(name, fn, label = name, when) { views[name] = fn; names[name] = label; if (when) only[name] = when; if (!order.includes(name)) order.push(name); },
  setView(name) { if (!views[name]) return; game.view = name; snap = true; jet.root.visible = !game.bare[name]; viewBtn.setLabel(names[name]); flight.emit('view', { name }); },
};
// A mission in progress does its own talking and has its own retry screen.
const guided = () => game.guided || !!game.mission && game.mission.state.phase !== 'briefing';
// ---------- which aircraft, and day or night ----------
const crafts = { 'sr-71': { id: 'sr-71', spec: null, jet: blackbird } }; only.cockpit = () => game.craft === 'sr-71';
let reach = 0;
/** How far from the aircraft, in metres, things cast shadows on each other. The mission widens it beside the tanker. */
function setReach(w) { if (w === reach) return; reach = w; Object.assign(sun.shadow.camera, { left: -w, right: w, top: w, bottom: -w, near: 10, far: 50 + 2 * w }); sun.shadow.camera.updateProjectionMatrix(); }
function setCraft(id = 'sr-71') {
  if (game.craft === id || !crafts[id]) return; const seen = !game.bare[game.view]; jet.root.visible = jet.shadow.visible = false; jet = crafts[id].jet; jet.root.visible = seen; game.craft = id; flight.setCraft(crafts[id].spec);
  document.body.classList.toggle('no-burner', id !== 'sr-71');
  if (only[game.view] && !only[game.view]()) game.setView('chase'); snap = true; flight.emit('craft', { id });
}
/** 0 is the usual summer morning, 1 a clear night with the moon where the sun was. */
function setNight(k) {
  game.night = NIGHT.value = k; scene.fog.density = 1 + k; const mix = (a, b) => a + (b - a) * k;
  sun.color.setRGB(mix(1, 0.62), mix(0.87, 0.74), mix(0.70, 1)); sun.intensity = mix(3.4, 1.15); fill.intensity = mix(0.9, 0.34); scene.environmentIntensity = mix(0.75, 0.16); cockpitScene.environmentIntensity = mix(1, 0.1);
}
let snap = true, panelOn = false; const shown = {};

// ---------- buttons ----------
const gearBtn = controls.addButton({ id: 'gear', label: 'Gear', onPress: gear }), chuteBtn = controls.addButton({ id: 'chute', label: 'Chute', onPress: () => flight.setChute(!state.chuteOut) });
const brakeBtn = controls.addButton({ id: 'brake', label: 'Brakes', onPress: () => controls.setBrake(true), onRelease: () => controls.setBrake(false) });
const viewBtn = controls.addButton({ id: 'view', label: 'Behind', onPress: nextView }), timeBtn = controls.addButton({ id: 'time', label: 'Time 1×', onPress: nextTime });
controls.addButton({ id: 'menu', label: 'Pause', onPress: () => openMenu() });
function gear() { const down = !state.gearDown; if (!flight.setGear(down)) hud.message(down ? 'Too fast for the landing gear. Pull the power back and slow down first.' : 'The gear stays down on the ground.', 3); }
function nextView() { let i = order.indexOf(game.view); do i = (i + 1) % order.length; while (only[order[i]] && !only[order[i]]()); game.setView(order[i]); }
function nextTime() { game.timeScale = game.timeScale >= 8 ? 1 : game.timeScale === 1 ? 4 : 8; timeBtn.setLabel(`Time ${game.timeScale}×`); timeBtn.setActive(game.timeScale > 1); }
function normalTime() { game.timeScale = 1; }
controls.onKey('g', gear); controls.onKey('v', nextView); controls.onKey('t', nextTime); controls.onKey('c', () => flight.setChute(!state.chuteOut));
for (const k of ['p', 'escape']) controls.onKey(k, () => (game.paused ? state.time > 0 && !state.crashed && resume() : openMenu()));

// ---------- menu ----------
let started = false;
function openMenu(text) { game.paused = true; askLeave(null); const again = started && !state.crashed; document.body.classList.toggle('paused', again); if (again) $('go-resume').parentElement.prepend($('go-resume')); $('menu').hidden = false; $('go-resume').hidden = !started || state.crashed; $('menu-text').textContent = text || 'Paused.'; }
function resume() { game.paused = false; $('menu').hidden = true; $('fps').hidden = false; sound.start(); }
// A start choice added by an add-on. onPress takes over: it calls flight.reset and sets game.paused = false when ready.
game.menu = { open: openMenu, addChoice({ label, onPress, first = true }) { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; if (first) { b.className = 'main'; $('go-runway').className = ''; }
  b.onclick = () => { started = true; coach = 99; hud.clear(); normalTime(); $('menu').hidden = true; $('fps').hidden = false; sound.start(); onPress(); }; $('go-resume').after(b); return b; } };
// Where in the world the game is: 'base' is the made-up country of the missions. An add-on can add a real one (west/).
function setPlace(name) { const p = game.places[name]; if (!p || game.place === name) return; game.place = name; terrain.setGround(p.ground || null); sky.setClouds(p.cloudAlt, p.clouds); flight.emit('place', { name }); }
let begun = null, addOnsIn = false;                  // a tap that came before the add-ons finished loading
function begin(where, place = game.free, craft = 'sr-71') {
  if (!addOnsIn) { begun = () => begin(where, place, craft); $('menu-note').textContent = 'Almost ready...'; return; }
  const p = game.places[place];
  if (p.ready && !p.ground) { $('menu-note').textContent = 'Unrolling the map of Salt Lake City...'; p.ready().catch(() => { if (game.free === place) game.free = 'base'; }).then(() => { $('menu-note').textContent = ''; if (!$('menu').hidden) { begin(where, undefined, craft); if (game.place === 'base') hud.message('The Salt Lake City map did not load, so this is the training base.', 6); } }); return; }
  setPlace(place); setCraft(craft); setNight(0); started = true; coach = 0; hud.clear(); flight.reset(p[where] || where); controls.setThrottle(state.throttle); normalTime(); game.setView('chase'); resume(); }
// Leaving a mission loses its photos, so every way out of one asks first.
let leaving = null, sure = false;
function askLeave(then) { leaving = then; $('leave').hidden = !then; $('go-resume').parentElement.hidden = !!then; if (then) $('leave-no').focus({ preventScroll: true }); }
document.addEventListener('click', e => {
  const b = e.target.closest?.('#menu .row:not(.small) button, .bd-back'); if (!b || sure || !started || game.preflight || state.crashed || !guided() || /^(go-resume|leave-)/.test(b.id) || document.querySelector('.mx-panel:not([hidden])')) return;
  e.preventDefault(); e.stopImmediatePropagation(); if ($('menu').hidden) openMenu(); askLeave(() => b.click());
}, true);
$('leave-no').onclick = () => { askLeave(null); resume(); };
$('leave-yes').onclick = () => { const go = leaving; askLeave(null); sure = true; try { go?.(); } finally { sure = false; } };
$('go-runway').onclick = () => begin('runway'); $('go-cruise').onclick = () => begin('cruise'); $('go-resume').onclick = resume;
$('opt-tilt').onclick = async () => { const r = await controls.setTilt(!controls.opts.tilt); $('opt-tilt').textContent = 'Tilt to steer: ' + (r.on ? 'on' : 'off'); $('menu-note').textContent = r.why || ''; };
$('opt-invert').onclick = () => { const v = controls.opts.invert = !controls.opts.invert; $('opt-invert').textContent = v ? 'Slide up to climb' : 'Slide down to climb'; $('climb-help').textContent = v ? 'Slide up to climb, down to dive.' : 'Slide down to climb, up to dive.'; };
$('opt-sound').onclick = () => { $('opt-sound').textContent = 'Sound: ' + (sound.toggle() ? 'on' : 'off'); $('menu-note').textContent = sound.on ? 'You should hear two notes. If not, turn up the volume and check that silent mode is off.' : ''; if (sound.on) sound.chime(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && !game.paused) openMenu(); });

// ---------- short coaching ----------
let coach = 0;
const tips = [
  [s => s.onGround && s.speed < 5, 'Slide the power up to full to start rolling', 0],
  [s => s.onGround && s.keas > 165, 'Now slide the stick {climb} to lift off', 0],
  [s => !s.onGround && s.aglFt > 120, 'You are flying! Tap Gear to fold the wheels away', 5],
  [s => s.aglFt > 3500, 'Keep full power and climb steeply: low, thick air is hard on a fast jet. Tap Time to speed up the trip', 5],
  [s => s.mach > 1.02, 'Faster than sound', 3],
  [s => s.mach > 3, 'Mach 3: about 33 miles every minute', 5],
];
flight.on('reset', () => { cam.yaw = state.headingRad; cam.pitch = state.pitchRad; cam.fly = null; snap = true; });
flight.on('landing', d => { normalTime(); if (!guided()) hud.message(d.sinkFpm < 240 ? 'Beautiful landing! Tap Chute, then hold Brakes' : 'You are down. Tap Chute, then hold Brakes', 6); });
flight.on('lowfuel', () => hud.message('Fuel is getting low', 5));
flight.on('overspeed', () => hud.message(game.craft !== 'sr-71' ? 'That is as fast as she can take. Ease the power back' : state.mach > 3.25 ? 'That is as fast as she goes. Ease the power back' : flight.real ? 'Too fast for this thick air! Ease the power back and climb' : 'Too fast for this thick air! Ease the power back, climb, or tap Air brake', 4));
flight.on('pullup', () => { if (!state.crashed) hud.message('Pull up! Slide the stick {climb}', 4); });
flight.on('crash', d => { normalTime(); setTimeout(function wait() { if (game.crashing?.()) return setTimeout(wait, 150); if (state.crashed && !guided()) openMenu(d.reason + '. Every pilot gets another try.'); }, 900); });

// ---------- size, speed, frame ----------
const maxRatio = Math.min(window.devicePixelRatio || 1, 2); let ratio = Math.min(maxRatio, 1.6), acc = 0, last = 0, fpsT = 0, frames = 0, slow = 0, quick = 0;
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); for (const c of [camera, cockpitCamera]) { c.aspect = w / h; c.updateProjectionMatrix(); } }
addEventListener('resize', resize); resize();
// Extras that go one at a time if the picture stutters, dearest first. Once dropped, they stay off until the menu button is pressed.
const LOOKS = [{ steps: 44, share: 2, glow: true, shade: 2048 }, { steps: 30, share: 3, glow: true, shade: 2048 }, { steps: 22, share: 4, glow: true, shade: 1024 }, { steps: 0, share: 4, glow: false, shade: 1024 }], LAST = LOOKS.length - 1;
let look = 0, choppy = 0, best = true, settle = 0;
function setLook(i) { look = i; const l = LOOKS[i]; clouds.setQuality(l.steps, l.share); post.setOn(l.glow); if (sun.shadow.mapSize.x !== l.shade) { sun.shadow.mapSize.set(l.shade, l.shade); sun.shadow.map?.dispose(); sun.shadow.map = null; } }
const keep = v => { try { game.arcade ? game.arcade.set('graphics', v) : localStorage.setItem('sr-71:graphics', JSON.stringify(v)); } catch { /* not saved */ } }, kept = () => { try { return game.arcade ? game.arcade.get('graphics') : JSON.parse(localStorage.getItem('sr-71:graphics')); } catch { return null; } };
function setBest(v, save, from = 0) { best = v; choppy = slow = 0; setLook(v ? from : LAST); $('opt-look').textContent = 'Graphics: ' + (v ? 'best' : 'simple'); if (save) { keep(v ? 'best' : 'simple'); $('menu-note').textContent = v ? 'Puffy clouds and glow are on. If the picture stutters, the game turns them down by itself.' : 'Flat clouds and no glow, for the smoothest flying.'; } }
$('opt-look').onclick = () => setBest(!best, true);
function tune(fps) {                                  // trade sharpness for smoothness
  if (settle < 4) { settle++; return; }                // the first seconds are busy with loading
  if (best && look < LAST) { if (fps < 54) { if (++choppy >= 3) { choppy = 0; setLook(look + 1); keep('best-' + look); } return; } choppy = 0; }   // remembered, so the next flight starts smooth
  if (fps < 48) { quick = 0; if (++slow >= 2 && ratio > 0.8) { ratio = Math.max(0.8, ratio * 0.85); slow = 0; resize(); } } else { slow = 0; if (fps > 57 && ++quick >= 12 && ratio < Math.min(maxRatio, 1.6)) { ratio = Math.min(maxRatio, 1.6, ratio * 1.08); quick = 0; resize(); } }
}
const active = [];
const safely = (p, method, ...a) => { if (!p[method]) return; try { p[method](...a); } catch (e) { console.error(`Add-on ${p.id} stopped in ${method}:`, e); active.splice(active.indexOf(p), 1); } };
flight.on('reset', () => [...active].forEach(p => safely(p, 'reset', state, game)));
const STEP = 1 / 60;
function tick() { flight.step(STEP, controls.input); for (const p of [...active]) safely(p, 'step', STEP, state, game); }
function frame(now) {
  requestAnimationFrame(frame);
  const real = Math.min(0.1, (now - last) / 1000 || 0); last = now;
  frames++; fpsT += real; if (fpsT >= 1) { const f = Math.round(frames / fpsT); $('fps').textContent = f + ' fps'; if (!game.paused && !document.hidden) tune(f); frames = 0; fpsT = 0; }
  controls.update(real);
  let dt = 0;
  if (!game.paused) { acc += real * game.timeScale; let n = 0; while (acc >= STEP && n < 60) { tick(); acc -= STEP; dt += STEP; n++; } if (n === 60) acc = 0; }
  draw(dt, real);
}
function draw(dt, real) {
  world.position.set(-state.x, 0, -state.z);
  terrain.update(state, dt, game.focus); sky.update(state); jet.update(state, dt);
  const ground = surfaceAt(state.x, state.z), agl = state.y - ground;
  jet.shadow.visible = false; setReach(game.shadowReach || jet.view.shadow); cast.update(jet.root.visible, agl, ground, reach);   // jet.shadow, the plain blurred one, is only for wreckage now (effects/)
  sun.position.set(0, state.y, 0).addScaledVector(sunV, reach + 29); sun.target.position.set(0, state.y, 0);
  const atBase = game.place === 'base'; airfield.setNear(Math.hypot(state.x, state.z) < 26000 && state.y < 9000); airfield.group.visible = atBase && Math.hypot(state.x, state.z) < 90000;
  if (game.paused && !started) { cam.yaw = -2.5 + performance.now() * (still ? 0 : 0.00003); showcase(); } else views[game.view](camera, state, real, snap);
  // with the instrument panel up, put the horizon in the middle of the windshield
  const pane = game.view === 'cockpit' && !game.paused && game.cockpit?.windshield?.();
  if (pane && pane.height > 40) camera.setViewOffset(innerWidth, innerHeight, 0, innerHeight / 2 - (pane.top ?? pane.y) - pane.height * (0.5 + 0.36 * game.lookUp), innerWidth, innerHeight); else if (camera.view) camera.clearViewOffset();
  snap = false; camera.updateProjectionMatrix();
  const menuOpen = !$('menu').hidden; if (shown.c !== !game.paused) controls.setVisible(shown.c = !game.paused); if (shown.h !== !menuOpen) hud.setVisible(shown.h = !menuOpen);
  if (!game.paused) {
    hud.update(state);
    gearBtn.setLabel(state.gearDown ? 'Gear: down' : 'Gear: up'); gearBtn.setActive(state.gearDown); const panel = game.view === 'cockpit' && !!game.cockpit; if (panel !== panelOn) { panelOn = panel; hud.setDialsVisible(!panel); document.body.classList.toggle('panel', panel); controls.setThrottle(controls.input.throttle); }
    timeBtn.setLabel(`Time ${game.timeScale}×`); timeBtn.setActive(game.timeScale > 1);
    gearBtn.setVisible(!panel && !state.onGround); chuteBtn.setVisible(!panel && (state.onGround && state.speed > 15 || state.chuteOut)); chuteBtn.setActive(state.chuteOut); brakeBtn.setVisible(state.onGround);
    while (!guided() && !state.crashed && coach < tips.length && coachStep()) coach++;
  }
  for (const p of [...active]) safely(p, 'update', dt, state, game);
  if (game.stage) { sound.update(state, !game.paused); renderer.clear(); renderer.render(game.stage.scene, game.stage.camera); return; }   // an add-on is showing its own scene
  // Skip drawing sites too far away to see. Visibility is put back at once, so add-ons never notice.
  const far = world.children.filter(o => o.visible && o !== airfield.group && (o.userData.place && o.userData.place !== game.place || Math.hypot(o.position.x - state.x, o.position.z - state.z) > 160000));
  for (const o of far) o.visible = false;
  clouds.prepare(camera, state, jet.view.dist);
  post.begin(); renderer.clear(); renderer.render(scene, camera); post.end();
  for (const o of far) o.visible = true;
  if (game.view === 'cockpit' && cockpitScene.children.length) { cockpitCamera.rotation.set(-controls.look.pitch, controls.look.yaw, 0, 'YXZ'); renderer.clearDepth(); renderer.render(cockpitScene, cockpitCamera); }
  const over = game.inside[game.view]; if (over) { renderer.clearDepth(); renderer.render(over.scene, over.camera || cockpitCamera); }
  sound.update(state, !game.paused);
}
function coachStep() {
  const [when, text, secs] = tips[coach];
  if (coach < 2 && !state.onGround) return true;
  if (coach < 4 && state.aglFt > 20000) return true;
  if (!when(state)) return false; hud.message(text, secs); return true;
}
function showcase() { const y = cam.yaw, d = jet.view.show * (camera.aspect < 1 ? 1.53 : 1); camera.position.set(-Math.sin(y) * d, state.y + 5.5, Math.cos(y) * d); camera.lookAt(0, state.y + (camera.aspect < 1 ? -4 : -1.5), 0); camera.fov = 42; camera.near = 4; }

window.sr71 = { game, draw, tick, setLook };                          // for tests and tuning
(async () => {
  game.arcade = window.BookDudeArcade?.open ? window.BookDudeArcade.open('sr-71') : null;   // saving and scores inside Book Dude
  { const k = kept(); if (k === 'simple') setBest(false); else if (/^best-[1-3]$/.test(k)) setBest(true, false, +k.slice(5)); }
  for (const load of pluginList) { try { const p = (await load()).default; await p.init?.(game); active.push(p); } catch (e) { console.error('Add-on did not load:', e); } }
  if (!started) flight.reset('runway');
  addOnsIn = true; if (begun) { $('menu-note').textContent = ''; begun(); }
  // Show Salt Lake City behind the menu as soon as its map has arrived.
  const p = game.places[game.free]; if (p.ready) p.ready().then(() => { if (!started) { setPlace(game.free); flight.reset(p.runway); } }).catch(e => { console.error('The real map did not load:', e); });
})();
requestAnimationFrame(frame);
