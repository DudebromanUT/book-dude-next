/* Saving to a family account, the parts with no browser in them (docs/core.js): how a saved thing is written for the
 * account, how one read back is checked, and which copy wins when a device and the account disagree. */
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../docs/core.js');

test('a record, an added book and a setting each become one row; removing something leaves an empty marker', () => {
  const rec = C.entry({ id: 'hatchet--gary-paulsen', status: 'finished', note: 'Brian!', updatedAt: '2026-11-01T10:00:00.000Z' });
  assert.deepEqual(C.cloudRow('record', rec.id, rec, rec.updatedAt), { kind: 'record', id: rec.id, data: rec, client_at: '2026-11-01T10:00:00.000Z', deleted: false });
  assert.deepEqual(C.cloudRow('setting', 'pets', false, '2026-11-02T10:00:00Z'), { kind: 'setting', id: 'pets', data: { v: false }, client_at: '2026-11-02T10:00:00Z', deleted: false });
  assert.deepEqual(C.cloudRow('book', 'mine:abc', null, '2026-11-03T10:00:00Z'), { kind: 'book', id: 'mine:abc', data: {}, client_at: '2026-11-03T10:00:00Z', deleted: true });
  // A time that isn't one never breaks the save: it counts as the oldest possible.
  assert.equal(C.cloudRow('setting', 'pets', true, 'yesterday-ish').client_at, '1970-01-01T00:00:00.000Z');
});

test('a row read back from the account is checked like anything from outside', () => {
  const rec = C.entry({ id: 'hatchet--gary-paulsen', status: 'finished', rating: 5, updatedAt: '2026-11-01T10:00:00.000Z' });
  assert.deepEqual(C.cloudValue(C.cloudRow('record', rec.id, rec, rec.updatedAt)), { kind: 'record', id: rec.id, value: rec });
  // The row's own id is the one that counts, and junk inside is cleaned the usual way.
  const odd = C.cloudValue({ kind: 'record', id: 'frindle--andrew-clements', data: { id: 'something-else', status: 'eaten', rating: 99, note: 7 }, deleted: false });
  assert.deepEqual([odd.value.id, odd.value.status, odd.value.rating, odd.value.note], ['frindle--andrew-clements', '', null, '']);
  assert.deepEqual(C.cloudValue({ kind: 'record', id: 'mine:abc', data: {}, deleted: true }), { kind: 'record', id: 'mine:abc', value: null });
  const book = C.cloudValue({ kind: 'book', id: 'mine:abc', data: { title: '  The   Purple Pancake  ', author: 'Sam', photo: 'javascript:alert(1)' }, deleted: false });
  assert.deepEqual([book.value.id, book.value.title, book.value.photo], ['mine:abc', 'The Purple Pancake', undefined]);
  assert.deepEqual(C.cloudValue({ kind: 'setting', id: 'accent', data: { v: 'teal' }, deleted: false }), { kind: 'setting', id: 'accent', value: 'teal' });
  // Not Book Dude's: unknown kinds, unsafe ids, a book with no title, a book id on a catalog book, settings that stay on one device.
  for (const row of [null, 'x', { kind: 'score', id: 'a', data: {} }, { kind: 'record', id: '__proto__', data: {} }, { kind: 'record', id: 7, data: {} },
    { kind: 'book', id: 'mine:abc', data: { title: '' } }, { kind: 'book', id: 'hatchet--gary-paulsen', data: { title: 'Hatchet' } },
    { kind: 'setting', id: 'reportAt', data: { v: '2026-11-01T10:00:00Z' } }, { kind: 'setting', id: 'lastExportAt', data: { v: 'x' } },
    { kind: 'setting', id: 'accent', data: {} }, { kind: 'setting', id: 'accent', data: { v: 'teal' }, deleted: true }]) {
    assert.equal(C.cloudValue(row), null, JSON.stringify(row));
  }
  // The school quiz link travels with the reader: a grown-up pastes it once and every device she signs in on has it.
  const link = 'https://script.google.com/macros/s/X/exec?key=abc';
  assert.deepEqual(C.cloudValue(C.cloudRow('setting', 'schoolLink', link, '2026-11-01T10:00:00Z')), { kind: 'setting', id: 'schoolLink', value: link });
});

test('the account\'s copy wins unless this device has a change of its own, as new or newer, still waiting', () => {
  assert.equal(C.cloudWins('2026-11-05T10:00:00Z', undefined), true, 'nothing waiting here');
  assert.equal(C.cloudWins('2026-11-05T10:00:00Z', '2026-11-04T10:00:00Z'), true, 'the account is newer');
  assert.equal(C.cloudWins('2026-11-05T10:00:00Z', '2026-11-05T10:00:00Z'), false, 'the same change coming back');
  assert.equal(C.cloudWins('2026-11-05T10:00:00Z', '2026-11-06T10:00:00Z'), false, 'this device is newer: its copy goes up');
  assert.equal(C.cloudWins('not a time', '2026-11-06T10:00:00Z'), false);
});

test('arcade scores: two sets become one with the better result on each level, and junk is left out', () => {
  const here = { 'maple-madness': { poop: { stars: 2, score: 140 }, fig: { stars: 1, score: 30 } } };
  const there = { 'maple-madness': { poop: { stars: 3, score: 90 }, fig: { stars: 1, score: 55 }, tug: { stars: 3, score: 12.5 } } };
  const best = { 'maple-madness': { poop: { stars: 3, score: 90 }, fig: { stars: 1, score: 55 }, tug: { stars: 3, score: 12.5 } } };
  assert.deepEqual(C.arcadeBest(here, there), best, 'more stars wins, then the higher score');
  assert.deepEqual(C.arcadeBest(there, here), best, 'whichever side it comes from');
  assert.deepEqual(C.arcadeBest(best, {}), best);
  assert.deepEqual(C.arcadeBest(undefined, null), {});
  // Only real scores for properly named games and levels get in.
  assert.deepEqual(C.arcadeBest({}, { 'maple-madness': { poop: { stars: 9, score: 1 }, fig: { stars: 2, score: 'lots' }, 'Bad Name': { stars: 1, score: 1 }, tug: 'won', water: { stars: 2, score: 71 } },
    __proto__: { x: { stars: 1, score: 1 } }, '<script>': { a: { stars: 1, score: 1 } }, other: 'x' }), { 'maple-madness': { water: { stars: 2, score: 71 } } });
  // They travel with the reader like her other settings.
  assert.deepEqual(C.cloudValue(C.cloudRow('setting', 'arcade', best, '2026-11-15T10:00:00Z')).value, best);
});

// The account's database keeps an object's parts in an order of its own: shorter names first, then by letter.
const fromAccount = x => (Array.isArray(x) ? x.map(fromAccount) : x && typeof x === 'object'
  ? Object.fromEntries(Object.keys(x).sort((a, b) => a.length - b.length || (a < b ? -1 : 1)).map(k => [k, fromAccount(x[k])])) : x);

test('scores, a trip and spelling that come back in the account\'s own order are the same, so they are not saved again', () => {
  const scores = { 'maple-madness': { poop: { stars: 2, score: 100 }, tug: { stars: 3, score: 9 } } };
  const trip = { id: 'trip1', party: [{ n: 'Mia', kind: 'kid', hp: 90, alive: true }], prof: 'banker', cash: 40, mode: 'easy', t: 12, miles: 80, li: 1, oxen: 6, food: 500, log: ['Day 1', 'Day 2'], saved: 1000 };
  const words = C.spelling({ t: 5, earned: { because: { lv: 'one', d: '2026-11-02' }, and: { lv: 'one', d: '2026-11-03' } }, streaks: { 10: '2026-11-03' } });
  assert.equal(Object.keys(words.earned).length, 2, 'both words count');
  for (const [mine, both] of [[scores, C.arcadeBest], [trip, C.trailMerge], [words, C.spellMerge]]) {
    const theirs = fromAccount(mine);
    assert.notEqual(JSON.stringify(theirs), JSON.stringify(mine), 'the order really is different');
    assert.equal(C.same(both(mine, theirs), theirs), true);
    assert.equal(C.same(both(theirs, mine), mine), true);
  }
});

test('a real difference is still a difference', () => {
  assert.equal(C.same({ tug: { stars: 3, score: 9 } }, { tug: { stars: 3, score: 10 } }), false, 'a better score');
  assert.equal(C.same({ tug: { stars: 3 } }, { tug: { stars: 3 }, poop: { stars: 1 } }), false, 'one more level');
  assert.equal(C.same(['Day 1', 'Day 2'], ['Day 2', 'Day 1']), false, 'a list is in the order it was written');
  assert.equal(C.same({ note: '' }, {}), false);
  assert.equal(C.same(null, {}), false);
  assert.equal(C.same(undefined, null), false);
  assert.equal(C.same({ a: { b: 1 } }, { a: '{"b":1}' }), false);
  // What JSON leaves out was never saved, so it isn't a difference.
  assert.equal(C.same({ stars: 1, by: undefined }, { stars: 1 }), true);
  assert.equal(C.same(undefined, undefined), true);
});

test('recent changes say what changed in plain words, keep private things private, and skip bookkeeping', () => {
  const names = { color: id => ({ teal: 'Teal', plum: 'Plum' })[id], book: id => ({ 'holes--louis-sachar': 'Holes' })[id] };
  const say = (key, a, b) => C.changeLines(key, a, b, names);
  assert.deepEqual(say('reward', { every: 10, minutes: 30 }, { every: 20, minutes: 45 }), ['Points per payout: 10 → 20', 'Minutes for every 10 points: 30 → 45']);
  assert.deepEqual(say('reward', { perPoint: 1 }, { perPoint: 0.5 }), ['Dollars per point: $1 → $0.50']);
  assert.deepEqual(say('reward', { toJar: 2 }, { toJar: 3 }), ['Her 10-point choices into the jar: 2 → 3']);
  assert.deepEqual(say('reward', { special: {} }, { special: { 'holes--louis-sachar': 30 } }), ['Added Holes to the extra-minutes list']);
  assert.deepEqual(say('reward', { schoolNew: {}, codeReset: '' }, { schoolNew: { q1: 2 }, codeReset: '2026-12-01' }), [], 'bookkeeping only: not shown');
  assert.deepEqual(say('reward', null, { on: true, every: 10 }), ['Set up the reward rules']);
  // The passcode, the alert topics and the school link: that they changed, never what they are.
  assert.deepEqual(say('reward', { code: 'aaaa1111' }, { code: 'bbbb2222' }), ['Changed the grown-up passcode']);
  assert.deepEqual(say('alerts', { grown: 'topic-one-abc' }, { grown: 'topic-two-xyz' }), ['Changed where the grown-ups’ alerts go']);
  assert.deepEqual(say('schoolLink', 'https://a.example/x?key=1', 'https://a.example/x?key=2'), ['Changed the school quiz link']);
  for (const line of [].concat(say('reward', { code: 'aaaa1111' }, { code: 'bbbb2222' }), say('alerts', { grown: 'topic-one-abc' }, { grown: 'topic-two-xyz' }), say('schoolLink', '', 'https://a.example/x?key=1')))
    assert.doesNotMatch(line, /aaaa|bbbb|topic-|example|key=/);
  assert.deepEqual(say('accent', 'teal', 'plum'), ['Color: Teal → Plum']);
  assert.deepEqual(say('readerName', 'Mia', 'Mimi'), ['Her name: “Mia” → “Mimi”']);
  assert.deepEqual(say('pets', true, false), ['Visiting pets: on → off']);
  assert.deepEqual(say('piano', {}, { '2026-12-14': 3 }), ['Piano on Mon, Dec 14: 0 → 45 minutes']);
  assert.deepEqual(say('piano', null, { '2026-12-14': 2 }), ['Piano on Mon, Dec 14: 0 → 30 minutes']);
  const gift = { id: 'gift0002', at: '2026-12-05T12:00:00.000Z', from: 'Mom', minutes: 0, dollars: 5 };
  assert.deepEqual(say('gifts', [], [gift]), ['Gave $5 from Mom']);
  assert.deepEqual(say('gifts', [gift], [Object.assign({}, gift, { undone: '2026-12-05T13:00:00.000Z' })]), ['Took back the gift of $5 from Mom']);
  assert.deepEqual(say('gifts', [], [{ id: 'g3', from: 'Dad', minutes: 15, dollars: 0 }]), ['Gave 15 minutes of screen time from Dad']);
  assert.deepEqual(say('arTrack', { goal: { quarter: 62.5, year: 250 } }, { goal: { quarter: 70, year: 250 } }), ['AR goal each quarter: 62.5 → 70 points']);
  assert.deepEqual(say('goals', { 2026: 40 }, { 2026: 50 }), ['Reading goal for 2026: 40 → 50 points']);
  assert.deepEqual(say('piano', '(too big to show)', '(too big to show)'), ['Changed a lot at once (a backup coming in, maybe)']);
  assert.deepEqual(say('timer', { a: 1 }, { a: 2 }), [], 'anything else isn\'t described');
});

test('how she uses it: her time, what she starts first, where she gets stuck, and the grown-up jobs', () => {
  const t0 = Date.parse('2026-12-10T15:00:00Z');
  const at = s => new Date(t0 + s * 1000).toISOString();
  const ev = (s, kind, name, data, grownup) => ({ kind, name, at: at(s), data: data || {}, grownup_id: grownup || null });
  const events = [
    ev(-40 * 86400, 'activity', 'book', { phase: 'end', seconds: 9999 }),                     // before the period
    ev(0, 'open', 'app'),
    ev(5, 'activity', 'book', { phase: 'start', taps: 2, sinceOpen: 5, book: 'hatchet--gary-paulsen' }),
    ev(605, 'activity', 'book', { phase: 'end', seconds: 600, book: 'hatchet--gary-paulsen' }),
    ev(610, 'search', 'explore', { words: 'Dragons ', results: 0 }),
    ev(620, 'search', 'explore', { words: 'dragons', results: 0 }),
    ev(630, 'search', 'explore', { words: 'cats', results: 4 }),
    ev(640, 'search', 'explore', { words: '', filters: { level: 'easy' }, results: 0 }),   // a filter alone isn't a "found nothing"
    ev(700, 'open', 'app'),
    ev(720, 'activity', 'game:spelling-bee', { phase: 'start' }),
    ev(1020, 'activity', 'game:spelling-bee', { phase: 'end', seconds: 300 }),
    ev(1100, 'open', 'app'),
    ev(1110, 'tap', 'play-elsewhere', { id: 'fig' }),
    ev(1200, 'open', 'app'),
    ev(1210, 'activity', 'cobol', { phase: 'start', taps: 4, sinceOpen: 10 }),
    ev(1220, 'activity', 'quiz', { phase: 'start' }),
    ev(1400, 'activity', 'quiz', { phase: 'end', seconds: 180, passed: true }),
    ev(1500, 'activity', 'quiz', { phase: 'end', seconds: 20, done: false }),
    ev(1800, 'activity', 'cobol', { phase: 'end', seconds: 590 }),
    ev(1900, 'open', 'app'),
    ...[1, 2, 3].map(i => ev(1900 + i, 'screen', 'tab:shelves', { seconds: 2 })),
    ...[1, 2, 3].map(i => ev(1950 + i, 'screen', 'tab:explore', { seconds: 40 })),
    ...[1, 2].map(i => ev(1990 + i, 'screen', 'box:passcode', { seconds: 1 })),
    ev(2000, 'problem', 'sync', {}),
    ev(2100, 'clock', 'start', { minutes: 30, source: 'earned' }, 'dad-id'),
    ev(2200, 'clock', 'add', { minutes: 15, source: 'gift' }, 'mom-id'),
    ev(4000, 'clock', 'up', { minutes: 45 }),
    ev(4000, 'clock', 'up', { minutes: 45 }, 'dad-id'),                                        // his phone saw it too: not counted
    ev(2100, 'task', 'minutes-given', { seconds: 40, taps: 3 }, 'dad-id'),
    ev(5100, 'task', 'minutes-given', { seconds: 20, taps: 5 }, 'mom-id'),
    ev(5200, 'task', 'piano-add', { seconds: 8, taps: 1 })
  ];
  const r = C.usageReport(events, t0 - 7 * 864e5, { 'dad-id': 'Dad', 'mom-id': 'Mom' });
  assert.deepEqual(r.time.activities, [{ key: 'book', value: 600 }, { key: 'cobol', value: 590 }, { key: 'game:spelling-bee', value: 300 }], 'a COBOL test is part of COBOL\'s time');
  assert.deepEqual(r.time.books, [{ key: 'hatchet--gary-paulsen', value: 600 }]);
  assert.deepEqual(r.time.quizzes, { taken: 1, passed: 1 }, 'a test she left isn\'t taken');
  assert.deepEqual(r.time.elsewhere, [{ key: 'game:fig', value: 1 }]);
  assert.deepEqual(r.time.clock, { given: 45, gifts: 15, ups: 1 });
  assert.deepEqual(r.first, { opens: 5, starts: [{ key: 'book', value: 1 }, { key: 'cobol', value: 1 }, { key: 'game:fig', value: 1 }, { key: 'game:spelling-bee', value: 1 }, { key: 'none', value: 1 }], taps: 3, seconds: 10 });
  assert.deepEqual(r.stuck.empty, [{ key: 'dragons', value: 2 }]);
  assert.equal(r.stuck.searches, 4);
  assert.deepEqual(r.stuck.quick, [{ key: 'tab:shelves', visits: 3, seconds: 2 }], 'three visits or more, usually under 5 seconds');
  assert.deepEqual(r.stuck.problems, [{ key: 'sync', value: 1 }]);
  assert.deepEqual(r.chores, [
    { key: 'minutes-given', times: 2, seconds: 30, taps: 4, who: ['Dad', 'Mom'] },
    { key: 'piano-add', times: 1, seconds: 8, taps: 1, who: ['On her device'] }]);
  assert.equal(C.usageReport(events, t0 + 86400e3, {}).events, 0, 'nothing in the period');
});
