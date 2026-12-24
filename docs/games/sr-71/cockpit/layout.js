// Panel layout in design units. The panel is 1600 wide and 640 tall.
export const PANEL_W = 1600;
export const PANEL_H = 640;

// Dials: centre and radius. Positions follow the reference photos where there was room.
// The game's stick (bottom left) and throttle (bottom right) lie on top, so PADS stay clear.
export const DIALS = {
  speed: [555, 164, 104], attitude: [800, 156, 110], altimeter: [1045, 164, 104],
  triple: [555, 412, 104], compass: [800, 412, 110], climb: [1045, 412, 104],
  inletTemp: [356, 146, 47], inletPressure: [356, 268, 47], spike: [356, 390, 47],
  g: [250, 180, 46], warning: [118, 268, 70],
  rpmL: [1236, 146, 47], rpmR: [1344, 164, 47],
  egtL: [1236, 279, 40], egtR: [1344, 295, 40],
  fuel: [1466, 276, 62],
  camera: [1290, 439, 88],
};
// Half the size of the square plate each dial sits on.
export const bezel = (id) => { const r = DIALS[id][2]; return r > 100 ? r + 13 : r > 80 ? r + 7 : r + 4; };

// Controls: x, y, width, height.
export const CONTROLS = {
  chute: [302, 452, 118, 70],
  ecm: [300, 536, 140, 92],
  gear: [446, 536, 106, 92],
  cameraMode: [1050, 536, 114, 92],
  shutter: [1170, 536, 160, 92],
};

export const FIRE = [[1190, 206, 92, 24], [1298, 222, 92, 24]];
export const LAMPS = [558, 536, 484, 92]; // two rows of three

// Names on the panel itself, so the small dials have room for big numbers: text, x, y, widest.
export const LABELS = [
  ['INLET °C', 356, 85, 110], ['INLET PSI', 356, 207, 110], ['SPIKES', 356, 329, 110], ['G FORCE', 250, 120, 96], ['MISSILE WARNING', 118, 181, 146],
  ['L RPM', 1236, 85, 90], ['R RPM', 1344, 103, 90], ['FUEL', 1466, 199, 110],
];
// Fittings that are only scenery. Knobs: x, y, radius, turn. Switches: x, y, up (1) or down (0).
export const KNOBS = [[248, 300, 22, -0.6], [1378, 582, 21, 0.5], [1446, 582, 21, -0.9]];
export const TOGGLES = [[228, 366, 1], [270, 366, 0], [1428, 386, 1], [1428, 440, 1], [1428, 494, 0]];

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
