// Add-ons. Each thread adds one entry. A failed add-on is reported and skipped.
export const plugins = [
  () => import('../b52/plugin.js'),           // before the mission, which flies it
  () => import('../mission/plugin.js'),
  () => import('../west/plugin.js'),       // after the mission and before the cockpit: it fills in state.nav for free flight
  () => import('../challenges/plugin.js'), // after west/ too, and it uses the mission's panel styles
  () => import('../cockpit/plugin.js'),
  () => import('../effects/plugin.js'),
  () => import('../strain/plugin.js'),
  () => import('../unstart/plugin.js'),
  () => import('../suitup/plugin.js'),
  () => import('../real/plugin.js'),       // after unstart/, which it uses, and suitup/, which comes first
  () => import('../radio/plugin.js'),
  () => import('../flightlog/plugin.js'),  // after mission/ and west/, whose routes it draws
];
