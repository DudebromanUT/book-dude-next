/* Big games (BIG_GAMES in scripts/build.py): saved for offline on their own, untouched by app updates, never half-updated. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), { createHash } = require('node:crypto');
const DOCS = path.join(__dirname, '..', 'docs');
const SOURCE = fs.readFileSync(path.join(DOCS, 'sw.js'), 'utf8');
const SCOPE = 'https://example.github.io/book-dude-next/', PAGE = 'games/fly/';
const hash = text => createHash('sha256').update(text).digest('hex');

// The shipped worker with a made-up game in it: `files` is { name: text }.
function build(files, app = 'one') {
  const game = { version: hash(JSON.stringify(files)).slice(0, 12), bytes: 1, files: Object.fromEntries(Object.entries(files).map(([n, t]) => [PAGE + n, hash(t)])) };
  return SOURCE.replace(/const GAMES = .*;/, () => 'const GAMES = ' + JSON.stringify({ fly: game }) + ';').replace(/const VERSION = .*;/, 'const VERSION = "' + app + '";')
    .replace(/const (COVERS|PICTURES) = .*;/g, 'const $1 = [];');
}
function worker(files, { app, site = files, stores = new Map(), online = true } = {}) {
  const handlers = {}, messages = [], fetched = [], key = r => (typeof r === 'string' ? r : r.url);
  const caches = {
    open: async name => {
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return { addAll: async rs => rs.forEach(r => store.set(r.url, new Response('app'))), match: async r => { const hit = store.get(key(r)); return hit && hit.clone(); },
        put: async (r, response) => { store.set(key(r), response); }, keys: async () => [...store.keys()].map(url => ({ url })), delete: async r => store.delete(key(r)) };
    },
    keys: async () => [...stores.keys()], delete: async name => stores.delete(name)
  };
  const net = { online, site };
  const fetch = async r => {
    const name = key(r).split('?')[0].slice((SCOPE + PAGE).length);
    fetched.push(name);
    if (!net.online) throw new TypeError('offline');
    return name in net.site ? new Response(net.site[name]) : new Response('', { status: 404 });
  };
  const self = { registration: { scope: SCOPE }, clients: { claim: async () => {}, matchAll: async () => [{ postMessage: m => messages.push({ ...m }) }] }, skipWaiting() {}, addEventListener: (n, f) => { handlers[n] = f; } };
  vm.runInNewContext(build(files, app), { self, caches, URL, Request, Response, fetch, crypto, Uint8Array });
  const send = async (name, data) => { let p; handlers[name]({ data, waitUntil: q => { p = q; } }); await p; };
  const get = async (name, mode = 'no-cors') => { let p; handlers.fetch({ request: { url: SCOPE + PAGE + name, method: 'GET', mode }, respondWith: q => { p = q; } }); return (await p).text(); };
  return { stores, messages, fetched, net, send, get, save: () => send('message', { type: 'GAME', id: 'fly' }), last: () => messages.filter(m => m.type === 'game').pop() };
}
const ONE = { 'index.html': 'page 1', 'js/main.js': 'code 1', 'lib/three.js': 'library' };
const TWO = { 'index.html': 'page 1', 'js/main.js': 'code 2', 'lib/three.js': 'library' };

test('the build keeps big games out of the app download and lists every file of theirs', () => {
  const assets = JSON.parse(SOURCE.match(/const ASSETS = (\[.*?\]);/)[1]), games = JSON.parse(SOURCE.match(/const GAMES = (.*);/)[1]);
  assert.deepEqual(Object.keys(games), ['sr-71']);
  assert.ok(!assets.some(a => a.startsWith('games/sr-71/')));
  assert.ok(assets.includes('games/millcreek-trail/game.js') && assets.includes('games/arcade.js'));
  assert.ok('games/sr-71/index.html' in games['sr-71'].files);
});

test('installing the app downloads none of it; asking saves it all, and it then opens with no internet', async () => {
  const w = worker(ONE);
  await w.send('install'); await w.send('message', 'COVERS');
  assert.deepEqual(w.fetched, []);
  assert.equal(w.last().ready, false);
  await w.save();
  assert.equal(w.fetched.length, 3);
  assert.equal(w.last().ready, true);
  w.net.online = false;
  assert.equal(await w.get('', 'navigate'), 'page 1');
  assert.equal(await w.get('js/main.js'), 'code 1');
});

test('an app update keeps the game and downloads nothing of it', async () => {
  const a = worker(ONE);
  await a.save();
  const b = worker(ONE, { app: 'two', stores: a.stores });
  await b.send('install'); await b.send('activate'); await b.send('message', 'COVERS'); await b.save();
  assert.deepEqual(b.fetched, []);
  assert.equal(await b.get('lib/three.js'), 'library');
});

test('a new version of the game downloads only what changed, and clears the old copy', async () => {
  const a = worker(ONE);
  await a.save();
  const b = worker(TWO, { app: 'two', stores: a.stores });
  await b.send('activate'); await b.send('message', 'COVERS');
  assert.deepEqual(b.fetched, ['js/main.js']);
  assert.equal(await b.get('js/main.js'), 'code 2');
  assert.equal([...b.stores.keys()].filter(k => k.startsWith('book-dude-game:')).length, 1);
});

test('until a new version is all there, the old one keeps playing, whole', async () => {
  const a = worker(ONE);
  await a.save();
  // The site still hands out the old code just after a release: it isn't taken for the new one.
  const b = worker(TWO, { app: 'two', stores: a.stores, site: ONE });
  await b.send('activate'); await b.save();
  assert.deepEqual([b.last().ready, b.last().failed], [true, true]);
  assert.equal(await b.get('js/main.js'), 'code 1');
  b.net.site = TWO;
  await b.save();
  assert.equal(await b.get('js/main.js'), 'code 2');
});

test('a first save that is cut off says so, and the next try finishes it', async () => {
  const w = worker(ONE, { site: { 'index.html': 'page 1' } });
  await w.save();
  assert.deepEqual([w.last().ready, w.last().failed], [false, true]);
  w.net.site = ONE; w.fetched.length = 0;
  await w.save();
  assert.equal(w.last().ready, true);
  assert.ok(!w.fetched.includes('index.html'), 'what was saved is not downloaded again');
});

test('a game that waits for a test names an article that has one', () => {
  const games = fs.readFileSync(path.join(DOCS, 'app', 'games.js'), 'utf8'), library = fs.readFileSync(path.join(DOCS, 'app', 'library.js'), 'utf8');
  const after = [...games.matchAll(/after: '([^']+)'/g)].map(m => m[1]);
  assert.equal(after.length, 1);
  for (const id of after) {
    const at = library.indexOf('id: "' + id + '"');
    assert.ok(at > 0, id + ' is not in library.js');
    assert.ok(library.slice(at, library.indexOf('\n    id: "', at + 1) >>> 0).includes('test: {'), id + ' has no test');
  }
});
