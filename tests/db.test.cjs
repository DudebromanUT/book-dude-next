/* The database rules (supabase/001_foundation.sql and the scripts after it), run on a scratch Postgres with Supabase's own parts played by
 * tests/db/supabase-stub.sql. Each check asks the database the way the website would: not signed in, signed in as a
 * grown-up, or as a device signed in as a reader. The point of the file: one family can never see or change another's.
 *
 *   Run:  BOOKDUDE_TEST_DB=postgres://postgres:postgres@127.0.0.1:5432/postgres node --test tests/db.test.cjs
 *
 * The address is a superuser on a throwaway Postgres (never the real project). Without it, the checks are skipped. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { spawnSync } = require('node:child_process');

const BASE = process.env.BOOKDUDE_TEST_DB;
const MIGRATION = path.join(__dirname, '..', 'supabase', '001_foundation.sql');
const SCORES = path.join(__dirname, '..', 'supabase', '002_scores.sql');
const BUTTON = path.join(__dirname, '..', 'supabase', '003_timer_button.sql');
const USAGE = path.join(__dirname, '..', 'supabase', '004_usage.sql');
const NOTES = path.join(__dirname, '..', 'supabase', '005_gift_notes.sql');
const CHANGES = path.join(__dirname, '..', 'supabase', '006_change_log.sql');
const RELAY = path.join(__dirname, '..', 'supabase', '007_alert_relay.sql');
const STUB = path.join(__dirname, 'db', 'supabase-stub.sql');
const DB = 'bookdude_test_' + process.pid;

const urlFor = db => { const u = new URL(BASE); u.pathname = '/' + db; return u.href; };
function psql(db, args, input) {
  const r = spawnSync('psql', [urlFor(db), '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1'].concat(args), { input, encoding: 'utf8' });
  return { ok: r.status === 0, out: (r.stdout || '').trim(), err: (r.stderr || '').trim() };
}
const lit = s => "'" + String(s).replace(/'/g, "''") + "'";
// Who is asking: 'owner' (the SQL Editor), 'auth' (Supabase's sign-up service), 'anon' (not signed in), or a user id.
function as(who) {
  if (who === 'owner') return '';
  if (who === 'auth') return 'set local role supabase_auth_admin;';
  if (who === 'anon') return 'set local role anon; set local request.jwt.claims = \'{"role":"anon"}\';';
  return 'set local role authenticated; set local request.jwt.claims = ' + lit(JSON.stringify({ sub: who, role: 'authenticated' })) + ';';
}
const run = (who, sql) => psql(DB, ['-f', '-'], 'begin;\n' + as(who) + '\n' + sql + ';\ncommit;');
function get(who, expr) { const r = run(who, 'select to_jsonb((' + expr + '))'); assert.ok(r.ok, r.err); return JSON.parse(r.out); }
function rows(who, query) { const r = run(who, 'select coalesce(jsonb_agg(t), \'[]\'::jsonb) from (' + query + ') t'); assert.ok(r.ok, r.err); return JSON.parse(r.out); }
function changed(who, dml) { const r = run(who, 'with x as (' + dml + ' returning 1) select count(*) from x'); assert.ok(r.ok, r.err); return Number(r.out); }
function refused(who, sql, pattern) { const r = run(who, sql); assert.ok(!r.ok, 'should have been refused: ' + sql); assert.match(r.err, pattern); }

// Signing up the way Supabase does it: the sign-up service adds the account, with the invite code among its details.
function signup(email, invite, name) {
  const r = run('auth', 'insert into auth.users (email, raw_user_meta_data) values (' + lit(email) + ', ' + lit(JSON.stringify({ invite, name })) + '::jsonb) returning id');
  return r.ok ? { id: r.out } : { error: r.err };
}
// A device's nameless sign-in, before a reader signs in on it.
function device() { const r = run('auth', 'insert into auth.users (is_anonymous) values (true) returning id'); assert.ok(r.ok, r.err); return r.out; }
const ownerInvite = (family, cobol) => get('owner', 'bookdude.owner_invite(' + lit(family) + ', ' + !!cobol + ')');
const rpc = (who, call) => get(who, 'public.' + call);
const item = (kid, kind, id, data, at) => 'insert into public.items (kid_id, kind, id, data, client_at) values (' +
  [lit(kid), lit(kind), lit(id), lit(JSON.stringify(data)) + '::jsonb', lit(at)].join(', ') + ')';
const upsert = (kid, kind, id, data, at) => item(kid, kind, id, data, at) +
  ' on conflict (kid_id, kind, id) do update set data = excluded.data, client_at = excluded.client_at, deleted = excluded.deleted';

// The cast: two families. Home is the owner's (Ann and Ben are admins; readers Mia and Max). Cousins has Cal and reader Zoe.
const P = {};

if (!BASE) {
  test('database rules: skipped, no scratch Postgres (set BOOKDUDE_TEST_DB to run them)', { skip: true }, () => {});
} else {
  test.before(() => {
    const admin = (sql) => { const r = psql('postgres', ['-c', sql]); assert.ok(r.ok, r.err); };
    admin('drop database if exists ' + DB);
    admin('create database ' + DB);
    let r = psql(DB, ['-f', STUB]); assert.ok(r.ok, r.err);
    r = psql(DB, ['-f', MIGRATION]); assert.ok(r.ok, r.err);
    r = psql(DB, ['-f', SCORES]); assert.ok(r.ok, r.err);
    r = psql(DB, ['-f', BUTTON]); assert.ok(r.ok, r.err);
    r = psql(DB, ['-f', USAGE]); assert.ok(r.ok, r.err);
    r = psql(DB, ['-f', NOTES]); assert.ok(r.ok, r.err);
    r = psql(DB, ['-f', CHANGES]); assert.ok(r.ok, r.err);
    r = psql(DB, ['-f', RELAY]); assert.ok(r.ok, r.err);
  });
  test.after(() => { psql('postgres', ['-c', 'drop database if exists ' + DB + ' with (force)']); });

  test('the script can be run again without changing or losing anything', () => {
    assert.equal(changed('owner', 'insert into public.families (name) values (\'Keep me\')'), 1);
    for (const file of [MIGRATION, SCORES, BUTTON, USAGE, NOTES, CHANGES, RELAY]) { const r = psql(DB, ['-f', file]); assert.ok(r.ok, r.err); }
    assert.equal(rows('owner', 'select name from public.families').length, 1);
    assert.equal(changed('owner', 'delete from public.families'), 1);
  });

  test('not signed in: the daily check-in works, and nothing else does', () => {
    assert.deepEqual(rpc('anon', 'ping()'), { ok: true, schema: 2 });
    assert.equal(rpc('anon', 'invite_ok(\'AAAAA-BBBBB\')'), false);
    for (const t of ['families', 'grownups', 'kids', 'kid_devices', 'items']) refused('anon', 'select * from public.' + t, /permission denied/);
    for (const f of ['me()', 'kid_sign_in(\'mia\', \'x\')', 'kid_sign_out()', 'create_kid(\'a\', \'bbb\', \'cccccc\')', 'create_invite()']) {
      refused('anon', 'select public.' + f, /permission denied for function/);
    }
    refused('anon', 'select * from bookdude.invites', /permission denied/);
    refused('anon', 'select bookdude.owner_invite(\'x\')', /permission denied/);
  });

  test('nothing is open by accident: exactly these functions and tables can be reached, and no others', () => {
    const can = (role, what) => rows('owner', what === 'functions'
      ? 'select p.proname as name from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in (\'public\', \'bookdude\') and has_function_privilege(' + lit(role) + ', p.oid, \'execute\') order by 1'
      : 'select c.relname || \':\' || string_agg(x.priv, \',\' order by x.priv) as name from pg_class c join pg_namespace n on n.oid = c.relnamespace cross join (values (\'SELECT\'), (\'INSERT\'), (\'UPDATE\'), (\'DELETE\'), (\'TRUNCATE\')) x(priv) ' +
        'where n.nspname in (\'public\', \'bookdude\') and c.relkind in (\'r\', \'S\', \'v\') and has_table_privilege(' + lit(role) + ', c.oid, x.priv) group by c.relname order by 1').map(r => r.name);
    assert.deepEqual(can('anon', 'functions'), ['alert_check', 'invite_ok', 'ping', 'send_alerts', 'timer_button']);
    assert.deepEqual(can('anon', 'tables'), []);
    assert.deepEqual(can('authenticated', 'functions'), ['alert_check', 'create_invite', 'create_kid', 'grownup_family', 'invite_ok', 'is_admin', 'kid_sign_in', 'kid_sign_out',
      'me', 'my_family', 'my_kids', 'ping', 'reset_grownup', 'save_scores', 'save_usage', 'scoreboard', 'send_alerts', 'set_kid_password', 'sign_out_kid', 'timer_button']);
    assert.deepEqual(can('authenticated', 'tables'), ['families:SELECT', 'gift_notes:DELETE,SELECT', 'grownups:SELECT', 'items:INSERT,SELECT,UPDATE', 'kid_devices:SELECT', 'kids:SELECT', 'setting_changes:SELECT', 'usage_events:SELECT']);
    // Gift notes: a new note names only the reader, the gift and its words, and a change can only change the words.
    const cols = priv => rows('owner', 'select a.attname as name from pg_attribute a where a.attrelid = \'public.gift_notes\'::regclass and a.attnum > 0 and not a.attisdropped ' +
      'and has_column_privilege(\'authenticated\', a.attrelid, a.attnum, ' + lit(priv) + ') order by a.attnum').map(r => r.name);
    assert.deepEqual(cols('INSERT'), ['kid_id', 'gift_id', 'note']);
    assert.deepEqual(cols('UPDATE'), ['note']);
    assert.deepEqual(rows('owner', 'select 1 from pg_attribute a where a.attrelid = \'public.gift_notes\'::regclass and a.attnum > 0 and (has_column_privilege(\'anon\', a.attrelid, a.attnum, \'SELECT\') or has_column_privilege(\'anon\', a.attrelid, a.attnum, \'INSERT\'))'), []);
    // Every table has its rules switched on, and every function that runs with the owner's rights pins where it looks things up.
    assert.deepEqual(rows('owner', 'select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname in (\'public\', \'bookdude\') and c.relkind = \'r\' and not c.relrowsecurity'), []);
    assert.deepEqual(rows('owner', 'select p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname in (\'public\', \'bookdude\') and p.prosecdef and not coalesce(p.proconfig, \'{}\') @> array[\'search_path=""\']'), []);
  });

  test('signing up needs a valid invite code: none, a wrong one, a used one and an expired one are all refused', () => {
    assert.match(signup('stranger@example.com', undefined, 'S').error, /a valid invite code is needed/);
    assert.match(signup('stranger@example.com', 'AAAAA-BBBBB', 'S').error, /a valid invite code is needed/);
    assert.equal(rows('owner', 'select 1 from auth.users').length, 0, 'no account was made');

    const code = ownerInvite('Home', true);
    assert.match(code, /^[A-HJ-NP-Z2-9]{5}-[A-HJ-NP-Z2-9]{5}$/);
    assert.equal(rows('owner', 'select 1 from bookdude.invites where code_hash like ' + lit('%' + code.replace('-', '') + '%')).length, 0, 'only a fingerprint is kept');
    // Typed in small letters with spaces instead of the dash: still the same code.
    assert.equal(rpc('anon', 'invite_ok(' + lit(code) + ')'), true);
    P.ann = signup('ann@example.com', ' ' + code.toLowerCase().replace('-', ' '), '  Ann  ').id;
    assert.ok(P.ann, 'the first grown-up is in');
    assert.match(signup('thief@example.com', code, 'T').error, /a valid invite code is needed/, 'a code works once');
    assert.equal(rpc('anon', 'invite_ok(' + lit(code) + ')'), false);

    const me = rpc(P.ann, 'me()');
    assert.deepEqual(me.grownup, { name: 'Ann', admin: true });
    assert.equal(me.family.name, 'Home');
    assert.equal(me.family.cobol, true);
    assert.deepEqual(me.kids, []);
    assert.equal(me.kid, null);
    P.home = me.family.id;

    const late = ownerInvite('Home');
    run('owner', 'update bookdude.invites set expires_at = now() - interval \'1 minute\' where used_at is null');
    assert.match(signup('late@example.com', late, 'L').error, /a valid invite code is needed/);
  });

  test('only an admin can invite; an invite joins a family or starts one, and other families never get admins', () => {
    // Ann invites Ben into her own family as a second admin.
    const forBen = rpc(P.ann, 'create_invite(admin => true)');
    assert.equal(forBen.ok, true);
    P.ben = signup('ben@example.com', forBen.code, 'Ben').id;
    assert.deepEqual(rpc(P.ben, 'me()').grownup, { name: 'Ben', admin: true });
    assert.equal(rpc(P.ben, 'me()').family.id, P.home);
    // The owner asking again for the same family name gets a code that joins it, not a second family.
    assert.equal(rows('owner', 'select 1 from public.families').length, 1);

    // Ben invites the cousins: a new family. Asking for admin there is ignored.
    const forCal = rpc(P.ben, 'create_invite(new_family => \'Cousins\', admin => true)');
    P.cal = signup('cal@example.com', forCal.code, 'Cal').id;
    const cal = rpc(P.cal, 'me()');
    assert.deepEqual(cal.grownup, { name: 'Cal', admin: false });
    assert.equal(cal.family.name, 'Cousins');
    assert.equal(cal.family.cobol, false, 'COBOL is never switched on by an invite from the website');
    P.cousins = cal.family.id;

    refused(P.cal, 'select public.create_invite()', /Only an admin can invite/);
    refused(device(), 'select public.create_invite()', /Only an admin can invite/);
    assert.deepEqual(rpc(P.ann, 'create_invite(family => \'' + P.home + '\', new_family => \'Both\')'), { ok: false, why: 'both' });
    assert.deepEqual(rpc(P.ann, 'create_invite(family => gen_random_uuid())'), { ok: false, why: 'family' });
    // An admin can invite a second grown-up into another family; they are not an admin.
    const forDee = rpc(P.ann, 'create_invite(family => \'' + P.cousins + '\', admin => true)');
    P.dee = signup('dee@example.com', forDee.code, 'Dee').id;
    assert.deepEqual(rpc(P.dee, 'me()').grownup, { name: 'Dee', admin: false });
    assert.equal(rpc(P.dee, 'me()').family.id, P.cousins);
  });

  test('a grown-up adds readers to their own family; usernames are unique everywhere and passwords have a minimum', () => {
    const mia = rpc(P.ann, 'create_kid(\' Mia \', \'Mia\', \'maple-123\')');
    assert.equal(mia.ok, true);
    assert.deepEqual([mia.kid.name, mia.kid.username], ['Mia', 'mia']);
    P.mia = mia.kid.id;
    P.max = rpc(P.ben, 'create_kid(\'Max\', \'max\', \'figcat-99\')').kid.id;
    assert.deepEqual(rpc(P.cal, 'create_kid(\'Zoe\', \'MIA\', \'tigger-55\')'), { ok: false, why: 'taken' });
    P.zoe = rpc(P.cal, 'create_kid(\'Zoe\', \'zoe\', \'tigger-55\')').kid.id;
    assert.deepEqual(rpc(P.ann, 'create_kid(\'\', \'kid\', \'secret1\')'), { ok: false, why: 'name' });
    assert.deepEqual(rpc(P.ann, 'create_kid(\'Kid\', \'a b\', \'secret1\')'), { ok: false, why: 'username' });
    assert.deepEqual(rpc(P.ann, 'create_kid(\'Kid\', \'kid\', \'12345\')'), { ok: false, why: 'password' });
    refused(device(), 'select public.create_kid(\'Kid\', \'kid\', \'secret1\')', /Only a grown-up can add a reader/);
    assert.deepEqual(rpc(P.ann, 'me()').kids.map(k => k.name), ['Mia', 'Max']);
    assert.deepEqual(rpc(P.cal, 'me()').kids.map(k => k.name), ['Zoe']);
    assert.equal(rows('owner', 'select 1 from bookdude.kid_secrets where pass_hash like \'%maple%\'').length, 0, 'passwords are kept as fingerprints');
  });

  test('a reader signs in on a device with her username and password, and then that device is hers', () => {
    P.miaPad = device();
    assert.equal(rpc(P.miaPad, 'me()').kid, null, 'a nameless device is nobody');
    assert.deepEqual(rpc(P.miaPad, 'kid_sign_in(\'mia\', \'wrong-one\')'), { ok: false, why: 'no' });
    assert.deepEqual(rpc(P.miaPad, 'kid_sign_in(\'nobody\', \'maple-123\')'), { ok: false, why: 'no' }, 'an unknown username looks the same');
    const inn = rpc(P.miaPad, 'kid_sign_in(\' Mia \', \'maple-123\')');
    assert.deepEqual(inn, { ok: true, kid: { id: P.mia, name: 'Mia', username: 'mia' } });
    const me = rpc(P.miaPad, 'me()');
    assert.equal(me.kid.id, P.mia);
    assert.equal(me.grownup, null);
    assert.deepEqual(me.kids.map(k => k.name), ['Mia'], 'she sees herself, not her brother');
    assert.equal(me.family.name, 'Home');
    // A grown-up's sign-in is not a reader's device.
    assert.deepEqual(rpc(P.ann, 'kid_sign_in(\'mia\', \'maple-123\')'), { ok: false, why: 'grownup' });
    P.zoePad = device();
    assert.equal(rpc(P.zoePad, 'kid_sign_in(\'zoe\', \'tigger-55\')').ok, true);
    P.maxPad = device();
    assert.equal(rpc(P.maxPad, 'kid_sign_in(\'max\', \'figcat-99\')').ok, true);
  });

  test('five wrong passwords lock the username for 15 minutes, the next five for 30; a grown-up\'s new password clears it', () => {
    const guesser = device();
    for (let i = 0; i < 4; i++) assert.deepEqual(rpc(guesser, 'kid_sign_in(\'max\', \'guess-' + i + '\')'), { ok: false, why: 'no' });
    assert.equal(rpc(guesser, 'kid_sign_in(\'max\', \'guess-4\')').why, 'no');
    const locked = rpc(guesser, 'kid_sign_in(\'max\', \'figcat-99\')');
    assert.equal(locked.why, 'locked', 'even the right password waits');
    let mins = (new Date(locked.until) - Date.now()) / 60000;
    assert.ok(mins > 13 && mins <= 15, 'about 15 minutes: ' + mins);
    // The device already signed in as Max is not affected.
    assert.equal(rpc(P.maxPad, 'me()').kid.id, P.max);
    // Time passes; five more wrong guesses double the wait.
    run('owner', 'update bookdude.kid_secrets set locked_until = now() - interval \'1 second\' where kid_id = ' + lit(P.max));
    for (let i = 0; i < 5; i++) rpc(guesser, 'kid_sign_in(\'max\', \'again-' + i + '\')');
    mins = (new Date(rpc(guesser, 'kid_sign_in(\'max\', \'figcat-99\')').until) - Date.now()) / 60000;
    assert.ok(mins > 28 && mins <= 30, 'about 30 minutes: ' + mins);
    // Only a grown-up in his family can set a new password. It clears the lock and signs his devices out.
    refused(P.cal, 'select public.set_kid_password(' + lit(P.max) + ', \'hacked-1\')', /Only a grown-up in her family/);
    refused(P.maxPad, 'select public.set_kid_password(' + lit(P.max) + ', \'hacked-1\')', /Only a grown-up in her family/);
    assert.deepEqual(rpc(P.ben, 'set_kid_password(' + lit(P.max) + ', \'short\')'), { ok: false, why: 'password' });
    assert.deepEqual(rpc(P.ben, 'set_kid_password(' + lit(P.max) + ', \'newfig-100\')'), { ok: true });
    assert.equal(rpc(P.maxPad, 'me()').kid, null, 'signed out everywhere');
    assert.equal(rpc(P.maxPad, 'kid_sign_in(\'max\', \'figcat-99\')').why, 'no', 'the old password is gone');
    assert.equal(rpc(P.maxPad, 'kid_sign_in(\'max\', \'newfig-100\')').ok, true);
  });

  test('items: a reader\'s device and her family\'s grown-ups can save and read them', () => {
    assert.equal(changed(P.miaPad, item(P.mia, 'record', 'hatchet--gary-paulsen', { status: 'finished', note: 'Secret note about Brian.' }, '2026-11-01T10:00:00Z')), 1);
    assert.equal(changed(P.ann, item(P.mia, 'setting', 'reward', { school: 37.3 }, '2026-11-01T10:00:00Z')), 1);
    assert.equal(changed(P.maxPad, item(P.max, 'record', 'frindle--andrew-clements', { status: 'reading' }, '2026-11-01T10:00:00Z')), 1);
    assert.equal(changed(P.zoePad, item(P.zoe, 'record', 'hatchet--gary-paulsen', { status: 'want' }, '2026-11-01T10:00:00Z')), 1);
    assert.equal(rows(P.miaPad, 'select id from public.items').length, 2, 'Mia\'s device: Mia\'s two');
    assert.equal(rows(P.ann, 'select id from public.items').length, 3, 'her mum: both of her kids');
    assert.equal(rows(P.ben, 'select id from public.items where kid_id = ' + lit(P.mia)).length, 2);
  });

  test('items: another family, a sibling\'s device, a nameless device and a signed-out visitor see none of them and can change none', () => {
    const nameless = device();
    for (const who of [P.cal, P.dee, P.zoePad, nameless]) {
      assert.deepEqual(rows(who, 'select * from public.items where kid_id = ' + lit(P.mia)), [], 'cannot read Mia\'s items');
      assert.deepEqual(rows(who, 'select * from public.items where data::text like \'%Secret note%\''), []);
      refused(who, item(P.mia, 'record', 'planted', { note: 'x' }, '2026-11-02T10:00:00Z'), /row-level security/);
      assert.equal(changed(who, 'update public.items set data = \'{"note":"defaced"}\', client_at = now() where kid_id = ' + lit(P.mia)), 0, 'cannot change them');
      refused(who, upsert(P.mia, 'record', 'hatchet--gary-paulsen', { note: 'defaced' }, '2026-11-03T10:00:00Z'), /row-level security/);
      refused(who, 'delete from public.items where kid_id = ' + lit(P.mia), /permission denied/);
      assert.deepEqual(rows(who, 'select * from public.kids where id = ' + lit(P.mia)), [], 'cannot see that she exists');
      assert.deepEqual(rows(who, 'select * from public.kid_devices where kid_id = ' + lit(P.mia)), []);
    }
    // A reader that doesn't exist is refused the same way, and the attempt leaves nothing behind.
    refused(nameless, item('00000000-0000-4000-8000-000000000000', 'record', 'planted', {}, '2026-11-02T10:00:00Z'), /row-level security/);
    assert.equal(get('owner', 'select bytes from bookdude.usage where kid_id = ' + lit(P.mia)), get('owner', 'select sum(octet_length(data::text)) from public.items where kid_id = ' + lit(P.mia)), 'refused saves were not counted');
    // Her brother's device: same family, still not his to read.
    assert.deepEqual(rows(P.maxPad, 'select * from public.items where kid_id = ' + lit(P.mia)), []);
    refused(P.maxPad, item(P.mia, 'record', 'planted', {}, '2026-11-02T10:00:00Z'), /row-level security/);
    // Nobody can move an item to another reader, or hand their own to someone else's.
    assert.equal(changed(P.zoePad, 'update public.items set kid_id = ' + lit(P.zoe) + ', client_at = now() where kid_id = ' + lit(P.mia)), 0);
    changed(P.zoePad, 'update public.items set kid_id = ' + lit(P.mia) + ', client_at = \'2026-11-04T10:00:00Z\' where kid_id = ' + lit(P.zoe));
    assert.equal(rows('owner', 'select 1 from public.items where kid_id = ' + lit(P.zoe)).length, 1, 'Zoe\'s item stayed Zoe\'s');
    assert.equal(rows('owner', 'select 1 from public.items where kid_id = ' + lit(P.mia)).length, 2);
    assert.equal(get('owner', 'select data ->> \'note\' from public.items where kid_id = ' + lit(P.mia) + ' and id = \'hatchet--gary-paulsen\''), 'Secret note about Brian.');
    refused('anon', 'select * from public.items', /permission denied/);
  });

  test('families, grown-ups, readers and devices can be read by their own family only, and never written from the website', () => {
    assert.deepEqual(rows(P.cal, 'select name from public.families'), [{ name: 'Cousins' }]);
    assert.deepEqual(rows(P.zoePad, 'select name from public.families'), [{ name: 'Cousins' }]);
    assert.deepEqual(rows(P.cal, 'select name from public.grownups order by name'), [{ name: 'Cal' }, { name: 'Dee' }]);
    assert.deepEqual(rows(P.zoePad, 'select name from public.grownups'), [], 'a reader\'s device doesn\'t list grown-ups');
    assert.deepEqual(rows(P.cal, 'select name from public.kids'), [{ name: 'Zoe' }]);
    // The admins run this Book Dude: they can see which families and grown-ups exist (not other families' readers or items).
    assert.deepEqual(rows(P.ann, 'select name from public.families order by name'), [{ name: 'Cousins' }, { name: 'Home' }]);
    assert.equal(rows(P.ann, 'select name from public.grownups').length, 4);
    assert.deepEqual(rows(P.ann, 'select name from public.kids order by name'), [{ name: 'Max' }, { name: 'Mia' }]);
    assert.deepEqual(rows(P.ann, 'select * from public.items where kid_id = ' + lit(P.zoe)), []);
    // Devices: a grown-up sees the devices of their own readers; a device sees only itself.
    assert.equal(rows(P.ann, 'select 1 from public.kid_devices').length, 2);
    assert.equal(rows(P.miaPad, 'select 1 from public.kid_devices').length, 1);
    assert.equal(rows(P.cal, 'select 1 from public.kid_devices').length, 1);
    for (const who of [P.ann, P.cal, P.miaPad]) {
      refused(who, 'insert into public.families (name) values (\'Mine now\')', /permission denied/);
      refused(who, 'update public.families set cobol = true', /permission denied/);
      refused(who, 'update public.grownups set is_admin = true', /permission denied/);
      refused(who, 'insert into public.grownups (user_id, family_id) values (' + lit(who) + ', ' + lit(P.home) + ')', /permission denied/);
      refused(who, 'update public.kids set family_id = ' + lit(P.cousins), /permission denied/);
      refused(who, 'insert into public.kid_devices (user_id, kid_id) values (' + lit(who) + ', ' + lit(P.mia) + ')', /permission denied/);
      refused(who, 'delete from public.kids', /permission denied/);
      refused(who, 'select * from bookdude.kid_secrets', /permission denied/);
      refused(who, 'select * from bookdude.invites', /permission denied/);
      refused(who, 'select bookdude.owner_invite(\'Home\')', /permission denied/);
      refused(who, 'select bookdude.owner_remove_family(\'Home\')', /permission denied/);
      refused(who, 'select bookdude.new_invite(null, \'X\', true, true, null)', /permission denied/);
      refused(who, 'select nextval(\'bookdude.rev\')', /permission denied/);
    }
  });

  test('saving: the newest copy wins, every change gets the next number, and a device can ask for what changed since', () => {
    const rec = () => rows(P.miaPad, 'select data, client_at, deleted, rev from public.items where kind = \'record\' and id = \'hatchet--gary-paulsen\'')[0];
    const first = rec();
    // An older copy (the iPad was offline with a stale one) is quietly skipped.
    assert.equal(changed(P.miaPad, upsert(P.mia, 'record', 'hatchet--gary-paulsen', { status: 'reading' }, '2026-10-30T10:00:00Z')), 0);
    assert.deepEqual(rec(), first);
    // A newer one wins and gets a higher number.
    const seen = get(P.miaPad, 'select max(rev) from public.items');
    assert.equal(changed(P.ann, upsert(P.mia, 'record', 'hatchet--gary-paulsen', { status: 'finished', rating: 5 }, '2026-11-05T10:00:00Z')), 1);
    const second = rec();
    assert.equal(second.data.rating, 5);
    assert.ok(second.rev > seen);
    // Asking for everything since the last number she saw brings back just that change.
    assert.deepEqual(rows(P.miaPad, 'select id from public.items where kid_id = ' + lit(P.mia) + ' and rev > ' + seen + ' order by rev'), [{ id: 'hatchet--gary-paulsen' }]);
    // A device can't pick its own number, and one with a wrong clock can't claim the far future.
    changed(P.miaPad, 'insert into public.items (kid_id, kind, id, data, client_at, rev) values (' + lit(P.mia) + ', \'setting\', \'goals\', \'{}\', \'2099-01-01T00:00:00Z\', 999999999)');
    const goals = rows(P.miaPad, 'select rev, client_at from public.items where id = \'goals\'')[0];
    assert.ok(goals.rev > second.rev && goals.rev < 999999999);
    assert.ok(Math.abs(new Date(goals.client_at) - Date.now()) < 60000, 'the far-future time became now');
    // Removing something she added leaves an empty marker for her other devices.
    changed(P.miaPad, item(P.mia, 'book', 'mine:abc', { title: 'My Own Book' }, '2026-11-05T10:00:00Z'));
    assert.equal(changed(P.miaPad, 'update public.items set deleted = true, data = \'{}\', client_at = \'2026-11-06T10:00:00Z\' where id = \'mine:abc\''), 1);
    assert.deepEqual(rows(P.ann, 'select deleted, data from public.items where id = \'mine:abc\''), [{ deleted: true, data: {} }]);
    refused(P.miaPad, 'insert into public.items (kid_id, kind, id, data, client_at) values (' + lit(P.mia) + ', \'score\', \'x\', \'{}\', now())', /items_kind_check/);
  });

  test('saving: one item can\'t be huge, and one reader can\'t fill the database', () => {
    refused(P.miaPad, item(P.mia, 'record', 'huge', { note: 'x'.repeat(21000) }, '2026-11-05T10:00:00Z'), /items_size/);
    assert.equal(changed(P.miaPad, item(P.mia, 'book', 'mine:photo', { photo: 'x'.repeat(400000) }, '2026-11-05T10:00:00Z')), 1, 'a cover photo fits');
    const used = get('owner', 'select bytes from bookdude.usage where kid_id = ' + lit(P.mia));
    assert.ok(used > 400000 && used < 410000, 'usage is counted: ' + used);
    // Making it smaller gives the room back.
    changed(P.miaPad, 'update public.items set deleted = true, data = \'{}\', client_at = \'2026-11-07T10:00:00Z\' where id = \'mine:photo\'');
    assert.ok(get('owner', 'select bytes from bookdude.usage where kid_id = ' + lit(P.mia)) < 5000);
    run('owner', 'update bookdude.usage set bytes = 39999990 where kid_id = ' + lit(P.mia));
    refused(P.miaPad, item(P.mia, 'record', 'one-too-many', { note: 'This is the straw.' }, '2026-11-05T10:00:00Z'), /storage is full/);
    assert.equal(changed(P.zoePad, item(P.zoe, 'record', 'frindle--andrew-clements', { status: 'reading' }, '2026-11-05T10:00:00Z')), 1, 'other readers are not affected');
    run('owner', 'update bookdude.usage set bytes = 1000 where kid_id = ' + lit(P.mia));
  });

  test('a device\'s nameless sign-in can never turn into an email account (a way around the invite code)', () => {
    const d = device();
    refused('auth', 'update auth.users set email = \'squatter@example.com\', is_anonymous = false where id = ' + lit(d), /cannot become an account/);
    refused('auth', 'update auth.users set email = \'squatter@example.com\' where id = ' + lit(d), /cannot become an account/);
    refused('auth', 'update auth.users set is_anonymous = false where id = ' + lit(d), /cannot become an account/);
    refused('auth', 'update auth.users set phone = \'+15550100\' where id = ' + lit(d), /cannot become an account/);
    // Everything else about a device, and everything about a grown-up, updates as usual.
    assert.equal(changed('auth', 'update auth.users set raw_user_meta_data = \'{"seen":1}\' where id = ' + lit(d)), 1);
    assert.equal(changed('auth', 'update auth.users set email = \'ann.new@example.com\', encrypted_password = \'x\' where id = ' + lit(P.ann)), 1);
  });

  test('a lost iPad: a grown-up signs the reader out everywhere; signing out on a device only affects that device', () => {
    const second = device();
    assert.equal(rpc(second, 'kid_sign_in(\'mia\', \'maple-123\')').ok, true);
    assert.deepEqual(rpc(second, 'kid_sign_out()'), { ok: true });
    assert.equal(rpc(second, 'me()').kid, null);
    assert.deepEqual(rows(second, 'select * from public.items'), []);
    assert.equal(rpc(P.miaPad, 'me()').kid.id, P.mia, 'her iPad is still signed in');
    refused(P.cal, 'select public.sign_out_kid(' + lit(P.mia) + ')', /Only a grown-up in her family/);
    assert.deepEqual(rpc(P.ben, 'sign_out_kid(' + lit(P.mia) + ')'), { ok: true });
    assert.equal(rpc(P.miaPad, 'me()').kid, null);
    assert.deepEqual(rows(P.miaPad, 'select * from public.items'), [], 'a signed-out device reads nothing');
    assert.equal(rpc(P.miaPad, 'kid_sign_in(\'mia\', \'maple-123\')').ok, true, 'her password still works');
    // Ten devices at most: the oldest sign-in falls off.
    run('owner', 'update public.kid_devices set created_at = now() - interval \'1 day\' where user_id = ' + lit(P.miaPad));
    for (let i = 0; i < 10; i++) assert.equal(rpc(device(), 'kid_sign_in(\'mia\', \'maple-123\')').ok, true);
    assert.equal(rows('owner', 'select 1 from public.kid_devices where kid_id = ' + lit(P.mia)).length, 10);
    assert.equal(rpc(P.miaPad, 'me()').kid, null, 'the oldest one was signed out');
    assert.equal(rpc(P.miaPad, 'kid_sign_in(\'mia\', \'maple-123\')').ok, true);
  });

  test('a grown-up who forgot their password: an admin resets them, and they sign up again into the same family with nothing lost', () => {
    refused(P.cal, 'select public.reset_grownup(' + lit(P.dee) + ')', /Only an admin can reset/);
    assert.deepEqual(rpc(P.ann, 'reset_grownup(' + lit(P.ann) + ')'), { ok: false, why: 'self' });
    assert.deepEqual(rpc(P.ann, 'reset_grownup(' + lit(P.miaPad) + ')'), { ok: false, why: 'who' }, 'only grown-ups, never a device');
    const reset = rpc(P.ann, 'reset_grownup(' + lit(P.cal) + ')');
    assert.equal(reset.ok, true);
    assert.equal(rows('owner', 'select 1 from auth.users where email = \'cal@example.com\'').length, 0, 'the old sign-in is gone');
    assert.equal(rpc(P.cal, 'me()').grownup, null, 'and it opens nothing any more');
    assert.deepEqual(rows(P.cal, 'select * from public.items'), []);
    assert.equal(rows('owner', 'select 1 from public.items where kid_id = ' + lit(P.zoe)).length, 2, 'the family\'s reader and her items are untouched');
    P.cal = signup('cal@example.com', reset.code, 'Cal').id;
    const cal = rpc(P.cal, 'me()');
    assert.deepEqual([cal.family.id, cal.grownup.admin, cal.kids.map(k => k.name)], [P.cousins, false, ['Zoe']]);
    // Resetting an admin keeps them an admin.
    P.ben = signup('ben@example.com', rpc(P.ann, 'reset_grownup(' + lit(P.ben) + ')').code, 'Ben').id;
    assert.deepEqual(rpc(P.ben, 'me()').grownup, { name: 'Ben', admin: true });
  });

  test('the daily check-in tidies up nameless devices that never became a reader, and nothing else', () => {
    const stale = device(), fresh = device();
    run('owner', 'update auth.users set created_at = now() - interval \'8 days\' where id in (' + [stale, P.miaPad, P.ann].map(lit).join(', ') + ')');
    run('owner', 'update bookdude.meta set at = now() - interval \'21 hours\' where key = \'tidied\'');
    assert.deepEqual(rpc('anon', 'ping()'), { ok: true, schema: 2 });
    const left = id => rows('owner', 'select 1 from auth.users where id = ' + lit(id)).length;
    assert.deepEqual([left(stale), left(fresh), left(P.miaPad), left(P.ann)], [0, 1, 1, 1]);
    // It tidies once a day, not on every call.
    const again = device();
    run('owner', 'update auth.users set created_at = now() - interval \'8 days\' where id = ' + lit(again));
    rpc('anon', 'ping()');
    assert.equal(left(again), 1);
  });

  test('arcade scores: each player saves only their own, a score only gets better, and the scoreboard shows the asker\'s own family by first name', () => {
    const save = (who, scores) => rpc(who, 'save_scores(' + lit(JSON.stringify(scores)) + '::jsonb)');
    const board = who => rpc(who, 'scoreboard(\'maple-madness\')');
    // Mia on her iPad, her dad Ben as himself, and Zoe in the other family.
    const zoePad = device();
    assert.equal(rpc(zoePad, 'kid_sign_in(\'zoe\', \'tigger-55\')').ok, true);
    assert.deepEqual(save(P.miaPad, { 'maple-madness': { poop: { stars: 2, score: 120 }, tug: { stars: 1, score: 8 } } }), { 'maple-madness': { poop: { stars: 2, score: 120 }, tug: { stars: 1, score: 8 } } });
    assert.deepEqual(save(P.ben, { 'maple-madness': { poop: { stars: 3, score: 90 } } }), { 'maple-madness': { poop: { stars: 3, score: 90 } } });
    save(zoePad, { 'maple-madness': { poop: { stars: 3, score: 999 } } });
    // Worse results change nothing; better ones (more stars, or the same stars and a higher score) do. The answer is the player's best.
    assert.deepEqual(save(P.miaPad, { 'maple-madness': { poop: { stars: 1, score: 5000 }, tug: { stars: 1, score: 12.345 }, chase: { stars: 3, score: 41 } } }),
      { 'maple-madness': { poop: { stars: 2, score: 120 }, tug: { stars: 1, score: 12.35 }, chase: { stars: 3, score: 41 } } });
    // Another of her devices starts with nothing to say and learns her best.
    const second = device();
    assert.equal(rpc(second, 'kid_sign_in(\'mia\', \'maple-123\')').ok, true);
    assert.equal(save(second, {})['maple-madness'].chase.stars, 3);
    // Junk is left out without stopping the rest.
    assert.deepEqual(save(P.ben, { 'maple-madness': { poop: { stars: 9, score: 1 }, tug: { stars: 2, score: 'lots' }, 'Bad Level': { stars: 1, score: 1 }, water: 'won', chase: { stars: 2.5, score: 3 } }, 'Bad Game': { a: { stars: 1, score: 1 } }, other: 7 }),
      { 'maple-madness': { poop: { stars: 3, score: 90 } } });
    assert.deepEqual(save(P.ben, 'nonsense'), { 'maple-madness': { poop: { stars: 3, score: 90 } } });
    // The board: the Home family only, best first on each level, and each asker is marked as "me".
    const seen = board(P.miaPad);
    assert.deepEqual(seen.map(r => [r.level, r.name, r.stars, r.score, r.me]), [['chase', 'Mia', 3, 41, true], ['poop', 'Ben', 3, 90, false], ['poop', 'Mia', 2, 120, true], ['tug', 'Mia', 1, 12.35, true]]);
    assert.deepEqual(board(P.ben).filter(r => r.me).map(r => r.name), ['Ben']);
    assert.deepEqual(board(P.ann).map(r => r.name).sort(), ['Ben', 'Mia', 'Mia', 'Mia'], 'a grown-up with no scores still sees the family\'s');
    assert.deepEqual(board(zoePad).map(r => [r.name, r.stars]), [['Zoe', 3]], 'the other family has its own board');
    assert.deepEqual(rpc(P.ben, 'scoreboard(\'no-such-game\')'), []);
    // Nobody reaches the table itself, and someone who isn't a player has no scores to save.
    for (const who of [P.miaPad, P.ben, P.cal]) {
      refused(who, 'select * from public.scores', /permission denied/);
      refused(who, 'insert into public.scores (kid_id, game, level, stars, score) values (' + lit(P.mia) + ', \'maple-madness\', \'poop\', 3, 99999)', /permission denied/);
      refused(who, 'update public.scores set stars = 3', /permission denied/);
    }
    refused(device(), 'select public.save_scores(\'{}\'::jsonb)', /Only a signed-in reader or grown-up has scores/);
    assert.deepEqual(rpc(device(), 'scoreboard(\'maple-madness\')'), []);
    refused('anon', 'select public.save_scores(\'{}\'::jsonb)', /permission denied for function/);
    refused('anon', 'select public.scoreboard(\'maple-madness\')', /permission denied for function/);
    // A reader's scores go when the reader does, a grown-up's with their sign-in.
    run('owner', 'delete from auth.users where id = ' + lit(zoePad));
    assert.equal(rows('owner', 'select 1 from public.scores s join public.kids k on k.id = s.kid_id where k.username = \'zoe\'').length, 1, 'signing a device out keeps her scores');
  });

  test('the owner can make a family whose grown-up is not an admin, and remove a whole family, from the SQL Editor only', () => {
    const code = get('owner', 'bookdude.owner_invite(\'Try-out\', false, false)');
    const tess = signup('tess@example.com', code, 'Tess').id;
    assert.deepEqual(rpc(tess, 'me()').grownup, { name: 'Tess', admin: false });
    const kid = rpc(tess, 'create_kid(\'Tia\', \'tia\', \'pepper-77\')').kid.id;
    const pad = device();
    assert.equal(rpc(pad, 'kid_sign_in(\'tia\', \'pepper-77\')').ok, true);
    changed(pad, item(kid, 'record', 'hatchet--gary-paulsen', { status: 'reading' }, '2026-11-01T10:00:00Z'));
    assert.equal(get('owner', 'bookdude.owner_remove_family(\'Nobody\')'), 'No family is called that. Nothing was removed.');
    const before = rows('owner', 'select 1 from public.items').length;
    assert.equal(get('owner', 'bookdude.owner_remove_family(\' Try-out \')'), 'Removed.');
    assert.equal(rows('owner', 'select 1 from public.families where name = \'Try-out\'').length, 0);
    assert.equal(rows('owner', 'select 1 from auth.users where id in (' + lit(tess) + ', ' + lit(pad) + ')').length, 0, 'its sign-ins are gone');
    assert.equal(rows('owner', 'select 1 from public.kids where id = ' + lit(kid)).length, 0);
    assert.equal(rows('owner', 'select 1 from public.items').length, before - 1, 'only that family\'s items went');
    assert.equal(rows('owner', 'select 1 from public.families').length, 2, 'the other families are untouched');
    assert.equal(rpc(tess, 'me()').grownup, null);
  });

  test('removing an account never removes a family\'s data: a deleted device just signs out, a deleted grown-up leaves the readers', () => {
    run('owner', 'delete from auth.users where id = ' + lit(P.zoePad));
    assert.equal(rows('owner', 'select 1 from public.kid_devices where user_id = ' + lit(P.zoePad)).length, 0);
    run('owner', 'delete from auth.users where id = ' + lit(P.dee));
    assert.equal(rows('owner', 'select 1 from public.kids where family_id = ' + lit(P.cousins)).length, 1);
    assert.equal(rows('owner', 'select 1 from public.items where kid_id = ' + lit(P.zoe)).length, 2);
  });

  test('Pause and Resume from an alert: only with the reader\'s pause code, only her clock, and only pause or resume', () => {
    const KEY = 'pk_' + 'a1'.repeat(15), OTHER = 'pk_' + 'b2'.repeat(15);
    const now = Date.now();
    const timerRow = who => get(who, '(select data -> \'v\' from public.items where kid_id = ' + lit(P.mia) + ' and kind = \'setting\' and id = \'timer\')');
    const rev = () => Number(get('owner', '(select rev from public.items where kid_id = ' + lit(P.mia) + ' and kind = \'setting\' and id = \'timer\')'));
    assert.equal(changed('owner', upsert(P.mia, 'setting', 'alerts', { v: { grown: 'bookdude-0123abcd456789ef0123', kid: 'bookdude-kid-0123abcd456789ef0123', key: KEY } }, new Date(now - 60000).toISOString())), 1);
    // Started 10 minutes ago, saved by a phone whose clock runs two minutes fast.
    assert.equal(changed('owner', upsert(P.mia, 'setting', 'timer', { v: { id: 'clock1234', minutes: 30, start: now - 10 * 60000, used: 0, stopped: false, at: '' } }, new Date(now + 120000).toISOString())), 1);
    assert.deepEqual(rpc('anon', 'timer_button(\'short\', \'pause\')'), { error: 'bad' });
    assert.deepEqual(rpc('anon', 'timer_button(' + lit(KEY) + ', \'stop\')'), { error: 'bad' }, 'pause or resume only: no stopping, no adding minutes');
    assert.deepEqual(rpc('anon', 'timer_button(' + lit(OTHER) + ', \'pause\')'), { error: 'unknown' });
    refused('anon', 'select * from public.items', /permission denied/);

    const r0 = rev();
    const paused = rpc('anon', 'timer_button(' + lit(KEY) + ', \'pause\')');
    assert.deepEqual([paused.ok, paused.changed, paused.state, paused.name, paused.id, paused.minutes, paused.ends, paused.grown, paused.kid],
      [true, true, 'paused', 'Mia', 'clock1234', 30, 0, 'bookdude-0123abcd456789ef0123', 'bookdude-kid-0123abcd456789ef0123']);
    assert.ok(Math.abs(paused.left - 20 * 60000) < 5000, 'about 20 minutes left: ' + paused.left);
    const t = timerRow('owner');
    assert.equal(t.start, 0);
    assert.ok(Math.abs(t.used - 10 * 60000) < 5000);
    assert.match(t.at, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
    assert.ok(rev() > r0, 'a new change number, so every device picks it up');
    assert.deepEqual(Object.keys(paused).sort(), ['changed', 'ends', 'grown', 'id', 'kid', 'left', 'minutes', 'name', 'ok', 'state'], 'the clock and the topics, nothing else');

    const again = rpc('anon', 'timer_button(' + lit(KEY) + ', \'pause\')');
    assert.deepEqual([again.changed, again.state], [false, 'paused'], 'pausing twice changes nothing');
    assert.deepEqual([rpc('anon', 'timer_button(' + lit(KEY) + ', \'look\')').state, rev() > r0], ['paused', true]);

    const before = Date.now();
    const resumed = rpc('anon', 'timer_button(' + lit(KEY) + ', \'resume\')');
    assert.deepEqual([resumed.changed, resumed.state], [true, 'running']);
    assert.ok(Math.abs(resumed.ends - (before + paused.left)) < 5000, 'it ends 20 minutes from now');
    assert.ok(timerRow('owner').start >= before - 1000);
    // A grown-up in her family sees the change like any other.
    assert.equal(timerRow(P.ann).start, timerRow('owner').start);
  });

  test('screen-time alerts go out through the account: only with her pause code, only to her two topics, and cancelled on the next change', () => {
    const KEY = 'pk_' + 'a1'.repeat(15), G = 'bookdude-0123abcd456789ef0123', K = 'bookdude-kid-0123abcd456789ef0123';
    const send = (key, calls, clear) => rpc('anon', 'send_alerts(' + lit(key) + ', ' + lit(JSON.stringify(calls)) + '::jsonb, ' + !!clear + ')');
    const sent = () => rows('owner', 'select method, url, body from net.sent order by id');
    const msg = extra => Object.assign({ title: 'Screen time started', message: 'Mia: 30 min.', priority: 3, click: 'https://x/timer/#k=' + G, actions: [] }, extra);
    const later = (which, secs) => msg({ title: which, delay: String(secs), sequence_id: 'bookdude-clock1234-' + which });
    run('owner', 'truncate net.sent');
    // The wrong code, or none: nothing goes out.
    assert.deepEqual(send('pk_' + 'b2'.repeat(15), [{ to: 'grown', msg: msg() }]), { error: 'unknown' });
    assert.deepEqual(send('', [{ to: 'grown', msg: msg() }]), { error: 'unknown' });
    assert.deepEqual(sent(), []);
    // Only "grown" or "kid", never a topic of the caller's choosing; no pause code to her iPad; no email or calls.
    for (const bad of [[{ to: 'bookdude-someone-else', msg: msg() }], [{ to: 'grown', msg: msg({ topic: 'elsewhere1' }) }],
      [{ to: 'kid', msg: msg({ click: 'https://x/timer/#pk=' + KEY }) }], [{ to: 'grown', msg: msg({ email: 'a@example.com' }) }],
      [{ to: 'grown', msg: msg({ call: 'yes' }) }], [{ to: 'grown', msg: msg({ delay: 'tomorrow' }) }],
      [{ to: 'grown', msg: msg({ sequence_id: 'other' }) }], Array.from({ length: 13 }, () => ({ to: 'grown', msg: msg() })), { to: 'grown' }]) {
      assert.deepEqual(send(KEY, bad), { error: 'bad' }, JSON.stringify(bad).slice(0, 80));
    }
    assert.deepEqual(sent(), [], 'one bad call and none of them go');
    refused('anon', 'select * from bookdude.alert_pending', /permission denied/);
    refused(P.ann, 'select * from bookdude.alert_sends', /permission denied/);

    // A start: the alert now, and the heads-up and time's up for ntfy to hold, to both topics.
    const end = Math.round(Date.now() / 1000) + 1800;
    assert.deepEqual(send(KEY, [{ to: 'grown', msg: msg() }, { to: 'grown', msg: later('warn', end - 300) }, { to: 'grown', msg: later('up', end) },
      { to: 'kid', msg: msg({ click: 'https://x/timer/#k=' + K }) }, { to: 'kid', msg: later('up', end) }], true), { ok: true, sent: 5 });
    let out = sent();
    assert.deepEqual(out.map(o => [o.method, o.url, o.body.topic, o.body.title]), [
      ['POST', 'https://ntfy.sh/', G, 'Screen time started'], ['POST', 'https://ntfy.sh/', G, 'warn'], ['POST', 'https://ntfy.sh/', G, 'up'],
      ['POST', 'https://ntfy.sh/', K, 'Screen time started'], ['POST', 'https://ntfy.sh/', K, 'up']]);
    assert.equal(out[1].body.delay, String(end - 300));
    const names = out.filter(o => o.body.delay).map(o => o.body.topic + '/' + o.body.sequence_id);
    assert.ok(names.every(n => /\/bookdude-clock1234-(warn|up)-[0-9a-f]{8}$/.test(n)), 'each held alert gets a name of its own: ' + names);
    // A pause: the held ones are cancelled first, then the new alert.
    run('owner', 'truncate net.sent');
    assert.deepEqual(send(KEY, [{ to: 'grown', msg: msg({ title: 'Screen time paused' }) }], true), { ok: true, sent: 1 });
    out = sent();
    assert.deepEqual(out.filter(o => o.method === 'DELETE').map(o => o.url.replace('https://ntfy.sh/', '')).sort(), names.slice().sort());
    assert.deepEqual(out.filter(o => o.method === 'POST').map(o => o.body.title), ['Screen time paused']);
    run('owner', 'truncate net.sent');
    send(KEY, [{ to: 'grown', msg: msg({ title: 'Screen time stopped early' }) }], true);
    assert.deepEqual(sent().map(o => o.method), ['POST'], 'nothing left to cancel');
    // A test alert doesn't touch held ones.
    send(KEY, [{ to: 'grown', msg: later('up', end) }], true);
    run('owner', 'truncate net.sent');
    send(KEY, [{ to: 'grown', msg: msg({ title: 'Book Dude alerts are on' }) }, { to: 'kid', msg: msg({ title: 'Hi from Fig!' }) }]);
    assert.deepEqual(sent().map(o => o.method + ' ' + o.body.topic), ['POST ' + G, 'POST ' + K]);

    // What ntfy said to the last batch: nothing yet, then a 200 and a 429.
    const ids = rows('owner', 'select id from net.sent order by id').map(r => Number(r.id));
    assert.deepEqual(rpc('anon', 'alert_check(' + lit(KEY) + ')'), { ok: true, sent: 2, answered: 0, bad: [] });
    run('owner', 'insert into net._http_response (id, status_code) values (' + ids[0] + ', 200), (' + ids[1] + ', 429)');
    assert.deepEqual(rpc('anon', 'alert_check(' + lit(KEY) + ')'), { ok: true, sent: 2, answered: 2, bad: ['429'] });
    assert.deepEqual(rpc('anon', 'alert_check(\'pk_nobodys_code_at_all_here\')'), { error: 'unknown' });

    // At most 200 an hour for one reader.
    run('owner', 'insert into bookdude.alert_sends (kid_id, n) values (' + lit(P.mia) + ', 199)');
    assert.deepEqual(send(KEY, [{ to: 'grown', msg: msg() }, { to: 'kid', msg: msg({ click: 'x' }) }]), { error: 'busy' });
    run('owner', 'delete from bookdude.alert_sends where n = 199');
  });

  // Usage tracking (supabase/004_usage.sql). A fresh cast: the Trackers (grown-up Tia, reader Ivy) and the Others
  // (grown-up Oz, reader Ola).
  const saveUsage = (who, events) => rpc(who, 'save_usage(' + lit(JSON.stringify(events)) + '::jsonb)');
  const ev = (eid, kind, name, extra) => Object.assign({ eid, kind, name, at: new Date().toISOString(), data: {} }, extra);

  test('usage tracking: her device adds only her own events and can\'t read them back; only her family\'s grown-ups can', () => {
    P.tia = signup('tia@example.com', ownerInvite('Trackers'), 'Tia').id;
    P.oz = signup('oz@example.com', ownerInvite('Others'), 'Oz').id;
    P.ivy = rpc(P.tia, 'create_kid(\'Ivy\', \'ivy\', \'acorn-321\')').kid.id;
    P.ola = rpc(P.oz, 'create_kid(\'Ola\', \'ola\', \'pebble-654\')').kid.id;
    P.ivyPad = device(); P.olaPad = device();
    assert.equal(rpc(P.ivyPad, 'kid_sign_in(\'ivy\', \'acorn-321\')').ok, true);
    assert.equal(rpc(P.olaPad, 'kid_sign_in(\'ola\', \'pebble-654\')').ok, true);
    P.trackers = rpc(P.tia, 'me()').family.id;
    P.others = rpc(P.oz, 'me()').family.id;
    const stored = where => rows('owner', 'select kind, name, kid_id, grownup_id, data from public.usage_events where family_id = ' +
      lit(P.trackers) + (where ? ' and ' + where : '') + ' order by id');

    // Her iPad saves events, and they are hers even when one claims to be about a reader in another family.
    assert.deepEqual(saveUsage(P.ivyPad, [ev('open-0001', 'open', 'app', { data: { device: 'ipad', online: true } }),
      ev('search-0001', 'search', 'explore', { data: { words: 'dragons', results: 0 } }),
      ev('tap-000001', 'tap', 'timer-pause', { kid: P.ola })]), { ok: true, added: 3, skipped: 0 });
    assert.deepEqual(stored().map(r => [r.kind, r.name, r.kid_id, r.grownup_id]),
      [['open', 'app', P.ivy, null], ['search', 'explore', P.ivy, null], ['tap', 'timer-pause', P.ivy, null]]);
    assert.deepEqual(stored('kind = \'search\'')[0].data, { words: 'dragons', results: 0 });
    // A retry after a lost answer sends the same events again: each is kept once.
    assert.deepEqual(saveUsage(P.ivyPad, [ev('open-0001', 'open', 'app')]), { ok: true, added: 0, skipped: 0 });
    assert.equal(stored().length, 3);
    // Running the script again keeps every event.
    const r = psql(DB, ['-f', USAGE]); assert.ok(r.ok, r.err);
    assert.equal(stored().length, 3);

    // She can't read them back; her family's grown-ups can; the other family sees none and can't tell they exist.
    assert.deepEqual(rows(P.ivyPad, 'select * from public.usage_events'), []);
    assert.equal(rows(P.tia, 'select * from public.usage_events').length, 3);
    assert.deepEqual(rows(P.oz, 'select * from public.usage_events'), []);
    assert.deepEqual(rows(P.olaPad, 'select * from public.usage_events'), []);

    // A grown-up's job is saved as theirs, about one of their own readers, and never about a reader in another family.
    assert.deepEqual(saveUsage(P.tia, [ev('task-00001', 'task', 'piano-check', { kid: P.ivy, data: { taps: 2, seconds: 6 } }),
      ev('open-tia01', 'open', 'app')]), { ok: true, added: 2, skipped: 0 });
    assert.deepEqual(stored('grownup_id is not null').map(r => [r.name, r.kid_id, r.grownup_id]),
      [['piano-check', P.ivy, P.tia], ['app', null, P.tia]]);
    assert.deepEqual(saveUsage(P.oz, [ev('task-00002', 'task', 'piano-check', { kid: P.ivy })]), { ok: true, added: 0, skipped: 1 });
    assert.equal(rows('owner', 'select 1 from public.usage_events where kid_id = ' + lit(P.ivy) + ' and grownup_id = ' + lit(P.oz)).length, 0);

    // Nobody else can save, and nobody can write to the table directly, change an event or delete one.
    refused(device(), 'select public.save_usage(\'[]\'::jsonb)', /Only a family's own devices can save usage/);
    refused('anon', 'select public.save_usage(\'[]\'::jsonb)', /permission denied for function/);
    refused('anon', 'select * from public.usage_events', /permission denied/);
    for (const who of [P.ivyPad, P.tia]) {
      refused(who, 'insert into public.usage_events (family_id, eid, kind, name, at) values (' + lit(P.trackers) + ', \'sneaky-001\', \'open\', \'app\', now())', /permission denied/);
      refused(who, 'update public.usage_events set name = \'changed\'', /permission denied/);
      refused(who, 'delete from public.usage_events', /permission denied/);
    }
  });

  test('usage tracking: bad events are skipped one by one, a wrong clock can\'t claim the future, 18 months are kept, and no family can fill the database', () => {
    const day = 86400000, iso = ms => new Date(ms).toISOString(), now = Date.now();
    assert.deepEqual(saveUsage(P.ivyPad, { not: 'a list' }), { ok: false, why: 'batch' });
    assert.deepEqual(saveUsage(P.ivyPad, []), { ok: false, why: 'batch' });
    assert.deepEqual(saveUsage(P.ivyPad, Array.from({ length: 501 }, (_, i) => ev('many-' + String(i).padStart(4, '0'), 'tap', 'x'))), { ok: false, why: 'batch' });
    assert.deepEqual(saveUsage(P.ivyPad, [
      ev('kind-00001', 'peek', 'app'),                                       // not one of the eight kinds
      ev('name-00001', 'tap', 'Has Spaces'),                                 // names are plain code names
      ev('data-00001', 'tap', 'x', { data: ['not', 'an', 'object'] }),
      ev('data-00002', 'tap', 'x', { data: { words: 'w'.repeat(5000) } }),   // too big
      ev('bad', 'tap', 'x'),                                                 // an event name that is too short
      ev('time-00001', 'tap', 'x', { at: 'yesterday-ish' }),
      ev('time-00002', 'tap', 'x', { at: iso(now - 570 * day) }),            // older than 18 months
      'not an event',
      ev('good-00001', 'tap', 'x', { at: iso(now + 3 * day) }),              // a device clock three days fast
      ev('good-00002', 'screen', 'progress', { at: iso(now - 510 * day), data: { seconds: 40, scrolled: 0.6 } })]),
      { ok: true, added: 2, skipped: 8 });
    const fast = rows('owner', 'select at from public.usage_events where eid = \'good-00001\'')[0].at;
    assert.ok(new Date(fast).getTime() <= Date.now() + 60000, 'saved as now, not three days ahead');

    // 18 months: a family's older events go the next time that family saves anything; other families' wait for theirs.
    const old = (fam, eid) => run('owner', 'insert into public.usage_events (family_id, eid, kind, name, at) values (' + lit(fam) + ', ' + lit(eid) + ', \'open\', \'app\', now() - interval \'19 months\')');
    const has = eid => rows('owner', 'select 1 from public.usage_events where eid = ' + lit(eid)).length === 1;
    old(P.trackers, 'old-trackers'); old(P.others, 'old-others');
    assert.equal(saveUsage(P.ivyPad, [ev('keep-00001', 'open', 'app')]).added, 1);
    assert.deepEqual([has('old-trackers'), has('old-others'), has('good-00002')], [false, true, true]);
    assert.equal(saveUsage(P.olaPad, [ev('keep-00002', 'open', 'app')]).added, 1);
    assert.equal(has('old-others'), false);

    // At most 50,000 events a day per family; another family is not affected.
    run('owner', 'insert into public.usage_events (family_id, eid, kind, name, at) select ' + lit(P.trackers) +
      ', \'bulk-\' || lpad(g::text, 6, \'0\'), \'tap\', \'x\', now() from generate_series(1, 50000) g');
    assert.deepEqual(saveUsage(P.ivyPad, [ev('over-00001', 'tap', 'x')]), { ok: false, why: 'full' });
    assert.deepEqual(saveUsage(P.olaPad, [ev('fine-00001', 'tap', 'x')]), { ok: true, added: 1, skipped: 0 });
    run('owner', 'delete from public.usage_events where eid like \'bulk-%\'');
    assert.equal(saveUsage(P.ivyPad, [ev('back-00001', 'tap', 'x')]).added, 1);

    // A grown-up's removed sign-in keeps the family's events, unsigned; removing a family removes its events.
    run('owner', 'delete from auth.users where id = ' + lit(P.tia));
    assert.deepEqual(rows('owner', 'select grownup_id from public.usage_events where eid = \'task-00001\''), [{ grownup_id: null }]);
    assert.equal(get('owner', 'bookdude.owner_remove_family(\'Others\')'), 'Removed.');
    assert.equal(rows('owner', 'select 1 from public.usage_events where family_id = ' + lit(P.others)).length, 0);
    assert.ok(rows('owner', 'select 1 from public.usage_events where family_id = ' + lit(P.trackers)).length > 0);
  });
  // Gift notes (supabase/005_gift_notes.sql). A fresh cast: the Givers (grown-ups Gus and Gwen, reader Pip) and the
  // Neighbors (grown-up Ned, reader Nia).
  const note = (kid, gift, words) => 'insert into public.gift_notes (kid_id, gift_id, note) values (' + [lit(kid), lit(gift), lit(words)].join(', ') + ')';

  test('gift notes: only her family\'s grown-ups read them; each grown-up signs, changes and removes only their own; her devices and other families get nothing', () => {
    P.gus = signup('gus@example.com', ownerInvite('Givers'), 'Gus').id;
    P.gwen = signup('gwen@example.com', rpc(P.gus, 'create_invite(admin => true)').code, 'Gwen').id;
    P.ned = signup('ned@example.com', ownerInvite('Neighbors'), 'Ned').id;
    P.pip = rpc(P.gus, 'create_kid(\'Pip\', \'pip\', \'sparrow-11\')').kid.id;
    P.nia = rpc(P.ned, 'create_kid(\'Nia\', \'nia\', \'heron-2222\')').kid.id;
    P.pipPad = device(); P.niaPad = device();
    assert.equal(rpc(P.pipPad, 'kid_sign_in(\'pip\', \'sparrow-11\')').ok, true);
    assert.equal(rpc(P.niaPad, 'kid_sign_in(\'nia\', \'heron-2222\')').ok, true);
    const notes = who => rows(who, 'select kid_id, gift_id, note, grownup_id from public.gift_notes order by gift_id');

    // Gus writes why he gave Pip a gift. It is signed as Gus, and the spaces around the words go.
    assert.equal(changed(P.gus, note(P.pip, 'gift0001', '  Raked the leaves without being asked  ')), 1);
    const gus = [{ kid_id: P.pip, gift_id: 'gift0001', note: 'Raked the leaves without being asked', grownup_id: P.gus }];
    // Both of Pip's grown-ups read it. Her iPad, the other family, its reader's device and a visitor see nothing.
    assert.deepEqual(notes(P.gus), gus);
    assert.deepEqual(notes(P.gwen), gus);
    for (const who of [P.pipPad, P.ned, P.niaPad, device()]) assert.deepEqual(notes(who), []);
    refused('anon', 'select * from public.gift_notes', /permission denied/);
    refused('anon', note(P.pip, 'gift0009', 'x'), /permission denied/);

    // Her iPad can't add a note, or change or remove one. Neither can the other family, about her or anyone.
    refused(P.pipPad, note(P.pip, 'gift0002', 'I was the best'), /row-level security/);
    refused(P.ned, note(P.pip, 'gift0003', 'x'), /row-level security/);
    refused(P.niaPad, note(P.nia, 'gift0004', 'x'), /row-level security/);
    for (const who of [P.pipPad, P.ned, P.niaPad]) {
      assert.equal(changed(who, 'update public.gift_notes set note = \'changed\''), 0);
      assert.equal(changed(who, 'delete from public.gift_notes'), 0);
    }
    // A grown-up can't sign a note as someone else, and Gwen can't change or remove Gus's.
    refused(P.gwen, 'insert into public.gift_notes (kid_id, gift_id, note, grownup_id) values (' + [lit(P.pip), '\'gift0005\'', '\'x\'', lit(P.gus)].join(', ') + ')', /permission denied/);
    assert.equal(changed(P.gwen, 'update public.gift_notes set note = \'mine now\''), 0);
    assert.equal(changed(P.gwen, 'delete from public.gift_notes'), 0);
    assert.deepEqual(notes(P.gus), gus);

    // Gus changes his words, and only his words: the reader, the gift and the signature stay.
    assert.equal(changed(P.gus, 'update public.gift_notes set note = \'Raked all the leaves\' where gift_id = \'gift0001\''), 1);
    assert.equal(notes(P.gwen)[0].note, 'Raked all the leaves');
    for (const col of ['kid_id = ' + lit(P.nia), 'gift_id = \'gift0099\'', 'grownup_id = ' + lit(P.gwen), 'created_at = now() - interval \'1 day\''])
      refused(P.gus, 'update public.gift_notes set ' + col, /permission denied/);
    const when = rows('owner', 'select created_at < updated_at as later from public.gift_notes where gift_id = \'gift0001\'')[0];
    assert.equal(when.later, true, 'a change keeps when the note was written and stamps when it changed');

    // One note a gift; a note has words, at most 500 letters; a gift id looks like the app's own.
    refused(P.gwen, note(P.pip, 'gift0001', 'Another note'), /duplicate key/);
    refused(P.gus, note(P.pip, 'gift0006', '   '), /check constraint/);
    refused(P.gus, note(P.pip, 'gift0007', 'x'.repeat(501)), /check constraint/);
    refused(P.gus, note(P.pip, 'Not An Id', 'x'), /check constraint/);
    assert.equal(changed(P.gwen, note(P.pip, 'gift0008', 'x'.repeat(500))), 1);

    // Running the script again keeps every note.
    const r = psql(DB, ['-f', NOTES]); assert.ok(r.ok, r.err);
    assert.equal(notes(P.gus).length, 2);

    // At most 5,000 notes for one reader; another reader is not affected.
    run('owner', 'set local session_replication_role = replica; insert into public.gift_notes (kid_id, gift_id, note) select ' + lit(P.pip) +
      ', \'bulk\' || lpad(g::text, 6, \'0\'), \'x\' from generate_series(1, 4997) g');
    assert.equal(changed(P.gus, note(P.pip, 'gift0010', 'The 5,000th')), 1);
    refused(P.gus, note(P.pip, 'gift0011', 'One too many'), /too many gift notes/);
    assert.equal(changed(P.ned, note(P.nia, 'gift0012', 'Fine')), 1);
    run('owner', 'delete from public.gift_notes where gift_id like \'bulk%\'');

    // Gus removes his own note; Gwen's stays.
    assert.equal(changed(P.gus, 'delete from public.gift_notes where gift_id = \'gift0010\''), 1);
    assert.deepEqual(notes(P.gus).map(n => [n.gift_id, n.grownup_id]), [['gift0001', P.gus], ['gift0008', P.gwen]]);
    // A grown-up's removed sign-in keeps their notes, unsigned; removing a reader removes hers, and only hers.
    run('owner', 'delete from auth.users where id = ' + lit(P.gwen));
    assert.deepEqual(notes(P.gus).map(n => [n.gift_id, n.grownup_id]), [['gift0001', P.gus], ['gift0008', null]]);
    run('owner', 'delete from public.kids where id = ' + lit(P.pip));
    assert.deepEqual(notes(P.gus), []);
    assert.equal(notes(P.ned).length, 1);
  });
  // Who changed what (supabase/006_change_log.sql). A fresh cast: the Keepers (grown-ups Kay and Kip, reader Kit) and
  // the Strangers (grown-up Sam, reader Sue).
  test('recent changes: the database writes down who changed which setting and what changed; only her family\'s grown-ups can read it, and nobody can write it', () => {
    P.kay = signup('kay@example.com', ownerInvite('Keepers'), 'Kay').id;
    P.kip = signup('kip@example.com', rpc(P.kay, 'create_invite(admin => false)').code, 'Kip').id;
    P.sam = signup('sam@example.com', ownerInvite('Strangers'), 'Sam').id;
    P.kit = rpc(P.kay, 'create_kid(\'Kit\', \'kit\', \'falcon-77\')').kid.id;
    P.sue = rpc(P.sam, 'create_kid(\'Sue\', \'sue\', \'robin-8888\')').kid.id;
    P.kitPad = device(); P.suePad = device();
    assert.equal(rpc(P.kitPad, 'kid_sign_in(\'kit\', \'falcon-77\')').ok, true);
    assert.equal(rpc(P.suePad, 'kid_sign_in(\'sue\', \'robin-8888\')').ok, true);
    const log = who => rows(who, 'select key, before, after, by_name, by_reader, by_user from public.setting_changes order by id');
    let t = 0;
    const at = () => new Date(Date.UTC(2026, 11, 1, 12, 0, t++)).toISOString();
    // Saved the way the app saves a setting: { v: its value }.
    const save = (who, kid, key, value) => assert.equal(changed(who, upsert(kid, 'setting', key, { v: value }, at())), 1);

    // Kay sets up the reward rules (a new setting: no before), then Kip changes two of them.
    const rules = { on: true, every: 10, perPoint: 1, minutes: 30, toJar: 0, updatedAt: '2026-12-01T12:00:00.000Z' };
    save(P.kay, P.kit, 'reward', rules);
    save(P.kip, P.kit, 'reward', Object.assign({}, rules, { every: 20, minutes: 45, updatedAt: '2026-12-02T12:00:00.000Z' }));
    // A save that changes only the stamp, or nothing, isn't a change.
    save(P.kip, P.kit, 'reward', Object.assign({}, rules, { every: 20, minutes: 45, updatedAt: '2026-12-03T12:00:00.000Z' }));
    // Kit, on her own iPad, puts 10 points into the jar and changes her color; her game saves aren't recorded.
    save(P.kitPad, P.kit, 'reward', Object.assign({}, rules, { every: 20, minutes: 45, toJar: 1, updatedAt: '2026-12-04T12:00:00.000Z' }));
    save(P.kitPad, P.kit, 'accent', 'emerald');
    save(P.kitPad, P.kit, 'accent', 'plum');
    save(P.kitPad, P.kit, 'arcade', { E1M1: 900 });
    // Kay gives her a gift; then takes it back. Only that gift is kept, not the whole list.
    const old = { id: 'gift0001', at: '2026-11-01T12:00:00.000Z', from: 'Dad', minutes: 15, dollars: 0 };
    const gift = { id: 'gift0002', at: '2026-12-05T12:00:00.000Z', from: 'Mom', minutes: 0, dollars: 5 };
    save(P.kay, P.kit, 'gifts', [old]);
    save(P.kay, P.kit, 'gifts', [gift, old]);
    save(P.kay, P.kit, 'gifts', [Object.assign({}, gift, { undone: '2026-12-05T13:00:00.000Z' }), old]);
    // An older copy arriving late never replaces a newer one, so it isn't recorded either.
    assert.equal(changed(P.kip, upsert(P.kit, 'setting', 'accent', { v: 'sunset' }, '2026-11-01T00:00:00.000Z')), 0);

    const kit = log(P.kay);
    const gifts = kit.filter(c => c.key === 'gifts');
    assert.deepEqual(kit.map(c => [c.key, c.by_name, c.by_reader]), [
      ['reward', 'Kay', false], ['reward', 'Kip', false], ['reward', 'Kit', true],
      ['accent', 'Kit', true], ['accent', 'Kit', true], ['gifts', 'Kay', false], ['gifts', 'Kay', false], ['gifts', 'Kay', false]]);
    assert.deepEqual([kit[0].before, kit[0].after], [null, rules]);
    assert.deepEqual([kit[1].before, kit[1].after], [{ every: 10, minutes: 30 }, { every: 20, minutes: 45 }], 'only what changed, without the stamp');
    assert.deepEqual([kit[2].before, kit[2].after], [{ toJar: 0 }, { toJar: 1 }]);
    assert.deepEqual([kit[3].before, kit[3].after, kit[4].before, kit[4].after], [null, 'emerald', 'emerald', 'plum']);
    assert.deepEqual([gifts[1].before, gifts[1].after], [[], [gift]], 'one new gift');
    assert.deepEqual([gifts[2].before, gifts[2].after], [[gift], [Object.assign({}, gift, { undone: '2026-12-05T13:00:00.000Z' })]]);
    assert.equal(kit[1].by_user, P.kip);

    // Both her grown-ups read it. Her iPad, the other family, its reader's device and a visitor see nothing.
    assert.deepEqual(log(P.kip), kit);
    for (const who of [P.kitPad, P.sam, P.suePad, device()]) assert.deepEqual(log(who), []);
    refused('anon', 'select * from public.setting_changes', /permission denied/);
    // Nobody can write, change or remove a record, not even her grown-ups.
    for (const who of [P.kay, P.kitPad, P.sam]) {
      refused(who, 'insert into public.setting_changes (kid_id, key) values (' + lit(P.kit) + ', \'reward\')', /permission denied/);
      refused(who, 'update public.setting_changes set by_name = \'Nobody\'', /permission denied/);
      refused(who, 'delete from public.setting_changes', /permission denied/);
    }
    // The other family's changes are theirs alone.
    save(P.sam, P.sue, 'pets', false);
    assert.deepEqual(log(P.sam).map(c => [c.key, c.by_name]), [['pets', 'Sam']]);
    assert.equal(log(P.kay).length, kit.length);

    // Running the script again keeps every record.
    const r = psql(DB, ['-f', CHANGES]); assert.ok(r.ok, r.err);
    assert.equal(log(P.kay).length, kit.length);

    // A change too big to be a person's is noted without its contents.
    save(P.kay, P.kit, 'piano', Object.fromEntries(Array.from({ length: 1500 }, (_, i) => [new Date(Date.UTC(2023, 0, 1) + i * 864e5).toISOString().slice(0, 10), 2])));
    assert.deepEqual(log(P.kay).slice(-1).map(c => [c.key, c.after]), [['piano', '(too big to show)']]);

    // 90 days, and at most 3,000 for one reader; the other family's are not touched.
    run('owner', 'update public.setting_changes set at = now() - interval \'91 days\' where kid_id = ' + lit(P.kit) + ' and key = \'accent\'');
    run('owner', 'insert into public.setting_changes (kid_id, key, after) select ' + lit(P.kit) + ', \'pets\', \'true\'::jsonb from generate_series(1, 3100)');
    save(P.kip, P.kit, 'pets', false);
    const kept = rows('owner', 'select key from public.setting_changes where kid_id = ' + lit(P.kit) + ' order by id');
    assert.equal(kept.length, 3000);
    assert.equal(kept.filter(c => c.key === 'accent').length, 0);
    assert.equal(log(P.sam).length, 1);

    // A grown-up's removed sign-in keeps their changes, with their name; removing a reader removes hers.
    run('owner', 'delete from auth.users where id = ' + lit(P.kip));
    assert.ok(rows('owner', 'select by_user from public.setting_changes where by_name = \'Kip\'').every(c => c.by_user === null));
    run('owner', 'delete from public.kids where id = ' + lit(P.kit));
    assert.equal(rows('owner', 'select 1 from public.setting_changes where kid_id = ' + lit(P.kit)).length, 0);
    assert.equal(log(P.sam).length, 1);
  });
}
