/* Screen-time alerts in the free ntfy app (ntfy.sh), sent when a grown-up changes the clock. ntfy.sh doesn't take
 * alerts from web pages, so Book Dude hands them to the family account, which sends them on (ntfy.js,
 * supabase/007_alert_relay.sql). Two private topics, kept in the family account so every device knows them: the
 * grown-ups' phones get the plain facts and her bank; her iPad gets Fig talking to her, in lines that change from one
 * alert to the next. Each alert carries a picture of Fig, and a tap opens the Fig-o-Clock (docs/timer).
 *
 * The 5-minute heads-up and time's up are handed to ntfy when the clock starts, to deliver at the right moment even
 * with every phone locked. The family account remembers them, so the next pause, more minutes or stop cancels them
 * (and sets new ones while the clock runs).
 *
 * Why not the family Google script: ntfy.sh counts messages per internet address, and Google scripts share a few
 * addresses with everyone else's, so their daily allowance ran out. */

import { C, $, esc } from './util.js';
import { state, saveSetting } from './state.js';
import { toast, showBox, confirmBox } from './page.js';
import { asGrownup } from './grownup.js';
import { sendClock, sendTest, checkSent, WARN } from './ntfy.js';

const figPage = () => new URL('timer/', document.baseURI).href;

export const topics = () => C.alerts(state.settings.alerts);

// The pause code in the grown-ups' alerts (their Pause and Resume buttons): long and random, made once.
const randomHex = n => {
  const a = new Uint8Array(n);
  window.crypto.getRandomValues(a);
  return Array.from(a, b => b.toString(16).padStart(2, '0')).join('');
};
const newKey = () => 'pk' + randomHex(20);
async function withKey(to) {
  if (to.key) return to;
  const next = Object.assign({}, to, { key: newKey() });
  await saveSetting('alerts', next);
  return next;
}

// The family account sends the alerts only for a pause code it has. A code made a moment ago may not have reached it
// yet, so on 'unknown' this waits a few seconds and tries once more.
async function sendNow(work) {
  const said = await work();
  if (said !== 'unknown') return said;
  await new Promise(r => setTimeout(r, 4000));
  return work();
}

/**
 * Sends the alerts for a change to the clock `t` ('start', 'add', 'pause', 'resume' or 'stop'), and sets, moves or
 * cancels the heads-up and time's up. `info` is { name, added, back, bank }. Returns 'off' (no topics set up), 'ok',
 * 'setup' (the family account isn't set up to send them yet) or 'failed' (offline, most likely).
 */
export async function alertClock(event, t, info) {
  let to = topics();
  if (!to) return 'off';
  to = await withKey(to);
  const now = Date.now();
  const clock = { id: t.id, name: info.name, minutes: t.minutes, added: info.added || 0, back: info.back || 0, bank: info.bank,
    leftMs: C.timerLeft(t, now), ends: C.timerEnds(t), s: event === 'pause' ? 'p' : event === 'stop' ? 'x' : 'r' };
  const said = await sendNow(() => sendClock(event, clock, to, figPage()));
  return said === 'ok' || said === 'setup' ? said : 'failed';
}
export const SETUP_NOTE = 'The alerts need a one-time setup: an admin runs supabase/007_alert_relay.sql in the Supabase SQL Editor.';

// After a test: what ntfy.sh said, once it has answered (the family account sends them a moment later).
async function testReport(to) {
  for (let i = 0; i < 8; i++) {
    await new Promise(r => setTimeout(r, 1000));
    const r = await checkSent(to);
    if (r.said !== 'ok') break;
    if (r.bad && r.bad.length) return 'ntfy didn’t take them (it said ' + r.bad.join(', ') + (r.bad.some(b => b === '429') ? ': too many alerts today' : '') + ').';
    if (r.answered >= r.sent) return 'Test alerts sent. Check the phones and her iPad.';
  }
  return 'Test alerts handed to the family account. Check the phones and her iPad.';
}

// ---------------------------------------------------------------------------------------------------------------------
// Setting them up: Settings, behind the passcode.

const randomTopic = prefix => prefix + randomHex(10);

export function alertsPanelHtml() {
  const to = topics();
  return '<section class="panel" id="alerts-panel"><h2>Screen-time alerts <small class="for-grownups">for grown-ups</small></h2>' +
    '<p class="lead">' + (to
      ? 'On. Book Dude tells the free <b>ntfy</b> app when the screen-time clock starts, changes, has ' + WARN + ' minutes left and runs out: the facts to the grown-ups’ phones, Fig to her iPad.'
      : 'Get an alert in the free <b>ntfy</b> app when the screen-time clock starts, changes, has ' + WARN + ' minutes left and runs out, even with Book Dude closed. No account or phone numbers needed.') + '</p>' +
    '<div class="row-actions"><button type="button" class="btn small' + (to ? '' : ' primary') + '" data-act="alerts-open">' + (to ? 'Topics and test' : 'Set up alerts') + '</button></div></section>';
}

function boxHtml() {
  const to = topics() || { grown: '', kid: '' };
  const row = (id, label, value, hint) => '<label class="field"><span>' + label + '</span><input id="' + id + '" class="input" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" value="' + esc(value) + '"><span class="hint">' + hint + '</span></label>';
  return '<form class="stack" data-form="alerts" novalidate>' +
    '<p>In the <b>ntfy</b> app on each device, tap <b>+</b>, paste the name, and tap <b>Subscribe</b> (leave “Use another server” off).</p>' +
    row('alerts-grown', 'Grown-ups’ phones', to.grown, 'Your phone and your spouse’s.') +
    (to.grown ? '<div class="row-actions"><button type="button" class="btn small" data-act="alerts-copy" data-which="grown">Copy grown-ups’ name</button></div>' : '') +
    row('alerts-kid', 'Her iPad', to.kid, 'Fig talks to her here.') +
    (to.kid ? '<div class="row-actions"><button type="button" class="btn small" data-act="alerts-copy" data-which="kid">Copy her name</button></div>' : '') +
    '<p class="hint">Each name works like a password: anyone who knows it can see those alerts. Already made names in the family Google script? Paste them here (they’re in its Script Properties as NTFY_TOPIC and NTFY_KID_TOPIC).</p>' +
    '<p class="error" id="alerts-error" role="alert" hidden></p>' +
    '<div class="row-actions"><button type="submit" class="btn primary">Save</button>' +
      '<button type="button" class="btn" data-act="alerts-new">Make new names</button>' +
      (to.grown || to.kid ? '<button type="button" class="btn" data-act="alerts-test">Send a test alert</button>' : '') +
      '<button type="button" class="btn" data-act="close-confirm">Close</button></div>' +
  '</form>';
}

export const actions = {
  'alerts-open': () => asGrownup(() => showBox('Screen-time alerts', boxHtml())),
  'alerts-new': () => {
    const g = $('#alerts-grown', confirmBox), k = $('#alerts-kid', confirmBox);
    if (g) g.value = randomTopic('bookdude-');
    if (k) k.value = randomTopic('bookdude-kid-');
  },
  'alerts-copy': async el => {
    const to = topics();
    const name = to && to[el.dataset.which];
    if (!name) return;
    try { await navigator.clipboard.writeText(name); toast('Copied. Paste it into ntfy.'); } catch (e) { toast('Copy didn’t work here: press and hold the name to copy it.'); }
  },
  'alerts-test': async () => {
    let to = topics();
    if (!to) return;
    to = await withKey(to);
    toast('Sending…');
    const said = await sendNow(() => sendTest(to, figPage(), (state.settings.readerName || '').trim() || 'Maddy'));
    toast(said === 'ok' ? await testReport(to)
      : said === 'setup' ? SETUP_NOTE
      : said === 'unknown' ? 'The family account doesn’t have these alerts yet. Are you signed in? Try again in a minute.'
      : said === 'busy' ? 'That’s a lot of alerts this hour. Try again later.'
      : 'A test alert didn’t go out. Is the internet on?');
  }
};

export const submits = {
  alerts: async form => {
    const g = $('#alerts-grown', form).value.trim(), k = $('#alerts-kid', form).value.trim();
    const err = $('#alerts-error', form);
    const bad = [ g && !C.topicOk(g) ? 'the grown-ups’ name' : '', k && !C.topicOk(k) ? 'her name' : '' ].filter(Boolean);
    if (bad.length) { err.textContent = 'Check ' + bad.join(' and ') + ': 8 to 64 letters, numbers, - or _ (just the name, not ntfy.sh/).'; err.hidden = false; return; }
    if (g && g === k) { err.textContent = 'Use two different names, so her iPad doesn’t get the grown-ups’ alerts.'; err.hidden = false; return; }
    const was = topics();
    await saveSetting('alerts', g || k ? { grown: g, kid: k, key: (was && was.key) || newKey() } : null);
    showBox('Screen-time alerts', boxHtml());
    toast(g || k ? 'Saved on every device in the family account. Send a test alert to check.' : 'Alerts are off.');
    const panel = $('#alerts-panel');
    if (panel) panel.outerHTML = alertsPanelHtml();
  }
};

