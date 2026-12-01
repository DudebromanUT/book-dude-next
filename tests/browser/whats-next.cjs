/* What's next: the P.S. in the crew's speech bubble on Explore says the one thing worth doing now, and its button goes
 * there. Points to spend go to Fig's Litter-Robot on Progress, book money waiting goes to the jar, quiz points go to the
 * book's page. With nothing waiting, her book, COBOL's next file (in COBOL's hours) and Spelling BB take turns by the day, a day she has
 * already spelled leaves spelling out, and with nothing at all Fig picks a book. A gift stays words only. The clock is
 * fixed on Monday to Thursday, so weekend minutes don't come up.
 *
 *   Run:  node tests/browser/whats-next.cjs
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
    if (rel === 'history.json') { res.writeHead(200, { 'Content-Type': 'application/json' }); res.end('{"app":"reading-room","version":1,"records":[]}'); return; }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': (TYPES[path.extname(file)] || 'application/octet-stream'), 'Cache-Control': 'no-cache' });
      res.end(data);
    });
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () => resolve(server)));
}
const clean = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const server = await serve();
  const BASE = 'http://127.0.0.1:' + server.address().port + '/book-dude-next/';
  const browser = await chromium.launch();
  const errors = [];
  try {
    const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/Denver', serviceWorkers: 'block' });
    const p = await ctx.newPage();
    // Mid-afternoon, Monday November 30 to Thursday December 3 (Friday to Sunday would bring weekend minutes).
    const DAYS = ['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'];
    const day = i => p.clock.setFixedTime(new Date(DAYS[i] + 'T15:00:00-07:00'));
    await day(2);
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE);
    await p.waitForSelector('#sheet[open] .welcome');
    await p.click('.welcome .btn[data-act="close-sheet"]');
    const run = fn => p.evaluate(fn);
    await run(async () => {
      const s = await import('/book-dude-next/app/state.js');
      await s.saveSetting('pets', false);
      // 20 points from the school's AR report, nothing spent: $10 or 60 minutes for every 10.
      await s.saveSetting('reward', Object.assign({}, s.state.settings.reward, { on: true, screen: true, minutes: 60, perPoint: 1, every: 10, school: 20, schoolStart: 0 }));
    });
    // The P.S. as the app shows it when Explore opens.
    const explore = async () => { await p.$eval('.tab[data-tab="explore"]', e => e.click()); await p.waitForSelector('.bubble'); await sleep(300); };
    const ps = async () => {
      // If the P.S. isn't there, say what the screen shows instead.
      if (!(await p.$('.bubble .ps'))) {
        const seen = await run(async () => { const s = await import('/book-dude-next/app/state.js');
          return { hash: location.hash, tab: s.state.tab, ps: s.state.dudePs, bubble: !!document.querySelector('.bubble'), main: document.querySelector('#main').innerText.slice(0, 200) }; });
        throw new Error('No P.S. on screen: ' + JSON.stringify(seen));
      }
      return p.$eval('.bubble .ps', e => ({ tag: e.tagName, text: e.innerText.replace(/\s+/g, ' ').trim(), act: e.dataset.act || '', to: e.dataset.to || '',
        id: e.dataset.id || '', href: e.getAttribute('href') || '', label: (e.querySelector('.ps-label') || {}).textContent || '' }));
    };
    // A new P.S. for the day, the way a new start of the app picks one.
    const fresh = async () => { await run(async () => { const s = await import('/book-dude-next/app/state.js'); const d = await import('/book-dude-next/app/dude-talk.js'); s.state.dudePs = d.psLine(); d.refreshBubble(); }); await sleep(150); return ps(); };
    await p.reload(); await p.waitForSelector('.bubble'); await sleep(400);

    /* ---- Points to spend: Bobby Joe's P.S. goes to Fig's Litter-Robot ---- */
    let x = await ps();
    assert.equal(x.tag, 'BUTTON');
    assert.match(x.text, /^P\.S\. from Bobby Joe: .*20 points.* Choose now$/, x.text);
    assert.deepEqual([x.act, x.to, x.label], ['ps-go', 'spend', 'Choose now']);
    await p.click('.bubble .ps-go');
    await p.waitForFunction(() => location.hash === '#progress' && document.activeElement && document.activeElement.matches('.meter.fig'));
    assert.ok(await p.$('.meter.fig.ps-here .robot-spend button'), 'the card with the spend buttons glows, and takes the focus');
    // $10 into the jar: now the money is waiting for a grown-up, and the P.S. goes to the jar.
    await p.click('.robot-spend [data-to="jar"]'); await sleep(400);
    await explore();
    x = await ps();
    assert.match(x.text, /^P\.S\. from Bobby Joe: .*book money waiting|^P\.S\. from Bobby Joe: Book money is waiting/i, x.text);
    assert.deepEqual([x.to, x.label], ['jar', 'Show me']);
    await p.click('.bubble .ps-go');
    await p.waitForFunction(() => location.hash === '#progress' && document.activeElement && document.activeElement.matches('.jar-card'));
    await p.click('.jar-card [data-act="reward-given"]'); await p.click('#confirm [data-act="confirm-ok"]'); await sleep(300);
    // The other 10 points as screen time, saved for the weekend; it's a Wednesday, so nothing is waiting.
    await p.click('.robot-spend [data-to="minutes"]'); await sleep(400);

    /* ---- A finished book without its quiz points: the P.S. opens its page ---- */
    await run(async () => { const s = await import('/book-dude-next/app/state.js'); await s.save('frindle--andrew-clements', { status: 'finished', finishedDate: '2026-12-01' }); });
    await explore();
    x = await ps();
    assert.match(x.text, /Frindle/);
    assert.deepEqual([x.act, x.id, x.label], ['open', 'frindle--andrew-clements', 'Add my points']);
    await p.click('.bubble .ps-go');
    await p.waitForSelector('#sheet[open]');
    assert.match(clean(await p.textContent('#sheet h1')), /^Frindle/);
    await p.click('#sheet [data-act="close-sheet"]'); await sleep(200);
    await run(async () => { const s = await import('/book-dude-next/app/state.js'); await s.save('frindle--andrew-clements', { status: 'finished', finishedDate: '2026-12-01', earnedPoints: 0 }); });

    /* ---- Nothing waiting: her book, COBOL's next file and spelling take turns by the day ---- */
    await run(async () => { const s = await import('/book-dude-next/app/state.js'); await s.save('holes--louis-sachar', { status: 'reading', progress: 40 }); });
    await explore();
    const turns = {};
    for (const d of [1, 2, 3]) {
      await day(d);
      const t = await fresh();
      const what = t.href ? 'spelling' : t.act === 'cobol-open' ? 'cobol' : t.act === 'open' ? 'reading' : t.act;
      turns[what] = Object.assign(t, { day: d });
      const again = await fresh();
      assert.deepEqual([again.act, again.href, again.id], [t.act, t.href, t.id], 'the same day keeps the same pick');
    }
    assert.deepEqual(Object.keys(turns).sort(), ['cobol', 'reading', 'spelling'], 'three days, three different turns');
    assert.match(turns.reading.text, /^P\.S\. from Fig: .*Holes.* Keep reading$/);
    assert.deepEqual([turns.reading.id, turns.reading.label], ['holes--louis-sachar', 'Keep reading']);
    assert.match(turns.cobol.text, /^P\.S\. from The Dude: .*The California Condor.*4 points\..* Read it$/);
    assert.deepEqual([turns.cobol.id, turns.cobol.label], ['california-condor', 'Read it']);
    assert.match(turns.spelling.text, /^P\.S\. from BB: HOW ARE YOU!!\? .* Spell with BB$/);
    assert.deepEqual([turns.spelling.tag, turns.spelling.href], ['A', 'games/spelling-bee/']);
    // COBOL's turn opens the file on the COBOL tab.
    for (const d of [1, 2, 3]) { await day(d); if ((await fresh()).act === 'cobol-open') break; }
    await p.click('.bubble .ps-go');
    // The P.S. itself names the file, so wait for COBOL's own screen to show it.
    await p.waitForFunction(() => location.hash === '#cobol' && /The California Condor/.test((document.querySelector('#main .cobol-view') || {}).innerText || ''));
    await explore();
    // COBOL keeps its hours: at 9:30 at night on COBOL's day, the P.S. doesn't send her there.
    await p.clock.setFixedTime(new Date(DAYS[turns.cobol.day] + 'T21:30:00-07:00'));
    assert.notEqual((await fresh()).act, 'cobol-open', 'no COBOL after hours');
    // Once she has spelled today, spelling sits out until tomorrow.
    await day(turns.spelling.day);
    await run(async () => { const s = await import('/book-dude-next/app/state.js'); await s.saveSetting('spelling', Object.assign({}, s.state.settings.spelling, { t: Date.now() })); });
    x = await fresh();
    assert.ok(['open', 'cobol-open'].includes(x.act) && !x.href, 'no spelling the day she spelled');
    await day(turns.spelling.day + 1);
    assert.ok(['open', 'cobol-open', ''].includes((await fresh()).act), 'the next day it takes its turn again');

    /* ---- Nothing at all (no book going, every COBOL test passed, spelled today): Fig picks a book ---- */
    await run(async () => {
      const s = await import('/book-dude-next/app/state.js');
      const { ARTICLES } = await import('/book-dude-next/app/library.js');
      await s.save('holes--louis-sachar', { status: 'finished', finishedDate: '2026-12-02', earnedPoints: 0 });
      await s.saveSetting('spelling', Object.assign({}, s.state.settings.spelling, { t: Date.now() }));
      for (const a of ARTICLES.filter(a => a.test)) await s.save('exam:' + a.id, { earnedPoints: 0, quizScore: 100, quizDate: '2026-12-01' });
    });
    x = await fresh();
    assert.match(x.text, /^P\.S\. from Fig: .* Ask Fig$/, x.text);
    assert.deepEqual([x.act, x.label], ['surprise', 'Ask Fig']);
    await p.click('.bubble .ps-go');
    await p.waitForSelector('#sheet[open] h1');

    /* ---- A gift is words only ---- */
    await p.click('#sheet [data-act="close-sheet"]'); await sleep(200);
    await run(async () => {
      const s = await import('/book-dude-next/app/state.js');
      await s.saveSetting('gifts', [{ id: 'g1abcd', at: new Date().toISOString(), from: 'Dad', minutes: 30, dollars: 0 }]);
    });
    x = await fresh();
    assert.equal(x.tag, 'P');
    assert.match(x.text, /^P\.S\. from Bobby Joe: .*Dad/);

    assert.deepEqual(errors, [], 'no page errors');
    console.log('What’s next: the P.S. goes to points to spend, money waiting and quiz points; her book, COBOL and spelling take turns; Fig picks when there’s nothing else.');
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser.close();
    server.close();
  }
})();
