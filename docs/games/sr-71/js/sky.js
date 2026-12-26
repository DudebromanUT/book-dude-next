// Sky dome and cloud layer. The sky darkens with height the way it does from a Blackbird at 80,000 ft.
import { HAZE_GLSL, BEND_GLSL, EARTH_R, NIGHT } from './atmos.js';
import { CLOUD_GLSL, wrapOffsets } from './terrain.js';

const CLOUD_ALT = 3600;

export function createSky(THREE, noise) {
  const group = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: { uNight: NIGHT },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix)*position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */`
      ${HAZE_GLSL}
      varying vec3 vD;
      void main(){
        vec3 d = normalize(vD); float h = max(cameraPosition.y,0.0);
        float here = exp(-h/HAZE_H), col;
        if (d.y >= 0.0) col = here/(d.y + 0.022);
        else { float low = max(h - 0.5*d.y*d.y*${EARTH_R.toFixed(1)}, 0.0); col = (2.0*exp(-low/HAZE_H) - here)/0.022; }
        vec3 t = exp(-HAZE_BETA*HAZE_H*3.4*col);
        vec3 space = vec3(0.0015,0.0035,0.012);
        vec3 c = space*t + hazeColor(d)*(1.0-t);
        float s = max(dot(d,SUN_DIR),0.0);
        vec3 day = vec3(1.0,0.86,0.62)*(pow(s,350.0)*0.55 + pow(s,40.0)*0.10*(0.35+here)) + vec3(1.0,0.96,0.88)*smoothstep(0.99985,0.99993,s)*30.0;
        if (uNight > 0.0) { // a moon with its grey seas, a soft glow around it, and stars
          vec3 q = d*190.0, id = floor(q), f = fract(q) - 0.5; float r = fract(sin(dot(id, vec3(12.99,78.23,37.72)))*43758.5453), far = smoothstep(0.02,0.30,d.y);
          float star = step(0.985,r)*smoothstep(0.34,0.0,length(f + (vec3(fract(r*91.0),fract(r*57.0),fract(r*23.0)) - 0.5)*0.4))*(0.25 + 1.6*fract(r*431.0)*fract(r*431.0));
          vec3 e = d - SUN_DIR; float seas = 0.80 + 0.20*sin(e.x*900.0 + 1.0)*sin(e.y*760.0 + 2.0);
          vec3 night = vec3(0.86,0.92,1.0)*star*far*0.9 + vec3(0.92,0.95,1.0)*(smoothstep(0.99990,0.99992,s)*1.9*seas + pow(s,700.0)*0.10 + pow(s,60.0)*0.014);
          day = mix(day, night, uNight); }
        c += day;
        gl_FragColor = vec4(c,1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  dome.frustumCulled = false; dome.renderOrder = -100; group.add(dome);

  const rings = 40, segs = 72, p = [], ix = [];
  for (let r = 0; r <= rings; r++) { const R = r ? 900 * Math.pow(620000 / 900, (r - 1) / (rings - 1)) : 0;
    for (let s = 0; s <= segs; s++) { const a = s / segs * Math.PI * 2; p.push(Math.cos(a) * R, 0, Math.sin(a) * R); } }
  for (let r = 0; r < rings; r++) for (let s = 0; s < segs; s++) { const a = r * (segs + 1) + s; ix.push(a, a + 1, a + segs + 1, a + 1, a + segs + 2, a + segs + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const v2 = () => ({ value: new THREE.Vector2() });
  const u = { uNoise: { value: noise }, uOA: v2(), uOB: v2(), uO2: v2(), uJet: v2(), uAlt: { value: CLOUD_ALT }, uClear: { value: 1 }, uReach: { value: 0 }, uNight: NIGHT };   // uReach: the puffy clouds of clouds.js stand in for this layer up to here
  const clouds = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `${BEND_GLSL} uniform float uAlt; varying vec3 vPos; varying vec2 vRel; void main(){ vec3 q = position + vec3(0.0,uAlt,0.0); vRel = q.xz; vPos = q; gl_Position = projectionMatrix*viewMatrix*vec4(bendEarth(q,cameraPosition),1.0); }`,
    fragmentShader: /* glsl */`
      ${HAZE_GLSL}${CLOUD_GLSL}
      uniform sampler2D uNoise; uniform vec2 uOA,uOB,uO2,uJet; uniform float uAlt,uClear,uReach; varying vec3 vPos; varying vec2 vRel;
      void main(){
        float gone = uReach > 0.0 ? smoothstep(uReach*0.66, uReach*0.97, distance(vPos,cameraPosition)) : 1.0; if (gone <= 0.0) discard;
        float home = distance(vRel+uJet, vec2(0.0));
        float clear = 1.0-0.92*smoothstep(300000.0,360000.0,vRel.y+uJet.y); // few clouds over the desert coast
        float c = cloudCover(uNoise, vRel, uOA, uOB, home)*clear*uClear;
        vec4 f = texture2D(uNoise, vRel/7300.0+uO2);
        float a = clamp(c*1.35 - (1.0-f.r)*0.62*(1.0-c*0.6), 0.0, 1.0);
        if (a < 0.004) discard;
        float c2 = cloudCover(uNoise, vRel + SUN_DIR.xz*1500.0, uOA, uOB, home)*clear*uClear;
        float shade = clamp(0.80 + (c-c2)*0.55 + (f.r-0.5)*0.7 + (f.b-0.5)*0.5, 0.35, 1.25);
        vec3 col = mix(vec3(0.42,0.50,0.62), vec3(1.05,1.02,0.97), shade);
        if (cameraPosition.y < uAlt) col = mix(vec3(0.80,0.84,0.90), vec3(0.42,0.47,0.55), c);
        col *= mix(vec3(1.0), vec3(0.028,0.038,0.060), uNight);
        a *= smoothstep(0.0, 700.0, distance(vPos,cameraPosition))*gone;
        gl_FragColor = vec4(applyHaze(col,vPos,cameraPosition), a*0.95);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  clouds.frustumCulled = false; clouds.renderOrder = 50; group.add(clouds);
  return { group, dome, clouds, uniforms: u, setClouds(alt = CLOUD_ALT, amount = 1) { u.uAlt.value = alt; u.uClear.value = amount; }, update(state) { u.uJet.value.set(state.x, state.z); wrapOffsets(u, state.x, state.z); } };
}
