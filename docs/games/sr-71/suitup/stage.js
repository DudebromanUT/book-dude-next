// The two places the suit is shown: a hangar with the Blackbird behind, and the cockpit at 80,000 feet.
import { buildPilot } from './pilot.js';
import { buildTerrier } from './terrier.js';

const SKY = /* glsl */`
vec3 highSky(vec3 r){                                 // thin blue band between bright haze and a nearly black sky
  float e = r.y + 0.10*r.x*r.x; vec3 c = mix(vec3(0.05,0.13,0.42), vec3(0.003,0.005,0.02), smoothstep(0.03,0.22,e)); c = mix(vec3(0.20,0.46,1.0), c, smoothstep(0.0,0.09,e));
  vec3 g = mix(vec3(1.05,1.10,1.18), vec3(0.52,0.62,0.74), smoothstep(0.0,-0.55,e)); return mix(g, c, smoothstep(-0.012,0.014,e)); }`;

/** The pilot's mirror visor, or with `clear` a glass bubble that only shows its reflections. */
export function createVisor(T, clear = false) {
  return new T.ShaderMaterial({ uniforms: { high: { value: 0 } }, transparent: clear, depthWrite: !clear, blending: clear ? T.CustomBlending : T.NormalBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, vertexShader: 'varying vec3 vN,vP; void main(){ vec4 w=modelMatrix*vec4(position,1.0); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */`uniform float high; varying vec3 vN,vP; ${SKY}
float box(vec2 p, vec2 c, vec2 h, float s){ vec2 q=abs(p-c)-h; return 1.0-smoothstep(-s,s,max(q.x,q.y)); }
vec3 hangar(vec3 r){ vec3 c=mix(vec3(0.030,0.032,0.036),vec3(0.012),smoothstep(0.0,0.7,r.y)); if(r.y<0.0) c=mix(vec3(0.05),vec3(0.16,0.15,0.14),smoothstep(0.0,-0.8,r.y));
  if(r.z>0.05){ vec2 p=r.xy/r.z; float door=box(p,vec2(-0.1,0.22),vec2(1.25,0.30),0.015); vec3 s=mix(vec3(1.25,0.98,0.72),vec3(0.42,0.62,0.95),smoothstep(-0.05,0.5,p.y)); s=mix(vec3(0.20,0.19,0.18),s,smoothstep(-0.01,0.01,p.y)); c=mix(c,s,door*(1.0-0.9*box(vec2(mod(p.x+0.4,0.8),p.y),vec2(0.4,0.2),vec2(0.012,0.5),0.006))); }
  if(r.y>0.15){ vec2 p=r.xz/r.y; float l=box(vec2(abs(p.x),mod(p.y,0.9)),vec2(0.75,0.45),vec2(0.05,0.30),0.02)*step(abs(p.y),3.0); c+=vec3(1.9,2.0,2.1)*l; } return c; }
vec3 cockpit(vec3 r){ vec3 c=highSky(vec3(r.x,r.y+0.02,r.z)); float ax=abs(r.x);
  float roof=smoothstep(0.0,0.02,r.y-(0.50-0.42*ax)); c=mix(c,vec3(0.006,0.007,0.010),roof);                                        // canopy
  float post=1.0-smoothstep(0.016,0.022,abs(ax-(0.035+0.42*max(0.0,0.17-r.y)))); c=mix(c,vec3(0.010,0.011,0.014),post*step(r.y,0.19)*step(-0.45,r.y)); c=mix(c,vec3(0.010,0.011,0.014),(1.0-smoothstep(0.02,0.026,ax))*step(0.15,r.y)); // V-shaped windshield frame
  float sill=smoothstep(0.0,0.02,-r.y-(0.22+0.10*ax)); vec3 panel=vec3(0.010,0.011,0.013); vec2 q=vec2(r.x+0.09,r.y)*5.5; vec2 f=fract(q)-0.5; panel+=vec3(0.045,0.048,0.045)*(1.0-smoothstep(0.36,0.39,length(f)))*smoothstep(0.29,0.32,length(f))*step(ax,0.45)*step(-0.80,r.y); c=mix(c,panel,sill);  // instrument panel
  return c; }
void main(){ vec3 n=normalize(vN), v=normalize(vP-cameraPosition), r=reflect(v,n); float fr=pow(1.0-max(dot(-v,n),0.0),4.0);
  vec3 c = high>0.5 ? cockpit(r)*(0.62+0.38*fr) : hangar(r)*(0.42+0.58*fr); c+=vec3(0.004,0.005,0.007); vec3 h=normalize(high>0.5?vec3(0.55,0.72,0.42):vec3(-0.5,0.75,0.55)); c+=vec3(3.0,2.8,2.5)*pow(max(dot(r,h),0.0),high>0.5?900.0:500.0);
  ${clear ? 'float edge=pow(1.0-max(dot(-v,n),0.0),2.5); c=min(c,vec3(0.9)); c*=0.07+0.42*edge; gl_FragColor=vec4(c,0.02+0.25*edge);' : 'gl_FragColor=vec4(c,1.0);'}
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
}

const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
// Camera: from and to, each [position, look at], with seconds taken. 
const SHOTS = {
  suit: { from: [[0.85, 0.75, 2.2], [0, 0.55, 0]], to: [[0.42, 1.58, 1.95], [0, 1.45, 0]], secs: 7, fov: 30 },
  gloves: { from: [[0.42, 1.58, 1.95], [0, 1.45, 0]], to: [[0.60, 1.42, 2.15], [0.03, 1.34, 0]], secs: 2.4, fov: 30 },
  helmet: { from: [[-0.40, 1.72, 1.05], [0, 1.72, 0]], to: [[0.50, 1.68, 1.10], [0, 1.66, 0]], secs: 7.5, fov: 30, around: true },
  dog: { from: [[-0.95, 0.72, 1.35], [-0.60, 0.40, 0.2]], to: [[-0.36, 0.66, 1.62], [-0.60, 0.43, 0.2]], secs: 7, fov: 32 },
  test: { from: [[0.10, 1.05, 2.6], [-0.3, 0.95, 0]], to: [[0.30, 1.15, 3.35], [-0.24, 1.02, 0]], secs: 3, fov: 34 },
  walk: { from: [[0.30, 1.15, 3.35], [-0.24, 1.02, 0]], to: [[0.95, 1.25, 4.3], [-0.62, 1.12, 0]], secs: 4.5, fov: 38 },
  crew: { from: [[0.16, 1.60, 1.02], [0, 1.47, 0.08]], to: [[0, 1.62, 1.32], [0, 1.50, 0.08]], secs: 7, fov: 36 },
  high: { from: [[0.12, 1.66, 1.02], [0, 1.60, 0]], to: [[0, 1.63, 1.18], [0, 1.575, 0]], secs: 9, fov: 40 },
};

export function* buildStage(T, renderer, jet) {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.05, 120), visor = createVisor(T);
  const bubble = createVisor(T, true), pilot = yield* buildPilot(T, visor, bubble); scene.add(pilot.root); const dog = yield* buildTerrier(T, pilot.mats, bubble); scene.add(dog.root);
  const hangar = new T.Group(), cockpit = new T.Group(); scene.add(hangar, cockpit); const junk = [], keep = x => (junk.push(x), x);

  // ---------- light ----------
  const key = new T.DirectionalLight(0xffe6c8, 3.0); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.006; key.shadow.radius = 3; Object.assign(key.shadow.camera, { left: -1.1, right: 1.1, top: 1.2, bottom: -1.2, near: 1, far: 9 });
  const rim = new T.DirectionalLight(0x9fc4ff, 1.6); rim.position.set(-2.5, 2.6, -3); const fill = new T.HemisphereLight(0xa9b8c8, 0x3b352e, 0.55); scene.add(key, key.target, rim, fill);
  const surround = (shader) => { const e = new T.Scene(), g = new T.SphereGeometry(10, 48, 32), m = new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: `varying vec3 d; ${SKY} void main(){ vec3 r=normalize(d); vec3 c; ${shader} gl_FragColor=vec4(c,1.0); }` }); e.add(new T.Mesh(g, m)); const pm = new T.PMREMGenerator(renderer), t = pm.fromScene(e, 0.02); pm.dispose(); g.dispose(); m.dispose(); return keep(t); };
  const envLow = surround('c=vec3(0.05,0.055,0.06); if(r.y<0.0)c=vec3(0.10,0.09,0.08); if(r.z>0.35&&r.y>-0.05&&r.y<0.5)c=mix(vec3(1.5,1.2,0.9),vec3(0.6,0.8,1.1),r.y*2.0); if(r.y>0.55&&abs(abs(r.x)-0.4)<0.09)c=vec3(5.0);').texture;
  const envHigh = surround('c=highSky(r); if(r.z<-0.2||r.y>0.75)c=vec3(0.015); if(r.y<-0.35)c=vec3(0.02); c+=vec3(9.0,8.4,7.4)*pow(max(dot(r,normalize(vec3(0.55,0.72,0.42))),0.0),160.0);').texture;
  yield;

  // ---------- hangar ----------
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d'); c.fillStyle = '#77746e'; c.fillRect(0, 0, 512, 512); let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) { const g = 90 + rnd() * 50 | 0; c.fillStyle = `rgba(${g},${g - 3},${g - 8},0.10)`; c.beginPath(); c.ellipse(rnd() * 512, rnd() * 512, 4 + rnd() * 46, 3 + rnd() * 22, rnd() * 3, 0, 7); c.fill(); } for (let i = 0; i < 14; i++) { c.fillStyle = `rgba(25,23,20,${0.05 + rnd() * 0.10})`; c.beginPath(); c.ellipse(rnd() * 512, rnd() * 512, 6 + rnd() * 22, 5 + rnd() * 16, rnd() * 3, 0, 7); c.fill(); } c.strokeStyle = 'rgba(30,28,26,.75)'; c.lineWidth = 2.5; c.strokeRect(0, 0, 512, 512);
  const tex = keep(new T.CanvasTexture(cv)); tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(14, 14); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8;
  const add = (g, m, to, x = 0, y = 0, z = 0) => { const o = new T.Mesh(keep(g), keep(m)); o.position.set(x, y, z); to.add(o); return o; };
  const floor = add(new T.PlaneGeometry(70, 70), new T.MeshStandardMaterial({ map: tex, roughness: 0.5, color: 0x7d7b78 }), hangar); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
  const wc = document.createElement('canvas'); wc.width = 512; wc.height = 128; const w2 = wc.getContext('2d'); for (let x = 0; x < 512; x++) { const v = 150 + 60 * Math.sin(x / 512 * Math.PI * 32) | 0; w2.fillStyle = `rgb(${v},${v},${v})`; w2.fillRect(x, 0, 1, 128); } w2.fillStyle = 'rgba(20,22,24,.8)'; w2.fillRect(0, 0, 3, 128); w2.fillRect(0, 124, 512, 4);
  const wt = keep(new T.CanvasTexture(wc)); wt.wrapS = wt.wrapT = T.RepeatWrapping; wt.repeat.set(12, 5); wt.colorSpace = T.SRGBColorSpace; wt.anisotropy = 8;
  const wallM = keep(new T.MeshStandardMaterial({ color: 0x4a555c, map: wt, roughness: 0.8 })), ribM = keep(new T.MeshStandardMaterial({ color: 0x20262b, roughness: 0.7 })), lampM = keep(new T.MeshBasicMaterial({ color: new T.Color(3.2, 3.3, 3.4) }));
  add(new T.PlaneGeometry(60, 14), wallM, hangar, 0, 7, -34); for (const k of [-1, 1]) { const f = add(new T.PlaneGeometry(9, 14), wallM, hangar, 17.5 * k, 7, 12); f.rotation.y = Math.PI; } const over = add(new T.PlaneGeometry(26, 4), wallM, hangar, 0, 10, 12); over.rotation.y = Math.PI;
  const dawn = add(new T.PlaneGeometry(160, 60), new T.ShaderMaterial({ vertexShader: 'varying float y; void main(){ vec4 w=modelMatrix*vec4(position,1.0); y=w.y; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying float y; void main(){ vec3 c=mix(vec3(1.0,0.72,0.46),vec3(0.30,0.48,0.78),smoothstep(0.0,20.0,y)); gl_FragColor=vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }), hangar, 0, 30, 34); dawn.rotation.y = Math.PI; for (const k of [-1, 1]) { const w = add(new T.PlaneGeometry(60, 14), wallM, hangar, 22 * k, 7, -8); w.rotation.y = -k * Math.PI / 2; } const roof = add(new T.PlaneGeometry(60, 60), ribM, hangar, 0, 12, -8); roof.rotation.x = Math.PI / 2;
  const ribG = keep(new T.BoxGeometry(44, 0.5, 0.35)), lampG = keep(new T.BoxGeometry(0.35, 0.08, 3.2)), postG = keep(new T.BoxGeometry(0.35, 12, 0.5)); for (let i = 0; i < 7; i++) { const z = 0 - i * 5.4; add(ribG, ribM, hangar, 0, 11.2, z); for (const x of [-12, -4, 4, 12]) add(lampG, lampM, hangar, x, 10.8, z - 2.7); for (const x of [-21.8, 21.8]) add(postG, ribM, hangar, x, 6, z); }
  const plane = jet; plane.rotation.set(0, Math.PI - 0.42, 0); plane.position.set(-0.9, plane.userData.stand, -25); plane.visible = true; hangar.add(plane);
  const jetLight = new T.PointLight(0xdfe9ff, 260, 60, 1.7); jetLight.position.set(5, 9.5, -12); hangar.add(jetLight); yield;

  // ---------- cockpit, looking back at the pilot ----------
  const outside = add(new T.PlaneGeometry(26, 26), new T.ShaderMaterial({ depthWrite: false, uniforms: { up: { value: 1 } }, vertexShader: 'varying vec2 u; void main(){ u=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: `uniform float up; varying vec2 u; ${SKY}
float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5); } float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
void main(){ vec3 c=highSky(vec3(u.x*0.13,u.y*0.24-0.012,1.0)); if(u.y<0.02){ float w=1.0/(0.10-u.y*0.5); float k=n(vec2(u.x*w*1.4,w*5.0))*0.6+n(vec2(u.x*w*4.0,w*13.0))*0.4; vec3 land=mix(vec3(0.10,0.15,0.07),vec3(0.24,0.25,0.15),k); land=mix(land,vec3(0.55,0.66,0.78),exp(min(u.y+0.02,0.0)*2.2)); c=mix(land,mix(c,vec3(1.15),0.35*smoothstep(0.45,0.8,k)),up); }
 if(u.y>0.0){ vec3 day=mix(vec3(0.62,0.76,0.92),vec3(0.13,0.30,0.66),smoothstep(0.0,1.4,u.y)); c=mix(day,c,up); } gl_FragColor=vec4(c,1.0);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` }), cockpit, 0, 1.66, -2.6);
  const canopyM = keep(new T.MeshStandardMaterial({ color: 0x15181c, roughness: 0.72, side: T.DoubleSide })), sealM = keep(new T.MeshStandardMaterial({ color: 0x4a2a24, roughness: 0.55 })), edgeM = keep(new T.MeshStandardMaterial({ color: 0x8b9097, roughness: 0.35, metalness: 0.8 }));
  const win = k => [[0.235, 1.80], [0.46, 2.13], [1.15, 2.13], [1.15, 1.42], [0.62, 1.515]].map(([x, y]) => new T.Vector2(x * k, y));
  const wall = new T.Shape([[-2.2, 0.4], [2.2, 0.4], [2.2, 2.9], [-2.2, 2.9]].map(p => new T.Vector2(...p))); for (const k of [-1, 1]) wall.holes.push(new T.Path(win(k)));
  add(new T.ExtrudeGeometry(wall, { depth: 0.10, bevelEnabled: false }), canopyM, cockpit, 0, 0, -0.44).receiveShadow = true;
  for (const k of [-1, 1]) for (const [r, z, m, s] of [[0.013, -0.335, sealM, 1], [0.007, -0.325, edgeM, 0.955]]) { const v = win(k), mid = new T.Vector2(0.68 * k, 1.80), pts = v.map(p => { const q = p.clone().sub(mid).multiplyScalar(s).add(mid); return new T.Vector3(q.x, q.y, z); }), path = new T.CurvePath(); pts.forEach((p, i) => path.add(new T.LineCurve3(p, pts[(i + 1) % pts.length]))); add(new T.TubeGeometry(path, 120, r, 8, true), m, cockpit); }
  const pad = keep(new T.MeshStandardMaterial({ color: 0x17191b, roughness: 0.9 })); add(new T.BoxGeometry(0.30, 0.34, 0.09), pad, cockpit, 0, 1.76, -0.255); add(new T.BoxGeometry(0.46, 0.9, 0.10), pad, cockpit, 0, 1.12, -0.26); for (const k of [-1, 1]) add(new T.BoxGeometry(0.30, 0.10, 1.0), canopyM, cockpit, 0.62 * k, 1.30, -0.05);
  const seat = new T.Group(); cockpit.add(seat); add(new T.BoxGeometry(0.50, 0.12, 0.52), pad, seat, 0, 0.985, 0.06);
  yield;

  // ---------- acting ----------
  let shot = 'suit', t = 0, lean = 0, still = false, quietWas = {}; const a = new T.Vector3(), b = new T.Vector3(), la = new T.Vector3(), lb = new T.Vector3(), once = {};
  const at = (s, k, p, l) => { p.fromArray(s[k][0]); l.fromArray(s[k][1]); };
  function set(name) {
    shot = name; t = 0; quietWas = {}; const high = name === 'high' || name === 'crew'; hangar.visible = !high; cockpit.visible = high; visor.uniforms.high.value = bubble.uniforms.high.value = high ? 1 : 0; pilot.root.visible = name !== 'crew'; dog.root.visible = name !== 'high'; seat.visible = name === 'crew'; if (high) dog.root.position.set(0, 1.045, 0.10); else dog.root.position.set(-0.60, 0, 0.20); dog.root.rotation.y = high ? 0 : 0.10; view(1, 0, 0); scene.environment = high ? envHigh : envLow; scene.environmentIntensity = high ? 0.8 : 0.9;
    key.color.set(high ? 0xfff6ea : 0xffe6c8); key.intensity = high ? 4.6 : 3.0; key.position.set(...(high ? [1.9, 3.9, 1.7] : [-2.0, 3.2, 3.0])); key.target.position.set(0, high ? 1.4 : 0.95, 0); rim.intensity = high ? 0.35 : 1.6; fill.intensity = high ? 0.18 : 0.55;
    pilot.showCooler(name === 'walk'); frame(0);
  }
  /** Moves everything to `t` seconds into the current shot. Returns names of clicks to sound. */
  function frame(dt) {
    t += dt; const s = SHOTS[shot], k = still ? 1 : ease(t / s.secs), order = ['suit', 'gloves', 'helmet', 'dog', 'test', 'walk', 'crew', 'high'], n = order.indexOf(shot), clicks = [], click = (id, when) => { if (t >= when && !quietWas[id]) { quietWas[id] = true; clicks.push(id); } };
    const run = (from, secs) => still ? 1 : ease((t - from) / secs);
    pilot.gloves.forEach((g, i) => { const w = 1.2 + (1 - i) * 1.6, on = n > 1 ? 1 : n < 1 ? 0 : run(w, 1.3), turn = n > 1 ? 1 : n < 1 ? 0 : run(w + 1.25, 0.45); g.group.position.y = -0.24 * (1 - on); g.group.visible = n > 0 && on > 0.001; g.ring.rotation.y = 0.9 * (1 - turn); g.bare.visible = on < 0.98; if (n === 1) click('glove' + i, still ? 0 : w + 1.6); });
    const down = n > 2 ? 1 : n < 2 ? 0 : run(0.5, 2.3), locked = n > 2 ? 1 : n < 2 ? 0 : run(2.7, 0.5); pilot.helm.visible = n >= 2; pilot.helm.position.y = 0.42 * (1 - down); pilot.lock.rotation.y = -0.6 * (1 - locked); const plate = n > 2 ? 1 : n < 2 ? 0 : run(3.6, 1.1), shade = n < 7 ? 0 : run(3.0, 1.6); pilot.plate.rotation.x = -1.62 * (1 - plate); pilot.shade.rotation.x = -1.60 * (1 - shade); if (n === 2) click('plate', still ? 0 : 4.6); if (n === 7) click('shade', still ? 0 : 4.5); if (n === 2) click('helmet', still ? 0 : 3.1);
    const puff = n === 4 ? (still ? 1 : ease((t - 1.6) / 2.2) - ease((t - 7) / 2) + ease((t - 10.5) / 2.2)) : 0; pilot.puff(puff); dog.puff(puff); if (n === 4) click('air', still ? 0 : 1.6);
    const lid = n > 3 ? 1 : n < 3 ? 0 : run(2.6, 2), shut = n > 3 ? 1 : n < 3 ? 0 : run(4.5, 0.5); dog.helm.visible = n > 3 || n === 3 && lid > 0.001; dog.helm.position.y = 0.45 * (1 - lid); dog.rim.rotation.y = -0.5 * (1 - shut); if (n === 3) click('helmet', still ? 0 : 4.9); dog.live(t, lean, still);
    at(s, 'from', a, la); at(s, 'to', b, lb);
    if (s.around) { const r0 = Math.hypot(a.x, a.z), r1 = Math.hypot(b.x, b.z), a0 = Math.atan2(a.x, a.z), a1 = Math.atan2(b.x, b.z), kk = still ? 1 : ease(t / s.secs), an = a0 + (a1 - a0) * kk, r = r0 + (r1 - r0) * kk; camera.position.set(Math.sin(an) * r, a.y + (b.y - a.y) * kk, Math.cos(an) * r); la.lerp(lb, kk); }
    else { camera.position.lerpVectors(a, b, k); la.lerp(lb, k); }
    if (!still) { camera.position.x += Math.sin(t * 0.31) * 0.012; camera.position.y += Math.sin(t * 0.23) * 0.008; }
    camera.fov = s.fov; camera.lookAt(la); if (pilot.root.visible) pilot.head.live(t, camera.position, still); return clicks;
  }
  /** What shows outside the cockpit: `up` 0 near the ground to 1 at 70,000 feet and above, with the jet's bank and pitch in radians. */
  function view(up, bank, pitch) { lean = Math.max(-0.35, Math.min(0.35, bank * 0.25)); outside.material.uniforms.up.value = up; outside.rotation.z = -bank; outside.position.y = 1.66 + Math.max(-1.6, Math.min(1.6, pitch * 2.6)); }
  /** Keeps the pilot in the part of the screen the words leave free: `free` is { x, y, w, h } in the page. */
  function fit(w, h, free) { const s = SHOTS[shot]; camera.aspect = w / h; const half = Math.tan(s.fov * Math.PI / 360), need = Math.max(h / free.h, h / free.w * 0.80); camera.fov = 2 * Math.atan(half * need) * 180 / Math.PI; camera.setViewOffset(w, h, w / 2 - (free.x + free.w / 2), h / 2 - (free.y + free.h / 2), w, h); }
  return { look(p) { pilot.head.live(3, p, true); }, scene, camera, set, frame, fit, view, setStill(v) { still = v; }, dispose() { pilot.dispose(); dog.dispose(); visor.dispose(); bubble.dispose(); key.dispose(); hangar.remove(plane); for (const j of junk) j.dispose?.(); } };
}
