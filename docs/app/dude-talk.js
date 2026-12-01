/* What the crew says on screen: the speech bubble on Explore (the crew takes turns, the Dude now and then), the P.S.
 * under it (signed by whoever's job it is), and "Meet the crew" (the crew, the rules, COBOL's history file from
 * cobol.js, and the Dude's whole story one tap away). The words are in docs/crew.js and docs/dude.js. */

import { C, UI_KEY, $, esc, fmtNum, plural, DUDE, CREW, fill, pick } from './util.js';
import { icon } from './icons.js';
import { BOOKS, BY_ID } from './books.js';
import { state, saveSetting } from './state.js';
import { main, sheet, sheetBar } from './page.js';
import { rewardLabel, rewardPoints, screenStatus } from './money.js';
import { hasCode } from './grownup.js';
import { aiButtonsHtml } from './dude-ai.js';
import { storySectionHtml } from './cobol.js';
import { isGrownup } from './cloud.js';
import { giftWords } from './gifts.js';

// Every line the Dude can say: his one-liners plus jokes tied to books in the catalog.
const DUDE_KEY = UI_KEY + ':dude';
const DUDE_LINES = (() => {
  const out = DUDE.sayings.map(text => ({ text, title: '' }));
  for (const title of Object.keys(DUDE.bookJokes || {})) for (const text of DUDE.bookJokes[title]) out.push({ text, title });
  return out.length ? out : [{ text: 'Shoes off. Socks on. What are we reading?', title: '' }];
})();

function bookByTitle(title) {
  if (!title) return null;
  const t = C.fold(title);
  // A catalog book first; otherwise one from her own shelves (her reading history), so jokes about those link too.
  return BOOKS.find(b => !b._custom && C.fold(b.title) === t) || BOOKS.find(b => b._custom && C.fold(b.title) === t) || null;
}

// A shuffled deck, saved between launches, so she hears every line before any repeats.
// `recent` remembers the last few lines shown so a shelf joke can't come right back.
function loadDeck() {
  let deck = null;
  try { deck = JSON.parse(localStorage.getItem(DUDE_KEY) || 'null'); } catch (e) { deck = null; }
  const valid = deck && Array.isArray(deck.order) && deck.n === DUDE_LINES.length && deck.order.length === DUDE_LINES.length;
  if (!valid) deck = { n: DUDE_LINES.length, order: [], pos: 0, recent: [] };
  if (!Array.isArray(deck.recent)) deck.recent = [];
  if (deck.pos >= deck.order.length) {
    const last = deck.order[deck.order.length - 1];
    const order = DUDE_LINES.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (order.length > 1 && order[0] === last) [order[0], order[1]] = [order[1], order[0]];
    deck.order = order;
    deck.pos = 0;
  }
  return deck;
}

function showLine(deck, index) {
  deck.recent = deck.recent.filter(i => i !== index).concat(index).slice(-8);
  try { localStorage.setItem(DUDE_KEY, JSON.stringify(deck)); } catch (e) { /* storage blocked: the next launch reshuffles */ }
  return DUDE_LINES[index] || DUDE_LINES[0];
}

function nextDeckLine() {
  const deck = loadDeck();
  const index = deck.order[deck.pos];
  deck.pos += 1;
  return showLine(deck, index);
}

// Now and then the Dude jokes about a book already on one of her shelves (never one he just told).
function shelfJoke() {
  const deck = loadDeck();
  const mine = new Set(Object.keys(state.records).filter(id => state.records[id].status || state.records[id].favorite));
  const pool = DUDE_LINES.map((l, i) => i).filter(i => {
    const b = bookByTitle(DUDE_LINES[i].title);
    return b && mine.has(b.book_id) && !deck.recent.includes(i);
  });
  return pool.length ? showLine(deck, pick(pool)) : null;
}

// The P.S. under the line: book money waiting, points to spend, screen time waiting (on a weekend), a quiz to enter,
// nearly there, or the book she's reading. Whoever's job it is signs it: { text, who }, or '' for none.
// A gift from a grown-up in the last week that this device hasn't told her about yet, now counted as told. Only on her
// own devices: a grown-up's phone has Today for that.
const TOLD_KEY = UI_KEY + ':gifts-told';
function untoldGift() {
  if (isGrownup()) return null;
  let told;
  try { told = JSON.parse(localStorage.getItem(TOLD_KEY)) || []; } catch (e) { told = []; }
  if (!Array.isArray(told)) told = [];
  const g = C.gifts(state.settings.gifts).find(x => !x.undone && Date.now() - Date.parse(x.at) < 7 * 864e5 && !told.includes(x.id));
  if (g) try { localStorage.setItem(TOLD_KEY, JSON.stringify([g.id].concat(told).slice(0, 100))); } catch (e) { /* told again next time */ }
  return g || null;
}

export function psLine() {
  const owner = key => CREW.find(c => c.ps && Array.isArray(c.ps[key]) && c.ps[key].length) || null;
  const has = key => !!owner(key);
  const say = (key, vars) => { const c = owner(key); return { text: fill(pick(c.ps[key]), vars), who: c.id }; };
  // A new gift comes first, told once.
  const gift = has('gift') ? untoldGift() : null;
  if (gift) return say('gift', { from: gift.from, what: giftWords(gift), why: gift.say ? ' ' + gift.from + ' says it’s for this: “' + gift.say + '”' : '' });
  const cfg = C.reward(state.settings.reward);
  const total = rewardPoints();
  const spent = C.choices(total, cfg);
  const money = C.rewardStatus(spent.jarPoints, cfg);
  if (cfg.on && money.owed && has('owed')) return say('owed', { prize: rewardLabel(cfg) });
  if (spent.open && has('choose')) return say('choose', { points: fmtNum(spent.open * 10), minutes: cfg.minutes });
  const weekend = [0, 5, 6].includes(new Date().getDay());
  const minutes = cfg.screen && weekend ? screenStatus(total).owed : 0;
  if (minutes && has('minutes')) return say('minutes', { minutes: plural(minutes, 'minute') });
  const mine = Object.keys(state.records).filter(id => BY_ID.has(id)).map(id => [BY_ID.get(id), state.records[id]]);
  const newest = (x, y) => (y[1].updatedAt || '').localeCompare(x[1].updatedAt || '');
  const quiz = mine.filter(([, r]) => r.status === 'finished' && r.earnedPoints === null && r.quizScore === null && r.finishedDate && Date.now() - Date.parse(r.finishedDate) < 21 * 864e5).sort(newest)[0];
  const quizKey = hasCode() && has('quizGrownup') ? 'quizGrownup' : 'quiz';
  if (quiz && has(quizKey)) return say(quizKey, { title: quiz[0].title });
  // Close to the next choice, or (with only the jar on) to the next payout.
  const toGo = cfg.on && !cfg.screen ? money.toGo : spent.toGo;
  if ((cfg.on || cfg.screen) && total > 0 && toGo <= (cfg.on && !cfg.screen ? Math.max(5, cfg.every * 0.15) : 3) && has('close')) return say('close', { toGo: fmtNum(toGo) });
  const reading = mine.filter(([, r]) => r.status === 'reading').sort(newest)[0];
  if (reading) {
    const p = reading[1].progress || 0;
    const key = p ? 'reading' : 'readingStart';
    if (has(key)) return say(key, { title: reading[0].title, p });
  }
  return '';
}

// Who's who. The Dude is the crew list's last entry; the others with lines take turns in the bubble.
const DUDE_ID = 'dude';
const crewById = id => CREW.find(c => c.id === id) || null;
const crewName = c => (c ? fill(c.name) : 'The Dude');
const TALKERS = CREW.filter(c => c.id !== DUDE_ID && Array.isArray(c.lines) && c.lines.length);

function shuffled(list) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const loadJson = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) || 'null') || fallback; } catch (e) { return fallback; } };
const saveJson = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked: the next launch reshuffles */ } };

// Who talks next: every crew member with lines once and the Dude twice, shuffled, so the crew does most of the
// talking. Nobody talks twice in a row, and the deal is saved between launches, like the lines.
const SPEAKERS_KEY = UI_KEY + ':speakers';
function nextSpeaker() {
  const ids = TALKERS.map(c => c.id).concat(DUDE_ID, DUDE_ID);
  let deck = loadJson(SPEAKERS_KEY, null);
  const fits = deck && Array.isArray(deck.order) && deck.order.length === ids.length && deck.order.every(id => ids.includes(id));
  if (!fits || deck.pos >= deck.order.length) {
    const last = deck && Array.isArray(deck.order) ? deck.order[deck.order.length - 1] : '';
    const order = shuffled(ids);
    for (let i = 0; i < order.length; i++) {
      const before = i ? order[i - 1] : last;
      if (order[i] !== before) continue;
      const j = order.findIndex((id, k) => k > i && id !== before && (i + 1 >= order.length || k !== i + 1 || id !== order[i + 1]));
      if (j > i) [order[i], order[j]] = [order[j], order[i]];
    }
    deck = { order, pos: 0 };
  }
  const id = deck.order[deck.pos];
  deck.pos += 1;
  saveJson(SPEAKERS_KEY, deck);
  return id;
}

// A crew member's next line: each one's own shuffled deck, so she hears all of them before any repeats.
const CREW_LINES_KEY = UI_KEY + ':crew-lines';
function crewLine(c) {
  const decks = loadJson(CREW_LINES_KEY, {});
  let d = decks[c.id];
  if (!d || d.n !== c.lines.length || !Array.isArray(d.order) || d.pos >= d.order.length) {
    const last = d && Array.isArray(d.order) ? d.order[d.order.length - 1] : -1;
    const order = shuffled(c.lines.map((_, i) => i));
    if (order.length > 1 && order[0] === last) [order[0], order[1]] = [order[1], order[0]];
    d = { n: c.lines.length, order, pos: 0 };
  }
  const index = d.order[d.pos];
  d.pos += 1;
  decks[c.id] = d;
  saveJson(CREW_LINES_KEY, decks);
  return { text: c.lines[index] || c.lines[0], title: '', who: c.id };
}

function nextLine() {
  const who = TALKERS.length ? nextSpeaker() : DUDE_ID;
  const c = who === DUDE_ID ? null : crewById(who);
  return c ? crewLine(c) : (Math.random() < 0.3 && shelfJoke()) || nextDeckLine();
}

// A fresh line every time the app opens or comes back after a while.
export function newDudeLine() {
  state.dudeLine = nextLine();
  state.dudePs = psLine();
}

// A crew member's picture: their photo or drawing (face), else their drawing in docs/pets.js (art).
export function faceHtml(c, cls) {
  const more = cls ? ' ' + cls : '';
  const art = !c.face && c.art && window.BookPets && window.BookPets.art[c.art];
  if (art) return '<span class="face art critter-' + esc(c.art) + more + '" aria-hidden="true">' + art + '</span>';
  if (!c.face) return '';
  return '<span class="face' + (/\.webp$/.test(c.face) ? ' contain' : '') + more + '" aria-hidden="true"><img src="' + esc(c.face) + '" alt="" width="64" height="64" loading="lazy"></span>';
}

export function dudeHtml() {
  if (!state.dudeLine) newDudeLine();
  const line = state.dudeLine;
  const who = line.who && line.who !== DUDE_ID ? crewById(line.who) : null;
  const text = fill(line.text);
  const b = bookByTitle(line.title);
  const ps = state.dudePs && typeof state.dudePs === 'object' ? state.dudePs : null;
  const signer = ps && crewById(ps.who);
  return '<section class="dude" aria-label="The Reading Room crew">' +
    '<button type="button" class="dude-avatar" data-act="story" aria-label="Meet the crew"><img src="img/dude-face.jpg" alt="" width="60" height="60"></button>' +
    '<div class="bubble" aria-live="polite"><span class="who">' + (who ? faceHtml(who, 'tiny') : '') + esc(crewName(who)) + ' says</span>' +
      '<button type="button" class="line" data-act="next-saying" title="Tap for another">' + esc(text) + '</button>' +
      (b ? '<button type="button" class="bubble-link" data-act="open" data-id="' + esc(b.book_id) + '">' + icon('book') + esc(b.title) + '</button>' : '') +
      (ps ? '<p class="ps">P.S. from <b>' + esc(crewName(signer)) + '</b>: ' + esc(ps.text) + '</p>' : '') + aiButtonsHtml() +
    '</div></section>';
}

export function refreshBubble(pop) {
  const old = $('.dude', main);
  if (!old) return;
  old.outerHTML = dudeHtml();
  if (pop) { const line = $('.dude .line', main); if (line) line.classList.add('pop'); }
}

// Story text is escaped first; **double asterisks** then mark the Dude's vocabulary words in bold.
const rich = t => esc(fill(t)).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
function sectionHtml(sec) {
  let html = sec.heading ? '<h2>' + esc(fill(sec.heading)) + '</h2>' : '';
  if (sec.paragraphs) html += sec.paragraphs.map(p => '<p>' + rich(p) + '</p>').join('');
  if (sec.chips) html += '<ul class="careers">' + sec.chips.map(c => '<li>' + esc(fill(c)) + '</li>').join('') + '</ul>';
  if (sec.words) html += '<ul class="careers words">' + sec.words.map(w => '<li>' + esc(fill(w)) + '</li>').join('') + '</ul>';
  if (sec.more) html += sec.more.map(p => '<p>' + rich(p) + '</p>').join('');
  if (sec.list) {
    const tag = sec.ordered ? 'ol' : 'ul';
    html += '<' + tag + ' class="rules">' + sec.list.map(li => '<li>' + rich(li) + '</li>').join('') + '</' + tag + '>';
  }
  return '<section>' + html + '</section>';
}
function storyHtml() {
  const crew = CREW.map(c => '<li>' + faceHtml(c) + '<div><b>' + esc(crewName(c) + (c.title ? ', ' + c.title : '')) + '</b>' +
    (c.about ? '<span class="txt">' + rich(c.about) + '</span>' : '') + '</div></li>').join('');
  const rules = DUDE.rules.length ? sectionHtml({ heading: 'The Rules of the Reading Room', ordered: true, list: DUDE.rules }) : '';
  return sheetBar('Meet the crew') + '<div class="sheet-body story">' +
    '<figure class="story-figure"><img src="img/dude.jpg" width="642" height="723" alt="The Dude in a bathrobe and sunglasses, holding a carton of milk"></figure>' +
    '<div class="story-title"><h1>Meet the crew</h1><p>The friends who run the Reading Room</p></div>' +
    '<div class="story-body">' +
      storySectionHtml() +
      '<section class="crew-intro">' + (DUDE.crewIntro ? '<p>' + rich(DUDE.crewIntro) + '</p>' : '') + '<ul class="crew">' + crew + '</ul></section>' +
      rules +
      '<details class="long-story"><summary>The Dude’s whole story</summary>' + DUDE.story.map(sectionHtml).join('') +
        '<p class="signoff">' + esc(fill(DUDE.signoff)) + '</p></details>' +
    '</div>' +
    '<div class="row-actions"><button type="button" class="btn primary" data-act="close-sheet">Let’s read</button></div></div>';
}

export function openStory() {
  state.openId = null;
  sheet.innerHTML = storyHtml();
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
  if (!state.settings.storySeen) saveSetting('storySeen', true);
}

export const actions = {
  story: () => openStory(),
  'next-saying': () => {
    state.dudeLine = nextLine();
    refreshBubble(true);
  }
};
