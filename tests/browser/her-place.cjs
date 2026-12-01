/* Her place: going to a game and coming back, or the app loading again in the middle of a visit, puts her where she
 * was. Explore keeps its search, how many books were showing, how far down she was and the book's page she had open;
 * COBOL keeps its screen, how far she'd read, a test's picked answers (also when she only visits another tab), and the
 * chat with her unsent words; Progress keeps More open and how far down she was. The games' "Book Dude" pill goes back
 * to the tab she came from. A new visit starts fresh, and so does another reader.
 *
 *   Run:  node tests/browser/her-place.cjs
 *
 * Needs Playwright 1.56.1 and its Chromium, like clickthrough.cjs. */
const fs = require('fs');
const http = require('http');
const path = require('path');
const assert = require('assert');
const { chromium, devices } = require('playwright');

const DOCS = path.join(__dirname, '..', '..', 'docs');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg' };
function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const rel = decodeURIComponent(url.pathname).replace(/^\/book-dude-next\//, '');
    const file = path.join(DOCS, rel === '' || rel.endsWith('/') ? rel + 'index.html' : rel);
    if (!url.pathname.startsWith('/book-dude-next/') || !file.startsWith(DOCS + path.sep)) { res.writeHead(404); res.end(); return; }
    if (rel === 'history.json') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"app":"reading-room","version":1,"records":[]}'); return; }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': (TYPES[path.extname(file)] || 'application/octet-stream'), 'Cache-Control': 'no-cache' });
      res.end(data);
    });
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const LINK = 'https://script.google.com/macros/s/AKfyTEST-123/exec?key=abc123';

(async () => {
  const server = await serve();
  const BASE = 'http://127.0.0.1:' + server.address().port + '/book-dude-next/';
  const browser = await chromium.launch();
  const errors = [];
  try {
    const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/Denver', serviceWorkers: 'block' });
    // The school script: no quizzes, and COBOL's chat open all day.
    await ctx.route('https://script.google.com/**', route => {
      const req = route.request();
      const send = obj => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify(obj) });
      if (req.method() === 'GET') return send({ app: 'book-dude-school', ai: true, chat: { on: true, open: true, hours: '0-24', left: 40 }, quizzes: [] });
      const body = JSON.parse(req.postData());
      if (body.action === 'chat') return send({ reply: 'Hatchet is about Brian, a plane, and one very useful hatchet.', left: 39 });
      return send({ ok: true });
    });
    await ctx.route(u => /^https:\/\/([^/]*\.)?(supabase\.co|openlibrary\.org|ntfy\.sh)\//.test(u.href), r => r.abort());
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message + ' ' + String(e.stack).split('\n').slice(1, 4).join(' ')));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    const tab = async t => { await p.$eval('.tab[data-tab="' + t + '"]', e => e.click()); await p.waitForFunction(t => location.hash === '#' + t && !document.querySelector('#main .loading'), t); await sleep(150); };
    // Leaves for a game the way a link does, and checks where its "Book Dude" pill goes.
    const toGame = async (game, back) => {
      await p.goto(BASE + 'games/' + game + '/');
      await p.waitForSelector('a.bd-back');
      assert.equal(await p.getAttribute('a.bd-back', 'href'), '../../#' + back, 'the pill goes back to ' + back);
    };
    const backFromGame = async () => {
      await Promise.all([p.waitForNavigation(), p.$eval('a.bd-back', e => e.click())]);
      await p.waitForFunction(() => { const m = document.querySelector('#main'); return m && m.children.length && !m.querySelector('.loading'); });
      await sleep(400);
    };
    // Taps from the page itself: what's tested here is where she lands, not where Playwright aims.
    const tap = sel => p.$eval(sel, e => e.click());
    const scrollY = () => p.evaluate(() => Math.round(window.scrollY));

    await p.goto(BASE);
    await p.waitForSelector('#sheet[open] .welcome');
    await p.click('.welcome .btn[data-act="close-sheet"]');
    await p.evaluate(async link => {
      await (await import('/book-dude-next/app/state.js')).saveSetting('schoolLink', link);
      await (await import('/book-dude-next/app/school.js')).syncSchool(true);
    }, LINK);
    await p.waitForFunction(async () => !!(await import('/book-dude-next/app/state.js')).state.ai);

    // Explore: a search, a second page of books, partway down, and a book's page open and scrolled.
    await p.fill('#q', 'the');
    await p.waitForFunction(() => /“the”/.test(document.querySelector('#main').textContent) && document.querySelectorAll('#results .card').length === 60);
    await tap('#more-btn');
    await p.waitForFunction(() => document.querySelectorAll('#results .card').length > 60);
    await p.evaluate(() => window.scrollTo(0, 2400));
    await sleep(300);
    assert.ok(await scrollY() > 2000, 'far down Explore');
    // The first book on screen, and where it sits: it should sit there again.
    const first = () => p.$$eval('#results .card', c => { const e = c.find(x => x.getBoundingClientRect().bottom > 0); return e.dataset.id + ' at ' + Math.round(e.getBoundingClientRect().top); });
    const onScreen = await first();
    const cards = await p.$$eval('#results .card', c => c.length);
    const book = await p.$$eval('#results .card', c => c[19].dataset.id);
    await p.$$eval('#results .card', c => c[19].click());
    await p.waitForSelector('#sheet[open] #shelf-box');
    await p.evaluate(() => { document.getElementById('sheet').scrollTop = 300; });
    await toGame('maple-madness', 'explore');
    await backFromGame();
    assert.equal(await p.evaluate(() => location.hash), '#explore');
    assert.equal(await p.inputValue('#q'), 'the', 'her search');
    assert.equal(await p.$$eval('#results .card', c => c.length), cards, 'the books that were showing');
    await p.waitForSelector('#sheet[open] #shelf-box');
    assert.equal(await p.evaluate(async () => (await import('/book-dude-next/app/state.js')).state.openId), book, 'the book she had open');
    assert.ok(Math.abs(await p.evaluate(() => document.getElementById('sheet').scrollTop) - 300) < 5, 'how far down its page');
    await tap('#sheet [data-act="close-sheet"]');
    await sleep(300);
    assert.equal(await first(), onScreen, 'the same book first on screen, in the same spot');

    // COBOL keeps its place while she visits another tab: the article, and how far she'd read.
    await tab('cobol');
    await tap('#main .t-opt[data-option="2"]');
    await p.waitForSelector('#main .t-opt[data-act="cobol-read"]');
    const article = await p.$eval('#main .t-opt[data-act="cobol-read"]', e => e.dataset.id);
    await tap('#main .t-opt[data-act="cobol-read"]');
    await p.waitForSelector('#main .t-file');
    await p.evaluate(() => { document.querySelector('#main .t-body').scrollTop = 250; });
    const readY = await p.evaluate(() => document.querySelector('#main .t-body').scrollTop);
    assert.ok(readY > 200, 'partway into the article');
    // A redraw while she reads (new quizzes, a sync) leaves her there.
    await p.evaluate(async () => (await import('/book-dude-next/app/cobol.js')).refreshCobol());
    assert.equal(await p.evaluate(() => document.querySelector('#main .t-body').scrollTop), readY, 'a redraw keeps her place');
    await tab('games');
    await tab('cobol');
    assert.equal(await p.$eval('#main .t-actions [data-act="cobol-test"]', e => e.dataset.id), article, 'the same article');
    assert.equal(await p.evaluate(() => document.querySelector('#main .t-body').scrollTop), readY, 'where she was reading');

    // A test: the answers she picked stay picked across a tab, and across a game.
    await tap('#main .t-actions [data-act="cobol-test"]');
    await p.waitForSelector('#main form[data-form="cobol-test"]');
    const pick = () => p.$$eval('#main form[data-form="cobol-test"] fieldset', fs => fs.map(f => { const c = f.querySelector('input:checked'); return c ? c.value : null; }));
    const choices = () => p.$$eval('#main form[data-form="cobol-test"] fieldset', fs => fs.map(f => Array.from(f.querySelectorAll('input')).map(i => i.value).join('')));
    await tap('#main fieldset:nth-of-type(1) label:nth-of-type(2) input');
    await tap('#main fieldset:nth-of-type(2) label:nth-of-type(1) input');
    const picked = await pick();
    const shuffle = await choices();
    assert.deepEqual(picked.slice(0, 2).map(v => v !== null), [true, true]);
    await tab('progress');
    await tab('cobol');
    assert.deepEqual(await pick(), picked, 'picked answers stay picked across a tab');
    await p.evaluate(() => { document.querySelector('#main .t-body').scrollTop = 180; });
    await toGame('spelling-bee', 'cobol');
    await backFromGame();
    await p.waitForSelector('#main form[data-form="cobol-test"]');
    assert.deepEqual(await choices(), shuffle, 'the same order of choices');
    assert.deepEqual(await pick(), picked, 'and across a game');
    assert.ok(Math.abs(await p.evaluate(() => document.querySelector('#main .t-body').scrollTop) - 180) < 5, 'how far down the test');

    // The chat: what was said, and the words she hadn't sent yet.
    // PF3 EXIT, one step at a time: the test, the article, the Library, then the main menu.
    for (let i = 0; i < 3; i++) { await tap('#main [data-act="cobol-pf3"]'); await sleep(100); }
    await p.waitForSelector('#main .t-opt[data-option="1"]');
    await tap('#main .t-opt[data-option="1"]');
    await p.waitForSelector('#chat-input');
    await p.fill('#chat-input', 'What is Hatchet about?');
    await tap('#main form[data-form="cobol-chat"] button[type="submit"]');
    await p.waitForFunction(() => /one very useful hatchet/.test(document.querySelector('#main .t-log').textContent));
    await p.fill('#chat-input', 'And who wrote it');
    await toGame('millcreek-trail', 'cobol');
    await backFromGame();
    await p.waitForSelector('#chat-input');
    const log = await p.$eval('#main .t-log', e => e.innerText.replace(/\s+/g, ' '));
    assert.match(log, /HUMAN> What is Hatchet about\? COBOL> Hatchet is about Brian, a plane, and one very useful hatchet\./, 'the chat so far');
    assert.equal(await p.inputValue('#chat-input'), 'And who wrote it', 'her unsent words');
    // Going to the background for a moment changes nothing: what she sends doesn't come back into the box.
    const visible = v => p.evaluate(v => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => v });
      document.dispatchEvent(new Event('visibilitychange'));
    }, v);
    await visible('hidden'); await visible('visible');
    await tap('#main form[data-form="cobol-chat"] button[type="submit"]');
    await p.waitForFunction(() => document.querySelectorAll('#main .t-log .t-cobol').length >= 3);
    assert.equal(await p.inputValue('#chat-input'), '', 'what she sent is gone from the box');

    // An update (or iOS) reloading the app keeps her in the article, as far as she'd read.
    await tap('#main [data-act="cobol-pf1"]');
    await p.waitForSelector('#main .t-opt[data-act="cobol-read"]');
    await tap('#main .t-opt[data-act="cobol-read"]');
    await p.waitForSelector('#main .t-file');
    await p.evaluate(() => { document.querySelector('#main .t-body').scrollTop = 220; });
    await p.reload();
    await p.waitForSelector('#main .t-file');
    assert.equal(await p.$eval('#main .t-actions [data-act="cobol-test"]', e => e.dataset.id), article, 'the same article after a reload');
    assert.ok(Math.abs(await p.evaluate(() => document.querySelector('#main .t-body').scrollTop) - 220) < 5, 'as far as she had read');

    // Progress: More open, partway down, then Practice with BB and back.
    await tab('progress');
    await tap('#progress-more > summary');
    await p.evaluate(() => window.scrollTo(0, document.querySelector('#ledger').getBoundingClientRect().top + window.scrollY - 100));
    await sleep(200);
    const progressY = await scrollY();
    assert.ok(progressY > 500, 'down in More: ' + progressY);
    await Promise.all([p.waitForNavigation(), p.$eval('a[href="games/spelling-bee/"]', e => e.click())]);
    await p.waitForSelector('a.bd-back');
    assert.equal(await p.getAttribute('a.bd-back', 'href'), '../../#progress', 'Practice with BB comes back to Progress');
    await backFromGame();
    assert.equal(await p.$eval('#progress-more', e => e.open), true, 'More is still open');
    assert.ok(Math.abs(await scrollY() - progressY) < 5, 'how far down Progress: ' + (await scrollY()) + ' for ' + progressY);
    // Back on Explore, the search is still there, as it is while she moves between tabs.
    await tab('explore');
    assert.equal(await p.inputValue('#q'), 'the');

    // Another reader on this device starts fresh (here the place is marked as someone else's while she's in a game).
    await toGame('maple-madness', 'explore');
    await p.evaluate(() => {
      const key = 'reading-room:ui:/book-dude-next/:place';
      const place = JSON.parse(sessionStorage.getItem(key));
      place.who = 'reader:someone-else';
      sessionStorage.setItem(key, JSON.stringify(place));
    });
    await backFromGame();
    assert.equal(await p.inputValue('#q'), '', 'no search carried to another reader');

    // A new visit (a new tab, or the app opened again) starts on the home tab, and a game opened by itself goes back to Games.
    const q = await ctx.newPage();
    await q.goto(BASE + 'games/maple-madness/');
    await q.waitForSelector('a.bd-back');
    assert.equal(await q.getAttribute('a.bd-back', 'href'), '../../#games', 'a game opened by itself goes back to Games');
    await q.goto(BASE);
    await q.waitForSelector('#q');
    await sleep(300);
    assert.equal(await q.inputValue('#q'), '', 'a new visit starts fresh');
    assert.equal(await q.evaluate(() => Math.round(window.scrollY)), 0);
    await q.close();

    assert.deepStrictEqual(errors, [], JSON.stringify(errors));
    console.log('Back from a game or after a reload, she lands where she was: Explore with its search, paging and book, COBOL with its article, test answers and chat, Progress with More; a new visit and another reader start fresh.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error('FAILED', e.message.split('\n').slice(0, 16).join(' ')); process.exit(1); });
