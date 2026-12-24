/* The Book Dude arcade, as a game sees it. Every game page loads this before its own code and asks for its place to
 * keep things:
 *     const ARCADE = window.BookDudeArcade.open('maple-madness');
 *     ARCADE.player          the first name of whoever is signed in (a reader, or a grown-up playing as themselves),
 *                            or '' on a device that isn't signed in
 *     ARCADE.kind            'reader', 'grownup' or 'device' (not signed in)
 *     ARCADE.get('records')  something this game saved earlier (null if nothing)
 *     ARCADE.set('records', value)
 * What a game saves is kept on the device, apart for each player and for the device itself. When someone is signed
 * in, Book Dude (docs/app/games.js) copies their best scores to the family's account, brings back the ones from their
 * other devices, and shows the family's scoreboard; for that, a game keeps its scores under 'records' as
 * { playerName: { levelId: { stars, score } } }.
 * A game never talks to the account itself, and needs nothing else from Book Dude. */
(function () {
  'use strict';
  // The app's address on this site, e.g. /book-dude-next/ (a game lives two folders down, in games/<its name>/).
  var BASE = new URL('../../', location.href).pathname;
  var read = function (key) { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } };
  var write = function (key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked: scores last until the game closes */ } };

  // Who is signed in on this device, as the app remembers it (docs/app/cloud.js).
  var account = read('reading-room:ui:' + BASE + ':account');
  // A grown-up plays as themselves, whichever reader's books they have open; a reader's device plays as that reader.
  var id = /^[0-9a-f-]{36}$/;
  var who = 'device', player = '';
  if (account && account.me && account.role === 'grownup' && account.me.grownup && account.session && id.test(account.session.user || '')) {
    who = 'grownup:' + account.session.user;
    player = String(account.me.grownup.name || '') || 'Grown-up';
  } else if (account && account.me && account.role === 'reader' && account.me.kid && id.test(account.kid || '') && account.me.kid.id === account.kid) {
    who = 'kid:' + account.kid;
    player = String(account.me.kid.name || '');
  }
  var prefix = 'book-dude:arcade:' + BASE + who + ':';

  // Scores from a game's life before the arcade (Maple Madness was its own site at this address), taken once.
  var BEFORE = { 'maple-madness': { records: 'maple-records', profile: 'maple-profile' } };
  function moveIn(game) {
    var old = BEFORE[game];
    if (!old || read(prefix + game + ':records') !== null) return;
    var records = read(old.records), profile = read(old.profile);
    if (!records || typeof records !== 'object') return;
    if (!player) {
      write(prefix + game + ':records', records);
      if (profile && typeof profile === 'object') write(prefix + game + ':profile', profile);
      return;
    }
    // Someone signed in takes the old scores under their own name, or the only name there is. Anyone else's stay put.
    var names = Object.keys(records), mine = '';
    for (var n = 0; n < names.length; n++) if (names[n].toLowerCase() === player.toLowerCase()) mine = names[n];
    if (!mine && names.length === 1) mine = names[0];
    var out = {};
    if (mine) out[player] = records[mine];
    write(prefix + game + ':records', out);
    if (profile && typeof profile === 'object' && (profile.lang === 'en' || profile.lang === 'es')) write(prefix + game + ':profile', { lang: profile.lang });
  }

  // Usage tracking (docs/app/usage.js): playing a game is an activity. Its start and end wait in the app's queue on
  // this device, and the app sends them with the rest. Nothing a player types is recorded.
  var USAGE = 'reading-room:ui:' + BASE + ':usage';
  function note(game, data) {
    try {
      var bytes = new Uint8Array(15), eid = 'u';
      crypto.getRandomValues(bytes);
      for (var i = 0; i < bytes.length; i++) eid += 'abcdefghijklmnopqrstuvwxyz0123456789'.charAt(bytes[i] % 36);
      var q = read(USAGE);
      if (!Array.isArray(q)) q = [];
      q.push({ eid: eid, kind: 'activity', name: 'game:' + game, at: new Date().toISOString(), data: data });
      write(USAGE, q.slice(-2000));
    } catch (e) { /* the record is a courtesy: the game never waits on it */ }
  }
  var tracked = {};
  function track(game) {
    if (tracked[game]) return;
    tracked[game] = true;
    var since = 0;
    var start = function () { if (!since) { since = Date.now(); note(game, { phase: 'start' }); } };
    var stop = function () { if (since) { note(game, { phase: 'end', seconds: Math.round((Date.now() - since) / 1000) }); since = 0; } };
    start();
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') stop(); else start(); });
    window.addEventListener('pagehide', stop);
  }

  // The "Book Dude" pill goes back to the tab she came from (Explore for the P.S., Progress for Practice with BB), where
  // the app puts her back in her place (docs/app/place.js keeps it for this visit). Opened some other way, it goes to
  // the Games tab, as the page says.
  var TABS = ['today', 'explore', 'shelves', 'progress', 'cobol', 'games', 'more'];
  var place = null;
  try { place = JSON.parse(sessionStorage.getItem('reading-room:ui:' + BASE + ':place') || 'null'); } catch (e) { place = null; }
  if (place && TABS.indexOf(place.tab) >= 0) {
    var backs = document.querySelectorAll('a.bd-back');
    for (var b = 0; b < backs.length; b++) backs[b].setAttribute('href', '../../#' + place.tab);
  }

  // A big game (BIG_GAMES in scripts/build.py) isn't downloaded with the app: opening it saves it for offline, and later
  // brings a new version. For the other games, which are part of the app, the service worker ignores this.
  function saveForOffline(game) {
    try { navigator.serviceWorker.controller.postMessage({ type: 'GAME', id: game }); } catch (e) { /* no service worker: it plays online */ }
  }

  window.BookDudeArcade = {
    open: function (game) {
      moveIn(game);
      track(game);
      saveForOffline(game);
      return {
        player: player,
        // who is playing: 'reader', 'grownup' (playing as themselves), or 'device' (not signed in)
        kind: who === 'device' ? 'device' : who.indexOf('grownup:') === 0 ? 'grownup' : 'reader',
        get: function (name) { return read(prefix + game + ':' + name); },
        set: function (name, value) { write(prefix + game + ':' + name, value); }
      };
    }
  };
})();
