// Shadows on the ground. The ground has shaders of its own, so shadows are laid on it as dark shapes.
import { BEND_GLSL, SUN_DIR } from './atmos.js';
export const LEAN = [-SUN_DIR[0] / SUN_DIR[1], -SUN_DIR[2] / SUN_DIR[1]];   // metres east and south that a shadow runs for each metre of height

/** The aircraft's own shadow, wheels, fins and all: read from the picture the sun light already makes of it. Its edge softens with height, as a real one does. */
export function createCast(THREE, sun) {
  const u = { uMap: { value: null }, uSun: { value: new THREE.Matrix4() }, uDark: { value: 0.6 }, uSoft: { value: 0.001 } };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -60,
    vertexShader: 'uniform mat4 uSun; varying vec2 vS; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vec4 s = uSun*w; vS = s.xy/s.w; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: /* glsl */`
      precision highp sampler2DShadow; uniform sampler2DShadow uMap; uniform float uDark,uSoft; varying vec2 vS;
      void main(){
        float a = fract(52.9829189*fract(dot(gl_FragCoord.xy, vec2(0.06711056,0.00583715))))*6.2832, lit = 0.0;
        for (int i=0;i<16;i++) { float r = sqrt((float(i)+0.5)/16.0)*uSoft, t = float(i)*2.39996+a; vec2 q = vS + vec2(cos(t),sin(t))*r; lit += all(greaterThan(q,vec2(0.0))) && all(lessThan(q,vec2(1.0))) ? texture(uMap, vec3(q,0.99999)) : 1.0; }
        float k = 1.0-lit/16.0; if (k <= 0.01) discard; gl_FragColor = vec4(0.0,0.0,0.0,k*uDark);
      }` })); mesh.renderOrder = 20; mesh.frustumCulled = false; mesh.visible = false;
  return { mesh, /** agl: height of the aircraft over the ground; half: how far the sun light's picture reaches from its middle */
    update(show, agl, ground, half) {
      const map = sun.shadow.map; mesh.visible = !!(show && map && agl < 900); if (!mesh.visible) return;
      u.uMap.value = map.depthTexture; u.uSun.value.copy(sun.shadow.matrix); const slant = agl / SUN_DIR[1] * Math.hypot(...SUN_DIR);
      u.uSoft.value = Math.max(0.0008, slant * 0.0046 / (2 * half)); u.uDark.value = 0.66 * (1 - agl / 900);
      mesh.position.set(LEAN[0] * agl, ground + 0.12, LEAN[1] * agl); mesh.scale.set(half * 3.6, 1, half * 3.6);
    } };
}

/** Paint that turns a copy of a building or tree into its shadow: every corner slides along the sunlight down to its foot.
 *  Give that copy the same shape and place as the thing itself. foot: height of the ground, if it isn't where the thing's own zero is. */
export function shadowPaint(THREE, { foot = null, reach = 2500, dark = 0.42, attribute = false } = {}) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthFunc: THREE.LessDepth, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -90, uniforms: { uFoot: { value: foot ?? 0 } },   // each spot darkens once, however many walls fall on it
    vertexShader: /* glsl */`
      ${BEND_GLSL} uniform float uFoot; varying float vFar; ${attribute ? 'attribute float aFoot;' : ''}
      void main(){
        mat4 M = modelMatrix;
        #ifdef USE_INSTANCING
          M = M*instanceMatrix;
        #endif
        vec4 w = M*vec4(position,1.0); float foot = ${attribute ? 'aFoot' : foot === null ? 'M[3].y' : 'uFoot'};
        w.xz += vec2(${LEAN.map(v => v.toFixed(5)).join(',')})*max(0.0, w.y-foot); w.y = foot + 0.12;
        vFar = distance(w.xyz, cameraPosition); gl_Position = projectionMatrix*viewMatrix*vec4(bendEarth(w.xyz, cameraPosition),1.0);
      }`,
    fragmentShader: `varying float vFar; void main(){ float a = ${dark.toFixed(3)}*(1.0-smoothstep(${(reach * 0.55).toFixed(1)},${reach.toFixed(1)},vFar)); if (a < 0.01) discard; gl_FragColor = vec4(0.012,0.018,0.035,a); }` });
  return m;
}
/** Adds a shadow twin beside a mesh (or an instanced one) and returns it. */
export function addTwin(THREE, mesh, paint, order = 18) {
  const t = mesh.isInstancedMesh ? new THREE.InstancedMesh(mesh.geometry, paint, 0) : new THREE.Mesh(mesh.geometry, paint);
  if (mesh.isInstancedMesh) { t.instanceMatrix = mesh.instanceMatrix; t.count = mesh.count; t.boundingSphere = mesh.boundingSphere?.clone() || null; if (t.boundingSphere) t.boundingSphere.radius += 60; }
  t.position.copy(mesh.position); t.quaternion.copy(mesh.quaternion); t.scale.copy(mesh.scale); t.renderOrder = order; t.matrixAutoUpdate = false; t.updateMatrix(); t.frustumCulled = mesh.frustumCulled && !!mesh.isInstancedMesh; return t;
}
