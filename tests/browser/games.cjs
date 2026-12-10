/* The Games tab and the first game in the arcade, Maple's Big Day (Maple Madness), on a device that isn't signed in:
 * the tab lists the game, the game's page opens with its own look and fonts and nothing loaded from another site, a
 * level starts and runs, scores from the game's old standalone site on this device come along once, a score saved by
 * the game shows on the Games tab, the way back works, and all of it works offline, Fig-o-Clock (the clock's own page)
 * included. FIG, on its own site, counts against her screen-time clock: on her device its card opens it only while
 * the clock runs, with the clock in the link; a grown-up's phone opens it as always. (A signed-in reader's scores
 * travelling between her devices is in account.cjs.)
 *
 *   Run:  node tests/browser/games.cjs
 *
 * Needs Playwright 1.56.1 and its Chromium, like clickthrough.cjs. */
const fs = require('fs');
const http = require('http');
const path = require('path');
const assert = require('assert');
const { chromium, devices } = require('playwright');

const DOCS = path.join(__dirname, '..', '..', 'docs');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const rel = decodeURIComponent(url.pathname).replace(/^\/book-dude-next\//, '');
    const file = path.join(DOCS, rel === '' || rel.endsWith('/') ? rel + 'index.html' : rel);
    if (!url.pathname.startsWith('/book-dude-next/') || !file.startsWith(DOCS + path.sep)) { res.writeHead(404); res.end(); return; }
    // The built-in reading history isn't part of this: an empty one, so the shelves stay empty and offline still gets ready.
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
const clean = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

(async () => {
  const server = await serve();
  const ORIGIN = 'http://127.0.0.1:' + server.address().port;
  const BASE = ORIGIN + '/book-dude-next/';
  const browser = await chromium.launch();
  const errors = [], outside = [];
  try {
    const ctx = await browser.newContext({ ...devices['iPad (gen 7)'], timezoneId: 'America/Denver' });
    // Scores from the game's old standalone site, which lived at this same web address.
    await ctx.addInitScript(() => {
      if (localStorage.getItem('maple-records')) return;
      localStorage.setItem('maple-records', JSON.stringify({ Maddy: { poop: { stars: 2, score: 120 } }, Dad: { poop: { stars: 3, score: 200 }, tug: { stars: 1, score: 8 } } }));
      localStorage.setItem('maple-profile', JSON.stringify({ player: 'Maddy', lang: 'es' }));
    });
    const p = await ctx.newPage();
    p.on('pageerror', e => errors.push(e.message));
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    // FIG's leaderboard is the one thing Play reads from another site (the family's database); played here.
    const FIG_ROWS = [{ player: 'Dad', map_id: 'E1M2', score: 4230 }, { player: 'Dad', map_id: 'E1M1', score: 2930 }, { player: 'Maddy', map_id: 'E1M3', score: 2325 },
      { player: 'Maddy', map_id: 'E1M9', score: 1745 }, { player: 'Maddy', map_id: 'E1M2', score: 1648 }, { player: 'Grandpa', map_id: 'E1M1', score: 900 }, { player: 'Kristina', map_id: 'E1M1', score: 700 }];
    let figAsked = 0;
    await p.route('https://coolooehjmqrxnndremb.supabase.co/rest/v1/fig_scores**', r => { figAsked++; r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(FIG_ROWS) }); });
    p.on('request', r => { if (!r.url().startsWith(ORIGIN) && !r.url().startsWith('data:') && !r.url().includes('/rest/v1/fig_scores')) outside.push(r.url()); });

    const step = s => { if (process.env.STEPS) console.log('step: ' + s); };
    await p.goto(BASE);
    await p.waitForSelector('#sheet[open] .welcome');
    await p.click('.welcome .btn[data-act="close-sheet"]');
    await p.$eval('.tab[data-tab="games"]', e => e.click());
    await p.waitForSelector('.game-card');
    assert.equal(await p.evaluate(() => location.hash), '#games');
    // FIG first, with its top 3, then COBOL, then the arcade's games; the scoreboard starts with FIG's Champions table.
    await p.waitForSelector('#game-fig ol.fig-top');
    assert.equal(figAsked, 1);
    assert.deepEqual(await p.$$eval('#game-fig ol.fig-top li', l => l.map(e => e.textContent)), ['Dad: 7,160 (2 levels)', 'Maddy: 5,718 (3 levels)', 'Grandpa: 900 (1 level)']);
    assert.deepEqual(await p.$$eval('.game-card', l => l.map(e => e.id || e.querySelector('h2').textContent)).then(a => a.slice(0, 3)), ['game-fig', 'game-cobol', 'Maple’s Big Day']);
    assert.match(clean(await p.innerText('#scoreboard')), /^Family scoreboard FIG # Player Total Levels Best level 1 Dad 7,160 2 4,230 2 Maddy 5,718 3 2,325 3 Grandpa 900 1 900 4 Kristina 700 1 700 Each player’s best/);
    assert.match(clean(await p.textContent('#main')), /Play\s*FIG.*Open COBOL\s*Maple’s Big Day\s*Poop Patrol, Catch Fig, Garden Duty and Tug of War.*No stars yet\. 4 levels to play\.\s*Play.*Scores are kept on this device\./);

    step('tab ok');
    // FIG lives on its own site and counts against her screen-time clock. With no clock running, Play says how it works.
    assert.equal(clean(await p.textContent('#game-fig p.hint:not(.fig-top)')), 'Opens on its own page, with its own family leaderboard. ' +
      'It runs on your screen-time clock: when a grown-up starts it, FIG opens here.');
    await p.click('#game-fig [data-act="play-elsewhere"]');
    await p.waitForSelector('#confirm[open]');
    assert.equal(clean(await p.innerText('#confirm .confirm-body')), 'FIG counts on your screen-time clock. While it runs, FIG opens from here and shows ' +
      'how much time is left. When time’s up, it stops and saves your place. Cash in minutes on the Progress tab (a grown-up approves), and the clock starts. OK');
    await p.click('#confirm [data-act="close-confirm"]');
    assert.ok(p.url().startsWith(BASE), 'still in Book Dude');
    // The game's own page.
    await Promise.all([p.waitForNavigation(), p.click('.game-card a.btn')]);
    await p.waitForSelector('#levels .lvl');
    assert.ok(p.url().endsWith('/book-dude-next/games/maple-madness/'));
    assert.equal((await p.$$('#levels .lvl')).length, 4);
    assert.deepEqual(await p.evaluate(() => document.fonts.ready.then(() => [document.fonts.check('800 20px "Baloo 2"'), document.fonts.check('700 16px Nunito')])), [true, true], 'its fonts ship with the app');
    // The old scores and language came along: both players' names, Maddy picked, in Spanish.
    assert.deepEqual(await p.$$eval('#chips .chip', els => els.map(e => e.textContent + (e.getAttribute('aria-pressed') === 'true' ? '*' : ''))), ['Maddy*', 'Dad']);
    assert.equal(await p.getAttribute('html', 'lang'), 'es');
    assert.equal(await p.isHidden('#playerFixed'), true);
    assert.equal(await p.isVisible('#inPlayer'), true, 'on a device that isn\'t signed in, anyone can type a name');
    step('game page ok');
    // A level starts and runs.
    await p.click('#langEn');
    await p.click('#levels .lvl');
    await p.waitForSelector('#intro:not([hidden])');
    await p.click('#goBtn');
    await p.waitForSelector('#hud:not([hidden])');
    await sleep(1500);
    assert.equal(clean(await p.textContent('#hudTitle')), 'Poop Patrol');
    await p.click('#exitBtn');
    await p.waitForSelector('#menu:not([hidden])');
    step('level ok');
    // A better score, saved the way the game saves one, and the way back to Book Dude.
    await p.evaluate(() => { const a = window.BookDudeArcade.open('maple-madness'); const r = a.get('records'); r.Maddy.chase = { stars: 3, score: 41 }; a.set('records', r); });
    await Promise.all([p.waitForNavigation(), p.click('#menu .bd-bar a.bd-back')]);
    await p.waitForSelector('.game-card');
    assert.match(clean(await p.textContent('.game-card:not(.game-cobol):not(.game-elsewhere)')), /7 stars of 12 so far\./, 'the best on each level: 3 + 3 + 1');
    // The old standalone scores are taken once: clearing a score here doesn't bring the old one back.
    await p.evaluate(() => localStorage.setItem('book-dude:arcade:/book-dude-next/device:maple-madness:records', JSON.stringify({ Maddy: {} })));
    await p.reload(); await p.waitForSelector('.game-card');
    assert.match(clean(await p.textContent('.game-card:not(.game-cobol):not(.game-elsewhere)')), /No stars yet/);

    step('scores ok');
    // Offline: the tab and the game both open.
    await p.evaluate(() => navigator.serviceWorker.ready); await sleep(1500);
    await ctx.setOffline(true);
    await p.reload(); await p.waitForSelector('.game-card');
    await Promise.all([p.waitForNavigation(), p.click('.game-card a.btn')]);
    await p.waitForSelector('#levels .lvl');
    assert.equal((await p.$$('#levels .lvl')).length, 4, 'the game opens with no internet');
    assert.deepEqual(await p.evaluate(() => document.fonts.ready.then(() => document.fonts.check('800 20px "Baloo 2"'))), true);
    // Fig-o-Clock opens offline too, from a link like the clock box's, and counts down from the link alone.
    await p.goto(BASE + 'timer/#e=' + (Math.floor(Date.now() / 1000) + 1800) + '&m=30&s=r&n=Maddy');
    await p.waitForFunction(() => /^\d+:\d\d$/.test(document.getElementById('left').textContent));
    assert.match(clean(await p.textContent('h1')), /^Fig-o-Clock$/);
    assert.ok(await p.$eval('#fig', e => e.childElementCount > 0), 'Fig is drawn');
    assert.ok(await p.$eval('link[href="../games/back-bar.css"]', e => !!e.sheet), 'the back bar\'s look came from the offline copy');

    step('offline ok');
    assert.deepStrictEqual(outside, [], 'nothing is loaded from another site');

    // Her clock starts (30 minutes cashed in): FIG's card says until when, and Play opens FIG with the clock in the
    // link. (FIG itself is played here by a stand-in page.)
    await ctx.setOffline(false);
    const f = await ctx.newPage();
    f.on('pageerror', e => errors.push(e.message));
    await f.route('https://dudebromanut.github.io/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>FIG</title>FIG' }));
    await f.goto(BASE + '#games');
    await f.click('.tab[data-tab="games"]');
    await f.waitForSelector('#game-fig');
    await f.evaluate(async () => { await (await import('/book-dude-next/app/timer.js')).cashIn(30); });
    await f.waitForFunction(() => /Counts on your screen-time clock, which runs until \d+:\d\d [AP]M\.$/.test(document.querySelector('#game-fig .hint').textContent));
    assert.ok(await f.$('#game-fig [data-act="play-elsewhere"].primary'), 'Play is the button to press now');
    const before = Math.floor(Date.now() / 1000);
    await Promise.all([f.waitForURL(/^https:\/\/dudebromanut\.github\.io\/FIG\/#/), f.click('#game-fig [data-act="play-elsewhere"]')]);
    const q = new URLSearchParams(new URL(f.url()).hash.slice(1));
    assert.deepEqual([q.get('bd'), q.get('s'), q.get('m'), q.get('back'), q.has('n'), q.has('k')], ['1', 'r', '30', '/book-dude-next/', false, false]);
    assert.ok(Math.abs(Number(q.get('e')) - (before + 1800)) <= 2, 'when it ends');
    assert.ok(Math.abs(Number(q.get('t')) - before) <= 2, 'when the link was made');
    await f.goto(BASE);
    await f.click('.tab[data-tab="games"]');
    await f.waitForSelector('#game-fig');
    // Paused, FIG waits: Play says so instead of opening it.
    await f.evaluate(async () => { (await import('/book-dude-next/app/timer.js')).actions['timer-pause'](); });   // no passcode set here
    await f.waitForFunction(() => /It runs on your screen-time clock/.test(document.querySelector('#game-fig .hint').textContent));
    await f.click('#game-fig [data-act="play-elsewhere"]');
    await f.waitForSelector('#confirm[open]');
    assert.match(clean(await f.innerText('#confirm .confirm-body')), /Your clock is paused right now\. It opens when a grown-up starts it again\./);
    await f.close();
    assert.deepStrictEqual(errors, []);
    console.log('The Games tab lists Maple\'s Big Day; the game opens, plays, keeps scores, brings its old ones along once, and works offline, loading nothing from anywhere else. FIG opens only while her clock runs, with the clock in the link.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error('FAILED', e.message.split('\n').slice(0, 4).join(' ')); process.exit(1); });
