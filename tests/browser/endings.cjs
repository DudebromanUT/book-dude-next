/* Endings with a next step, and the offline dot.
 *
 * Finishing a book shows, on its page, what she did, what it adds up to (her books this year, screen time it earned, the
 * AR quiz to take) and a next step: the book she's reading, or Fig picks one. Spending 10 points shows the same in Fig's
 * card: what went where, the jar or her bank, and what's next (more to spend, the jar to show a grown-up, minutes to cash
 * in, or her book), for five minutes. A toast while a box is open goes above the box, not over it. And a quiet dot after
 * the greeting on every tab says when the internet (or the family account) can't be reached, with a box that says what
 * still works. Celebrations are sized to what she did: a sparkle from the stars for a 5 star rating, the confetti for a
 * finished book, two bursts for book money paying out, and none with reduced motion. The clock is fixed at Sunday,
 * November 22, 2026, noon (cash-in is open on weekends).
 *
 *   Run:  node tests/browser/endings.cjs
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
const clean = s => String(s).replace(/\s+/g, ' ').trim();

(async () => {
  const server = await serve();
  const BASE = 'http://127.0.0.1:' + server.address().port + '/book-dude-next/';
  const browser = await chromium.launch();
  const errors = [];
  try {
    const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/Denver', serviceWorkers: 'block' });
    await ctx.route(u => /^https:\/\/([^/]*\.)?(supabase\.co|openlibrary\.org|ntfy\.sh|script\.google\.com)\//.test(u.href), r => r.abort());
    const p = await ctx.newPage();
    const NOON = new Date('2026-11-22T12:00:00-07:00');
    await p.clock.setFixedTime(NOON);
    p.on('pageerror', e => errors.push(e.message + ' ' + String(e.stack).split('\n').slice(1, 4).join(' ')));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    // Taps from the page itself: what's tested here is what she sees, not where Playwright aims.
    const tap = sel => p.$eval(sel, e => e.click());
    const tab = async t => { await tap('.tab[data-tab="' + t + '"]'); await p.waitForFunction(t => location.hash === '#' + t && !document.querySelector('#main .loading'), t); await sleep(150); };
    const text = async sel => clean(await p.$eval(sel, e => e.innerText));
    const save = (id, r) => p.evaluate(async ([id, r]) => (await import('/book-dude-next/app/state.js')).save(id, r), [id, r]);
    const open = id => p.evaluate(async id => (await import('/book-dude-next/app/book.js')).openBook(id), id);
    const openId = () => p.evaluate(async () => (await import('/book-dude-next/app/state.js')).state.openId);
    const toastNow = () => p.$eval('#toast', e => (e.classList.contains('show') ? e.textContent : ''));
    // What's in the confetti layer: the confetti, the sparkle's stars, and the confetti in the second burst.
    const bits = () => p.evaluate(() => {
      const all = [...document.querySelectorAll('#confetti i')];
      return { confetti: all.filter(e => !e.classList.contains('spark')).length, spark: all.filter(e => e.classList.contains('spark')).length,
        second: all.filter(e => parseFloat(e.style.animationDelay) >= 0.7).length };
    });

    await p.goto(BASE);
    await p.waitForSelector('#sheet[open] .welcome');
    await tap('.welcome .btn[data-act="close-sheet"]');
    await sleep(300);

    /* ---- Finishing a book: the ending stays on its page, with what's next ---- */
    await save('frindle--andrew-clements', { status: 'finished', earnedPoints: 10, quizDate: '2026-11-18', finishedDate: '2026-11-10' });
    await save('hatchet--gary-paulsen', { status: 'reading', progress: 80, startedDate: '2026-11-01', updatedAt: '2026-11-21T10:00:00Z' });
    await save('wonder--r-j-palacio', { status: 'reading', progress: 20, startedDate: '2026-11-20' });
    await open('hatchet--gary-paulsen');
    await p.waitForSelector('#sheet[open] #shelf-box');
    await tap('#shelf-box [data-act="status"][data-status="finished"]');
    await p.waitForSelector('#shelf-box .ending');
    const ending = await text('#shelf-box .ending');
    assert.match(ending, /^You finished it! Bobby Joe is doing his happy strut\. That’s book 2 in 2026, and 30 more minutes of screen time\. After the AR quiz at school, add your points below\. Keep reading Wonder$/, ending);
    assert.equal(await p.$eval('#shelf-box .ending', e => e.getAttribute('role')), 'status', 'said to screen readers');
    assert.equal(await p.$('#shelf-box .extra-line'), null, 'the minutes are said once, in the ending');
    assert.equal(await toastNow(), '', 'no toast that\'s gone in three seconds');
    assert.deepEqual(await bits(), { confetti: 44, spark: 0, second: 0 }, 'finishing a book is the usual confetti');
    // It stays while she rates the book, and the next step opens the book she's reading. A 5 star rating gets the small
    // celebration: a sparkle that bursts out from the stars she tapped.
    await tap('#shelf-box [data-act="rate"][data-n="5"]');
    await p.waitForSelector('#confetti i.spark', { state: 'attached' });
    assert.deepEqual(await bits(), { confetti: 0, spark: 14, second: 0 });
    assert.ok(await p.evaluate(() => {
      const s = document.querySelector('#sheet .stars').getBoundingClientRect(), box = document.getElementById('confetti').getBoundingClientRect();
      return [...document.querySelectorAll('#confetti i.spark')].every(e => Math.abs(box.left + parseFloat(e.style.left) - (s.left + s.width / 2)) < 2 &&
        Math.abs(box.top + parseFloat(e.style.top) - (s.top + s.height / 2)) < 2);
    }), 'from the middle of the stars');
    // With reduced motion, nothing moves: the rating just changes.
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await tap('#shelf-box [data-act="rate"][data-n="4"]');
    await sleep(1400);
    await tap('#shelf-box [data-act="rate"][data-n="5"]');
    await p.waitForFunction(() => /\S/.test(document.getElementById('rating-says').textContent) && document.querySelectorAll('[data-act="rate"][aria-pressed="true"]').length === 5);
    await sleep(200);
    assert.deepEqual(await bits(), { confetti: 0, spark: 0, second: 0 }, 'no celebration with reduced motion');
    await p.emulateMedia({ reducedMotion: 'no-preference' });
    assert.ok(await p.$('#shelf-box .ending'), 'still there after rating it');
    await tap('#shelf-box .ending [data-act="open"]');
    await p.waitForFunction(async () => (await import('/book-dude-next/app/state.js')).state.openId === 'wonder--r-j-palacio');
    assert.equal(await p.$('#shelf-box .ending'), null, 'another book\'s page has no ending');
    // Back on Hatchet's page later, the ending is gone: it belongs to the moment she finished.
    await open('hatchet--gary-paulsen');
    await sleep(150);
    assert.equal(await p.$('#shelf-box .ending'), null);
    assert.match(await text('#shelf-box .extra-line'), /You earned 30 extra minutes of screen time for this one\./);
    // With nothing else on the go, Fig picks the next one: it opens a book she hasn't finished.
    await save('wonder--r-j-palacio', { status: 'finished', finishedDate: '2026-11-22', progress: 100 });
    await open('holes--louis-sachar');
    await tap('#shelf-box [data-act="status"][data-status="finished"]');
    await p.waitForSelector('#shelf-box .ending');
    assert.match(await text('#shelf-box .ending'), /That’s book 4 in 2026.* Ask Fig what to read next$/);
    await tap('#shelf-box .ending [data-act="surprise"]');
    await p.waitForFunction(async () => { const s = (await import('/book-dude-next/app/state.js')).state; return s.openId && s.openId !== 'holes--louis-sachar'; });
    const picked = await openId();
    const pickedRec = await p.evaluate(async id => (await import('/book-dude-next/app/state.js')).state.records[id] || null, picked);
    assert.ok(!pickedRec || pickedRec.status !== 'finished', 'Fig picks a book she hasn\'t finished: ' + picked);
    await tap('#sheet [data-act="close-sheet"]');
    await sleep(300);

    /* ---- Spending: the ending in Fig's card ---- */
    await tab('progress');
    await p.waitForSelector('#pet-meters [data-act="choose"]');
    const fig = () => text('#pet-meters .fig .ending');
    // $10 for every 20 points in the jar, so 10 points is $5. Frindle and a Library test: two tens to spend. Minutes
    // first: her bank, and 10 more to spend.
    await p.evaluate(async () => (await import('/book-dude-next/app/money.js')).saveReward({ every: 20, perPoint: 0.5 }));
    await save('exam:topaz-mountain', { earnedPoints: 10, quizScore: 100, quizDate: '2026-11-14' });
    await tab('explore'); await tab('progress');
    assert.match(await text('#pet-meters .fig .meter-num'), /^20 points to spend/);
    await tap('#pet-meters [data-act="choose"][data-to="minutes"]');
    await p.waitForSelector('#pet-meters .fig .ending');
    assert.match(await fig(), /^60 minutes of screen time saved\. Your bank has \d+ minutes\. 10 more points to spend\.$/);
    const t1 = await toastNow();
    assert.ok(!/screen time saved|went into the jar/.test(t1), 'the card says it, not a toast: ' + t1);
    assert.ok(await p.$('#pet-meters [data-act="choose"]'), 'the next 10 can be spent right there');
    await p.$eval('.party', e => e.click()).catch(() => {});
    // Then the jar: half way to the next $10.
    await tap('#pet-meters [data-act="choose"][data-to="jar"]');
    await p.waitForFunction(() => /went into the jar/.test(document.querySelector('#pet-meters .fig .ending').innerText));
    const jar = await fig();
    assert.match(jar, /^\$5 went into the jar\. Maple heard it clink\. The jar has \$5 of \$10\. \d+(\.\d+)? more points for the next 10\. (Keep reading|Start|Ask Fig)/, jar);
    await p.$eval('.party', e => e.click()).catch(() => {});
    // Five minutes later it's gone, and the card explains itself again.
    await p.clock.setFixedTime(new Date(NOON.getTime() + 6 * 60e3));
    await tab('explore'); await tab('progress');
    assert.equal(await p.$('#pet-meters .fig .ending'), null, 'gone after five minutes');
    assert.match(await text('#pet-meters .fig'), /Every point scoops some out/);
    // A payout: the jar to show a grown-up, which takes her there.
    await save('holes--louis-sachar', { status: 'finished', finishedDate: '2026-11-22', earnedPoints: 10, quizDate: '2026-11-22' });
    await tab('explore'); await tab('progress');
    await tap('#pet-meters [data-act="choose"][data-to="jar"]');
    await p.waitForFunction(() => /BOOK MONEY!/.test((document.querySelector('#pet-meters .fig .ending') || {}).innerText || ''));
    assert.match(await fig(), /^BOOK MONEY! You earned \$10 for .*\. Go tell a grown-up\. .* The jar starts over: \$0 of \$10\. Show me the jar$/);
    await p.$eval('.party', e => e.click()).catch(() => {});
    await tap('#pet-meters .fig .ending [data-act="ps-go"][data-to="jar"]');
    await p.waitForFunction(() => document.activeElement && document.activeElement.classList.contains('jar-card'));
    // Book money paying out when she moves minutes to the jar gets the big celebration: two bursts of confetti. (With
    // $10 for every 10 points now, her 60 minutes make the next $10.)
    await p.evaluate(async () => (await import('/book-dude-next/app/money.js')).saveReward({ every: 10, perPoint: 1 }));
    await tab('explore'); await tab('progress');
    await tap('.screen-card [data-act="move-to-jar"]');
    await p.waitForSelector('#confetti i', { state: 'attached' });
    assert.deepEqual(await bits(), { confetti: 112, spark: 0, second: 56 });

    /* ---- A toast while a box is open goes above the box ---- */
    await p.evaluate(async () => (await import('/book-dude-next/app/page.js')).showConfirm('A box', '<p>Something she needs to read.</p>', null));
    await p.waitForSelector('#confirm[open]');
    await sleep(400);
    await p.evaluate(async () => (await import('/book-dude-next/app/page.js')).toast('A note from the app.'));
    await sleep(350);
    const geo = await p.evaluate(() => {
      const t = document.getElementById('toast').getBoundingClientRect(), b = document.getElementById('confirm').getBoundingClientRect();
      return { toastBottom: t.bottom, toastTop: t.top, boxTop: b.top };
    });
    assert.ok(geo.toastBottom <= geo.boxTop && geo.toastTop >= 0, 'the toast sits above the box: ' + JSON.stringify(geo));
    await tap('#confirm [data-act="close-confirm"]');
    await sleep(300);
    await p.evaluate(async () => (await import('/book-dude-next/app/page.js')).toast('Back on the page.'));
    await sleep(350);
    assert.equal(await p.$eval('#toast', e => e.style.bottom + e.style.top), '', 'on the page, the toast is where it always was');

    /* ---- The offline dot ---- */
    assert.equal(await p.$('#main .net-btn'), null, 'nothing while all can connect');
    await ctx.setOffline(true);
    await p.waitForSelector('#main .view-head .kicker .net-btn');
    assert.equal(await text('#main .net-btn'), 'Offline');
    assert.equal(await p.textContent('#net'), 'Offline.', 'said once to screen readers');
    for (const t of ['explore', 'shelves', 'cobol', 'games', 'more', 'progress']) {
      await tab(t);
      assert.equal(await p.$$eval('#main .view-head .net-btn', e => e.length), 1, 'the dot after the greeting on ' + t);
    }
    // It stays through a redraw of the page (new quizzes, a sync).
    await p.evaluate(async () => (await import('/book-dude-next/app/tabs.js')).render(true));
    assert.equal(await p.$$eval('#main .view-head .net-btn', e => e.length), 1);
    await tap('#main .net-btn');
    await p.waitForSelector('#confirm[open]');
    assert.match(await text('#confirm'), /^Offline No internet right now\. Your books, your points, COBOL’s Library and tests, and the games all still work, and everything is saved on this device\. COBOL’s chat, the family scoreboard, new quizzes from school and new book covers come back with the internet\. OK$/);
    await tap('#confirm [data-act="close-confirm"]');
    await ctx.setOffline(false);
    await p.waitForFunction(() => !document.querySelector('#main .net-btn'));
    assert.equal(await p.textContent('#net'), 'Back online.');
    // Online, but the family account can't be reached: "Not saved yet", and the box says what's waiting.
    await p.evaluate(async () => {
      const s = await import('/book-dude-next/app/sync.js');
      Object.assign(s.sync, { state: 'offline', pending: 3 });
      (await import('/book-dude-next/app/offline.js')).paintNet();
    });
    await p.waitForSelector('#main .net-btn.waiting');
    assert.equal(await text('#main .net-btn'), 'Not saved yet');
    await tap('#main .net-btn');
    await p.waitForSelector('#confirm[open]');
    assert.match(await text('#confirm'), /^Not saved to the account yet Can’t reach the family account right now\. 3 changes are waiting to be saved to the family account\. Everything is still saved on this device\. OK$/);
    await tap('#confirm [data-act="close-confirm"]');

    assert.deepStrictEqual(errors, [], JSON.stringify(errors));
    console.log('Finishing a book and spending points end with what happened, what it adds up to and a next step; toasts stay off boxes; the offline dot shows on every tab and says what still works.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error('FAILED', e.message.split('\n').slice(0, 16).join(' ')); process.exit(1); });
