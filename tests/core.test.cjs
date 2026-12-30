const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const C=require('../docs/core.js');
const books=[{book_id:'b1',title:'One',author:'A',year:'2020',ar_points:'10'},{book_id:'b2',title:'Two',author:'B',year:'2021',ar_points:''}];
test('finishing a book never awards quiz points; unknown values remain unknown',()=>{
 const records={b1:C.entry({id:'b1',status:'finished',finishedDate:'2026-10-06'}),b2:C.entry({id:'b2',status:'finished',finishedDate:'2026-10-06'})};
 const m=C.metrics(books,records,'2026');assert.equal(m.earned,0);assert.equal(m.potential,10);assert.equal(m.awaiting,2);assert.equal(m.unknown,1);assert.equal(m.finished,2);
});
test('a recorded zero is a quiz result, not an unrecorded quiz',()=>{
 const m=C.metrics(books,{b1:C.entry({id:'b1',status:'finished',earnedPoints:0,quizDate:'2026-10-06'})});
 assert.equal(m.earned,0);assert.equal(m.awaiting,0);assert.equal(m.potential,0);
});
test('quiz dates and finish dates use their own periods; edits do not double count',()=>{
 const records={b1:C.entry({id:'b1',status:'finished',finishedDate:'2025-12-31',earnedPoints:7.5,quizDate:'2026-01-02'})};
 assert.equal(C.metrics(books,records,'2025').finished,1);assert.equal(C.metrics(books,records,'2025').earned,0);
 assert.equal(C.metrics(books,records,'2026').finished,0);assert.equal(C.metrics(books,records,'2026').months[0],7.5);
 records.b1.earnedPoints=8;assert.equal(C.metrics(books,records).earned,8);
});
test('undated historical completions count only in all time',()=>{
 const r={b1:C.entry({id:'b1',status:'finished'})};assert.equal(C.metrics(books,r).finished,1);assert.equal(C.metrics(books,r,'2026').finished,0);assert.equal(C.metrics(books,r,'2026').undated,1);
});
test('round-trip backup keeps private notes, zero points, goals, and out-of-catalog records',()=>{
 const r=C.entry({id:'b1',note:'A note, with "quotes"\nand <markup>.',favorite:true,status:'reading',earnedPoints:0,quizDate:'2026-10-06',progress:25,updatedAt:'2026-10-06T12:00:00Z'});
 const out=C.parseBackup(JSON.parse(JSON.stringify({app:'reading-room',version:1,records:{b1:r,missing:{...r,id:'missing'}},settings:{goals:{2026:50}}})),books);
 assert.deepEqual(out.records.b1,r);assert.equal(out.unknown,1);assert.equal(out.records.missing.note,r.note);assert.equal(out.goals['2026'],50);
});
test('legacy reading-list checkmarks migrate without inventing earned points',()=>{
 const out=C.parseBackup({version:2,updated:'2026-10-01T00:00:00Z',books:{'one--a':{read:true,note:'Remember this'}}},books);
 assert.equal(out.records.b1.status,'finished');assert.equal(out.records.b1.note,'Remember this');assert.equal(out.records.b1.earnedPoints,null);
});
test('backup validation rejects invalid dates, points, formats, and unsafe IDs',()=>{
 const payload=v=>({app:'reading-room',version:1,records:{b1:v}});
 assert.throws(()=>C.parseBackup(payload({earnedPoints:-1}),books));assert.throws(()=>C.parseBackup(payload({earnedPoints:'abc'}),books));assert.throws(()=>C.parseBackup(payload({quizDate:'2026-02-30'}),books));assert.throws(()=>C.parseBackup({app:'reading-room',version:99,records:{}},books));assert.throws(()=>C.parseBackup({app:'reading-room',version:1,records:JSON.parse('{"__proto__":{}}')},books));
 assert.equal(C.day('2024-02-29'),'2024-02-29');assert.equal(C.day('2026-02-29'),'');
});
test('shipping catalog matches completed CSV coverage and unique persistent IDs',()=>{
 const context={window:{}};vm.runInNewContext(fs.readFileSync(require.resolve('../docs/catalog.js'),'utf8'),context);const rows=context.window.READING_CATALOG;
 assert.equal(rows.length,637);assert.equal(new Set(rows.map(r=>r.book_id)).size,637);assert.equal(rows.filter(r=>r.ar_points!=='').length,468);assert.ok(rows.every(r=>r.description));assert.ok(rows.filter(r=>r.ar_points!=='').every(r=>r.ar_source));
});

test('reading history: a quiz score counts as quizzed, and history books can carry an Open Library cover', () => {
  const r = C.entry({ id: 'mine:ar-0001', status: 'finished', finishedDate: '2026-10-01', quizScore: 90, quizDate: '2026-10-01' });
  assert.equal(r.quizScore, 90); assert.equal(C.entry({ quizScore: 120 }).quizScore, null); assert.equal(C.entry({ quizScore: '33.3' }).quizScore, 33.3);
  assert.equal(C.isBlank(C.entry({ quizScore: 80 })), false);
  const m = C.metrics([], { 'mine:ar-0001': r, 'mine:ar-0002': C.entry({ status: 'finished', finishedDate: '2026-10-02' }) }, '');
  assert.equal(m.finished, 2); assert.equal(m.awaiting, 1); assert.equal(m.earned, 0);
  assert.equal(C.customBook({ id: 'mine:ar-0001', title: 'Frindle', olCover: '9265167' }).olCover, '9265167');
  assert.equal(C.customBook({ id: 'mine:x', title: 'X', olCover: 'javascript:1' }).olCover, undefined);
  const file = C.exportBackup({ 'mine:ar-0001': r }, { goals: {} }, '2026-10-17T00:00:00Z', { 'mine:ar-0001': C.customBook({ id: 'mine:ar-0001', title: 'Frindle', olCover: '9265167' }) });
  const back = C.parseBackup(JSON.parse(JSON.stringify(file)), []);
  assert.equal(back.records['mine:ar-0001'].quizScore, 90); assert.equal(back.customBooks['mine:ar-0001'].olCover, '9265167');
  assert.throws(() => C.parseBackup({ app: 'reading-room', version: 1, records: { a: { quizScore: 300 } } }, []));
});

test('the time of day behind a date: kept as it happens, left alone by later edits, gone when the date moves', () => {
  const DAY = '2026-12-30', quarterPast10 = '2026-12-30T17:15:00.000Z', at8pm = '2026-12-31T03:00:00.000Z';   // both December 30 in Utah
  const change = (r, patch, at) => C.changed(r, patch, Date.parse(at), DAY);
  const reading = change(C.entry({ id: 'b1' }), { status: 'reading', startedDate: DAY }, quarterPast10);
  assert.equal(reading.startedAt, quarterPast10); assert.equal(reading.updatedAt, quarterPast10);
  // Her page number that evening is a newer copy of the book, but not a new start.
  const evening = change(reading, { progress: 40 }, at8pm);
  assert.equal(evening.startedAt, quarterPast10); assert.equal(evening.updatedAt, at8pm); assert.equal(evening.progress, 40);
  // Each of the four dates has its own time, and one change can set two (a quiz picked up from the school email).
  const quiz = change(evening, { status: 'finished', finishedDate: DAY, earnedPoints: 5, quizDate: DAY }, at8pm);
  assert.deepEqual([quiz.startedAt, quiz.finishedAt, quiz.quizAt], [quarterPast10, at8pm, at8pm]);
  assert.equal(change(quiz, { homePoints: 3, homeDate: DAY }, at8pm).homeAt, at8pm);
  // A date for another day never gets today's time, and a date moved off today loses the one it had.
  assert.equal('quizAt' in change(evening, { earnedPoints: 5, quizDate: '2026-12-29' }, at8pm), false);
  assert.equal('startedAt' in change(evening, { startedDate: '2026-12-28' }, at8pm), false);
  assert.equal('startedAt' in change(evening, { startedDate: '' }, at8pm), false);
});

test('the times travel with a book, and a record from before them keeps its shape', () => {
  const at = '2026-12-30T17:15:00.000Z';
  const r = C.entry({ id: 'b1', status: 'finished', finishedDate: '2026-12-30', finishedAt: at, updatedAt: at });
  assert.equal(r.finishedAt, at);
  assert.deepEqual(C.cloudValue(JSON.parse(JSON.stringify(C.cloudRow('record', 'b1', r, at)))).value, r, 'through the family account');
  const file = JSON.parse(JSON.stringify(C.exportBackup({ b1: r }, { goals: {} }, at)));
  assert.deepEqual(C.parseBackup(file, books).records.b1, r, 'through a backup');
  // A time without its date, or one that isn't a time, is dropped; an older record gains nothing.
  assert.equal('quizAt' in C.entry({ id: 'b1', quizAt: at }), false);
  assert.equal('finishedAt' in C.entry({ id: 'b1', finishedDate: '2026-12-30', finishedAt: 'after dinner' }), false);
  assert.equal(Object.keys(C.entry({ id: 'b1', finishedDate: '2026-12-30' })).some(k => /^(started|finished|quiz|home)At$/.test(k)), false);
});
