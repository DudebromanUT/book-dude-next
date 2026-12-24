// Panel layout in design units. The panel is 1600 wide and 640 tall.
export const PANEL_W = 1600;
export const PANEL_H = 640;

// Dials: centre and radius. Positions follow the reference photos where there was room.
// The bottom 265 units of each side (x < 265, x > 1335) stay empty: the stick and throttle pads sit there.
export const DIALS = {
  speed: [555, 160, 104], attitude: [800, 150, 112], altimeter: [1045, 160, 104],
  triple: [555, 412, 104], compass: [800, 412, 112], climb: [1045, 412, 104],
  inletTemp: [356, 140, 54], inletPressure: [356, 262, 54], spike: [356, 384, 54],
  g: [248, 172, 47], warning: [145, 304, 84],
  rpmL: [1238, 140, 48], rpmR: [1348, 156, 48],
  egtL: [1226, 278, 38], egtR: [1312, 278, 38],
  fuel: [1258, 424, 72],
  camera: [1455, 304, 84],
};

// Controls: x, y, width, height.
export const CONTROLS = {
  chute: [292, 452, 128, 70],
  ecm: [270, 534, 164, 92],
  gear: [440, 534, 110, 92],
  cameraMode: [1050, 534, 114, 92],
  shutter: [1170, 534, 160, 92],
};

export const FIRE = [[1188, 210, 76, 24], [1274, 210, 76, 24]];
export const LAMPS = [558, 534, 484, 92]; // two rows of three

export const MAX_HEIGHT_SHARE = 0.55;

// How the panel sits in a view of w by h CSS pixels. Everything above top is windshield.
// Held upright, the panel is narrow, so it is lifted to leave room for the stick and throttle.
export function fit(w, h) {
  const scale = Math.min(w / PANEL_W, (h * MAX_HEIGHT_SHARE) / PANEL_H);
  const apron = h > w ? Math.max(0, 180 - 265 * scale) : 0;
  const height = PANEL_H * scale + apron;
  return { scale, left: (w - PANEL_W * scale) / 2, top: h - height, width: w, height, apron };
}
