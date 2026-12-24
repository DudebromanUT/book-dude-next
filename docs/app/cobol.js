/* COBOL: its own screen, opened from the Play tab, an IBM 3270 mainframe terminal with a main menu: 1 the chat with Claude (through the Google
 * script, scripts/school-email), 2 the Library of knowledge articles (library.js), and 3 the tests on them.
 *
 * The chat is built to feel like a machine, not a person: answers appear whole (no "typing" bubble, no pauses), there
 * is no voice, and nothing rewards coming back or chatting longer. A line that never scrolls away says it's an AI and
 * that Mom and Dad can read the chats, a soft timer suggests a break, and a small yellow "Talk to a grown-up" button is
 * always there, so asking for help never depends on typing the right words. Her lines say HUMAN>, and her name never
 * goes to the script. The conversation stays on screen until the app closes (a game or an update in between doesn't
 * end it: place.js keeps it for the visit); the script keeps the log.
 *
 * Each test is multiple choice (80% to pass, points once), then one think-about-it question with no right answer: she
 * types a short answer, COBOL responds to it through the script (or later, when COBOL is closed), and answering earns
 * 1 bonus point once.
 *
 * A series (articles titled "The Cold War, Part I: …") is one line in the Library and in Tests, with a cell lit for each part
 * she has passed, and opens a screen of its own with the parts in order. An article, a test and its result fill the screen,
 * so only the words scroll, and an article opens where she left off.
 *
 * The function keys along the bottom work like a real mainframe's: PF1 LIBRARY opens the Library, PF3 EXIT goes back
 * one step (to the main menu, and from the menu to Explore), and PF5 SOUND turns the beeps on or off. The tab is always
 * there: the Library and the tests work without the script, and when the chat can't take messages (not switched on,
 * after hours, or done for the day), it says why. */

import { UI_KEY, $, $$, esc, today } from './util.js';
import { state, save, saveSetting } from './state.js';
import { main, closeSheet, toast, celebrate, showBox } from './page.js';
import { greeting } from './cards.js';
import { goTab } from './tabs.js';
import { rewardPoints, pointsNews } from './money.js';
import { post, chatOn, mine, sendReport } from './dude-ai.js';
import { linkOk, syncSchool } from './school.js';
import { ARTICLES, RETIRED } from './library.js';
import { noteScreen, noteQuiz } from './usage.js';
import { activeKid } from './cloud.js';
import { gameAfter } from './games.js';

// ---------------------------------------------------------------------------------------------------------------------
// The Library and its tests (the articles are in library.js).

const BY_ARTICLE = new Map(ARTICLES.map(a => [a.id, a]));
const TESTED = ARTICLES.filter(a => a.test);
const examId = a => 'exam:' + a.id;
const thinkId = a => 'exam:' + a.id + ':think';
const earned = id => !!(state.records[id] && state.records[id].earnedPoints !== null);
const lines = v => (Array.isArray(v) ? v : v ? [v] : []);
const MIN_THINK = 20;                    // Letters for a think-about-it answer to earn its bonus point.
const THINK_KEY = 'thinkReplies';        // Setting: COBOL's reply to each think-about-it answer, by article id.
const reply = a => (state.settings[THINK_KEY] || {})[a.id] || '';

// A series is two or more articles whose titles run "The Cold War, Part I: …", "The Cold War, Part II: …". It is known by its
// name, and takes one line in the Library and in Tests, where its first part would be.
const PART = /^(.+), Part ([IVXLC]+): (.+)$/;
const SERIES = new Map();                // Its name, to its parts in order: [{ a: the article, n: 'IV', title: 'The Arms Race' }].
for (const a of ARTICLES) {
  const [, name, n, title] = PART.exec(a.title) || [];
  if (name) SERIES.set(name, (SERIES.get(name) || []).concat({ a, n, title }));
}
for (const [name, parts] of SERIES) if (parts.length < 2) SERIES.delete(name);
const seriesOf = a => { const m = PART.exec(a.title); return m && SERIES.has(m[1]) ? m[1] : ''; };
// What to read after this part: the next one she hasn't passed, then any she skipped. None once she has passed them all.
function nextPart(a) {
  const parts = SERIES.get(seriesOf(a)) || [];
  const at = parts.findIndex(p => p.a === a);
  return parts.slice(at + 1).concat(parts.slice(0, at)).find(p => !done(p.a)) || null;
}

// ---------------------------------------------------------------------------------------------------------------------
// The terminal: which screen is up. It starts on the main menu and keeps its place while she visits other tabs, and
// when the app loads again in the same visit (place.js).

let screen = 'menu';                     // menu, chat, library, series, article, tests, test, result or grownup
let current = null;                      // The article being read or tested.
let series = '';                         // The series whose parts are listed, by name.
let seriesFrom = 'library';              // Where its list was opened: from the Library its parts open to read, from Tests to test.
let testFrom = 'tests';                  // Where PF3 goes from a test and its result: the Tests list, a series or the article.
let readFrom = null;                     // The test result (as it was) that PF3 goes back to from a section she is rereading.
let opening = null;                      // How the next article opens: at a section (its number), at the 'top', or 'back' from its test.
let thinking = false;                    // Waiting for COBOL's reply to a think-about-it answer.
let menuError = '';                      // Shown under the menu after an option that isn't 1, 2 or 3.
let sending = false;
let breakTimer = 0;
let order = [];                          // This try's shuffled choices: for each question, its choices' indexes.
let result = null;                       // The last test: { right, missed: [question indexes], earned, already }
let before = 'menu';                     // The screen under the grown-up panel.
let draft = '';                          // Words from Ask COBOL waiting in the chat box, for her to change or send.
let held = null;                         // Her place on the screen while it isn't drawn: see holdCobol().

const BREAKS = [15, 30, 45];             // Minutes at the terminal before it suggests a break.
const SOUND_KEY = UI_KEY + ':terminal-sound';
const CHAT_TROUBLE = {
  off: 'COBOL IS SWITCHED OFF RIGHT NOW.',
  limit: 'DAILY LIMIT REACHED. COBOL IS DONE FOR TODAY. A REAL BOOK IS STILL OPEN FOR BUSINESS.',
  long: 'INPUT TOO LONG. 400 LETTERS AT MOST. TRY IT SHORTER.',
  net: 'NO CONNECTION TO THE MAINFRAME. CHECK THE INTERNET AND TRY AGAIN.',
  busy: 'SYSTEM ERROR (ABEND S0C7). COBOL TRIPPED OVER ITS OWN DATA. TRY AGAIN IN A MINUTE.'
};
export const hoursText = h => {
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(h || '') || [0, 7, 21];
  const t = n => { n = Number(n) % 24; return (n % 12 || 12) + (n < 12 ? ' a.m.' : ' p.m.'); };
  return t(m[1]) + ' to ' + t(m[2]);
};

// Retro beeps, made on the spot (no sound files): a key click when she sends, a two-note chirp when the answer lands.
// PF5 turns them off; the choice is remembered on this device.
let audio = null;
const soundOn = () => { try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) { return true; } };
function beep(notes) {
  if (!soundOn() || !window.AudioContext) return;
  try {
    audio = audio || new window.AudioContext();
    let t = audio.currentTime;
    for (const [freq, ms] of notes) {
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.04, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + ms / 1000);
      t += ms / 1000;
    }
  } catch (e) { /* no sound; nothing else changes */ }
}

const pf5Label = () => 'PF5 SOUND ' + (soundOn() ? 'ON' : 'OFF');
const NAMES = { menu: 'MAIN MENU', chat: 'CHAT', library: 'LIBRARY', article: 'LIBRARY', tests: 'TESTS', test: 'TEST', result: 'TEST RESULT' };
const FULL = ['article', 'test', 'result'];   // These fill the screen, and only the words in them scroll.
const AI_LINE = '<p class="t-status">This is an AI. Mom and Dad can read these chats.</p>';

// Whether the chat is open by the clock. The script sends its hours with everything else, and checks them again on
// every message; the clock here keeps the screen right when the app has been open a long time.
function openNow(c) {
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(c.hours || '');
  if (!m) return c.open !== false;
  const hour = new Date().getHours();
  return hour >= Number(m[1]) && hour < Number(m[2]);
}
const chatInfo = () => (state.ai && state.ai.chat) || {};
const hourName = n => { n = Number(n) % 24; return (n % 12 || 12) + (n < 12 ? ' A.M.' : ' P.M.'); };

// Whether this device can reach the script: 'setup' (no school link on this device), 'checking' (no answer yet),
// 'net' (the last try failed and there's no earlier answer), or '' (it has an answer).
function reach() {
  if (!linkOk(state.settings.schoolLink)) return 'setup';
  if (state.ai) return '';
  return state.schoolError && !state.schoolChecking ? 'net' : 'checking';
}

// Opening COBOL asks the script again: always when there's no good answer yet, otherwise at most once a minute.
function recheck() {
  if (reach() === 'setup' || state.schoolChecking) return;
  if (state.ai && !state.schoolError && Date.now() - (state.schoolCheckedAt || 0) < 60000) return;
  syncSchool(true);
}

// Why the chat can't take a message right now, or '' when it can.
function chatClosed() {
  const c = chatInfo();
  const r = reach();
  if (r === 'setup') return 'COBOL IS NOT SET UP ON THIS DEVICE YET. A GROWN-UP ADDS THE SCHOOL QUIZ LINK IN SETTINGS.';
  if (r === 'checking') return 'CONNECTING TO THE MAINFRAME...';
  if (r === 'net') return CHAT_TROUBLE.net;
  if (!chatOn()) return CHAT_TROUBLE.off;
  if (!openNow(c)) return 'COBOL IS OFF RIGHT NOW. IT RUNS FROM ' + hoursText(c.hours).toUpperCase() + '.';
  if (c.left === 0) return CHAT_TROUBLE.limit;
  return '';
}

// The chat's line on the menu: not set up here, connecting, no connection, switched off, closed until when, done
// for today, or open until when.
function chatStatus() {
  const c = chatInfo();
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(c.hours || '') || [0, 7, 21];
  const r = reach();
  if (r) return { setup: 'NOT SET UP ON THIS DEVICE', checking: 'CONNECTING...', net: 'NO CONNECTION' }[r];
  if (!chatOn()) return 'SWITCHED OFF';
  if (!openNow(c)) return 'CLOSED UNTIL ' + hourName(m[1]);
  if (c.left === 0) return 'DONE FOR TODAY';
  return 'OPEN UNTIL ' + hourName(m[2]);
}

// The 3270 frame around every screen: the title line, the screen itself, the function keys, and the status line.
function frame(body) {
  return '<div class="crt"><div class="crt-screen">' +
      '<p class="t-head"><span>COBOL</span><span>BOOK DUDE MAINFRAME</span><span class="t-where">' + NAMES[screen === 'series' ? seriesFrom : screen] + '</span></p>' +
      body +
      '<nav class="t-pf" aria-label="Function keys">' +
        '<button type="button" data-act="cobol-pf1">PF1 LIBRARY</button>' +
        '<button type="button" data-act="cobol-pf3">PF3 EXIT</button>' +
        '<button type="button" data-act="cobol-pf5" aria-pressed="' + soundOn() + '">' + pf5Label() + '</button></nav>' +
      '<p class="t-oia" aria-hidden="true"><span>' + (sending ? 'X SYSTEM' : 'READY') + '</span><span>COBOL 1959</span></p>' +
    '</div></div>';
}

// One line of a menu: what tapping it does, its number, its name, and what there is to know about it.
const optionHtml = (attrs, n, name, desc, kind, more) => '<li><button type="button" class="t-opt' + (kind || '') + '" ' + attrs + '><span class="t-num">' + n + '</span>' +
  '<span class="t-name">' + name + '</span>' + (desc ? '<span class="t-desc">' + desc + '</span>' : '') + (more || '') + '</button></li>';
const tap = (act, id) => 'data-act="' + act + '" data-id="' + esc(id) + '"';

function menuBody() {
  const option = (n, name, desc) => optionHtml('data-act="cobol-option" data-option="' + n + '"', n, name, desc);
  return AI_LINE + '<p class="t-menu-title">SELECT AN OPTION, HUMAN.</p>' +
    '<ol class="t-menu">' + option(1, 'CHAT WITH COBOL', chatStatus()) + option(2, 'LIBRARY', ARTICLES.length + ' ARTICLES TO READ') +
      option(3, 'TESTS', testsStatus()) + '</ol>' +
    (menuError ? '<p class="t-line t-note" role="alert">' + menuError + '</p>' : '') +
    '<form data-form="cobol-option" class="t-prompt" autocomplete="off"><label for="cobol-option" class="t-who">OPTION ===&gt;</label>' +
    '<input id="cobol-option" type="text" inputmode="numeric" maxlength="2" enterkeyhint="go" aria-label="Option number">' +
    '<button type="submit" class="t-key">ENTER</button></form>';
}

function chatBody() {
  const lines = [{ role: 'note', text: 'BOOK DUDE MAINFRAME. COBOL ONLINE SINCE 1959.' },
    { role: 'assistant', text: 'GREETINGS, HUMAN. COBOL IS READY. Ask me about books, words, science, history, or anything you are curious about.' }].concat(state.chat);
  const who = { user: 'HUMAN', assistant: 'COBOL' };
  const log = lines.map(m => '<p class="t-line ' + (m.role === 'user' ? 't-me' : m.role === 'note' ? 't-note' : 't-cobol') + '">' +
    (who[m.role] ? '<span class="t-who">' + who[m.role] + '&gt;</span> ' : '') + esc(m.text) + '</p>').join('');
  const minutes = state.chatSince ? Math.floor((Date.now() - state.chatSince) / 60000) : 0;
  const pause = state.breakShown ? '<div class="t-break" role="status"><p>*** SYSTEM NOTICE: ' + minutes + ' MINUTES AT THE TERMINAL. RECOMMENDED: A BREAK. ' +
    'YOUR EYES, MAPLE AND A GOOD BOOK WOULD ALL LIKE A TURN. ***</p><button type="button" class="t-key" data-act="cobol-break">OK, BREAK</button></div>' : '';
  const closed = chatClosed();
  const prompt = closed ? '<p class="t-line t-note">' + esc(closed) + '</p>' :
    '<form data-form="cobol-chat" class="t-prompt" autocomplete="off"><label for="chat-input" class="t-who">HUMAN&gt;</label>' +
    '<input id="chat-input" type="text" maxlength="400" enterkeyhint="send" spellcheck="true" aria-label="Message to COBOL"' + (draft ? ' value="' + esc(draft) + '"' : '') + (sending ? ' disabled' : '') + '>' +
    '<button type="submit" class="t-key"' + (sending ? ' disabled' : '') + '>ENTER</button></form>';
  return AI_LINE +
    '<div class="t-log" role="log" aria-live="polite">' + log + (sending ? '<p class="t-line t-note t-wait">WORKING<span class="t-cursor"></span></p>' : '') + '</div>' +
    pause + prompt;
}

// Points still up for grabs across these tests, for the menu and a series' line.
function testsStatus(list = TESTED) {
  const left = list.reduce((n, a) => n + (earned(examId(a)) ? 0 : a.test.points) + (earned(thinkId(a)) ? 0 : 1), 0);
  return left ? left + ' POINTS UP FOR GRABS' : 'ALL POINTS EARNED';
}
const pointsLine = a => a.test.points + ' POINTS' + (earned(thinkId(a)) ? '' : ', +1 BONUS');
const testLine = a => 'PASS ' + a.test.pass + ' OF ' + a.test.outOf + ' (80%): ' + a.test.points + ' POINTS, +1 BONUS';
const testState = a => [earned(examId(a)) ? 'PASSED' : '', earned(thinkId(a)) ? 'BONUS EARNED' : ''].filter(Boolean).join(' · ');

// A test she has passed is done: it moves to the end of the Library and Tests lists, in amber, so what's left comes
// first. If its bonus question is still unanswered, it says so. An article marked alwaysDone (COBOL's history file)
// sits with the done ones too.
const done = a => !!a.alwaysDone || (!!a.test && earned(examId(a)));
const doneLine = a => (a.test ? '✓ PASSED · ' + (earned(thinkId(a)) ? 'BONUS EARNED' : 'BONUS POINT STILL WAITING') : '✓ READING ONLY');
// A whole series is done when every part is. Its line says how many are, and its cells show the same.
const partsLeft = name => SERIES.get(name).filter(p => !done(p.a));
const cellsHtml = (name, fresh) => '<span class="t-cells" aria-hidden="true">' +
  SERIES.get(name).map(p => '<i' + (done(p.a) ? ' class="lit' + (p.a === fresh ? ' fresh' : '') + '"' : '') + '></i>').join('') + '</span>';
function seriesLine(name, tests) {
  const parts = SERIES.get(name), left = partsLeft(name), passed = parts.length - left.length;
  const bonus = parts.filter(p => !earned(thinkId(p.a))).length;
  if (!left.length) return '✓ ALL ' + parts.length + ' PASSED · ' + (bonus ? bonus + ' BONUS POINT' + (bonus > 1 ? 'S' : '') + ' STILL WAITING' : 'EVERY BONUS EARNED');
  return (passed ? passed + ' OF ' + parts.length + ' PASSED' : parts.length + (tests ? ' TESTS' : ' PARTS')) +
    (tests ? ' · ' + testsStatus(parts.map(p => p.a)) : passed ? ' · NEXT: PART ' + left[0].n : '');
}
function menuList(list, act, desc) {
  const all = [...new Set(list.map(a => seriesOf(a) || a))];           // An article, or its series' name the first time one of its parts comes up.
  const isDone = x => (SERIES.has(x) ? !partsLeft(x).length : done(x));
  const rest = all.filter(x => !isDone(x)), finished = all.filter(isDone);
  const item = (x, i) => (SERIES.has(x)
    ? optionHtml(tap('cobol-series', x), i + 1, esc(x.toUpperCase()), seriesLine(x, act === 'cobol-test'), isDone(x) ? ' t-done' : '', cellsHtml(x))
    : optionHtml(tap(act, x.id), i + 1, esc(x.title.toUpperCase()), done(x) ? doneLine(x) : desc(x), done(x) ? ' t-done' : ''));
  return '<ol class="t-menu">' + rest.map(item).join('') +
    (finished.length ? '<li class="t-divider" aria-hidden="true">DONE: ' + finished.length + '</li>' + finished.map((x, i) => item(x, rest.length + i)).join('') : '') + '</ol>';
}

// How far she has read an article she hasn't passed, or '' when she is still on its first page.
function readLine(a) {
  const at = placeIn(a);
  return !at || (at.page < 2 && !at.end) ? '' : at.end ? (a.test ? 'READ. THE TEST IS NEXT' : 'READ') : 'YOU ARE ON PAGE ' + at.page + ' OF ' + at.of;
}

function libraryBody() {
  return '<p class="t-menu-title">THE LIBRARY. SELECT AN ARTICLE, HUMAN.</p>' +
    menuList(ARTICLES, 'cobol-read', a => [readLine(a) || (a.test ? 'HAS A TEST' : 'READING ONLY'), testState(a)].filter(Boolean).join(' · '));
}

// A series' parts, always in order. The first one she hasn't passed is marked as the one to do next.
function seriesBody() {
  const parts = SERIES.get(series), tests = seriesFrom === 'tests', left = partsLeft(series), passed = parts.length - left.length;
  const item = p => {
    const next = p === left[0];
    const about = (tests ? [next ? 'TAKE THIS ONE NEXT' : '', testState(p.a), pointsLine(p.a)]
      : [readLine(p.a) || (!next ? '' : passed ? 'READ THIS ONE NEXT' : 'START HERE'), testState(p.a)]).filter(Boolean);
    return optionHtml(tap(tests ? 'cobol-test' : 'cobol-read', p.a.id), '<span class="visually-hidden">Part </span>' + p.n, esc(p.title.toUpperCase()),
      done(p.a) ? doneLine(p.a) : about.join(' · ') + (next ? '<span class="t-cursor"></span>' : ''), done(p.a) ? ' t-done' : next ? ' t-next' : '');
  };
  return '<p class="t-menu-title">' + esc(series.toUpperCase()) + '</p><p>' + parts.length + (tests ? ' TESTS. READ EACH PART FIRST.' : ' PARTS, BEST READ IN ORDER.') +
    (passed ? ' ' + (left.length ? passed : 'ALL') + ' PASSED.' : '') + '</p><ol class="t-menu t-parts">' + parts.map(item).join('') + '</ol>';
}

// A section's map or image (library.js) is a file in docs/maps or docs/pictures, saved for offline use. Its button opens it
// bigger, and a test question that starts with `asks` gets a button that opens all of the article's over the test.
const FIGURES = {
  map: { dir: 'maps/', name: 'map', asks: /^look at the maps?\b/i },
  image: { dir: 'pictures/', name: 'picture', asks: /^look at the pictures?\b/i }
};
const figuresOf = (a, kind) => a.sections.map(f => f[kind]).filter(Boolean);
const figureImg = (kind, m) => '<img src="' + FIGURES[kind].dir + esc(m.file) + '" alt="' + esc(m.alt) + '">';
const figureText = m => '<figcaption>' + esc(m.caption) + (m.credit ? '<small>' + esc(m.credit) + '</small>' : '') + '</figcaption>';
const figureHtml = (a, kind, m) => (!m ? '' : '<figure class="t-figure t-' + kind + '"><button type="button" data-act="cobol-figure" data-kind="' + kind + '" data-n="' + figuresOf(a, kind).indexOf(m) + '">' +
  figureImg(kind, m) + '<span class="visually-hidden">Make the ' + FIGURES[kind].name + ' bigger</span></button>' + figureText(m) + '</figure>');

// The button on a test question that asks about the article's maps or pictures: it opens them all, the one in that question's
// section first.
function figureKey(a, q) {
  const kind = Object.keys(FIGURES).find(k => FIGURES[k].asks.test(q.q));
  const all = kind ? figuresOf(a, kind) : [];
  const first = Math.max(0, all.indexOf((a.sections.find(f => f.title === q.ref) || {})[kind]));
  return all.length ? '<button type="button" class="t-key t-figure-key" data-act="cobol-figure" data-kind="' + kind + '" data-first="' + first + '">OPEN THE ' + FIGURES[kind].name.toUpperCase() + (all.length > 1 ? 'S' : '') + '</button>' : '';
}

// The big view: the one she tapped, or all of the article's. Tapping one there zooms in on that spot, and again zooms back out.
function showFigures(kind, list) {
  const name = FIGURES[kind].name;
  showBox(name[0].toUpperCase() + name.slice(1) + (list.length > 1 ? 's' : ''), '<div class="figure-view"><p class="figure-hint">Tap a ' + name + ' to zoom in. Tap it again to zoom out.</p>' +
    list.map(m => '<figure><div class="figure-pan t-' + kind + '"><button type="button" data-act="cobol-zoom" aria-pressed="false">' +
      figureImg(kind, m) + '<span class="visually-hidden">Zoom in</span></button></div>' + figureText(m) + '</figure>').join('') + '</div>');
}

function zoomFigure(el, e) {
  const pan = el.parentNode, was = el.getBoundingClientRect();
  // From the keyboard there is no spot, so it zooms in on the middle.
  const spot = e && e.detail ? [(e.clientX - was.left) / was.width, (e.clientY - was.top) / was.height] : [0.5, 0.5];
  const on = !pan.classList.contains('zoomed');
  pan.classList.toggle('zoomed', on);
  el.setAttribute('aria-pressed', String(on));
  pan.scrollLeft = on ? el.offsetWidth * spot[0] - pan.clientWidth / 2 : 0;
  pan.scrollTop = on ? el.offsetHeight * spot[1] - pan.clientHeight / 2 : 0;
}

/** A map or picture that can't load (offline before it was saved): why, and what it shows, in its place (events.js). */
export function figureGone(img) {
  const button = img.closest('.t-figure button, .figure-pan button');
  if (!button) return;
  const kind = img.closest('.t-image') ? 'PICTURE' : 'MAP';
  button.outerHTML = '<p class="t-gone">THIS ' + kind + ' IS NOT SAVED ON THIS DEVICE YET. IT NEEDS THE INTERNET ONCE. IT SHOWS: ' + esc(img.alt) + '</p>';
}

// ---------------------------------------------------------------------------------------------------------------------
// Her place in the words: the heading, paragraph, picture or question at the top of the window, and how far into it the
// window starts. That holds while pictures load, and when the words wrap differently (the iPad turned sideways, bigger text).

const blocksOf = body => $$(':scope > :not(.t-filesec):not(form), .t-filesec > *, form > *', body);

// Where she is, or null at the very top.
function placeOf(body) {
  if (!body || body.scrollTop < 4) return null;
  const top = body.getBoundingClientRect().top, blocks = blocksOf(body);
  const b = blocks.findIndex(el => { const r = el.getBoundingClientRect(); return r.height && r.bottom > top + 1; });
  if (b < 0) return null;
  const r = blocks[b].getBoundingClientRect();
  return { b, f: (top - r.top) / r.height };
}
const okPlace = p => !!p && Number.isInteger(p.b) && p.b >= 0 && Number.isFinite(p.f) && Math.abs(p.f) < 10;

function toPlace(body, at) {
  const el = blocksOf(body)[at.b];
  if (!el) return;
  const r = el.getBoundingClientRect(), by = r.top - body.getBoundingClientRect().top + r.height * at.f;
  if (Math.abs(by) >= 1) body.scrollTop += by;
}

// Which windowful she is on, of how many.
function pageOf(body) {
  const of = Math.max(1, Math.ceil((body.scrollHeight - 8) / body.clientHeight));
  const end = body.scrollTop + body.clientHeight >= body.scrollHeight - 4;
  return { page: end ? of : Math.min(of, 1 + Math.floor((body.scrollTop + 4) / body.clientHeight)), of, end };
}

// Where she is in each article she has started, kept on this device for the reader whose books are showing, until she passes
// its test. The lists say which page that is.
const placesKey = () => UI_KEY + ':reading:' + (activeKid() || 'device');
function places() {
  try {
    const p = JSON.parse(localStorage.getItem(placesKey()) || '{}');
    return p && typeof p === 'object' && !Array.isArray(p) ? p : {};
  } catch (e) { return {}; }
}
function placeIn(a) {
  const p = places()[a.id];
  return okPlace(p) && Number.isInteger(p.page) && Number.isInteger(p.of) ? p : null;
}
function savePlace(a, at) {
  const all = places();
  if (at) all[a.id] = at; else delete all[a.id];
  try { localStorage.setItem(placesKey(), JSON.stringify(all)); } catch (e) { /* storage blocked: it opens at the top next time */ }
}

// Fits things to the window: each map and picture is as big as it can be with its whole caption under it, and a message that
// pops up (the toast) goes above the keys, not over them.
function fit(body) {
  const figs = $$('.t-figure', body).map(f => [f, $('figcaption', f).offsetHeight]);
  for (const [f, caption] of figs) f.style.setProperty('--room', Math.max(150, body.clientHeight - caption - 24) + 'px');
  document.documentElement.style.setProperty('--under-words', Math.round(window.innerHeight - body.getBoundingClientRect().bottom) + 'px');
}

// Looks after the window she is in, starting at her place `at` (null: the top). The same words stay at the top while pictures
// load and when the window changes size (the iPad turned sideways, the screen-time clock coming on), until she scrolls. In an
// article it says which page she is on, lights up the test's key at the end, and saves her place.
function watch(body, at) {
  const a = screen === 'article' ? current : null;
  const size = () => body.clientWidth + ' ' + body.clientHeight;
  let was = size(), ours = null, moved = false, busy = false, later = 0;   // ours: how far down this put her, until she scrolls.
  const paint = () => {
    if (!a) return;
    const p = pageOf(body);
    $('.t-where', body.parentNode).textContent = 'PAGE ' + p.page + ' OF ' + p.of;
    // Until its pictures have loaded an article is shorter, so its end isn't the end yet.
    if ($$('.t-figure img', body).some(m => !m.complete)) return;
    if (p.end && a.test && !earned(examId(a))) $('.t-actions [data-act="cobol-test"]', body.parentNode).classList.add('t-go');
    if (!moved) return;
    clearTimeout(later);
    later = setTimeout(() => savePlace(a, at && { ...at, ...p }), 250);
  };
  const keep = () => {
    if (at) { toPlace(body, at); ours = body.scrollTop; }
    paint();
  };
  body.addEventListener('scroll', () => {
    if (busy) return;
    busy = true;
    requestAnimationFrame(() => {
      busy = false;
      // Mid-turn, the words have moved but she hasn't: the resize puts her back first.
      if (!body.isConnected || size() !== was) return;
      if (ours === null || Math.abs(body.scrollTop - ours) >= 1) { at = placeOf(body); ours = null; moved = true; }
      paint();
    });
  }, { passive: true });
  for (const e of ['load', 'error']) body.addEventListener(e, keep, true);
  new window.ResizeObserver((_, seen) => {
    if (!body.isConnected) { seen.disconnect(); return; }
    if (size() === was) return;
    was = size();
    fit(body);
    keep();
  }).observe(body);
  keep();
}

// Where an article opens: the section she tapped on a test's reread list, where she was when she went to its test, where she
// left off last time, or the top (null). One she had read to the end starts again from the top.
function openAt(body) {
  const how = opening, at = placeIn(current);
  const heading = Number.isInteger(how) && $$('.t-filesec > h3', body)[how];
  opening = null;
  if (heading) return { b: blocksOf(body).indexOf(heading), f: 0 };
  if (!at || how === 'top' || (how !== 'back' && (at.page < 2 || at.end))) return null;
  if (how !== 'back') toast('Back where you left off.');
  return at;
}

// One of the keys under the window. The one to press next is lit up.
const keyHtml = (act, id, label, main) => '<button type="button" class="t-key' + (main ? ' t-go' : '') + '" ' + tap(act, id) + '>' + label + '</button>';

function articleBody() {
  const a = current;
  const cobol = a.voice === 'cobol';
  const p = t => '<p>' + esc(t) + '</p>';
  const secs = a.sections.map((f, n) => '<section class="t-filesec"><h3>' + (cobol ? 'FILE ' + n + ': ' : '') + esc(f.title) + '</h3>' +
    (f.code ? '<pre class="t-code">' + esc(f.code.join('\n')) + '</pre>' : '') + f.text.map(p).join('') +
    (f.keys ? '<dl class="t-keys">' + f.keys.map(([k, v]) => '<dt>' + esc(k) + '</dt><dd>' + esc(v) + '</dd>').join('') + '</dl>' : '') +
    (f.more || []).map(p).join('') + Object.keys(f).filter(k => FIGURES[k]).map(k => figureHtml(a, k, f[k])).join('') + '</section>').join('');
  // Under the words: the test, lit up once she has read to the end, or the next part of the series once she has passed it.
  const t = a.test, passed = t && earned(examId(a)), bonus = t && earned(thinkId(a)), next = passed && nextPart(a);
  const test = !t ? '' : '<div class="t-actions">' + (next ? keyHtml('cobol-read', next.a.id, 'READ PART ' + next.n, true) : '') +
    keyHtml('cobol-test', a.id, !passed ? 'TAKE THE TEST' : bonus ? 'RETAKE THE TEST' : 'BONUS QUESTION', !passed && (placeIn(a) || {}).end) +
    '<p>' + (passed ? '<span>✓ PASSED.</span> <span>' + t.points + ' POINTS EARNED.</span>' : '<span>' + t.outOf + ' QUESTIONS.</span> <span>' + pointsLine(a) + '.</span>') + '</p></div>';
  return '<div class="t-body t-file' + (cobol ? '' : ' t-plain') + '" role="region" tabindex="0" aria-label="' + esc(a.title) + '">' +
    (cobol ? '' : '<h2 class="t-title">' + esc(a.title) + '</h2>') + lines(a.intro).map(p).join('') + secs + lines(a.closing).map(p).join('') + '</div>' + test;
}

function testsBody() {
  return '<p class="t-menu-title">TESTS. EACH ONE EARNS ITS POINTS ONCE.</p>' + menuList(TESTED, 'cobol-test', a => testState(a) || testLine(a)) +
    '<p class="t-note">Read the article in the Library first. More tests are coming, and math tests will need 90% or higher for more points.</p>';
}

function shuffled(n) {
  const out = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

function testBody() {
  const a = current, t = a.test;
  if (order.length !== t.questions.length) order = t.questions.map(q => shuffled(q.choices.length));
  return '<div class="t-body t-test"><h2 class="t-title">' + esc(a.title) + '</h2>' +
    '<p class="t-callout"><b>PASSING SCORE: 80%.</b> Pass with ' + t.pass + ' of ' + t.outOf + ' (80%) or better to earn ' + t.points + ' points. Points count just like AR points, and you can earn them once. You can retake the test.</p>' +
    (earned(examId(a)) || earned(thinkId(a)) ? '' : '<p class="t-note">After the questions there is one think-about-it question with no wrong answer. Answering it earns 1 bonus point.</p>') +
    (earned(examId(a)) ? '<p class="t-ok">You already passed and earned your ' + t.points + ' points. This try is for fun.</p>' : '') +
    (earned(examId(a)) || earned(thinkId(a)) ? thinkHtml(a) : '') +
    '<form data-form="cobol-test" class="t-quiz">' + t.questions.map((q, i) => '<fieldset class="t-q"><legend>' + String(i + 1).padStart(2, '0') + '. ' + esc(q.q) + '</legend>' +
      figureKey(a, q) +
      order[i].map(c => '<label><input type="radio" name="q' + i + '" value="' + c + '"> ' + esc(q.choices[c]) + '</label>').join('') + '</fieldset>').join('') +
      '<p class="error t-error" role="alert" hidden></p>' +
      '<button type="submit" class="t-key">SUBMIT ANSWERS</button></form></div>';
}

// The think-about-it question at the end of a result: a box to answer, or her answer and COBOL's reply (or a note that
// the reply comes when COBOL opens).
function thinkHtml(a) {
  const id = thinkId(a);
  const head = '<h3>THINK ABOUT IT</h3><p class="t-think-q">' + esc(a.test.think) + '</p>';
  if (!earned(id)) {
    return '<div class="t-think">' + head + '<form data-form="cobol-think" class="t-think-form" autocomplete="off">' +
      '<label for="think-input" class="t-who">HUMAN&gt;</label><textarea id="think-input" maxlength="400" rows="4" spellcheck="true" aria-label="Your answer"></textarea>' +
      '<p class="error t-error" role="alert" hidden></p>' +
      '<button type="submit" class="t-key">SEND: +1 BONUS POINT</button></form><p class="t-note">No wrong answers. A sentence or two is plenty.</p></div>';
  }
  const said = state.records[id].note || '';
  const r = reply(a);
  return '<div class="t-think">' + head + '<p class="t-line t-me"><span class="t-who">HUMAN&gt;</span> ' + esc(said) + '</p>' +
    (r ? '<p class="t-line t-cobol"><span class="t-who">COBOL&gt;</span> ' + esc(r) + '</p>'
      : thinking ? '<p class="t-line t-note t-wait">WORKING<span class="t-cursor"></span></p>'
        : '<p class="t-line t-note">COBOL WILL REPLY WHEN IT IS OPEN (' + hoursText(chatInfo().hours).toUpperCase() + '). YOUR BONUS POINT IS ALREADY SAVED.</p>') + '</div>';
}

function resultBody() {
  const a = current, t = a.test, r = result;
  const pct = Math.round(r.right / t.outOf * 100);
  const passed = r.right >= t.pass;
  const reread = r.missed.length ? '<p>' + (passed ? 'FOR A PERFECT SCORE, REREAD:' : 'REREAD THESE, THEN TRY AGAIN:') + '</p><ul class="t-missed">' +
    r.missed.map(i => '<li>' + String(i + 1).padStart(2, '0') + '. ' + esc(t.questions[i].q) + '<br><button type="button" class="t-link" data-act="cobol-section" data-n="' +
      a.sections.findIndex(f => f.title === t.questions[i].ref) + '">' + esc(t.questions[i].ref) + '</button></li>').join('') + '</ul>' : '';
  const verdict = passed
    ? '<p class="t-ok">RESULT: PASSED.</p>' + (r.earned ? '<p class="t-callout">+' + t.points + ' POINTS. They count just like AR points.</p>'
      : r.already ? '<p>You already earned these ' + t.points + ' points, so none were added this time.</p>' : '')
    : '<p class="t-warn">RESULT: NOT YET. You need ' + t.pass + ' of ' + t.outOf + ' (80%) to pass.</p>';
  // A part of a series: how many are passed now (the cell for this one blinks as it lights), and what to read next.
  const name = passed && seriesOf(a), next = name && nextPart(a), parts = name ? SERIES.get(name).length : 0;
  const run = name ? '<div class="t-run"><p>' + esc(name.toUpperCase()) + ': ' + (next ? parts - partsLeft(name).length + ' OF ' + parts + ' PARTS PASSED.' : 'ALL ' + parts + ' PARTS PASSED. SERIES COMPLETE.') + '</p>' +
    cellsHtml(name, r.earned ? a : null) + '</div>' : '';
  // A game that passing this test opens (games.js): this is where she finds out about it.
  const game = passed && gameAfter(a.id);
  const prize = game ? '<div class="t-callout t-prize"><p><b>' + (r.earned ? 'SECRET FILE UNLOCKED: ' : 'UNLOCKED: ') + esc(game.title.toUpperCase()) + '</b></p><p>' + esc(game.news) + '</p>' +
    keyHtml('play-big', game.id, 'FLY IT NOW', true) + '<p>IT IS ON THE PLAY TAB FROM NOW ON.</p></div>' : '';
  return '<div class="t-body t-result" role="status"><p class="t-score">SCORE: ' + r.right + ' OF ' + t.outOf + ' (' + pct + '%)</p>' + verdict + prize + run + reread +
    (passed && !r.missed.length ? '<p>ALL ANSWERS CORRECT. FASCINATING DATA.</p>' : '') + thinkHtml(a) + '</div>' +
    '<div class="t-actions">' + (next ? keyHtml('cobol-read', next.a.id, 'READ PART ' + next.n, earned(thinkId(a))) : '') +
    keyHtml('cobol-reread', a.id, 'REREAD IT', !passed) + keyHtml('cobol-test', a.id, 'RETAKE IT') + '</div>';
}

// Talk to a grown-up: plain words, no robot voice. Works whatever the terminal is doing (off, after hours, at the day's
// limit, even offline). It tells her what to do right now, and asks the script to email her parents with the last
// few messages.
function grownupBody() {
  return '<div class="grownup-panel" role="alertdialog" aria-labelledby="grownup-title">' +
    '<h2 id="grownup-title">Good call.</h2>' +
    '<p class="big">Go talk to Mom or Dad right now.</p>' +
    '<p>Tell them you want to talk. You are not in trouble.</p>' +
    '<p class="hint grownup-sent" role="status">Sending Mom and Dad a message…</p>' +
    '<button type="button" class="btn" data-act="grownup-back">Back</button></div>';
}

const BODIES = { menu: menuBody, chat: chatBody, library: libraryBody, series: seriesBody, article: articleBody, tests: testsBody, test: testBody, result: resultBody };

// Which screen is drawn, and for which article or series: a redraw of the same one keeps her place in it.
const drawn = (s = screen) => s + ':' + (s === 'series' ? series : current ? current.id : '');
let shown = '';                          // What was last drawn, to leave it alone when nothing in it has changed.

function draw(focus) {
  const box = $('.cobol-view', main);
  if (state.tab !== 'cobol' || !box) return;
  noteScreen('cobol:' + screen);
  box.classList.toggle('t-full', FULL.includes(screen));
  $('.grownup-btn', main).hidden = screen === 'grownup';
  if (screen === 'grownup') { box.innerHTML = grownupBody(); box.dataset.drawn = ''; return; }
  const again = box.dataset.drawn === drawn();
  const html = frame(BODIES[screen]());
  // Nothing in a list or an article has changed (a sync came and went): it stays just as it is, pictures and all.
  if (again && html === shown && ['library', 'series', 'tests', 'article'].includes(screen)) return;
  // Coming back to the screen, or a redraw while she reads (new quizzes, a sync from another device), keeps her place.
  const back = held && held.at === drawn() ? held : null;
  const at = back ? back.place : again ? placeOf($('.t-body', box)) : null;
  held = null;
  box.innerHTML = shown = html;
  box.dataset.drawn = drawn();
  if (back) put(box, back);
  const body = $('.t-body', box);
  if (body) {
    fit(body);
    watch(body, screen === 'article' && !back && !again ? openAt(body) : at);
  }
  const log = $('.t-log', box);
  if (log) log.scrollTop = log.scrollHeight;
  const input = screen === 'chat' && $('#chat-input', box);
  // Words from Ask COBOL wait in the box once, with the cursor at their end.
  if (input && draft) { draft = ''; input.focus(); input.setSelectionRange(input.value.length, input.value.length); return; }
  if (focus && input) input.focus();
}

/**
 * Her place on the terminal, kept when the screen goes away (another tab, or the app about to reload) and put back the
 * next time it is drawn: how far down the article or test she was, the answers she had picked, and the words in the
 * think-about-it box that she hadn't sent yet. Words in the chat box wait like Ask COBOL's do, until the chat is open.
 */
export function holdCobol() {
  const now = onScreen();
  if (!now) return;
  if (now.typed.trim()) draft = now.typed;
  held = { at: now.at, picks: now.picks, place: now.place, think: now.think };
}

// What is on the terminal right now that drawing it again would lose, or null when it isn't on screen.
function onScreen() {
  const box = state.tab === 'cobol' && $('.cobol-view', main);
  if (!box || screen === 'grownup' || box.dataset.drawn !== drawn()) return null;
  const form = $('form[data-form="cobol-test"]', box);
  return {
    at: drawn(),
    picks: form && current && current.test ? current.test.questions.map((q, i) => { const c = form.querySelector('input[name="q' + i + '"]:checked'); return c ? Number(c.value) : null; }) : null,
    place: placeOf($('.t-body', box)),
    think: ($('#think-input', box) || {}).value || '',
    typed: ($('#chat-input', box) || {}).value || ''
  };
}

// The answers she had picked and her unsent words, back in a screen just drawn.
function put(box, h) {
  const form = $('form[data-form="cobol-test"]', box);
  if (form && Array.isArray(h.picks)) {
    h.picks.forEach((c, i) => { const r = Number.isInteger(c) && form.querySelector('input[name="q' + i + '"][value="' + c + '"]'); if (r) r.checked = true; });
  }
  const think = $('#think-input', box);
  if (think && h.think) think.value = h.think;
}

// Opens a screen from the top, or as she left it (`back`, from onScreen()).
function go(next, back) {
  held = back || null;
  if (next === 'test') { order = []; readFrom = null; }
  if (next === 'test' && ['tests', 'series', 'article'].includes(screen)) testFrom = screen;
  if (next === 'chat') { enterChat(); recheck(); }
  if (next === 'test') setTimeout(() => askThink(), 0);
  menuError = '';
  screen = next;
  const box = $('.cobol-view', main);
  if (box) box.dataset.drawn = '';
  draw(true);
  // Back to the top, where the grown-up button is (the chat's box scrolls itself into view when it gets focus).
  if (next !== 'chat') window.scrollTo(0, 0);
}

// The COBOL screen (opened from Play). `refresh` is a redraw after something changed elsewhere (new quizzes, the script's answer): the
// screen stays as it is, and only redraws where nothing she's typed or picked would be lost.
export function renderCobol(refresh) {
  if (refresh && $('.cobol-view', main)) { refreshCobol(); return; }
  // Talk to a grown-up stays beside the heading on every COBOL screen (until it is tapped: its panel takes over).
  main.innerHTML = '<header class="view-head cobol-head"><div><p class="kicker">' + esc(greeting()) + '</p><h1>COBOL</h1></div>' +
    '<button type="button" class="grownup-btn" data-act="grownup">Talk to a grown-up</button></header><div class="cobol-view"></div>';
  if (screen === 'chat') enterChat();
  recheck();
  draw(false);
}

export function refreshCobol() {
  const input = $('#chat-input', main);
  const busy = screen === 'chat' && (sending || (input && (input.value || document.activeElement === input)));
  if (['menu', 'chat', 'library', 'series', 'article', 'tests'].includes(screen) && !busy) draw(false);
  if (screen === 'result' || screen === 'test') askThink();
}

// ---------------------------------------------------------------------------------------------------------------------
// The chat.

// The break suggestion: soft, never blocking, at 15, 30 and 45 minutes at the terminal (counted from when she
// opened the chat, and starting over after an hour away). On another COBOL screen it waits for the chat; on
// another tab the timer stops until she comes back.
function checkBreak() {
  if (state.tab !== 'cobol' || !$('.cobol-view', main)) { clearInterval(breakTimer); breakTimer = 0; return; }
  const minutes = (Date.now() - state.chatSince) / 60000;
  const due = BREAKS.filter(m => minutes >= m).length;
  if (due > (state.breaksSeen || 0)) {
    state.breaksSeen = due;
    state.breakShown = true;
    beep([[523, 90], [392, 140]]);
    if (screen === 'chat') draw();
  }
}

function enterChat() {
  state.chat = state.chat || [];
  if (!state.chatSince || Date.now() - (state.chatLast || 0) > 3600e3) Object.assign(state, { chatSince: Date.now(), breaksSeen: 0, breakShown: false });
  state.chatLast = Date.now();
  if (!breakTimer) breakTimer = setInterval(checkBreak, 20000);
  setTimeout(checkBreak, 0);
}

async function send(form) {
  const input = $('#chat-input', form);
  const text = input.value.trim();
  if (!text || sending) return;
  beep([[1200, 25]]);
  state.chat.push({ role: 'user', text });
  state.chatLast = Date.now();
  state.breakShown = false;
  sending = true;
  draw();
  const recent = mine().filter(([, r]) => r.status === 'finished').sort((x, y) => String(y[1].finishedDate).localeCompare(String(x[1].finishedDate))).slice(0, 5).map(([b]) => b.title);
  const reading = mine().filter(([, r]) => r.status === 'reading').map(([b]) => b.title);
  const out = await post({ action: 'chat', reading, recent, messages: state.chat.filter(m => m.role !== 'note').slice(-12) });
  sending = false;
  if (typeof out.left === 'number') state.ai.chat.left = out.left;
  if (out.reply) {
    state.chat.push({ role: 'assistant', text: out.reply });
    beep([[660, 60], [990, 90]]);
  } else {
    // Not heard: her message comes off the conversation and goes back in the box, with a note why.
    state.chat.pop();
    if (out.error === 'hours') {
      Object.assign(state.ai.chat, { open: false, hours: out.hours || state.ai.chat.hours });
      state.chat.push({ role: 'note', text: 'COBOL IS OFF RIGHT NOW. IT RUNS FROM ' + hoursText(state.ai.chat.hours).toUpperCase() + '.' });
    }
    if (out.error === 'off') state.ai.chat.on = false;
    if (out.error === 'limit') state.ai.chat.left = 0;
    if (!['hours', 'off', 'limit'].includes(out.error)) state.chat.push({ role: 'note', text: CHAT_TROUBLE[out.error] || CHAT_TROUBLE.busy });
    beep([[180, 160]]);
  }
  if (screen !== 'chat' || state.tab !== 'cobol') return;
  draw(true);
  if (!out.reply && $('#chat-input', main)) $('#chat-input', main).value = text;
  checkBreak();
}

// ---------------------------------------------------------------------------------------------------------------------
// The test. Every question needs an answer; then her score, and which questions to reread (never the right answers,
// so a retake still makes her think). The first pass saves the points as a record, so they count like AR points and
// go in backups.

async function grade(form) {
  const a = current, t = a.test;
  const picked = t.questions.map((q, i) => { const c = form.querySelector('input[name="q' + i + '"]:checked'); return c ? Number(c.value) : null; });
  const blank = picked.map((p, i) => (p === null ? i + 1 : 0)).filter(Boolean);
  if (blank.length) {
    const err = $('.t-error', form);
    err.textContent = 'ANSWER EVERY QUESTION FIRST. STILL BLANK: ' + blank.join(', ') + '.';
    err.hidden = false;
    beep([[180, 160]]);
    return;
  }
  const missed = picked.map((p, i) => (p === 0 ? -1 : i)).filter(i => i >= 0);
  const right = t.questions.length - missed.length;
  noteQuiz(a.id, right, t.outOf, right >= t.pass);
  const already = earned(examId(a));
  const won = right >= t.pass && !already;
  result = { right, missed, earned: won, already };
  if (right >= t.pass) savePlace(a, null);
  if (won) {
    await award(examId(a), { earnedPoints: t.points, quizScore: Math.round(right / t.outOf * 100), quizDate: today() },
      'You passed the test on ' + a.title + ': +' + t.points + ' points!');
    beep([[523, 80], [659, 80], [784, 80], [1047, 160]]);
  } else beep(right >= t.pass ? [[660, 60], [990, 90]] : [[392, 120], [262, 200]]);
  go('result');
}

// Saves points as a record (so they count like AR points and go in backups), celebrates, and lets the weekly email
// hear about it the next time the app is online.
async function award(id, patch, message) {
  const was = rewardPoints();
  await save(id, patch);
  const news = pointsNews(was, rewardPoints());
  celebrate();
  toast(message + (news ? ' ' + news : ''));
  await saveSetting('reportAt', '');
  sendReport();
}

// Her think-about-it answer: the bonus point is saved right away; COBOL's reply comes from the script now, or the next
// time she opens the result while COBOL is open.
async function sendThink(form) {
  const a = current;
  const text = $('#think-input', form).value.trim();
  if (text.length < MIN_THINK) {
    const err = $('.t-error', form);
    err.textContent = 'TELL COBOL A LITTLE MORE: A SENTENCE OR TWO.';
    err.hidden = false;
    beep([[180, 160]]);
    return;
  }
  beep([[1200, 25]]);
  await award(thinkId(a), { earnedPoints: 1, quizDate: today(), note: text }, 'Thanks for thinking about it: +1 bonus point!');
  if (screen === 'test') redrawThink(a);
  else draw(false);
  askThink(true);
}

// Asks the script for COBOL's reply to a saved answer that doesn't have one yet. `first` is the answer's first trip, so
// the script logs it even when COBOL is closed.
async function askThink(first) {
  const a = current;
  if (!a || !a.test || thinking || !earned(thinkId(a)) || reply(a) || reach() || !chatOn()) return;
  if (!first && !openNow(chatInfo())) return;
  thinking = true;
  redrawThink(a);
  const out = await post({ action: 'think', title: a.title, question: a.test.think, answer: state.records[thinkId(a)].note,
    article: articleText(a), again: !first });
  thinking = false;
  if (out && out.reply) await saveSetting(THINK_KEY, Object.assign({}, state.settings[THINK_KEY], { [a.id]: out.reply }));
  if (out && out.reply) beep([[660, 60], [990, 90]]);
  redrawThink(a);
}

// Only the think-about-it box changes, so answers she's picked on a test stay picked.
function redrawThink(a) {
  const box = $('.cobol-view .t-think', main);
  if (box && current === a && state.tab === 'cobol') box.outerHTML = thinkHtml(a);
}

// The article as plain text, so COBOL's reply can build on what she read.
// The article as COBOL reads it for its reply to her think-about-it answer, with her parents' note first when there is
// one (cobolNote: for an article that is meant to be questioned, like the deliberately fake one). She never sees the note.
const articleText = a => [].concat(a.cobolNote ? [a.cobolNote, ''] : [], lines(a.intro), ...a.sections.map(f => [f.title].concat(f.text)), lines(a.closing)).join('\n');

// Her passed tests and bonus points, for the weekly email's numbers.
// A test record's name in a sentence: "test on Topaz Mountain: ...", "think-about-it question on ...", or a retired one's.
export function examTitle(id) {
  if (RETIRED[id]) return RETIRED[id];
  const m = /^exam:(.+?)(:think)?$/.exec(id);
  const a = m && BY_ARTICLE.get(m[1]);
  return a ? (m[2] ? 'think-about-it question on ' : 'test on ') + a.title : id.slice(5);
}

export function examReport() {
  return Object.keys(state.records).filter(id => id.startsWith('exam:') && earned(id))
    .map(id => ({ title: examTitle(id), date: state.records[id].quizDate, score: state.records[id].quizScore || 0, points: state.records[id].earnedPoints }));
}

// About the Dude's way in: a small green screen with the start of COBOL's history file.
export function storySectionHtml() {
  const h = BY_ARTICLE.get('cobol-history');
  return '<section class="cobol-intro"><h2>COBOL’s history file</h2><div class="crt"><div class="crt-screen">' +
    '<p>' + esc(h.intro[0]) + '</p><p>' + esc(h.intro[1]) + ' GRACE HOPPER’S IDEAS HELPED BUILD ME.</p>' +
    '<p>MY FILE IS IN COBOL’S LIBRARY, ON THE PLAY TAB, WITH MORE ARTICLES AND TESTS FOR POINTS.</p>' +
    '<button type="button" class="t-key" data-act="cobol-history">READ THE HISTORY FILE</button></div></div></section>';
}

// PF3 EXIT: back one step. A test and its result go back to wherever she started the test; an article to its series, or the
// Library, or the result whose reread list opened it; a series to the Library or Tests; the chat, Library and Tests to the
// main menu; and the main menu back to Play, where COBOL opens from.
function exit() {
  if (screen === 'test' || screen === 'result') {
    if (testFrom === 'article') opening = 'back';
    return go(testFrom);
  }
  if (screen === 'article' && readFrom) { const back = readFrom; readFrom = null; return go('result', back); }
  if (screen === 'article') { series = seriesOf(current); seriesFrom = 'library'; return go(series ? 'series' : 'library'); }
  if (screen === 'series') return go(seriesFrom);
  if (screen !== 'menu') return go('menu');
  goTab('games');
}

function pick(option) {
  const next = { 1: 'chat', 2: 'library', 3: 'tests' }[String(option).trim()];
  if (next) return go(next);
  menuError = 'INVALID OPTION. TYPE 1, 2 OR 3.';
  beep([[180, 160]]);
  draw(false);
}

function open(id, next) {
  const a = BY_ARTICLE.get(id);
  if (!a) return;
  current = a;
  readFrom = null;
  go(next);
}

/** Opens an article in COBOL's Library from anywhere in the app: Meet the crew's history file, or the P.S. */
export function openArticle(id) {
  const a = BY_ARTICLE.get(id);
  if (!a) return;
  closeSheet();
  current = a;
  readFrom = null;
  screen = 'article';
  if (state.tab === 'cobol') go('article');
  else goTab('cobol');
}

/** Whether COBOL's chat can take a message right now: set up here, reached, switched on, in its hours, and not done
 * for the day. Ask COBOL shows only then. */
export const chatOpen = () => !chatClosed();

/** Ask COBOL from elsewhere in the app (a book's page, a search that found nothing): the chat opens with the words in
 * its box, and nothing goes to COBOL until she presses Enter. */
export function askCobol(text) {
  if (chatClosed()) return;
  draft = String(text || '').trim().slice(0, 400);
  closeSheet();
  if (state.tab === 'cobol') go('chat');
  else { screen = 'chat'; goTab('cobol'); }
}

/** Whether COBOL is within its hours of operation right now: the script's hours, or 7 a.m. to 9 p.m. before it has
 * answered (as on the menu). The P.S. sends her to COBOL only then. */
export function cobolOpenNow() {
  const m = /^(\d{1,2})-(\d{1,2})$/.exec(chatInfo().hours || '') || [0, 7, 21];
  const hour = new Date().getHours();
  return hour >= Number(m[1]) && hour < Number(m[2]);
}

/** The first article in the Library with a test she hasn't passed, for the P.S. (dude-talk.js). */
export function nextArticle() {
  return TESTED.find(a => !a.alwaysDone && !earned(examId(a))) || null;
}

/** The terminal as she left it, for her place in the app (place.js): the screen (the one under the grown-up panel, if
 * that is up), the series, the article, a test's order and picked answers, a result, the chat so far and her unsent words. */
export function cobolPlace() {
  // Only looks: the app may just be going to the background, and she carries on when it comes back.
  const now = onScreen();
  const s = screen === 'grownup' ? before : screen;
  const h = now || (held && held.at === drawn(s) ? held : {});
  return {
    screen: s, id: current ? current.id : '', from: testFrom, series, seriesFrom,
    order: s === 'test' ? order : null, result: s === 'result' ? result : null,
    picks: h.picks || null, place: h.place || null, think: h.think || '', typed: (now && now.typed.trim() ? now.typed : '') || draft || '',
    chat: (state.chat || []).slice(-40), since: state.chatSince || 0, last: state.chatLast || 0, breaks: state.breaksSeen || 0
  };
}

const permutation = (o, n) => Array.isArray(o) && o.length === n && o.slice().sort((x, y) => x - y).every((v, i) => v === i);

/** Puts the terminal back from cobolPlace(), checking everything (it comes from storage). Drawn on the next visit to the tab. */
export function restoreCobol(p) {
  if (!p || typeof p !== 'object') return;
  const a = typeof p.id === 'string' ? BY_ARTICLE.get(p.id) || null : null;
  const t = a && a.test;
  const r = p.result;
  const okResult = t && r && typeof r === 'object' && Number.isInteger(r.right) && r.right >= 0 && r.right <= t.questions.length &&
    Array.isArray(r.missed) && r.missed.every(i => Number.isInteger(i) && i >= 0 && i < t.questions.length);
  series = typeof p.series === 'string' && SERIES.has(p.series) ? p.series : '';
  seriesFrom = p.seriesFrom === 'tests' ? 'tests' : 'library';
  let s = ['menu', 'chat', 'library', 'series', 'tests', 'article', 'test', 'result'].includes(p.screen) ? p.screen : 'menu';
  if ((FULL.includes(s) && !a) || (s === 'series' && !series)) s = 'library';
  else if ((s === 'test' || s === 'result') && !t) s = 'article';
  else if (s === 'result' && !okResult) s = 'test';
  screen = s;
  current = a;
  testFrom = p.from === 'article' || (p.from === 'series' && series) ? p.from : 'tests';
  order = s === 'test' && Array.isArray(p.order) && p.order.length === t.questions.length && p.order.every((o, i) => permutation(o, t.questions[i].choices.length)) ? p.order : [];
  result = s === 'result' ? { right: r.right, missed: r.missed, earned: r.earned === true, already: r.already === true } : null;
  const text = v => (typeof v === 'string' ? v.slice(0, 400) : '');
  held = { at: drawn(), picks: Array.isArray(p.picks) ? p.picks.map(c => (Number.isInteger(c) ? c : null)) : null,
    place: okPlace(p.place) ? { b: p.place.b, f: p.place.f } : null, think: text(p.think) };
  draft = text(p.typed);
  if (Array.isArray(p.chat)) {
    state.chat = p.chat.filter(m => m && ['user', 'assistant', 'note'].includes(m.role) && typeof m.text === 'string')
      .map(m => ({ role: m.role, text: m.text.slice(0, 4000) })).slice(-40);
  }
  if (Number.isFinite(p.since) && p.since > 0) {
    Object.assign(state, { chatSince: p.since, chatLast: Number.isFinite(p.last) && p.last > 0 ? p.last : p.since, breaksSeen: Number.isInteger(p.breaks) ? p.breaks : 0 });
  }
}

export const actions = {
  'cobol-option': el => pick(el.dataset.option),
  'cobol-read': el => open(el.dataset.id, 'article'),
  // A series: from the Library to read its parts, from Tests to take their tests.
  'cobol-series': el => {
    if (!SERIES.has(el.dataset.id)) return;
    series = el.dataset.id;
    seriesFrom = screen === 'tests' ? 'tests' : 'library';
    go('series');
  },
  // From a test's result: the article from the top, or at the section a missed question came from (PF3 comes back).
  'cobol-reread': el => { opening = 'top'; open(el.dataset.id, 'article'); },
  'cobol-section': el => { readFrom = onScreen(); opening = Number(el.dataset.n); go('article'); },
  // From Meet the crew: COBOL's history file, in COBOL's Library (Play tab).
  'cobol-history': () => openArticle('cobol-history'),
  // From the P.S.: an article she hasn't read.
  'cobol-open': el => openArticle(el.dataset.id),
  // From a book's page or a search that found nothing.
  'ask-cobol': el => askCobol(el.dataset.ask),
  'cobol-pf1': () => {
    if (screen !== 'library') return go('library');
    window.scrollTo(0, 0);
  },
  'cobol-pf3': () => exit(),
  // PF5 changes only its own key, so answers already picked on the test stay picked.
  'cobol-pf5': el => {
    try { localStorage.setItem(SOUND_KEY, soundOn() ? 'off' : 'on'); } catch (e) { /* storage blocked: stays as it was */ }
    el.textContent = pf5Label();
    el.setAttribute('aria-pressed', String(soundOn()));
    beep([[880, 40]]);
  },
  'cobol-test': el => open(el.dataset.id, 'test'),
  // From an article, the map or picture she tapped; from a test question, all of the article's, the one it asks about first.
  'cobol-figure': el => {
    const all = figuresOf(current, el.dataset.kind), first = all[el.dataset.first];
    showFigures(el.dataset.kind, el.dataset.n ? [all[el.dataset.n]] : first ? [first].concat(all.filter(m => m !== first)) : all);
  },
  'cobol-zoom': (el, e) => zoomFigure(el, e),
  'cobol-break': () => { state.breakShown = false; goTab('explore'); },
  grownup: () => {
    // What she was doing waits under the panel: her place in an article, a test's answers, words she hasn't sent.
    if (screen !== 'grownup') { holdCobol(); before = screen; }
    screen = 'grownup';
    draw();
    window.scrollTo(0, 0);
    post({ action: 'grownup', messages: (state.chat || []).filter(m => m.role !== 'note').slice(-6) }).then(out => {
      const sent = $('.grownup-sent', main);
      if (sent) sent.textContent = out && out.ok ? 'We sent Mom and Dad a message too.' : 'The message didn’t go through, so go find them yourself. You’re doing the right thing.';
    });
  },
  'grownup-back': () => { screen = before; draw(screen === 'chat'); }
};

export const submits = {
  'cobol-option': form => pick($('#cobol-option', form).value),
  'cobol-chat': form => send(form),
  'cobol-test': form => grade(form),
  'cobol-think': form => sendThink(form)
};
