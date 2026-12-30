/* Today: the first screen on a grown-up's phone (the parent side, Phase 4B). Her bank, the screen-time clock and piano
 * (the jobs a grown-up does most, in one card at the top), what she did today, and what's waiting for a grown-up, each
 * job a tap away. It shows only on a phone signed in as a
 * grown-up with a reader open (hasToday); her own devices never show it.
 *
 * Every button here is a job that already lives on Progress, done the same way (the same data-act), so Today adds no
 * new way to change anything. What she did comes from her things in the family account (books, quizzes, spelling,
 * piano) and from the usage record her own devices send (supabase/004_usage.sql), so it is only as current as her
 * device's last save, which the line under the title says. Each line there says what time, from the time kept beside a
 * book's dates (core.js changed) or from that record: only a time Book Dude knows, never a guess. */

import { C, esc, today, fmtNum } from './util.js';
import { icon } from './icons.js';
import { state } from './state.js';
import { main } from './page.js';
import { BY_ID } from './books.js';
import { activeKid, activeKidName, isGrownup, call } from './cloud.js';
import { rewardPoints, screenStatus, money } from './money.js';
import { examTitle } from './cobol.js';
import { allGifts, giftWhat, noteFor, loadNotes } from './gifts.js';

/** Whether this device shows Today: a phone signed in as a grown-up, with a reader open. */
export const hasToday = () => isGrownup() && !!activeKid();

const MINUTE = 60000;
// "Maddy’s", or "Her" before the reader has a name. The name her grown-ups gave her in the account comes first: on
// her own device she can call herself anything ("The Dude").
const hers = () => { const n = activeKidName() || state.settings.readerName; return n ? n + '’s' : 'Her'; };
const clockFmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const dateFmt = new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const dayFmt = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const DEVICES = { ipad: 'iPad', phone: 'phone', tablet: 'tablet', computer: 'computer' };
const title = id => (BY_ID.get(id) || { title: id }).title;
const pts = n => '+' + fmtNum(n) + (n === 1 ? ' pt' : ' pts');
const mins = s => { const m = Math.round(s / 60); return m >= 60 ? Math.floor(m / 60) + ' h ' + (m % 60) + ' min' : m + ' min'; };
const and = list => (list.length < 3 ? list.join(' and ') : list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1]);

// ---------------------------------------------------------------------------------------------------------------------
// What her own devices sent today, fetched when Today shows and at most once a minute after that. Only her devices'
// events (a grown-up's own taps are left out), and only the kinds Today reads.

const usage = { day: '', at: 0, busy: false, ok: false, events: [], last: null };

async function fetchUsage() {
  const midnight = new Date();
  midnight.setHours(0, 0, 0, 0);
  const base = '/rest/v1/usage_events?select=kind,name,at,data&kid_id=eq.' + activeKid() + '&grownup_id=is.null';
  const events = [];
  for (let page = 0; page < 5; page++) {
    const r = await call('GET', base + '&kind=in.(open,screen,activity,search)&at=gte.' + encodeURIComponent(midnight.toISOString()) +
      '&order=at.asc&limit=1000&offset=' + page * 1000);
    if (r.status !== 200 || !Array.isArray(r.json)) return null;
    events.push(...r.json);
    if (r.json.length < 1000) break;
  }
  // The newest event of any kind, today's or older, says when her device last sent anything.
  const r = await call('GET', base + '&order=at.desc&limit=1');
  if (r.status !== 200 || !Array.isArray(r.json)) return null;
  return { events, last: r.json[0] || null };
}

/** Asks the account for today's record (force: even if it asked less than a minute ago), and redraws Today if it changed. */
export async function loadUsage(force) {
  if (!hasToday() || usage.busy) return;
  const day = today();
  if (!force && usage.day === day && Date.now() - usage.at < MINUTE) return;
  usage.busy = true;
  let got = null;
  try { got = await fetchUsage(); } catch (e) { got = null; } finally { usage.busy = false; }
  const before = JSON.stringify([usage.day, usage.ok, usage.events.length, usage.last && usage.last.at]);
  if (usage.day !== day) { usage.events = []; usage.last = null; }
  usage.day = day;
  usage.at = Date.now();
  usage.ok = !!got;
  if (got) { usage.events = got.events; usage.last = got.last; }
  if (state.tab === 'today' && JSON.stringify([usage.day, usage.ok, usage.events.length, usage.last && usage.last.at]) !== before) renderToday();
}

// The day so far, from those events: time in Book Dude, COBOL, the books she looked at, her searches, her device. `at`
// has the times of each thing, oldest first (the events come in that order), with a book's id beside its own.
function summary() {
  const out = { seconds: 0, cobol: 0, tests: 0, books: [], searches: [], device: '', at: { cobol: [], test: [], spelling: [], book: [], search: [] } };
  for (const e of usage.events) {
    const d = e && e.data && typeof e.data === 'object' ? e.data : {};
    if (e.kind === 'open' && DEVICES[d.device]) out.device = d.device;
    else if (e.kind === 'screen' && /^(tab|cobol):/.test(e.name)) out.seconds += Number(d.seconds) || 0;
    else if (e.kind === 'activity' && d.phase === 'end') {
      if (e.name === 'cobol') { out.cobol += Number(d.seconds) || 0; out.at.cobol.push(e.at); }
      else if (e.name === 'quiz' && d.outOf) { out.tests++; out.at.test.push(e.at); }
      else if (e.name === 'game:spelling-bee') out.at.spelling.push(e.at);
      else if (e.name === 'book' && BY_ID.has(d.book)) {
        if (!out.books.includes(d.book)) out.books.push(d.book);
        out.at.book.push({ id: d.book, at: e.at });
      }
    } else if (e.kind === 'search' && typeof d.words === 'string' && d.words) {
      if (!out.searches.includes(d.words)) out.searches.push(d.words);
      out.at.search.push(e.at);
    }
  }
  return out;
}

function agoText(ms) {
  const gone = Date.now() - ms;
  if (gone < MINUTE) return 'just now';
  if (gone < 60 * MINUTE) return Math.floor(gone / MINUTE) + ' min ago';
  return new Date(ms).toDateString() === new Date().toDateString() ? 'at ' + clockFmt.format(ms) : 'on ' + dayFmt.format(ms);
}

// The line under the title: today's date, and when her device last sent anything.
function seenText(u) {
  const date = dateFmt.format(new Date());
  if (!usage.day) return date;
  if (!usage.ok && !usage.last) return date + ' · Can’t reach the family account right now';
  if (!usage.last) return date + ' · Nothing from ' + hers().replace(/^Her$/, 'her') + ' devices yet';
  return date + ' · ' + hers() + ' ' + (DEVICES[u.device] || 'device') + ', last used ' + agoText(Date.parse(usage.last.at));
}

// ---------------------------------------------------------------------------------------------------------------------
// The cards.

const line = (name, what, sub, end) => '<li>' + icon(name) + '<span class="what">' + what + (sub ? '<small>' + sub + '</small>' : '') + '</span>' + (end || '') + '</li>';
const button = (act, label, data) => '<button type="button" class="btn small" data-act="' + act + '"' +
  Object.keys(data || {}).map(k => ' data-' + k + '="' + esc(data[k]) + '"').join('') + '>' + esc(label) + '</button>';

function clockText(t, now) {
  const left = Math.ceil(C.timerLeft(t, now) / MINUTE);
  return C.timerState(t, now, 0) === 'paused' ? 'Paused with ' + left + ' min left' : left + ' min left, until ' + clockFmt.format(C.timerEnds(t));
}

// Piano, checked off 15 minutes at a time. It sits in the Screen time card, with the clock: piano unlocks the weekend's
// cash-in, and the two are the jobs a grown-up does most (audit section e, Dec 3).
function pianoRow(day) {
  const p = C.piano(state.settings.piano), wk = C.pianoWeek(p, day), n = (p[day] || 0) * C.PIANO_STEP;
  return '<ul class="today-lines jobs today-piano">' + line('piano', 'Piano today',
    (n ? fmtNum(n) + ' min' : 'Not checked off yet') + ' · ' + fmtNum(wk.minutes) + ' of ' + wk.goal + ' this week',
    button('piano-add', '+15 min', { day })) + '</ul>';
}

function clockHtml() {
  const cfg = C.reward(state.settings.reward);
  if (!cfg.screen) return '';
  const now = Date.now(), at = new Date(now), st = screenStatus(rewardPoints());
  const t = C.timer(state.settings.timer), s = C.timerState(t, now, 0), going = s === 'running' || s === 'paused';
  const week = C.pianoWeek(state.settings.piano, today()), open = C.cashWindow(at.getDay(), at.getHours());
  const status = going ? (s === 'running' ? 'Clock running' : 'Clock paused')
    : !week.met ? 'Piano first: ' + fmtNum(week.minutes) + ' of ' + week.goal + ' min' : open ? 'Cash-in is open' : 'Cash-in opens Friday';
  return '<section class="panel today-card" aria-labelledby="today-screen">' +
    '<h2 class="today-h" id="today-screen">Screen time <small>' + esc(status) + '</small></h2>' +
    '<p class="today-bank"><b>' + fmtNum(st.owed) + '</b> <span>' + (st.owed === 1 ? 'minute' : 'minutes') + ' in her bank</span></p>' +
    (going ? '<p class="today-clock" id="today-clock">' + icon('clock') + '<span>' + esc(clockText(t, now)) + '</span></p>' : '') +
    '<div class="today-buttons">' + (st.owed ? '<button type="button" class="btn primary" data-act="minutes-given">Cash in</button>' : '') +
      '<button type="button" class="btn" data-act="gift-open" data-kind="30">' + icon('gift') + 'Gift 30</button>' +
      '<button type="button" class="btn" data-act="gift-open" data-kind="60">' + icon('gift') + 'Gift 60</button></div>' +
    pianoRow(today()) +
  '</section>';
}

// "today", "yesterday", or the weekday, for this week's gifts.
function dayWord(iso) {
  const d = new Date(iso), now = new Date(), days = Math.round((new Date(now.toDateString()) - new Date(d.toDateString())) / 864e5);
  return days === 0 ? 'today' : days === 1 ? 'yesterday' : new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(d);
}

// This week's gifts, each with who gave it and the note (a shared one says she sees it), and a way to give another.
function giftsHtml() {
  const since = Date.now() - 7 * 864e5;
  const list = allGifts().filter(g => !g.undone && Date.parse(g.at) >= since);
  const rows = list.slice(0, 6).map(g => {
    const note = noteFor(g.id);
    return line('gift', esc(giftWhat(g)) + ' from ' + esc(g.from) + ', ' + esc(dayWord(g.at)),
      note ? '“' + esc(note) + '”' + (g.say ? ' · she sees why' : '') : g.say ? '“' + esc(g.say) + '” · she sees why' : 'No note',
      g.dollars && !g.minutes ? button('gift-undo', 'Undo', { id: g.id }) : '');
  });
  rows.push(line('gift', 'Give a gift', 'Minutes or money, with a note for you two', button('gift-open', 'Give…', { kind: '30' })));
  const mins = list.reduce((n, g) => n + g.minutes, 0), dollars = list.reduce((n, g) => n + g.dollars, 0);
  const total = [mins ? mins + ' min' : '', dollars ? money(dollars) : ''].filter(Boolean).join(' and ');
  return '<section class="panel today-card" aria-labelledby="today-gifts"><h2 class="today-h" id="today-gifts">Gifts this week' + (total ? ' <small>' + esc(total) + '</small>' : '') + '</h2>' +
    '<ul class="today-lines jobs">' + rows.join('') + '</ul></section>';
}

function didHtml(u) {
  const day = today(), lines = [];
  // One line, with its time under it. `at` is one time, or every time she did it, which says when the last one was. A
  // line whose time Book Dude doesn't know has none, and goes last. `said` goes before a time that isn't when she did it.
  const add = (name, what, at, end, said) => {
    const times = [].concat(at || []), ms = Date.parse(times[times.length - 1]) || 0;
    lines.push({ ms, html: line(name, what, ms ? (said || (times.length > 1 ? 'Last at ' : '')) + clockFmt.format(ms) : '', end) });
  };
  const right = text => '<span class="n">' + text + '</span>';
  // A quiz from the school email is saved when Book Dude picks it up, and that can finish the book too: "Added", not when
  // she took it.
  for (const id of Object.keys(state.records)) {
    const r = state.records[id];
    if (r.finishedDate === day && BY_ID.has(id)) add('check', 'Finished <i>' + esc(title(id)) + '</i>', r.finishedAt, '', r.finishedAt === r.quizAt ? 'Added ' : '');
  }
  // Points from today, as Progress lists them: AR quizzes, Book Dude tests, home points. Spelling gets one line below.
  const ledger = C.ledger(state.records, state.settings.spelling).filter(e => e.date === day);
  for (const e of ledger) {
    const r = state.records[e.id];
    if (e.kind === 'ar') add('star', 'AR quiz: <i>' + esc(title(e.id)) + '</i>', r.quizAt, right(pts(e.points)), 'Added ');
    else if (e.kind === 'test') add('star', 'Book Dude’s ' + esc(examTitle(e.id)), r.quizAt, right(pts(e.points)));
    else if (e.kind === 'home') add('star', 'Home points: <i>' + esc(title(e.id)) + '</i>', r.homeAt, right(pts(e.points)), 'Given ');
  }
  const sp = C.spelling(state.settings.spelling);
  const words = Object.keys(sp.earned).filter(w => sp.earned[w].d === day).length;
  const spellPts = ledger.filter(e => e.kind === 'spell').reduce((n, e) => n + e.points, 0);
  if (words || spellPts) add('spell', 'Spelling BB: ' + (words === 1 ? '1 new word' : fmtNum(words) + ' new words'), u.at.spelling, spellPts ? right(pts(spellPts)) : '');
  for (const id of Object.keys(state.records)) {
    const r = state.records[id];
    if (r.startedDate === day && r.finishedDate !== day && BY_ID.has(id)) add('bookmark', 'Started <i>' + esc(title(id)) + '</i>', r.startedAt);
  }
  if (u.cobol >= 60 || u.tests) add('chat', 'COBOL' + (u.tests ? ', ' + (u.tests === 1 ? '1 test' : u.tests + ' tests') : ''), u.at.cobol.length ? u.at.cobol : u.at.test, u.cobol >= 60 ? right(mins(u.cobol)) : '');
  // The books whose pages she opened, leaving out any already said above.
  const said = new Set(Object.keys(state.records).filter(id => [state.records[id].finishedDate, state.records[id].startedDate, state.records[id].quizDate, state.records[id].homeDate].includes(day)));
  const looked = u.books.filter(id => !said.has(id));
  if (looked.length) add('book', 'Looked at ' + and(looked.slice(0, 3).map(id => '<i>' + esc(title(id)) + '</i>')) + (looked.length > 3 ? ' and more' : ''), u.at.book.filter(b => looked.includes(b.id)).map(b => b.at));
  if (u.searches.length) add('search', 'Searched for ' + and(u.searches.slice(-3).map(w => '“' + esc(w) + '”')), u.at.search);
  lines.sort((a, b) => b.ms - a.ms);   // newest first
  const total = usage.ok && u.seconds >= 60 ? '<small>' + mins(u.seconds) + ' in Book Dude</small>' : '';
  return '<section class="panel today-card" aria-labelledby="today-did"><h2 class="today-h" id="today-did"><span>What she did <span class="today-date">' + dateFmt.format(new Date()) + '</span></span> ' + total + '</h2>' +
    (lines.length ? '<ul class="today-lines">' + lines.map(l => l.html).join('') + '</ul>' : '<p class="hint">Nothing yet today.</p>') + '</section>';
}

function waitHtml() {
  const day = today(), cfg = C.reward(state.settings.reward), lines = [];
  if (cfg.on) {
    const st = C.rewardStatus(C.choices(rewardPoints(), cfg).jarPoints, cfg);
    if (st.owed) {
      const where = String(cfg.where || '').replace(/^your\b/i, 'her');
      lines.push(cfg.perPoint > 0 ? line('cash', esc(money(st.owedMoney)) + ' to deposit', where ? 'Book money, for ' + esc(where) : 'Book money', button('reward-given', 'Deposited'))
        : line('cash', st.owed === 1 ? 'A reward to give' : st.owed + ' rewards to give', esc(String(cfg.prize || '')), button('reward-given', 'Given')));
    }
  }
  const year = C.schoolYear(day), track = C.arTrack(state.settings.arTrack), r = C.arReport(state.records, state.settings.arTrack, year, state.settings.spelling);
  const now = r.quarters[C.quarterOf(day, track) - 1];
  if (now) lines.push(line('school', 'AR points this quarter', fmtNum(now.ar) + ' of ' + fmtNum(r.goal.quarter) + ' so far', button('ar-match', 'Match')));
  if (!lines.length) return '';
  return '<section class="panel today-card" aria-labelledby="today-wait"><h2 class="today-h" id="today-wait">Waiting for you</h2>' +
    '<ul class="today-lines jobs">' + lines.join('') + '</ul></section>';
}

let ticker = 0;
// Every half minute while Today shows: the clock's line and the "last used" line, and a new look at her record.
function tick() {
  if (state.tab !== 'today') { clearInterval(ticker); ticker = 0; return; }
  const seen = document.getElementById('today-seen');
  if (seen) seen.textContent = seenText(summary());
  const clock = document.querySelector('#today-clock span'), t = C.timer(state.settings.timer), now = Date.now();
  if (clock && t && (C.timerState(t, now, 0) === 'running' || C.timerState(t, now, 0) === 'paused')) clock.textContent = clockText(t, now);
  loadUsage(false);
  loadNotes(false, () => { if (state.tab === 'today') renderToday(); });
}

export function renderToday() {
  const u = summary();
  main.innerHTML = '<header class="view-head today-head"><div><h1>Today</h1><p class="hint today-seen" id="today-seen">' + esc(seenText(u)) + '</p></div>' +
      '<button type="button" class="icon-btn" data-act="tab" data-tab="more" aria-label="Settings">' + icon('gear') + '</button></header>' +
    clockHtml() + didHtml(u) + waitHtml() + giftsHtml();
  clearInterval(ticker);
  ticker = setInterval(tick, 30000);
  loadUsage(false);
  loadNotes(false, () => { if (state.tab === 'today') renderToday(); });
}
