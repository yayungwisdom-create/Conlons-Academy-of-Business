/* Announcements posted from the admin dashboard: full list (announcements.html) and latest three (home page). */
(() => {
  'use strict';
  const list = document.getElementById('annList'), latest = document.getElementById('annLatest');
  if (!list && !latest) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const date = ms => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>';
  const PIN = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M14 3l7 7-3 1-3 3 .5 5-1.5 1.5-4-4-5 5-1-1 5-5-4-4L7 10l5 .5 3-3 1-3z"/></svg>';

  const paragraphs = t => String(t).split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  function card(a, short) {
    const body = short && a.body.length > 260 ? a.body.slice(0, 260).replace(/\s+\S*$/, '') + '…' : a.body;
    const link = a.link && /^https:\/\//.test(a.link) ? `<a class="btn btn-out btn-sm" href="${esc(a.link)}" target="_blank" rel="noopener">${esc(a.linkText || 'Learn more')}</a>` : '';
    return `<article class="ann${a.pinned ? ' pin' : ''}" id="a-${esc(a.id)}"><div class="ann-h"><span class="chip c-${esc((a.category || 'News').toLowerCase())}">${esc(a.category || 'News')}</span>${a.pinned ? `<span class="ann-pin">${PIN} Pinned</span>` : ''}<time datetime="${new Date(a.createdAt).toISOString()}">${date(a.createdAt)}</time></div>
      <h3>${esc(a.title)}</h3><div class="ann-b">${paragraphs(body)}</div>
      <div class="ann-f">${short ? `<a class="btn btn-navy btn-sm" href="announcements.html#a-${esc(a.id)}">Read more</a>` : link}<button type="button" class="btn-share" data-share="${esc(a.id)}" aria-label="Share this announcement">${SHARE} Share</button></div></article>`;
  }
  async function load() {
    try {
      const raw = await window.CABS_REST.get('announcements', 'orderBy="createdAt"&limitToLast=50');
      return Object.keys(raw || {}).map(id => Object.assign({ id }, raw[id])).filter(a => a && a.title && a.body)
        .sort((a, b) => (b.pinned === true) - (a.pinned === true) || b.createdAt - a.createdAt);
    } catch (_) { return null; }
  }
  load().then(items => {
    const empty = msg => `<div class="empty"><p>${msg}</p></div>`;
    if (items === null) { if (list) list.innerHTML = empty('We could not load announcements right now. Please refresh, or follow us on WhatsApp for updates.'); if (latest) latest.closest('section').hidden = true; return; }
    if (list) { list.innerHTML = items.length ? items.map(a => card(a, false)).join('') : empty('No announcements yet. Please check back soon, or message us on WhatsApp.'); if (location.hash.startsWith('#a-')) { const t = document.getElementById(location.hash.slice(1)); if (t) { t.scrollIntoView({ block: 'center' }); t.classList.add('hl'); } } }
    if (latest) { if (!items.length) latest.closest('section').hidden = true; else latest.innerHTML = items.slice(0, 3).map(a => card(a, true)).join(''); }
    window.__annItems = items;
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-share]'); if (!b) return;
    const a = (window.__annItems || []).find(x => x.id === b.dataset.share); if (!a) return;
    const url = new URL('announcements.html#a-' + a.id, location.href).href, text = `${a.title}: Conlons Academy`;
    if (navigator.share) navigator.share({ title: a.title, text, url }).catch(() => {});
    else window.open('https://wa.me/?text=' + encodeURIComponent(text + ' ' + url), '_blank', 'noopener');
  });
})();
