/* Settings (the More tab): her name and color, the visiting pets, book money settings, backups, and how this device is
 * doing. On a grown-up's phone, setup only, in groups (renderSetup below). */

import { C, $, $$, esc, plural, fmtDay, localDay, DUDE, CREW, fill } from './util.js';
import { faceHtml } from './dude-talk.js';
import { icon } from './icons.js';
import { CATALOG_BOOKS } from './books.js';
import { state, saveSetting } from './state.js';
import { main, toast } from './page.js';
import { greeting } from './cards.js';
import { rewardPanelHtml, schoolPanelHtml } from './money.js';
import { alertsPanelHtml } from './alerts.js';
import { coversItem } from './offline.js';
import { accountPanelHtml } from './account.js';
import { guideButtonHtml } from './guide.js';
import { activeKid, activeKidName, isGrownup } from './cloud.js';
import { changesHtml, loadChanges } from './changes.js';
import { insightsHtml, loadInsights, setDays } from './insights.js';
import { hasToday } from './today.js';
import { grownupHere, parentOn, parentPanelHtml } from './grownup.js';
import { APP_VERSION } from './version.js';

export const ACCENTS = { emerald: 'Emerald', leather: 'Leather', rug: 'Rug red', brass: 'Brass', ivy: 'Ivy', teal: 'Teal', navy: 'Navy', plum: 'Plum', berry: 'Berry' };

// One of the Reading Room's pets wanders by each time the app opens (docs/pets.js, with the crew from docs/crew.js).
export function startPets() {
  if (state.settings.pets && window.BookPets) window.BookPets.start({ dog: DUDE.dog, cat: DUDE.cat });
}
function petsHint() {
  const P = window.BookPets;
  const names = (P ? P.pets : []).map(id => { const c = CREW.find(x => x.id === id); return c ? fill(c.name) : 'the ' + (P.kinds[id] || 'pet'); });
  const list = names.length > 1 ? names.slice(0, -1).join(', ') + ', and ' + names[names.length - 1] : names.join('') || 'The pets';
  return list.charAt(0).toUpperCase() + list.slice(1) + ' take turns visiting, one each time the app opens. Tap one to hear from it.';
}

// What Settings counts up for its panels.
function facts() {
  const total = Object.keys(state.records).filter(id => !C.isExam(id) && !C.isBlank(state.records[id])).length;
  const withPoints = CATALOG_BOOKS.filter(b => b._points !== null).length;
  const added = Object.keys(state.custom).length;
  const fromHistory = Object.keys(state.custom).filter(id => id.startsWith('mine:ar-')).length;
  const standalone = navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
  const reader = activeKid() ? activeKidName() || 'This reader' : '';
  return { total, withPoints, added, fromHistory, standalone, reader };
}

function backupsHtml({ total, added, reader }) {
  return '<section class="panel"><h2>Backups</h2><p class="lead">' + (reader
    ? esc(reader) + '’s shelves, notes, quiz points, and added books are saved on this device and in the family account. A backup file is an extra copy to keep, and a way to bring books in from another Book Dude.'
    : 'Your shelves, notes, quiz points, and the books you added are saved only on this device. A backup file lets you move them to a new device or get them back if something goes wrong.') + '</p>' +
    '<p class="hint">' + (state.settings.lastExportAt ? 'Last backup: ' + esc(fmtDay(localDay(state.settings.lastExportAt))) : 'No backup saved yet.') + ' · ' + plural(total, 'book record') + (added ? ' and ' + plural(added, 'added book') : '') + ' on this device.</p>' +
    '<div class="row-actions"><button type="button" class="btn primary" data-act="export">' + icon('download') + 'Save a backup</button>' +
    (grownupHere() ? '<button type="button" class="btn" data-act="restore">' + icon('upload') + 'Restore from backup</button>' : '') + '</div>' +
    '<input type="file" id="restore-file" accept=".json,application/json" hidden>' +
    '<p class="hint">Restoring adds books from the file and keeps whichever copy of each book was changed most recently. Nothing is deleted. Backup files contain your notes in plain text, so keep them somewhere private.</p>' +
  '</section>';
}

function deviceHtml({ standalone, reader }) {
  const offline = {
    ready: ['ok', 'Ready offline', 'The app and book list are saved on this device.'],
    saving: ['', 'Saving for offline…', 'Keep the app open on Wi-Fi for a moment.'],
    checking: ['', 'Checking offline support…', ''],
    unsupported: ['warn', 'Offline mode is off here', 'Open the published website over https to use the app offline.'],
    failed: ['warn', 'Could not save for offline', 'Open the app again while online.']
  }[state.offline];
  const item = (kind, title, text) => '<li><span class="ico ' + kind + '">' + icon(kind === 'ok' ? 'ok' : kind === 'warn' ? 'alert' : 'info') + '</span><span><b>' + title + '</b>' + (text ? '<br><span class="hint">' + text + '</span>' : '') + '</span></li>';
  return '<section class="panel"><h2>This device</h2><ul class="status-list">' +
    item(offline[0], offline[1], offline[2]) +
    (state.storage === 'memory' ? item('warn', 'Not saving', 'This browser is blocking storage (Private Browsing can do this). Changes will be lost when the app closes.') :
      state.persisted === true ? item('ok', 'Storage protected', 'This device has agreed to keep your journal.') :
      reader ? item('ok', 'Saved to the family account', 'This device keeps a copy to work offline. Clearing website data or deleting the app removes only the copy.') :
      item('', 'Saved on this device', 'Clearing website data or deleting the app removes your journal. Save backups now and then.')) +
    coversItem(item) +
    (standalone ? item('ok', 'Installed', 'Running from the Home Screen.') : item('', 'Running in the browser', 'For the best experience, add the app to your Home Screen: tap Share, then Add to Home Screen. The Home Screen app keeps its own separate journal.')) +
    item('', 'App version ' + APP_VERSION, 'A new version switches over by itself the next time the app opens.') +
  '</ul></section>';
}

function aboutHtml({ withPoints, added, fromHistory }) {
  return '<section class="panel"><h2>About the books</h2><p class="lead">' + plural(CATALOG_BOOKS.length, 'book') + ' from Newbery, Beehive, Printz, Pulitzer, Carnegie, National Book Award, and classics lists. ' +
    withPoints + ' have AR details from a checked source; the other ' + (CATALOG_BOOKS.length - withPoints) + ' are not verified yet, and a blank never means zero.' +
    (fromHistory ? ' Your AR reading history adds ' + plural(fromHistory, 'more book') + (added > fromHistory ? ', and you added ' + plural(added - fromHistory, 'book') + ' yourself.' : '.') :
      added ? ' You added ' + plural(added, 'more book') + ' yourself.' : '') + '</p>' +
    '<p class="hint">Always confirm the quiz and edition with your school before counting points. Amazon and Open Library ratings were collected in October 2026; the original list’s scores came with the list and their source was never confirmed. Each book shows where its information came from.</p></section>';
}

const PRIVACY = '<section class="panel"><h2>Privacy</h2><p class="lead">No ads, and nothing goes to anyone outside the family. Book Dude keeps a simple record of how it’s used, for the family’s grown-ups: which screens and buttons, for how long, and searches, never notes, chats or anything else typed. On a device that isn’t signed in, nothing you write leaves it unless you save a backup file or share something yourself. Signed in to a family account, a reader’s shelves, notes, points and settings are also kept in that account, where only their own family can read them, and the record of how it’s used goes there too, where only the grown-ups can read it. Sharing opens Messages, Mail, or another app with the message filled in, so you see it before it sends. Links to book sources open other websites. Covers for books from her reading history load from Open Library while online, which sees only which cover is asked for. Find the cover, on a book you added, sends that book’s title and author to Open Library’s search.</p></section>';

export function renderMore() {
  if (hasToday() || parentOn()) { renderSetup(); return; }
  const f = facts();
  main.innerHTML =
    '<header class="view-head"><div><p class="kicker">' + esc(greeting()) + '</p><h1>Settings</h1></div></header>' +
    guideButtonHtml() +
    '<div class="settings-grid">' +
    '<div>' +
      '<section class="panel meet"><span class="faces">' + CREW.filter(c => c.id !== 'dude').sort((a, b) => !!b.season - !!a.season).slice(0, 6).map(c => faceHtml(c, 'mini')).join('') + '</span><div><h2>The crew</h2>' +
        '<p class="lead">The crew runs the Reading Room: spelling, games, points, the clock, the search, and a little mischief. The Dude handles the cardigans.</p>' +
        '<div class="row-actions"><button type="button" class="btn small primary" data-act="story">Meet the crew</button></div></div></section>' +
      accountPanelHtml() +
      '<section class="panel"><h2>Make it yours</h2><div class="stack">' +
        '<label class="field"><span>Your name</span><input id="reader-name" class="input" type="text" maxlength="40" autocomplete="given-name" placeholder="What should the app call you?" value="' + esc(state.settings.readerName) + '"></label>' +
        '<div class="field"><span class="label" id="accent-label">Color</span><div class="accents" role="group" aria-labelledby="accent-label">' + Object.keys(ACCENTS).map(a =>
          '<button type="button" data-act="accent" data-accent="' + a + '" aria-label="' + ACCENTS[a] + '" aria-pressed="' + (state.settings.accent === a) + '"></button>').join('') + '</div></div>' +
        '<div class="field"><label class="switch"><input type="checkbox" id="pets-on"' + (state.settings.pets ? ' checked' : '') + '> Visiting pets</label><p class="hint">' + esc(petsHint()) + '</p></div>' +
      '</div></section>' +
      (grownupHere() ? rewardPanelHtml() + alertsPanelHtml() : parentPanelHtml()) +
      backupsHtml(f) +
    '</div><div>' +
      deviceHtml(f) +
      aboutHtml(f) +
      PRIVACY +
    '</div></div>';
}

/* On a grown-up's phone, the one that opens on Today, Settings is setup only: groups that open with a tap, each
 * with one plain sentence. The daily jobs are on Today, and her own choices (her name, color and pets, and meeting the
 * crew) stay on her devices. A group stays open or shut while Settings is on screen, and every visit starts shut. */
const GROUPS = [
  ['rewards', 'Rewards', 'How her points turn into book money and screen time, and the grown-up passcode.', () => rewardPanelHtml(true)],
  ['school', 'School', 'Her quiz results from school: the email link and her AR report total.', () => schoolPanelHtml()],
  ['alerts', 'Alerts', 'A phone alert when the screen-time clock starts, changes and runs out.', () => alertsPanelHtml()],
  ['family', 'Family and this device', 'Who’s signed in, backups, and how this phone is doing.',
    f => accountPanelHtml() + backupsHtml(f) + deviceHtml(f) + aboutHtml(f) + PRIVACY],
  // Only on a grown-up's own sign-in: her devices, even in parent mode, can't read it.
  ['changes', 'Recent changes', 'Who changed which setting, and what it was before and after.', () => '<section class="panel">' + changesHtml() + '</section>', () => isGrownup()],
  ['usage', 'How she uses it', 'Where her time goes, what she starts first, where she gets stuck, and your jobs.', () => '<section class="panel">' + insightsHtml() + '</section>', () => isGrownup()]
];

// Recent changes load when their group opens, and fill it in when they arrive.
const fillChanges = () => { const body = $('details.set-group[data-group="changes"][open] .set-body', main); if (body) body.innerHTML = '<section class="panel">' + changesHtml() + '</section>'; };
// How she uses it: the same, and its 7 or 30 days switch.
const fillInsights = () => { const body = $('details.set-group[data-group="usage"][open] .set-body', main); if (body) body.innerHTML = '<section class="panel">' + insightsHtml() + '</section>'; };
main.addEventListener('toggle', e => {
  if (e.target.matches && e.target.matches('details.set-group[data-group="changes"]') && e.target.open) { fillChanges(); loadChanges(false, fillChanges); }
  if (e.target.matches && e.target.matches('details.set-group[data-group="usage"]') && e.target.open) { fillInsights(); loadInsights(false, fillInsights); }
}, true);

function renderSetup() {
  const open = new Set($$('details.set-group[open]', main).map(d => d.dataset.group));
  const f = facts();
  main.innerHTML =
    '<header class="view-head"><div><p class="kicker">Setup for ' + esc(activeKidName() || state.settings.readerName || 'her') + '</p><h1>Settings</h1></div></header>' +
    GROUPS.filter(g => !g[4] || g[4]()).map(([id, title, line, html]) => '<details class="set-group" data-group="' + id + '"' + (open.has(id) ? ' open' : '') + '>' +
      '<summary><span class="set-title">' + title + '</span><span class="set-line">' + line + '</span></summary>' +
      '<div class="set-body">' + html(f) + '</div></details>').join('') +
    '<div class="row-actions set-foot"><button type="button" class="btn small" data-act="guide">How Book Dude works</button></div>';
}

export function applyAccent() {
  document.documentElement.dataset.accent = state.settings.accent || 'emerald';
}

export const actions = {
  'usage-days': el => { setDays(Number(el.dataset.days)); fillInsights(); },
  accent: async el => {
    await saveSetting('accent', el.dataset.accent);
    applyAccent();
    $$('[data-act="accent"]').forEach(b => b.setAttribute('aria-pressed', String(b === el)));
  }
};

export const changes = {
  'pets-on': async t => {
    await saveSetting('pets', t.checked);
    if (t.checked) startPets();
    else if (window.BookPets) window.BookPets.stop();
    toast(t.checked ? 'A pet is on the way.' : 'The pets are taking a nap.');
  },
  'reader-name': async t => {
    await saveSetting('readerName', t.value.trim().slice(0, 40));
    toast(state.settings.readerName ? 'Hi, ' + state.settings.readerName + '!' : 'Name removed.');
  }
};
