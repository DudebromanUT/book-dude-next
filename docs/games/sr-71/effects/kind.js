// Decides what a crash looks like from how the jet was moving. No graphics, tested in Node.
/** state: position and velocity at the moment of the crash. Returns 'air' | 'sea' | 'slide' | 'blast' and how hard it was. */
export function crashKind(state, groundAt, cause, waterAt = (x, z) => groundAt(x, z) <= 0) {
  const v = state.velocity, speed = Math.hypot(v.x, v.y, v.z);
  if (cause === 'missile' || cause === 'overspeed') return { kind: 'air', speed, hard: speed };
  if (waterAt(state.x, state.z)) return { kind: 'sea', speed, hard: -v.y };
  // Speed straight into the slope is what breaks an aircraft; speed along it makes the jet slide.
  const e = 20, sx = (groundAt(state.x + e, state.z) - groundAt(state.x - e, state.z)) / (2 * e), sz = (groundAt(state.x, state.z + e) - groundAt(state.x, state.z - e)) / (2 * e), l = Math.hypot(sx, 1, sz);
  const hard = (v.x * sx - v.y + v.z * sz) / l;
  return { kind: hard < 14 && speed < 150 ? 'slide' : 'blast', speed, hard };
}
