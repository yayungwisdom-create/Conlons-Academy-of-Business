/* Admissions status (open / closed / deadline), controlled from the admin dashboard (Admissions).
   Pages mark what to show with data attributes:
     [data-adm-open] / [data-adm-closed]  blocks shown only while admissions are open / closed
     [data-adm="util|badge|cta|deadline|title|message|nextBatch"]  text that is filled in automatically
   The database rules enforce the deadline on the server, so this script only controls what visitors SEE. */
(() => {
  'use strict';
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const DEFAULTS = {
    cohort: 'March 2027',
    title: 'Admissions are currently closed',
    message: 'Thank you for your interest in Conlons Academy. Applications for this cohort are now closed. Please watch out for the next batch: follow our announcements and WhatsApp updates, or leave your details below and we will tell you the moment applications reopen.',
    nextBatch: ''
  };
  const CACHE = 'cabs_adm', TTL = 60 * 1000;
  let state = Object.assign({ closed: false }, DEFAULTS);

  const fmt = ms => new Date(ms).toLocaleString('en-GB', { dateStyle: 'long', timeStyle: 'short', timeZone: 'Africa/Lagos' }) + ' (Nigeria time)';
  const isClosed = s => s.closed === true || (typeof s.deadline === 'number' && Date.now() >= s.deadline);
  const merge = raw => { const s = Object.assign({}, DEFAULTS, raw || {}); Object.keys(DEFAULTS).forEach(k => { if (!s[k]) s[k] = DEFAULTS[k]; }); return s; };
  function countdown(ms) {
    const left = ms - Date.now(), d = Math.floor(left / 864e5), h = Math.floor(left % 864e5 / 36e5), m = Math.floor(left % 36e5 / 6e4);
    return d > 0 ? `${d} day${d === 1 ? '' : 's'} left` : h > 0 ? `${h}h ${m}m left` : `${Math.max(m, 1)} min left`;
  }
  function paint() {
    const closed = isClosed(state), dl = typeof state.deadline === 'number' ? state.deadline : null;
    $$('[data-adm-open]').forEach(e => { e.hidden = closed; });
    $$('[data-adm-closed]').forEach(e => { e.hidden = !closed; });
    const set = (k, v) => $$(`[data-adm="${k}"]`).forEach(e => { e.textContent = v; });
    set('title', state.title); set('message', state.message);
    $$('[data-adm="nextBatch"]').forEach(e => { e.textContent = state.nextBatch; e.hidden = !state.nextBatch; });
    set('util', closed ? 'Admissions closed · watch for the next batch' : `Admissions open · ${state.cohort} cohort · Nigeria, Ghana & UK pathways`);
    set('badge', closed ? 'Admissions closed · next batch coming' : `Admissions open · ${state.cohort} cohort`);
    $$('[data-adm="cta"]').forEach(a => { a.querySelector('.cta-t').textContent = closed ? 'Admissions closed: see announcements' : `Apply for ${state.cohort}`; a.href = closed ? 'announcements.html' : 'apply.html'; });
    $$('[data-adm="deadline"]').forEach(e => {
      e.hidden = closed || !dl;
      if (!e.hidden) e.innerHTML = `<b>Applications close on ${fmt(dl)}</b> · ${countdown(dl)}`;
    });
    document.documentElement.classList.toggle('adm-closed', closed);
  }
  async function load(fresh) {
    try {
      const cached = !fresh && JSON.parse(sessionStorage.getItem(CACHE) || 'null');
      if (cached && Date.now() - cached.at < TTL) state = merge(cached.data);
      else { const raw = await window.CABS_REST.get('site/admissions'); state = merge(raw); try { sessionStorage.setItem(CACHE, JSON.stringify({ at: Date.now(), data: raw })); } catch (_) {} }
    } catch (_) { /* unreachable: keep showing "open"; the server still enforces the real status */ }
    paint(); return Object.assign({ closed: isClosed(state) }, state);
  }
  window.CABS_ADMISSIONS = { check: () => load(true), state: () => Object.assign({ closed: isClosed(state) }, state), paint };
  load(false);
  setInterval(paint, 60000);
})();
