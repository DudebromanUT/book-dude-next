/* The Play tab (its id is still games): the arcade's list of games, the family scoreboard, and keeping a signed-in player's scores in the
 * family's account.
 *
 * Each game is a page of its own in docs/games/<its name>/, with one line in GAMES below. A game keeps its scores on
 * the device through docs/games/arcade.js (which explains the few things a game needs to know). The player is whoever
 * is signed in: a reader on her own device, or a grown-up playing as themselves (whichever reader's books they have
 * open). On a device that isn't signed in, the game asks for a name and the scores stay on the device.
 *
 * Scores only ever get better. Two sets are always put together, the best of each level:
 *   a reader's scores also travel with her other settings ("arcade"), so they are there offline on every device;
 *   everyone's go to the family's scoreboard (save_scores in supabase/002_scores.sql), which answers with that
 *   player's best from all their devices, and scoreboard() lists the family's best by first name. */

import { C, BASE, esc, plural, fmtNum } from './util.js';
import { state, saveSetting } from './state.js';
import { main } from './page.js';
import { greeting } from './cards.js';
import { account, activeKidName, saveScores, scoreboard, isGrownup } from './cloud.js';
import { toast, celebrate, showBox } from './page.js';
import { rewardPoints, pointsNews } from './money.js';
import { clockGameLink } from './timer.js';
import { keepPlace } from './place.js';
import { CLOUD } from './config.js';
import { askBigGame, bigGameHtml, bigGameOpens } from './offline.js';

export const GAMES = [
  { id: 'maple-madness', title: 'Maple’s Big Day', blurb: 'Poop Patrol, Catch Fig, Garden Duty and Tug of War, starring Maple and Fig. In English and Spanish.', href: 'games/maple-madness/',
    levels: [['poop', 'Poop Patrol'], ['chase', 'Catch Fig'], ['water', 'Garden Duty'], ['tug', 'Tug of War']] },
  { id: 'spelling-bee', title: 'Spelling BB', blurb: 'Practice for the school spelling bee with BB, the reading blanket. Spell a word right twice in a row to make it a gem; every 10 gems earns points.', href: 'games/spelling-bee/',
    levels: [['one', 'One Bee'], ['two', 'Two Bee'], ['three', 'Three Bee']] },
  { id: 'millcreek-trail', title: 'The Millcreek Trail', blurb: 'It’s 1862. Get the family’s ancestors, a terrier, a cat and a blanket that seems to be alive from San Francisco to Millcreek. Hunt, ford rivers, and try not to die of dysentery.', href: 'games/millcreek-trail/',
    levels: [['trip', 'The trip to Millcreek']] },
  // `after`: a surprise. It isn't on Play until she passes the test on this article (its id in library.js), whose result tells
  // her about it (`news`). To tie it to another article, change the id. `big`: saved for offline on its own (offline.js).
  { id: 'sr-71', title: 'SR-71 Blackbird', blurb: 'Fly the fastest spy plane ever built. Meet the tanker, take the photos, outrun the missiles, and bring the pictures home.', href: 'games/sr-71/',
    big: true, after: 'cold-war-part-6', news: 'YOU READ ABOUT THE SPY PLANE THAT NO MISSILE EVER CAUGHT. NOW IT IS YOUR TURN TO FLY IT.',
    levels: [['first-recon', 'Into the Soviet Union'], ['libya-1986', 'Libya, 1986'], ['bomb-range', 'Bomb school in Utah'], ['hanoi-1972', 'Hanoi, December 1972'],
      ['canyon-little', 'Little Cottonwood Canyon'], ['canyon-big', 'Big Cottonwood Canyon'], ['canyon-grand', 'Grand Canyon'],
      ['mig-chase-easier', 'MiG chase: easier'], ['mig-chase-harder', 'MiG chase: harder']] }
];

/** Whether a game shows on this device: always, unless it waits for a test she hasn't passed. One she has a score in stays,
 * and a grown-up's phone shows them all. */
export function unlocked(g) {
  const exam = state.records['exam:' + g.after];
  return !g.after || isGrownup() || (!!exam && exam.earnedPoints !== null) || !!(state.settings.arcade || {})[g.id];
}
const shownGames = () => GAMES.filter(unlocked);
/** The game that passing this article's test opens, if there is one: COBOL's test result shows it (cobol.js). */
export const gameAfter = articleId => GAMES.find(g => g.after === articleId) || null;

// Games that live on their own site: a card that opens them, with their own scores and leaderboard. One with clock:
// true counts against her screen-time clock (FIG, Adam's pick on Dec 3): on her devices it opens only while the clock
// runs, with the clock in the link, and the game shows the time left, saves and stops when it's up. A grown-up's phone
// opens it as always.
export const ELSEWHERE = [
  { id: 'fig', title: 'FIG', href: 'https://dudebromanut.github.io/FIG/', clock: true,
    blurb: 'Fig frees a house full of flies, mice and spiders from the Gloom with love beams. Fig fights smart. Maple can’t be stopped. Hold the iPad sideways.',
    note: 'Opens on its own page, with its own family leaderboard.' }
];
const onClock = g => !!g.clock && C.reward(state.settings.reward).screen && !isGrownup();
const endsFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });

// COBOL, first on Play: the Reading Room's mainframe has its own screen, opened from here (audit issue 15).
function cobolCard() {
  return '<section class="panel game-card game-cobol" id="game-cobol"><div><h2>COBOL</h2><p class="lead">The Reading Room’s mainframe. ' +
    'Ask it anything, read the Library’s articles, and take their tests for points.</p></div>' +
    '<div class="row-actions"><button type="button" class="btn primary" data-act="tab" data-tab="cobol">Open COBOL</button></div></section>';
}

// FIG's family board. FIG saves every finished level to the family's database (fig_scores, in the FIG repository's
// supabase.sql), where anyone with the app's public key can read it, so Play shows it too: the top 3 on FIG's card and
// the whole Champions table first in the scoreboard. figRows is null until the first answer, false when it couldn't be
// reached, else FIG's scores. It asks again when Play is drawn a minute or more after the last answer.
let figRows = null, figAt = 0, figBusy = false;
function loadFig() {
  if (figBusy || Date.now() - figAt < 60000) return;
  figBusy = true;
  fetch(CLOUD.url + '/rest/v1/fig_scores?select=player,map_id,score&order=score.desc&limit=2000', { headers: { apikey: CLOUD.key } })
    .then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then(rows => { figRows = Array.isArray(rows) ? rows : false; }, () => { if (!figRows) figRows = false; })
    .finally(() => { figBusy = false; figAt = Date.now(); if (state.tab === 'games') renderGames(); });
}
const isMe = (name, who) => !!who.name && name.toLowerCase() === String(who.name).toLowerCase();
const figLine = (p, who) => esc(p.name) + (isMe(p.name, who) ? ' (you)' : '') + ': ' + fmtNum(p.total) + ' (' + plural(p.levels, 'level') + ')';

// The top 3 on FIG's card.
function figTopHtml(who) {
  if (figRows === null) return '<p class="hint fig-top">Getting FIG’s leaderboard…</p>';
  if (figRows === false) return '<p class="hint fig-top">FIG’s leaderboard can’t be reached right now.</p>';
  const list = C.figChamps(figRows).slice(0, 3);
  if (!list.length) return '<p class="hint fig-top">No FIG scores yet. Be the first on the board.</p>';
  return '<ol class="fig-top" aria-label="FIG leaderboard, top 3">' + list.map(p => '<li' + (isMe(p.name, who) ? ' class="me"' : '') + '>' + figLine(p, who) + '</li>').join('') + '</ol>';
}

// FIG's whole Champions table, first in the scoreboard.
function figBoardHtml(who) {
  const head = '<h3 class="panel-sub">FIG</h3>';
  if (figRows === null) return head + '<p class="hint">Getting FIG’s scores…</p>';
  if (figRows === false) return head + '<p class="hint">FIG’s leaderboard can’t be reached right now.</p>';
  const list = C.figChamps(figRows);
  if (!list.length) return head + '<p class="hint">No FIG scores yet.</p>';
  return head + '<div class="check-scroll"><table class="ar-table fig-table"><thead><tr><th>#</th><th>Player</th><th>Total</th><th>Levels</th><th>Best level</th></tr></thead><tbody>' +
    list.map((p, i) => '<tr' + (isMe(p.name, who) ? ' class="now"' : '') + '><td>' + (i + 1) + '</td><th>' + esc(p.name) + (isMe(p.name, who) ? ' (you)' : '') + '</th><td>' + fmtNum(p.total) + '</td><td>' + p.levels + '</td><td>' + fmtNum(p.best) + '</td></tr>').join('') +
    '</tbody></table></div><p class="hint">Each player’s best score on each level, added up, the same as FIG’s Champions board. Names are the ones typed in FIG.</p>';
}

// An outside game's card. On the clock: what the clock says, and Play only while it runs.
function elsewhereHtml(g) {
  const link = onClock(g) ? clockGameLink(g.href) : g.href;
  const t = C.timer(state.settings.timer);
  const clock = !onClock(g) ? '' : link ? ' Counts on your screen-time clock, which runs until ' + endsFmt.format(C.timerEnds(t)) + '.'
    : ' It runs on your screen-time clock: when a grown-up starts it, ' + g.title + ' opens here.';
  return '<section class="panel game-card game-elsewhere" id="game-' + g.id + '"><div><h2>' + esc(g.title) + '</h2><p class="lead">' + esc(g.blurb) + '</p>' +
    (g.id === 'fig' ? figTopHtml(player()) : '') +
    '<p class="hint">' + esc(g.note + clock) + '</p></div>' +
    '<div class="row-actions"><button type="button" class="btn' + (link ? ' primary' : '') + '" data-act="play-elsewhere" data-id="' + g.id + '">Play</button></div></section>';
}

let watching = false;
// The Play tab is drawn again when her clock starts, pauses or ends (timer.js says so), so FIG's card keeps up.
function watchClock() {
  if (watching) return;
  watching = true;
  document.addEventListener('book-dude:clock', () => { if (state.tab === 'games') renderGames(); });
}

export const actions = {
  'play-big': el => {
    const g = GAMES.find(x => x.id === el.dataset.id);
    if (!g || !bigGameOpens(g)) return;
    keepPlace();
    location.assign(g.href);
  },
  // Off to an outside game, her place kept for coming back. On the clock, the link is made at the tap, so it carries
  // the clock as it is now; with no clock running, a box says how FIG works instead.
  'play-elsewhere': el => {
    const g = ELSEWHERE.find(x => x.id === el.dataset.id);
    if (!g) return;
    const link = onClock(g) ? clockGameLink(g.href) : g.href;
    if (link) { keepPlace(); location.assign(link); return; }
    const paused = C.timerState(C.timer(state.settings.timer), Date.now()) === 'paused';
    showBox(g.title + ' runs on screen time', '<p>' + esc(g.title) + ' counts on your screen-time clock. While it runs, ' + esc(g.title) +
      ' opens from here and shows how much time is left. When time’s up, it stops and saves your place.</p>' +
      '<p class="hint">' + (paused ? 'Your clock is paused right now. It opens when a grown-up starts it again.'
        : 'Cash in minutes on the Progress tab (a grown-up approves), and the clock starts.') + '</p>' +
      '<div class="row-actions"><button type="button" class="btn primary" data-act="close-confirm">OK</button></div>');
  }
};

const read = key => { try { return JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { return null; } };
const same = C.same;

// Who is playing on this device, the same way docs/games/arcade.js works it out.
function player() {
  const a = account();
  if (a && a.me && a.role === 'grownup' && a.me.grownup && a.session && a.session.user) return { kind: 'grownup', name: String(a.me.grownup.name || '') || 'Grown-up', key: 'grownup:' + a.session.user };
  if (a && a.me && a.role === 'reader' && a.me.kid && a.me.kid.id === a.kid) return { kind: 'reader', name: activeKidName(), key: 'kid:' + a.kid };
  return { kind: 'device', name: '', key: 'device' };
}
const store = (who, game) => 'book-dude:arcade:' + BASE + who.key + ':' + game + ':records';
// This player's scores as the games on this device have them: { game: { level: { stars, score } } }.
function local(who) {
  const out = {};
  for (const g of GAMES) {
    const saved = read(store(who, g.id));
    if (saved && typeof saved === 'object' && saved[who.name]) out[g.id] = saved[who.name];
  }
  return C.arcadeBest(out, {});
}
// Hands a player's best back to the games on this device.
function give(who, best) {
  for (const g of GAMES) {
    try { localStorage.setItem(store(who, g.id), JSON.stringify({ [who.name]: best[g.id] || {} })); } catch (e) { /* the game will show what it has */ }
  }
}

/*
 * Spelling BB keeps her progress on the device where the games keep things (games/arcade.js), under
 * 'progress'. The app puts that together with her spelling setting (core.js spellMerge: a word that paid never stops
 * paying) and hands the result back, so her gems are the same on every device and count as points. A grown-up playing
 * as themselves practices for fun: their gems stay theirs and pay nothing. The game also gets the school script's link,
 * for BB's Claude help.
 */
const spellKey = (who, name) => 'book-dude:arcade:' + BASE + who.key + ':spelling-bee:' + name;
export async function mirrorSpelling(starting) {
  const who = player();
  try {
    if (state.settings.schoolLink) localStorage.setItem(spellKey(who, 'link'), JSON.stringify(state.settings.schoolLink));
    else localStorage.removeItem(spellKey(who, 'link'));
  } catch (e) { /* BB answers without Claude */ }
  if (who.kind === 'grownup') return;
  const here = read(spellKey(who, 'progress'));
  const before = rewardPoints();
  const both = C.spellMerge(state.settings.spelling, here);
  if (!same(both, C.spelling(state.settings.spelling))) await saveSetting('spelling', both);
  if (!same(both, C.spelling(here))) { try { localStorage.setItem(spellKey(who, 'progress'), JSON.stringify(both)); } catch (e) { /* the page keeps its own */ } }
  const news = pointsNews(before, rewardPoints());
  if (news) { const show = () => { toast('Spelling BB: ' + news); celebrate(); }; if (starting) setTimeout(show, 1500); else show(); }
}

/*
 * The Millcreek Trail keeps her trip on the device where the games keep things (games/arcade.js), under 'trip'. A
 * reader's trip also travels with her other settings ('trail'): the app puts the game's copy and the setting together
 * (core.js trailMerge: one trip, the newest) and hands the result back, so the same trip is waiting on any device she
 * signs in on. A grown-up's trip, and one on a device that isn't signed in, stay on that device.
 */
const trailKey = who => 'book-dude:arcade:' + BASE + who.key + ':millcreek-trail:trip';
export async function mirrorTrail() {
  const who = player();
  if (who.kind !== 'reader') return;
  const here = read(trailKey(who));
  const both = C.trailMerge(state.settings.trail, here);
  if (!both) return;
  if (!same(both, C.trail(state.settings.trail))) await saveSetting('trail', both);
  if (!same(both, C.trail(here))) { try { localStorage.setItem(trailKey(who), JSON.stringify(both)); } catch (e) { /* the game keeps its own */ } }
}

let board = {};        // game id -> the family's rows, or null when it couldn't be fetched
let boardFor = '';     // which player the board was fetched for

/**
 * Puts the signed-in player's scores together, the best of each level, and writes the result everywhere it lives.
 * The part on this device happens first and needs no internet (called before the first screen is drawn); the
 * scoreboard is told afterwards, and the Play tab is redrawn if it is showing.
 */
export async function mirrorArcade() {
  const who = player();
  if (who.kind === 'device') return;
  let best = local(who);
  if (who.kind === 'reader') {
    best = C.arcadeBest(state.settings.arcade, best);
    if (!same(best, state.settings.arcade)) await saveSetting('arcade', best);
    give(who, best);
  }
  share(who, best);
}

async function share(who, mine) {
  const everywhere = await saveScores(mine);
  if (!everywhere) return;
  const best = C.arcadeBest(mine, everywhere);
  if (!same(best, mine)) {
    give(who, best);
    if (who.kind === 'reader' && !same(best, state.settings.arcade)) await saveSetting('arcade', C.arcadeBest(state.settings.arcade, best));
  }
  if (state.tab === 'games') { await loadBoard(who); renderGames(); }
}

async function loadBoard(who) {
  for (const g of shownGames()) board[g.id] = await scoreboard(g.id);
  boardFor = who.key;
}

// Stars earned in a game: the signed-in player's, or on a device that isn't signed in, the best anyone here has on each level.
function stars(game, who) {
  let levels = {};
  if (who.kind === 'reader') levels = state.settings.arcade[game.id] || {};
  else if (who.kind === 'grownup') levels = local(who)[game.id] || {};
  else {
    const saved = read(store(who, game.id));
    const everyone = Object.keys(saved && typeof saved === 'object' ? saved : {}).map(n => ({ [game.id]: saved[n] }));
    levels = everyone.reduce((best, one) => C.arcadeBest(best, one), {})[game.id] || {};
  }
  return Object.keys(levels).reduce((sum, id) => sum + levels[id].stars, 0);
}

function boardHtml(who) {
  // FIG first, on every device (its board doesn't need a sign-in); the arcade's own games only for someone signed in.
  const head = '<section class="panel" id="scoreboard"><h2>Family scoreboard</h2>' + figBoardHtml(who);
  if (who.kind === 'device') return head + '</section>';
  if (boardFor !== who.key) return head + '<p class="hint">Getting the family’s scores…</p></section>';
  return head + shownGames().map(g => {
    const rows = board[g.id];
    if (!rows) return '<h3 class="panel-sub">' + esc(g.title) + '</h3><p class="hint">The scoreboard can’t be reached right now. Scores are still saved on this device.</p>';
    if (!rows.length) return '<h3 class="panel-sub">' + esc(g.title) + '</h3><p class="hint">Nobody in the family has a score yet. Be the first.</p>';
    return '<h3 class="panel-sub">' + esc(g.title) + '</h3><div class="board">' + g.levels.map(([id, name]) => {
      const level = rows.filter(r => r.level === id);
      return '<div class="board-level"><h4>' + esc(name) + '</h4>' + (level.length
        ? '<ol>' + level.map(r => '<li' + (r.me ? ' class="me"' : '') + '><span class="b-who">' + esc(r.name) + (r.me ? ' (you)' : '') + '</span><span class="b-stars" aria-label="' + plural(r.stars, 'star') + '">' +
            '★'.repeat(r.stars) + '<i>' + '★'.repeat(3 - r.stars) + '</i></span><span class="b-pts">' + fmtNum(r.score) + '</span></li>').join('') + '</ol>'
        : '<p class="hint">No scores yet.</p>') + '</div>';
    }).join('') + '</div>';
  }).join('') + '<p class="hint">Everyone in your family who is signed in is on the board, by first name: more stars first, then the higher score.</p></section>';
}

export function renderGames() {
  const who = player();
  main.innerHTML =
    '<header class="view-head"><div><p class="kicker">' + esc(greeting()) + '</p><h1>Play</h1></div></header>' +
    // FIG first (Adam's pick, Dec 10), then COBOL, then the arcade's own games.
    '<div class="game-list">' + ELSEWHERE.map(elsewhereHtml).join('') + cobolCard() + shownGames().map(g => {
      const got = stars(g, who), of = g.levels.length * 3;
      return '<section class="panel game-card"' + (g.big ? ' id="game-' + g.id + '"' : '') + '><div><h2>' + esc(g.title) + '</h2><p class="lead">' + esc(g.blurb) + '</p>' +
        '<p class="hint">' + (who.name ? 'Playing as ' + esc(who.name) + '. ' : '') + (got ? plural(got, 'star') + ' of ' + of + ' so far.' : 'No stars yet. ' + plural(g.levels.length, 'level') + ' to play.') + '</p>' + (g.big ? bigGameHtml(g.id) : '') + '</div>' +
        '<div class="row-actions">' + (g.big ? '<button type="button" class="btn primary" data-act="play-big" data-id="' + g.id + '">Play</button>'
          : '<a class="btn primary" href="' + esc(g.href) + '">Play</a>') + '</div></section>';
    }).join('') + '</div>' + boardHtml(who) +
    '<p class="hint game-note">' + (who.kind === 'device' ? 'Scores are kept on this device. Sign in under Settings to keep scores in the family account and play against your family.'
      : esc(who.name) + '’s scores are saved to the family account, so they are on every device ' + esc(who.name) + ' plays on.') + '</p>';
  loadFig();
  for (const g of shownGames()) if (g.big) askBigGame(g.id);
  if (who.kind !== 'device' && boardFor !== who.key) loadBoard(who).then(() => { if (state.tab === 'games') renderGames(); });
  watchClock();
}
