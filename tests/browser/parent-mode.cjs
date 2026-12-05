/* Parent mode on her own devices (audit issue 3). With the grown-up passcode set, her screens show what she has and
 * what she can do, and the grown-up controls wait in parent mode: Settings, Open parent mode, then the passcode. A bar
 * across the top says it's on. It ends with Done, after 5 minutes without a tap, or when the device sleeps, and a box
 * the grown-up left open closes with it. What she asks for herself (cashing in screen time, saving a quiz result) asks
 * for the passcode right there and doesn't open parent mode, and opening parent mode always takes the passcode, even a
 * moment after it approved something. With no passcode, the controls show as they always did. Her iPad, with the
 * clock fixed at Sunday, November 22, 2026, noon: cash-in is open on the weekend once piano is done.
 *
 *   Run:       node tests/browser/parent-mode.cjs
 *   Pictures:  SHOTS=/some/folder node tests/browser/parent-mode.cjs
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
const NOON = Date.parse('2026-11-22T12:00:00-07:00');
const at = min => new Date(NOON + min * 60000);

(async () => {
  const server = await serve();
  const BASE = 'http://127.0.0.1:' + server.address().port + '/book-dude-next/';
  const browser = await chromium.launch();
  const errors = [];
  const SHOTS = process.env.SHOTS;
  try {
    const ctx = await browser.newContext({ ...devices['iPad (gen 7)'], timezoneId: 'America/Denver', serviceWorkers: 'block' });
    const p = await ctx.newPage();
    await p.clock.setFixedTime(at(0));
    p.on('pageerror', e => errors.push(e.message));
    await p.goto(BASE);
    await p.waitForSelector('#sheet[open] .welcome');
    await p.click('.welcome .btn[data-act="close-sheet"]');

    const has = sel => p.evaluate(s => !!document.querySelector(s), sel);
    // Finding the button and tapping it happen in one step, so a screen drawn again in between (a book page closing
    // redraws the tab, a moment later) can't leave the tap on the old button.
    const tap = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('Nothing on screen matches ' + s); e.click(); }, sel);
    const bar = () => has('#parent-bar:not([hidden])');
    const arm = () => p.evaluate(() => { document.querySelector('#toast').textContent = ''; });
    const says = t => p.waitForFunction(x => document.querySelector('#toast').textContent.replace(/\s+/g, ' ').trim().startsWith(x), t, { timeout: 8000 });
    const typeCode = async code => { await p.fill('#passcode', code); await tap('form[data-form="passcode"] button[type="submit"]'); };
    const go = async (name, sel) => {
      await tap('.tab[data-tab="' + (name === 'explore' ? 'progress' : 'explore') + '"]');
      await tap('.tab[data-tab="' + name + '"]');
      await p.waitForSelector(sel);
    };
    const progress = () => go('progress', '#piano');
    const settings = () => go('more', '#main .view-head');
    const parentOn = () => p.evaluate(async () => (await import('/book-dude-next/app/grownup.js')).parentOn());
    // The cash-in box's buttons, the highlighted one marked with *.
    const cashChoices = () => p.$$eval('#confirm .row-actions .btn', b => b.map(e => (e.classList.contains('primary') ? '*' : '') + e.textContent.trim()));
    const paidNow = () => p.evaluate(async () => (await import('/book-dude-next/app/state.js')).state.settings.reward.paid || 0);
    // The grown-up controls on the screen (a book's page included), by what they do.
    const GROWN = ['minutes-given', 'reward-given', 'school-update', 'piano-add', 'piano-undo', 'paid-plus', 'restore', 'clear-quiz', 'set-code', 'change-code'];
    const controls = () => p.evaluate(list => [...new Set([...document.querySelectorAll('#main [data-act], #sheet[open] [data-act]')]
      .map(e => e.dataset.act).filter(a => list.includes(a)))].sort().join(' '), GROWN);
    const openParent = async () => {
      await settings();
      await tap('[data-act="parent-mode"]');
      await p.waitForSelector('#confirm[open] #passcode');
      await typeCode('2468');
      await p.waitForSelector('#parent-bar:not([hidden])');
    };
    // The iPad going to sleep (or to another app), and waking up again.
    const asleep = () => p.evaluate(() => {
      Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
      document.dispatchEvent(new Event('visibilitychange'));
    });
    const awake = () => p.evaluate(() => { delete document.visibilityState; document.dispatchEvent(new Event('visibilitychange')); });
    const sleepWake = async () => { await asleep(); await awake(); };
    const openWonder = async () => {
      await go('explore', '#q');
      await p.fill('#q', 'wonder');
      await p.waitForSelector('#items .card[data-id="wonder--r-j-palacio"]');
      await tap('#items .card[data-id="wonder--r-j-palacio"]');
      await p.waitForSelector('#sheet[open] #shelf-box');
    };
    const closeSheet = async () => {
      await tap('#sheet .sheet-bar [data-act="close-sheet"]');
      await p.waitForFunction(() => !document.getElementById('sheet').open);
    };
    const shot = async (name, sel) => {
      if (!SHOTS) return;
      if (sel) await p.$eval(sel, e => e.scrollIntoView({ block: 'center' }));
      await p.evaluate(() => { document.querySelector('#toast').classList.remove('show'); });
      await p.waitForTimeout(250);
      await p.screenshot({ path: path.join(SHOTS, name + '.png') });
    };

    // Her things: 22 points from two books, 10 of them spent on $10 in the jar and 10 on 60 minutes of screen time.
    await p.evaluate(async () => {
      const s = await import('/book-dude-next/app/state.js');
      await s.save('hatchet--gary-paulsen', { status: 'finished', earnedPoints: 12, quizDate: '2026-11-14' });
      await s.save('frindle--andrew-clements', { status: 'finished', earnedPoints: 10, quizDate: '2026-11-18' });
      await s.saveSetting('readerName', 'Maddy');
      await (await import('/book-dude-next/app/money.js')).saveReward({ toJar: 1, toMinutes: 1 });
    });

    // No passcode: the grown-up controls show on her screens, as they always did, and there is no parent mode.
    await progress();
    assert.equal(await controls(), 'minutes-given piano-add reward-given');
    assert.equal(clean(await p.innerText('.screen-card .cash-in')), 'Piano first: 0 of 90 minutes this week. Maple is holding the remote hostage. Grown-up: cash in anyway');
    await settings();
    assert.equal(await controls(), 'paid-plus restore set-code');
    assert.ok(await has('#reward-on'), 'the grown-up settings');
    assert.equal(await has('[data-act="parent-mode"]'), false, 'no parent mode without a passcode');
    assert.equal(await bar(), false);

    // A grown-up sets the passcode on her iPad: parent mode starts, so they can keep going, and Settings is setup only.
    await tap('[data-act="set-code"]');
    await p.waitForSelector('#confirm[open] #new-code');
    await p.fill('#new-code', '2468');
    await p.fill('#new-code-again', '2468');
    await arm();
    await tap('form[data-form="new-code"] button[type="submit"]');
    await says('Passcode saved. Parent mode is on: tap Done at the top when you’re finished.');
    assert.equal(await bar(), true);
    assert.equal(clean(await p.innerText('#parent-bar')), 'Parent mode is on Piano +15 Done');
    assert.equal(clean(await p.innerText('#main .view-head')), 'Setup for Maddy Settings');
    assert.deepEqual(await p.$$eval('#main .set-group .set-title', e => e.map(x => x.textContent)), ['Rewards', 'School', 'Alerts', 'Family and this device']);
    await tap('.set-group[data-group="rewards"] > summary');
    assert.match(clean(await p.innerText('.set-group[data-group="rewards"] .panel-sub + .hint')), /^On\. On her devices the grown-up controls wait in parent mode .* Parent mode ends with Done, after 5 minutes without a tap, or when the device sleeps\.$/);
    assert.equal(await has('[data-act="lock-now"]'), false, 'Done is the one way to end it by hand');
    await shot('parent-setup');

    // Done: the bar goes, and her Settings has the way in instead of the grown-up parts.
    await arm();
    await tap('#parent-bar [data-act="parent-done"]');
    await says('Parent mode is off.');
    assert.equal(await bar(), false);
    assert.equal(clean(await p.innerText('.panel:has([data-act="parent-mode"])')), 'Parent mode FOR GROWN-UPS Book money and screen time settings, deposits, piano, ' +
      'school points, home points and the clock’s buttons are here, behind the grown-up passcode. Open parent mode');
    assert.equal(await controls(), '');
    assert.equal(await has('#reward-on'), false);
    await shot('her-settings', '.panel:has([data-act="parent-mode"])');

    // Her Progress: what she has and what's next, with no grown-up buttons.
    await progress();
    assert.equal(await controls(), '');
    assert.equal(clean(await p.innerText('.screen-card .cash-in')), 'Piano first: 0 of 90 minutes this week. Maple is holding the remote hostage.');
    assert.match(clean(await p.innerText('#piano')), /A grown-up checks off each 15 minutes you practice, in parent mode\. The week runs Monday to Sunday\.$/);
    await shot('her-progress', '.screen-card');

    // Parent mode: Settings, Open parent mode, the passcode. A wrong one keeps it shut.
    await settings();
    await tap('[data-act="parent-mode"]');
    await p.waitForSelector('#confirm[open] #passcode');
    assert.equal(clean(await p.innerText('#confirm')), 'Grown-up passcode Type the 4-digit passcode OK Cancel Forgot the passcode?');
    await typeCode('1111');
    await p.waitForSelector('#passcode-error:not([hidden])');
    assert.equal(clean(await p.innerText('#passcode-error')), 'That isn’t the passcode.');
    assert.equal(await bar(), false);
    await arm();
    await typeCode('2468');
    await says('Parent mode is on. Tap Done at the top when you’re finished.');
    assert.equal(await bar(), true);
    assert.equal(await p.$eval('#confirm', e => e.open), false);
    // Piano, in parent mode: Piano +15 on the bar checks off today's 15 minutes from any tab, and Settings stays as it
    // was. The card on Progress does the same (and any day this week). 90 minutes this week unlock cashing in.
    const pianoToday = () => p.evaluate(async () => (await import('/book-dude-next/app/state.js')).state.settings.piano['2026-11-22'] || 0);
    await arm();
    await tap('#parent-bar [data-act="piano-add"]');
    await says('+15 minutes of piano. 75 to go this week.');
    assert.equal(await pianoToday(), 1);
    assert.ok(await has('#main [data-act="parent-mode"]') || await has('#main .set-group'), 'still on Settings');
    assert.equal(await has('#piano'), false, 'Progress isn’t drawn over Settings');
    await arm();
    await tap('#parent-bar [data-act="piano-add"]');
    await says('+15 minutes of piano. 60 to go this week.');
    await progress();
    assert.equal(await controls(), 'minutes-given piano-add piano-undo reward-given');
    assert.equal(await p.$$eval('#piano .today .piano-check.done', e => e.length), 2);
    for (let n = 3; n <= 6; n++) {
      if (n === 6) await arm();
      await tap(n === 3 ? '#parent-bar [data-act="piano-add"]' : '#piano .piano-day.today [data-act="piano-add"]');
      await p.waitForFunction(k => document.querySelectorAll('#piano .today .piano-check.done').length === k, n);
    }
    await says('Piano done for the week! Weekend screen time is unlocked.');
    await shot('parent-progress', '.screen-card');
    await arm();
    await tap('#parent-bar [data-act="parent-done"]');
    await says('Parent mode is off.');
    await p.waitForFunction(() => !document.querySelector('#piano [data-act="piano-add"]'));

    // Cash-in is open, and it's hers to ask for: the passcode comes up right there, and parent mode stays off.
    assert.equal(clean(await p.innerText('.screen-card .cash-in')), 'Cash-in is open! Any screen: iPad, Switch, laptop or TV. Cash in (a grown-up approves)');
    await tap('.screen-card [data-act="minutes-given"]');
    await p.waitForSelector('#confirm[open] #passcode');
    await shot('cash-in-asks', '.screen-card');
    await typeCode('2468');
    await p.waitForSelector('#confirm[open] [data-act="minutes-give"][data-min="30"]');
    // A modest 30 minutes is the highlighted choice, not All (audit issue 16).
    assert.deepEqual(await cashChoices(), ['15 minutes', '*30 minutes', 'All 60', 'Cancel']);
    await arm();
    await tap('#confirm [data-act="minutes-give"][data-min="30"]');
    await says('30 minutes of screen time cashed in.');
    assert.equal(await bar(), false, 'approving her cash-in doesn’t open parent mode');
    assert.equal(await controls(), 'minutes-given', 'only her own Cash in, for the 30 minutes still waiting');
    await p.waitForSelector('#screen-timer:not([hidden])');

    // Opening parent mode a moment later still takes the passcode.
    await settings();
    await tap('[data-act="parent-mode"]');
    await p.waitForSelector('#confirm[open] #passcode');
    await tap('#confirm [data-act="close-confirm"]');
    assert.equal(await bar(), false);

    // Saving a quiz result is hers to do, and a grown-up approves it right there. Fixing it later is parent mode's.
    await openWonder();
    await tap('#shelf-box [data-act="status"][data-status="finished"]');
    await p.waitForSelector('#shelf-box #earned-input');
    assert.match(clean(await p.innerText('#shelf-box .quiz > p.hint')), / Saving it asks for the grown-up passcode\.$/);
    await p.fill('#earned-input', '4');
    await tap('#shelf-box form[data-form="quiz"] button[type="submit"]');
    await p.waitForSelector('#confirm[open] #passcode');
    await arm();
    await typeCode('2468');
    await says('Quiz result saved: 4 points!');
    await p.waitForFunction(() => !document.querySelector('#shelf-box form[data-form="quiz"]'));
    assert.equal(clean(await p.innerText('#shelf-box .quiz > p.hint')), 'Something wrong? A grown-up can change it in parent mode.');
    assert.equal(await bar(), false);
    await closeSheet();

    // In parent mode the clock's Pause, +15 and Stop sit right in its strip, as on a grown-up's phone: one tap each.
    assert.ok(await has('#screen-timer [data-act="timer-open"]'), 'before, her strip opens a box');
    await openParent();
    await p.waitForSelector('#screen-timer [data-act="timer-pause"]');
    assert.ok(await has('#screen-timer [data-act="timer-stop"]'));
    assert.equal(await has('#screen-timer [data-act="timer-open"]'), false);
    await arm();
    await tap('#screen-timer [data-act="timer-pause"]');
    await says('Screen time paused.');
    await p.waitForSelector('#screen-timer [data-act="timer-resume"]');
    await arm();
    await tap('#screen-timer [data-act="timer-resume"]');
    await says('Screen time is going again');
    await p.waitForSelector('#screen-timer [data-act="timer-pause"]');
    assert.equal(await bar(), true, 'no passcode asked, and parent mode stays on');

    // In parent mode the same page has the fix. The iPad going to sleep ends parent mode, quietly, and the page goes back.
    await openWonder();
    assert.equal(await controls(), 'clear-quiz');
    await arm();
    await asleep();
    assert.equal(await bar(), false);
    assert.ok(await has('#shelf-box form[data-form="quiz"]'), 'nothing is drawn while it sleeps or closes');
    await awake();
    await p.waitForFunction(() => !document.querySelector('#shelf-box form[data-form="quiz"]'));
    await p.waitForSelector('#screen-timer [data-act="timer-open"]', { state: 'attached' });
    await p.waitForTimeout(300);
    assert.equal(clean(await p.$eval('#toast', e => e.textContent)), '', 'nothing to say to a sleeping iPad');
    await closeSheet();

    // Five minutes without a tap end it; every tap starts the five minutes again.
    await openParent();
    await p.clock.setFixedTime(at(4));
    await progress();
    await p.clock.setFixedTime(at(8));
    assert.equal(await parentOn(), true, 'the taps at 12:04 keep it on until 12:09');
    assert.equal(await bar(), true);
    await arm();
    await p.clock.setFixedTime(at(9.5));
    await p.waitForSelector('#parent-bar[hidden]', { state: 'attached', timeout: 15000 });
    await says('Parent mode is off.');
    assert.equal(await controls(), 'minutes-given');

    // A grown-up change tapped just after it ran out, before the screen caught up, doesn't go through.
    await openParent();
    await tap('.set-group[data-group="rewards"] > summary');
    const paid = await paidNow();
    await arm();
    await p.evaluate(() => {
      const real = Date.now;
      Date.now = () => real.call(Date) + 6 * 60000;   // six minutes later, before parent mode's own check comes round
      try { document.querySelector('[data-act="paid-plus"]').click(); } finally { Date.now = real; }
    });
    await says('Parent mode ended after 5 minutes without a tap. Open it again in Settings to keep going.');
    assert.equal(await paidNow(), paid);
    assert.equal(await bar(), false);
    assert.ok(await has('[data-act="parent-mode"]'));

    // A box the grown-up left open in parent mode closes when it ends, so she can't finish it herself.
    await openParent();
    await progress();
    await tap('.screen-card [data-act="minutes-given"]');
    await p.waitForSelector('#confirm[open] [data-act="minutes-give"][data-min="30"]');
    await arm();
    await tap('#confirm [data-act="minutes-give"][data-min="30"]');
    await says('30 minutes of screen time cashed in.');   // Progress is drawn again first, so the next tap finds the new button
    await tap('.screen-card [data-act="minutes-given"]');
    await p.waitForSelector('#confirm[open] [data-act="minutes-give"]');
    assert.deepEqual(await cashChoices(), ['15 minutes', '*All 30', 'Cancel'], 'All is the highlighted choice once it’s 30 minutes or less');
    await sleepWake();
    await p.waitForFunction(() => !document.getElementById('confirm').open);
    assert.equal(await bar(), false);

    // The bar and the clock together stay in one strip at the top, in the dark too.
    await openParent();
    await progress();
    await p.emulateMedia({ colorScheme: 'dark' });
    await p.evaluate(() => window.scrollTo(0, 600));
    await p.waitForTimeout(200);
    const strip = await p.evaluate(() => ['#parent-bar', '#screen-timer'].map(s => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }));
    assert.equal(strip[0][0], 0, 'the bar at the top');
    assert.equal(strip[1][0], strip[0][1], 'the clock right under it, not over it');
    await shot('parent-bar-dark');
    await p.emulateMedia({ colorScheme: 'light' });
    await p.evaluate(() => window.scrollTo(0, 0));

    // Turning the passcode off (in parent mode) puts the controls back on her screens, as before.
    await settings();
    await tap('.set-group[data-group="rewards"] > summary');
    await tap('[data-act="remove-code"]');
    await p.waitForSelector('#confirm[open] [data-act="confirm-ok"]');
    await arm();
    await tap('#confirm [data-act="confirm-ok"]');
    await says('The passcode is off.');
    assert.equal(await bar(), false);
    assert.ok(await has('#reward-on'));
    await progress();
    assert.equal(await controls(), 'minutes-given piano-add piano-undo reward-given');

    assert.deepEqual(errors, []);
    console.log('Parent mode: the grown-up controls wait in parent mode on her iPad, what she asks for asks right there, and it ends with Done, 5 idle minutes or sleep.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => {
  const at = (e.stack || '').split('\n').find(l => l.includes('parent-mode.cjs'));
  console.error('FAILED ' + (e.message || e) + (at ? ' ' + at.replace(/^.*\//, '').replace(/\)$/, '') : ''));
  process.exit(1);
});
