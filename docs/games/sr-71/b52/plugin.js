// Adds the B-52 to the game, and hands the mission add-on what it needs to show a bombing raid (game.raid).
import { createB52 } from './model.js'; import { B52 } from './spec.js'; import { createRaidView } from './raidview.js'; import { createSight } from './sight.js';
export default { id: 'b52', init(game) {
  game.addCraft({ id: 'b-52', spec: B52, jet: createB52(game.THREE) });
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = new URL('./b52.css', import.meta.url).href; document.head.append(css);
  game.raid = { createView: () => createRaidView(game), createSight: (m, plan, shake) => createSight(game, m, plan, shake) };
} };
