/* Today, on a grown-up's phone: Book Dude opens there and the tab bar swaps Settings for Today; it shows her bank and
 * the clock, what she did today (from her things in the family account and from the usage record her devices send),
 * and what's waiting; its jobs (piano, a deposit, cashing in, the AR report) work from it and redraw it, not Progress;
 * the gear opens Settings; it says so when the account can't be reached; and her own device never shows Today.
 * The family account's API is played by this test, with her things and her usage record made up below.
 *
 *   Run:  node tests/browser/today.cjs
 *   SHOTS=<folder> also saves pictures of Today, light and dark, for a grown-up to look over.
 *
 * Needs Playwright 1.56.1 and its Chromium, like clickthrough.cjs. */
const fs = require('fs');
const http = require('http');
const path = require('path');
const assert = require('assert');
const { chromium, devices } = require('playwright');

const DOCS = path.join(__dirname, '..', '..', 'docs');
const SUPA = require(path.join(__dirname, '..', '..', 'supabase', 'project.json')).url;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2' };
function serve() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const rel = decodeURIComponent(url.pathname).replace(/^\/book-dude-next\//, '');
    const file = path.join(DOCS, rel === '' || rel.endsWith('/') ? rel + 'index.html' : rel);
    if (!url.pathname.startsWith('/book-dude-next/') || !file.startsWith(DOCS + path.sep)) { res.writeHead(404); res.end(); return; }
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

// Saturday afternoon in Millcreek: cash-in is open, and her piano week is done.
const NOW = new Date('2026-11-28T15:00:00-07:00');
const DAY = '2026-11-28';
const KID = '7c9e6679-7425-40de-944b-e07fc1f90ae7', DAD = '9b2e4f7a-1c3d-4e5f-8a6b-7c8d9e0f1a2b', PAD = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const at = hm => new Date(DAY + 'T' + hm + ':00-07:00').toISOString();

// Her things in the account: four finished books worth 20 points (Hatchet today, with its AR quiz), Wonder started
// today, 10 points in the jar and 10 spent on 30 minutes of screen time, 90 minutes of piano this week, and four
// spelling words today.
const rec = (id, o) => ({ kind: 'record', id, data: Object.assign({ id }, o), client_at: at('14:00'), deleted: false });
const set = (id, v) => ({ kind: 'setting', id, data: { v }, client_at: at('14:00'), deleted: false });
const ITEMS = [
  rec('hatchet--gary-paulsen', { status: 'finished', startedDate: '2026-11-10', finishedDate: DAY, quizScore: 90, earnedPoints: 5, quizDate: DAY }),
  rec('charlotte-s-web--e-b-white', { status: 'finished', finishedDate: '2026-11-01', quizScore: 100, earnedPoints: 3, quizDate: '2026-11-01' }),
  rec('matilda--roald-dahl', { status: 'finished', finishedDate: '2026-10-20', quizScore: 80, earnedPoints: 4, quizDate: '2026-10-20' }),
  rec('the-true-confessions-of-charlotte-doyle--avi', { status: 'finished', finishedDate: '2026-10-02', quizScore: 90, earnedPoints: 8, quizDate: '2026-10-02' }),
  rec('wonder--r-j-palacio', { status: 'reading', startedDate: DAY, progress: 12 }),
  set('reward', { on: true, every: 10, perPoint: 1, where: 'your Greenlight account', paid: 0, screen: true, minutes: 30, bonus: 0, toJar: 1, toMinutes: 1, given: 0, since: '2026-10-01' }),
  set('piano', { '2026-11-23': 2, '2026-11-25': 2, '2026-11-27': 2 }),
  set('spelling', { earned: { owl: { lv: 'one', d: DAY }, cat: { lv: 'one', d: DAY }, frog: { lv: 'one', d: DAY }, moon: { lv: 'one', d: DAY } } }),
  set('readerName', 'The Dude'),   // what she calls herself on her iPad; Today uses the name in her account
  set('storySeen', true)
].map((row, i) => Object.assign(row, { rev: i + 1 }));

// What her iPad sent today: opening the app, 10 minutes on Explore, the pages of Hatchet and Charlotte's Web, a search,
// 15 minutes of COBOL with a test, and a last tap at 2:52.
const EVENTS = [
  { kind: 'open', name: 'app', at: at('14:05'), data: { device: 'ipad', installed: true, account: 'reader' } },
  { kind: 'screen', name: 'tab:explore', at: at('14:05'), data: { seconds: 600, scrolled: 0.5 } },
  { kind: 'activity', name: 'book', at: at('14:20'), data: { phase: 'end', seconds: 300, book: 'hatchet--gary-paulsen' } },
  { kind: 'activity', name: 'book', at: at('14:21'), data: { phase: 'end', seconds: 60, book: 'charlotte-s-web--e-b-white' } },
  { kind: 'search', name: 'explore', at: at('14:22'), data: { words: 'dragons', results: 12 } },
  { kind: 'activity', name: 'quiz', at: at('14:38'), data: { phase: 'end', seconds: 240, right: 4, outOf: 5, passed: true } },
  { kind: 'activity', name: 'cobol', at: at('14:40'), data: { phase: 'end', seconds: 900 } },
  { kind: 'tap', name: 'tab-progress', at: at('14:52'), data: { screen: 'tab:explore' } }
];

// The family account's API, played: her things, her usage record, who is signed in, and saves that always work.
function handle(method, url, who, net) {
  const u = new URL(url);
  if (u.pathname === '/rest/v1/rpc/me') {
    const kid = { id: KID, name: 'Maddy', username: 'maddy' };
    return who === 'dad' ? { schema: 2, user: DAD, grownup: { name: 'Adam', admin: true }, family: { id: 'f', name: 'Home' }, kid: null, kids: [kid] }
      : { schema: 2, user: PAD, grownup: null, family: { id: 'f', name: 'Home' }, kid, kids: [kid] };
  }
  if (u.pathname === '/rest/v1/items' && method === 'GET') {
    const after = Number((u.searchParams.get('rev') || 'gt.0').replace(/^gt\./, ''));
    return ITEMS.filter(r => r.rev > after);
  }
  if (u.pathname === '/rest/v1/items' || u.pathname.startsWith('/rest/v1/rpc/')) return { ok: true };
  if (u.pathname === '/rest/v1/usage_events' && method === 'GET') {
    if (net.usage === 'down') return 500;
    assert.equal(u.searchParams.get('kid_id'), 'eq.' + KID);
    assert.equal(u.searchParams.get('grownup_id'), 'is.null', 'only her own devices’ events');
    const kinds = (u.searchParams.get('kind') || '').replace(/^in\.\(|\)$/g, '').split(',').filter(Boolean);
    const since = (u.searchParams.get('at') || '').replace(/^gte\./, '');
    let list = EVENTS.filter(e => (!kinds.length || kinds.includes(e.kind)) && (!since || e.at >= since));
    if (u.searchParams.get('order') === 'at.desc') list = list.slice().reverse();
    return list.slice(Number(u.searchParams.get('offset') || 0)).slice(0, Number(u.searchParams.get('limit') || 1000));
  }
  return 404;
}

(async () => {
  const server = await serve();
  const BASE = 'http://127.0.0.1:' + server.address().port + '/book-dude-next/';
  const browser = await chromium.launch();
  const errors = [];
  try {
    // A device signed in to the family account: Dad's phone, or her iPad.
    const device = async (who, opts) => {
      const ctx = await browser.newContext(Object.assign({ ...devices[who === 'dad' ? 'iPhone 13' : 'iPad (gen 7)'], timezoneId: 'America/Denver', serviceWorkers: 'block' }, opts));
      const net = { usage: 'up', calls: [] };
      await ctx.route(SUPA + '/**', route => {
        const req = route.request();
        const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        net.calls.push(req.method() + ' ' + new URL(req.url()).pathname);
        const out = handle(req.method(), req.url(), who, net);
        const status = typeof out === 'number' ? out : req.method() === 'POST' && /\/items$/.test(new URL(req.url()).pathname) ? 201 : 200;
        return route.fulfill({ status, headers: cors, contentType: 'application/json', body: typeof out === 'number' ? '{"message":"no"}' : JSON.stringify(out) });
      });
      const account = who === 'dad'
        ? { session: { access: 'a-dad', refresh: 'r-dad', expires: NOW.getTime() + 10 * 3600e3, user: DAD }, role: 'grownup', kid: KID,
          me: { schema: 2, user: DAD, grownup: { name: 'Adam', admin: true }, kid: null, kids: [{ id: KID, name: 'Maddy', username: 'maddy' }] } }
        : { session: { access: 'a-pad', refresh: 'r-pad', expires: NOW.getTime() + 10 * 3600e3, user: PAD }, role: 'reader', kid: KID,
          me: { schema: 2, user: PAD, grownup: null, kid: { id: KID, name: 'Maddy', username: 'maddy' }, kids: [] } };
      await ctx.addInitScript(([key, value]) => { if (!localStorage.getItem(key)) localStorage.setItem(key, value); },
        ['reading-room:ui:/book-dude-next/:account', JSON.stringify(account)]);
      const p = await ctx.newPage();
      p.on('pageerror', e => errors.push(who + ': ' + e.message));
      await p.clock.setFixedTime(NOW);
      return { ctx, p, net };
    };
    const text = async (p, sel) => clean(await p.textContent(sel));
    const tabs = p => p.$$eval('.tab', list => list.map(t => (t.hidden ? '' : t.dataset.tab + (t.getAttribute('aria-current') === 'page' ? '*' : ''))).filter(Boolean).join(' '));
    // A card's whole text, found by its heading's id.
    const cardOf = (p, id) => p.$eval('#' + id, h => h.closest('section').innerText.replace(/\s+/g, ' ').trim());
    const says = async (p, t) => {
      await p.waitForFunction(x => { const el = document.querySelector('#toast'); return el.classList.contains('show') && el.textContent.replace(/\s+/g, ' ').trim().startsWith(x); }, t, { timeout: 8000 });
    };
    const shot = async (p, name) => { if (process.env.SHOTS) { await sleep(300); await p.screenshot({ path: path.join(process.env.SHOTS, name + '.png') }); } };

    /* ---- Dad's phone opens on Today ---- */
    const dad = await device('dad');
    const p = dad.p;
    await p.goto(BASE);
    await p.waitForSelector('.today-head', { timeout: 15000 });
    await p.waitForFunction(() => /last used/.test(document.querySelector('#today-seen').textContent), null, { timeout: 8000 });
    assert.equal(await tabs(p), 'today* explore shelves progress cobol games', 'Today first, and Settings is off the bar');
    assert.equal(await text(p, '#today-seen'), 'Sat, Nov 28 · Maddy’s iPad, last used 8 min ago');

    // Screen time: the same 30 minutes Progress shows, and cash-in is open.
    assert.equal(await cardOf(p, 'today-screen'), 'SCREEN TIME Cash-in is open 30 minutes in her bank Cash in');
    // What she did: from her things (Hatchet finished with its quiz, four spelling words, Wonder started) and from her
    // iPad's record (COBOL, a book's page, her search, and 10 minutes in Book Dude in all). Hatchet's page isn't said twice.
    assert.equal(await cardOf(p, 'today-did'), 'WHAT SHE DID 10 min in Book Dude Finished Hatchet AR quiz: Hatchet +5 pts Spelling BB: 4 new words Started Wonder ' +
      'COBOL, 1 test 15 min Looked at Charlotte\'s Web Searched for “dragons”');
    assert.equal(await cardOf(p, 'today-wait'), 'WAITING FOR YOU Piano today Not checked off yet · 90 of 90 this week +15 min ' +
      '$10 to deposit Book money, for her Greenlight account Deposited AR points this quarter 12 of 62.5 so far Match');
    assert.ok(dad.net.calls.includes('GET /rest/v1/usage_events'), 'Today asks for her usage record');
    await shot(p, 'today-light');

    // Piano from Today: no passcode on a grown-up's phone, and Today redraws, not Progress.
    await p.click('[data-act="piano-add"]');
    await says(p, 'Piano done for the week!');
    assert.equal(await tabs(p), 'today* explore shelves progress cobol games');
    assert.match(await cardOf(p, 'today-wait'), /Piano today 15 min · 105 of 90 this week \+15 min/);

    // The deposit: the same box as on Progress, and the line goes once it's marked.
    await p.click('[data-act="reward-given"]');
    await p.waitForSelector('#confirm[open]');
    assert.match(await text(p, '#confirm'), /Mark \$10 as deposited\?/);
    await p.click('#confirm [data-act="confirm-ok"]');
    await says(p, '$10 deposited!');
    assert.doesNotMatch(await cardOf(p, 'today-wait'), /to deposit/);
    assert.ok(await p.$('.today-head'), 'still on Today');

    // Cashing in 15 of her 30 minutes starts the clock; Today says so and her bank shows 15.
    await p.click('[data-act="minutes-given"]');
    await p.waitForSelector('#confirm[open] [data-act="minutes-give"]');
    await p.click('#confirm [data-act="minutes-give"][data-min="15"]');
    await says(p, '15 minutes of screen time cashed in.');
    assert.equal(await cardOf(p, 'today-screen'), 'SCREEN TIME Clock running 15 minutes in her bank 15 min left, until 3:15 PM Cash in');
    assert.ok(await p.$('#screen-timer:not([hidden])'), 'the clock line shows at the top too');

    // The AR report opens the same box as on Progress.
    await p.click('[data-act="ar-match"]');
    await p.waitForSelector('#confirm[open] form[data-form="ar-match"]');
    await p.click('#confirm [data-act="close-confirm"]');

    // The gear opens Settings; the Today tab comes back to Today.
    await p.click('.today-head [data-act="tab"][data-tab="more"]');
    await p.waitForSelector('#account-panel');
    assert.equal(await tabs(p), 'today explore shelves progress cobol games', 'Settings shows with no tab lit');
    await p.click('.tab[data-tab="today"]');
    await p.waitForSelector('.today-head');
    // An address still opens its tab, and Progress tells the same story.
    await p.goto(BASE + '#progress');
    await p.waitForSelector('.screen-card');
    assert.match(clean(await p.$eval('.screen-card', e => e.innerText)), /^screen time 15 minutes waiting/i);
    assert.equal(await tabs(p), 'today explore shelves progress* cobol games');
    await p.goto(BASE + '#today');
    await p.waitForSelector('.today-head');

    // Dark, for the pictures.
    if (process.env.SHOTS) {
      await p.emulateMedia({ colorScheme: 'dark' });
      await shot(p, 'today-dark');
      await p.emulateMedia({ colorScheme: 'light' });
    }

    /* ---- When the account can't be reached, Today still shows what this phone has ---- */
    const off = await device('dad');
    off.net.usage = 'down';
    await off.p.goto(BASE);
    await off.p.waitForSelector('.today-head', { timeout: 15000 });
    await off.p.waitForFunction(() => /Can’t reach/.test(document.querySelector('#today-seen').textContent), null, { timeout: 8000 });
    assert.equal(await text(off.p, '#today-seen'), 'Sat, Nov 28 · Can’t reach the family account right now');
    assert.equal(await cardOf(off.p, 'today-did'), 'WHAT SHE DID Finished Hatchet AR quiz: Hatchet +5 pts Spelling BB: 4 new words Started Wonder');

    /* ---- Her iPad never shows Today ---- */
    const pad = await device('pad');
    await pad.p.goto(BASE + '#today');
    await pad.p.waitForSelector('.view-head', { timeout: 15000 });
    await sleep(300);
    assert.equal(await pad.p.$('.today-head'), null);
    assert.equal(await tabs(pad.p), 'explore* shelves progress cobol games more', 'her tabs, as before');
    assert.ok(!pad.net.calls.includes('GET /rest/v1/usage_events'), 'her iPad never asks for the usage record');

    assert.deepEqual(errors, []);
    console.log('Today: all checks passed.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
