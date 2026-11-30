/* Gifts from her grown-ups (the parent side, Phase 4B): minutes of screen time that go on the clock right away, apart
 * from her bank, or money, for being good. Each gift is one of her synced settings ('gifts': core.js gift, giftMerge),
 * so she sees who it is from, and why only if a grown-up chose to share it. Why a grown-up gave it is a note for the
 * grown-ups only, kept in the family account's gift_notes table (supabase/005_gift_notes.sql), which her devices can't
 * read. A note waits on the phone while the account can't be reached, and goes up later.
 *
 * Here: the gift box and giving (from Today), taking a money gift back, the notes, and the words for what she sees on
 * her own devices (timer.js names who the clock's gift minutes are from; Bobby Joe tells her about each gift once, in
 * dude-talk.js; money gifts are in his ledger on Progress, money.js). */

import { C, esc, plural, UI_KEY } from './util.js';
import { state, saveSetting } from './state.js';
import { showBox, showConfirm, confirmBox, toast } from './page.js';
import { account, activeKid, activeKidName, isGrownup, call } from './cloud.js';
import { giftIn } from './timer.js';
import { money } from './money.js';
import { refreshJobs } from './tabs.js';
import { asGrownup } from './grownup.js';

const FROMS = ['Dad', 'Mom', 'Mom and Dad'];
const FROM_KEY = UI_KEY + ':gift-from', NOTES_KEY = UI_KEY + ':gift-notes';
const newId = () => (Math.random().toString(36).slice(2, 10) + Date.now().toString(36)).slice(0, 16);
const read = (key, fallback) => { try { const v = JSON.parse(localStorage.getItem(key)); return v === null ? fallback : v; } catch (e) { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* then this device keeps nothing */ } };
const herName = () => activeKidName() || state.settings.readerName || 'her';

/** Her gifts, newest first, the ones taken back included. */
export const allGifts = () => C.gifts(state.settings.gifts);
/** A gift in a few words, for her grown-ups: "30 min", "$5", or "30 min and $5". */
export const giftWhat = g => [g.minutes ? g.minutes + ' min' : '', g.dollars ? money(g.dollars) : ''].filter(Boolean).join(' and ');
/** The same for her: "30 minutes of screen time", "$5", or both. */
export const giftWords = g => [g.minutes ? plural(g.minutes, 'minute') + ' of screen time' : '', g.dollars ? money(g.dollars) : ''].filter(Boolean).join(' and ');

// ---------------------------------------------------------------------------------------------------------------------
// The notes: in the account for her grown-ups, and on this phone while they wait to go up.

const notes = { kid: '', at: 0, busy: false, map: {} };   // gift id → { note, by }

// Sends the notes waiting on this phone, oldest first, stopping at the first that can't go yet. One send at a time.
let sending = null;
function sendNotes() {
  if (!sending) sending = drainNotes().finally(() => { sending = null; });
  return sending;
}
async function drainNotes() {
  for (;;) {
    const n = read(NOTES_KEY, [])[0];
    if (!n) return;
    let r = await call('POST', '/rest/v1/gift_notes', { body: { kid_id: n.kid, gift_id: n.gift, note: n.note }, prefer: 'return=minimal' });
    // Already there (a send that timed out but arrived): change its words instead.
    if (r.status === 409) r = await call('PATCH', '/rest/v1/gift_notes?kid_id=eq.' + n.kid + '&gift_id=eq.' + n.gift, { body: { note: n.note }, prefer: 'return=minimal' });
    // A note the account will never take (not this grown-up's reader any more, say) goes; anything else waits.
    const ok = r.status >= 200 && r.status < 300;
    if (!ok && r.status !== 400 && r.status !== 403) return;
    write(NOTES_KEY, read(NOTES_KEY, []).filter(x => !(x.kid === n.kid && x.gift === n.gift)));
    // Now in the account: kept with its notes here, so it shows before the next look at the account.
    if (ok && notes.kid === n.kid) { const a = account(); notes.map[n.gift] = { note: n.note, by: a && a.session ? a.session.user : '' }; }
  }
}

/** Her gifts' notes from the account, at most once a minute unless `force`; `done` runs if they changed. */
export async function loadNotes(force, done) {
  const kid = activeKid();
  if (!isGrownup() || !kid || notes.busy) return;
  if (!force && notes.kid === kid && Date.now() - notes.at < 60000) return;
  notes.busy = true;
  let changed = false;
  try {
    await sendNotes();
    const r = await call('GET', '/rest/v1/gift_notes?select=gift_id,note,grownup_id&kid_id=eq.' + kid);
    notes.at = Date.now();
    if (r.status === 200 && Array.isArray(r.json)) {
      const map = {};
      for (const n of r.json) if (n && typeof n.gift_id === 'string') map[n.gift_id] = { note: String(n.note || ''), by: n.grownup_id || '' };
      changed = notes.kid !== kid || JSON.stringify(map) !== JSON.stringify(notes.map);
      notes.kid = kid;
      notes.map = map;
    }
  } finally { notes.busy = false; }
  if (changed && done) done();
}

/** A gift's note: this phone's own while it waits to go up, or else the account's. */
export function noteFor(id) {
  const waiting = read(NOTES_KEY, []).find(n => n.kid === activeKid() && n.gift === id);
  if (waiting) return waiting.note;
  return notes.kid === activeKid() && notes.map[id] ? notes.map[id].note : '';
}

// ---------------------------------------------------------------------------------------------------------------------
// Giving, and taking a money gift back.

const radio = (name, value, label, on) => '<label class="gift-choice"><input type="radio" name="' + name + '" value="' + esc(value) + '"' +
  (on ? ' checked' : '') + '><span>' + esc(label) + '</span></label>';

/** The gift box, set to `kind`: '15', '30' or '60' minutes, or 'money'. This phone remembers who it usually is. */
export function openGift(kind) {
  const from = read(FROM_KEY, ''), pick = ['15', '30', '60', 'money'].includes(kind) ? kind : '30';
  showBox('A gift for ' + herName(), '<form class="stack gift-form" data-form="gift" novalidate>' +
    '<p class="hint">Gift minutes start the clock now. They don’t come from her bank, and any she doesn’t use don’t go into it. Money goes in Bobby Joe’s ledger.</p>' +
    '<fieldset class="gift-choices"><legend>Minutes or money</legend>' +
      [['15', '15 min'], ['30', '30 min'], ['60', '60 min'], ['money', 'Money']].map(([v, l]) => radio('kind', v, l, v === pick)).join('') + '</fieldset>' +
    '<label class="field gift-amount"><span>How much money</span><input class="input" id="gift-dollars" type="text" inputmode="decimal" autocomplete="off" value="5"></label>' +
    '<fieldset class="gift-choices three"><legend>From</legend>' + FROMS.map(f => radio('from', f, f, f === from)).join('') + '</fieldset>' +
    '<label class="field"><span>Why (you two always see this)</span><textarea class="input gift-note" id="gift-note" rows="2" maxlength="500" placeholder="What it’s for"></textarea></label>' +
    '<label class="switch"><input type="checkbox" id="gift-share"> Show ' + esc(herName()) + ' why too</label>' +
    '<p class="error" id="gift-error" role="alert" hidden></p>' +
    '<div class="row-actions"><button type="submit" class="btn primary">Give</button><button type="button" class="btn" data-act="close-confirm">Cancel</button></div></form>');
}

async function give(form) {
  const err = form.querySelector('#gift-error');
  const fail = text => { err.textContent = text; err.hidden = false; };
  const kind = (form.querySelector('input[name="kind"]:checked') || {}).value || '30';
  const from = (form.querySelector('input[name="from"]:checked') || {}).value;
  const note = form.querySelector('#gift-note').value.replace(/\s+/g, ' ').trim().slice(0, 500);
  const share = form.querySelector('#gift-share').checked;
  if (!FROMS.includes(from)) { fail('Who is it from?'); return; }
  let minutes = 0, dollars = 0;
  if (kind === 'money') {
    const raw = form.querySelector('#gift-dollars').value.trim().replace(/^\$/, '').replace(/,/g, '');
    dollars = /^\d+(\.\d{1,2})?$/.test(raw) ? Number(raw) : NaN;
    if (!(dollars > 0) || dollars > 1000) { fail('How much money? Up to $1,000.'); return; }
  } else minutes = Number(kind);
  if (share && !note) { fail('Write why, to show her.'); return; }
  write(FROM_KEY, from);
  const a = account(), id = newId();
  const g = C.gift({ id, at: new Date().toISOString(), from, by: a && a.session ? a.session.user : '', minutes, dollars, say: share ? note : '' });
  if (!g) { fail('That gift didn’t work. Try again?'); return; }
  await saveSetting('gifts', C.giftMerge(state.settings.gifts, [g]));
  if (note) {
    write(NOTES_KEY, read(NOTES_KEY, []).concat([{ kid: activeKid(), gift: id, note }]));
    sendNotes();
  }
  confirmBox.close();
  const said = minutes ? await giftIn(minutes, id) : '';
  refreshJobs();
  toast(minutes ? [plural(minutes, 'minute') + ' from ' + from + ', on the clock now.', said, 'On the Switch? Add them in Nintendo’s Parental Controls app too.'].filter(Boolean).join(' ')
    : money(dollars) + ' from ' + from + ', in Bobby Joe’s ledger. Send it in Greenlight or hand it over.');
}

function takeBack(el) {
  const g = allGifts().find(x => x.id === el.dataset.id);
  if (!g || g.undone) return;
  showConfirm('Take back this gift?', '<p>' + esc(giftWhat(g)) + ' from ' + esc(g.from) + '. ' + esc(herName()) + ' won’t see it any more, and it comes out of Bobby Joe’s ledger.</p>',
    'Take it back', async () => {
      await saveSetting('gifts', C.giftMerge(state.settings.gifts, [Object.assign({}, g, { undone: new Date().toISOString() })]));
      refreshJobs();
      toast('Taken back.');
    });
}

// Grown-up jobs: they show only on Today, on a grown-up's phone, where the passcode never asks.
export const actions = {
  'gift-open': el => asGrownup(() => openGift(el.dataset.kind)),
  'gift-undo': el => asGrownup(() => takeBack(el))
};
export const submits = { gift: form => asGrownup(() => give(form)) };
