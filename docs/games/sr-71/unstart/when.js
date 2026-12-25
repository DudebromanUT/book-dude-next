// Decides when an engine quits, and how kind the game is about it. No graphics, tested in Node.
/** choose: the player must pick the right engine. self: seconds until the backup system relights it anyway. most: per flight. gap: seconds of the player's own time between surprises. */
export const LEVELS = {
  cadet: { choose: false, self: 14, most: 1, first: [45, 80], gap: [120, 200] },
  free: { choose: true, self: 20, most: 9, first: [40, 75], gap: [100, 180] },
  pilot: { choose: true, self: 45, most: 3, first: [35, 70], gap: [70, 130] },
};
/** Never while a missile is coming, a photo is close, or she is low, slow, steeply banked or already in trouble. */
export function calm(s, mission) {
  if (s.onGround || s.crashed || s.mach < 2.4 || s.altFt < 55000 || s.strain > 0 || s.pullUp || s.fuelLb < 3000 || Math.abs(s.bankDeg) > 35 || Math.abs(s.gammaDeg) > 15) return false;
  if (!mission) return true;
  return ['cruise', 'recon', 'exit'].includes(mission.phase) && !['track', 'launch'].includes(mission.threat.level) && !(mission.phase === 'recon' && mission.camera.targetDistanceNm < 60);
}
export function createClock(random = Math.random) {
  const pick = ([a, b]) => a + random() * (b - a); let left = null, count = 0;
  return {
    get count() { return count; }, reset() { left = null; count = 0; },
    /** dt in the player's own seconds, so sped-up time does not bring more of them. Returns the side that quits, or null. */
    tick(dt, ok, level) {
      const L = LEVELS[level]; left ??= pick(L.first); if (!ok || count >= L.most) return null;
      left -= dt; if (left > 0) return null;
      left = pick(L.gap); count++; return random() < 0.5 ? 0 : 1;
    },
  };
}
