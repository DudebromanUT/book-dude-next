/* Recent changes, for grown-ups: who changed which of her settings, when, and from what to what, over the last 90
 * days. The family account writes each change down itself, as the setting is saved (supabase/006_change_log.sql), so
 * it covers every grown-up's phone and her own devices. This reads it and says it in plain words (core.js changeLines).
 * It is one of the groups in a grown-up's Settings (more.js), and loads when that group is opened. */

import { C, esc, today, localDay, fmtDay } from './util.js';
import { BY_ID } from './books.js';
import { account, activeKid, activeKidName, isGrownup, call } from './cloud.js';
import { ACCENTS } from './more.js';

const SHOW = 100;
// What came back from the account for one reader: the rows, newest first, or why there are none ('missing': the
// script hasn't been run; 'offline': the account can't be reached).
const log = { kid: '', at: 0, rows: [], why: '', busy: false };

const names = { color: id => ACCENTS[id] || id, book: id => (BY_ID.get(id) || {}).title };
const time = iso => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const dayLabel = d => {
  const t = today(), y = localDay(new Date(Date.now() - 864e5).toISOString());
  return d === t ? 'Today' : d === y ? 'Yesterday' : fmtDay(d);
};
// Who made a change: a grown-up by first name, or the reader on her own device.
const who = r => (r.by_reader ? (r.by_name || 'She') + ', on her device' : r.by_name || 'A grown-up');

/** The changes worth showing, newest first: each with who, when and its sentences. */
export function changeList(rows) {
  const out = [];
  for (const r of rows) {
    const lines = C.changeLines(r.key, r.before, r.after, names);
    if (lines.length) out.push({ who: who(r), at: r.at, lines });
  }
  return out;
}

export function changesHtml() {
  const kid = activeKid();
  if (!account() || !isGrownup() || !kid) return '<p class="hint">Recent changes are kept in the family account. Sign in as a grown-up under Family and this device to see them.</p>';
  const lead = '<p class="hint">Every change to ' + esc(activeKidName() || 'her') + '’s settings in the last 90 days: who made it, when, and what it was before and after. Her own devices can’t see this.</p>';
  if (log.kid !== kid || (log.busy && !log.at)) return lead + '<p class="hint" id="changes-state">Loading…</p>';
  if (log.why === 'missing') return lead + '<p class="hint" id="changes-state">Not recording yet. To start, an admin runs supabase/006_change_log.sql once in the Supabase SQL Editor.</p>';
  if (log.why === 'offline' && !log.rows.length) return lead + '<p class="hint" id="changes-state">Can’t reach the family account right now. Try again in a minute.</p>';
  const list = changeList(log.rows).slice(0, SHOW);
  if (!list.length) return lead + '<p class="hint" id="changes-state">No changes yet. From now on, each one shows here.</p>';
  let html = lead, last = '';
  for (const c of list) {
    const d = localDay(c.at);
    if (d !== last) { html += (last ? '</ul>' : '') + '<h3 class="panel-sub">' + esc(dayLabel(d)) + '</h3><ul class="changes">'; last = d; }
    html += '<li><p class="change-who"><b>' + esc(c.who) + '</b> <span>' + esc(time(c.at)) + '</span></p>' +
      c.lines.map(l => '<p class="change-what">' + esc(l) + '</p>').join('') + '</li>';
  }
  return html + '</ul>';
}

/** Her changes from the account, at most once a minute unless `force`; `done` runs if anything changed. */
export async function loadChanges(force, done) {
  const kid = activeKid();
  if (!isGrownup() || !kid || log.busy) return;
  if (!force && log.kid === kid && Date.now() - log.at < 60000) return;
  log.busy = true;
  const before = JSON.stringify([log.kid, log.rows, log.why]);
  if (log.kid !== kid) Object.assign(log, { kid, at: 0, rows: [], why: '' });
  try {
    const r = await call('GET', '/rest/v1/setting_changes?select=key,before,after,by_name,by_reader,at&kid_id=eq.' + kid + '&order=at.desc,id.desc&limit=500');
    log.at = Date.now();
    if (r.status === 200 && Array.isArray(r.json)) Object.assign(log, { rows: r.json, why: '' });
    else if (r.status === 404 || (r.json && /PGRST205|42P01/.test(String(r.json.code)))) Object.assign(log, { rows: [], why: 'missing' });
    else log.why = 'offline';
  } catch (e) {
    log.at = Date.now();
    log.why = 'offline';
  } finally { log.busy = false; }
  if (done && JSON.stringify([log.kid, log.rows, log.why]) !== before) done();
}
