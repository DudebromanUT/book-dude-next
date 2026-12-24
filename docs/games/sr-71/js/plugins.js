// Add-ons. Each thread adds one entry. A failed add-on is reported and skipped.
export const plugins = [
  () => import('../mission/plugin.js'),
  () => import('../cockpit/plugin.js'),
  () => import('../effects/plugin.js'),
  () => import('../suitup/plugin.js'),
];
