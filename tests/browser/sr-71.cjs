/* SR-71 Blackbird, the game a test opens: Play says nothing about it until she passes the test on its article; the result tells
 * her and opens it; from then on it is on Play. Opening it saves it for offline on its own, and an app update after that
 * downloads none of it again. (What the game itself does isn't tested here.)
 *
 *   Run:  node tests/browser/sr-71.cjs
 *
 * Needs Playwright 1.56.1 and its Chromium, like clickthrough.cjs. SHOTS=<folder> saves screenshots there. */
const fs = require('fs'), http = require('http'), path = require('path'), assert = require('assert');
const { chromium, devices } = require('playwright');

const DOCS = path.join(__dirname, '..', '..', 'docs');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
const asked = [];
let release = '';   // Added to the worker's version, to play an app update.
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://localhost').pathname).replace(/^\/book-dude-next\//, '');
  asked.push(rel);
  const file = path.join(DOCS, rel === '' || rel.endsWith('/') ? rel + 'index.html' : rel);
  if (!file.startsWith(DOCS + path.sep)) { res.writeHead(404); res.end(); return; }
  if (rel === 'history.json') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"app":"reading-room","version":1,"records":[]}'); return; }
  fs.readFile(file, (err, data) => {
    res.writeHead(err ? 404 : 200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(rel === 'sw.js' && release ? String(data).replace(/const VERSION = "/, '$&' + release) : data);
  });
});

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const BASE = 'http://127.0.0.1:' + server.address().port + '/book-dude-next/';
  const browser = await chromium.launch();
  try {
    // Without a graphics card the game's 3D view is drawn by the processor, and at the iPad's full sharpness that alone can keep
    // the page busy past a wait's 30 seconds. Nothing here looks at the picture, so it is drawn small unless it's for a screenshot.
    const small = process.env.SHOTS ? {} : { deviceScaleFactor: 0.5 };
    const ctx = await browser.newContext({ ...devices['iPad (gen 7)'], ...small, timezoneId: 'America/Denver' });
    const p = await ctx.newPage(), errors = [];
    p.on('pageerror', e => errors.push(e.message));
    await p.route(u => !u.href.startsWith(BASE), r => r.abort());
    const shot = name => (process.env.SHOTS ? p.screenshot({ path: path.join(process.env.SHOTS, name + '.png') }) : null);
    const play = async () => { await p.$eval('.tab[data-tab="games"]', e => e.click()); await p.waitForSelector('.game-list'); };
    await p.goto(BASE);
    await p.waitForSelector('#sheet[open] .welcome');
    await p.click('.welcome .btn[data-act="close-sheet"]');
    await p.evaluate(() => navigator.serviceWorker.ready);
    await p.waitForFunction(() => navigator.serviceWorker.controller);

    // Before the test: no sign of it.
    await play();
    assert.equal(await p.$('#game-sr-71'), null);
    assert.ok(!/blackbird/i.test(await p.textContent('#main')));

    // The test: failing it says nothing; passing it opens the game. The right answer is always choice 0 (shown shuffled).
    const article = await p.evaluate(async () => (await import('/book-dude-next/app/games.js')).GAMES.find(g => g.id === 'sr-71').after);
    await p.evaluate(async id => (await import('/book-dude-next/app/cobol.js')).openArticle(id), article);
    const take = async value => {
      await p.click('.t-actions [data-act="cobol-test"]');
      await p.waitForSelector('form[data-form="cobol-test"]');
      await p.$$eval('input[type="radio"][value="' + value + '"]', els => els.forEach(e => { e.checked = true; }));
      await p.click('form[data-form="cobol-test"] button[type="submit"]');
      await p.waitForSelector('.t-result');
    };
    await take(1);
    assert.equal(await p.$('.t-prize'), null);
    await take(0);
    assert.match(await p.innerText('.t-prize'), /SECRET FILE UNLOCKED: SR-71 BLACKBIRD/);
    await p.waitForTimeout(3500);   // The confetti and the toast, out of the picture.
    await shot('unlocked');
    assert.deepEqual(asked.filter(a => a.startsWith('games/sr-71/')), [], 'nothing of it was downloaded before she opened it');

    // It opens, saves itself, and its pill comes back to COBOL's result.
    await Promise.all([p.waitForURL('**/games/sr-71/'), p.click('.t-prize [data-act="play-big"]')]);
    await p.waitForFunction(async () => { for (const k of await caches.keys()) if (k.startsWith('book-dude-game:')) for (const r of await (await caches.open(k)).keys()) if (r.url.endsWith('/games/saved.json')) return true; return false; });
    await Promise.all([p.waitForURL(/#cobol$/), p.click('a.bd-back')]);
    await play();
    await p.waitForFunction(() => /Works offline/.test((document.querySelector('#offline-sr-71') || {}).textContent));
    await shot('play');

    // An app update: the app is downloaded again, the game isn't.
    asked.length = 0;
    release = 'next-';
    // The app switches over and loads itself again, on its own soon after opening or else when she taps the banner. The next
    // steps wait for that load, however slow the machine is: the mark goes away with the old page.
    await p.evaluate(async () => { window.beforeUpdate = true; const r = await navigator.serviceWorker.getRegistration(); await r.update(); });
    await p.waitForFunction(() => !window.beforeUpdate || !document.querySelector('#update').hidden);
    await p.evaluate(() => { if (window.beforeUpdate) document.querySelector('#update [data-act="update-app"]').click(); });
    await p.waitForFunction(() => !window.beforeUpdate && document.readyState === 'complete');
    await p.waitForFunction(async () => { const k = await caches.keys(); return k.some(n => n.includes(':next-')) && k.filter(n => n.startsWith('reading-room:')).length === 1; });
    await play();
    assert.ok(asked.includes('styles.css'), 'the app was downloaded again');
    assert.deepEqual(asked.filter(a => a.startsWith('games/sr-71/')), [], 'the game was not');

    // No internet: it opens from Play.
    await ctx.setOffline(true);
    await p.reload(); await play();
    await p.waitForFunction(() => /Works offline/.test((document.querySelector('#offline-sr-71') || {}).textContent));
    await Promise.all([p.waitForURL('**/games/sr-71/'), p.click('#game-sr-71 [data-act="play-big"]')]);
    assert.match(await p.textContent('h1'), /SR-71/);
    // Not saved and no internet: Play says why it can't open.
    await p.goto(BASE + '#games'); await play();
    await p.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('book-dude-game:')) await caches.delete(k); });
    await p.reload(); await play();
    await p.waitForSelector('#offline-sr-71 [data-act="save-game"]').catch(async e => {
      // Seen once in GitHub's checks and never since: say what was there instead.
      console.error('No Save for offline button. The page:', await p.evaluate(async () => JSON.stringify({ at: location.hash, card: !!document.querySelector('#game-sr-71'),
        line: (document.querySelector('#offline-sr-71') || {}).textContent, worker: !!navigator.serviceWorker.controller, caches: await caches.keys() })));
      throw e;
    });
    await p.click('#game-sr-71 [data-act="play-big"]');
    await p.waitForSelector('#confirm[open]');
    assert.match(await p.innerText('#confirm'), /isn’t saved yet/);
    await p.keyboard.press('Escape');
    // Save for offline from the card.
    await ctx.setOffline(false);
    await p.click('#offline-sr-71 [data-act="save-game"]');
    await p.waitForFunction(() => /Works offline/.test(document.querySelector('#offline-sr-71').textContent));
    assert.deepStrictEqual(errors, []);
    console.log('The SR-71 stays a surprise until its article\'s test is passed, then opens from the result and from Play, saves itself for offline once, and app updates leave it alone.');
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
