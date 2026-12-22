/* Every Library article and test follows library/GUIDE.md: safe ids, the right size for its points, refs that name a
 * real section, four different choices, and one open think-about-it question. */
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), { pathToFileURL } = require('node:url');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'docs', 'app', 'library.js')).href);

const words = a => [a.intro, a.closing, ...a.sections.flatMap(s => [...(s.text || []), ...(s.more || [])])].flat()
  .filter(Boolean).join(' ').split(/\s+/).filter(Boolean).length;

// The site is public, so a picture carries no hidden photo data (which can hold the place it was taken), and stays small.
function checkPicture(name, data) {
  assert.ok(data.length <= 400 * 1024, name + ': ' + Math.round(data.length / 1024) + ' KB, over 400');
  for (const mark of ['Exif\0\0', 'EXIF', 'eXIf', 'http://ns.adobe.com/xap/']) assert.ok(!data.includes(Buffer.from(mark, 'latin1')), name + ' still has its hidden photo data');
}

test('every article has a unique id, a voice, and 4 to 12 sections of 1 to 3 paragraphs', async () => {
  const { ARTICLES } = await load();
  const ids = ARTICLES.map(a => a.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const a of ARTICLES) {
    assert.match(a.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, a.id);
    assert.ok(['plain', 'cobol'].includes(a.voice), a.id);
    assert.ok(a.title && a.intro && a.closing, a.id);
    assert.ok(a.sections.length >= 4 && a.sections.length <= 12, a.id + ': ' + a.sections.length + ' sections');
    for (const s of a.sections) assert.ok(s.title && s.text.length >= 1 && s.text.length <= 3, a.id + ': ' + s.title);
    assert.doesNotMatch(JSON.stringify(a), /Maddy|Madeleine|https?:\/\//, a.id);
    const n = words(a);
    assert.ok(n >= 300 && n <= 1500, a.id + ': ' + n + ' words');
  }
});

test('every test matches its length, and every question is well formed', async () => {
  const { ARTICLES, RETIRED } = await load();
  for (const a of ARTICLES.filter(x => x.test)) {
    const t = a.test, long = words(a) > 700;
    assert.deepEqual([t.outOf, t.pass, t.points], long ? [15, 12, 4] : [10, 8, 2], a.id);
    assert.equal(t.questions.length, t.outOf, a.id);
    assert.ok(!RETIRED['exam:' + a.id], a.id + ' reuses a retired test id');
    const titles = new Set(a.sections.map(s => s.title));
    const qs = new Set();
    for (const q of t.questions) {
      assert.ok(titles.has(q.ref), a.id + ': no section "' + q.ref + '"');
      // Four choices, or two (True/False, Yes/No) where her parents asked for that.
      assert.ok(q.choices.length === 4 || q.choices.length === 2, q.q);
      assert.equal(new Set(q.choices).size, q.choices.length, q.q);
      assert.doesNotMatch(q.choices.join('|'), /all of the above|none of the above/i, q.q);
      assert.ok(!qs.has(q.q), 'repeated: ' + q.q);
      qs.add(q.q);
    }
    assert.ok(typeof t.think === 'string' && t.think.length > 20 && t.think.endsWith('?'), a.id + ': think question');
  }
});

test('maps and pictures are safe files saved for offline use, with a caption and alt, and questions about them have one', async () => {
  const { ARTICLES } = await load();
  const docs = path.join(__dirname, '..', 'docs');
  const sw = fs.readFileSync(path.join(docs, 'sw.js'), 'utf8');
  const check = (a, m, dir, name, keys) => {
    const at = a.id + ': ' + m.file;
    assert.deepEqual(Object.keys(m).filter(k => k !== 'credit' || !keys.includes(k)).sort(), ['alt', 'caption', 'file'], at);
    assert.match(m.file, name, at);
    assert.ok(m.caption.trim() && m.alt.trim(), at);
    assert.ok(sw.includes('"' + dir + '/' + m.file + '"'), at + ': run python3 scripts/build.py');
    return fs.readFileSync(path.join(docs, dir, m.file));
  };
  for (const a of ARTICLES) {
    for (const { map } of a.sections.filter(s => s.map)) {
      const svg = check(a, map, 'maps', /^[a-z0-9]+(-[a-z0-9]+)*\.svg$/, []).toString('utf8');
      assert.match(svg, /<svg[^>]*\sviewBox=/, map.file);
      assert.doesNotMatch(svg, /<script|(href|src)\s*=\s*["']\s*(https?:)?\/\/|url\(\s*["']?\s*(https?:)?\/\/|@import/i, map.file);
    }
    for (const { image } of a.sections.filter(s => s.image)) checkPicture(image.file, check(a, image, 'pictures', /^[a-z0-9]+(-[a-z0-9]+)*\.(jpg|png|webp)$/, ['credit']));
    for (const [kind, asks] of [['map', /^look at the maps?\b/i], ['image', /^look at the pictures?\b/i]]) {
      for (const q of a.test ? a.test.questions.filter(x => asks.test(x.q)) : []) {
        assert.ok(a.sections.some(s => s[kind] && s.title === q.ref), a.id + ': no ' + kind + ' in "' + q.ref + '"');
      }
    }
  }
});

test('a picture that is too big, or still holds where it was taken, is caught', () => {
  assert.throws(() => checkPicture('big.jpg', Buffer.alloc(401 * 1024)), /KB/);
  for (const mark of ['Exif\0\0', 'EXIF', 'eXIf', 'http://ns.adobe.com/xap/1.0/']) assert.throws(() => checkPicture('a.jpg', Buffer.from('xx' + mark + 'xx', 'latin1')), /photo data/);
  checkPicture('ok.webp', fs.readFileSync(path.join(__dirname, '..', 'docs', 'img', 'bb.webp')));
});

test('the COBOL history file stays in the Library with no test, and its old test is retired', async () => {
  const { ARTICLES, RETIRED } = await load();
  const h = ARTICLES.find(a => a.id === 'cobol-history');
  assert.ok(h && !h.test);
  assert.equal(RETIRED['exam:cobol'], 'COBOL history test');
  const g = ARTICLES.find(a => a.id === 'guard-dog-wise-owl-dopamine');
  assert.equal(g.test.points, 4);
});
