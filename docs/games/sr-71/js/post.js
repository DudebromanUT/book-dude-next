// Glow around very bright things, such as afterburners, fireballs and the sun. The scene is drawn with its true brightness first,
// what is brighter than a sunlit cloud is spread out softly, and then everything is brought into the range a screen can show.
export function createPost(THREE, renderer) {
  const ok = renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float');
  if (!ok) return { on: false, setOn() {}, begin() {}, end() {} };
  const LEVELS = 6, opts = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  const full = new THREE.WebGLRenderTarget(4, 4, { ...opts, depthBuffer: true, samples: 4 }), down = Array.from({ length: LEVELS }, () => new THREE.WebGLRenderTarget(2, 2, opts)), up = down.slice(0, -1).map(() => new THREE.WebGLRenderTarget(2, 2, opts));
  const tri = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), eye = new THREE.Camera(), scene = new THREE.Scene(), card = new THREE.Mesh(tri); card.frustumCulled = false; scene.add(card);
  const pass = (uniforms, body, more = {}) => new THREE.ShaderMaterial({ uniforms: { uA: { value: null }, uPx: { value: new THREE.Vector2() }, ...uniforms }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy*0.5+0.5; gl_Position = vec4(position.xy,0.0,1.0); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D uA; uniform vec2 uPx; ' + body, ...more });
  // Four reads between pixels cover sixteen of them. Each is weighed down by its brightness, so a tiny glint doesn't flicker.
  const bright = pass({}, `vec3 pick(vec2 o){ vec3 c = min(texture2D(uA, vUv+o*uPx).rgb, vec3(14.0)); float l = max(c.r,max(c.g,c.b)); c *= smoothstep(1.25,2.6,l); return c; }
    void main(){ vec3 s = vec3(0.0); float w = 0.0; for (int i=0;i<4;i++){ vec2 o = vec2(i==0||i==2?-1.0:1.0, i<2?-1.0:1.0); vec3 c = pick(o); float k = 1.0/(1.0+dot(c,vec3(0.33))); s += c*k; w += k; } gl_FragColor = vec4(s/w,1.0); }`);
  const shrink = pass({}, 'void main(){ gl_FragColor = vec4(0.25*(texture2D(uA,vUv+uPx*vec2(-1.0,-1.0)).rgb+texture2D(uA,vUv+uPx*vec2(1.0,-1.0)).rgb+texture2D(uA,vUv+uPx*vec2(-1.0,1.0)).rgb+texture2D(uA,vUv+uPx*vec2(1.0,1.0)).rgb),1.0); }');
  const grow = pass({ uB: { value: null } }, `uniform sampler2D uB; void main(){ vec2 p = uPx; vec3 s = texture2D(uA,vUv).rgb*4.0;
    s += 2.0*(texture2D(uA,vUv+vec2(p.x,0.0)).rgb+texture2D(uA,vUv-vec2(p.x,0.0)).rgb+texture2D(uA,vUv+vec2(0.0,p.y)).rgb+texture2D(uA,vUv-vec2(0.0,p.y)).rgb);
    s += texture2D(uA,vUv+p).rgb+texture2D(uA,vUv-p).rgb+texture2D(uA,vUv+vec2(p.x,-p.y)).rgb+texture2D(uA,vUv+vec2(-p.x,p.y)).rgb; gl_FragColor = vec4(s/16.0*0.86 + texture2D(uB,vUv).rgb,1.0); }`);
  const show = pass({ uGlow: { value: null }, uK: { value: 0.085 } }, `uniform sampler2D uGlow; uniform float uK;
    void main(){ vec3 g = texture2D(uGlow,vUv).rgb*uK; g = g/(1.0+0.45*max(g.r,max(g.g,g.b))); gl_FragColor = vec4(texture2D(uA,vUv).rgb + g, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb += (fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))))-0.5)/255.0; }`, { toneMapped: true });
  const size = new THREE.Vector2(), run = (m, from, to, px) => { m.uniforms.uA.value = from.texture; m.uniforms.uPx.value.set(px / from.width, px / from.height); card.material = m; renderer.setRenderTarget(to); renderer.render(scene, eye); };
  const api = { on: true, setOn(v) { api.on = v; if (!v) { full.dispose(); for (const t of [...down, ...up]) t.dispose(); } },
    /** Draw the world after this and before end(). */
    begin() { if (!api.on) return; renderer.getDrawingBufferSize(size); if (full.width !== size.x || full.height !== size.y) { full.setSize(size.x, size.y); let w = size.x, h = size.y; for (let i = 0; i < LEVELS; i++) { w = Math.max(2, w >> 1); h = Math.max(2, h >> 1); down[i].setSize(w, h); up[i]?.setSize(w, h); } } renderer.setRenderTarget(full); },
    end() { if (!api.on) return; run(bright, full, down[0], 1); for (let i = 1; i < LEVELS; i++) run(shrink, down[i - 1], down[i], 1);
      let last = down[LEVELS - 1]; for (let i = LEVELS - 2; i >= 0; i--) { grow.uniforms.uB.value = down[i].texture; run(grow, last, up[i], 1); last = up[i]; }
      show.uniforms.uGlow.value = last.texture; run(show, full, null, 1); } };
  return api;
}
