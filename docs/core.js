/* Reading Room core: records, dashboard math, and backups. No DOM access, so tests run it in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ReadingCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const STATUSES = ['want', 'reading', 'finished', 'paused'];
  const BACKUP_VERSION = 1;
  const UNSAFE_IDS = ['__proto__', 'constructor', 'prototype'];
  const ID_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
  const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  const NUMBER_RE = /^\s*\d+(\.\d+)?\s*$/;
  // quizScore is the percent from an AR quiz, for books from her reading history (which have no points earned here).
  // homePoints: points a grown-up gave for a book with no AR quiz (counted on top, like Book Dude's own tests).
  const LIMITS = { earnedPoints: 999, progress: 100, rating: 5, quizScore: 100, homePoints: 99 };
  const DATE_FIELDS = ['startedDate', 'finishedDate', 'quizDate', 'homeDate'];
  // Each date can have the time of day beside it, when Book Dude saw it happen: startedAt, finishedAt, quizAt, homeAt.
  const timeOf = field => field.replace('Date', 'At');
  // Books the reader adds herself get IDs with this prefix; the catalog never uses it.
  const CUSTOM_PREFIX = 'mine:';
  // Book Dude's own tests (COBOL's history test is "exam:cobol") are records with this prefix: earnedPoints, quizScore
  // and quizDate, and nothing else. Their points count for rewards like AR points, but they aren't AR quizzes.
  const EXAM_PREFIX = 'exam:';
  const CUSTOM_TEXT = { title: 200, author: 200, description: 2000 };
  const CUSTOM_NUMBERS = { ar_level: 20, ar_points: 999 };
  // A cover photo she took, already shrunk on the device (about 40 KB). Anything else is dropped.
  const PHOTO_MAX = 400000;
  const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const isPlain = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const round = n => Math.round(n * 100) / 100;

  class BackupError extends Error {}

  /** A real calendar date as YYYY-MM-DD, or '' (2026-02-29 is not a date). */
  function day(value) {
    if (typeof value !== 'string') return '';
    const m = DAY_RE.exec(value.trim());
    if (!m) return '';
    const y = +m[1], mo = +m[2], d = +m[3];
    const date = new Date(Date.UTC(y, mo - 1, d));
    return y >= 1000 && date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d ? m[0] : '';
  }

  /** null when blank, a number when valid, NaN when present but invalid. */
  function amount(value, max) {
    if (value === null || value === undefined || value === '') return null;
    let n = NaN;
    if (typeof value === 'number') n = value;
    else if (typeof value === 'string' && NUMBER_RE.test(value)) n = Number(value);
    return Number.isFinite(n) && n >= 0 && n <= max ? n : NaN;
  }

  function stamp(value) {
    if (typeof value === 'number' && Number.isFinite(value)) return new Date(value).toISOString();
    return typeof value === 'string' && !Number.isNaN(Date.parse(value)) ? value : '';
  }

  /** A complete, JSON-safe personal record. Blank stays blank: null points are "no quiz result yet". */
  function entry(o) {
    o = isPlain(o) ? o : {};
    const num = field => { const n = amount(o[field], LIMITS[field]); return Number.isNaN(n) ? null : n; };
    const out = {
      id: typeof o.id === 'string' ? o.id : '',
      status: STATUSES.includes(o.status) ? o.status : '',
      favorite: o.favorite === true,
      note: typeof o.note === 'string' ? o.note : '',
      progress: num('progress'),
      rating: num('rating'),
      startedDate: day(o.startedDate),
      finishedDate: day(o.finishedDate),
      earnedPoints: num('earnedPoints'),
      quizScore: num('quizScore'),
      quizDate: day(o.quizDate),
      homePoints: num('homePoints'),
      homeDate: day(o.homeDate),
      updatedAt: stamp(o.updatedAt)
    };
    for (const field of DATE_FIELDS) { const t = out[field] && stamp(o[timeOf(field)]); if (t) out[timeOf(field)] = t; }
    return out;
  }

  /**
   * A book's record after a change made at `now` (in milliseconds), on the device's own day `today`. A date the change
   * puts on today gets the time beside it, for "What she did" on the grown-ups' Today. Later changes leave that time
   * alone, so a note added at 8 PM doesn't say she finished the book at 8 PM; a date on any other day has no time.
   */
  function changed(r, patch, now, today) {
    const at = new Date(now).toISOString();
    const next = Object.assign({}, r, patch, { updatedAt: at });
    for (const field of DATE_FIELDS) if (next[field] !== r[field]) next[timeOf(field)] = next[field] === today ? at : '';
    return entry(next);
  }

  /** True when a record holds nothing worth keeping. */
  function isBlank(r) {
    return !r.status && !r.favorite && !r.note.trim() && r.progress === null && r.rating === null &&
      !r.startedDate && !r.finishedDate && r.earnedPoints === null && r.quizScore === null && !r.quizDate && r.homePoints === null;
  }

  function safeId(id) {
    return typeof id === 'string' && ID_RE.test(id) && !UNSAFE_IDS.includes(id);
  }

  function knownPoints(book) {
    const n = book ? amount(book.ar_points, Infinity) : null;
    return typeof n === 'number' && !Number.isNaN(n) ? n : null;
  }

  const REWARD_DEFAULT = { on: true, every: 10, perPoint: 1, where: 'your Greenlight account', prize: 'a trip to Barnes & Noble', paid: 0 };
  // Screen time: minutes for every 10 points, extra minutes for each Reading Room book she finishes,
  // and books with an extra of their own instead.
  const SCREEN_DEFAULT = { screen: true, minutes: 60, bonus: 30, special: { 'bridge-to-terabithia--katherine-paterson': 60 } };

  /**
   * The grown-up passcode as it is saved: a short fingerprint of the four digits, so the digits themselves never sit
   * in the journal or a backup file. (It keeps a curious kid out, not a programmer.)
   */
  function codeHash(code) {
    const s = 'book-dude-grown-up:' + String(code);
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return ('0000000' + (h >>> 0).toString(16)).slice(-8);
  }

  /** Books with their own screen-time extra: { book_id: minutes }. Anything unreadable is dropped. */
  function specialBooks(v) {
    if (!isPlain(v)) return Object.assign({}, SCREEN_DEFAULT.special);
    const out = {};
    for (const id of Object.keys(v)) {
      const n = amount(v[id], 1000);
      if (safeId(id) && typeof n === 'number' && Number.isInteger(n)) out[id] = n;
    }
    return out;
  }

  /**
   * Book-money and screen-time settings.
   * Book money: every `every` AR points pays out: `perPoint` dollars a point into `where`,
   * or, with perPoint 0, the non-money `prize`. `paid` counts payouts already made.
   * School points: once a grown-up types in her total from the school's AR report (`school`, on `schoolDate`),
   * the points above `schoolStart` (her total when the deal started) are the ones that count. Quizzes that arrive
   * from the school's emails after that are counted on top (`schoolNew`: quiz id to points) until a grown-up types a
   * new total, which already includes them.
   * Her choices: every 10 points is one choice, 10 points' worth of book money (`toJar`) or `minutes` of screen time
   * (`toMinutes`); the counts are the choices she has made.
   * Screen time: the minutes she chose, plus `bonus` minutes for each Reading Room book she finishes on or
   * after `since` (a book in `special` earns its own minutes instead). `given` counts minutes already handed over.
   * Grown-up passcode: `code` is its fingerprint (blank when there is none); `codeReset` is the day it was last reset
   * with "Forgot the passcode?".
   */
  function reward(o) {
    o = isPlain(o) ? o : {};
    const whole = (v, min, max, fallback) => {
      const n = amount(v, max);
      return typeof n === 'number' && !Number.isNaN(n) && Number.isInteger(n) && n >= min ? n : fallback;
    };
    const points = (v, fallback) => { const n = amount(v, 100000); return typeof n === 'number' && !Number.isNaN(n) ? round(n) : fallback; };
    return {
      on: o.on === undefined ? REWARD_DEFAULT.on : o.on === true,
      every: whole(o.every, 1, 10000, REWARD_DEFAULT.every),
      perPoint: (() => { const n = amount(o.perPoint, 1000); return typeof n === 'number' && !Number.isNaN(n) ? round(n) : REWARD_DEFAULT.perPoint; })(),
      where: typeof o.where === 'string' && o.where.trim() ? o.where.trim().slice(0, 60) : REWARD_DEFAULT.where,
      prize: typeof o.prize === 'string' && o.prize.trim() ? o.prize.trim().slice(0, 80) : REWARD_DEFAULT.prize,
      paid: whole(o.paid, 0, 10000, REWARD_DEFAULT.paid),
      school: points(o.school, null),
      schoolStart: points(o.schoolStart, 0),
      schoolDate: day(o.schoolDate),
      schoolNew: schoolNew(o.schoolNew),
      screen: o.screen === undefined ? SCREEN_DEFAULT.screen : o.screen === true,
      minutes: whole(o.minutes, 0, 1000, SCREEN_DEFAULT.minutes),
      bonus: whole(o.bonus, 0, 1000, SCREEN_DEFAULT.bonus),
      special: specialBooks(o.special),
      toJar: whole(o.toJar, 0, 100000, 0),
      toMinutes: whole(o.toMinutes, 0, 100000, 0),
      given: whole(o.given, 0, 1000000, 0),
      since: day(o.since),
      code: typeof o.code === 'string' && /^[0-9a-f]{8}$/.test(o.code) ? o.code : '',
      codeReset: day(o.codeReset),
      updatedAt: stamp(o.updatedAt)
    };
  }

  /** Quizzes from the school's emails since the last typed school total: { quiz id: points }, at most 500. */
  function schoolNew(o) {
    const out = {};
    if (!isPlain(o)) return out;
    for (const id of Object.keys(o).slice(0, 500)) {
      const n = amount(o[id], 1000);
      if (id.length <= 120 && typeof n === 'number' && !Number.isNaN(n) && n >= 0) out[id] = round(n);
    }
    return out;
  }

  const isExam = id => String(id).startsWith(EXAM_PREFIX);

  /**
   * Home points: points a grown-up gave for books with no AR quiz. They count for book money and screen time
   * on top of everything else (a school total doesn't know about them), and never as AR points.
   */
  function homePoints(records) {
    let sum = 0;
    for (const id of Object.keys(records || {})) {
      const r = records[id];
      if (r && typeof r.homePoints === 'number' && !isExam(id)) sum += r.homePoints;
    }
    return round(sum);
  }


  /* ---- Bobby Joe's Spelling Bee ---- */

  // The three lists and their words, harder as they go, and what they pay: points per 10 gems, and a bonus for every word.
  const SPELL_LEVELS = { one: { name: 'One Bee', size: 150, rate: 1, bonus: 5 }, two: { name: 'Two Bee', size: 150, rate: 2, bonus: 10 },
    three: { name: 'Three Bee', size: 150, rate: 3, bonus: 15 } };
  const SPELL_STREAKS = [10, 25, 50];

  /**
   * Her spelling, checked: the game's own state (p: { word: [right in a row, has gem, misses] }, best: { level: streak },
   * set: settings, t: when it was saved), plus what pays: earned: { word: { lv, d, cb } }, the first time each word
   * became a gem (cb: it was a comeback, a word she had missed before), and streaks: { 10|25|50: day }, the first day
   * she spelled that many in a row in Bee mode.
   */
  function spelling(o) {
    o = isPlain(o) ? o : {};
    const word = k => typeof k === 'string' && k.length > 0 && k.length <= 60;
    const p = {}, earned = {}, streaks = {}, best = {};
    if (isPlain(o.p)) for (const k of Object.keys(o.p).slice(0, 3000)) {
      const v = o.p[k];
      if (word(k) && Array.isArray(v) && v.length === 3 && v.every(n => Number.isInteger(n) && n >= 0 && n < 100000)) p[k] = [v[0], v[1] ? 1 : 0, v[2]];
    }
    if (isPlain(o.earned)) for (const k of Object.keys(o.earned).slice(0, 3000)) {
      const v = o.earned[k];
      if (word(k) && isPlain(v) && has(SPELL_LEVELS, v.lv) && day(v.d) === v.d) earned[k] = { lv: v.lv, d: v.d, cb: v.cb ? 1 : 0 };
    }
    if (isPlain(o.streaks)) for (const n of SPELL_STREAKS) if (day(o.streaks[n]) === o.streaks[n]) streaks[n] = o.streaks[n];
    if (isPlain(o.best)) for (const k of Object.keys(SPELL_LEVELS).concat('all')) if (Number.isInteger(o.best[k]) && o.best[k] >= 0) best[k] = o.best[k];
    const set = isPlain(o.set) ? JSON.parse(JSON.stringify(o.set)) : {};
    const t = Number.isFinite(o.t) && o.t > 0 ? o.t : 0;
    return { p, best, set, t, earned, streaks };
  }

  /**
   * Two copies of her spelling put together (this device's and the account's): what pays is never lost (every word's
   * first gem, the earliest copy of it; every streak, its first day), and the game's own state comes from whichever
   * copy was saved last.
   */
  function spellMerge(a, b) {
    a = spelling(a); b = spelling(b);
    const newer = b.t > a.t ? b : a, out = { p: newer.p, best: newer.best, set: newer.set, t: newer.t, earned: {}, streaks: {} };
    for (const side of [a, b]) {
      for (const k of Object.keys(side.earned)) { const v = side.earned[k], w = out.earned[k]; if (!w || v.d < w.d) out.earned[k] = v; }
      for (const n of Object.keys(side.streaks)) if (!out.streaks[n] || side.streaks[n] < out.streaks[n]) out.streaks[n] = side.streaks[n];
    }
    out.best = Object.assign({}, newer.best);
    for (const k of Object.keys(SPELL_LEVELS)) { const m = Math.max(a.best[k] || 0, b.best[k] || 0); if (m) out.best[k] = m; }
    return out;
  }

  /**
   * The points her spelling earned, each on the day it was earned: for each list, `rate` points for every 10 gems (a
   * comeback gem counts twice), the list's bonus the day she has every word in it, and 1 point for each streak.
   * Each word pays once, the first time it becomes a gem; missing it later never takes points back.
   */
  function spellPoints(o) {
    const sp = spelling(o), entries = [], gems = {}, credits = {};
    for (const k of Object.keys(SPELL_LEVELS)) { gems[k] = 0; credits[k] = 0; }
    const list = Object.keys(sp.earned).map(w => Object.assign({ w }, sp.earned[w])).sort((x, y) => x.d.localeCompare(y.d) || (x.w < y.w ? -1 : 1));
    for (const g of list) {
      const L = SPELL_LEVELS[g.lv], before = Math.floor(credits[g.lv] / 10);
      gems[g.lv]++; credits[g.lv] += g.cb ? 2 : 1;
      const tens = Math.floor(credits[g.lv] / 10) - before;
      // One line a day for each list's gems, however many points they made that day.
      const same = entries.find(e => e.id === L.name + ' gems' && e.date === g.d);
      if (tens > 0) { if (same) same.points += tens * L.rate; else entries.push({ kind: 'spell', id: L.name + ' gems', date: g.d, points: tens * L.rate }); }
      if (gems[g.lv] === L.size) entries.push({ kind: 'spell', id: 'Finished ' + L.name, date: g.d, points: L.bonus });
    }
    for (const n of SPELL_STREAKS) if (sp.streaks[n]) entries.push({ kind: 'spell', id: n + ' in a row', date: sp.streaks[n], points: 1 });
    const next = {};
    for (const k of Object.keys(SPELL_LEVELS)) next[k] = 10 - (credits[k] % 10);
    return { total: round(entries.reduce((s, e) => s + e.points, 0)), entries, gems, next, levels: SPELL_LEVELS, streaks: SPELL_STREAKS };
  }

  /** The school year a day falls in, starting August 1: '2026-11-15' is '2026-27', '2026-07-31' is '2025-26'. '' for no day. */
  function schoolYear(d) {
    const m = DAY_RE.exec(String(d || ''));
    if (!m) return '';
    const start = Number(m[2]) >= 8 ? Number(m[1]) : Number(m[1]) - 1;
    return start + '-' + String((start + 1) % 100).padStart(2, '0');
  }

  /**
   * Every entry that earned her points, newest first: { kind: 'ar' | 'test' | 'home', id, date, points, year }.
   * 'ar' is an AR quiz result entered in Book Dude (from a school email or typed by a grown-up), 'test' one of Book
   * Dude's own tests or its think-about-it bonus, 'home' home points for a book with no AR quiz. A book can have both
   * an AR result and home points: they are two entries. `year` is the school year ('' when the entry has no date).
   */
  function ledger(records, spell) {
    const out = spell ? spellPoints(spell).entries.map(e => Object.assign({}, e, { year: schoolYear(e.date) })) : [];
    for (const id of Object.keys(records || {})) {
      const r = records[id];
      if (!r) continue;
      if (typeof r.earnedPoints === 'number') out.push({ kind: isExam(id) ? 'test' : 'ar', id, date: r.quizDate || '', points: r.earnedPoints, year: schoolYear(r.quizDate) });
      if (typeof r.homePoints === 'number' && !isExam(id)) out.push({ kind: 'home', id, date: r.homeDate || '', points: r.homePoints, year: schoolYear(r.homeDate) });
    }
    return out.sort((a, b) => b.date.localeCompare(a.date) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  }

  /* ---- AR points by quarter ---- */

  // Her school's quarter start dates, by school year: quarter 1 always starts August 1, these are quarters 2 to 4.
  // A grown-up can change them (or add the next year's) in arTrack.quarters; these are the ones her parents gave.
  const QUARTERS = { '2026-27': ['2026-10-19', '2027-01-04', '2027-03-15'] };

  /**
   * The AR tracking settings, checked: { quarters: { year: [q2, q3, q4] }, goal: { quarter, year }, missed: { year:
   * { '1'..'4': points } }, before: { year, points } }. `missed` is AR points on the school's report that Book Dude
   * has no quiz for (the quizzes from before the school emails came in); `before` is her AR points from earlier school
   * years, counted up to the start of `year`.
   */
  function arTrack(o) {
    o = isPlain(o) ? o : {};
    const pts = (v, max) => { const n = amount(v, max); return typeof n === 'number' && !Number.isNaN(n) ? round(n) : null; };
    const yearOk = y => /^\d{4}-\d{2}$/.test(y) && schoolYear(y.slice(0, 4) + '-08-01') === y;
    const quarters = Object.assign({}, QUARTERS);
    if (isPlain(o.quarters)) {
      for (const y of Object.keys(o.quarters)) {
        const list = Array.isArray(o.quarters[y]) ? o.quarters[y].map(day) : [];
        if (yearOk(y) && list.length === 3 && list.every((d, i) => d && schoolYear(d) === y && (i === 0 || d > list[i - 1]))) quarters[y] = list;
      }
    }
    const missed = {};
    if (isPlain(o.missed)) {
      for (const y of Object.keys(o.missed)) {
        if (!yearOk(y) || !isPlain(o.missed[y])) continue;
        for (const q of ['1', '2', '3', '4']) {
          const n = pts(o.missed[y][q], 10000);
          if (n !== null && n !== 0) { missed[y] = missed[y] || {}; missed[y][q] = n; }
        }
      }
    }
    const goal = isPlain(o.goal) ? o.goal : {};
    const before = isPlain(o.before) && yearOk(o.before.year) && pts(o.before.points, 100000) !== null ? { year: o.before.year, points: pts(o.before.points, 100000) } : null;
    return { quarters, goal: { quarter: pts(goal.quarter, 10000) || 62.5, year: pts(goal.year, 100000) || 250 }, missed, before };
  }

  /** Which quarter (1 to 4) of its school year a day falls in, by the quarter dates in arTrack. 0 for no day. */
  function quarterOf(d, track) {
    const y = schoolYear(d);
    if (!y) return 0;
    const starts = (track || arTrack({})).quarters[y];
    if (!starts) return 1;
    let q = 1;
    starts.forEach((s, i) => { if (d >= s) q = i + 2; });
    return q;
  }

  /**
   * Her AR points, kept apart from her other points (Book Dude tests and home points), for the school year `year`
   * ('2026-27'): each quarter's AR points (quizzes Book Dude has, plus `missed` from the school's report), the year,
   * all time (earlier years from `before`), and the same quarters and year for the other points.
   */
  function arReport(records, track, year, spell) {
    const t = arTrack(track);
    const q = () => ({ 1: 0, 2: 0, 3: 0, 4: 0 });
    const ar = q(), other = q();
    let arAll = 0;
    for (const e of ledger(records, spell)) {
      if (e.kind === 'ar') arAll += e.points;
      if (e.year !== year) continue;
      (e.kind === 'ar' ? ar : other)[quarterOf(e.date, t)] += e.points;
    }
    const missed = t.missed[year] || {};
    const quarters = [1, 2, 3, 4].map(n => ({ q: n, counted: round(ar[n]), missed: missed[n] || 0, ar: round(ar[n] + (missed[n] || 0)), other: round(other[n]) }));
    const yearAr = round(quarters.reduce((s, x) => s + x.ar, 0));
    // All time: the earlier years she had before Book Dude's first tracked year, plus every year's missed points, plus
    // every AR quiz Book Dude has.
    const allMissed = Object.keys(t.missed).reduce((s, y) => s + Object.keys(t.missed[y]).reduce((a, k) => a + t.missed[y][k], 0), 0);
    return {
      year, quarters, goal: t.goal, starts: ['', ...(t.quarters[year] || [])].map((d, i) => (i ? d : year.slice(0, 4) + '-08-01')),
      yearAr, yearOther: round(quarters.reduce((s, x) => s + x.other, 0)),
      lifetime: t.before ? round(t.before.points + arAll + allMissed) : null
    };
  }

  /** Points from Book Dude's own tests (see EXAM_PREFIX). */
  function examPoints(records) {
    let sum = 0;
    for (const id of Object.keys(records || {})) {
      const r = records[id];
      if (isExam(id) && r && typeof r.earnedPoints === 'number') sum += r.earnedPoints;
    }
    return round(sum);
  }

  /**
   * The points that count for book money and screen time: her school AR total above the
   * starting line once a grown-up has typed it in (plus quizzes from the school's emails since), otherwise the quiz results entered in this app; plus the points
   * from Book Dude's own tests either way (the school total doesn't know about them).
   */
  function rewardPoints(appPoints, settings, testPoints) {
    const cfg = reward(settings);
    const fresh = Object.keys(cfg.schoolNew).reduce((sum, id) => sum + cfg.schoolNew[id], 0);
    const ar = Math.max(0, cfg.school === null ? Number(appPoints) || 0 : cfg.school + fresh - cfg.schoolStart);
    return round(ar + Math.max(0, Number(testPoints) || 0));
  }

  /**
   * How her points are spent. Every 10 points is one choice: the jar or screen time. `open` counts the choices
   * waiting for her, `into` the points toward the next one, and `jarPoints` the points that went into the jar.
   * She can move a choice from the jar to screen time any time until that money is deposited: `jarToMove` counts
   * the tens still in the jar. (Moving minutes back is in screenTime, which knows the minutes already given.)
   * With only one of the two rewards switched on, every 10 points goes straight to it. Choices beyond what her
   * points cover (after a quiz result is corrected down) don't count until she earns those points again.
   */
  function choices(totalPoints, settings) {
    const cfg = reward(settings);
    const total = Math.max(0, Number(totalPoints) || 0);
    const batches = Math.floor(total / 10 + 1e-9);
    let toJar = 0, toMinutes = 0;
    if (cfg.on && cfg.screen) {
      toJar = Math.min(cfg.toJar, batches);
      toMinutes = Math.min(cfg.toMinutes, batches - toJar);
    } else if (cfg.on) toJar = batches;
    else if (cfg.screen) toMinutes = batches;
    const into = round(total - batches * 10);
    const both = cfg.on && cfg.screen;
    const unpaid = both ? Math.max(0, toJar * 10 - cfg.paid * cfg.every) : 0;
    return {
      batches, toJar, toMinutes, open: both ? batches - toJar - toMinutes : 0,
      into, toGo: round(10 - into), jarPoints: cfg.on && !cfg.screen ? total : toJar * 10,
      jarToMove: both && cfg.minutes > 0 ? Math.min(toJar, Math.floor(unpaid / 10 + 1e-9)) : 0
    };
  }

  /**
   * Screen time earned so far: `minutes` for each 10 points she chose to spend on it, plus the extra for each
   * Reading Room book finished on or after `since`. With no `since` yet, no book earns an extra, so books finished
   * before screen time started never count. Books she added herself earn no extra. `owed` never goes below zero.
   * `minutesToMove` counts the tens she can move back into the jar: chosen minutes that haven't been given yet.
   */
  /**
   * Piano practice a grown-up checked off: { 'YYYY-MM-DD': checks }, one check for each 15 minutes. It earns no screen
   * time itself: PIANO_GOAL minutes in a week (Monday to Sunday) unlock cashing in screen time that weekend.
   * Anything that isn't a day with a whole number of checks (1 to 96) is left out.
   */
  const PIANO_STEP = 15, PIANO_GOAL = 90;
  function piano(o) {
    const out = {};
    if (!isPlain(o)) return out;
    for (const k of Object.keys(o).slice(0, 2000)) {
      const n = o[k];
      if (day(k) === k && Number.isInteger(n) && n >= 1 && n <= 96) out[k] = n;
    }
    return out;
  }
  const pianoMinutes = o => Object.values(piano(o)).reduce((sum, n) => sum + n * PIANO_STEP, 0);
  /** The week (Monday to Sunday) that `today` is in: its days, oldest first, the piano minutes in it, and whether that's enough. */
  function pianoWeek(o, today) {
    const d = day(today);
    if (!d) return { days: [], minutes: 0, goal: PIANO_GOAL, met: false };
    const t = Date.parse(d + 'T12:00:00Z'), back = (new Date(t).getUTCDay() + 6) % 7;
    const days = Array.from({ length: 7 }, (_, i) => new Date(t + (i - back) * 864e5).toISOString().slice(0, 10));
    const p = piano(o);
    const minutes = days.reduce((sum, k) => sum + (p[k] || 0) * PIANO_STEP, 0);
    return { days, minutes, goal: PIANO_GOAL, met: minutes >= PIANO_GOAL };
  }
  /**
   * The screen-time clock, one for the family: a grown-up cashing in minutes starts it, and every signed-in device shows
   * the same countdown. { id, minutes (all the minutes cashed in for this run of the clock), start (when it last
   * started counting, ms, or 0 while paused), used (ms counted before that), stopped (a grown-up ended it early),
   * at (when it was last changed) }, plus gift (how many of the minutes were a grown-up's gift, not from her bank)
   * when there are any. null when there is no clock, or what was saved isn't one.
   */
  const MINUTE = 60000;
  function timer(o) {
    if (!isPlain(o) || typeof o.id !== 'string' || !/^[a-z0-9]{4,24}$/.test(o.id)) return null;
    const minutes = Number(o.minutes), start = Number(o.start) || 0, used = Number(o.used) || 0;
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440 || start < 0 || !(used >= 0) || used > minutes * MINUTE) return null;
    const out = { id: o.id, minutes, start, used, stopped: o.stopped === true, at: typeof o.at === 'string' ? o.at : '' };
    // A clock with no gift minutes is saved exactly as before gifts existed.
    if (Number.isInteger(o.gift) && o.gift > 0) out.gift = Math.min(o.gift, minutes);
    return out;
  }
  /** Milliseconds left on the clock at `now`. */
  function timerLeft(o, now) {
    const t = timer(o);
    if (!t) return 0;
    return Math.max(0, t.minutes * MINUTE - t.used - (t.start && !t.stopped ? Math.max(0, now - t.start) : 0));
  }
  /**
   * Where the clock is at `now`: 'none' (no clock, or one that ended more than `keep` ms ago, 30 minutes by default),
   * 'running', 'paused', 'up' (time ran out) or 'stopped' (a grown-up ended it early; shown no more).
   */
  function timerState(o, now, keep) {
    const t = timer(o);
    if (!t || t.stopped) return 'none';
    const left = timerLeft(t, now);
    if (left > 0) return t.start ? 'running' : 'paused';
    const ended = t.start ? t.start + t.minutes * MINUTE - t.used : 0;
    return ended && now - ended <= (keep === undefined ? 30 * MINUTE : keep) ? 'up' : 'none';
  }
  /** When a running clock runs out (ms), or 0. */
  function timerEnds(o) {
    const t = timer(o);
    return t && t.start && !t.stopped ? t.start + t.minutes * MINUTE - t.used : 0;
  }
  /**
   * The clock after a grown-up does something at `now`: 'cash' (add `minutes` from her bank, starting a new clock when
   * none is going), 'gift' (the same, but the minutes are a gift and don't come from her bank), 'pause', 'resume' or
   * 'stop'. `id` names a new clock. For 'stop', `back` is the whole minutes of her own not used, which go back to her
   * bank, and `giftLeft` the whole gift minutes not used, which end with the clock: gift minutes count down first, so
   * a gift never costs her own.
   */
  function timerDo(o, what, now, minutes, id) {
    const t = timer(o), at = new Date(now).toISOString(), st = timerState(t, now, 0);
    const going = st === 'running' || st === 'paused';
    if (what === 'cash' || what === 'gift') {
      const n = Math.floor(Number(minutes));
      if (!(n >= 1)) return { timer: t, back: 0 };
      const total = Math.min(1440, (going ? t.minutes : 0) + n);
      if (what === 'gift') {
        const gift = (going ? t.gift || 0 : 0) + total - (going ? t.minutes : 0);
        return { timer: timer(going ? Object.assign({}, t, { minutes: total, gift, at }) : { id, minutes: total, gift, start: now, used: 0, at }), back: 0 };
      }
      if (!going) return { timer: timer({ id, minutes: total, start: now, used: 0, at }), back: 0 };
      return { timer: Object.assign({}, t, { minutes: total, at }), back: 0 };
    }
    if (!going) return { timer: t, back: 0 };
    const used = t.minutes * MINUTE - timerLeft(t, now);
    if (what === 'pause' && st === 'running') return { timer: Object.assign({}, t, { start: 0, used, at }), back: 0 };
    if (what === 'resume' && st === 'paused') return { timer: Object.assign({}, t, { start: now, at }), back: 0 };
    if (what === 'stop') {
      const left = Math.floor(timerLeft(t, now) / MINUTE), back = Math.max(0, Math.min(left, t.minutes - (t.gift || 0)));
      return { timer: Object.assign({}, t, { start: 0, used, stopped: true, at }), back, giftLeft: left - back };
    }
    return { timer: t, back: 0 };
  }

  /**
   * A gift from a grown-up, for being good: minutes of screen time (they go on the clock right away, apart from her
   * bank) or money, or both. { id, at (when it was given), from (who she sees it is from, like "Dad"), minutes,
   * dollars }, plus by (the grown-up's sign-in) when known, say (a message for her, only when a grown-up shares one)
   * and undone (when a grown-up took it back: it then counts for nothing and she no longer sees it). Why a grown-up gave
   * it is never here: that note is for grown-ups only and stays in the family account (supabase/005_gift_notes.sql).
   * null when it isn't a gift.
   */
  const GIFT_MAX = 500;
  const GIFT_ID = /^[a-z0-9]{4,24}$/, SIGN_IN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  const iso = v => (stamp(v) ? new Date(Date.parse(stamp(v))).toISOString() : '');
  const oneLine = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
  function gift(o) {
    if (!isPlain(o) || typeof o.id !== 'string' || !GIFT_ID.test(o.id)) return null;
    const at = iso(o.at), from = oneLine(o.from, 40);
    const minutes = Number.isInteger(o.minutes) && o.minutes >= 1 && o.minutes <= 1440 ? o.minutes : 0;
    const d = amount(o.dollars, 1000), dollars = typeof d === 'number' && d > 0 ? round(d) : 0;
    if (!at || !from || !(minutes || dollars)) return null;
    const out = { id: o.id, at, from, minutes, dollars };
    if (typeof o.by === 'string' && SIGN_IN.test(o.by)) out.by = o.by;
    const say = oneLine(o.say, 140), undone = iso(o.undone);
    if (say) out.say = say;
    if (undone) out.undone = undone;
    return out;
  }
  const newestFirst = (x, y) => y.at.localeCompare(x.at) || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0);
  /** Her gifts, checked: newest first, each id once (the first copy), at most GIFT_MAX. */
  function gifts(list) {
    const out = new Map();
    for (const o of Array.isArray(list) ? list.slice(0, GIFT_MAX * 2) : []) {
      const g = gift(o);
      if (g && !out.has(g.id)) out.set(g.id, g);
    }
    return Array.from(out.values()).sort(newestFirst).slice(0, GIFT_MAX);
  }
  /**
   * Two copies of her gifts put together (this device's and the account's), so a gift given on one grown-up's phone
   * and another given on the other's at the same moment both stay. Taking a gift back is final: a copy that says so
   * wins, the earliest one if both do. The same either way round.
   */
  function giftMerge(a, b) {
    const out = new Map();
    for (const g of gifts(a).concat(gifts(b))) {
      const had = out.get(g.id);
      const better = !had || (g.undone && !had.undone) || (g.undone && had.undone && g.undone < had.undone) ||
        (!g.undone === !had.undone && g.undone === had.undone && JSON.stringify(g) > JSON.stringify(had));
      if (better) out.set(g.id, g);
    }
    return Array.from(out.values()).sort(newestFirst).slice(0, GIFT_MAX);
  }
  /** The minutes and dollars given as gifts at or after `since` and before `until` (ms, either left out), and how many gifts, not counting any taken back. */
  function giftTotals(list, since, until) {
    let minutes = 0, dollars = 0, count = 0;
    for (const g of gifts(list)) {
      const t = Date.parse(g.at);
      if (g.undone || (since && t < since) || (until && t >= until)) continue;
      minutes += g.minutes; dollars += g.dollars; count++;
    }
    return { minutes, dollars: round(dollars), count };
  }
  /**
   * Where the screen-time alerts go: two private ntfy.sh topics, `grown` (the grown-ups' phones) and `kid` (her iPad),
   * and `key`, the pause code the grown-ups' Pause and Resume buttons carry (supabase/003_timer_button.sql).
   * A topic's name works like a password, so it must be long and random-looking: 8 to 64 letters, numbers, - or _.
   * null when alerts aren't set up.
   */
  const TOPIC = /^[A-Za-z0-9_-]{8,64}$/;
  function alerts(o) {
    if (!isPlain(o)) return null;
    const grown = typeof o.grown === 'string' && TOPIC.test(o.grown.trim()) ? o.grown.trim() : '';
    const kid = typeof o.kid === 'string' && TOPIC.test(o.kid.trim()) ? o.kid.trim() : '';
    if (!grown && !kid) return null;
    // The pause code in the grown-ups' alerts (their Pause and Resume buttons): long and random, like the topics.
    const key = typeof o.key === 'string' && /^[A-Za-z0-9_-]{24,64}$/.test(o.key) ? o.key : '';
    return key ? { grown, kid, key } : { grown, kid };
  }
  const topicOk = s => typeof s === 'string' && TOPIC.test(s.trim());

  /** "12:05" or "1:02:05" for a number of milliseconds (rounded up to the second, so 0 is only shown at the end). */
  function clock(ms) {
    const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
    return (h ? h + ':' + String(m).padStart(2, '0') : String(m)) + ':' + String(x).padStart(2, '0');
  }

  /** Screen time cashes in from Friday after school (3 pm) through Sunday. `dow` is 0 (Sunday) to 6, `hour` 0 to 23. */
  const cashWindow = (dow, hour) => dow === 6 || dow === 0 || (dow === 5 && hour >= 15);

  function screenTime(totalPoints, records, books, settings) {
    const cfg = reward(settings);
    const spent = choices(totalPoints, cfg);
    const catalog = new Set((books || []).filter(b => b && !isCustomId(b.book_id)).map(b => b.book_id));
    const extras = [];
    for (const id of Object.keys(records || {})) {
      const r = records[id];
      if (!cfg.since || !r || r.status !== 'finished' || !r.finishedDate || r.finishedDate < cfg.since || !catalog.has(id)) continue;
      const minutes = has(cfg.special, id) ? cfg.special[id] : cfg.bonus;
      if (minutes > 0) extras.push({ id, minutes, finishedDate: r.finishedDate });
    }
    extras.sort((x, y) => y.finishedDate.localeCompare(x.finishedDate) || (x.id < y.id ? -1 : 1));
    const fromPoints = spent.toMinutes * cfg.minutes;
    const fromBooks = extras.reduce((sum, x) => sum + x.minutes, 0);
    const owed = Math.max(0, fromPoints + fromBooks - cfg.given);
    return {
      fromPoints, fromBooks, books: extras, earned: fromPoints + fromBooks, given: cfg.given, owed,
      into: spent.into, toGo: spent.toGo, perTen: cfg.minutes,
      minutesToMove: cfg.on && cfg.screen && cfg.minutes > 0 ? Math.min(spent.toMinutes, Math.floor(owed / cfg.minutes)) : 0
    };
  }

  /** Payouts earned from all-time points, payouts still owed, progress toward the next one, and the dollars involved. */
  function rewardStatus(totalPoints, settings) {
    const cfg = reward(settings);
    const total = Math.max(0, Number(totalPoints) || 0);
    const earned = Math.floor(total / cfg.every + 1e-9);
    const owed = Math.max(0, earned - cfg.paid);
    const into = Math.max(0, round(total - earned * cfg.every));
    const payout = round(cfg.every * cfg.perPoint);
    return {
      earned, owed, into, toGo: round(cfg.every - into), frac: into / cfg.every, every: cfg.every,
      money: cfg.perPoint > 0, payout, jarMoney: round(into * cfg.perPoint), owedMoney: round(owed * payout), totalMoney: round(total * cfg.perPoint)
    };
  }

  function isCustomId(id) {
    return safeId(id) && id.indexOf(CUSTOM_PREFIX) === 0 && id.length > CUSTOM_PREFIX.length;
  }

  /**
   * A book the reader added herself, shaped like a catalog row where it matters
   * (ar_points and ar_level are text, blank when unknown).
   */
  function customBook(o) {
    o = isPlain(o) ? o : {};
    const out = { id: typeof o.id === 'string' ? o.id : '' };
    for (const field of Object.keys(CUSTOM_TEXT)) out[field] = typeof o[field] === 'string' ? o[field].trim().slice(0, CUSTOM_TEXT[field]) : '';
    // Titles and authors on one line with single spaces (a school email can bring "Max  Brallier").
    out.title = out.title.replace(/\s+/g, ' ');
    out.author = out.author.replace(/\s+/g, ' ');
    for (const field of Object.keys(CUSTOM_NUMBERS)) {
      const n = amount(o[field], CUSTOM_NUMBERS[field]);
      out[field] = typeof n === 'number' && !Number.isNaN(n) ? String(n) : '';
    }
    if (typeof o.photo === 'string' && o.photo.length <= PHOTO_MAX && PHOTO_RE.test(o.photo)) out.photo = o.photo;
    // An Open Library cover number, shown only while online (books from her reading history).
    if (/^\d{1,12}$/.test(String(o.olCover || ''))) out.olCover = String(o.olCover);
    out.createdAt = stamp(o.createdAt);
    out.updatedAt = stamp(o.updatedAt);
    return out;
  }

  function yearBucket(years, y) {
    if (!has(years, y)) years[y] = { earned: 0, finished: 0 };
    return years[y];
  }

  /**
   * Dashboard totals for a year ('2026') or all time (blank).
   * Earned points count by quiz date, finished books by completion date.
   * Reading is always today's count. Undated completions count only in all time.
   */
  function metrics(books, records, period) {
    const year = /^\d{4}$/.test(String(period || '')) ? String(period) : '';
    const byId = new Map((books || []).map(b => [b.book_id, b]));
    const m = {
      period: year || 'all', earned: 0, quizzes: 0, finished: 0, reading: 0, awaiting: 0, potential: 0, unknown: 0, undated: 0,
      months: year ? new Array(12).fill(0) : [], monthsFinished: year ? new Array(12).fill(0) : [], years: {}
    };
    for (const id of Object.keys(records || {})) {
      const r = records[id];
      if (!r || isExam(id)) continue;
      if (r.status === 'reading') m.reading++;
      const quizDay = String(r.quizDate || '');
      if (r.earnedPoints !== null && r.earnedPoints !== undefined) {
        if (!year || quizDay.slice(0, 4) === year) { m.earned += r.earnedPoints; m.quizzes++; }
        if (year && quizDay.slice(0, 4) === year) m.months[+quizDay.slice(5, 7) - 1] += r.earnedPoints;
        if (quizDay) yearBucket(m.years, quizDay.slice(0, 4)).earned += r.earnedPoints;
      }
      if (r.status === 'finished') {
        const done = String(r.finishedDate || '');
        if (!done) m.undated++;
        else yearBucket(m.years, done.slice(0, 4)).finished++;
        if (year && done.slice(0, 4) !== year) continue;
        m.finished++;
        if (year) m.monthsFinished[+done.slice(5, 7) - 1]++;
        if ((r.earnedPoints === null || r.earnedPoints === undefined) && (r.quizScore === null || r.quizScore === undefined)) {
          m.awaiting++;
          const pts = knownPoints(byId.get(id));
          if (pts === null) m.unknown++;
          else m.potential += pts;
        }
      }
    }
    m.earned = round(m.earned);
    m.potential = round(m.potential);
    m.months = m.months.map(round);
    for (const y of Object.keys(m.years)) m.years[y].earned = round(m.years[y].earned);
    return m;
  }

  /** Years worth offering in the dashboard picker, newest first, always including this year. */
  function periods(records, today) {
    const years = new Set([String(today || new Date().toISOString()).slice(0, 4)]);
    for (const r of Object.values(records || {})) {
      for (const d of [r.finishedDate, r.quizDate]) if (d) years.add(String(d).slice(0, 4));
    }
    return [...years].sort().reverse();
  }

  // ---- Backups ----

  const fold = s => String(s || '').normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

  function catalogIndex(books) {
    const ids = new Set(), byName = new Map(), titleCount = new Map(), byTitle = new Map();
    for (const b of books || []) {
      ids.add(b.book_id);
      byName.set(fold(b.title) + '|' + fold(b.author), b.book_id);
      const t = fold(b.title);
      titleCount.set(t, (titleCount.get(t) || 0) + 1);
      byTitle.set(t, b.book_id);
    }
    for (const [t, n] of titleCount) if (n > 1) byTitle.delete(t);
    return { ids, byName, byTitle };
  }

  /** Older reading-list keys look like "title-slug--author-slug". */
  function legacyMatch(key, index) {
    if (index.ids.has(key)) return key;
    const cut = key.indexOf('--');
    if (cut > 0) {
      const hit = index.byName.get(fold(key.slice(0, cut)) + '|' + fold(key.slice(cut + 2)));
      if (hit) return hit;
    }
    return index.byTitle.get(fold(cut > 0 ? key.slice(0, cut) : key)) || key;
  }

  function checkId(id) {
    if (!safeId(id)) throw new BackupError('This backup contains a book ID the app cannot accept: ' + JSON.stringify(String(id).slice(0, 60)));
  }

  function strictRecord(id, raw) {
    if (!isPlain(raw)) throw new BackupError('Book record ' + id + ' is not readable.');
    const bad = field => { throw new BackupError('Book record ' + id + ' has an invalid ' + field + '.'); };
    for (const field of Object.keys(LIMITS)) if (has(raw, field) && Number.isNaN(amount(raw[field], LIMITS[field]))) bad(field);
    for (const field of DATE_FIELDS) if (has(raw, field) && raw[field] !== '' && raw[field] !== null && !day(raw[field])) bad(field);
    if (has(raw, 'status') && raw.status !== '' && raw.status !== null && !STATUSES.includes(raw.status)) bad('status');
    if (has(raw, 'note') && raw.note !== null && typeof raw.note !== 'string') bad('note');
    if (has(raw, 'favorite') && raw.favorite !== null && typeof raw.favorite !== 'boolean') bad('favorite');
    if (has(raw, 'updatedAt') && raw.updatedAt && !stamp(raw.updatedAt)) bad('updatedAt');
    return entry(Object.assign({}, raw, { id }));
  }

  function strictCustomBook(id, raw) {
    if (!isCustomId(id)) throw new BackupError('A book added in this backup has an ID the app cannot accept.');
    if (!isPlain(raw)) throw new BackupError('A book added in this backup is not readable.');
    const name = typeof raw.title === 'string' && raw.title.trim() ? '"' + raw.title.trim().slice(0, 60) + '"' : id;
    const bad = field => { throw new BackupError('The added book ' + name + ' has an invalid ' + field + '.'); };
    for (const field of Object.keys(CUSTOM_TEXT)) if (has(raw, field) && raw[field] !== null && typeof raw[field] !== 'string') bad(field);
    if (typeof raw.title !== 'string' || !raw.title.trim()) bad('title');
    for (const field of Object.keys(CUSTOM_NUMBERS)) if (has(raw, field) && Number.isNaN(amount(raw[field], CUSTOM_NUMBERS[field]))) bad(field === 'ar_level' ? 'AR level' : 'AR points');
    for (const field of ['createdAt', 'updatedAt']) if (has(raw, field) && raw[field] && !stamp(raw[field])) bad(field);
    return customBook(Object.assign({}, raw, { id }));
  }

  function parseCustomBooks(list) {
    const out = {};
    if (list === undefined || list === null) return out;
    if (!isPlain(list)) throw new BackupError('The books added in this backup are not readable.');
    for (const id of Object.keys(list)) {
      checkId(id);
      out[id] = strictCustomBook(id, list[id]);
    }
    return out;
  }

  function parseGoals(goals) {
    const out = {};
    if (goals === undefined || goals === null) return out;
    if (!isPlain(goals)) throw new BackupError('The reading goals in this backup are not readable.');
    for (const y of Object.keys(goals)) {
      const n = amount(goals[y], 100000);
      if (!/^\d{4}$/.test(y) || Number.isNaN(n)) throw new BackupError('The reading goal for ' + y.slice(0, 8) + ' is not valid.');
      if (n) out[y] = n;
    }
    return out;
  }

  function parseCurrent(data, index) {
    if (data.version !== BACKUP_VERSION) {
      throw new BackupError(typeof data.version === 'number' && data.version > BACKUP_VERSION
        ? 'This backup came from a newer version of the app. Update the app, then try again.'
        : 'This backup version is not supported.');
    }
    if (!isPlain(data.records)) throw new BackupError('This backup has no book records.');
    const records = {};
    for (const id of Object.keys(data.records)) {
      checkId(id);
      records[id] = strictRecord(id, data.records[id]);
    }
    const settings = isPlain(data.settings) ? data.settings : {};
    const readerName = typeof settings.readerName === 'string' ? settings.readerName.trim().slice(0, 40) : '';
    if (settings.reward !== undefined && settings.reward !== null && !isPlain(settings.reward)) throw new BackupError('The book-money settings in this backup are not readable.');
    const prize = isPlain(settings.reward) ? reward(settings.reward) : null;
    return finish(records, parseGoals(settings.goals), index, { legacy: false, readerName, reward: prize, exportedAt: stamp(data.exportedAt) }, parseCustomBooks(data.customBooks));
  }

  function parseLegacy(data, index) {
    if (data.version !== undefined && data.version !== 1 && data.version !== 2) throw new BackupError('This reading-list backup version is not supported.');
    const updatedAt = stamp(data.updated);
    const records = {};
    for (const key of Object.keys(data.books)) {
      checkId(key);
      const v = data.books[key];
      const old = isPlain(v) ? v : { read: v === true };
      const read = old.read === true;
      const note = typeof old.note === 'string' ? old.note : typeof old.notes === 'string' ? old.notes : '';
      const favorite = old.favorite === true;
      if (!read && !note.trim() && !favorite) continue;
      const id = legacyMatch(key, index);
      const prior = has(records, id) ? records[id] : null;
      records[id] = entry({
        id,
        status: read || (prior && prior.status === 'finished') ? 'finished' : '',
        favorite: favorite || !!(prior && prior.favorite),
        note: prior && prior.note ? prior.note + (note ? '\n\n' + note : '') : note,
        updatedAt
      });
    }
    return finish(records, {}, index, { legacy: true, readerName: '', reward: null, exportedAt: updatedAt });
  }

  function finish(records, goals, index, extra, customBooks) {
    const ids = Object.keys(records);
    const books = customBooks || {};
    return Object.assign({
      records, goals, customBooks: books, total: ids.length, customCount: Object.keys(books).length,
      unknown: ids.filter(id => !index.ids.has(id) && !has(books, id)).length
    }, extra);
  }

  /** Validates and normalizes a backup (current or older reading-list format). Throws BackupError with a readable message. */
  function parseBackup(input, books) {
    let data = input;
    if (typeof data === 'string') {
      try { data = JSON.parse(data); } catch (e) { throw new BackupError('This file is not a backup (it is not valid JSON).'); }
    }
    if (!isPlain(data)) throw new BackupError('This file is not a Reading Room backup.');
    const index = catalogIndex(books);
    if (data.app === 'reading-room') return parseCurrent(data, index);
    if (isPlain(data.books)) return parseLegacy(data, index);
    throw new BackupError('This file is not a Reading Room backup.');
  }

  /**
   * Restore: the newer copy of each book record (and each added book, and the book-money settings) wins;
   * goals already on this device win. Nothing on the device is removed.
   */
  function mergeBackup(localRecords, localGoals, incoming, localCustom, localReward) {
    const time = r => { const t = Date.parse(r.updatedAt); return Number.isNaN(t) ? -Infinity : t; };
    function merge(local, next) {
      const out = Object.assign({}, local);
      const changed = [];
      let added = 0, updated = 0, kept = 0;
      for (const id of Object.keys(next || {})) {
        const cur = has(out, id) ? out[id] : null;
        if (!cur) { out[id] = next[id]; changed.push(id); added++; }
        else if (time(next[id]) > time(cur)) { out[id] = next[id]; changed.push(id); updated++; }
        else kept++;
      }
      return { out, changed, added, updated, kept };
    }
    const r = merge(localRecords, incoming.records);
    const b = merge(localCustom, incoming.customBooks);
    const rewardChanged = !!incoming.reward && (!localReward || time(incoming.reward) > time(localReward));
    return {
      records: r.out, changed: r.changed, added: r.added, updated: r.updated, kept: r.kept,
      customBooks: b.out, changedBooks: b.changed, booksAdded: b.added, booksUpdated: b.updated,
      goals: Object.assign({}, incoming.goals, localGoals),
      reward: rewardChanged ? incoming.reward : localReward || null, rewardChanged
    };
  }

  function exportBackup(records, settings, now, customBooks) {
    const out = {};
    for (const id of Object.keys(records || {}).sort()) if (!isBlank(records[id])) out[id] = records[id];
    const books = {};
    for (const id of Object.keys(customBooks || {}).sort()) books[id] = customBooks[id];
    return {
      app: 'reading-room',
      version: BACKUP_VERSION,
      exportedAt: now || new Date().toISOString(),
      records: out,
      customBooks: books,
      settings: Object.assign(
        { goals: Object.assign({}, settings && settings.goals), readerName: (settings && settings.readerName) || '' },
        settings && settings.reward ? { reward: reward(settings.reward) } : {}
      )
    };
  }

  /**
   * Quiz results from the school's emails, as the Google script serves them (scripts/school-email): the ones that
   * make sense, oldest first. Each has the email's id, the quiz date, the title and author, the points she earned
   * and the most she could, her % score, the book level (null when the email had none), and the Dude's joke about it
   * ('' when there isn't one).
   */
  function schoolQuizzes(feed) {
    const list = isPlain(feed) && Array.isArray(feed.quizzes) ? feed.quizzes : [];
    const out = [];
    for (const q of list) {
      if (!isPlain(q)) continue;
      const id = typeof q.id === 'string' && /^[\w-]{1,64}$/.test(q.id) ? q.id : '';
      const title = typeof q.title === 'string' ? q.title.trim().slice(0, CUSTOM_TEXT.title) : '';
      const points = amount(q.points, 999);
      if (!id || !day(q.date) || !title || points === null || Number.isNaN(points)) continue;
      const num = (v, max) => { const n = amount(v, max); return n === null || Number.isNaN(n) ? null : n; };
      out.push({
        id, date: day(q.date), title, author: typeof q.author === 'string' ? q.author.trim().slice(0, CUSTOM_TEXT.author) : '',
        points, possible: num(q.possible, 999), score: num(q.score, 100), level: num(q.level, 20),
        joke: typeof q.joke === 'string' ? q.joke.replace(/\s+/g, ' ').trim().slice(0, 300) : ''
      });
    }
    return out.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  }

  /**
   * Whether the Google script's daily quiz run is still going, from its feed: 'off' (the daily run isn't set up any
   * more), 'late' (it hasn't run in over two days), or '' (fine, or a script too old to say). now is in milliseconds.
   * The day the run stopped is `since` ('' when not known).
   */
  function schoolHealth(feed, now) {
    if (!isPlain(feed)) return { state: '', since: '' };
    const at = typeof feed.collected === 'string' ? Date.parse(feed.collected) : NaN;
    const since = Number.isFinite(at) ? new Date(at).toISOString() : '';
    if (feed.daily === false) return { state: 'off', since };
    if (Number.isFinite(at) && now - at > 2 * 864e5 + 3 * 36e5) return { state: 'late', since };
    return { state: '', since };
  }

  // The book a school quiz is for: same title (or same title before a subtitle) and author, else the first with that
  // title. books are the app's prepared books (book_id, title, author). Returns its id, or '' for a book not here yet.
  function findBook(books, title, author) {
    const main = t => fold(String(t).split(':')[0]);
    const a = fold(author);
    const byAuthor = list => list.find(b => a && fold(b.author).includes(a)) || list[0];
    const exact = (books || []).filter(b => fold(b.title) === fold(title));
    const found = exact.length ? byAuthor(exact) : byAuthor((books || []).filter(b => main(b.title) === main(title)));
    return found ? found.book_id : '';
  }

  /**
   * The books the Dude may suggest when she asks what to read next: catalog books for her age (no heads-up note, not
   * written for teens, no age listing over 11, and the teen and adult award lists only for books marked for kids) that
   * she hasn't finished, started or set aside, near the level of what she has been reading, best rated first.
   * Only these go to Claude, and only these can come back.
   */
  function readNextCandidates(books, records, max) {
    const level = b => { const n = parseFloat(b.ar_level); return Number.isFinite(n) ? n : null; };
    const recs = records || {};
    const levels = (books || []).filter(b => recs[b.book_id] && recs[b.book_id].status === 'finished' && level(b) !== null)
      .sort((x, y) => String(recs[y.book_id].finishedDate || '').localeCompare(String(recs[x.book_id].finishedDate || '')))
      .slice(0, 10).map(level).sort((x, y) => x - y);
    const middle = levels.length ? levels[Math.floor(levels.length / 2)] : 5.5;
    const kids = (books || []).filter(b => {
      if (!b || isCustomId(b.book_id) || (b.heads_up || '').trim()) return false;
      if (b.ar_interest === 'UG' || b.ar_interest === 'MG+' || parseInt(b.ages, 10) >= 12) return false;
      if (['Printz', 'Pulitzer', 'National Book Award', 'Carnegie'].includes(b.award) && !['LG', 'MG'].includes(b.ar_interest)) return false;
      const r = recs[b.book_id];
      return !(r && ['finished', 'reading', 'paused'].includes(r.status));
    });
    const score = b => (Number(b.amz_rating) || 0) * Math.min(1, (Number(b.amz_ratings) || 0) / 50);
    for (const widen of [0, 1, 2, 9]) {
      const lo = middle - 1 - widen, hi = middle + 1.5 + widen;
      const near = kids.filter(b => level(b) === null ? widen >= 2 : level(b) >= lo && level(b) <= hi);
      if (near.length >= 12 || widen === 9) return near.sort((x, y) => score(y) - score(x)).slice(0, max || 60);
    }
    return [];
  }

  /* ---- Saving to a family account ---- */

  // The settings that travel with a reader between her devices, the school quiz link among them (so a grown-up
  // pastes it once, not on every device; it is as private as her password). The others belong to one device: when a
  // backup was last saved, when the weekly numbers were last sent, and how far this device has read the account.
  const SYNCED_SETTINGS = ['goals', 'readerName', 'accent', 'storySeen', 'pets', 'reward', 'schoolSeen', 'schoolLink', 'dudeChat', 'thinkReplies', 'arcade', 'payoutTold', 'arTrack', 'piano', 'spelling', 'timer', 'alerts', 'gifts', 'trail'];

  /**
   * One saved thing as the account stores it. `kind` is 'record' (a book's journal entry), 'book' (a book she added)
   * or 'setting'; `value` is the record, the book or the setting's value, and null when she removed it (the account
   * keeps an empty marker so her other devices hear about it). `at` is when this device saved it.
   */
  function cloudRow(kind, id, value, at) {
    const gone = value === null || value === undefined;
    return { kind, id, data: gone ? {} : kind === 'setting' ? { v: value } : value, client_at: stamp(at) || new Date(0).toISOString(), deleted: gone };
  }

  /**
   * What a row from the account holds, checked the same way as anything else read from outside: { kind, id, value },
   * with value null when it was removed. null when the row isn't something Book Dude saves (so it is ignored).
   */
  function cloudValue(row) {
    if (!isPlain(row) || typeof row.id !== 'string') return null;
    const gone = row.deleted === true;
    const data = isPlain(row.data) ? row.data : {};
    if (row.kind === 'record') {
      if (!safeId(row.id)) return null;
      return { kind: 'record', id: row.id, value: gone ? null : entry(Object.assign({}, data, { id: row.id })) };
    }
    if (row.kind === 'book') {
      if (!isCustomId(row.id)) return null;
      const book = gone ? null : customBook(Object.assign({}, data, { id: row.id }));
      if (book && !book.title) return null;
      return { kind: 'book', id: row.id, value: book };
    }
    if (row.kind === 'setting') {
      if (!SYNCED_SETTINGS.includes(row.id) || gone || data.v === undefined || data.v === null) return null;
      return { kind: 'setting', id: row.id, value: data.v };
    }
    return null;
  }

  /**
   * FIG's family board, ranked the way FIG's own Champions tab ranks it: each player's best score on each level, added
   * up. rows are FIG's saved scores (fig_scores: player, map_id, score), any order. Returns [{ name, total, levels,
   * best }], highest total first (then the best single level, then the name). Rows that don't make sense are left out.
   */
  function figChamps(rows) {
    const per = new Map();
    for (const r of Array.isArray(rows) ? rows.slice(0, 5000) : []) {
      if (!isPlain(r)) continue;
      const name = typeof r.player === 'string' ? r.player.trim().slice(0, 20) : '';
      const map = typeof r.map_id === 'string' && /^E[1-4]M[1-9]$/.test(r.map_id) ? r.map_id : '';
      const score = Number(r.score);
      if (!name || !map || !Number.isFinite(score) || score < 0) continue;
      const p = per.get(name) || { maps: {} };
      p.maps[map] = Math.max(p.maps[map] || 0, Math.round(score));
      per.set(name, p);
    }
    return [...per].map(([name, p]) => {
      const scores = Object.values(p.maps);
      return { name, total: scores.reduce((a, b) => a + b, 0), levels: scores.length, best: Math.max(...scores) };
    }).sort((a, b) => b.total - a.total || b.best - a.best || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  }

  /**
   * Arcade scores from two places, put together: { game: { level: { stars, score } } }, keeping for each level the
   * better result (more stars, then the higher score). Anything that isn't a score is left out, so this is also how
   * scores from outside are checked. A score never goes down by saving.
   */
  function arcadeBest(a, b) {
    const out = {};
    const name = s => typeof s === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(s);
    for (const side of [a, b]) {
      if (!isPlain(side)) continue;
      for (const game of Object.keys(side).slice(0, 50)) {
        if (!name(game) || !isPlain(side[game])) continue;
        for (const level of Object.keys(side[game]).slice(0, 100)) {
          const r = side[game][level];
          if (!name(level) || !isPlain(r)) continue;
          const stars = Number(r.stars), score = Number(r.score);
          if (!Number.isInteger(stars) || stars < 0 || stars > 3 || !Number.isFinite(score)) continue;
          const had = out[game] && out[game][level];
          if (had && (had.stars > stars || (had.stars === stars && had.score >= score))) continue;
          out[game] = out[game] || {};
          out[game][level] = { stars, score: round(score) };
        }
      }
    }
    return out;
  }

  /**
   * Her trip on The Millcreek Trail (docs/games/millcreek-trail), checked before it is kept or handed to the game: the
   * game's own save, as it is, when it has what the game needs (a party, the wagon's numbers, a diary of lines) and
   * fits in 150,000 bytes; null otherwise, so a broken copy never reaches her game. The game marks a trip with `id`
   * when it starts and `saved` (when it was saved) each time; a trip saved before it did that has neither.
   */
  function trail(x) {
    if (!isPlain(x)) return null;
    const num = v => typeof v === 'number' && Number.isFinite(v);
    const text = (v, max) => typeof v === 'string' && v.length <= max;
    if (!Array.isArray(x.party) || x.party.length < 1 || x.party.length > 12) return null;
    if (!x.party.every(m => isPlain(m) && text(m.n, 40) && m.n !== '' && text(m.kind, 20) && typeof m.alive === 'boolean' && num(m.hp))) return null;
    if (!['t', 'miles', 'li', 'cash', 'oxen', 'food'].every(k => num(x[k])) || !text(x.prof, 20) || !text(x.mode, 20)) return null;
    if (!Array.isArray(x.log) || x.log.length > 2000 || !x.log.every(line => text(line, 500))) return null;
    if (x.over !== undefined && typeof x.over !== 'boolean') return null;
    if (x.id !== undefined && !(typeof x.id === 'string' && /^[a-z0-9]{1,40}$/.test(x.id))) return null;
    if (x.saved !== undefined && !(num(x.saved) && x.saved >= 0)) return null;
    let size = Infinity;
    try { size = new TextEncoder().encode(JSON.stringify(x)).length; } catch (e) { /* not something JSON can hold */ }
    return size <= 150000 ? x : null;
  }

  /**
   * Two copies of her trip put together (this device's and the account's), as one trip, never a mix. Copies of the
   * same trip (the same id) keep the one further along the trail, by its date on the trail, then the one saved last;
   * two different trips keep the one saved last, so a trip she started over somewhere else takes over. A copy that
   * isn't a trip (see trail) never wins, and the result is null when neither is one. With nothing to tell them apart,
   * the first copy stays.
   */
  function trailMerge(a, b) {
    const x = trail(a), y = trail(b);
    if (!x || !y) return x || y;
    if (x.id && x.id === y.id && x.t !== y.t) return y.t > x.t ? y : x;
    return (y.saved || 0) > (x.saved || 0) ? y : x;
  }

  /**
   * Whether two saved things are the same, whatever order their parts come in. The account's database keeps an object's
   * parts in an order of its own, so a thing that went up and came back unchanged still reads differently as text. The
   * order of a list does count, and a part JSON leaves out doesn't.
   */
  function same(x, y) {
    const text = v => JSON.stringify(v, (k, part) => (isPlain(part) ? Object.fromEntries(Object.keys(part).sort().map(n => [n, part[n]])) : part));
    return text(x) === text(y);
  }

  /**
   * Whether the account's copy replaces this device's. It does, unless this device has a change of its own to the
   * same thing still waiting to be saved that is as new or newer (`pendingAt`): then this device's goes up instead.
   */
  function cloudWins(rowAt, pendingAt) {
    if (!pendingAt) return true;
    return Date.parse(rowAt) > Date.parse(pendingAt);
  }

  /**
   * One recorded change to a setting (supabase/006_change_log.sql: what it was before and after, only the parts that
   * changed) as plain sentences for her grown-ups, like "Points per payout: 10 → 20". An empty list means nothing a
   * grown-up would care about changed (the app's own bookkeeping), and the change isn't shown. Private things (the
   * passcode, alert topics, the school link) say only that they changed, never what they are. `names` turns a color
   * id into its name and a book id into its title.
   */
  function changeLines(key, before, after, names) {
    names = names || {};
    const color = id => (names.color && names.color(id)) || String(id);
    const title = id => (names.book && names.book(id)) || 'a book';
    const has = (o, k) => isPlain(o) && Object.prototype.hasOwnProperty.call(o, k);
    const cash = n => (typeof n === 'number' ? '$' + (Number.isInteger(n) ? n : n.toFixed(2)) : '—');
    const onOff = v => (v ? 'on' : 'off');
    const num = n => (typeof n === 'number' ? String(n) : '—');
    const dayName = d => { const t = Date.parse(d + 'T12:00:00Z'); return Number.isNaN(t) ? d : new Date(t).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' }); };
    const quote = v => '“' + String(v || '') + '”';
    const was = (label, a, b, show) => label + ': ' + show(a) + ' → ' + show(b);
    const BIG = '(too big to show)';
    if (before === BIG || after === BIG) return ['Changed a lot at once (a backup coming in, maybe)'];
    const TITLES = { reward: 'the reward rules', schoolLink: 'the school quiz link', alerts: 'the alerts', arTrack: 'the AR goals', goals: 'the reading goals', gifts: 'her gifts', piano: 'piano practice', readerName: 'her name', accent: 'her color', pets: 'the visiting pets' };

    if (key === 'readerName') return [before === null || before === undefined ? 'Her name: ' + quote(after) : was('Her name', before, after, quote)];
    if (key === 'accent') return [before === null || before === undefined ? 'Color: ' + color(after) : was('Color', before, after, color)];
    if (key === 'pets') return [before === null || before === undefined ? 'Visiting pets: ' + onOff(after) : was('Visiting pets', before, after, onOff)];
    if (key === 'schoolLink') return [!before ? 'Added the school quiz link' : !after ? 'Removed the school quiz link' : 'Changed the school quiz link'];
    if (key === 'alerts') {
      if (!isPlain(before) || !Object.keys(before).length) return isPlain(after) && Object.keys(after).length ? ['Set up the alerts'] : [];
      if (!isPlain(after)) return ['Turned off the alerts'];
      const out = [];
      if (has(before, 'grown') || has(after, 'grown')) out.push('Changed where the grown-ups’ alerts go');
      if (has(before, 'kid') || has(after, 'kid')) out.push('Changed where her alerts go');
      if (has(before, 'key') || has(after, 'key')) out.push('Changed the Pause and Resume code');
      return out;
    }
    if (before === null || before === undefined) {
      if (key === 'gifts' || key === 'piano') before = key === 'gifts' ? [] : {};
      else return ['Set up ' + TITLES[key]];
    }
    if (after === null || after === undefined) return ['Removed ' + TITLES[key]];

    if (key === 'reward') {
      const L = {
        on: ['Book Money Jar', onOff], perPoint: ['Dollars per point', cash], every: ['Points per payout', num],
        where: ['Where the money goes', quote], prize: ['The reward', quote], paid: ['Payouts already deposited', num],
        school: ['AR report total', v => (typeof v === 'number' ? String(v) : 'not used')],
        screen: ['Screen time for points', onOff], minutes: ['Minutes for every 10 points', num],
        bonus: ['Extra minutes for each book from the list', num], since: ['Extra minutes count for books finished on or after', v => (v ? dayName(v) : 'any day')],
        given: ['Minutes already given', num], toJar: ['Her 10-point choices into the jar', num], toMinutes: ['Her 10-point choices into screen time', num]
      };
      const out = [];
      for (const k of Object.keys(L)) if (has(before, k) || has(after, k)) out.push(was(L[k][0], before[k], after[k], L[k][1]));
      if (has(before, 'special') || has(after, 'special')) {
        const a = isPlain(before.special) ? before.special : {}, b = isPlain(after.special) ? after.special : {};
        for (const id of Object.keys(b)) if (!has(a, id)) out.push('Added ' + title(id) + ' to the extra-minutes list');
        for (const id of Object.keys(a)) if (!has(b, id)) out.push('Took ' + title(id) + ' off the extra-minutes list');
        for (const id of Object.keys(b)) if (has(a, id) && a[id] !== b[id]) out.push(was('Extra minutes for ' + title(id), a[id], b[id], num));
      }
      if (has(before, 'code') || has(after, 'code')) out.push(!before.code ? 'Set the grown-up passcode' : !after.code ? 'Removed the grown-up passcode' : 'Changed the grown-up passcode');
      return out;
    }
    if (key === 'goals') {
      const out = [];
      for (const y of Object.keys(Object.assign({}, before, after)).sort()) out.push(was('Reading goal for ' + y, before[y], after[y], num) + ' points');
      return out;
    }
    if (key === 'arTrack') {
      const out = [];
      if (has(before, 'goal') || has(after, 'goal')) {
        const a = isPlain(before.goal) ? before.goal : {}, b = isPlain(after.goal) ? after.goal : {};
        if (a.quarter !== b.quarter) out.push(was('AR goal each quarter', a.quarter, b.quarter, num) + ' points');
        if (a.year !== b.year) out.push(was('AR goal for the school year', a.year, b.year, num) + ' points');
      }
      if (has(before, 'quarters') || has(after, 'quarters')) out.push('Changed the school’s quarter dates');
      if (has(before, 'missed') || has(after, 'missed')) out.push('Changed the points missed in a quarter');
      if (has(before, 'before') || has(after, 'before')) {
        const v = o => (isPlain(o) ? o.points + ' points (' + o.year + ')' : 'none');
        out.push(was('Points from before the app', before.before, after.before, v));
      }
      return out;
    }
    if (key === 'piano') {
      const out = [], mins = n => String(typeof n === 'number' ? n * PIANO_STEP : 0);
      for (const d of Object.keys(Object.assign({}, before, after)).sort()) out.push(was('Piano on ' + dayName(d), before[d], after[d], mins) + ' minutes');
      return out;
    }
    if (key === 'gifts') {
      const a = new Map((Array.isArray(before) ? before : []).filter(isPlain).map(g => [g.id, g]));
      const b = new Map((Array.isArray(after) ? after : []).filter(isPlain).map(g => [g.id, g]));
      const what = g => (g.dollars ? cash(g.dollars) : g.minutes + ' minutes of screen time') + (g.from ? ' from ' + g.from : '');
      const out = [];
      for (const [id, g] of b) {
        const old = a.get(id);
        if (!old) out.push((g.undone ? 'Gave and took back ' : 'Gave ') + what(g));
        else if (g.undone && !old.undone) out.push('Took back the gift of ' + what(g));
        else if (!g.undone && old.undone) out.push('Gave back the gift of ' + what(g));
      }
      for (const [id, g] of a) if (!b.has(id)) out.push('Removed the gift of ' + what(g));
      return out;
    }
    return [];
  }

  /**
   * How she uses Book Dude, from the usage record (supabase/004_usage.sql), for the grown-ups' "How she uses it".
   * `events` are { kind, name, at, data, grownup_id } for one reader, oldest first; `since` (ms) starts the period;
   * `who` maps a grown-up's user id to their first name. Only plain numbers and code names come back: the page words
   * them (app/insights.js).
   *   time:   seconds per activity (book, cobol, game:<id>), her top books, COBOL tests, games opened on other sites,
   *           and the screen-time clock (minutes given, from gifts, how many times it ran out)
   *   first:  what she starts first after opening the app, and the typical taps and seconds to get there
   *   stuck:  searches that found nothing, screens she leaves quickly, and problems
   *   chores: each grown-up job: how often, who, and the typical seconds and taps
   */
  function usageReport(events, since, who) {
    const mine = (events || []).filter(e => e && Date.parse(e.at) >= since);
    const hers = mine.filter(e => !e.grownup_id);
    const num = v => (Number.isFinite(Number(v)) ? Number(v) : 0);
    const median = list => {
      if (!list.length) return 0;
      const s = list.slice().sort((a, b) => a - b), m = Math.floor(s.length / 2);
      return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
    };
    const tally = (list, key, value) => {
      const out = new Map();
      for (const x of list) { const k = key(x); if (k) out.set(k, (out.get(k) || 0) + (value ? value(x) : 1)); }
      return [...out].map(([k, v]) => ({ key: k, value: v })).sort((a, b) => b.value - a.value || (a.key < b.key ? -1 : 1));
    };
    const ended = hers.filter(e => e.kind === 'activity' && e.data && e.data.phase === 'end');
    const sec = e => Math.max(0, Math.min(6 * 3600, num(e.data.seconds)));   // one stuck activity can't swamp the rest
    // A COBOL test happens inside COBOL, so its time is already in COBOL's.
    const activities = tally(ended.filter(e => e.name !== 'quiz'), e => e.name, sec);
    const quizzes = ended.filter(e => e.name === 'quiz' && e.data.done !== false);
    const clock = mine.filter(e => e.kind === 'clock');
    const given = clock.filter(e => e.name === 'start' || e.name === 'add');
    const time = {
      activities,
      books: tally(ended.filter(e => e.name === 'book' && e.data.book && e.data.book !== 'custom'), e => e.data.book, sec).slice(0, 3),
      quizzes: { taken: quizzes.length, passed: quizzes.filter(e => e.data.passed).length },
      elsewhere: tally(hers.filter(e => e.kind === 'tap' && e.name === 'play-elsewhere'), e => 'game:' + ((e.data && e.data.id) || 'other')),
      clock: {
        given: given.reduce((t, e) => t + num(e.data && e.data.minutes), 0),
        gifts: given.filter(e => e.data && e.data.source === 'gift').reduce((t, e) => t + num(e.data.minutes), 0),
        ups: hers.filter(e => e.kind === 'clock' && e.name === 'up').length
      }
    };

    // After each opening of the app on her device: the first activity she started before the next opening.
    const opens = hers.filter(e => e.kind === 'open');
    const firsts = [], taps = [], secs = [];
    opens.forEach((o, i) => {
      const from = Date.parse(o.at), to = i + 1 < opens.length ? Date.parse(opens[i + 1].at) : Infinity;
      const f = hers.find(e => {
        const t = Date.parse(e.at);
        return t >= from && t < to && ((e.kind === 'activity' && e.data && e.data.phase === 'start') || (e.kind === 'tap' && e.name === 'play-elsewhere'));
      });
      if (!f) { firsts.push('none'); return; }
      firsts.push(f.kind === 'tap' ? 'game:' + ((f.data && f.data.id) || 'other') : f.name);
      if (f.data && f.data.taps !== undefined) taps.push(num(f.data.taps));
      if (f.data && f.data.sinceOpen !== undefined) secs.push(num(f.data.sinceOpen));
      else secs.push(Math.max(0, Math.round((Date.parse(f.at) - from) / 1000)));
    });
    const first = { opens: opens.length, starts: tally(firsts, x => x), taps: median(taps), seconds: median(secs) };

    const searches = hers.filter(e => e.kind === 'search');
    const empty = searches.filter(e => e.data && num(e.data.results) === 0 && e.data.results !== null && e.data.results !== undefined && String(e.data.words || '').trim());
    const screens = new Map();
    for (const e of hers.filter(x => x.kind === 'screen' && x.data)) {
      if (!screens.has(e.name)) screens.set(e.name, []);
      screens.get(e.name).push(num(e.data.seconds));
    }
    const quick = [...screens].filter(([, s]) => s.length >= 3).map(([name, s]) => ({ key: name, visits: s.length, seconds: median(s) }))
      .filter(x => x.seconds < 5).sort((a, b) => a.seconds - b.seconds || b.visits - a.visits).slice(0, 5);
    const problems = tally(mine.filter(e => e.kind === 'problem'), e => e.name);
    const stuck = { searches: searches.length, empty: tally(empty, e => String(e.data.words).trim().toLowerCase()).slice(0, 8), quick, problems: problems.slice(0, 5) };

    const jobs = new Map();
    for (const e of mine.filter(x => x.kind === 'task')) {
      const j = jobs.get(e.name) || { key: e.name, times: 0, secs: [], taps: [], who: new Set() };
      j.times++;
      j.secs.push(num(e.data && e.data.seconds));
      j.taps.push(num(e.data && e.data.taps));
      j.who.add(e.grownup_id ? (who && who[e.grownup_id]) || 'A grown-up' : 'On her device');
      jobs.set(e.name, j);
    }
    const chores = [...jobs.values()].map(j => ({ key: j.key, times: j.times, seconds: median(j.secs), taps: median(j.taps), who: [...j.who].sort() }))
      .sort((a, b) => b.times - a.times || (a.key < b.key ? -1 : 1));

    return { time, first, stuck, chores, events: mine.length };
  }

  return {
    SYNCED_SETTINGS, cloudRow, cloudValue, cloudWins, same, arcadeBest, figChamps, trail, trailMerge, homePoints, schoolYear, ledger, arTrack, quarterOf, arReport, piano, pianoMinutes, pianoWeek, cashWindow, timer, timerLeft, timerState, timerEnds, timerDo, gift, gifts, giftMerge, giftTotals, clock, alerts, topicOk, PIANO_STEP, PIANO_GOAL, spelling, spellMerge, spellPoints, SPELL_LEVELS,
    STATUSES, BACKUP_VERSION, CUSTOM_PREFIX, BackupError, day, entry, changed, isBlank, safeId, isCustomId, customBook, knownPoints,
    reward, rewardStatus, rewardPoints, examPoints, isExam, choices, screenTime, codeHash, metrics, periods, parseBackup, mergeBackup, exportBackup, fold,
    schoolQuizzes, schoolHealth, findBook, readNextCandidates, changeLines, usageReport
  };
});
