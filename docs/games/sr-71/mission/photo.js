// Aiming and scoring for the belly camera. No graphics; distances in metres, angles in degrees.
// The camera can look up to 45 degrees to either side, and a little ahead or behind.
const RAD = Math.PI / 180, SIDE = 45, AHEAD = 22, clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** Where the target is, seen from the jet: alongM ahead (+) or behind (-), crossM right (+) or left (-). */
export function aim(jet, target) {
  const h = jet.headingDeg * RAD, dx = target.x - jet.x, dz = target.z - jet.z, heightM = jet.y - (target.y || 0);
  const alongM = dx * Math.sin(h) - dz * Math.cos(h), crossM = dx * Math.cos(h) + dz * Math.sin(h);
  // Banking right (+) swings the belly camera to the left, so a target on the right gets further off its centre.
  return { alongM, crossM, heightM, distanceM: Math.hypot(dx, dz),
    aheadDeg: Math.atan2(alongM, heightM) / RAD, sideDeg: Math.atan2(crossM, heightM) / RAD + jet.bankDeg };
}

/** { inFrame, quality 0..100, stars 0..3, blur 0..1, tip } for a photo taken right now. */
export function scorePhoto(jet, target) {
  const a = aim(jet, target), no = tip => ({ inFrame: false, quality: 0, stars: 0, blur: 0, tip, ...a });
  if (a.heightM < 3000) return no('Climb higher. The camera is made for great heights.');
  if (Math.abs(jet.bankDeg) > 60) return no('Level the wings so the camera points down.');
  if (a.aheadDeg > AHEAD) return no('Too early. Wait until the target is under you.');
  if (a.aheadDeg < -AHEAD) return no('Too late. The target is behind you.');
  if (Math.abs(a.sideDeg) > SIDE) return no(`Too far to the side. Fly closer to the target on your ${a.crossM > 0 ? 'right' : 'left'}.`);
  const blur = clamp((Math.abs(jet.bankDeg) - 5) / 30, 0, 1);
  const quality = Math.round(clamp(100 - 45 * (a.sideDeg / SIDE) ** 2 - 20 * (a.aheadDeg / AHEAD) ** 2 - 60 * blur, 5, 100));
  const tip = blur > 0.2 ? 'A bit blurry. Keep the wings level next time.' : Math.abs(a.sideDeg) > 25 ? 'Good. Flying closer overhead makes it sharper.' : 'Sharp photo!';
  return { inFrame: true, quality, stars: quality >= 80 ? 3 : quality >= 55 ? 2 : 1, blur, tip, ...a };
}
