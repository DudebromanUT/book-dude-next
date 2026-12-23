/* Maps and pictures in Library articles, tried with stand-ins (none of them ship in the app): a map shows below its
 * section's text with its caption and alt, at full width when that fits the reading window; a tap opens it bigger; and a
 * question that starts with "Look at the map" opens the article's maps, its own section's first, without losing her
 * answers. A picture does the same with "Look at the picture", can have a credit, and a tall one shrinks to fit the window
 * with its caption. Articles with neither have nothing new in them. (The real ones: library-series.cjs.)
 *
 *   Run:     node tests/browser/library-maps.cjs
 *
 * Needs Playwright 1.56.1 and its Chromium, like clickthrough.cjs. SHOTS=<folder> saves screenshots there. */
const fs = require('fs');
const http = require('http');
const path = require('path');
const assert = require('assert');
const { chromium, devices } = require('playwright');

const DOCS = path.join(__dirname, '..', '..', 'docs');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png' };
const svg = name => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="1600" height="1000"><rect x="20" y="20" width="760" height="460" fill="#CFE3D4" stroke="#333" stroke-width="4"/>' +
  '<text x="400" y="260" font-size="48" text-anchor="middle">' + name + '</text></svg>';
// Two maps in the condor article and three map questions; everything else in the Library is as it ships.
const EXTRA = `
{ const a = ARTICLES.find(x => x.id === 'california-condor');
  a.sections[1].map = { file: 'one.svg', caption: 'Map one & its "caption".', alt: 'The first test map.' };
  a.sections[3].map = { file: 'two.svg', caption: 'Map two.', alt: 'The second test map.' };
  a.test.questions[0].q = 'Look at the map. Which way is north?';
  a.test.questions[0].ref = a.sections[3].title;
  a.test.questions[2].q = 'When you look at the map, what do you see?';
  const b = ARTICLES.find(x => x.id === 'topaz-mountain') || ARTICLES[1];
  b.sections[0].map = { file: 'one.svg', caption: 'Only map.', alt: 'The only test map.' };
  b.test.questions[1].q = 'Look at the map. Where is the mountain?';
  b.sections[0].image = { file: 'drawing.webp', caption: 'A drawing.', alt: 'The test drawing.', credit: 'Photo: Test & Co.' };
  b.sections[1].image = { file: 'tall.svg', caption: 'A tall picture.', alt: 'The tall test picture.' };
  b.test.questions[2].q = 'Look at the picture. What is it?';
  b.test.questions[2].ref = b.sections[1].title; }
`;

function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const rel = decodeURIComponent(url.pathname).replace(/^\/book-dude-next\//, '');
    const type = TYPES[path.extname(rel)] || 'text/html';
    const send = data => { res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-cache' }); res.end(data); };
    if (rel === 'maps/one.svg' || rel === 'maps/two.svg') return send(svg(rel.slice(5, 8)));
    if (rel === 'pictures/tall.svg') return send('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 900" width="400" height="900"><rect width="400" height="900" fill="#7A58A8"/></svg>');
    if (rel === 'pictures/drawing.webp') return send(fs.readFileSync(path.join(DOCS, 'img', 'bb.webp')));
    const file = path.join(DOCS, rel === '' || rel.endsWith('/') ? rel + 'index.html' : rel);
    if (!url.pathname.startsWith('/book-dude-next/') || !file.startsWith(DOCS + path.sep)) { res.writeHead(404); res.end(); return; }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); res.end(); return; }
      send(rel === 'app/library.js' ? data + EXTRA : data);
    });
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run(browser, BASE, device) {
  const errors = [];
  const ctx = await browser.newContext({ ...devices[device], timezoneId: 'America/Denver', serviceWorkers: 'block' });
  const p = await ctx.newPage();
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (/Content Security Policy/.test(m.text())) errors.push(m.text()); });
  const shot = name => process.env.SHOTS ? p.screenshot({ path: path.join(process.env.SHOTS, device.split(' ')[0] + '-' + name + '.png') }) : null;
  const V = '#main .cobol-view';
  const read = id => p.evaluate(async id => { (await import('/book-dude-next/app/cobol.js')).actions['cobol-open']({ dataset: { id } }); }, id);
  const loaded = sel => p.waitForFunction(s => [...document.querySelectorAll(s)].every(i => i.complete && i.naturalWidth), sel);

  await p.goto(BASE); await p.waitForSelector('#sheet[open] .welcome');
  await p.$eval('#sheet [data-act="close-sheet"]', e => e.click()); await sleep(400);

  // The article: each map last in its section, full width (these wide ones fit), with its caption and alt.
  await read('california-condor'); await sleep(400);
  await loaded(V + ' .t-map img');
  const maps = await p.$$eval(V + ' .t-map', fs => fs.map(f => {
    const sec = f.closest('.t-filesec'), img = f.querySelector('img');
    return { n: [...document.querySelectorAll('.t-filesec')].indexOf(sec), last: sec.lastElementChild === f, alt: img.alt, caption: f.querySelector('figcaption').textContent,
      full: Math.abs(img.getBoundingClientRect().width - sec.getBoundingClientRect().width) < 1,
      below: f.querySelector('figcaption').getBoundingClientRect().top >= img.getBoundingClientRect().bottom };
  }));
  assert.deepEqual(maps, [
    { n: 1, last: true, alt: 'The first test map.', caption: 'Map one & its "caption".', full: true, below: true },
    { n: 3, last: true, alt: 'The second test map.', caption: 'Map two.', full: true, below: true }]);
  assert.ok(await p.$eval(V + ' .t-body', b => b.scrollWidth <= b.clientWidth), 'nothing sticks out sideways');

  // A tap opens only that map, bigger; a tap there zooms in, and another zooms back out.
  await p.$eval(V + ' .t-map', e => e.scrollIntoView({ block: 'center' })); await shot('article');
  const small = await p.$eval(V + ' .t-map img', i => i.getBoundingClientRect().width);
  const place = await p.$eval(V + ' .t-body', b => b.scrollTop);
  await p.click(V + ' .t-map button'); await p.waitForSelector('#confirm[open] .figure-view'); await loaded('#confirm img'); await sleep(400);
  assert.deepEqual(await p.$$eval('#confirm img', l => l.map(i => i.alt)), ['The first test map.']);
  assert.equal(await p.$eval('#confirm figcaption', e => e.textContent), 'Map one & its "caption".');
  assert.equal(await p.$eval('#confirm .figure-hint', e => e.textContent), 'Tap a map to zoom in. Tap it again to zoom out.');
  const big = await p.$eval('#confirm img', i => i.getBoundingClientRect().width);
  assert.ok(big > small, 'bigger: ' + big + ' over ' + small);
  await shot('big');
  await p.click('#confirm .figure-pan button'); await sleep(100);
  const zoomed = await p.$eval('#confirm .figure-pan', e => ({ w: e.querySelector('img').getBoundingClientRect().width, left: e.scrollLeft, pressed: e.querySelector('button').getAttribute('aria-pressed') }));
  assert.ok(zoomed.w > big * 2 && zoomed.left > 0 && zoomed.pressed === 'true', JSON.stringify(zoomed));
  assert.ok(await p.$eval('#confirm', d => d.scrollWidth <= d.clientWidth), 'only the map pans sideways');
  await shot('zoomed');
  await p.click('#confirm .figure-pan button'); await sleep(100);
  assert.equal(await p.$eval('#confirm .figure-pan img', i => i.getBoundingClientRect().width), big);
  await p.click('#confirm [data-act="close-confirm"]'); await sleep(200);
  assert.equal(await p.$eval(V + ' .t-body', b => b.scrollTop), place, 'she is where she was in the article');

  // Another tab and back: she is put back at the same spot, though the maps have to load again.
  await p.$eval(V + ' .t-body', b => { b.scrollTop = b.scrollHeight; });
  const end = await p.$eval(V + ' .t-body', b => b.scrollTop);
  await p.$eval('.tab[data-tab="explore"]', e => e.click()); await sleep(400);
  await p.$eval('.tab[data-tab="explore"]', () => { location.hash = '#cobol'; }); await p.waitForSelector(V + ' .t-map'); await sleep(500);
  assert.ok(Math.abs(await p.$eval(V + ' .t-body', b => b.scrollTop) - end) <= 1, 'back to her place');

  // The test: only the question that starts with "Look at the map" has the button. It opens both maps, the one in its own
  // section first, and her answers stay.
  await p.$eval(V + ' .t-actions [data-act="cobol-test"]', e => e.click()); await sleep(300);
  assert.deepEqual(await p.$$eval(V + ' .t-q', qs => qs.map((q, i) => q.querySelector('.t-figure-key') ? i + ' ' + q.querySelector('.t-figure-key').textContent : '').filter(Boolean)), ['0 OPEN THE MAPS']);
  await p.check(V + ' input[name="q0"][value="1"]'); await p.check(V + ' input[name="q1"][value="0"]');
  await shot('test');
  await p.click(V + ' .t-figure-key'); await p.waitForSelector('#confirm[open] .figure-view');
  assert.deepEqual(await p.$$eval('#confirm img', l => l.map(i => i.alt)), ['The second test map.', 'The first test map.']);
  await p.click('#confirm [data-act="close-confirm"]'); await sleep(200);
  assert.deepEqual(await p.$$eval(V + ' input:checked', l => l.map(i => i.name + '=' + i.value)), ['q0=1', 'q1=0']);
  assert.ok(await p.$eval(V + ' .t-figure-key', e => e === document.activeElement), 'focus goes back to the button');

  // One map: the button says so. Two pictures: one below the map, with its credit, and a tall one that fits the window.
  const other = await p.evaluate(async () => (await import('/book-dude-next/app/library.js')).ARTICLES.filter(a => a.sections.some(s => s.map))[1].id);
  await read(other); await sleep(300);
  await loaded(V + ' .t-figure img');
  assert.deepEqual(await p.$$eval(V + ' .t-filesec:first-of-type .t-figure img', l => l.map(i => i.alt)), ['The only test map.', 'The test drawing.']);
  assert.deepEqual(await p.$$eval(V + ' .t-image', l => l.map(f => (f.querySelector('small') || {}).textContent || '')), ['Photo: Test & Co.', '']);
  assert.ok(await p.$$eval(V + ' .t-figure', l => l.every(f => f.offsetHeight <= f.closest('.t-body').clientHeight)), 'each fits in the reading window with its caption');
  assert.ok(await p.$eval(V + ' img[src$="tall.svg"]', m => Math.abs(m.offsetWidth / m.offsetHeight - 400 / 900) < 0.02), 'a tall one keeps its shape');
  await p.$eval(V + ' .t-image', e => e.scrollIntoView({ block: 'center' })); await shot('picture');
  await p.click(V + ' .t-image button'); await p.waitForSelector('#confirm[open] .figure-view'); await loaded('#confirm img'); await sleep(400);
  assert.deepEqual(await p.$$eval('#confirm img', l => l.map(i => i.alt)), ['The test drawing.']);
  assert.equal(await p.$eval('#confirm-title', e => e.textContent), 'Picture');
  assert.equal(await p.$eval('#confirm .figure-hint', e => e.textContent), 'Tap a picture to zoom in. Tap it again to zoom out.');
  await shot('picture-big');
  await p.click('#confirm [data-act="close-confirm"]'); await sleep(200);
  await p.$eval(V + ' .t-actions [data-act="cobol-test"]', e => e.click()); await sleep(300);
  assert.deepEqual(await p.$$eval(V + ' .t-figure-key', l => l.map(b => b.textContent)), ['OPEN THE MAP', 'OPEN THE PICTURES']);
  await p.click(V + ' .t-figure-key[data-kind="image"]'); await p.waitForSelector('#confirm[open] .figure-view');
  assert.deepEqual(await p.$$eval('#confirm img', l => l.map(i => i.alt)), ['The tall test picture.', 'The test drawing.']);
  await p.click('#confirm [data-act="close-confirm"]'); await sleep(200);

  // An article with neither has nothing new in it, and other boxes keep their size.
  await read('las-vegas-history'); await sleep(300);
  assert.equal(await p.$(V + ' .t-figure, ' + V + ' [data-act="cobol-figure"]'), null);
  await p.evaluate(async () => (await import('/book-dude-next/app/page.js')).showBox('Small', '<p>Box</p>')); await sleep(400);
  assert.ok(await p.$eval('#confirm', d => d.offsetWidth <= 520 && d.offsetHeight < 300));
  assert.deepEqual(errors, []);
  await ctx.close();
}

(async () => {
  const server = await serve();
  const browser = await chromium.launch();
  try {
    for (const device of ['iPad (gen 7)', 'iPhone 13']) await run(browser, 'http://127.0.0.1:' + server.address().port + '/book-dude-next/', device);
    console.log('Maps and pictures show in their sections, open bigger, zoom, and open from the questions about them with her answers kept; articles without one are unchanged.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error('FAILED', e.message.split('\n').slice(0, 6).join(' ')); process.exit(1); });
