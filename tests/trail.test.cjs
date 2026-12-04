/* Her trip on The Millcreek Trail, travelling with her account (core.js trail, trailMerge): checked before it is kept
 * or handed to the game, and two copies put together as one trip. Run: node --test tests/trail.test.cjs */
const test = require('node:test'), assert = require('node:assert/strict');
const C = require('../docs/core.js');

const DAY = 86400000, start = Date.UTC(1862, 3, 1), now = Date.parse('2026-12-02T20:00:00Z');
// A trip the way the game saves one (docs/games/millcreek-trail/game.js), with any fields changed.
const trip = o => Object.assign({
  party: [['Dadam', 'human'], ['Katrina', 'human'], ['Addie', 'human'], ['Mabel', 'dog'], ['Twig', 'cat'], ['Gigi', 'blanket']]
    .map(([n, kind]) => ({ n, kind, l: 'family', hp: 100, sick: null, alive: true, ride: false })),
  prof: 'farmer', cash: 400, mode: 'gentle', t: start, miles: 0, li: 0, forts: 0, oxen: 6, food: 500, clothes: 12, bullets: 100,
  wheel: 1, axle: 1, tongue: 1, pace: 0, rat: 0, log: [], weather: 'clear', over: false, pend: null
}, o);

test('her trip travels with her account like her other settings', () => {
  assert.ok(C.SYNCED_SETTINGS.includes('trail'));
  const mine = trip({ id: 'mpq3x2k9ab', saved: now, miles: 120, log: ['April 3, 1862: reached San Joaquin River crossing.'] });
  const row = C.cloudRow('setting', 'trail', mine, new Date(now).toISOString());
  assert.deepEqual(C.cloudValue(JSON.parse(JSON.stringify(row))), { kind: 'setting', id: 'trail', value: mine });
  // Nothing else about saving to the account changes.
  assert.equal(C.cloudValue({ kind: 'setting', id: 'trip', data: { v: mine }, deleted: false }), null, 'only the names on the list travel');
});

test('a trip the game saved is kept as it is, with or without the marks the game now adds', () => {
  const old = trip({ miles: 330, li: 2, t: start + 20 * DAY, sights: ['yosemite'], rv: null, going: false });
  assert.equal(C.trail(old), old, 'a trip saved before the game marked them');
  const marked = trip({ id: 'mpq3x2k9ab', saved: now, over: true });
  assert.equal(C.trail(marked), marked);
  assert.equal(C.trail(trip({ party: trip().party.map((m, i) => i === 3 ? Object.assign({}, m, { alive: false, hp: 0 }) : m) })) !== null, true, 'a party with losses');
});

test('a copy that is not a trip never reaches her game', () => {
  const bad = [
    null, 'a trip', [trip()], {},
    trip({ party: [] }), trip({ party: 'everyone' }), trip({ party: Array.from({ length: 13 }, () => trip().party[0]) }),
    trip({ party: [{ n: '', kind: 'human', alive: true, hp: 100 }] }), trip({ party: [{ n: 'Addie', kind: 'human', alive: 'yes', hp: 100 }] }),
    trip({ party: [{ n: 'x'.repeat(41), kind: 'human', alive: true, hp: 100 }] }), trip({ party: [{ n: 'Addie', kind: 'human', alive: true, hp: '100' }] }),
    trip({ miles: '120' }), trip({ t: NaN }), trip({ cash: Infinity }), trip({ oxen: undefined }), trip({ prof: 7 }), trip({ mode: null }),
    trip({ log: 'reached the fort' }), trip({ log: [1, 2] }), trip({ log: ['x'.repeat(501)] }), trip({ log: Array(2001).fill('a day') }),
    trip({ over: 'no' }), trip({ id: 'Trip-1' }), trip({ id: '../../x' }), trip({ id: 'a'.repeat(41) }), trip({ id: 12 }),
    trip({ saved: -1 }), trip({ saved: '2026-12-02' }),
    trip({ diary: 'é'.repeat(80000) })
  ];
  for (const x of bad) assert.equal(C.trail(x), null, JSON.stringify(x).slice(0, 80));
  const loop = trip(); loop.self = loop;
  assert.equal(C.trail(loop), null, 'something JSON can\'t hold');
  assert.notEqual(C.trail(trip({ diary: 'a'.repeat(140000) })), null, 'big, but under 150,000 bytes');
});

test('copies of the same trip keep the one further along, whatever the clocks say', () => {
  const here = trip({ id: 'mpq3x2k9ab', t: start + 30 * DAY, miles: 500, saved: now });
  // Her other device saved this trip later by its clock, but she had played less there.
  const there = trip({ id: 'mpq3x2k9ab', t: start + 12 * DAY, miles: 160, saved: now + 10 * 60000 });
  assert.equal(C.trailMerge(here, there), here);
  assert.equal(C.trailMerge(there, here), here);
  // The same day on the trail (a stop at a store, say): the one saved last.
  const shopped = trip({ id: 'mpq3x2k9ab', t: start + 30 * DAY, miles: 500, cash: 120, saved: now + 60000 });
  assert.equal(C.trailMerge(here, shopped), shopped);
  assert.equal(C.trailMerge(shopped, here), shopped);
  // A finished trip is the furthest along of all.
  const done = trip({ id: 'mpq3x2k9ab', t: start + 95 * DAY, miles: 1310, over: true, saved: now - DAY });
  assert.equal(C.trailMerge(here, done), done);
});

test('two different trips keep the one saved last, so starting over somewhere else takes over', () => {
  const old = trip({ id: 'mpq3x2k9ab', t: start + 60 * DAY, miles: 900, saved: now - DAY });
  const fresh = trip({ id: 'mpr7c1zz04', t: start, miles: 0, saved: now });
  assert.equal(C.trailMerge(old, fresh), fresh);
  assert.equal(C.trailMerge(fresh, old), fresh);
  // A trip saved before the game marked them loses to any marked one, and two unmarked ones keep the first.
  const unmarked = trip({ miles: 700, t: start + 50 * DAY });
  assert.equal(C.trailMerge(unmarked, fresh), fresh);
  assert.equal(C.trailMerge(fresh, unmarked), fresh);
  const other = trip({ miles: 20, t: start + DAY });
  assert.equal(C.trailMerge(unmarked, other), unmarked);
  assert.equal(C.trailMerge(other, unmarked), other);
});

test('a broken copy never wins, and nothing at all stays nothing', () => {
  const mine = trip({ id: 'mpq3x2k9ab', saved: now });
  assert.equal(C.trailMerge(mine, { party: 'gone', saved: now + DAY }), mine);
  assert.equal(C.trailMerge(null, mine), mine);
  assert.equal(C.trailMerge(mine, undefined), mine);
  assert.equal(C.trailMerge(null, null), null);
  assert.equal(C.trailMerge('x', {}), null);
});
