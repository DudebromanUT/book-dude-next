/* Today, on a grown-up's phone: Book Dude opens there and the tab bar swaps Settings for Today; it shows her bank and
 * the clock, what she did today and when (from her things in the family account and from the usage record her devices
 * send), and what's waiting; its jobs (piano, a deposit, cashing in, the AR report) work from it and redraw it, not Progress;
 * gifts of minutes and money go out with who they're from and a note for the grown-ups, and a money gift can be taken
 * back; stopping a clock with gift minutes sends only her own back to her bank; the gear opens Settings; it says so
 * when the account can't be reached; and her own device never shows Today, but shows her gifts: who the clock's gift
 * minutes are from, Bobby Joe telling her about each gift once, and money gifts in his ledger.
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
const until = async (test, what, ms = 8000) => {
  for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) if (await test()) return;
  throw new Error('Waited too long for ' + what);
};
const clean = s => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();

// Saturday afternoon in Millcreek: cash-in is open, and her piano week is done.
const NOW = new Date('2026-11-28T15:00:00-07:00');
const DAY = '2026-11-28';
const KID = '7c9e6679-7425-40de-944b-e07fc1f90ae7', DAD = '9b2e4f7a-1c3d-4e5f-8a6b-7c8d9e0f1a2b', PAD = '3f2504e0-4f89-41d3-9a0c-0305e82c3301';
const at = hm => new Date(DAY + 'T' + hm + ':00-07:00').toISOString();

// Her things in the account: four finished books worth 20 points (Hatchet today, with its AR quiz), Wonder started
// today, 10 points in the jar and 10 spent on 30 minutes of screen time, 90 minutes of piano this week, and four
// spelling words today. Hatchet has the times it was finished and its quiz came in; Wonder was started on a copy of the app
// from before times were kept, so it has none.
const rec = (id, o) => ({ kind: 'record', id, data: Object.assign({ id }, o), client_at: at('14:00'), deleted: false });
const REWARD = { on: true, every: 10, perPoint: 1, where: 'your Greenlight account', paid: 0, screen: true, minutes: 30, bonus: 0, toJar: 1, toMinutes: 1, given: 0, since: '2026-10-01' };
const set = (id, v) => ({ kind: 'setting', id, data: { v }, client_at: at('14:00'), deleted: false });
const ITEMS = [
  rec('hatchet--gary-paulsen', { status: 'finished', startedDate: '2026-11-10', finishedDate: DAY, finishedAt: at('10:15'), quizScore: 90, earnedPoints: 5, quizDate: DAY, quizAt: at('12:10') }),
  rec('charlotte-s-web--e-b-white', { status: 'finished', finishedDate: '2026-11-01', quizScore: 100, earnedPoints: 3, quizDate: '2026-11-01' }),
  rec('matilda--roald-dahl', { status: 'finished', finishedDate: '2026-10-20', quizScore: 80, earnedPoints: 4, quizDate: '2026-10-20' }),
  rec('the-true-confessions-of-charlotte-doyle--avi', { status: 'finished', finishedDate: '2026-10-02', quizScore: 90, earnedPoints: 8, quizDate: '2026-10-02' }),
  rec('wonder--r-j-palacio', { status: 'reading', startedDate: DAY, progress: 12 }),
  set('reward', REWARD),
  set('piano', { '2026-11-23': 2, '2026-11-25': 2, '2026-11-27': 2 }),
  set('spelling', { earned: { owl: { lv: 'one', d: DAY }, cat: { lv: 'one', d: DAY }, frog: { lv: 'one', d: DAY }, moon: { lv: 'one', d: DAY } } }),
  set('readerName', 'The Dude'),   // what she calls herself on her iPad; Today uses the name in her account
  set('storySeen', true)
].map((row, i) => Object.assign(row, { rev: i + 1 }));

// What her iPad sent today: a round of Spelling BB, opening the app, 10 minutes on Explore, the pages of Hatchet and
// Charlotte's Web, two searches, 15 minutes of COBOL with a test, and a last tap at 2:52.
const EVENTS = [
  { kind: 'activity', name: 'game:spelling-bee', at: at('13:30'), data: { phase: 'start' } },
  { kind: 'activity', name: 'game:spelling-bee', at: at('13:42'), data: { phase: 'end', seconds: 720 } },
  { kind: 'open', name: 'app', at: at('14:05'), data: { device: 'ipad', installed: true, account: 'reader' } },
  { kind: 'screen', name: 'tab:explore', at: at('14:05'), data: { seconds: 600, scrolled: 0.5 } },
  { kind: 'activity', name: 'book', at: at('14:20'), data: { phase: 'end', seconds: 300, book: 'hatchet--gary-paulsen' } },
  { kind: 'activity', name: 'book', at: at('14:21'), data: { phase: 'end', seconds: 60, book: 'charlotte-s-web--e-b-white' } },
  { kind: 'search', name: 'explore', at: at('14:22'), data: { words: 'dragons', results: 12 } },
  { kind: 'search', name: 'explore', at: at('14:24'), data: { words: 'wolves', results: 5 } },
  { kind: 'activity', name: 'quiz', at: at('14:38'), data: { phase: 'end', seconds: 240, right: 4, outOf: 5, passed: true } },
  { kind: 'activity', name: 'cobol', at: at('14:40'), data: { phase: 'end', seconds: 900 } },
  { kind: 'tap', name: 'tab-progress', at: at('14:52'), data: { screen: 'tab:explore' } }
];

// What her iPad has besides: a gift of 30 minutes from Dad two minutes ago, on the clock now, and $5 from Mom earlier,
// with the reason Mom chose to show her; and the grown-up passcode, 2468, set from a grown-up's phone.
const HERS = [
  Object.assign(set('reward', Object.assign({}, REWARD, { code: require(path.join(__dirname, '..', '..', 'docs', 'core.js')).codeHash('2468') })), { client_at: at('14:30') }),
  set('gifts', [{ id: 'gift0001', at: at('14:58'), from: 'Dad', minutes: 30, dollars: 0 },
    { id: 'gift0002', at: at('14:40'), from: 'Mom', minutes: 0, dollars: 5, say: 'Helped carry the groceries' }]),
  set('timer', { id: 'gift0001', minutes: 30, gift: 30, start: NOW.getTime() - 2 * 60000, used: 0, stopped: false, at: at('14:58') })
].map((row, i) => Object.assign(row, { rev: ITEMS.length + i + 1 }));

// What her account gets later in the day (near the end of this test): the newest copy of each thing.
const LATER = [];

// The grown-ups' notes on her gifts, as the account's gift_notes table keeps them.
const NOTES = [];

// The family account's API, played: her things, her usage record, the gift notes, who is signed in, and saves that
// always work (each saved row is kept in net.saved, to see what went up).
function handle(method, url, who, net, body) {
  const u = new URL(url);
  if (u.pathname === '/rest/v1/rpc/me') {
    const kid = { id: KID, name: 'Maddy', username: 'maddy' };
    return who === 'dad' ? { schema: 2, user: DAD, grownup: { name: 'Adam', admin: true }, family: { id: 'f', name: 'Home' }, kid: null, kids: [kid] }
      : { schema: 2, user: PAD, grownup: null, family: { id: 'f', name: 'Home' }, kid, kids: [kid] };
  }
  if (u.pathname === '/rest/v1/items' && method === 'GET') {
    const after = Number((u.searchParams.get('rev') || 'gt.0').replace(/^gt\./, ''));
    return (who === 'pad' ? ITEMS.concat(HERS) : ITEMS.filter(r => !LATER.some(l => l.id === r.id)).concat(LATER)).filter(r => r.rev > after);
  }
  if (u.pathname === '/rest/v1/items' && method === 'POST') { for (const row of [].concat(JSON.parse(body || '[]'))) net.saved.push(row); return { ok: true }; }
  if (u.pathname.startsWith('/rest/v1/rpc/')) return { ok: true };
  if (u.pathname === '/rest/v1/gift_notes') {
    assert.equal(who, 'dad', 'only a grown-up asks for gift notes');
    if (method === 'GET') return NOTES.filter(n => 'eq.' + n.kid_id === u.searchParams.get('kid_id')).map(n => ({ gift_id: n.gift_id, note: n.note, grownup_id: n.grownup_id }));
    if (method === 'POST') { const b = JSON.parse(body); NOTES.push(Object.assign({ grownup_id: DAD }, b)); return 201; }
  }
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
      const net = { usage: 'up', calls: [], saved: [] };
      await ctx.route(SUPA + '/**', route => {
        const req = route.request();
        const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' };
        if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
        net.calls.push(req.method() + ' ' + new URL(req.url()).pathname);
        const out = handle(req.method(), req.url(), who, net, req.postData());
        const status = typeof out === 'number' ? out : req.method() === 'POST' && /\/items$/.test(new URL(req.url()).pathname) ? 201 : 200;
        if (status === 201 && typeof out === 'number') return route.fulfill({ status, headers: cors, body: '' });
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
    assert.equal(await tabs(p), 'today* explore shelves progress games', 'Today first, and Settings is off the bar');
    assert.equal(await text(p, '#today-seen'), 'Sat, Nov 28 · Maddy’s iPad, last used 8 min ago');

    // Screen time: the same 30 minutes Progress shows, and cash-in is open. Piano is in the same card, so the two jobs a
    // grown-up does most (piano and the clock) are on the first screen, with nothing to scroll.
    assert.equal(await cardOf(p, 'today-screen'), 'SCREEN TIME Cash-in is open 30 minutes in her bank Cash in Gift 30 Gift 60 ' +
      'Piano today Not checked off yet · 90 of 90 this week +15 min');
    assert.ok(await p.$eval('.today-piano [data-act="piano-add"]', b => b.getBoundingClientRect().bottom <= window.innerHeight), 'piano without scrolling');
    // What she did: the day, and each thing with its time, newest first. From her things (Hatchet finished with its quiz,
    // four spelling words, Wonder started) and from her iPad's record (COBOL, a book's page, her searches, and 10 minutes in
    // Book Dude in all). Hatchet's page isn't said twice. A quiz says when it was added, two searches when the last one was,
    // and Wonder, with no time kept, goes last with none.
    assert.equal(await cardOf(p, 'today-did'), 'WHAT SHE DID Sat, Nov 28 10 min in Book Dude COBOL, 1 test 2:40 PM 15 min ' +
      'Searched for “dragons” and “wolves” Last at 2:24 PM Looked at Charlotte\'s Web 2:21 PM Spelling BB: 4 new words 1:42 PM ' +
      'AR quiz: Hatchet Added 12:10 PM +5 pts Finished Hatchet 10:15 AM Started Wonder');
    assert.equal(await cardOf(p, 'today-wait'), 'WAITING FOR YOU $10 to deposit Book money, for her Greenlight account Deposited AR points this quarter 12 of 62.5 so far Match');
    assert.ok(dad.net.calls.includes('GET /rest/v1/usage_events'), 'Today asks for her usage record');
    await shot(p, 'today-light');

    // Piano from Today: no passcode on a grown-up's phone, and Today redraws, not Progress.
    await p.click('.today-piano [data-act="piano-add"]');
    await says(p, 'Piano done for the week!');
    assert.equal(await tabs(p), 'today* explore shelves progress games');
    assert.match(await cardOf(p, 'today-screen'), /Piano today 15 min · 105 of 90 this week \+15 min$/);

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
    assert.equal(await cardOf(p, 'today-screen'), 'SCREEN TIME Clock running 15 minutes in her bank 15 min left, until 3:15 PM Cash in Gift 30 Gift 60 ' +
      'Piano today 15 min · 105 of 90 this week +15 min');
    assert.ok(await p.$('#screen-timer:not([hidden])'), 'the clock line shows at the top too');

    // The AR report opens the same box as on Progress.
    await p.click('[data-act="ar-match"]');
    await p.waitForSelector('#confirm[open] form[data-form="ar-match"]');
    await p.click('#confirm [data-act="close-confirm"]');

    /* ---- Settings on a grown-up's phone: setup only ---- */
    // The gear opens Settings: six groups, shut, each with one plain sentence. Her name, color and pets, meeting the
    // crew, and the old minutes stepper aren't here.
    await p.click('.today-head [data-act="tab"][data-tab="more"]');
    await p.waitForSelector('.set-group');
    assert.equal(await tabs(p), 'today explore shelves progress games', 'Settings shows with no tab lit');
    const groups = () => p.$$eval('.set-group', ds => ds.map(d => (d.open ? 'open ' : 'shut ') + d.querySelector('summary').innerText.replace(/\s+/g, ' ').trim()));
    assert.deepEqual(await groups(), [
      'shut Rewards How her points turn into book money and screen time, and the grown-up passcode.',
      'shut School Her quiz results from school: the email link and her AR report total.',
      'shut Alerts A phone alert when the screen-time clock starts, changes and runs out.',
      'shut Family and this device Who’s signed in, backups, and how this phone is doing.',
      'shut Recent changes Who changed which setting, and what it was before and after.',
      'shut How she uses it Where her time goes, what she starts first, where she gets stuck, and your jobs.']);
    // Recent changes, before the family account records them (supabase/006_change_log.sql not run yet): it says how to start.
    await p.click('.set-group[data-group="changes"] > summary');
    await p.waitForFunction(() => /Not recording yet/.test(document.querySelector('#changes-state') ? document.querySelector('#changes-state').textContent : ''));
    assert.match(clean(await p.textContent('#changes-state')), /an admin runs supabase\/006_change_log\.sql once in the Supabase SQL Editor/);
    await p.click('.set-group[data-group="changes"] > summary');
    assert.equal(await p.$$eval('#reader-name, [data-act="accent"], #pets-on, [data-act="story"], [data-act="given-plus"]', l => l.length), 0);
    const inGroup = sel => p.$eval(sel, e => e.closest('.set-group').dataset.group);
    assert.deepEqual([await inGroup('#school-link'), await inGroup('#school-on'), await inGroup('#alerts-panel'), await inGroup('#account-panel'), await inGroup('#restore-file')],
      ['school', 'school', 'alerts', 'family', 'family']);
    await shot(p, 'settings-light');
    // Rewards: Correct her bank, for mistakes, in place of the minutes stepper. A tap takes 15 minutes out (the group
    // stays open through the redraw, and the account hears), an empty bank can't go lower, and a tap puts them back.
    await p.click('.set-group[data-group="rewards"] > summary');
    assert.match(clean(await p.$eval('.set-group[data-group="rewards"] .set-body', e => e.innerText)),
      /Correct her bank − 15 \+ 30 minutes earned · 15 cashed in · 15 in her bank\. For fixing a mistake, like minutes she used without the clock: each tap moves 15 minutes\./);
    const given = () => dad.net.saved.filter(r => r.kind === 'setting' && r.id === 'reward').map(r => r.data.v.given).pop();
    await p.click('[data-act="bank-minus"]');
    await p.waitForFunction(() => document.querySelector('#screen-bank').textContent === '0');
    assert.deepEqual((await groups()).map(g => g.split(' ')[0]), ['open', 'shut', 'shut', 'shut', 'shut', 'shut']);
    assert.ok(await p.$('[data-act="bank-minus"][disabled]'), 'an empty bank can’t go lower');
    await until(async () => given() === 30, 'the bank fix in the account');
    await p.click('[data-act="bank-plus"]');
    await p.waitForFunction(() => document.querySelector('#screen-bank').textContent === '15');
    await until(async () => given() === 15, 'and back again');
    // The passcode is for her devices: set here, it says this phone never asks, and there's no Lock now.
    await p.click('.set-group[data-group="rewards"] [data-act="set-code"]');
    await p.fill('#new-code', '2468'); await p.fill('#new-code-again', '2468');
    await p.click('#confirm form[data-form="new-code"] button[type="submit"]');
    await says(p, 'Passcode saved. On her devices, the grown-up controls are in parent mode now.');
    assert.match(clean(await p.$eval('.set-group[data-group="rewards"] .set-body', e => e.innerText)), /On her devices the grown-up controls wait in parent mode .* A device signed in as a grown-up, like this one, never asks, and a new passcode set here reaches her devices by itself\./);
    assert.ok(!(await p.$('[data-act="lock-now"]')), 'no Lock now on a grown-up’s phone');
    // Family: who's signed in, and whose books this phone is showing.
    await p.click('.set-group[data-group="family"] > summary');
    assert.match(clean(await p.$eval('#account-panel', e => e.innerText)), /^Family account Signed in as Adam, a grown-up in Home\. This device is showing Maddy’s books\./);
    // The Today tab comes back to Today.
    await p.click('.tab[data-tab="today"]');
    await p.waitForSelector('.today-head');
    // An address still opens its tab, and Progress tells the same story.
    await p.goto(BASE + '#progress');
    await p.waitForSelector('.screen-card');
    assert.match(clean(await p.$eval('.screen-card', e => e.innerText)), /^screen time 15 minutes waiting/i);
    assert.equal(await tabs(p), 'today explore shelves progress* games');
    await p.goto(BASE + '#today');
    await p.waitForSelector('.today-head');
    assert.equal(await cardOf(p, 'today-gifts'), 'GIFTS THIS WEEK Give a gift Minutes or money, with a note for you two Give…');

    /* ---- Gifts ---- */
    // Gift 30, from the screen-time card: who it's from is asked for, then the note goes to the grown-ups' table only.
    await p.click('.today-buttons [data-act="gift-open"][data-kind="30"]');
    await p.waitForSelector('#confirm[open] form[data-form="gift"]');
    assert.equal(await p.$eval('#confirm input[name="kind"]:checked', e => e.value), '30');
    assert.equal(await p.$('#confirm input[name="from"]:checked'), null, 'the first time, nobody is picked');
    assert.equal(await p.isVisible('#gift-dollars'), false, 'no amount for minutes');
    await p.click('#confirm button[type="submit"]');
    assert.equal(await text(p, '#gift-error'), 'Who is it from?');
    await p.check('#confirm input[name="from"][value="Dad"]');
    await p.fill('#gift-note', 'Read to Maple without being asked');
    await p.click('#confirm button[type="submit"]');
    await says(p, '30 minutes from Dad, on the clock now.');
    assert.equal(await cardOf(p, 'today-screen'), 'SCREEN TIME Clock running 15 minutes in her bank 45 min left, until 3:45 PM Cash in Gift 30 Gift 60 ' +
      'Piano today 15 min · 105 of 90 this week +15 min', 'her bank stays at 15: the gift came on top');
    assert.match(await text(p, '#timer-sub'), /until 3:45 PM · a gift from Dad/);
    await p.waitForFunction(() => /Read to Maple/.test(document.querySelector('#today-gifts').closest('section').innerText), null, { timeout: 8000 });
    assert.equal(await cardOf(p, 'today-gifts'), 'GIFTS THIS WEEK 30 min 30 min from Dad, today “Read to Maple without being asked” Give a gift Minutes or money, with a note for you two Give…');
    await until(() => NOTES.length === 1, 'the note in the grown-ups’ table');
    assert.deepEqual(NOTES.map(n => [n.kid_id, n.note, n.grownup_id]), [[KID, 'Read to Maple without being asked', DAD]]);
    const sent = () => { const g = dad.net.saved.filter(r => r.kind === 'setting' && r.id === 'gifts').pop(); return g ? g.data.v : []; };
    await until(() => sent().length === 1, 'the gift in her things');
    assert.deepEqual(Object.keys(sent()[0]).sort(), ['at', 'by', 'dollars', 'from', 'id', 'minutes'], 'no note and no reason in her things');
    assert.deepEqual([sent()[0].from, sent()[0].minutes, sent()[0].by], ['Dad', 30, DAD]);
    const clock = dad.net.saved.filter(r => r.kind === 'setting' && r.id === 'timer').pop().data.v;
    assert.deepEqual([clock.minutes, clock.gift], [45, 30]);

    // Money, a minute later, from Give…: this phone remembers Dad, Mom gives $5, and she gets to see why.
    await p.clock.setFixedTime(new Date(NOW.getTime() + 60000));
    await p.click('.today-lines [data-act="gift-open"]');
    await p.waitForSelector('#confirm[open] form[data-form="gift"]');
    assert.equal(await p.$eval('#confirm input[name="from"]:checked', e => e.value), 'Dad', 'this phone remembers who it usually is');
    await p.check('#confirm input[name="kind"][value="money"]');
    assert.equal(await p.isVisible('#gift-dollars'), true);
    await p.fill('#gift-dollars', 'lots');
    await p.check('#confirm input[name="from"][value="Mom"]');
    await p.click('#confirm button[type="submit"]');
    assert.equal(await text(p, '#gift-error'), 'How much money? Up to $1,000.');
    await p.fill('#gift-dollars', '$5');
    await p.check('#gift-share');
    await p.click('#confirm button[type="submit"]');
    assert.equal(await text(p, '#gift-error'), 'Write why, to show her.');
    await p.fill('#gift-note', 'Helped carry the groceries');
    await shot(p, 'gift-box');
    await p.click('#confirm button[type="submit"]');
    await says(p, '$5 from Mom, in Bobby Joe’s ledger.');
    await p.waitForFunction(() => /groceries/.test(document.querySelector('#today-gifts').closest('section').innerText), null, { timeout: 8000 });
    assert.equal(await cardOf(p, 'today-gifts'), 'GIFTS THIS WEEK 30 min and $5 $5 from Mom, today “Helped carry the groceries” · she sees why Undo ' +
      '30 min from Dad, today “Read to Maple without being asked” Give a gift Minutes or money, with a note for you two Give…');
    await until(() => sent().length === 2, 'the money gift in her things');
    assert.deepEqual([sent()[0].from, sent()[0].dollars, sent()[0].say], ['Mom', 5, 'Helped carry the groceries'], 'the reason she may see');
    await shot(p, 'today-gifts');

    // Mom changes her mind: the money gift is taken back, and goes from the card.
    await p.click('[data-act="gift-undo"]');
    await p.waitForSelector('#confirm[open]');
    assert.match(clean(await p.$eval('#confirm', e => e.innerText)), /Take back this gift\? \$5 from Mom\. Maddy won’t see it any more/);
    await p.click('#confirm [data-act="confirm-ok"]');
    await says(p, 'Taken back.');
    assert.doesNotMatch(await cardOf(p, 'today-gifts'), /\$5 from Mom/);
    await until(() => sent().some(g => g.dollars === 5 && g.undone), 'taken back in her things');

    // Stopping the clock a minute in: the gift minutes went first, so all 15 of hers go back to her bank, and the 29 gift
    // minutes left end with it.
    await p.click('#screen-timer [data-act="timer-stop"]');
    await p.waitForSelector('#confirm[open]');
    assert.match(clean(await p.$eval('#confirm', e => e.innerText)),
      /The 15 minutes of hers not used yet go back to her bank for later\. The 29 gift minutes not used end with the clock\./);
    await p.click('#confirm [data-act="confirm-ok"]');
    await says(p, 'Stopped. 15 minutes went back to her bank. The 29 gift minutes not used ended with it.');
    assert.match(await cardOf(p, 'today-screen'), /^SCREEN TIME Cash-in is open 30 minutes in her bank/);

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
    assert.equal(await cardOf(off.p, 'today-did'), 'WHAT SHE DID Sat, Nov 28 AR quiz: Hatchet Added 12:10 PM +5 pts Finished Hatchet 10:15 AM ' +
      'Spelling BB: 4 new words Started Wonder');

    /* ---- Her iPad never shows Today ---- */
    const pad = await device('pad');
    await pad.p.goto(BASE + '#today');
    await pad.p.waitForSelector('.view-head', { timeout: 15000 });
    await sleep(300);
    assert.equal(await pad.p.$('.today-head'), null);
    assert.equal(await tabs(pad.p), 'explore* shelves progress games', 'her four tabs');
    assert.ok(!pad.net.calls.includes('GET /rest/v1/usage_events'), 'her iPad never asks for the usage record');
    // Her gifts: the clock's gift minutes say who they're from, and Bobby Joe tells her about each gift once, newest first.
    await pad.p.waitForSelector('#timer-sub');
    assert.equal(await text(pad.p, '#timer-sub'), 'until 3:28 PM · a gift from Dad');
    const ps = async () => clean(await pad.p.$eval('.bubble .ps', e => e.innerText).catch(() => ''));
    assert.match(await ps(), /^P\.S\. from Bobby Joe: (Dad gave you 30 minutes of screen time!|A gift from Dad: 30 minutes of screen time\.)/);
    assert.doesNotMatch(await ps(), /says it’s for/, 'Dad shared no reason');
    await pad.p.reload(); await pad.p.waitForSelector('.view-head');
    assert.match(await ps(), /^P\.S\. from Bobby Joe: (Mom gave you \$5!|A gift from Mom: \$5\.).* Mom says it’s for this: “Helped carry the groceries”$/);
    await pad.p.reload(); await pad.p.waitForSelector('.view-head');
    assert.doesNotMatch(await ps(), /gave you|A gift from/, 'each gift is told once');
    await pad.p.click('.tab[data-tab="progress"]');
    await pad.p.waitForSelector('.jar-gifts');
    assert.equal(await text(pad.p, '.jar-gifts'), 'Gifts in the ledger: $5 from Mom (Nov 28, 2026)');
    await shot(pad.p, 'her-gifts');
    assert.ok(!pad.net.calls.some(c => c.endsWith('/gift_notes')), 'her iPad never asks for the gift notes');
    // The passcode reached her iPad: no grown-up controls on her screens, Cash in asks for it right there, and a
    // forgotten one is changed from a grown-up's phone. Signed in as a reader, her iPad can't reset it.
    assert.equal(await pad.p.$('#piano [data-act="piano-add"]'), null);
    assert.equal(await pad.p.$('[data-act="reward-given"]'), null);
    await pad.p.$eval('.screen-card [data-act="minutes-given"]', e => e.click());
    await pad.p.waitForSelector('#confirm[open] #passcode');
    await pad.p.$eval('#confirm [data-act="forgot-code"]', e => e.click());
    await pad.p.waitForFunction(() => /^Forgot the passcode\?/.test(document.getElementById('confirm-title').textContent));
    assert.equal(clean(await pad.p.innerText('#confirm')), 'Forgot the passcode? A grown-up can set a new one from their own phone, signed in to Book Dude as a grown-up: ' +
      'Settings, then Rewards, then Change passcode. The new one reaches this device by itself. OK');
    assert.equal(await pad.p.$('#confirm [data-act="confirm-ok"]'), null, 'no reset here');
    await pad.p.$eval('#confirm [data-act="close-confirm"]', e => e.click());
    await pad.p.click('.tab[data-tab="explore"]');
    await pad.p.click('.view-head [data-act="tab"][data-tab="more"]');   // Settings: the gear at the top of Explore
    await pad.p.waitForSelector('[data-act="parent-mode"]');
    assert.equal(await pad.p.$('#reward-on'), null);

    // FIG counts against her clock (Dec 3): on her iPad, with her clock running, its card says until when and Play is
    // the button to press; Dad's phone opens it as always, with nothing in the link.
    await pad.p.click('.tab[data-tab="games"]');
    await pad.p.waitForSelector('#game-fig');
    assert.match(await text(pad.p, '#game-fig p.hint:not(.fig-top)'), /Counts on your screen-time clock, which runs until \d+:\d\d [AP]M\.$/);
    assert.ok(await pad.p.$('#game-fig .btn.primary[data-act="play-elsewhere"]'));
    await p.click('.tab[data-tab="games"]');
    await p.waitForSelector('#game-fig');
    assert.equal(await text(p, '#game-fig p.hint:not(.fig-top)'), 'Opens on its own page, with its own family leaderboard.');
    await p.route('https://dudebromanut.github.io/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>FIG</title>FIG' }));
    await Promise.all([p.waitForURL('https://dudebromanut.github.io/FIG/'), p.click('#game-fig .btn.primary[data-act="play-elsewhere"]')]);

    /* ---- When she did it, from her iPad to a grown-up's phone ---- */
    // At 3:00 she tries the shelf buttons on Wonder. A start or a finish she takes back the same day leaves no date behind;
    // pausing a book doesn't take its start back. She really finishes it at 3:05 and gives it five stars at 3:10, and the
    // time that goes to the account is when she finished: not the mistaken tap, not when she last touched the book.
    const sentBook = () => pad.net.saved.filter(r => r.kind === 'record' && r.id === 'wonder--r-j-palacio').pop();
    const tapShelf = async (button, status = button) => {
      await pad.p.click('#shelf-box [data-act="status"][data-status="' + button + '"]');
      await until(() => sentBook() && sentBook().data.status === status, 'Wonder in the account, ' + (status || 'on no shelf'));
      const d = sentBook().data;
      return [d.startedDate, d.startedAt || '', d.finishedDate, d.finishedAt || ''];
    };
    await pad.p.click('.tab[data-tab="shelves"]');
    await pad.p.click('#main [data-act="open"][data-id="wonder--r-j-palacio"]');
    assert.deepEqual(await tapShelf('reading', ''), ['', '', '', ''], 'Reading, taken back');
    assert.deepEqual(await tapShelf('finished'), ['', '', DAY, at('15:00')], 'Finished, by mistake');
    assert.deepEqual(await tapShelf('reading'), [DAY, at('15:00'), '', ''], 'and back to Reading');
    assert.deepEqual(await tapShelf('paused'), [DAY, at('15:00'), '', ''], 'a paused book was still started');
    await pad.p.clock.setFixedTime(new Date(NOW.getTime() + 5 * 60000));
    assert.deepEqual(await tapShelf('finished'), [DAY, at('15:00'), DAY, at('15:05')], 'finished');
    await pad.p.clock.setFixedTime(new Date(NOW.getTime() + 10 * 60000));
    await pad.p.click('#shelf-box [data-act="rate"][data-n="5"]');
    await until(() => sentBook().data.rating === 5, 'her five stars in the account');
    assert.deepEqual([sentBook().data.finishedAt, sentBook().data.updatedAt], [at('15:05'), at('15:10')]);
    // With points a grown-up gave for Matilda, a passed test, and Charlotte's Web finished by its quiz, from the school
    // email: "Given" and "Added" go before a time that isn't when she did it.
    LATER.push(Object.assign({}, sentBook(), { rev: 101 }),
      Object.assign(rec('matilda--roald-dahl', { status: 'finished', finishedDate: '2026-10-20', quizScore: 80, earnedPoints: 4, quizDate: '2026-10-20', homePoints: 3, homeDate: DAY, homeAt: at('14:55') }), { rev: 102 }),
      Object.assign(rec('exam:cold-war-part-6', { earnedPoints: 4, quizScore: 93, quizDate: DAY, quizAt: at('14:38') }), { rev: 103 }),
      Object.assign(rec('charlotte-s-web--e-b-white', { status: 'finished', finishedDate: DAY, finishedAt: at('11:40'), quizScore: 100, earnedPoints: 3, quizDate: DAY, quizAt: at('11:40') }), { rev: 104 }));
    const later = await device('dad');
    await later.p.clock.setFixedTime(new Date(NOW.getTime() + 20 * 60000));
    await later.p.goto(BASE);
    await later.p.waitForFunction(() => /COBOL/.test((document.querySelector('#today-did') || document.body).closest('section, body').innerText), null, { timeout: 15000 });
    assert.equal(await cardOf(later.p, 'today-did'), 'WHAT SHE DID Sat, Nov 28 10 min in Book Dude Finished Wonder 3:05 PM Home points: Matilda Given 2:55 PM +3 pts ' +
      'COBOL, 1 test 2:40 PM 15 min Book Dude’s test on The Cold War, Part VI: The Wall and the Missiles 2:38 PM +4 pts ' +
      'Searched for “dragons” and “wolves” Last at 2:24 PM Spelling BB: 4 new words 1:42 PM AR quiz: Hatchet Added 12:10 PM +5 pts ' +
      'Finished Charlotte\'s Web Added 11:40 AM AR quiz: Charlotte\'s Web Added 11:40 AM +3 pts Finished Hatchet 10:15 AM');
    await shot(later.p, 'today-times');

    assert.deepEqual(errors, []);
    console.log('Today: all checks passed.');
  } finally {
    await browser.close();
    server.close();
  }
})().catch(e => { console.error(e); process.exit(1); });
