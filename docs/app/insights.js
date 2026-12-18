/* How she uses it, for grown-ups: where her time goes, what she starts first, where she gets stuck, and how long the
 * grown-up jobs take, over the last 7 or 30 days. It reads the usage record (supabase/004_usage.sql), which her
 * devices and the grown-ups' phones fill in as they're used (usage.js), works it out with core.js usageReport, and
 * says it in plain sentences with simple bars. It is one of the groups in a grown-up's Settings (more.js), and loads
 * when that group is opened. Only her family's grown-ups can read the record; her devices can't. */

import { C, esc } from './util.js';
import { BY_ID } from './books.js';
import { GAMES } from './games.js';
import { account, activeKid, activeKidName, isGrownup, call } from './cloud.js';

const DAYS = [ 7, 30 ];
const PAGE = 1000;   // the most the account sends in one answer
const PAGES = 20;
// What came back for one reader: 30 days of events, oldest first, the grown-ups' names, and why there are none
// ('offline': the account can't be reached; 'missing': the usage script hasn't been run).
const rec = { kid: '', at: 0, events: [], who: {}, why: '', busy: false, days: 7, partial: false };

// ---------------------------------------------------------------------------------------------------------------------
// Names for the code names in the record.

const TABS = { today: 'Today', explore: 'Explore', shelves: 'Shelves', progress: 'Progress', games: 'Play', cobol: 'COBOL', more: 'Settings' };
const JOBS = {
  'minutes-given': 'Cashing in screen time', 'reward-given': 'Paying out book money', 'gift-open': 'Giving a gift',
  'form-gift': 'Giving a gift', 'gift-undo': 'Taking back a gift', 'timer-plus': 'Adding 15 minutes to the clock',
  'timer-pause': 'Pausing the clock', 'timer-resume': 'Restarting the clock', 'timer-stop': 'Stopping the clock',
  'piano-add': 'Logging piano', 'piano-undo': 'Taking back piano', 'home-points': 'Giving home points',
  'home-change': 'Changing home points', 'home-clear': 'Clearing home points', 'school-update': 'Updating school points',
  'ar-match': 'Matching AR quizzes', 'clear-quiz': 'Clearing a quiz', 'alerts-open': 'Alert settings',
  'change-code': 'Changing the passcode', 'remove-code': 'Removing the passcode', 'parent-mode': 'Opening parent mode',
  restore: 'Restoring a backup', unknown: 'Something else'
};
const words = code => { const w = String(code || '').replace(/^(box|sheet|tab|form):/, '').replace(/[-_:.]+/g, ' ').trim(); return w ? w[0].toUpperCase() + w.slice(1) : 'Something'; };
const gameName = key => { const g = GAMES.find(x => 'game:' + x.id === key); return g ? g.title : key === 'game:other' ? 'A game on another site' : words(key.slice(5)); };
function activityName(key) {
  if (key === 'book') return 'Books';
  if (key === 'cobol') return 'COBOL';
  if (key === 'quiz') return 'A COBOL test';
  if (key === 'none') return 'Nothing (just looked around)';
  if (key.startsWith('game:')) return gameName(key);
  return words(key);
}
function screenName(key) {
  if (key.startsWith('tab:')) return TABS[key.slice(4)] || words(key);
  if (key === 'sheet:book') return 'A book’s page';
  if (key === 'box:passcode') return 'The passcode box';
  if (key.startsWith('cobol:')) return 'COBOL ' + words(key.slice(6)).toLowerCase();
  return words(key) + (key.startsWith('box:') ? ' box' : key.startsWith('sheet:') ? ' page' : '');
}
const jobName = key => JOBS[key] || words(key);

const plural = (n, one, many) => n + ' ' + (n === 1 ? one : many || one + 's');
function duration(seconds) {
  const m = Math.round(seconds / 60);
  if (seconds < 60) return plural(Math.round(seconds), 'second');
  if (m < 60) return plural(m, 'min', 'min');
  const h = Math.floor(m / 60), r = m % 60;
  return h + ' h' + (r ? ' ' + r + ' min' : '');
}

// One row of bars: a label, a bar (inline SVG, so no style attribute is needed) and its value, in words.
function bars(rows, value, say) {
  const top = Math.max(1, ...rows.map(value));
  return '<ul class="bars">' + rows.map(r => {
    const w = Math.max(2, Math.round(value(r) / top * 100));
    return '<li><span class="bar-label">' + esc(r.label) + '</span>' +
      '<svg class="bar" width="100%" height="10" aria-hidden="true"><rect class="bar-track" width="100%" height="10" rx="4"/><rect class="bar-fill" width="' + w + '%" height="10" rx="4"/></svg>' +
      '<span class="bar-value">' + esc(say(r)) + '</span></li>';
  }).join('') + '</ul>';
}
const section = (title, headline, body) => '<h3 class="panel-sub">' + esc(title) + '</h3>' + (headline ? '<p class="insight-head">' + headline + '</p>' : '') + body;
const hint = text => '<p class="hint">' + text + '</p>';

// ---------------------------------------------------------------------------------------------------------------------
// The page.

function timeHtml(t, name) {
  const rows = t.activities.map(a => ({ label: activityName(a.key), key: a.key, value: a.value }));
  const games = rows.filter(r => r.key.startsWith('game:')).reduce((s, r) => s + r.value, 0);
  const reading = rows.filter(r => r.key === 'book').reduce((s, r) => s + r.value, 0);
  let head = '';
  if (rows.length) head = 'Books: <b>' + esc(duration(reading)) + '</b> · Games: <b>' + esc(duration(games)) + '</b>' +
    (rows.some(r => r.key === 'cobol') ? ' · COBOL: <b>' + esc(duration(rows.find(r => r.key === 'cobol').value)) + '</b>' : '');
  let body = rows.length ? bars(rows, r => r.value, r => duration(r.value)) : hint('No time in books, COBOL or games yet in these days.');
  if (t.books.length) body += hint('Most time on: ' + t.books.map(b => esc((BY_ID.get(b.key) || {}).title || 'a book') + ' (' + esc(duration(b.value)) + ')').join(', ') + '.');
  if (t.quizzes.taken) body += hint('COBOL tests: ' + plural(t.quizzes.taken, 'taken', 'taken') + ', ' + t.quizzes.passed + ' passed.');
  if (t.elsewhere.length) body += hint(t.elsewhere.map(g => esc(gameName(g.key)) + ' opened ' + plural(g.value, 'time')).join('; ') + '. (Time on another site isn’t counted here.)');
  const c = t.clock;
  if (c.given || c.ups) body += hint('Screen time given: ' + esc(plural(c.given, 'minute')) + (c.gifts ? ' (' + c.gifts + ' as gifts)' : '') + '. The clock ran out ' + plural(c.ups, 'time') + ' on ' + esc(name) + '’s devices.');
  return section('Where ' + name + '’s time goes', head, body);
}

function firstHtml(f, name) {
  if (!f.opens) return section('What ' + name + ' does first', '', hint('No openings on her devices yet in these days.'));
  const top = f.starts[0];
  const rows = f.starts.slice(0, 6).map(s => ({ label: activityName(s.key), value: s.value }));
  const head = 'Opened Book Dude <b>' + esc(plural(f.opens, 'time')) + '</b>. Most often she starts with <b>' + esc(activityName(top.key)) + '</b>.';
  const how = f.taps || f.seconds ? hint('Getting started usually takes ' + esc(plural(f.taps, 'tap')) + ' and ' + esc(duration(f.seconds)) + '.') : '';
  return section('What ' + name + ' does first', head, bars(rows, r => r.value, r => plural(r.value, 'time')) + how);
}

function stuckHtml(s, name) {
  const parts = [];
  if (s.empty.length) {
    parts.push('<p class="insight-sub">Searches that found nothing <span>(books to think about adding)</span></p>' +
      bars(s.empty.map(e => ({ label: '“' + e.key + '”', value: e.value })), r => r.value, r => plural(r.value, 'time')));
  } else if (s.searches) parts.push(hint(s.searches === 1 ? 'Her one search found something.' : 'All ' + s.searches + ' of her searches found something.'));
  if (s.quick.length) {
    parts.push('<p class="insight-sub">Screens she leaves quickly <span>(usually under 5 seconds)</span></p>' +
      bars(s.quick.map(q => ({ label: screenName(q.key), value: q.visits, seconds: q.seconds })), r => r.value, r => plural(r.value, 'visit') + ', ' + duration(r.seconds)));
  }
  if (s.problems.length) parts.push(hint('Problems the app ran into: ' + s.problems.map(p => esc(words(p.key)) + ' (' + p.value + ')').join(', ') + '.'));
  const head = !s.empty.length && !s.quick.length && !s.problems.length ? 'Nothing stands out. Smooth sailing.' : '';
  return section('Where ' + name + ' gets stuck', head, parts.join(''));
}

function choresHtml(jobs) {
  if (!jobs.length) return section('Grown-up jobs', '', hint('No grown-up jobs in these days.'));
  const slow = jobs.filter(j => j.times >= 2).sort((a, b) => b.seconds - a.seconds)[0];
  const head = 'Done <b>' + esc(plural(jobs.reduce((s, j) => s + j.times, 0), 'time')) + '</b>.' +
    (slow ? ' Slowest to get to: <b>' + esc(jobName(slow.key)) + '</b>, about ' + esc(duration(slow.seconds)) + ' and ' + esc(plural(slow.taps, 'tap')) + '.' : '');
  return section('Grown-up jobs', head,
    bars(jobs.slice(0, 8).map(j => ({ label: jobName(j.key), value: j.times, j })), r => r.value, r => plural(r.value, 'time') + ' · ' + r.j.who.join(', ')) +
    hint('Time to get to a job counts from opening the app (or the last job), so it includes looking around first.'));
}

export function insightsHtml() {
  const kid = activeKid(), name = activeKidName() || 'her';
  if (!account() || !isGrownup() || !kid) return hint('This comes from the family account. Sign in as a grown-up under Family and this device to see it.');
  const lead = hint('How ' + esc(name) + ' uses Book Dude, from what her devices and your phones note as they’re used. Nothing she types is kept, besides her searches.');
  const pick = '<div class="seg" role="group" aria-label="Days">' + DAYS.map(d =>
    '<button type="button" data-act="usage-days" data-days="' + d + '" aria-pressed="' + (rec.days === d) + '">Last ' + d + ' days</button>').join('') + '</div>';
  if (rec.kid !== kid || (rec.busy && !rec.at)) return lead + pick + '<p class="hint" id="insights-state">Loading…</p>';
  if (rec.why === 'missing') return lead + '<p class="hint" id="insights-state">Not recording yet. To start, an admin runs supabase/004_usage.sql once in the Supabase SQL Editor.</p>';
  if (rec.why === 'offline' && !rec.events.length) return lead + pick + '<p class="hint" id="insights-state">Can’t reach the family account right now. Try again in a minute.</p>';
  const r = C.usageReport(rec.events, Date.now() - rec.days * 864e5, rec.who);
  if (!r.events) return lead + pick + '<p class="hint" id="insights-state">Nothing noted in these days yet. It fills in as she uses Book Dude.</p>';
  return lead + pick + '<div id="insights">' + timeHtml(r.time, name) + firstHtml(r.first, name) + stuckHtml(r.stuck, name) + choresHtml(r.chores) + '</div>' +
    (rec.partial ? hint('That’s a lot of activity: this shows the newest part of it.') : '');
}

export function setDays(d) { if (DAYS.includes(d)) rec.days = d; }

/** Her last 30 days from the account, at most once every 5 minutes unless `force`; `done` runs once it's in. */
export async function loadInsights(force, done) {
  const kid = activeKid();
  if (!isGrownup() || !kid || rec.busy) return;
  if (!force && rec.kid === kid && Date.now() - rec.at < 300000) return;
  rec.busy = true;
  if (rec.kid !== kid) Object.assign(rec, { kid, at: 0, events: [], who: {}, why: '', partial: false });
  try {
    const since = new Date(Date.now() - 30 * 864e5).toISOString();
    const kinds = 'or=(kind.in.(open,screen,search,activity,clock,task,problem),and(kind.eq.tap,name.eq.play-elsewhere))';
    const got = [];
    let why = '', partial = false;
    for (let p = 0; p < PAGES; p++) {
      const r = await call('GET', '/rest/v1/usage_events?select=kind,name,at,data,grownup_id&kid_id=eq.' + kid + '&at=gte.' + encodeURIComponent(since) +
        '&' + kinds + '&order=at.desc,id.desc&limit=' + PAGE + '&offset=' + p * PAGE);
      if (r.status === 404 || (r.json && /PGRST205|42P01/.test(String(r.json.code)))) { why = 'missing'; break; }
      if (r.status !== 200 || !Array.isArray(r.json)) { why = 'offline'; break; }
      got.push(...r.json);
      if (r.json.length < PAGE) break;
      if (p === PAGES - 1) partial = true;
    }
    const people = await call('GET', '/rest/v1/grownups?select=user_id,name');
    const who = {};
    if (people.status === 200 && Array.isArray(people.json)) people.json.forEach(g => { who[g.user_id] = g.name; });
    rec.at = Date.now();
    if (why && !got.length) Object.assign(rec, { why, events: why === 'missing' ? [] : rec.events });
    else Object.assign(rec, { events: got.reverse(), who, why: '', partial });
  } catch (e) {
    rec.at = Date.now();
    rec.why = 'offline';
  } finally { rec.busy = false; }
  if (done) done();
}
