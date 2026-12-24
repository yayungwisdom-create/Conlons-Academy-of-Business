/* Reads public data from Firebase Realtime Database over plain HTTPS (no SDK needed), so pages that only DISPLAY
   data (programmes, announcements, admissions status) stay light. Writes always go through the SDK (forms.js). */
window.CABS_REST = (() => {
  'use strict';
  const base = () => String((window.CABS_CONFIG && window.CABS_CONFIG.firebase.databaseURL) || '').replace(/\/$/, '');
  async function get(path, query) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 8000);
    try {
      const res = await fetch(`${base()}/${path}.json${query ? '?' + query : ''}`, { signal: ctl.signal });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally { clearTimeout(timer); }
  }
  return { get };
})();
