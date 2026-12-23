/* Every Library article and test follows library/GUIDE.md: safe ids, the right size for its points, refs that name a
 * real section, four different choices, and one open think-about-it question. */
const test = require('node:test'), assert = require('node:assert/strict'), path = require('node:path'), fs = require('node:fs'), { createHash } = require('node:crypto'), { pathToFileURL } = require('node:url');
const load = () => import(pathToFileURL(path.join(__dirname, '..', 'docs', 'app', 'library.js')).href);

const words = a => [a.intro, a.closing, ...a.sections.flatMap(s => [...(s.text || []), ...(s.more || [])])].flat()
  .filter(Boolean).join(' ').split(/\s+/).filter(Boolean).length;

// The site is public, so a picture carries no hidden photo data (which can hold the place it was taken), and stays small.
function checkPicture(name, data) {
  assert.ok(data.length <= 400 * 1024, name + ': ' + Math.round(data.length / 1024) + ' KB, over 400');
  for (const mark of ['Exif\0\0', 'EXIF', 'eXIf', 'http://ns.adobe.com/xap/']) assert.ok(!data.includes(Buffer.from(mark, 'latin1')), name + ' still has its hidden photo data');
}

// A map or drawing is plain shapes: nothing that runs, nothing from another site. Its width and height have its viewBox's
// shape, so it keeps that shape at any size.
function checkSvg(name, svg) {
  const root = /<svg[^>]*>/.exec(svg)[0], num = k => Number((new RegExp('\\s' + k + '="([\\d.]+)"').exec(root) || [])[1]);
  const box = (/\sviewBox="([^"]+)"/.exec(root) || ['', ''])[1].trim().split(/[\s,]+/).map(Number);
  assert.ok(box.length === 4 && box.every(Number.isFinite), name + ': no viewBox');
  assert.ok(Math.abs(num('width') / num('height') - box[2] / box[3]) < 0.01, name + ': its width and height need the same shape as its viewBox');
  assert.doesNotMatch(svg, /<script|<foreignObject|\son\w+\s*=|(href|src)\s*=\s*["']\s*(https?:|data:|\/\/)|url\(\s*["']?\s*(https?:)?\/\/|@import/i, name);
}

// Titles that run "The Cold War, Part I: ..." make a series (docs/app/cobol.js).
const part = a => /^(.+), Part ([IVXLC]+): (.+)$/.exec(a.title);
const roman = n => [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((s, [v, r]) => { while (n >= v) { s += r; n -= v; } return s; }, '');

test('every article has a unique id, a voice, and 4 to 18 sections of 1 to 3 paragraphs', async () => {
  const { ARTICLES } = await load();
  const ids = ARTICLES.map(a => a.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const a of ARTICLES) {
    assert.match(a.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, a.id);
    assert.ok(['plain', 'cobol'].includes(a.voice), a.id);
    assert.ok(a.title && a.intro && a.closing, a.id);
    assert.ok(a.sections.length >= 4 && a.sections.length <= 18, a.id + ': ' + a.sections.length + ' sections');
    for (const s of a.sections) assert.ok(s.title && s.text.length >= 1 && s.text.length <= 3, a.id + ': ' + s.title);
    assert.doesNotMatch(JSON.stringify(a), /Maddy|Madeleine|https?:\/\//, a.id);
    const n = words(a);
    assert.ok(n >= 300 && n <= 2200, a.id + ': ' + n + ' words');
  }
});

test('a series has every part once, in order, one after another', async () => {
  const { ARTICLES } = await load();
  const names = [...new Set(ARTICLES.map(a => (part(a) || [])[1]).filter(Boolean))];
  assert.ok(names.includes('The Cold War'));
  for (const name of names) {
    const at = ARTICLES.map((a, i) => ((part(a) || [])[1] === name ? i : -1)).filter(i => i >= 0);
    assert.ok(at.length >= 2, name + ' has one part');
    assert.deepEqual(at.map(i => part(ARTICLES[i])[2]), at.map((_, i) => roman(i + 1)), name);
    assert.deepEqual(at, at.map((_, i) => at[0] + i), name + ': its parts are not together in the file');
  }
});

// The script reads the first 12,000 letters of what COBOL gets with her think-about-it answer (Code.gs), so all of the
// article but its closing line has to fit, after her parents' note.
test('COBOL gets the whole article with her think-about-it answer', async () => {
  const { ARTICLES } = await load();
  assert.match(fs.readFileSync(path.join(__dirname, '..', 'scripts', 'school-email', 'Code.gs'), 'utf8'), /clip\(r\.article, 12000\)/);
  for (const a of ARTICLES.filter(x => x.test)) {
    const text = [].concat(a.cobolNote ? [a.cobolNote, ''] : [], a.intro, ...a.sections.map(f => [f.title].concat(f.text))).join('\n');
    assert.ok(text.length <= 12000, a.id + ': ' + text.length + ' letters');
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
    assert.ok(typeof t.think === 'string' && t.think.length > 20 && t.think.includes('?'), a.id + ': think question');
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
    const data = fs.readFileSync(path.join(docs, dir, m.file));
    // Maps are saved with the app. Pictures are saved after it, once: the list has each one's hash (tests/covers.test.cjs).
    assert.ok(sw.includes('"' + dir + '/' + m.file + (dir === 'pictures' ? '?v=' + createHash('sha256').update(data).digest('hex').slice(0, 12) : '') + '"'), at + ': run python3 scripts/build.py');
    return data;
  };
  for (const a of ARTICLES) {
    for (const { map } of a.sections.filter(s => s.map)) {
      checkSvg(map.file, check(a, map, 'maps', /^[a-z0-9]+(-[a-z0-9]+)*\.svg$/, []).toString('utf8'));
    }
    for (const { image } of a.sections.filter(s => s.image)) {
      const data = check(a, image, 'pictures', /^[a-z0-9]+(-[a-z0-9]+)*\.(jpg|png|webp|svg)$/, ['credit']);
      checkPicture(image.file, data);
      if (image.file.endsWith('.svg')) checkSvg(image.file, data.toString('utf8'));
    }
    for (const [kind, asks] of [['map', /^look at the maps?\b/i], ['image', /^look at the pictures?\b/i]]) {
      for (const q of a.test ? a.test.questions.filter(x => asks.test(x.q)) : []) {
        assert.ok(a.sections.some(s => s[kind] && s.title === q.ref), a.id + ': no ' + kind + ' in "' + q.ref + '"');
      }
    }
  }
});

test('every map and picture file is in an article', async () => {
  const { ARTICLES } = await load();
  for (const [kind, dir] of [['map', 'maps'], ['image', 'pictures']]) {
    const used = new Set(ARTICLES.flatMap(a => a.sections.map(s => s[kind] && s[kind].file)).filter(Boolean));
    assert.deepEqual(fs.readdirSync(path.join(__dirname, '..', 'docs', dir)).filter(f => !used.has(f)), [], dir);
  }
});

test('a drawing with a script, something from another site, or the wrong shape is caught', () => {
  const svg = (inside, size = 'width="1200" height="800"') => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400" ' + size + '>' + inside + '</svg>';
  checkSvg('ok.svg', svg('<rect width="10" height="10" fill="url(#ball)"/>'));
  for (const bad of ['<script>1</script>', '<rect onclick="x()"/>', '<image href="https://example.com/a.png"/>', '<image href="data:image/png;base64,AA"/>', '<style>@import "a.css"</style>']) {
    assert.throws(() => checkSvg('bad.svg', svg(bad)), undefined, bad);
  }
  assert.throws(() => checkSvg('tall.svg', svg('', 'width="600" height="600"')), /shape/);
  assert.throws(() => checkSvg('none.svg', svg('', '')), /shape/);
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
