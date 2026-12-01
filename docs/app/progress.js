/* The Progress tab: points and goals, her choices of money or minutes, the book money jar, screen time, the chart, and
 * collections finished. */

import { C, $, esc, today, thisYear, fmtNum, plural, fmtDay, localDay } from './util.js';
import { icon } from './icons.js';
import { collLabel, BOOKS, BY_ID, COLLECTIONS } from './books.js';
import { state, saveUi } from './state.js';
import { main } from './page.js';
import { greeting, revealChip, applySizes, row } from './cards.js';
import { rewardPoints, jarHtml, screenHtml } from './money.js';
import { pianoHtml } from './piano.js';
import { quizLine } from './shelves.js';
import { examTitle } from './cobol.js';
import { arHtml } from './ar.js';
import { metersHtml } from './meters.js';

// ---------------------------------------------------------------------------------------------------------------------
// Where her points came from: every AR quiz, Book Dude test and home-points book, by school year (August to July), and
// how the total that counts for book money and screen time is made. Every entry is shown, so anyone can check it.

const KINDS = { ar: 'AR quizzes', test: 'Book Dude tests', home: 'Home points', spell: 'Spelling Bee' };
let ledgerYear = '';

function ledgerHtml(total) {
  const all = C.ledger(state.records, state.settings.spelling);
  const years = Array.from(new Set(all.map(e => e.year).filter(Boolean).concat(C.schoolYear(today())))).sort().reverse();
  if (ledgerYear !== 'all' && !years.includes(ledgerYear)) ledgerYear = C.schoolYear(today());
  const shown = ledgerYear === 'all' ? all : all.filter(e => e.year === ledgerYear);
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const title = e => (e.kind === 'test' ? cap(examTitle(e.id)) : e.kind === 'spell' ? e.id : BY_ID.has(e.id) ? BY_ID.get(e.id).title : e.id);
  const sum = list => list.reduce((s, e) => s + e.points, 0);
  const groups = Object.keys(KINDS).map(kind => {
    const list = shown.filter(e => e.kind === kind);
    return '<div class="ledger-group"><h3><span>' + KINDS[kind] + '</span><span>' + plural(Math.round(sum(list) * 100) / 100, 'point') + '</span></h3>' + (list.length
      ? '<ol class="ledger-list">' + list.map(e => '<li><span class="l-date">' + (e.date ? esc(fmtDay(e.date)) : 'No date') + '</span><span class="l-title">' + esc(title(e)) +
          '</span><span class="l-pts">+' + fmtNum(e.points) + '</span></li>').join('') + '</ol>'
      : '<p class="hint">None ' + (ledgerYear === 'all' ? 'yet' : 'this school year') + '.</p>') + '</div>';
  }).join('');
  // How the total is made (all time: book money and screen time count every point since the start).
  const cfg = C.reward(state.settings.reward);
  const tests = C.examPoints(state.records), home = C.homePoints(state.records), spell = C.spellPoints(state.settings.spelling).total;
  const ar = Math.round((total - tests - home - spell) * 100) / 100;
  const how = cfg.school !== null
    ? 'AR points from the school’s report (' + fmtNum(cfg.school) + (cfg.schoolNew && Object.keys(cfg.schoolNew).length ? ' plus quizzes from school emails since' : '') + ', above the starting line of ' + fmtNum(cfg.schoolStart) + '): <b>' + fmtNum(ar) + '</b>'
    : 'AR quizzes entered in Book Dude: <b>' + fmtNum(ar) + '</b>';
  return '<section class="panel ledger" id="ledger"><h2 class="section-title">Where your points came from</h2>' +
    '<div class="chips" role="group" aria-label="School year">' + years.map(y =>
      '<button type="button" class="chip" data-act="ledger-year" data-year="' + y + '" aria-pressed="' + (ledgerYear === y) + '">' + y + '</button>').join('') +
      '<button type="button" class="chip" data-act="ledger-year" data-year="all" aria-pressed="' + (ledgerYear === 'all') + '">All time</button></div>' +
    '<p class="ledger-total">' + (ledgerYear === 'all' ? 'All time' : 'School year ' + ledgerYear) + ': <b>' + plural(Math.round(sum(shown) * 100) / 100, 'point') + '</b> from ' + plural(shown.length, 'entry', 'entries') + '.</p>' +
    groups +
    '<div class="ledger-how"><h3>How your points are counted</h3><p>' + how + ' + Book Dude tests: <b>' + fmtNum(tests) + '</b> + home points: <b>' + fmtNum(home) + '</b> + spelling: <b>' + fmtNum(spell) + '</b> = <b>' + plural(total, 'point') + '</b>.</p>' +
      (cfg.school !== null ? '<p class="hint">The AR part is the school’s own total, so it counts every AR quiz, including any Book Dude never heard about. The AR quizzes listed above are the ones that reached Book Dude from the school’s emails or were typed in.</p>' : '') +
    '</div></section>';
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Points earned in the period picked, as a plain number. The one goal is the quarter's, on Maple's meter at the top.
function heroHtml(m, year) {
  return '<section class="hero hero-plain"><div><h2>' + (year ? 'Points earned in ' + year : 'Points earned, all time') + '</h2><div class="big">' + fmtNum(m.earned) + '</div>' +
    '<p class="goal-line">From ' + plural(m.quizzes, 'quiz', 'quizzes') + (year ? ' this year' : ' recorded') + '</p></div></section>';
}

function chartHtml(m, year) {
  let cols;
  if (year) cols = MONTHS.map((label, i) => ({ label, value: m.months[i], books: m.monthsFinished[i] }));
  else {
    const ys = Object.keys(m.years).sort().slice(-8);
    if (!ys.length) return '';
    cols = ys.map(y => ({ label: y, value: m.years[y].earned, books: m.years[y].finished }));
  }
  const max = Math.max(1, ...cols.map(c => c.value));
  const summary = cols.filter(c => c.value || c.books).map(c => c.label + ': ' + fmtNum(c.value) + ' points, ' + plural(c.books, 'book') + ' finished').join('; ') || 'No points or finished books yet.';
  return '<section class="panel"><h2 class="section-title">' + (year ? 'Month by month' : 'Year by year') + '</h2>' +
    '<div class="chart" role="img" aria-label="' + esc(summary) + '" data-cols="' + cols.length + '">' + cols.map(c =>
      '<div class="col" aria-hidden="true"><div class="barv' + (c.value ? '' : ' zero') + '" data-h="' + (c.value / max * 100).toFixed(1) + '">' + (c.value ? '<b>' + fmtNum(c.value) + '</b>' : '') + '</div>' +
      '<div class="m">' + c.label + '<em>' + (c.books || '') + '</em></div></div>').join('') + '</div>' +
    '<div class="legend"><span><i></i>AR points earned (by quiz date)</span><span><i class="gold"></i>Gold number: books finished</span></div></section>';
}

export function renderProgress() {
  const years = C.periods(state.records, today());
  if (state.period !== 'all' && !years.includes(state.period)) state.period = thisYear();
  const year = state.period === 'all' ? '' : state.period;
  const m = C.metrics(BOOKS, state.records, year);
  const when = year ? 'in ' + year : 'all time';

  // Ready for a quiz: every finished book still waiting for its quiz, whatever period is picked under More.
  const awaitingList = Object.keys(state.records).map(id => [BY_ID.get(id), state.records[id]])
    .filter(([b, r]) => b && r.status === 'finished' && r.earnedPoints === null && r.quizScore === null)
    .sort((x, y) => (y[1].finishedDate || '').localeCompare(x[1].finishedDate || ''));

  const finishedAll = new Set(Object.keys(state.records).filter(id => state.records[id].status === 'finished'));
  const colls = COLLECTIONS.map(c => {
    const books = BOOKS.filter(b => b._colls.includes(c));
    const done = books.filter(b => finishedAll.has(b.book_id)).length;
    return '<div class="coll"><div class="coll-top"><span>' + esc(collLabel(c)) + '</span><span>' + done + ' / ' + books.length + '</span></div>' +
      '<span class="bar gold"><i data-w="' + (done / books.length * 100).toFixed(1) + '"></i></span></div>';
  }).join('');

  const hasRecords = Object.keys(state.custom).length > 0 || Object.keys(state.records).some(id => !C.isBlank(state.records[id]));
  const lastExport = state.settings.lastExportAt ? Date.parse(state.settings.lastExportAt) : 0;
  const backupNudge = hasRecords && (!lastExport || Date.now() - lastExport > 30 * 864e5)
    ? '<div class="notice" role="note"><strong>Time for a backup</strong>Your journal lives only on this device. ' + (lastExport ? 'Your last backup was ' + esc(fmtDay(localDay(state.settings.lastExportAt))) + '.' : 'You have not saved a backup yet.') +
      '<div class="row-actions"><button type="button" class="btn small primary" data-act="export">' + icon('download') + 'Save a backup</button></div></div>'
    : '';

  const total = rewardPoints();
  /* Her week first: the quarter's goal and spending on the Pet-o-Meters, books ready for a quiz, then her rewards.
   * The details (AR points by quarter and school year, where her points came from, the period picked, the chart and
   * the collections) wait under More, which stays open or shut while Progress is on screen. */
  const moreOpen = !!$('#progress-more[open]', main);
  main.innerHTML =
    '<header class="view-head"><div><p class="kicker">' + esc(greeting()) + '</p><h1>My progress</h1></div></header>' +
    metersHtml(total) +
    (awaitingList.length ? '<section class="ready-quiz"><h2 class="section-title">Ready for a quiz <small>' + awaitingList.length + '</small></h2><div class="list">' +
      awaitingList.map(([b, r]) => row(b, '<span>' + (r.finishedDate ? 'Finished ' + esc(fmtDay(r.finishedDate)) : 'Finished') + '</span>' + quizLine(b, r))).join('') + '</div></section>' : '') +
    jarHtml(total) +
    screenHtml(total) +
    pianoHtml() +
    backupNudge +
    '<details class="progress-more" id="progress-more"' + (moreOpen ? ' open' : '') + '><summary><span class="set-title">More</span>' +
      '<span class="set-line">AR points by quarter and school year, where your points came from, your books by year, and the collections.</span></summary>' +
    '<div class="stack">' +
    arHtml() +
    ledgerHtml(total) +
    '<div class="chips" role="group" aria-label="Time period">' + years.map(y =>
      '<button type="button" class="chip" data-act="period" data-period="' + y + '" aria-pressed="' + (state.period === y) + '">' + y + '</button>').join('') +
      '<button type="button" class="chip" data-act="period" data-period="all" aria-pressed="' + (state.period === 'all') + '">All time</button></div>' +
      heroHtml(m, year) +
      '<div class="tiles">' +
        '<div class="tile gold"><span class="num">' + m.finished + '</span><span class="lbl">' + (m.finished === 1 ? 'Book' : 'Books') + ' finished</span><span class="sub">' + esc(when) + '</span></div>' +
        '<button type="button" class="tile accent" data-act="shelf-go" data-shelf="reading"><span class="num">' + m.reading + '</span><span class="lbl">Reading now</span><span class="sub">Right now</span></button>' +
        '<div class="tile coral"><span class="num">' + m.awaiting + '</span><span class="lbl">Awaiting quiz entry</span><span class="sub">' +
          (m.awaiting ? (m.potential ? 'Up to ' + fmtNum(m.potential) + ' pts available' : 'No listed points') + (m.unknown ? ' · ' + m.unknown + ' unknown' : '') : 'All caught up') + '</span></div>' +
        '<div class="tile plum"><span class="num">' + m.quizzes + '</span><span class="lbl">' + (m.quizzes === 1 ? 'Quiz' : 'Quizzes') + ' recorded</span><span class="sub">' + esc(when) + '</span></div>' +
      '</div>' +
      (year && m.undated ? '<p class="notice soft" role="note">' + plural(m.undated, 'finished book has', 'finished books have') + ' no finish date, so ' + (m.undated === 1 ? 'it counts' : 'they count') + ' only in All time.</p>' : '') +
      chartHtml(m, year) +
      '<section class="panel"><h2 class="section-title">Collections <small>books finished, all time</small></h2><div class="collections">' + colls + '</div></section>' +
    '</div></details>';
  applySizes(main);
  revealChip($('.chips', main));
  // Fill the jar after it is on screen so it pours in.
  const fillEl = $('.jar-fill', main);
  if (fillEl) requestAnimationFrame(() => requestAnimationFrame(() => { fillEl.style.transform = 'translateY(' + ((1 - Number(fillEl.dataset.fill)) * 104).toFixed(1) + 'px)'; }));
  const chart = $('.chart', main);
  if (chart) chart.style.setProperty('--cols', chart.dataset.cols);
}

export const actions = {
  'ledger-year': el => { ledgerYear = el.dataset.year; const y = window.scrollY; renderProgress(); window.scrollTo(0, y); },
  period: el => { state.period = el.dataset.period; saveUi(); renderProgress(); }
};


