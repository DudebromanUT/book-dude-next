/* A series in COBOL's Library, and reading a long article: the ten parts of The Cold War, as they ship. A series is one line
 * in the Library and in Tests, with a cell for each part she has passed, and its own screen lists the parts in order. An
 * article fills the screen and only its words scroll; every map and picture fits with its caption; the top line says which
 * page she is on; the test's key lights up at the end; and she comes back to where she left off, in a later visit, from the
 * test, with the iPad turned, and when the pictures are slow to load or missing. A result links to the parts of the article
 * she missed and to the next part. With no internet, every map and picture is there once her device has saved them.
 *
 *   Run:     node tests/browser/library-series.cjs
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
const sleep = ms => new Promise(r => setTimeout(r, ms));

function serve() {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/book-dude-next\//, '');
    const file = path.join(DOCS, rel === '' || rel.endsWith('/') ? rel + 'index.html' : rel);
    if (!file.startsWith(DOCS + path.sep)) { res.writeHead(404); res.end(); return; }
    fs.readFile(file, (err, data) => {
      res.writeHead(err ? 404 : 200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      res.end(data);
    });
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}

const V = '#main .cobol-view', BODY = V + ' .t-body';

async function open(browser, BASE, device) {
  const errors = [];
  const ctx = await browser.newContext({ timezoneId: 'America/Denver', serviceWorkers: 'block', ...device });
  const visit = async () => {
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => { if (/Content Security Policy/.test(m.text())) errors.push(m.text()); });
    p.on('response', r => { if (r.status() === 404) errors.push('404 ' + r.url()); });
    await p.goto(BASE); await p.waitForSelector('#main .view-head');
    if (await p.$('#sheet[open] .welcome')) await p.$eval('#sheet [data-act="close-sheet"]', e => e.click());
    await sleep(300);
    return p;
  };
  return { ctx, visit, errors };
}

// Everything the tests do on a page.
function tools(p, name) {
  const t = {
    shot: x => (process.env.SHOTS ? p.screenshot({ path: path.join(process.env.SHOTS, name + '-' + x + '.png') }) : null),
    text: async s => (await p.$eval(s, e => e.innerText)).replace(/\s+/g, ' ').trim(),
    where: () => p.$eval(V + ' .t-where', e => e.textContent),
    key: async n => { await p.click(V + ' [data-act="cobol-pf' + n + '"]'); await sleep(150); },
    menu: async n => { await p.evaluate(() => { location.hash = '#cobol'; }); await p.waitForSelector(V + ' .crt'); while (await t.where() !== 'MAIN MENU') await t.key(3); await p.click(V + ' [data-option="' + n + '"]'); await sleep(150); },
    line: title => p.$$eval(V + ' .t-opt', (l, title) => { const e = l.find(x => x.querySelector('.t-name').textContent === title); return e && {
      text: e.innerText.replace(/\s+/g, ' ').trim(), done: e.classList.contains('t-done'), next: e.classList.contains('t-next'),
      cells: e.querySelectorAll('.t-cells i').length, lit: e.querySelectorAll('.t-cells .lit').length }; }, title),
    tap: async title => { await p.$$eval(V + ' .t-opt', (l, title) => l.find(x => x.querySelector('.t-name').textContent === title).click(), title); await sleep(200); },
    loaded: () => p.waitForFunction(s => [...document.querySelectorAll(s)].every(i => i.complete && i.naturalWidth), V + ' .t-figure img'),
    top: () => p.$eval(BODY, b => b.scrollTop),
    // The words at the top of the window.
    first: () => p.$eval(BODY, b => { const y = b.getBoundingClientRect().top; return [...b.querySelectorAll('p, h2, h3, figure')].find(e => e.getBoundingClientRect().bottom > y + 1).textContent.slice(0, 60); }),
    lit: () => p.$$eval(V + ' .t-go', l => l.map(e => e.textContent)),
    // Nothing to scroll but the words, with the keys in sight above the tab bar, and every map and picture whole with its caption.
    fits: async () => {
      const f = await p.evaluate(([V, BODY]) => {
        const body = document.querySelector(BODY), bar = document.querySelector('.tabbar').getBoundingClientRect(), keys = document.querySelector(V + ' .t-pf').getBoundingClientRect();
        return { page: document.documentElement.scrollHeight - innerHeight, sideways: body.scrollWidth - body.clientWidth, share: body.clientHeight / innerHeight,
          keys: keys.bottom <= (bar.top > innerHeight / 2 ? bar.top : innerHeight), over: [...body.querySelectorAll('.t-figure')].filter(x => x.offsetHeight > body.clientHeight).map(x => x.querySelector('img').src) };
      }, [V, BODY]);
      assert.ok(f.page <= 0, 'the page does not scroll: ' + f.page);
      assert.ok(f.sideways <= 0, 'nothing sticks out sideways');
      assert.ok(f.keys, 'the keys are in sight');
      assert.deepEqual(f.over, [], 'every map and picture fits with its caption');
      return f.share;
    },
    // Answers the test on screen, the first `wrong` questions wrong, and hands it in.
    answer: async wrong => {
      await p.$eval(V + ' form[data-form="cobol-test"]', (f, wrong) => f.querySelectorAll('fieldset').forEach((q, i) => { q.querySelector('input[value="' + (i < wrong ? 1 : 0) + '"]').checked = true; }), wrong);
      await p.$eval(V + ' form[data-form="cobol-test"] button[type="submit"]', e => e.click());
      await p.waitForSelector(V + ' .t-result'); await sleep(200);
    },
    pass: ids => p.evaluate(async ids => { const { save } = await import('/book-dude-next/app/state.js'); for (const id of ids) await save(id, { earnedPoints: /think$/.test(id) ? 1 : 4, quizDate: '2026-12-01', note: 'x' }); }, ids)
  };
  return t;
}

const PARTS = ['THE BOMB, YOU BE THE JUDGE', 'FROM ALLIES TO RIVALS', 'THE CANDY BOMBER', 'THE ARMS RACE', 'SPUTNIK', 'THE WALL AND THE MISSILES', 'RACE TO THE MOON',
  'THE WAR IN VIETNAM', 'HANDSHAKES AND CLOSE CALLS', 'THE WALL COMES DOWN'];
const N = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

// All ten parts, on one device: everything fits, and nothing is missing.
async function fit(browser, BASE, name, device, least) {
  const { ctx, visit, errors } = await open(browser, BASE, device);
  const p = await visit(), t = tools(p, name);
  await t.menu(2); await t.tap('THE COLD WAR');
  for (const part of PARTS) {
    await t.tap(part); await t.loaded(); await sleep(100);
    const share = await t.fits();
    assert.ok(share >= least, name + ': the words get ' + share.toFixed(2) + ' of the screen');
    assert.match(await t.where(), /^PAGE 1 OF \d+$/);
    await t.key(3);
  }
  assert.deepEqual(errors, []);
  await ctx.close();
}

async function series(browser, BASE) {
  const { ctx, visit, errors } = await open(browser, BASE, { ...devices['iPad Mini'], viewport: { width: 744, height: 1133 } });
  let p = await visit(), t = tools(p, 'mini');

  // The Library: one line for the whole series, and none for its parts.
  await t.menu(2);
  assert.deepEqual(await t.line('THE COLD WAR'), { text: '11 THE COLD WAR 10 PARTS', done: false, next: false, cells: 10, lit: 0 });
  assert.equal(await p.$$eval(V + ' .t-name', l => l.filter(e => /PART [IVX]+:/.test(e.textContent)).length), 0);
  await t.shot('library');

  // Its own screen: the parts in order, by their numerals, starting with the first.
  await t.tap('THE COLD WAR');
  assert.equal(await t.where(), 'LIBRARY');
  assert.deepEqual(await p.$$eval(V + ' .t-opt', l => l.map(e => [e.querySelector('.t-num').lastChild.textContent, e.querySelector('.t-name').textContent])), PARTS.map((x, i) => [N[i], x]));
  assert.equal((await t.line(PARTS[0])).text, 'Part I THE BOMB, YOU BE THE JUDGE START HERE');
  assert.deepEqual(await p.$$eval(V + ' .t-next', l => l.length), 1);
  await t.shot('series');

  // A part from the middle. The visiting friend waits outside, and the test's key lights up at the end of the article.
  assert.equal(await p.$eval('.critters', e => getComputedStyle(e).display), 'block');
  await t.tap(PARTS[2]); await t.loaded();
  assert.equal(await p.$eval('.critters', e => getComputedStyle(e).display), 'none');
  assert.equal(await t.text(V + ' .t-title'), 'The Cold War, Part III: The Candy Bomber');
  const pages = Number((await t.where()).split(' ').pop());
  assert.ok(pages > 3);
  assert.deepEqual(await t.lit(), []);
  await t.shot('article');
  await p.$eval(BODY, b => { b.scrollTop = b.scrollHeight; }); await sleep(500);
  assert.equal(await t.where(), 'PAGE ' + pages + ' OF ' + pages);
  assert.deepEqual(await t.lit(), ['TAKE THE TEST']);

  // Read to the end: the list says so, and it opens from the top again.
  await t.key(3);
  assert.equal((await t.line(PARTS[2])).text, 'Part III THE CANDY BOMBER READ. THE TEST IS NEXT');
  await t.tap(PARTS[2]);
  assert.equal(await t.top(), 0);
  assert.deepEqual(await t.lit(), ['TAKE THE TEST']);

  // Partway: the list says which page, and a later visit opens it at the same words.
  await p.$eval(BODY, b => { b.scrollTop = b.clientHeight * 3.4; }); await sleep(500);
  const y = await t.top(), words = await t.first();
  assert.equal(await t.where(), 'PAGE 4 OF ' + pages);
  await t.key(3);
  assert.equal((await t.line(PARTS[2])).text, 'Part III THE CANDY BOMBER YOU ARE ON PAGE 4 OF ' + pages);
  await p.close();
  p = await visit(); t = tools(p, 'mini');
  await t.menu(2); await t.tap('THE COLD WAR'); await t.tap(PARTS[2]); await t.loaded(); await sleep(300);
  assert.equal(await t.first(), words, 'the same words at the top');
  assert.ok(Math.abs(await t.top() - y) <= 2, y + ' then ' + await t.top());
  assert.equal(await p.$eval('#toast', e => e.textContent), 'Back where you left off.');
  assert.ok(await p.evaluate(BODY => document.querySelector('#toast.show').getBoundingClientRect().bottom <= document.querySelector(BODY).getBoundingClientRect().bottom, BODY), 'a message stays off the keys');

  // The iPad turned sideways and back: the same words, with everything still fitting. So does a clock coming on over the top.
  await p.setViewportSize({ width: 1133, height: 744 }); await sleep(400);
  assert.equal(await t.first(), words, 'sideways');
  await t.fits(); await t.shot('sideways');
  await p.setViewportSize({ width: 744, height: 1133 }); await sleep(400);
  assert.equal(await t.first(), words, 'and back');
  assert.ok(Math.abs(await t.top() - y) <= 3, y + ' then ' + await t.top());
  const clock = on => p.$eval('#storage-warning', (e, on) => { e.hidden = !on; e.textContent = on ? 'A line at the top.' : ''; }, on);
  await clock(true); await sleep(300);
  assert.equal(await t.first(), words, 'with a banner');
  await t.fits();
  await clock(false); await sleep(300);

  // A picture above her that changes size as it loads doesn't move the words she is reading.
  const picture = src => p.evaluate(async ([BODY, src]) => {
    const m = document.querySelector(BODY + ' .t-figure img'), was = m.getAttribute('src');
    m.src = src; await m.decode(); await new Promise(r => setTimeout(r, 200));
    return was;
  }, [BODY, src]);
  const real = await picture('data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"/>'));
  assert.equal(await t.first(), words, 'a small picture above');
  await picture(real);
  assert.equal(await t.first(), words, 'and a big one');

  // To the test and back: where she was, partway or at the end.
  for (const spot of [await t.top(), 40, 1e6]) {
    await p.$eval(BODY, (b, y) => { b.scrollTop = y; }, spot); await sleep(400);
    const before = await t.top();
    await p.click(V + ' .t-actions [data-act="cobol-test"]'); await sleep(200);
    await t.fits(); await t.key(3); await sleep(300);
    assert.ok(Math.abs(await t.top() - before) <= 2, 'back from the test: ' + before + ' then ' + await t.top());
  }

  // Passed with two wrong: the series counts it, a cell lights up, and each miss opens its section and comes back here.
  await p.click(V + ' .t-actions [data-act="cobol-test"]'); await sleep(200);
  await t.answer(2);
  assert.match(await t.text(V + ' .t-result'), /RESULT: PASSED\. \+4 POINTS\. They count just like AR points\. THE COLD WAR: 1 OF 10 PARTS PASSED\. FOR A PERFECT SCORE, REREAD:/);
  assert.deepEqual(await p.$$eval(V + ' .t-run .t-cells i', l => l.map(e => e.className)), ['', '', 'lit fresh', '', '', '', '', '', '', '']);
  await t.shot('passed');
  const link = V + ' .t-missed [data-act="cobol-section"]';
  assert.equal((await p.$$(link)).length, 2);
  assert.ok(await p.$eval(link, e => e.getBoundingClientRect().height >= 44));
  await p.fill('#think-input', 'A small kindness can');
  const section = await p.$eval(link, e => e.textContent);
  await p.click(link); await t.loaded(); await sleep(300);
  assert.equal(await t.first(), section.slice(0, 60), 'the section she missed is at the top');
  assert.deepEqual(await t.lit(), ['READ PART IV']);
  await t.key(3);
  assert.equal(await t.where(), 'TEST RESULT');
  assert.equal(await p.inputValue('#think-input'), 'A small kindness can', 'her words are still there');

  // The bonus answered, the next part is the thing to do.
  assert.deepEqual(await t.lit(), []);
  await p.fill('#think-input', 'A small kindness can spread if each person passes it on.');
  await p.click(V + ' form[data-form="cobol-think"] button'); await sleep(400);
  assert.deepEqual(await t.lit(), ['READ PART IV']);
  await p.click(V + ' .t-go'); await sleep(300);
  assert.equal(await t.text(V + ' .t-title'), 'The Cold War, Part IV: The Arms Race');
  assert.equal(await t.top(), 0);

  // The lists: the part is amber, the first one not passed is next, and passing cleared her place in it.
  await t.key(3);
  assert.deepEqual(await t.line(PARTS[2]), { text: 'Part III THE CANDY BOMBER ✓ PASSED · BONUS EARNED', done: true, next: false, cells: 0, lit: 0 });
  assert.equal((await t.line(PARTS[0])).text, 'Part I THE BOMB, YOU BE THE JUDGE READ THIS ONE NEXT');
  // An update (or iOS) reloading the app keeps her on this screen.
  await p.reload(); await p.waitForSelector(V + ' .t-parts');
  assert.equal(await t.text(V + ' .t-menu-title'), 'THE COLD WAR');
  await t.key(3);
  assert.deepEqual(await t.line('THE COLD WAR'), { text: '11 THE COLD WAR 1 OF 10 PASSED · NEXT: PART I', done: false, next: false, cells: 10, lit: 1 });

  // From Tests, the same series opens its tests, and PF3 steps back through it.
  await t.menu(3);
  assert.equal((await t.line('THE COLD WAR')).text, '11 THE COLD WAR 1 OF 10 PASSED · 45 POINTS UP FOR GRABS');
  await t.tap('THE COLD WAR');
  assert.equal(await t.where(), 'TESTS');
  assert.equal((await t.line(PARTS[0])).text, 'Part I THE BOMB, YOU BE THE JUDGE TAKE THIS ONE NEXT · 4 POINTS, +1 BONUS');
  await t.tap(PARTS[0]);
  assert.equal(await t.where(), 'TEST');
  await t.key(3); assert.equal(await t.text(V + ' .t-menu-title'), 'THE COLD WAR');
  await t.key(3); assert.equal(await t.text(V + ' .t-menu-title'), 'TESTS. EACH ONE EARNS ITS POINTS ONCE.');

  // The last part finishes the series: it says so, there is no next part, and it moves to DONE.
  await t.pass(N.slice(0, 9).filter(n => n !== 'III').map(n => 'exam:cold-war-part-' + (N.indexOf(n) + 1)));
  await t.menu(2); await t.tap('THE COLD WAR'); await t.tap(PARTS[9]);
  await p.click(V + ' .t-actions [data-act="cobol-test"]'); await sleep(200);
  await t.answer(0);
  assert.match(await t.text(V + ' .t-run'), /^THE COLD WAR: ALL 10 PARTS PASSED\. SERIES COMPLETE\.$/);
  assert.equal(await p.$(V + ' .t-actions [data-act="cobol-read"]'), null);
  await t.key(1);
  const all = await t.line('THE COLD WAR');
  assert.ok(all.done && all.lit === 10);
  assert.match(all.text, /THE COLD WAR ✓ ALL 10 PASSED · 9 BONUS POINTS STILL WAITING$/);
  // A bonus still waiting is one tap from its article, without taking the test again.
  await t.tap('THE COLD WAR'); await t.tap(PARTS[0]);
  assert.match(await t.text(V + ' .t-actions'), /^BONUS QUESTION ?✓ PASSED\. 4 POINTS EARNED\.$/);
  await p.click(V + ' .t-actions [data-act="cobol-test"]'); await sleep(200);
  await p.fill('#think-input', 'I am still unsure, because the evidence points both ways.');
  await p.click(V + ' form[data-form="cobol-think"] button'); await sleep(300);
  assert.equal((await p.$$(V + ' .t-think .t-me')).length, 1);
  await t.key(3);
  assert.match(await t.text(V + ' .t-actions'), /^RETAKE THE TEST/);

  // Offline before a picture was saved: the app says so, and what it shows. Its caption stays.
  await p.route('**/pictures/berlin-airlift-children.webp', r => r.abort());
  await t.key(3); await t.tap(PARTS[2]); await p.waitForSelector(V + ' .t-gone');
  assert.match(await t.text(V + ' .t-image'), /^THIS PICTURE IS NOT SAVED ON THIS DEVICE YET\. IT NEEDS THE INTERNET ONCE\. IT SHOWS: .{20}/);
  assert.ok(await p.$(V + ' .t-image figcaption'));

  // Talk to a grown-up is beside the heading on every screen, and coming back from it keeps her page.
  await p.$eval(BODY, b => { b.scrollTop = 900; }); await sleep(100);
  const reading = await t.top();
  await p.click('#main .view-head .grownup-btn'); await p.waitForSelector(V + ' .grownup-panel');
  assert.equal(await p.isVisible('#main .grownup-btn'), false);
  await p.click('[data-act="grownup-back"]'); await sleep(300);
  assert.ok(Math.abs(await t.top() - reading) <= 2 && await p.isVisible('#main .grownup-btn'));

  assert.deepEqual(errors.filter(e => !/berlin-airlift/.test(e)), []);
  await ctx.close();
}

// Pictures that take a while, or never come. Until they load the article is shorter, so a place near its end can't be reached
// yet: that isn't the end, and once they have loaded she is where she was.
async function slow(browser, BASE) {
  const { ctx, visit, errors } = await open(browser, BASE, { ...devices['iPad Mini'], viewport: { width: 744, height: 1133 } });
  const part = PARTS[4];                         // Sputnik: a drawing and photos all the way through, one near the end.
  let p, t;
  const read = async () => { p = await visit(); t = tools(p, 'slow'); await t.menu(2); await t.tap('THE COLD WAR'); await t.tap(part); };
  const move = async (f, x) => { await p.$eval(BODY, f, x); await sleep(500); return { y: await t.top(), words: await t.first(), where: await t.where() }; };
  await read(); await t.loaded();
  const spot = await move(b => { const f = [...b.querySelectorAll('.t-figure')].pop(); b.scrollTop += f.getBoundingClientRect().top - b.getBoundingClientRect().top - 60; });
  await p.close();

  // Slow: the words she was reading are at the top as soon as they can be, and nothing thinks she has finished.
  let wait = 900, come = true;
  await ctx.route(/\/(pictures|maps)\//, async r => { await sleep(wait); await (come ? r.continue() : r.abort()).catch(() => {}); });
  await read(); await sleep(200);
  assert.ok(await p.$$eval(V + ' .t-figure img', l => l.length > 2 && l.every(i => !i.complete)), 'still loading');
  assert.ok(await p.$eval(BODY, b => b.scrollTop + b.clientHeight >= b.scrollHeight - 1), 'as far as it goes for now');
  assert.deepEqual(await t.lit(), []);
  await t.loaded(); await sleep(500);
  assert.equal(await t.first(), spot.words, 'after slow pictures');
  assert.ok(Math.abs(await t.top() - spot.y) <= 2, spot.y + ' then ' + await t.top());
  assert.equal(await t.where(), spot.where);
  assert.deepEqual(await t.lit(), []);
  await t.key(3);
  assert.equal((await t.line(part)).text, 'Part V SPUTNIK YOU ARE ON ' + spot.where);
  await p.close();

  // If she scrolls before they have loaded, she stays where she went.
  await read();
  await p.$eval(BODY, b => { b.scrollTop = 0; }); await sleep(100);
  await t.loaded(); await sleep(300);
  assert.equal(await t.top(), 0);
  const middle = await move(b => { b.scrollTop = b.clientHeight * 3.4; });
  await p.close();

  // Missing: the notes in their places are smaller than the pictures, and her words stay put.
  come = false; wait = 300;
  await read(); await p.waitForFunction(s => !document.querySelector(s), V + ' .t-figure img'); await sleep(300);
  assert.ok((await p.$$(V + ' .t-gone')).length > 2);
  assert.equal(await t.first(), middle.words, 'with no pictures');

  assert.deepEqual(errors, []);
  await ctx.close();
}

// With the internet gone: the app opens again, and every map and picture in the series is there.
async function offline(browser) {
  const server = await serve();
  const { ctx, visit, errors } = await open(browser, 'http://127.0.0.1:' + server.address().port + '/book-dude-next/', { ...devices['iPad Mini'], serviceWorkers: 'allow' });
  try {
    const p = await visit(), t = tools(p, 'offline');
    const saved = () => p.evaluate(async () => {
      const name = (await caches.keys()).find(k => k.startsWith('reading-room-covers:'));
      return name ? (await (await caches.open(name)).keys()).filter(r => r.url.includes('/pictures/')).length : 0;
    });
    const all = fs.readdirSync(path.join(DOCS, 'pictures')).length;
    for (let i = 0; await saved() < all; i++) { assert.ok(i < 80, 'pictures saved: ' + await saved() + ' of ' + all); await sleep(250); }
    server.closeAllConnections(); server.close();
    await p.reload(); await p.waitForSelector('#main .view-head');
    await t.menu(2); await t.tap('THE COLD WAR');
    let seen = 0;
    for (const part of PARTS) {
      await t.tap(part); await t.loaded();
      seen += (await p.$$(V + ' .t-figure img')).length;
      assert.equal(await p.$(V + ' .t-gone'), null, part);
      await t.key(3);
    }
    assert.equal(seen, 42);
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
    server.closeAllConnections(); server.close();
  }
}

(async () => {
  const server = await serve();
  const browser = await chromium.launch();
  const BASE = 'http://127.0.0.1:' + server.address().port + '/book-dude-next/';
  const mini = devices['iPad Mini'];
  try {
    await Promise.all([
      series(browser, BASE),
      slow(browser, BASE),
      offline(browser),
      fit(browser, BASE, 'mini portrait', { ...mini, viewport: { width: 744, height: 1133 } }, 0.6),
      fit(browser, BASE, 'mini sideways', { ...mini, viewport: { width: 1133, height: 744 } }, 0.66),
      fit(browser, BASE, 'phone', devices['iPhone 13'], 0.5)
    ]);
    console.log('A series is one line with its parts in order; long articles fill the screen, fit their maps and pictures, keep her place, and lead to the test and the next part.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error('FAILED', e.message.split('\n').slice(0, 12).join(' ')); process.exit(1); });
