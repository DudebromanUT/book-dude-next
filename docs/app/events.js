/* Everything the page listens for: taps, typing, changes, form submits, the sheet closing, and the app going to the background.
 * Each tab and feature keeps its handlers next to the HTML it draws, in four lists it exports:
 *   actions  taps on anything with data-act="name"
 *   inputs   typing in a field, by the field's id
 *   changes  a changed field, checkbox, or file picker, by its id (the filter and sort menus use "filter")
 *   submits  a form sent with Enter or its button, by its data-form name
 * This file gathers those lists and sends each event to the right handler. */

import { $ } from './util.js';
import { state } from './state.js';
import { sheet, confirmBox, closeSheet } from './page.js';
import { newDudeLine, refreshBubble } from './dude-talk.js';
import { flushNote } from './book.js';
import { render, route, goTab } from './tabs.js';
import { syncSchool } from './school.js';
import { refreshCobol, figureGone } from './cobol.js';
import { keepPlace } from './place.js';
import * as page from './page.js';
import * as tabs from './tabs.js';
import * as explore from './explore.js';
import * as shelves from './shelves.js';
import * as progress from './progress.js';
import * as more from './more.js';
import * as book from './book.js';
import * as myBooks from './my-books.js';
import * as dudeTalk from './dude-talk.js';
import * as money from './money.js';
import * as backup from './backup.js';
import * as offline from './offline.js';
import * as share from './share.js';
import * as grownup from './grownup.js';
import * as dudeAi from './dude-ai.js';
import * as cobol from './cobol.js';
import * as accountUi from './account.js';
import * as arUi from './ar.js';
import * as piano from './piano.js';
import * as guide from './guide.js';
import * as timer from './timer.js';
import * as alerts from './alerts.js';
import * as check from './check.js';
import * as gifts from './gifts.js';
import * as welcome from './welcome.js';
import * as games from './games.js';
import { noteTap, noteSubmit } from './usage.js';

const FEATURES = [page, tabs, explore, shelves, progress, more, book, myBooks, dudeTalk, money, backup, offline, share, grownup, dudeAi, cobol, accountUi, arUi, piano, guide, timer, alerts, check, gifts, welcome, games];

// One list per kind of event. A name used twice would quietly lose one handler, so that is reported.
function gather(kind) {
  const out = Object.create(null);
  for (const feature of FEATURES) {
    for (const [name, handler] of Object.entries(feature[kind] || {})) {
      if (out[name]) console.error('Book Dude: two handlers for ' + kind + ' "' + name + '"');
      out[name] = handler;
    }
  }
  return out;
}

// Coming back to the app after a while counts as opening it: the Dude has something new to say.
let hiddenAt = 0;
const RECHECK_AFTER = 3 * 60000;

export function listen() {
  const actions = gather('actions');
  const inputs = gather('inputs');
  const changes = gather('changes');
  const submits = gather('submits');

  // A cover picture that can't load (offline before it was saved) steps aside for the homemade cover, and a map or picture
  // in COBOL's Library says what it would have shown.
  document.addEventListener('error', e => {
    const img = e.target;
    if (img && img.closest && img.closest('.t-figure, .figure-view')) { figureGone(img); return; }
    if (!img || !img.classList || !img.classList.contains('cover-art')) return;
    if (img.parentNode) img.parentNode.classList.remove('has-art', 'shape-short', 'shape-square', 'shape-wide');
    img.remove();
  }, true);

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || !actions[el.dataset.act]) return;
    if (el.tagName === 'A') e.preventDefault();
    noteTap(el.dataset.act, el);
    actions[el.dataset.act](el, e);
  });
  $('.brand').addEventListener('click', e => { e.preventDefault(); goTab('explore'); });
  // A link out of the app (a game, Practice with BB, the P.S.): her place is noted before the next page asks for it.
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (a && !e.defaultPrevented && a.pathname !== location.pathname) keepPlace();
  });

  document.addEventListener('input', e => {
    const t = e.target;
    if (inputs[t.id]) inputs[t.id](t);
    const form = t.closest && t.closest('form[data-form]');
    const error = form && $('.error', form);
    if (error && !error.hidden) error.hidden = true;
  });

  document.addEventListener('change', e => {
    const t = e.target;
    const key = t.dataset.filter ? 'filter' : t.id;
    if (changes[key]) changes[key](t);
  });

  document.addEventListener('submit', e => {
    const form = e.target;
    if (!submits[form.dataset.form]) return;
    e.preventDefault();
    noteSubmit(form.dataset.form);
    submits[form.dataset.form](form);
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.id === 'q') e.target.blur();
  });

  sheet.addEventListener('close', () => {
    flushNote();
    state.openId = null;
    if (state.dirty) { state.dirty = false; render(true); }
  });
  sheet.addEventListener('click', e => { if (e.target === sheet) closeSheet(); });
  confirmBox.addEventListener('click', e => { if (e.target === confirmBox) confirmBox.close(); });

  window.addEventListener('hashchange', route);
  // Her place is noted whenever the app might be going away, so it opens again where she was (place.js).
  window.addEventListener('pagehide', () => { flushNote(); keepPlace(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { flushNote(); keepPlace(); hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > 30000) {
      newDudeLine();
      if (state.tab === 'explore' && !sheet.open) refreshBubble(true);
      if (state.tab === 'cobol') refreshCobol();
    }
    // An iPad keeps the app open for days, so after a few minutes away it asks the school script again: new quizzes,
    // and whether COBOL's chat is on.
    if (hiddenAt && Date.now() - hiddenAt > RECHECK_AFTER) syncSchool(true);
    hiddenAt = 0;
  });
}
