// Add-on for the game: export default { id, init, update }.
// Reads game.state, game.state.nav and, when the mission is present, game.mission.state.
import { createCockpit } from './cockpit.js';

let cockpit = null;

// One plain object with the cockpit's field names. See README.md for the full list.
export function readings(state, mission) {
  const nav = state.nav || {};
  const m = (mission && mission.state) || {};
  return {
    ...state,
    tankerContact: !!(nav.tankerContact || (m.tanker && m.tanker.connected)),
    navBearingDeg: nav.bearingDeg,
    navDistanceNm: nav.distanceNm,
    threat: m.threat,
    camera: m.camera,
  };
}

export function handle(action, game) {
  if (action.type === 'gear') game.flight.setGear(action.down);
  else if (action.type === 'chute') game.flight.setChute(action.out);
  else if (game.mission && game.mission.action) game.mission.action(action);
}

export default {
  id: 'cockpit',
  init(game) {
    cockpit = createCockpit({ parent: game.hud.root, onAction: (a) => handle(a, game) });
    const show = (name) => { cockpit.element.style.display = name === 'cockpit' ? 'block' : 'none'; if (name === 'cockpit') cockpit.resize(); };
    show(game.view);
    game.on('view', (e) => show(e.name));
    game.cockpit = cockpit;
  },
  update(dt, state, game) {
    if (game.view === 'cockpit') cockpit.update(readings(state, game.mission), dt);
  },
};
