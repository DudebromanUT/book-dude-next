/* The grown-up passcode, and parent mode on her own devices.
 *
 * The passcode is four digits a grown-up types to approve what she asks for (cashing in screen time, saving a quiz
 * result) and to open parent mode. It keeps things honest rather than truly locked. On a device signed in to the family
 * account, a forgotten passcode is changed from a grown-up's phone; only a device without the account resets it with
 * "Forgot the passcode?", and the grown-up settings then say when. With no passcode set, nothing asks.
 *
 * Parent mode (audit issue 3): with a passcode set, the grown-up controls (deposits, school points, cash in anyway,
 * piano check-offs, the AR report, the clock's Pause, +15 and Stop, home points, a quiz result's Update and Clear,
 * restoring a backup, and the grown-up settings) stay off her screens until a grown-up opens parent mode: Settings,
 * Parent mode, then the passcode. A bar across the top says it's on, with Piano +15 for today's practice on it, and
 * the clock's Pause, +15 and Stop sit right in its strip, as on a grown-up's phone. It ends with Done, after 5 minutes without a tap,
 * or as soon as the device sleeps or switches apps. A phone signed in as a grown-up has no parent mode: it is the
 * parent side. With no passcode set, the controls show as they always did. */

import { C, $, esc, today, fmtDay, UI_KEY } from './util.js';
import { icon } from './icons.js';
import { state } from './state.js';
import { confirmBox, sheet, toast, showBox, showConfirm } from './page.js';
import { saveReward } from './money.js';
import { renderMore } from './more.js';
import { render } from './tabs.js';
import { refreshShelf } from './book.js';
import { isGrownup, account } from './cloud.js';
import { askedFor, noteTask } from './usage.js';

// Once typed, the passcode stays open for 5 minutes after the last grown-up change, so a grown-up can do several in a row.
const OPEN_FOR = 5 * 60 * 1000;
// Five wrong tries in a row and it waits 5 minutes (remembered across restarts).
const TRIES_KEY = UI_KEY + ':passcode-tries';
const MAX_TRIES = 5;
let openUntil = 0;
let pending = null;

export const hasCode = () => !!C.reward(state.settings.reward).code;
// A grown-up signed in to the family account has already shown who they are: the passcode is for a reader's device.
export const isOpen = () => !hasCode() || isGrownup() || Date.now() < openUntil;
export function keepOpen() { if (hasCode()) openUntil = Date.now() + OPEN_FOR; }

let parent = false;
let parentTimer = 0;
// Whether the box on screen was opened in parent mode (the minutes to cash in, a deposit to mark, a new passcode). It
// closes when parent mode ends, so nothing a grown-up left open can be finished without them. Her own boxes stay.
let boxInParent = false;
// Parent mode ended while the page was hidden or going away: her screen is drawn again when it's back, not while it
// unloads (pictures asked for then can trip the page's own rules on some browsers).
let redrawLater = false;
export const parentOn = () => parent && hasCode() && Date.now() < openUntil;
/** Whether the grown-up controls show here: a grown-up's phone, no passcode set, or parent mode. */
export const grownupHere = () => isGrownup() || !hasCode() || parentOn();

// The tab she's on, and a book's page if one is open, drawn again with or without the grown-up controls.
function redraw() {
  render(true);
  if (sheet.open && state.openId && $('#shelf-box', sheet)) refreshShelf();
}
// The bar across the top while parent mode is on, with the job done most right on it: today's piano (when screen time
// is on, since piano unlocks it). The clock's own buttons sit in its strip just under the bar (timer.js).
function paintParent() {
  const bar = document.getElementById('parent-bar'), piano = document.getElementById('parent-piano');
  if (bar) bar.hidden = !parent;
  if (piano) piano.hidden = !parent || !C.reward(state.settings.reward).screen;
}
function enterParent(said) {
  parent = true;
  keepOpen();
  paintParent();
  clearInterval(parentTimer);
  parentTimer = setInterval(() => { if (!parentOn()) endParent(); }, 10000);
  redraw();
  toast(typeof said === 'string' ? said : 'Parent mode is on. Tap Done at the top when you’re finished.');
}
/** Ends parent mode and closes the passcode's 5 minutes. Quiet: no message. Away: the device is going to sleep or the
 * page is closing, so her screen is drawn again when it's back. */
export function endParent(quiet, away) {
  const was = parent;
  parent = false;
  openUntil = 0;
  clearInterval(parentTimer);
  paintParent();
  if (!was) return;
  if (boxInParent && confirmBox.open) confirmBox.close();
  if (away || document.visibilityState === 'hidden') { redrawLater = true; return; }
  redraw();
  if (!quiet) toast('Parent mode is off.');
}
function back() {
  if (!redrawLater || document.visibilityState === 'hidden') return;
  redrawLater = false;
  redraw();
}
/** Opens parent mode on her device. It always takes the passcode, even a minute after a grown-up typed it to approve
 * something she asked for, so she can't walk into parent mode behind them. */
export function openParent() {
  if (isGrownup() || !hasCode()) return;
  if (parentOn()) { keepOpen(); return; }
  openUntil = 0;
  asGrownup(enterParent);
}
/** A grown-up change tapped after parent mode ran out (before the screen caught up): it ends, and says how to go on. */
export function parentLapsed() {
  endParent(true);
  if (state.tab === 'more') renderMore();
  toast('Parent mode ended after 5 minutes without a tap. Open it again in Settings to keep going.');
}
/** Started once: any tap keeps parent mode going, the first tap after 5 minutes without one ends it before that tap
 * does anything, and the device sleeping or switching apps ends it. */
export function startParent() {
  const busy = () => { if (parentOn()) keepOpen(); else if (parent) endParent(); };
  document.addEventListener('click', busy, true);
  document.addEventListener('keydown', busy, true);
  new window.MutationObserver(() => { boxInParent = confirmBox.open && parentOn(); }).observe(confirmBox, { attributes: true, attributeFilter: ['open'] });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') endParent(true, true); else back(); });
  window.addEventListener('pagehide', () => endParent(true, true));
  window.addEventListener('pageshow', back);
}

// The way into parent mode, in her Settings (more.js) while a passcode is set.
export function parentPanelHtml() {
  return '<section class="panel"><h2>Parent mode <small class="for-grownups">for grown-ups</small></h2>' +
    '<p class="lead">Book money and screen time settings, deposits, piano, school points, home points and the clock’s buttons are here, behind the grown-up passcode.</p>' +
    '<div class="row-actions"><button type="button" class="btn primary" data-act="parent-mode">' + icon('lock') + 'Open parent mode</button></div></section>';
}

// Runs fn now if there's no passcode or it was typed in the last 5 minutes; otherwise asks for it first.
export function asGrownup(fn) {
  const job = askedFor();   // the tap that asked, for the usage record
  if (isOpen()) { keepOpen(); noteTask(job, isGrownup() ? 'signed-in' : hasCode() ? 'passcode-open' : 'no-passcode'); fn(); return; }
  pending = () => { noteTask(job, 'passcode'); fn(); };
  showBox('Grown-up passcode',
    '<form class="stack" data-form="passcode" novalidate>' +
      codeField('passcode', 'Type the 4-digit passcode') +
      '<p class="error" id="passcode-error" role="alert" hidden></p>' +
      '<div class="row-actions"><button type="submit" class="btn primary">OK</button><button type="button" class="btn" data-act="close-confirm">Cancel</button>' +
        '<button type="button" class="btn ghost small" data-act="forgot-code">Forgot the passcode?</button></div>' +
    '</form>');
  const input = $('#passcode', confirmBox);
  if (input) input.focus();
}

const codeField = (id, label) => '<label class="field"><span>' + label + '</span><input id="' + id + '" class="input code-input" type="password" ' +
  'inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off"></label>';

function tries() {
  try { const t = JSON.parse(localStorage.getItem(TRIES_KEY) || '{}'); return t && typeof t === 'object' ? t : {}; } catch (e) { return {}; }
}
function setTries(t) {
  try { localStorage.setItem(TRIES_KEY, JSON.stringify(t)); } catch (e) { /* storage blocked: the count starts over */ }
}

// The passcode part of the grown-up settings on the More tab.
export function codePanelHtml() {
  const cfg = C.reward(state.settings.reward);
  return '<h3 class="panel-sub">Grown-up passcode</h3>' +
    (cfg.code
      ? '<p class="hint">On. On her devices the grown-up controls wait in parent mode (Settings, then Parent mode), and what she asks for, ' +
          'like cashing in screen time or saving a quiz result, asks for it right there. Parent mode ends with Done, after 5 minutes without a tap, ' +
          'or when the device sleeps.' +
          (isGrownup() ? ' A device signed in as a grown-up, like this one, never asks, and a new passcode set here reaches her devices by itself.' : '') + '</p>' +
        '<div class="row-actions">' +
          '<button type="button" class="btn small" data-act="change-code">Change passcode</button>' +
          '<button type="button" class="btn small" data-act="remove-code">Turn off passcode</button></div>'
      : '<p class="hint">Off. Set a 4-digit passcode to keep the grown-up controls in parent mode, off her screens, and to approve what she asks for, ' +
          'like cashing in screen time.</p>' +
        '<div class="row-actions"><button type="button" class="btn small primary" data-act="set-code">Set a passcode</button></div>') +
    (cfg.codeReset ? '<p class="hint">The passcode was reset with “Forgot the passcode?” on ' + esc(fmtDay(cfg.codeReset)) + '.</p>' : '');
}

function newCodeBox(title) {
  showBox(title,
    '<form class="stack" data-form="new-code" novalidate>' +
      codeField('new-code', 'New 4-digit passcode') + codeField('new-code-again', 'Type it again') +
      '<p class="error" id="new-code-error" role="alert" hidden></p>' +
      '<div class="row-actions"><button type="submit" class="btn primary">Save passcode</button><button type="button" class="btn" data-act="close-confirm">Cancel</button></div>' +
    '</form>');
  const input = $('#new-code', confirmBox);
  if (input) input.focus();
}

export const actions = {
  'set-code': () => newCodeBox('Set a grown-up passcode'),
  'change-code': () => asGrownup(() => newCodeBox('Change the passcode')),
  'remove-code': () => asGrownup(() => showConfirm('Turn off the passcode?',
    '<p>Anyone using this device will be able to enter AR quiz results and change the book money and screen time settings, ' +
      'and the grown-up controls will show on her screens again.</p>', 'Turn off', async () => {
      parent = false;
      clearInterval(parentTimer);
      paintParent();
      await saveReward({ code: '' });
      redraw();
      toast('The passcode is off.');
    })),
  'parent-mode': () => openParent(),
  'parent-done': () => endParent(),
  // Signed in to the family account, a forgotten passcode is changed from a grown-up's phone, so she can't reset it here.
  'forgot-code': () => {
    pending = null;
    const a = account();
    if (a && a.role === 'reader') {
      showConfirm('Forgot the passcode?', '<p>A grown-up can set a new one from their own phone, signed in to Book Dude as a grown-up: ' +
        'Settings, then Rewards, then <b>Change passcode</b>. The new one reaches this device by itself.</p>', null);
      return;
    }
    showConfirm('Reset the passcode?',
      '<p>This turns the passcode off so a new one can be set. Nothing else changes. The grown-up settings will show the day it was reset.</p>', 'Reset passcode', async () => {
        openUntil = 0;
        parent = false;
        clearInterval(parentTimer);
        paintParent();
        await saveReward({ code: '', codeReset: today() });
        if (state.tab === 'more') renderMore();
        toast('Passcode reset. Set a new one in Settings.');
      });
  }
};

export const submits = {
  passcode: form => {
    const input = $('#passcode', form);
    const err = $('#passcode-error', form);
    const t = tries();
    const fail = message => { input.value = ''; err.textContent = message; err.hidden = false; input.focus(); };
    if (t.until && Date.now() < t.until) { fail('Too many tries. Wait a few minutes, then try again.'); return; }
    if (C.codeHash(input.value.trim()) !== C.reward(state.settings.reward).code) {
      const n = (t.n || 0) + 1;
      setTries(n >= MAX_TRIES ? { n: 0, until: Date.now() + OPEN_FOR } : { n });
      fail(n >= MAX_TRIES ? 'Too many tries. Wait a few minutes, then try again.' : 'That isn’t the passcode.');
      return;
    }
    setTries({});
    keepOpen();
    confirmBox.close();
    const fn = pending;
    pending = null;
    if (fn) fn();
  },
  'new-code': async form => {
    const code = $('#new-code', form).value.trim();
    const err = $('#new-code-error', form);
    const fail = message => { err.textContent = message; err.hidden = false; };
    if (!/^\d{4}$/.test(code)) { fail('The passcode is 4 digits, like 2468.'); return; }
    if ($('#new-code-again', form).value.trim() !== code) { fail('The two passcodes don’t match. Type them again.'); return; }
    await saveReward({ code: C.codeHash(code) });
    keepOpen();
    confirmBox.close();
    if (isGrownup()) {
      renderMore();
      toast('Passcode saved. On her devices, the grown-up controls are in parent mode now.');
      return;
    }
    // On her device, the grown-up who just set it stays in parent mode until Done.
    enterParent('Passcode saved. Parent mode is on: tap Done at the top when you’re finished.');
  }
};
