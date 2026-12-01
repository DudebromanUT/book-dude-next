/* The crew list (docs/crew.js): every character is one entry, and the visits, the speech bubble, the P.S. and Meet the
 * crew all read from it. These check the list itself and that a new character needs nothing but its own entry. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const DOCS = path.join(__dirname, '..', 'docs');
// Loads crew.js and pets.js the way the page does (plain scripts on one window), with any extra entries added to the
// crew list in between, and returns that window.
function load(extra) {
  const window = {};
  const ctx = vm.createContext({ window, console });
  vm.runInContext(fs.readFileSync(path.join(DOCS, 'crew.js'), 'utf8'), ctx, { filename: 'crew.js' });
  if (extra) window.BOOK_CREW.splice(window.BOOK_CREW.length - 1, 0, ...extra);
  vm.runInContext(fs.readFileSync(path.join(DOCS, 'pets.js'), 'utf8'), ctx, { filename: 'pets.js' });
  return window;
}
// Lists made on the page's window, as plain lists here (they come from another context).
const plain = x => JSON.parse(JSON.stringify(x));

test('every crew member has an id, a name, a picture and something to say; the Dude comes last', () => {
  const w = load();
  const crew = w.BOOK_CREW;
  const ids = crew.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length, 'ids are unique');
  assert.equal(ids[ids.length - 1], 'dude');
  for (const c of crew) {
    assert.ok(c.name, c.id + ' has a name');
    assert.ok(c.face ? fs.existsSync(path.join(DOCS, c.face)) : w.BookPets.art[c.art], c.id + ' has a picture that exists');
    if (c.id !== 'dude') assert.ok(Array.isArray(c.lines) && c.lines.length >= 3, c.id + ' has lines');
  }
});

test('the visitors are the crew members with visits, in the list order, and the Dude stays home', () => {
  const w = load();
  assert.deepEqual(plain(w.BookPets.pets), ['bb', 'bobby', 'maple', 'fig', 'hawk', 'gerald']);
  assert.equal(w.BookPets.kinds.hawk, 'red-tailed hawk');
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
