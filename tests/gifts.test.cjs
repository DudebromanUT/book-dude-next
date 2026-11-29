/* Gifts from her grown-ups (core.js): minutes that go on the screen-time clock apart from her bank, and money, each
 * with who it is from. Run: node --test tests/gifts.test.cjs */
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../docs/core.js');

const t0 = Date.parse('2026-11-29T22:00:00Z'), M = 60000;
const DAD = '8f14e45f-ceea-467a-9b2a-5b1d0f0c8a11', MOM = '45c48cce-2e2d-4fbd-8a6f-0e1b7b8f3c22';

test('a clock with no gift minutes is exactly what it was before gifts existed', () => {
  const { timer: t } = C.timerDo(null, 'cash', t0, 30, 'abcd1234');
  assert.deepEqual(Object.keys(t), ['id', 'minutes', 'start', 'used', 'stopped', 'at']);
  const more = C.timerDo(t, 'cash', t0 + M, 15, 'other111').timer;
  assert.deepEqual(Object.keys(more), ['id', 'minutes', 'start', 'used', 'stopped', 'at']);
  const stop = C.timerDo(more, 'stop', t0 + 10 * M + 30000);
  assert.deepEqual([stop.back, stop.giftLeft], [34, 0]);
  // A saved clock with a gift that makes no sense reads as one with no gift.
  for (const gift of [0, -5, 2.5, '30', null, true]) assert.equal('gift' in C.timer({ id: 'abcd', minutes: 30, start: t0, gift }), false);
  assert.equal(C.timer({ id: 'abcd', minutes: 30, start: t0, gift: 45 }).gift, 30, 'never more gift minutes than the clock has');
});

test('gift minutes go on the clock apart from her bank, count down first, and never go back to her bank', () => {
  // Quick 30 on a Wednesday: a new clock, all of it a gift.
  let t = C.timerDo(null, 'gift', t0, 30, 'gift0001').timer;
  assert.deepEqual([t.id, t.minutes, t.gift, t.start, C.timerState(t, t0 + M)], ['gift0001', 30, 30, t0, 'running']);
  // Stopped after 10 minutes: nothing goes to her bank, and the 20 gift minutes not used end with the clock.
  assert.deepEqual((({ back, giftLeft }) => [back, giftLeft])(C.timerDo(t, 'stop', t0 + 10 * M)), [0, 20]);

  // Saturday: she cashes in 60 of her own, then Dad adds Quick 30. Gift minutes are used first.
  t = C.timerDo(null, 'cash', t0, 60, 'sat00001').timer;
  t = C.timerDo(t, 'gift', t0 + 5 * M, 30, 'unused01').timer;
  assert.deepEqual([t.id, t.minutes, t.gift], ['sat00001', 90, 30]);
  const early = C.timerDo(t, 'stop', t0 + 10 * M);
  assert.deepEqual([early.back, early.giftLeft], [60, 20], 'after 10 minutes: all 60 of hers go back, 20 gift minutes end');
  const later = C.timerDo(t, 'stop', t0 + 40 * M);
  assert.deepEqual([later.back, later.giftLeft], [50, 0], 'after 40 minutes: the gift is used up and 50 of hers go back');
  // The same the other way round: the gift first, then her own minutes.
  let u = C.timerDo(null, 'gift', t0, 30, 'gift0002').timer;
  u = C.timerDo(u, 'cash', t0 + 5 * M, 60, 'unused02').timer;
  assert.deepEqual([u.minutes, u.gift, C.timerDo(u, 'stop', t0 + 40 * M).back], [90, 30, 50]);

  // Pause and resume keep the gift; so does time running out, and a run-out clock's next gift starts a new clock.
  t = C.timerDo(t, 'pause', t0 + 20 * M).timer;
  t = C.timerDo(t, 'resume', t0 + 30 * M).timer;
  assert.equal(t.gift, 30);
  assert.equal(C.timerState(t, t0 + 100 * M), 'up');
  const next = C.timerDo(t, 'gift', t0 + 101 * M, 60, 'gift0003').timer;
  assert.deepEqual([next.id, next.minutes, next.gift], ['gift0003', 60, 60]);
  // A clock holds at most 24 hours: a gift past that adds only what fits, and only that counts as gift.
  const full = C.timerDo(C.timerDo(null, 'cash', t0, 1430, 'full0001').timer, 'gift', t0, 30, 'x0000001').timer;
  assert.deepEqual([full.minutes, full.gift], [1440, 10]);
  // Nothing to give: no change.
  assert.equal(C.timerDo(null, 'gift', t0, 0, 'none0001').timer, null);
});

test('a gift: who it is from, minutes or money, a message only when a grown-up shares one, and never the reason', () => {
  const g = C.gift({ id: 'gift0001', at: '2026-11-29T15:04:05-07:00', from: '  Dad ', by: DAD, minutes: 30, dollars: 0,
    say: '  For  helping Grandma  ', note: 'Raked the leaves without being asked', why: 'private' });
  assert.deepEqual(g, { id: 'gift0001', at: '2026-11-29T22:04:05.000Z', from: 'Dad', minutes: 30, dollars: 0, by: DAD, say: 'For helping Grandma' });
  assert.equal('note' in g || 'why' in g, false, 'a grown-ups-only note is never saved with her things');
  assert.deepEqual(C.gift({ id: 'gift0002', at: t0, from: 'Mom', dollars: '5.255' }), { id: 'gift0002', at: new Date(t0).toISOString(), from: 'Mom', minutes: 0, dollars: 5.26 });
  // Not a gift: no id, a bad id, no time, nobody it is from, or nothing given.
  for (const bad of [null, [], {}, { id: 'Bad Id', at: t0, from: 'Dad', minutes: 30 }, { id: 'gift0003', from: 'Dad', minutes: 30 },
    { id: 'gift0003', at: t0, from: '   ', minutes: 30 }, { id: 'gift0003', at: t0, from: 'Dad' },
    { id: 'gift0003', at: t0, from: 'Dad', minutes: 0, dollars: 0 }, { id: 'gift0003', at: t0, from: 'Dad', minutes: 2.5 },
    { id: 'gift0003', at: t0, from: 'Dad', minutes: 1441 }, { id: 'gift0003', at: t0, from: 'Dad', dollars: 1001 },
    { id: 'gift0003', at: t0, from: 'Dad', dollars: -5 }, { id: 'gift0003', at: 'someday', from: 'Dad', minutes: 30 }]) {
    assert.equal(C.gift(bad), null, JSON.stringify(bad));
  }
  // Long words are cut short, a sign-in that isn't one is left out, and so is a message of nothing but spaces.
  const long = C.gift({ id: 'gift0004', at: t0, from: 'D'.repeat(60), minutes: 60, by: 'dad', say: '   ' });
  assert.deepEqual([long.from.length, 'by' in long, 'say' in long], [40, false, false]);
  assert.equal(C.gift({ id: 'gift0005', at: t0, from: 'Dad', minutes: 60, say: 'x'.repeat(300) }).say.length, 140);
  assert.equal(C.gift({ id: 'gift0006', at: t0, from: 'Mom and Dad', minutes: 30, dollars: 2 }).dollars, 2, 'minutes and money in one gift');
});

test('gifts from both phones put together: both stay, taking one back is final, and it comes out the same either way round', () => {
  const g = (id, at, extra) => Object.assign({ id, at: new Date(at).toISOString(), from: 'Dad', by: DAD, minutes: 30 }, extra);
  const dads = [g('gift0001', t0), g('gift0002', t0 + 2 * M)];
  const moms = [g('gift0003', t0 + M, { from: 'Mom', by: MOM, minutes: 0, dollars: 5 })];
  const both = C.giftMerge(dads, moms);
  assert.deepEqual(both.map(x => x.id), ['gift0002', 'gift0003', 'gift0001'], 'newest first');
  assert.deepEqual(C.giftMerge(moms, dads), both);
  // Dad takes one back on his phone; Mom's phone still has it as given. Taken back wins, from either side.
  const undone = [g('gift0001', t0, { undone: new Date(t0 + 5 * M).toISOString() })];
  for (const merged of [C.giftMerge(both, undone), C.giftMerge(undone, both)]) {
    assert.equal(merged.find(x => x.id === 'gift0001').undone, new Date(t0 + 5 * M).toISOString());
    assert.equal(merged.length, 3);
  }
  const twice = [g('gift0001', t0, { undone: new Date(t0 + 9 * M).toISOString() })];
  assert.equal(C.giftMerge(twice, undone).find(x => x.id === 'gift0001').undone, new Date(t0 + 5 * M).toISOString(), 'the first time it was taken back');
  // Anything that isn't a gift is left out, and at most 500 are kept, the newest.
  assert.deepEqual(C.giftMerge([null, 'gift', { id: 'x' }], 'not a list'), []);
  const many = Array.from({ length: 520 }, (_, i) => g('many' + String(i).padStart(4, '0'), t0 + i * M));
  const kept = C.giftMerge(many, []);
  assert.deepEqual([kept.length, kept[0].id, kept[499].id], [500, 'many0519', 'many0020']);
  assert.ok(C.SYNCED_SETTINGS.includes('gifts'), 'her gifts travel with her account');
  assert.deepEqual(C.cloudValue(C.cloudRow('setting', 'gifts', both, t0)), { kind: 'setting', id: 'gifts', value: both });
});

test('gift totals: minutes and dollars over a stretch of time, never counting a gift taken back', () => {
  const day = 864e5;
  const list = [
    { id: 'gift0001', at: t0 - 2 * day, from: 'Dad', minutes: 60 },
    { id: 'gift0002', at: t0, from: 'Mom', dollars: 5 },
    { id: 'gift0003', at: t0 + M, from: 'Dad', minutes: 30, dollars: 2.5 },
    { id: 'gift0004', at: t0 + 2 * M, from: 'Dad', minutes: 30, undone: t0 + 3 * M }
  ];
  assert.deepEqual(C.giftTotals(list), { minutes: 90, dollars: 7.5, count: 3 });
  assert.deepEqual(C.giftTotals(list, t0 - day, t0 + day), { minutes: 30, dollars: 7.5, count: 2 });
  assert.deepEqual(C.giftTotals(list, 0, t0), { minutes: 60, dollars: 0, count: 1 });
  assert.deepEqual(C.giftTotals([]), { minutes: 0, dollars: 0, count: 0 });
});
