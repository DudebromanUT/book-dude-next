/* The screen-time clock, one for the family. A grown-up cashing in minutes starts it; every device signed in to her
 * account shows the same countdown in a slim line at the top of every tab; grown-ups can pause it, add minutes from
 * her bank, or stop it (stopping puts the unused minutes back in her bank). At 5 minutes and again at 1 the line
 * nudges her to find a stopping place, and when it runs out her device shows a short wrap-up instead of an alarm.
 * The grown-up's device sends alerts to the ntfy app when it starts, changes and runs out (alerts.js). */

import { C, $, esc, plural } from './util.js';
import { state, saveSetting } from './state.js';
import { confirmBox, toast, showBox, showConfirm } from './page.js';
import { asGrownup, grownupHere, parentOn } from './grownup.js';
import { saveReward, screenStatus, rewardPoints } from './money.js';
import { alertClock, topics, SETUP_NOTE } from './alerts.js';
import { WARN } from './ntfy.js';
import { isGrownup, activeKidName } from './cloud.js';
import { icon } from './icons.js';
import { BY_ID } from './books.js';
import { goTab, refreshJobs } from './tabs.js';
import { noteClock } from './usage.js';

const UP_SEEN = 'book-dude:timer-up-seen';
const newId = () => (Math.random().toString(36).slice(2, 10) + Date.now().toString(36)).slice(0, 16);
const timeText = ms => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const herName = () => (state.settings.readerName || '').trim() || 'Maddy';
const current = () => C.timer(state.settings.timer);

function seen(id) {
  try { return localStorage.getItem(UP_SEEN) === id; } catch (e) { return upShown === id; }
}
function markSeen(id) {
  upShown = id;
  try { localStorage.setItem(UP_SEEN, id); } catch (e) { /* this device just may chime again after a reload */ }
}
let upShown = '';
let dismissed = '';

// ---------------------------------------------------------------------------------------------------------------------
// The strip at the top of every tab: one slim line, and a bar that drains. On her device a tap on it opens a box with
// the Fig-o-Clock and the grown-ups' buttons; on a grown-up's signed-in phone, and on her device in parent mode, the
// buttons sit in the line (pausing or stopping is one of the jobs a grown-up does most). At 5
// minutes and again at 1 the line turns amber with a nudge (and two soft notes on her device), and when time runs out
// it says "Done for now" for 10 minutes. The line is built again only when what it shows changes, and otherwise just
// has its numbers updated, so a button being tapped is never redrawn out from under a finger.

let built = '';
let lastState = '';
let lastPhase = '';
let lastId = '';
let lastLevel = 0;

const minsLeft = ms => Math.max(1, Math.ceil(ms / 60000));
const bank = () => screenStatus(rewardPoints()).owed;
// 0 while there is plenty of time; 5 in the last 5 minutes; 1 in the last minute.
const level = (st, left) => (st !== 'running' || left > WARN * 60000 ? 0 : left > 60000 ? 5 : 1);
const NUDGE = { 5: 'find a good stopping place', 1: 'save and wrap up' };
const barWidth = (t, now) => (t.minutes ? Math.max(0, Math.min(100, Math.round(1000 * C.timerLeft(t, now) / (t.minutes * 60000)) / 10)) : 0);

// Who the clock's gift minutes are from: the newest gift of minutes in the last day that wasn't taken back.
function giftFrom(t) {
  if (!t || !t.gift) return '';
  const g = C.gifts(state.settings.gifts).find(x => x.minutes && !x.undone && Date.now() - Date.parse(x.at) < 864e5);
  return g ? 'a gift from ' + g.from : 'a gift';
}

function words(t, st, now) {
  const left = C.timerLeft(t, now), lv = level(st, left), gift = giftFrom(t);
  if (st === 'paused') return ['Paused', minsLeft(left) + ' min left' + (gift ? ' · ' + gift : '')];
  return [minsLeft(left) + ' min left', lv ? NUDGE[lv] : 'until ' + timeText(C.timerEnds(t)) + (gift ? ' · ' + gift : '')];
}

const iconBtn = (act, label, inner, cls) => '<button type="button" class="icon-btn' + (cls ? ' ' + cls : '') + '" data-act="' + act + '" aria-label="' + esc(label) + '">' + inner + '</button>';

// Whether the clock's buttons sit right in the line: a grown-up's phone, or her device in parent mode.
const buttonsHere = () => isGrownup() || parentOn();

function stripHtml(t, st, now, grown) {
  if (st === 'up') {
    return '<button type="button" class="timer-line" data-act="timer-ok">' + icon('check', 'timer-icon') +
      '<span class="timer-main">Done for now</span> <span class="timer-sub">' + bank() + ' min saved for later</span></button>';
  }
  const [main, sub] = words(t, st, now);
  const lv = level(st, C.timerLeft(t, now));
  const line = icon(lv ? 'bell' : st === 'paused' ? 'pause' : 'clock', 'timer-icon') +
    '<span class="timer-main" id="timer-main">' + esc(main) + '</span> <span class="timer-sub" id="timer-sub">' + esc(sub) + '</span>';
  const bar = '<span class="timer-bar" aria-hidden="true"><i id="timer-bar"></i></span>';
  if (!grown) return '<button type="button" class="timer-line" data-act="timer-open" aria-haspopup="dialog">' + line + '</button>' + bar;
  const plus = Math.min(15, bank());
  return '<div class="timer-line">' + line + '<span class="timer-btns">' +
    (st === 'paused' ? iconBtn('timer-resume', 'Resume', icon('play')) : iconBtn('timer-pause', 'Pause', icon('pause'))) +
    (plus > 0 ? iconBtn('timer-plus', plus + ' more minutes from her bank', '+' + plus, 'timer-plus') : '') +
    iconBtn('timer-stop', 'Stop', icon('stop')) + '</span></div>' + bar;
}

export function paintTimer() {
  const box = $('#screen-timer');
  if (!box) return;
  const t = current(), now = Date.now();
  let st = C.timerState(t, now);
  // Running out while she watched, or while she was away: the wrap-up, once. Her device keeps it for her next visit
  // (up to 12 hours); a grown-up's phone only says so within 2 minutes.
  if (st === 'up' && !seen(t.id)) {
    markSeen(t.id);
    const live = lastState === 'running' && lastId === t.id, ago = now - C.timerEnds(t);
    if (live || ago < (isGrownup() ? 2 * 60000 : 12 * 3600000)) timeUp(t, live || ago < 2 * 60000);
  }
  const lv = level(st, st === 'running' ? C.timerLeft(t, now) : Infinity);
  // The nudges at 5 minutes and at 1, with two soft notes on her device when they happen while she's here.
  if (lv && lv !== lastLevel && lastState === 'running' && t && lastId === t.id && !isGrownup()) nudge();
  lastLevel = lv;
  lastState = st;
  lastId = t ? t.id : '';
  if (st === 'up' && (dismissed === t.id || now - C.timerEnds(t) > 10 * 60000)) st = 'none';
  // Whatever shows the clock's state elsewhere (the FIG card on the Play tab) hears when it starts, pauses or ends.
  const phase = st === 'running' || st === 'paused' ? st : 'off';
  if (phase !== lastPhase) { lastPhase = phase; document.dispatchEvent(new window.Event('book-dude:clock')); }
  if (st === 'none') {
    if (!box.hidden) { box.hidden = true; box.innerHTML = ''; built = ''; }
    return;
  }
  const grown = buttonsHere();
  const key = [st, t.id, t.minutes, t.start, lv, grown, grown ? Math.min(15, bank()) : 0].join('|');
  if (key !== built) {
    box.className = 'banner timer ' + st + (lv ? ' warn' : '');
    box.innerHTML = stripHtml(t, st, now, grown);
    box.hidden = false;
    built = key;
  } else if (st !== 'up') {
    const [main, sub] = words(t, st, now);
    const m = $('#timer-main', box), s = $('#timer-sub', box);
    if (m && m.textContent !== main) m.textContent = main;
    if (s && s.textContent !== sub) s.textContent = sub;
  }
  const b = $('#timer-bar', box);
  if (b) b.style.width = barWidth(t, now) + '%';
}

// The clock in a link, after #: s (r running, p paused), m (minutes on it), e (when it ends) or l (seconds left, paused),
// b (her bank), n (her name, when it isn't Maddy) and k (her alerts' ntfy topic, for news of a pause, more minutes or
// a stop). The Fig-o-Clock reads it, and so does FIG (docs/app/games.js).
function clockParts(t, st, now, name) {
  const parts = ['s=' + (st === 'paused' ? 'p' : 'r'), 'm=' + t.minutes,
    st === 'paused' ? 'l=' + Math.round(C.timerLeft(t, now) / 1000) : 'e=' + Math.round(C.timerEnds(t) / 1000), 'b=' + bank()];
  if (name !== 'Maddy') parts.push('n=' + encodeURIComponent(name));
  const to = topics();
  if (to && to.kid) parts.push('k=' + to.kid);
  return parts;
}

/** A game that counts on her clock (FIG): its link with the clock in it, while the clock runs with a minute or more
 * left, or '' when it doesn't. It also carries bd=1 (from Book Dude), t (when the link was made, so FIG can tell an
 * older alert from a newer one), back (this copy of Book Dude, to go back to), and her name as her grown-ups gave it. */
export function clockGameLink(href) {
  const t = current(), now = Date.now();
  if (C.timerState(t, now) !== 'running' || C.timerLeft(t, now) < 60000) return '';
  const name = (activeKidName() || herName()).slice(0, 14);
  return href + '#' + ['bd=1'].concat(clockParts(t, 'running', now, name),
    ['t=' + Math.floor(now / 1000), 'back=' + encodeURIComponent(new URL('./', document.baseURI).pathname)]).join('&');
}

// The box a tap on her line opens: the Fig-o-Clock (it fills the screen and stays awake, to stand by the TV), and the
// grown-ups' buttons, which ask for the passcode as always.
function figHref(t, st, now) {
  return new URL('timer/', document.baseURI).href + '#' + clockParts(t, st, now, herName()).join('&');
}
const boxBtn = (act, label) => '<button type="button" class="btn" data-act="' + act + '">' + esc(label) + '</button>';
function openClock() {
  const t = current(), now = Date.now(), st = C.timerState(t, now);
  if (st !== 'running' && st !== 'paused') return;
  const plus = Math.min(15, bank());
  showBox('Screen time', '<p class="timer-box-left"><b>' + minsLeft(C.timerLeft(t, now)) + ' min left</b>' +
      (st === 'paused' ? ', paused.' : ', until ' + esc(timeText(C.timerEnds(t))) + '.') + '</p>' +
    '<div class="row-actions"><a class="btn primary" href="' + esc(figHref(t, st, now)) + '">' + icon('clock') + 'Open the Fig-o-Clock</a></div>' +
    (grownupHere() ? '<p class="hint">For grown-ups:</p><div class="row-actions">' +
      (st === 'paused' ? boxBtn('timer-resume', 'Resume') : boxBtn('timer-pause', 'Pause')) +
      (plus > 0 ? boxBtn('timer-plus', '+' + plus + ' min') : '') + boxBtn('timer-stop', 'Stop') + '</div>'
      : '<p class="hint">Pause, +15 and Stop are in parent mode, for grown-ups.</p>'));
}

// ---------------------------------------------------------------------------------------------------------------------
// Time's up: three rising notes (made here, no sound file), and a box that says so.

let audio = null;
function unlockAudio() {
  try {
    if (!audio) { const A = window.AudioContext || window.webkitAudioContext; if (A) audio = new A(); }
    if (audio && audio.state === 'suspended') audio.resume();
  } catch (e) { audio = null; }
}
function tones(notes, gain, gap) {
  try {
    unlockAudio();
    if (!audio) return;
    const t0 = audio.currentTime + .05;
    notes.forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain(), at = t0 + i * gap;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + .03); g.gain.exponentialRampToValueAtTime(.001, at + .6);
      o.connect(g).connect(audio.destination); o.start(at); o.stop(at + .65);
    });
  } catch (e) { /* no sound on this device: the line and the box still show */ }
}
const nudge = () => tones([784, 659], .12, .28);       // 5 minutes left, and 1: two soft notes
const chime = () => tones([523, 659, 784], .22, .3);   // time's up: three gentle notes, not an alarm

// Time's up: the gentle notes (only when it happens now, not on a later visit), and on her device the wrap-up: what
// she used, what is saved for later, and one thing to do next. A grown-up's phone says "Done for now" in the line.
function timeUp(t, fresh) {
  if (fresh) chime();
  noteClock('up', { minutes: t.minutes || 0, late: !fresh });
  if (window.__timerUp) window.__timerUp(t.id);
  if (confirmBox.open || isGrownup()) return;   // a passcode or other box is open, or a grown-up's phone: the line says it
  const reading = Object.values(state.records).find(r => r && r.status === 'reading' && BY_ID.has(r.id));
  showBox('That’s time', '<p class="wrap-nums">' + t.minutes + ' min used · ' + bank() + ' min saved for later</p>' +
    '<p class="wrap-next">' + icon('book') + '<span>' + (reading ? 'Next: keep reading <b>' + esc(BY_ID.get(reading.id).title) + '</b>.' : 'Next: find a good book in Explore.') + '</span></p>' +
    '<div class="row-actions"><button type="button" class="btn primary" data-act="timer-done" data-to="' + (reading ? 'shelves' : 'explore') + '">' +
      (reading ? 'Back to reading' : 'Find a book') + '</button></div>');
}

// ---------------------------------------------------------------------------------------------------------------------
// Changing the clock: here, in her account (so every device shows it), in her bank when minutes go back, and as an alert.

async function change(what, minutes, id) {
  const now = Date.now(), before = current();
  const was = C.timerState(before, now, 0);
  const r = C.timerDo(before, what, now, minutes, id || newId());
  if (!r.timer || r.timer.at !== new Date(now).toISOString()) return null;   // nothing to change (it already ran out)
  await saveSetting('timer', r.timer);
  if (r.back) {
    const cfg = C.reward(state.settings.reward);
    await saveReward({ given: Math.max(0, cfg.given - r.back) });
    if (state.tab === 'progress' || state.tab === 'today') refreshJobs();
  }
  dismissed = '';
  paintTimer();
  const adding = what === 'cash' || what === 'gift';
  const event = adding ? (was === 'running' || was === 'paused' ? 'add' : 'start') : what;
  noteClock(event, { minutes: adding ? Math.floor(minutes) : 0, back: r.back || 0, source: what === 'gift' ? 'gift' : 'earned' });
  alertFamily(event, r.timer, adding ? Math.floor(minutes) : 0, r.back);
  return r;
}

function alertFamily(event, t, added, back) {
  alertClock(event, t, { name: herName(), added, back, bank: screenStatus(rewardPoints()).owed }).then(r => {
    if (r === 'failed') toast('The clock is set, but the alerts didn’t go out. (Is the internet on?)');
    if (r === 'setup') toast('The clock is set. ' + SETUP_NOTE);
  });
}

/** A grown-up cashed in `n` minutes: the clock starts (or gets `n` more). Returns a sentence for the toast. */
export async function cashIn(n) { return clockSays(await change('cash', n), n); }
/** A grown-up gave her `n` minutes as a gift (gifts.js): the same, but not from her bank. `id` is the gift's. */
export async function giftIn(n, id) { return clockSays(await change('gift', n, id), n); }

function clockSays(r, n) {
  if (!r) return '';
  const ends = timeText(C.timerEnds(r.timer));
  if (!r.timer.start) return 'Added ' + plural(n, 'minute') + ' to the paused clock.';
  return C.timerLeft(r.timer, Date.now()) > n * 60000 + 1000
    ? 'Added ' + plural(n, 'minute') + ' to the clock. It now ends at ' + ends + '.'
    : 'The clock is running: it ends at ' + ends + '.';
}

const closeBox = () => { if (confirmBox.open) confirmBox.close(); };

export const actions = {
  'timer-open': () => openClock(),
  'timer-pause': () => asGrownup(async () => { closeBox(); if (await change('pause')) toast('Screen time paused. The clock is holding still on every device.'); }),
  'timer-resume': () => asGrownup(async () => { closeBox(); const r = await change('resume'); if (r) toast('Screen time is going again: it ends at ' + timeText(C.timerEnds(r.timer)) + '.'); }),
  // Up to 15 more minutes, from her bank, like a cash-in.
  'timer-plus': () => asGrownup(async () => {
    closeBox();
    const n = Math.min(15, bank());
    if (!(n > 0)) { toast('Her bank is empty.'); return; }
    await saveReward({ given: C.reward(state.settings.reward).given + n });
    const said = await cashIn(n);
    if (state.tab === 'progress' || state.tab === 'today') refreshJobs();
    toast([plural(n, 'more minute') + ' from her bank.', said, 'On the Switch? Add them in Nintendo’s Parental Controls app too.'].filter(Boolean).join(' '));
  }),
  'timer-stop': () => asGrownup(() => {
    // Gift minutes count down first and end with the clock; only her own go back to her bank (core.js timerDo).
    const would = C.timerDo(current(), 'stop', Date.now());
    const back = would.back || 0, gift = would.giftLeft || 0;
    showConfirm('Stop screen time?', '<p>' + (back ? 'The ' + plural(back, 'minute') + (gift ? ' of hers' : '') + ' not used yet go back to her bank for later.' : '') +
      (gift ? (back ? ' ' : '') + 'The ' + plural(gift, 'gift minute') + ' not used end with the clock.' : '') +
      (back || gift ? '' : 'There’s less than a minute left anyway.') + '</p>',
      'Stop the clock', async () => {
        const r = await change('stop');
        if (r) toast(['Stopped.', r.back ? plural(r.back, 'minute') + ' went back to her bank.' : '', r.giftLeft ? 'The ' + plural(r.giftLeft, 'gift minute') + ' not used ended with it.' : ''].filter(Boolean).join(' '));
      });
  }),
  'timer-ok': () => { const t = current(); dismissed = t ? t.id : ''; paintTimer(); },
  'timer-done': el => { closeBox(); const t = current(); dismissed = t ? t.id : ''; paintTimer(); goTab(el.dataset.to === 'shelves' ? 'shelves' : 'explore'); }
};

/** Starts the strip: it ticks every second, and right away when the app comes back to the front. */
export function startTimer() {
  // iPhones and iPads only make sound after a tap: the first tap anywhere gets the chime ready.
  document.addEventListener('pointerdown', unlockAudio, { once: true, capture: true });
  const t = current();
  // A clock that ran out long ago is old news: 2 minutes on a grown-up's phone, 12 hours on her device.
  if (t && C.timerState(t, Date.now()) === 'up' && Date.now() - C.timerEnds(t) >= (isGrownup() ? 2 * 60000 : 12 * 3600000)) markSeen(t.id);
  paintTimer();
  setInterval(paintTimer, 1000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') paintTimer(); });
}
