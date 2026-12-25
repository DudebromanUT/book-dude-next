// Shared haze, sun and earth-curvature maths, plus the patch that makes three.js materials use them.
export const EARTH_R = 6371000;
export const SUN_DIR = [0.75, 0.60, 0.28];              // east, up, south: a summer morning sun

// 0 by day, 1 at night. Every shader of our own shares this one number; built-in materials read it from the fog density (1 + night).
export const NIGHT = { value: 0 };

export const HAZE_GLSL = /* glsl */`
#ifndef uNight
uniform float uNight;
#endif
const vec3 HAZE_BETA = vec3(0.55, 0.85, 1.45) / 100000.0;
const float HAZE_H = 7200.0;
const vec3 SUN_DIR = normalize(vec3(${SUN_DIR.join(',')}));
vec3 hazeColor(vec3 dir){
  float s = max(dot(dir, SUN_DIR), 0.0);
  return mix(vec3(0.46,0.61,0.80) + vec3(0.42,0.32,0.18) * pow(s, 6.0) * 0.8, vec3(0.0065,0.0105,0.021) + vec3(0.012,0.015,0.02) * pow(s, 9.0), uNight);
}
// Air thins with height, so a ray from the jet to the ground crosses less haze than one near the ground.
vec3 applyHaze(vec3 col, vec3 pos, vec3 cam){
  vec3 v = pos - cam; float d = length(v);
  float a = exp(-max(cam.y,0.0)/HAZE_H), b = exp(-max(pos.y,0.0)/HAZE_H);
  float dy = (max(pos.y,0.0) - max(cam.y,0.0)) / HAZE_H;
  float mean = abs(dy) < 0.01 ? a : (a - b) / dy;
  vec3 t = exp(-HAZE_BETA * d * mean);
  return col * t + hazeColor(v / max(d, 1.0)) * (1.0 - t);
}`;

export const BEND_GLSL = /* glsl */`
vec3 bendEarth(vec3 p, vec3 cam){ vec2 d = p.xz - cam.xz; p.y -= dot(d,d) / ${(2 * EARTH_R).toFixed(1)}; return p; }`;

export function patchThree(THREE) {
  const C = THREE.ShaderChunk;
  C.project_vertex = C.project_vertex.replace('gl_Position =', /* glsl */`
    { vec3 r = transpose(mat3(viewMatrix)) * mvPosition.xyz;
      mvPosition.xyz -= viewMatrix[1].xyz * dot(r.xz, r.xz) / ${(2 * EARTH_R).toFixed(1)}; }
    gl_Position =`);
  C.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vHazePos;\n#endif';
  C.fog_vertex = '#ifdef USE_FOG\nvHazePos = cameraPosition + transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif';
  C.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vHazePos;\nuniform float fogDensity;\n#define uNight (fogDensity - 1.0)\n' + HAZE_GLSL + '\n#endif';
  C.fog_fragment = '';
  // Haze has to be mixed in before tone mapping, so it goes here and not in the usual fog step.
  C.opaque_fragment += '\n#ifdef USE_FOG\ngl_FragColor.rgb = applyHaze(gl_FragColor.rgb, vHazePos, cameraPosition);\n#endif\n';
}
