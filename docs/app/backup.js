/* Backups: saving a backup file and restoring one. */

import { C, $, esc, today, plural, fmtDay, localDay, coarse, UI_KEY } from './util.js';
import { BOOKS, rebuildBooks } from './books.js';
import { state, db, saveSetting, readOwnBooks } from './state.js';
import { sheet, toast, showConfirm, showBox, confirmBox } from './page.js';
import { flushNote } from './book.js';
import { asGrownup } from './grownup.js';
import { render } from './tabs.js';
import { account, activeKid, activeKidName, leaveNotice } from './cloud.js';
import { deviceKind } from './usage.js';

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

function markExported() {
  saveSetting('lastExportAt', new Date().toISOString()).then(() => { if (!sheet.open) render(true); });
  toast('Backup saved. Keep the file somewhere private.');
}

function exportBackup() {
  flushNote();
  const data = C.exportBackup(state.records, state.settings, undefined, state.custom);
  const text = JSON.stringify(data, null, 2);
  const name = 'book-dude-backup-' + today() + '.json';
  let file = null;
  try { file = new File([text], name, { type: 'application/json' }); } catch (e) { file = null; }
  if (file && coarse() && navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file], title: 'Reading Room backup' }).then(markExported, err => {
      if (!err || err.name !== 'AbortError') { download(name, text); markExported(); }
    });
    return;
  }
  download(name, text);
  markExported();
}

async function restoreFile(file) {
  if (!file) return;
  if (file.size > 20e6) { showConfirm('Could not restore', '<p>That file is too large to be a Reading Room backup.</p>'); return; }
  let parsed;
  try {
    parsed = C.parseBackup(await file.text(), BOOKS);
  } catch (e) {
    showConfirm('Could not restore', '<p>' + esc(e instanceof C.BackupError ? e.message : 'That file could not be read.') + '</p><p class="hint">Nothing on this device was changed.</p>');
    return;
  }
  await flushNote();
  const plan = C.mergeBackup(state.records, state.settings.goals, parsed, state.custom, state.settings.reward);
  const newGoals = Object.keys(parsed.goals).filter(y => !Object.prototype.hasOwnProperty.call(state.settings.goals, y));
  const takeName = !state.settings.readerName && parsed.readerName;
  if (!plan.added && !plan.updated && !plan.changedBooks.length && !newGoals.length && !takeName && !plan.rewardChanged) {
    showConfirm('Already up to date', '<p>Everything in this backup is already on this device (or this device has newer changes).</p>');
    return;
  }
  const lines = ['<li>' + plural(parsed.total, 'book record') + ' in the file' + (parsed.legacy ? ' (from the older reading-list app; checkmarks become Finished, with no quiz points)' : '') + '</li>'];
  if (plan.added) lines.push('<li>' + plan.added + ' new to this device</li>');
  if (plan.updated) lines.push('<li>' + plan.updated + ' newer than the copy on this device</li>');
  if (plan.kept) lines.push('<li>' + plan.kept + ' left as they are (this device has the same or newer)</li>');
  if (parsed.unknown) lines.push('<li>' + parsed.unknown + ' for books not in the current catalog (kept anyway)</li>');
  if (plan.booksAdded) lines.push('<li>' + plural(plan.booksAdded, 'book you added', 'books you added') + ', new to this device</li>');
  if (plan.booksUpdated) lines.push('<li>' + plural(plan.booksUpdated, 'added book', 'added books') + ' with newer details</li>');
  if (newGoals.length) lines.push('<li>' + plural(newGoals.length, 'yearly goal') + ' added</li>');
  if (plan.rewardChanged) lines.push('<li>Book money and screen time settings from the backup (' + plural(plan.reward.paid, 'payout') + ' and ' + plural(plan.reward.given, 'minute') + ' already given)</li>');
  showConfirm('Restore this backup?', '<ul>' + lines.join('') + '</ul><p class="hint">Nothing on this device is deleted.' + (parsed.exportedAt ? ' Backup made ' + esc(fmtDay(localDay(parsed.exportedAt))) + '.' : '') + '</p>', 'Restore', async () => {
    const changed = plan.changed.map(id => plan.records[id]);
    try {
      await db.putBooks(plan.changedBooks.map(id => plan.customBooks[id]));
      await db.putRecords(changed);
    } catch (e) {
      showConfirm('Could not restore', '<p>The device would not save everything from the backup. Try restoring again.</p>');
      return;
    }
    state.custom = plan.customBooks;
    rebuildBooks(state.custom);
    state.records = plan.records;
    if (newGoals.length) await saveSetting('goals', plan.goals);
    if (takeName) await saveSetting('readerName', parsed.readerName);
    if (plan.rewardChanged) await saveSetting('reward', plan.reward);
    render(true);
    toast('Restored ' + plural(new Set(plan.changed.concat(plan.changedBooks)).size, 'book') + '.');
  });
}

/* Maddy's AR reading history since kindergarten ships with the site (docs/history.json) and lands on her shelves
 * once per device, the first time it loads. Its records are dated before anything entered on a device, so a book she
 * already has keeps her own copy; if the file can't load (offline), it tries again on the next start. */
export const HISTORY = 'ar-history-2026-10';

export async function addHistory() {
  try {
    const res = await fetch('history.json');
    if (!res.ok) return;
    const parsed = C.parseBackup(await res.text(), BOOKS);
    const plan = C.mergeBackup(state.records, state.settings.goals, parsed, state.custom, state.settings.reward);
    await db.putBooks(plan.changedBooks.map(id => plan.customBooks[id]));
    await db.putRecords(plan.changed.map(id => plan.records[id]));
    state.custom = plan.customBooks;
    rebuildBooks(state.custom);
    state.records = plan.records;
    await saveSetting('history', HISTORY);
    if (plan.changed.length || plan.changedBooks.length) render(true);
  } catch (e) { /* tries again next time */ }
}

/* Bringing a device's own books along when she signs in on it. A device used before it was signed in keeps its own
 * books apart from hers, and signing in shows hers instead, so without this anything done only on that device would
 * stay behind. When she signs in on a device with books of its own, the grown-up there is asked, once, whether to
 * bring them into her account. It works like restoring a backup made on that device a moment ago: her account keeps
 * the newer copy of each book, and nothing on the device is deleted. Books from the reading history that comes with
 * the app stay out unless they were changed on the device, since every device gets those. Piano check-offs come too
 * (the higher count for each day), and so do her settings from the device that her account has none of yet. Spelling
 * gems and game scores need nothing here: they come along on their own (mirrorSpelling, mirrorArcade). */
const CARRY_KEY = UI_KEY + ':carry';
// Settings that merge some other way, or that belong to the whole family (the clock, gifts), never come from a device.
const CARRY_OTHERWISE = ['goals', 'reward', 'piano', 'spelling', 'arcade', 'timer', 'gifts'];
const DEVICE_WORD = { ipad: 'iPad', phone: 'phone', tablet: 'tablet', computer: 'computer' };

/** Right after a reader signs in on a device that had books of its own: ask about them once her books are here. */
export function markCarry(kid) { try { localStorage.setItem(CARRY_KEY, kid); } catch (e) { /* then nothing is offered */ } }
const carryFor = () => { try { return localStorage.getItem(CARRY_KEY) || ''; } catch (e) { return ''; } };
const carryDone = () => { try { localStorage.removeItem(CARRY_KEY); } catch (e) { /* ignore */ } };

let carrying = null;   // what bringing them along would save

/** What bringing this device's own books along would change, worked out against her books as they are now. `raw` is
 * her settings as saved (before defaults fill in), to tell which ones her account doesn't have yet. */
async function carryPlan(raw) {
  const own = await readOwnBooks();
  if (!own) return null;
  const res = await fetch('history.json');
  if (!res.ok) throw new Error('The reading history that comes with the app did not load.');
  const history = C.parseBackup(await res.text(), BOOKS);
  const time = v => { const t = Date.parse(v && v.updatedAt); return Number.isNaN(t) ? -Infinity : t; };
  const builtIn = (from, v) => !!from[v.id] && time(v) <= time(from[v.id]);
  const records = {}, custom = {};
  for (const r of own.records) if (r && C.safeId(r.id) && !builtIn(history.records, r)) records[r.id] = C.entry(r);
  for (const b of own.books) if (b && C.isCustomId(b.id) && b.title && !builtIn(history.customBooks, b)) custom[b.id] = C.customBook(b);
  const parsed = C.parseBackup(JSON.stringify(C.exportBackup(records, own.settings, undefined, custom)), BOOKS);
  const plan = C.mergeBackup(state.records, state.settings.goals, parsed, state.custom, state.settings.reward);
  const newGoals = Object.keys(parsed.goals).filter(y => !Object.prototype.hasOwnProperty.call(state.settings.goals, y));
  const mine = C.piano(state.settings.piano), theirs = C.piano(own.settings.piano), piano = Object.assign({}, mine);
  const pianoDays = Object.keys(theirs).filter(d => theirs[d] > (mine[d] || 0));
  pianoDays.forEach(d => { piano[d] = theirs[d]; });
  const settings = {};
  for (const key of C.SYNCED_SETTINGS) {
    if (!CARRY_OTHERWISE.includes(key) && own.settings[key] !== undefined && own.settings[key] !== null && (raw[key] === undefined || raw[key] === null)) settings[key] = own.settings[key];
  }
  const count = plan.added + plan.updated + plan.changedBooks.length + newGoals.length + (plan.rewardChanged ? 1 : 0) + pianoDays.length + Object.keys(settings).length;
  return count ? { plan, newGoals, piano, pianoDays: pianoDays.length, settings } : null;
}

/** On a reader's device, just after she signed in on it and her books came down: offers to bring the device's own along. */
export async function offerCarry(raw) {
  const a = account(), kid = activeKid();
  if (!a || a.role !== 'reader' || !kid || carryFor() !== kid) return;
  let got;
  try { got = await carryPlan(raw || {}); } catch (e) { return; }   // asks again next time the app opens
  if (!got) { carryDone(); return; }
  carrying = got;
  const { plan } = got, name = activeKidName() || 'her', here = 'this ' + (DEVICE_WORD[deviceKind()] || 'device');
  const lines = [];
  if (plan.added) lines.push(plural(plan.added, 'book') + ' new to ' + name + '’s account');
  if (plan.updated) lines.push(plural(plan.updated, 'book') + ' newer than the account’s copy');
  if (plan.kept) lines.push(plan.kept + ' left as they are (the account has the same or newer)');
  if (plan.booksAdded) lines.push(plural(plan.booksAdded, 'book she added', 'books she added') + ', new to the account');
  if (plan.booksUpdated) lines.push(plural(plan.booksUpdated, 'added book', 'added books') + ' with newer details');
  if (got.newGoals.length) lines.push(plural(got.newGoals.length, 'yearly goal'));
  if (plan.rewardChanged) lines.push('Book money and screen time settings, newer on ' + here);
  if (got.pianoDays) lines.push('Piano check-offs for ' + plural(got.pianoDays, 'day'));
  if (Object.keys(got.settings).length) lines.push(plural(Object.keys(got.settings).length, 'setting') + ' the account doesn’t have yet');
  showBox('Bring ' + here + '’s books along?', '<p>' + esc(here[0].toUpperCase() + here.slice(1)) + ' has books of its own from before ' + esc(name) + ' signed in. Bringing them into her account adds:</p>' +
    '<ul>' + lines.map(l => '<li>' + esc(l) + '</li>').join('') + '</ul>' +
    '<p class="hint">Her account keeps the newer copy of each book. Nothing on ' + esc(here) + ' is deleted, and the reading history that comes with the app stays out.</p>' +
    '<div class="row-actions"><button type="button" class="btn primary" data-act="carry-yes">Bring them along</button><button type="button" class="btn" data-act="carry-no">Leave them here</button></div>');
}

async function bringAlong() {
  const got = carrying;
  carrying = null;
  if (!got) { confirmBox.close(); return; }
  const { plan } = got, here = 'this ' + (DEVICE_WORD[deviceKind()] || 'device');
  try {
    await db.putBooks(plan.changedBooks.map(id => plan.customBooks[id]));
    await db.putRecords(plan.changed.map(id => plan.records[id]));
    if (got.newGoals.length) await saveSetting('goals', plan.goals);
    if (plan.rewardChanged) await saveSetting('reward', plan.reward);
    if (got.pianoDays) await saveSetting('piano', got.piano);
    for (const key of Object.keys(got.settings)) await saveSetting(key, got.settings[key]);
  } catch (e) {
    confirmBox.close();
    showConfirm('Could not bring them along', '<p>This device would not save everything. Nothing is lost: it will ask again the next time the app opens.</p>');
    return;
  }
  carryDone();
  const n = new Set(plan.changed.concat(plan.changedBooks)).size;
  leaveNotice(n ? 'Brought along ' + plural(n, 'book') + ' from ' + here + '.' : 'Brought along ' + here + '’s settings.');
  location.reload();
}

export const actions = {
  export: exportBackup,
  // A backup can carry quiz results and reward settings, so restoring one asks for the grown-up passcode.
  restore: () => asGrownup(() => { const input = $('#restore-file'); input.value = ''; input.click(); }),
  'carry-yes': bringAlong,
  'carry-no': () => { carrying = null; carryDone(); confirmBox.close(); toast('This device’s own books stay where they are.'); }
};

export const changes = {
  'restore-file': t => restoreFile(t.files && t.files[0])
};
