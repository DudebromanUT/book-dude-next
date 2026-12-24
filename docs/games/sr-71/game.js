/* Stand-in: the flight game replaces every file in this folder. Opening the arcade is what counts the visit and saves the
 * game for offline (docs/games/arcade.js). */
(function () {
  'use strict';
  var arcade = window.BookDudeArcade.open('sr-71');
  if (arcade.player) document.getElementById('status').textContent = arcade.player + ', the Blackbird is still in the hangar. Its first mission is being built.';
})();
