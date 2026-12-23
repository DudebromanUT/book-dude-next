/* Working offline: the service worker, saving book covers and the Library's pictures for offline, the "new version" banner,
 * and the quiet dot at the top of every tab that says when the internet (or the family account) can't be reached. */

import { $, $$, esc, fmtNum, plural } from './util.js';
import { CATALOG_BOOKS } from './books.js';
import { state } from './state.js';
import { main, sheet, toast, showConfirm } from './page.js';
import { renderMore } from './more.js';
import { flushNote } from './book.js';
import { sync, syncLine } from './sync.js';

/* The dot: nothing at all while everything can connect. "Offline" when this device has no internet; "Not saved yet" when
 * it has internet but the family account can't be reached. It sits in the heading of whatever tab is showing, right
 * after the greeting, so it never covers a button and scrolls away with the page. The word is part of it, so color
 * isn't the only clue, a tap says what still works, and screen readers hear each change once (#net). Settings keeps
 * the full story (sync.js). */
const netState = () => (navigator.onLine === false ? 'offline' : sync.state === 'offline' ? 'account' : '');
let netWas = '';
export function paintNet() {
  const now = netState();
  for (const old of $$('.net-btn', main)) if (old.dataset.state !== now) old.remove();
  const head = now && $('.view-head > div', main);
  if (head && !$('.net-btn', head)) {
    ($('.kicker', head) || head).insertAdjacentHTML('beforeend', '<button type="button" class="net-btn' + (now === 'account' ? ' waiting' : '') +
      '" data-act="net" data-state="' + now + '"><i class="net-dot" aria-hidden="true"></i>' + (now === 'offline' ? 'Offline' : 'Not saved yet') + '</button>');
  }
  if (now !== netWas) {
    const said = document.getElementById('net');
    if (said) said.textContent = now === 'offline' ? 'Offline.' : now === 'account' ? 'Not saved to the family account yet.' : netWas ? 'Back online.' : '';
    netWas = now;
  }
}
export function startNet() {
  window.addEventListener('online', paintNet);
  window.addEventListener('offline', paintNet);
  // Each tab draws its heading fresh, so the dot goes back in whenever the page changes.
  new window.MutationObserver(paintNet).observe(main, { childList: true });
  paintNet();
}
function explainNet() {
  const waiting = sync.state !== 'off' && sync.pending ? ' ' + plural(sync.pending, 'change goes', 'changes go') + ' up to the family account when it’s back.' : '';
  if (netState() === 'account') { showConfirm('Not saved to the account yet', '<p>' + esc(syncLine()) + '</p>', null); return; }
  showConfirm('Offline', '<p>No internet right now. Your books, your points, COBOL’s Library and tests, and the games all still work, and everything is saved on this device.' + esc(waiting) + '</p>' +
    '<p>COBOL’s chat, the family scoreboard, new quizzes from school and new book covers come back with the internet.</p>', null);
}

export function offlinePill() {
  if (state.offline === 'saving') return '<span class="pill"><span class="dot"></span>Saving for offline…</span>';
  if (state.offline === 'ready' && state.justReady) return '<span class="pill ok"><span class="dot"></span>Ready offline</span>';
  return '';
}

function setOffline(value) {
  if (state.offline === value) return;
  const wasSaving = state.offline === 'saving';
  state.offline = value;
  if (value === 'ready' && wasSaving) { state.justReady = true; toast('Ready offline. The app now works without internet.'); }
  const pill = $('#offline-pill');
  if (pill) pill.innerHTML = offlinePill();
  const typing = document.activeElement && main.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  if (state.tab === 'more' && !sheet.open && !typing) renderMore();
}

let waitingWorker = null;
let updating = false;
function showUpdate(worker) {
  waitingWorker = worker;
  $('#update').hidden = false;
}

// A new version that's ready while the app is just opening (the first 30 seconds, with nothing open or being typed)
// switches over right away, so the newest version runs without anyone needing the banner. Later, the banner asks.
const typingNow = () => !!document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
function switchOrAsk(worker) {
  if (performance.now() > 30000 || sheet.open || typingNow()) { showUpdate(worker); return; }
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloaded) { reloaded = true; location.reload(); } });
  worker.postMessage('ACTIVATE');
}

const COVER_TOTAL = new Set(CATALOG_BOOKS.filter(b => b.cover).map(b => b.cover)).size;
export function coversItem(item) {
  const c = state.covers;
  if (!COVER_TOTAL || !c) return '';
  if (c.saved >= c.total) return item('ok', 'Book covers and Library pictures saved', 'All ' + fmtNum(c.total) + ' work without internet.');
  return item('', 'Saving book covers and Library pictures… ' + fmtNum(c.saved) + ' of ' + fmtNum(c.total), c.done ? 'The rest will save next time the app opens on Wi-Fi. Until then, the Dude’s homemade covers fill in.' : 'Keep the app open on Wi-Fi for a minute.');
}

function askForCovers() {
  if (COVER_TOTAL && navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage('COVERS');
}

export function registerWorker() {
  const secure = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (!('serviceWorker' in navigator) || !secure) { setOffline('unsupported'); return; }
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (updating) location.reload();
    else askForCovers();
  });
  navigator.serviceWorker.addEventListener('message', e => {
    const d = e.data;
    if (!d || d.type !== 'covers') return;
    state.covers = { saved: Number(d.saved) || 0, total: Number(d.total) || 0, done: !!d.done };
    const typing = document.activeElement && main.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
    if (state.tab === 'more' && !sheet.open && !typing) renderMore();
  });
  window.addEventListener('online', askForCovers);
  navigator.serviceWorker.register('sw.js', { scope: './', updateViaCache: 'none' }).then(reg => {
    const watch = w => {
      if (!w) return;
      w.addEventListener('statechange', () => {
        if (w.state === 'installed' && navigator.serviceWorker.controller) switchOrAsk(w);
        if (w.state === 'activated') setOffline('ready');
        if (w.state === 'redundant' && !reg.active) setOffline('failed');
      });
    };
    if (reg.waiting && navigator.serviceWorker.controller) switchOrAsk(reg.waiting);
    if (reg.active) setOffline('ready');
    else { setOffline('saving'); watch(reg.installing || reg.waiting); }
    reg.addEventListener('updatefound', () => watch(reg.installing));
    navigator.serviceWorker.ready.then(() => { setOffline('ready'); askForCovers(); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && navigator.onLine !== false) reg.update().catch(() => {});
    });
  }).catch(() => setOffline('failed'));
}

export const actions = {
  net: explainNet,
  'update-app': () => {
    if (!waitingWorker) { location.reload(); return; }
    updating = true;
    flushNote().then(() => {
      waitingWorker.postMessage('ACTIVATE');
      setTimeout(() => location.reload(), 4000);
    });
  }
};
