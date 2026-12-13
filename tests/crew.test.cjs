/* The crew list (docs/crew.js): every character is one entry, and the visits, the speech bubble, the P.S. and Meet the
 * crew all read from it. These check the list itself and that a new character needs nothing but its own entry. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const DOCS = path.join(__dirname, '..', 'docs');
// Loads crew.js and pets.js the way the page does (plain scripts on one window), with any extra entries added to the
// crew list in between, and returns that window. The device's date is `on` (default Oct 9, outside every season), and
// `storage` stands in for localStorage.
function load(extra, on, storage, document) {
  const window = {};
  const start = Date.parse((on || '2026-10-09') + 'T12:00:00');
  const FakeDate = class extends Date { constructor(...a) { if (a.length) super(...a); else super(start); } static now() { return start; } };
  const ctx = vm.createContext({ window, console, Date: FakeDate, localStorage: storage, document });
  vm.runInContext(fs.readFileSync(path.join(DOCS, 'crew.js'), 'utf8'), ctx, { filename: 'crew.js' });
  if (extra) window.BOOK_CREW.splice(window.BOOK_CREW.length - 1, 0, ...extra);
  vm.runInContext(fs.readFileSync(path.join(DOCS, 'pets.js'), 'utf8'), ctx, { filename: 'pets.js' });
  return window;
}
// Lists made on the page's window, as plain lists here (they come from another context).
const plain = x => JSON.parse(JSON.stringify(x));

test('every crew member has an id, a name, a picture and something to say; the Dude comes last', () => {
  const w = load(null, '2026-12-13');
  const crew = w.BOOK_CREW;
  const ids = crew.map(c => c.id);
  assert.ok(ids.includes('nick'), 'in December everyone is here, Nick too');
  assert.equal(new Set(ids).size, ids.length, 'ids are unique');
  assert.equal(ids[ids.length - 1], 'dude');
  for (const c of crew) {
    assert.ok(c.name, c.id + ' has a name');
    assert.ok(c.face ? fs.existsSync(path.join(DOCS, c.face)) : w.BookPets.art[c.art], c.id + ' has a picture that exists');
    for (const pic of [c.walk && c.walk.img, c.walk && c.walk.puff].filter(Boolean)) assert.ok(fs.existsSync(path.join(DOCS, pic)), pic + ' exists');
    if (c.id !== 'dude') assert.ok(Array.isArray(c.lines) && c.lines.length >= 3, c.id + ' has lines');
  }
});

test('the visitors are the crew members with visits, in the list order, and the Dude stays home', () => {
  const w = load();
  assert.deepEqual(plain(w.BookPets.pets), ['bb', 'bobby', 'maple', 'fig', 'hawk', 'gerald']);
  assert.equal(w.BookPets.kinds.hawk, 'red-tailed hawk');
});

test('Jolly Old Gassy Nick is around from December 1 through New Year\'s Day, and nowhere the rest of the year', () => {
  const here = on => load(null, on).BOOK_CREW.some(c => c.id === 'nick');
  for (const on of ['2026-12-01', '2026-12-25', '2026-12-31', '2027-01-01']) assert.ok(here(on), 'here on ' + on);
  for (const on of ['2026-11-30', '2027-01-02', '2027-07-04', '2026-10-09']) assert.ok(!here(on), 'gone on ' + on);
  const w = load(null, '2026-12-13');
  assert.deepEqual(plain(w.BookPets.pets), ['bb', 'bobby', 'maple', 'fig', 'hawk', 'gerald', 'nick'], 'in December he takes a turn visiting');
  const nick = w.BOOK_CREW.find(c => c.id === 'nick');
  assert.equal(nick.title, 'Head of Gifts');
  assert.ok(!nick.ps, 'he signs no P.S.');
  assert.ok(nick.visits.flies && nick.walk.puff, 'he flies around on gas power');
});

test('everyone wears a Santa hat from December 1 through New Year\'s Day, except Nick, who has his own', () => {
  const hats = on => {
    const classes = new Set();
    const document = { documentElement: { classList: { toggle: (c, on2) => (on2 ? classes.add(c) : classes.delete(c)) } } };
    load(null, on, undefined, document);
    return classes.has('santa-hats');
  };
  for (const on of ['2026-12-01', '2026-12-25', '2027-01-01']) assert.ok(hats(on), 'hats on ' + on);
  for (const on of ['2026-11-30', '2027-01-02', '2026-10-09']) assert.ok(!hats(on), 'no hats on ' + on);
  const w = load(null, '2026-12-13');
  for (const id of ['maple', 'fig', 'bobby', 'hawk', 'gerald']) assert.match(w.BookPets.art[id], /class="santa-hat"/, id + '\'s drawing has a hat');
  assert.equal((w.BookPets.art.hawk.match(/class="santa-hat"/g) || []).length, 2, 'Reddy keeps it on perched and flying');
  const crew = w.BOOK_CREW;
  assert.ok(crew.find(c => c.id === 'bb').walk.hat, 'BB\'s picture has a place for one');
  assert.equal(crew.find(c => c.id === 'nick').hat, false);
  assert.match(w.BookPets.hat('face-hat'), /^<svg class="santa-hat face-hat"/);
});

test('a device that has had visitors before gets Nick first, once each December', () => {
  const store = () => { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), m }; };
  // start() picks the visitor, then needs a page to put it on; there is no page here, and the pick is all this checks.
  const visitor = (on, s) => { try { load(null, on, s).BookPets.start(); } catch (e) { /* no page */ } };
  const s = store();
  s.setItem('book-dude-next:pet', '2');
  s.setItem('book-dude-next:pet:gerald', '1');
  visitor('2026-12-13', s);
  assert.equal(s.getItem('book-dude-next:pet:nick:2026'), '1', 'his December visit is used up');
  assert.equal(s.getItem('book-dude-next:pet'), '2', 'and the others keep their place in line');
  visitor('2026-12-14', s);
  assert.equal(s.getItem('book-dude-next:pet'), '3', 'after that he waits his turn');
  visitor('2027-01-01', s);
  assert.equal(s.getItem('book-dude-next:pet'), '4', 'New Year\'s Day is the same season');
  const fresh = store();
  visitor('2026-12-13', fresh);
  assert.equal(fresh.getItem('book-dude-next:pet:nick:2026'), null, 'a brand-new device meets BB first');
});

test('each P.S. the app can show has exactly one crew member who signs it', () => {
  const crew = load().BOOK_CREW;
  for (const key of ['gift', 'owed', 'choose', 'quiz', 'quizGrownup', 'close', 'minutes', 'reading', 'readingStart', 'pick', 'spelling', 'cobol']) {
    const signers = crew.filter(c => c.ps && Array.isArray(c.ps[key]) && c.ps[key].length).map(c => c.id);
    assert.equal(signers.length, 1, key + ' is signed by ' + (signers.join(', ') || 'nobody'));
  }
  assert.deepEqual(plain(crew.filter(c => c.ps).map(c => c.id)), ['bb', 'bobby', 'fig', 'dude'],
    'spelling is BB\'s, points are Bobby Joe\'s, the clock, reading and picking a book are Fig\'s, and COBOL\'s files are the Dude\'s');
});

test('a new character needs only its own entry: a name, a picture and a few lines, and visits if it should walk by', () => {
  const pip = { id: 'pip', name: 'Pip', kind: 'hedgehog', face: 'img/dog.jpg', lines: ['Hi.', 'Hello.', 'Hey.'], visits: { size: 50, speed: 40 } };
  const w = load([pip]);
  assert.deepEqual(plain(w.BookPets.pets), ['bb', 'bobby', 'maple', 'fig', 'hawk', 'gerald', 'pip'], 'it takes its turn visiting');
  assert.equal(w.BookPets.kinds.pip, 'hedgehog');
  const homebody = load([{ id: 'sock', name: 'Sock', face: 'img/dog.jpg', lines: ['...'] }]);
  assert.ok(!homebody.BookPets.pets.includes('sock'), 'no visits, no walking by');
});
