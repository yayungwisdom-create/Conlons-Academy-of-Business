/* Admin: website controls.
 *  - Admissions: open / close applications by hand and set a deadline. The database refuses new applications after the
 *    deadline (server time), and the public site shows a "closed" message with a next-batch sign-up.
 *  - Announcements: post, edit, pin and delete the notices shown on the public site. */
window.CABS_SITE = (() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const WAT = 3600000;                                   // fixed UTC+1: deadlines are set and shown in Nigeria time
const CATEGORIES = ['Admissions', 'Deadline', 'Notice', 'Event', 'News'];
const DEFAULTS = {
  cohort: 'March 2027', title: 'Admissions are currently closed',
  message: 'Thank you for your interest in Conlons Academy. Applications for this cohort are now closed. Please watch out for the next batch: follow our announcements and WhatsApp updates, or leave your details below and we will tell you the moment applications reopen.',
  nextBatch: ''
};
let A = null, adm = null, anns = [], editing = null;

function init(api) {
  A = api;
  A.db.ref('site/admissions').on('value', s => { adm = s.val() || {}; A.refresh('admissions'); }, () => {});
  A.db.ref('announcements').orderByChild('createdAt').limitToLast(200).on('value', s => {
    anns = []; s.forEach(c => { const v = c.val(); if (v) anns.push(Object.assign({ id: c.key }, v)); });
    anns.sort((a, b) => (b.pinned === true) - (a.pinned === true) || (b.createdAt || 0) - (a.createdAt || 0)); A.refresh('announcements');
  }, () => {});
}

/* ===================================================================== admissions */
const watText = ms => new Date(ms).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Africa/Lagos' }) + ' (Nigeria time)';
const toInput = ms => new Date(ms + WAT).toISOString().slice(0, 16);                    // value for <input type="datetime-local"> in Nigeria time
const fromInput = v => Date.parse(v + ':00+01:00');
function status() {
  const a = adm || {}, dl = typeof a.deadline === 'number' ? a.deadline : null, now = Date.now();
  if (a.closed === true) return { open: false, why: 'Closed manually', dl };
  if (dl && now >= dl) return { open: false, why: 'Deadline passed', dl };
  return { open: true, why: dl ? 'Open until the deadline' : 'Open (no deadline set)', dl };
}
function left(ms) { const d = Math.floor((ms - Date.now()) / 864e5), h = Math.floor((ms - Date.now()) % 864e5 / 36e5); return d > 0 ? `${d} day${d === 1 ? '' : 's'} left` : `${Math.max(h, 0)} hour${h === 1 ? '' : 's'} left`; }

function statusStrip() {
  if (adm === null) return '';
  const st = status();
  return `<div class="admstrip ${st.open ? 'on' : 'off'}"><span><b>Admissions are ${st.open ? 'OPEN' : 'CLOSED'}</b> · ${esc(st.why)}${st.open && st.dl ? ` · closes ${esc(watText(st.dl))} (${left(st.dl)})` : ''}</span><button type="button" class="btn-s" data-go="admissions">Manage</button></div>`;
}

function viewAdmissions(el) {
  if (adm === null) { el.innerHTML = '<div class="empty"><b>Loading…</b></div>'; return; }
  const a = Object.assign({}, DEFAULTS, adm), st = status();
  el.innerHTML = `<div class="admhero ${st.open ? 'on' : 'off'}"><div><small>Applications are currently</small><h2>${st.open ? 'OPEN' : 'CLOSED'}</h2><p>${esc(st.why)}${st.dl ? ` · deadline ${esc(watText(st.dl))}${st.open ? ` (${left(st.dl)})` : ''}` : ''}</p></div>
    <div class="row" style="margin:0">${st.open ? '<button type="button" class="btn-s dng" data-adm="close">Close admissions now</button>' : '<button type="button" class="btn-s pri" data-adm="reopen">Reopen admissions</button>'}</div></div>
  <div class="cols"><section class="card-a"><h2>Admission settings</h2>
    <label class="ff w"><small>Cohort / intake name</small><input id="aCohort" value="${esc(a.cohort)}" maxlength="60"><em>Shown on the site, for example “March 2027”.</em></label>
    <label class="ff w"><small>Applications close on (Nigeria time)</small><input id="aDeadline" type="datetime-local" value="${typeof adm.deadline === 'number' ? toInput(adm.deadline) : ''}"><em>The form closes automatically at this moment. The database itself refuses applications after it, so it cannot be bypassed. Leave empty for no deadline.</em></label>
    <label class="sw"><input type="checkbox" id="aOpen" ${adm.closed === true ? '' : 'checked'}><span>Admissions are open (untick to close now, whatever the deadline)</span></label>
    <h3 class="tg">Message shown when admissions are closed</h3>
    <label class="ff w"><small>Heading</small><input id="aTitle" value="${esc(a.title)}" maxlength="120"></label>
    <label class="ff w"><small>Message</small><textarea id="aMsg" rows="5" maxlength="800">${esc(a.message)}</textarea></label>
    <label class="ff w"><small>Next batch note (optional)</small><input id="aNext" value="${esc(a.nextBatch)}" maxlength="200" placeholder="e.g. The next intake opens in September 2027."></label>
    <div class="row"><button type="button" class="btn-s pri" data-adm="save">Save admission settings</button></div></section>
  <section class="card-a"><h2>How it works</h2><ul class="mut-list"><li>Visitors see <b>“Admissions open”</b> with the deadline and a countdown while applications are open.</li><li>At the deadline (or when you close admissions) the application form is replaced by your closed message and a <b>notify me</b> sign-up. Sign-ups appear under <b>Interest list</b>.</li><li>Reopen admissions by setting a new deadline (or clearing it) and ticking “Admissions are open”.</li><li>Post a notice about the deadline under <b>Announcements</b>.</li></ul></section></div>`;
}

function saveAdmissions(overrides) {
  const open = overrides && 'open' in overrides ? overrides.open : $('#aOpen').checked;
  const raw = $('#aDeadline') ? $('#aDeadline').value : '', dl = raw ? fromInput(raw) : (adm && typeof adm.deadline === 'number' && overrides ? adm.deadline : null);
  if (open && dl && dl <= Date.now()) return A.toast('Check the deadline', 'The deadline is in the past. Set a later date, or clear it, before opening admissions.');
  const g = (id, key) => ($('#' + id) ? $('#' + id).value.trim() : ((adm && adm[key]) || DEFAULTS[key] || ''));
  const rec = { closed: !open, cohort: g('aCohort', 'cohort') || DEFAULTS.cohort, title: g('aTitle', 'title') || DEFAULTS.title, message: g('aMsg', 'message') || DEFAULTS.message, nextBatch: g('aNext', 'nextBatch'), by: A.user.email, updatedAt: A.TS };
  if (dl) rec.deadline = dl;
  A.db.ref('site/admissions').set(rec).then(() => A.toast(open ? 'Admissions open' : 'Admissions closed', open ? 'The application form is live.' : 'Visitors now see the closed message.')).catch(A.fail('save admissions'));
}

/* ===================================================================== announcements */
const dateText = ms => ms ? new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
function viewAnnouncements(el) {
  el.innerHTML = `<div class="ob-head"><b>${anns.length} announcement${anns.length === 1 ? '' : 's'}</b><button type="button" class="btn-s pri" data-an="new">+ New announcement</button></div>
  ${anns.length ? `<div class="hlist">${anns.map(a => `<button type="button" class="trow" data-an="edit" data-id="${esc(a.id)}"><b>${a.pinned ? '📌 ' : ''}${esc(a.title)} <span class="tag ${a.category === 'Deadline' ? 't3' : ''}">${esc(a.category || 'News')}</span></b><small>${esc(dateText(a.createdAt))} · ${esc((a.body || '').replace(/\s+/g, ' ').slice(0, 110))}</small></button>`).join('')}</div>` : '<div class="empty"><b>No announcements yet</b><p>Post admissions notices, deadlines and news. They appear on the Announcements page and the home page.</p></div>'}`;
}
function openEditor(id) {
  const a = id ? anns.find(x => x.id === id) : null; if (id && !a) return;
  editing = id || null;
  const d = a || { title: '', body: '', category: 'Admissions', pinned: false, link: '', linkText: '' };
  $('#dBody').innerHTML = `<div class="dh"><div><small>Announcements</small><h2>${a ? 'Edit announcement' : 'New announcement'}</h2><span class="mut">Published to the website immediately.</span></div><button class="x" data-x aria-label="Close">×</button></div>
  <form class="dc" id="anForm" novalidate>
    <label class="ff w"><small>Title *</small><input name="title" value="${esc(d.title)}" maxlength="160" required></label>
    <div class="fgrid2"><label class="ff"><small>Category</small><select name="category">${CATEGORIES.map(c => `<option ${d.category === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
      <label class="sw" style="align-self:end"><input type="checkbox" name="pinned" ${d.pinned ? 'checked' : ''}><span>Pin to the top</span></label></div>
    <label class="ff w"><small>Message *</small><textarea name="body" rows="9" maxlength="4000" required>${esc(d.body)}</textarea><em>Leave a blank line between paragraphs.</em></label>
    <div class="fgrid2"><label class="ff"><small>Button link (optional, https://)</small><input name="link" type="url" value="${esc(d.link || '')}" maxlength="300" placeholder="https://"></label>
      <label class="ff"><small>Button text</small><input name="linkText" value="${esc(d.linkText || '')}" maxlength="60" placeholder="Learn more"></label></div>
    <p class="formerr" id="anErr" role="alert" hidden></p>
    <div class="row"><button class="btn-s pri" type="submit" id="anSave">${a ? 'Save changes' : 'Publish'}</button><button class="btn-s" type="button" data-x>Cancel</button>${a ? '<button class="btn-s dng" type="button" data-an="delete">Delete</button>' : ''}</div></form>`;
  A.showDrawer();
}
function saveAnnouncement(form) {
  const f = new FormData(form), get = n => String(f.get(n) || '').trim(), err = $('#anErr'), link = get('link');
  const bad = get('title').length < 3 ? 'Enter a title.' : !get('body') ? 'Enter the message.' : link && !/^https:\/\//i.test(link) ? 'The link must start with https://' : '';
  if (bad) { err.textContent = bad; err.hidden = false; return; }
  const old = editing ? anns.find(x => x.id === editing) : null, id = editing || A.db.ref('announcements').push().key;
  const rec = { title: get('title'), body: get('body'), category: get('category'), pinned: f.get('pinned') === 'on', author: A.user.email, createdAt: old ? old.createdAt : A.TS, updatedAt: A.TS };
  if (link) { rec.link = link; rec.linkText = get('linkText'); }
  $('#anSave').disabled = true;
  A.db.ref('announcements/' + id).set(rec).then(() => { A.toast(old ? 'Saved' : 'Published', rec.title); A.closeDrawer(); })
    .catch(e => { $('#anSave').disabled = false; err.textContent = 'Could not save: ' + e.message; err.hidden = false; });
}

/* ===================================================================== events */
document.addEventListener('click', e => {
  if (!A) return;
  const t = e.target.closest('[data-adm],[data-an],[data-go]'); if (!t) return;
  if (t.dataset.go) return A.go(t.dataset.go);
  if (t.dataset.adm === 'save') return saveAdmissions();
  if (t.dataset.adm === 'close') { if (confirm('Close admissions now? Visitors will see the closed message immediately.')) saveAdmissions({ open: false }); return; }
  if (t.dataset.adm === 'reopen') { if (adm && typeof adm.deadline === 'number' && adm.deadline <= Date.now()) return A.toast('Set a new deadline first', 'The old deadline has passed. Choose a later date below (or clear it), tick “Admissions are open” and save.'); return saveAdmissions({ open: true }); }
  if (t.dataset.an === 'new') return openEditor(null);
  if (t.dataset.an === 'edit') return openEditor(t.dataset.id);
  if (t.dataset.an === 'delete' && editing && confirm('Delete this announcement? It disappears from the website.')) { const id = editing; A.closeDrawer(); A.db.ref('announcements/' + id).remove().then(() => A.toast('Deleted', 'Announcement removed.')).catch(A.fail('delete')); }
});
document.addEventListener('submit', e => { if (e.target.id === 'anForm') { e.preventDefault(); saveAnnouncement(e.target); } });

return { init, viewAdmissions, viewAnnouncements, statusStrip };
})();
