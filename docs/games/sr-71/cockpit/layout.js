// Panel layout in design units. The panel is 1600 wide and 640 tall.
export const PANEL_W = 1600;
export const PANEL_H = 640;

// Dials: centre and radius. Positions follow the reference photos where there was room.
// The game's stick (bottom left) and throttle (bottom right) lie on top, so PADS stay clear.
export const DIALS = {
  speed: [555, 160, 104], attitude: [800, 150, 112], altimeter: [1045, 160, 104],
  triple: [555, 412, 104], compass: [800, 412, 112], climb: [1045, 412, 104],
  inletTemp: [356, 140, 54], inletPressure: [356, 262, 54], spike: [356, 384, 54],
  g: [248, 172, 47], warning: [128, 268, 72],
  rpmL: [1238, 140, 48], rpmR: [1348, 156, 48],
  egtL: [1226, 278, 38], egtR: [1312, 278, 38],
  fuel: [1466, 274, 64],
  camera: [1290, 424, 98],
};

// Controls: x, y, width, height.
export const CONTROLS = {
  chute: [302, 452, 118, 70],
  ecm: [300, 534, 140, 92],
  gear: [446, 534, 106, 92],
  cameraMode: [1050, 534, 114, 92],
  shutter: [1170, 534, 160, 92],
};

export const FIRE = [[1188, 210, 76, 24], [1274, 210, 76, 24]];
export const LAMPS = [558, 534, 484, 92]; // two rows of three

// Pixels from the screen's edges that the flight controls cover, square to each corner.
export const PADS = { stick: 190, throttleW: 104, throttleH: 192 };

export const MAX_HEIGHT_SHARE = 0.55;

// How the panel sits in a view of w by h CSS pixels. Everything above top is windshield.
// Held upright, the panel is narrow, so it is lifted to leave room for the stick and throttle.
export function fit(w, h) {
  const scale = Math.min(w / PANEL_W, (h * MAX_HEIGHT_SHARE) / PANEL_H);
  const apron = h > w ? PADS.stick + 6 : 0;
  const height = PANEL_H * scale + apron;
  return { scale, left: (w - PANEL_W * scale) / 2, top: h - height, width: w, height, apron };
}
