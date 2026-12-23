/* Usage tracking: a quiet record of how Book Dude is used, for the family's grown-ups (Phase 2 of the overhaul).
 *
 * It notes, as small events: the app opening (or coming back after 3 minutes away); each screen, sheet and box, with
 * how long it stayed and how far down she scrolled; each button tapped; her searches in Explore, once she stops
 * typing; activities starting and ending (a book's page, COBOL, a COBOL test, a game); the screen-time clock;
 * grown-up jobs; and problems. It never notes anything else typed: notes, chats, spelling answers, passcodes and
 * names stay out. Nothing goes anywhere but the family's own account (supabase/004_usage.sql).
 *
 * Events wait on this device (the newest 2,000) and go up about once a minute while a family account is signed in.
 * On a device that isn't signed in they stay here. Nothing in this file draws anything or changes what a screen does,
 * and nothing in it may ever get in the way: every way in is wrapped so a problem here is only a missed event.
 * It uses no Math.random, so screens that pick things at random pick the same things as before. */

import { C, $, UI_KEY } from './util.js';
import { state, DEFAULT_FILTERS } from './state.js';
import { BY_ID } from './books.js';
import { sheet, confirmBox } from './page.js';
import { account, activeKid, rpc } from './cloud.js';
import { APP_VERSION } from './version.js';

const KEY = UI_KEY + ':usage';
const KEEP = 2000;               // events kept on the device; the oldest go first
const SEND = 500;                // events per trip to the account (the most save_usage takes)
const EVERY = 60000;             // how often they go up while the app is open
const BACK_AFTER = 3 * 60000;    // away this long, and coming back counts as opening the app
const SEARCH_PAUSE = 1500;       // a search counts once she stops typing this long
const RECENT = 2000;             // a box or sheet that opens this soon after a tap is named after that tap
const MAX_PROBLEMS = 20;         // a session's worth, so one broken screen can't fill the queue

const now = () => Date.now();
const secs = ms => Math.max(0, Math.round(ms / 1000));
const safe = fn => (...args) => { try { return fn(...args); } catch (e) { return undefined; } };

// An event's name is a plain code name (a tab, a button's data-act, a screen), never words someone typed.
const codeName = s => String(s || '').toLowerCase().replace(/[^a-z0-9:._-]+/g, '-').replace(/^[^a-z0-9]+/, '').slice(0, 64) || 'unknown';
const slug = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

// Each event gets a random name, so one sent twice is kept once. crypto, not Math.random (see the top).
function randomName() {
  const bytes = new Uint8Array(15);
  window.crypto.getRandomValues(bytes);
  return 'u' + Array.from(bytes, b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('');
}

// ---------------------------------------------------------------------------------------------------------------------
// The queue on this device. New events gather in memory and are written down a second later (or when the app goes
// to the background), so a tap never waits on storage.

let buffer = [];
let writeTimer = 0;
function read() {
  try { const q = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(q) ? q : []; } catch (e) { return []; }
}
function write(q) {
  try { localStorage.setItem(KEY, JSON.stringify(q.slice(-KEEP))); } catch (e) { /* storage full or blocked: these events are lost, nothing else */ }
}
function persist() {
  clearTimeout(writeTimer);
  writeTimer = 0;
  if (!buffer.length) return;
  const q = read().concat(buffer);
  buffer = [];
  write(q);
}
function add(kind, name, data, at) {
  const e = { eid: randomName(), kind, name: codeName(name), at: new Date(at || now()).toISOString(), data: data || {} };
  // On a grown-up's phone with one of their readers open, the event is about that reader.
  const a = account();
  if (a && a.role === 'grownup') { const kid = activeKid(); if (kid) e.kid = kid; }
  buffer.push(e);
  if (!writeTimer) writeTimer = setTimeout(persist, 1000);
}

// ---------------------------------------------------------------------------------------------------------------------
// Sending: a batch at a time, through the account's one door for this. An event leaves the queue only once the
// account has it; offline, signed out, or before supabase/004_usage.sql has been run, everything just waits.

let sending = false;
async function flush() {
  if (sending) return;
  sending = true;
  try {
    persist();
    if (!account()) return;
    const batch = read().slice(0, SEND);
    if (!batch.length) return;
    const r = await rpc('save_usage', { events: batch });
    // 'batch' means the list itself was refused, which retrying would not change.
    if (r && r.status === 200 && r.json && (r.json.ok || r.json.why === 'batch')) {
      const sent = new Set(batch.map(e => e.eid));
      persist();
      write(read().filter(e => !sent.has(e.eid)));
    }
  } catch (e) { /* not now: the events wait */ } finally { sending = false; }
}

// ---------------------------------------------------------------------------------------------------------------------
// The session: when the app opened, and the taps since, for "how many taps to start something".

let openAt = now(), taps = 0, lastTask = 0;
let lastAct = { name: '', at: 0 };
const recentAct = () => (now() - lastAct.at < RECENT ? lastAct.name : '');

/** What kind of device this is, by its browser's own description: 'ipad', 'phone', 'tablet' or 'computer'. */
export function deviceKind() {
  const ua = navigator.userAgent || '';
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'ipad';
  if (/iPhone|iPod/.test(ua) || (/Android/.test(ua) && /Mobile/.test(ua))) return 'phone';
  if (/Android/.test(ua)) return 'tablet';
  return 'computer';
}
function installed() {
  try { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; }
}
function opened(back) {
  openAt = now(); taps = 0; lastTask = 0;
  const a = account();
  add('open', 'app', { back: !!back, device: deviceKind(), installed: installed(), online: navigator.onLine !== false,
    version: APP_VERSION, account: a ? a.role : 'none' });
}

// ---------------------------------------------------------------------------------------------------------------------
// Activities: a book's page, COBOL, a COBOL test, recorded when they start and when they end.

const running = {};
function begin(name, data) {
  if (running[name]) return;
  running[name] = now();
  add('activity', name, Object.assign({ phase: 'start', taps, sinceOpen: secs(now() - openAt) }, data));
}
function end(name, data) {
  const at = running[name];
  if (!at) return;
  delete running[name];
  add('activity', name, Object.assign({ phase: 'end', seconds: secs(now() - at) }, data));
}

// ---------------------------------------------------------------------------------------------------------------------
// What is on screen: the tab underneath (or COBOL's own screen), and a sheet or a box over it. A visit is recorded
// when it ends, with how long it lasted and, for the screen underneath, how far down she got.

const visits = { base: null, sheet: null, box: null };
const where = () => (visits.box || visits.sheet || visits.base || { name: '' }).name;
function reach() {
  const h = document.documentElement.scrollHeight || 1;
  return Math.min(1, (window.scrollY + window.innerHeight) / h);
}
const visit = (name, data, prev) => ({ name, data: data || {}, prev: prev || '', at: now(), deep: reach() });
function close(slot) {
  const v = visits[slot];
  if (!v) return null;
  visits[slot] = null;
  const data = Object.assign({ seconds: secs(now() - v.at) }, v.data);
  if (v.prev) data.prev = v.prev;
  if (slot === 'base') data.scrolled = Math.round(v.deep * 100) / 100;
  add('screen', v.name, data, v.at);
  return v;
}

function setBase(name) {
  const old = visits.base;
  if (old && old.name === name) return;
  const prev = old ? old.name : '';
  close('base');
  const wasCobol = prev.startsWith('cobol:'), isCobol = name.startsWith('cobol:');
  if (prev === 'cobol:test' && name !== 'cobol:result') end('quiz', { done: false });
  if (wasCobol && !isCobol) end('cobol');
  visits.base = visit(name, null, prev);
  if (isCobol && !wasCobol) begin('cobol');
  if (name === 'cobol:test') begin('quiz');
}

// The tabs. COBOL names its own screens (noteScreen), so its tab is left to it.
function onTab() {
  if (state.tab === 'cobol' && visits.base && visits.base.name.startsWith('cobol:')) return;
  setBase('tab:' + state.tab);
}

const textOf = (sel, root) => { const el = $(sel, root); return el ? el.textContent : ''; };
function overlayOpened(slot) {
  if (slot === 'sheet') {
    const id = state.openId;
    if (id && !$('#bk-title', sheet)) {   // a book's page (the form for a book she adds or edits is named after its tap)
      const book = BY_ID.has(id) && !C.isCustomId(id) ? id : 'custom';   // a book she added could carry her own words
      const data = { book };
      if (state.tab === 'explore' && state.query) data.fromSearch = true;
      visits.sheet = visit('sheet:book', data);
      begin('book', { book });
      return;
    }
    visits.sheet = visit('sheet:' + (recentAct() || slug(textOf('#sheet-title', sheet)) || 'sheet'));
    return;
  }
  const name = $('form[data-form="passcode"]', confirmBox) ? 'passcode' : recentAct() || slug(textOf('#confirm-title', confirmBox)) || 'box';
  visits.box = visit('box:' + name);
}
function overlayClosed(slot) {
  const v = close(slot);
  if (v && v.name === 'sheet:book') end('book', { book: v.data.book });
}
function watch(dialog, slot) {
  new window.MutationObserver(safe(() => {
    if (paused) return;
    if (dialog.open && !visits[slot]) overlayOpened(slot);
    else if (!dialog.open && visits[slot]) overlayClosed(slot);
  })).observe(dialog, { attributes: true, attributeFilter: ['open'] });
}

// Going to the background ends what was on screen and what was going on; coming back starts them again.
let paused = null;
function hide() {
  if (paused) return;
  paused = { base: visits.base && visits.base.name, sheet: visits.sheet && { name: visits.sheet.name, data: visits.sheet.data },
    box: visits.box && visits.box.name };
  for (const name of Object.keys(running)) end(name, { away: true });
  close('box'); close('sheet'); close('base');
}
function show() {
  const p = paused;
  paused = null;
  if (!p) return;
  if (p.base) {
    visits.base = visit(p.base);
    if (p.base.startsWith('cobol:')) begin('cobol');
    if (p.base === 'cobol:test') begin('quiz');
  }
  if (p.sheet && sheet.open) {
    visits.sheet = visit(p.sheet.name, p.sheet.data);
    if (p.sheet.name === 'sheet:book') begin('book', { book: p.sheet.data.book });
  }
  if (p.box && confirmBox.open) visits.box = visit(p.box);
}

let hiddenAt = 0;
function onVisibility() {
  if (document.visibilityState === 'hidden') {
    hiddenAt = now();
    hide();
    flush();
    return;
  }
  const away = hiddenAt ? now() - hiddenAt : 0;
  hiddenAt = 0;
  if (away > BACK_AFTER) opened(true);
  show();
}

// ---------------------------------------------------------------------------------------------------------------------
// Searches in Explore: the words and filters once she stops typing, and how many books matched. Only this box.

let searchTimer = 0, lastSearch = '', results = null;
function searched() {
  const box = $('#q');
  const words = String(box ? box.value : state.query || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  const filters = {};
  for (const [k, v] of Object.entries(state.filters || {})) if (v && v !== DEFAULT_FILTERS[k]) filters[k] = v;
  if (!words && !Object.keys(filters).length) { lastSearch = ''; return; }   // a cleared box: the next search counts
  const seen = JSON.stringify([words, filters]);
  if (seen === lastSearch) return;
  lastSearch = seen;
  add('search', 'explore', { words, filters, results });
}
function searchSoon() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(safe(searched), SEARCH_PAUSE);
}

// ---------------------------------------------------------------------------------------------------------------------
// What the other files tell this one. Each is wrapped, so it can never stop what called it.

/** A button with data-act="name" was tapped (events.js). Only the name and a few plain details are kept. */
export const noteTap = safe((name, el) => {
  const d = (el && el.dataset) || {};
  const tapped = name === 'tab' && d.tab ? 'tab-' + d.tab : name;
  const data = { screen: where() };
  if (d.option) data.option = String(d.option).slice(0, 10);
  if (d.min) data.min = Number(d.min) || 0;
  if (name === 'collection') data.key = String(d.key || '').slice(0, 40);
  if (name === 'play-elsewhere') data.id = codeName(d.id);   // which game on another site (FIG): its time isn't ours to see
  taps++;
  lastAct = { name: codeName(tapped), at: now() };
  add('tap', tapped, data);
  setTimeout(safe(onTab), 0);   // a tap that switched tabs without the address changing
});

/** A form was sent (events.js): which one, never what was in it. */
export const noteSubmit = safe(form => {
  taps++;
  lastAct = { name: codeName('form-' + form), at: now() };
  add('tap', 'form-' + form, { screen: where() });
});

/** How many books the Explore search found (explore.js), for the search event. */
export const noteResults = safe(n => { results = n; });

/** COBOL's own screen changed: menu, chat, library, series, article, tests, test, result or grownup (cobol.js). */
export const noteScreen = safe(name => { if (!paused) setBase(name); });

/** A COBOL test was marked (cobol.js): which article, how many right, and whether she passed. */
export const noteQuiz = safe((article, right, outOf, passed) => {
  if (!running.quiz) running.quiz = now();
  end('quiz', { article: String(article || '').slice(0, 60), right, outOf, passed: !!passed });
});

/** The screen-time clock: start, add, pause, resume, stop, or up (timer.js). */
export const noteClock = safe((what, data) => { add('clock', what, data); });

/** The tap that asked for a grown-up job, kept until the passcode lets it through (grownup.js). */
export const askedFor = () => recentAct();

/** A grown-up job went ahead (grownup.js): which one, and the taps and seconds since the app opened or the last job. */
export const noteTask = safe((name, via) => {
  const t = now();
  add('task', name || 'unknown', { via, taps, seconds: secs(t - Math.max(openAt, lastTask)) });
  lastTask = t;
});

/** Something went wrong (sync.js, main.js, or an error nobody caught). */
let problems = 0;
export const noteProblem = safe((kind, data) => {
  if (problems++ >= MAX_PROBLEMS) return;
  add('problem', kind, Object.assign({ screen: where() }, data));
});

/** Starts the record, once the first screen is drawn (main.js). */
let started = false;
export const startUsage = safe(() => {
  if (started) return;
  started = true;
  opened(false);
  onTab();
  watch(sheet, 'sheet');
  watch(confirmBox, 'box');
  if (sheet.open) overlayOpened('sheet');
  if (confirmBox.open) overlayOpened('box');
  window.addEventListener('hashchange', safe(onTab));
  window.addEventListener('scroll', safe(() => { if (visits.base) visits.base.deep = Math.max(visits.base.deep, reach()); }), { passive: true });
  document.addEventListener('input', safe(e => { if (e.target && e.target.id === 'q') searchSoon(); }), true);
  document.addEventListener('change', safe(e => { if (e.target && e.target.dataset && e.target.dataset.filter) searchSoon(); }), true);
  document.addEventListener('visibilitychange', safe(onVisibility));
  window.addEventListener('pagehide', safe(() => { hide(); persist(); }));
  window.addEventListener('error', safe(e => {
    if (e && e.filename) noteProblem('error', { file: String(e.filename).split('/').pop().slice(0, 40), line: e.lineno || 0 });
  }));
  window.addEventListener('unhandledrejection', safe(() => noteProblem('rejection')));
  setTimeout(safe(flush), 15000);
  setInterval(safe(() => { if (document.visibilityState === 'visible') flush(); }), EVERY);
  // For the tests (tests/browser): what is waiting, and send it now.
  window.__usage = { flush, events: () => { persist(); return read(); } };
});
