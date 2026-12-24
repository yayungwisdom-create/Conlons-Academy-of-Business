/* Public forms: applications, enquiries, partnership requests, fee requests and "notify me" sign-ups.
   Records go to Firebase Realtime Database and appear instantly in the admin dashboard.
   Applicants send their supporting documents by e-mail, quoting the Application ID shown after they apply. */
(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const CFG = window.CABS_CONFIG || {};
const NODE = { application: 'applications', enquiry: 'enquiries', mou: 'mou', prospectus: 'prospectus', interest: 'interest' };
const TITLE = { application: 'New Application', enquiry: 'Website Enquiry', mou: 'Partnership (MOU) Enquiry', prospectus: 'Fee Schedule Request', interest: 'Next-batch Interest', duplicate: 'BLOCKED DUPLICATE application attempt' };
const LABEL = { fullName: 'Full legal name', email: 'Email', phone: 'WhatsApp / phone', institution: 'Current school / university / employer', country: 'Country of residence', sponsorship: 'Sponsorship', partner: 'Partner institution / pathway', diploma: 'Academic diploma', credential: 'Credential', attendance: 'Attendance mode' };
const DOCS = ['A valid student ID or national ID', 'Your academic certificate(s) and/or transcript', 'Your CV', 'A recent passport photograph'];
const EMAIL_OK = /^[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}$/;

const clean = s => String(s || '').replace(/[<>`]/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, 1500);
const rid = () => 'CABS-' + new Date().getFullYear() + '-' + Array.from(crypto.getRandomValues(new Uint8Array(4)), b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const timeout = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
const emailKey = e => String(e).trim().toLowerCase().replace(/\./g, ',');          // Firebase keys cannot contain "."
const phoneKey = p => String(p).replace(/\D/g, '').slice(-9);                      // last 9 digits: 0244 000 111 and +233 244 000 111 match

/* The e-mail the applicant sends their documents to, pre-filled with their Application ID. */
function documentsMailto(ref, data) {
  const subject = `Documents for Application ${ref} - ${data.fullName || ''}`.trim();
  const body = `Application ID: ${ref}\nFull name: ${data.fullName || ''}\nDiploma: ${data.diploma || ''}\n\nDocuments attached:\n${DOCS.map((d, i) => `${i + 1}. ${d}`).join('\n')}\n\n(Please attach the files to this email before sending.)`;
  return `mailto:${CFG.notifyEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

$$('form[data-form]').forEach(form => {
  const type = form.dataset.form;
  const out = form.parentNode.insertBefore(Object.assign(document.createElement('div'), { className: 'msg-slot', 'aria-live': 'polite' }), form);
  const opened = Date.now();
  const show = (cls, html) => { out.innerHTML = `<div class="msg ${cls}" role="${cls === 'er' ? 'alert' : 'status'}">${html}</div>`; out.scrollIntoView({ behavior: 'smooth', block: 'center' }); };
  const mailLink = () => `<a href="mailto:${esc(CFG.notifyEmail || '')}">${esc(CFG.notifyEmail || '')}</a>`;
  const closedNotice = () => { window.CABS_ADMISSIONS && window.CABS_ADMISSIONS.paint(); show('er', '<b>Admissions are currently closed.</b> Please watch out for the next batch: see our <a href="announcements.html">announcements</a>, or leave your details to be notified when applications reopen.'); };

  const flag = el => {
    const f = el.closest('.fld'); if (!f) return;
    const bad = !el.checkValidity(); f.classList.toggle('bad', bad); let e = $('.err', f);
    if (bad) { if (!e) { e = document.createElement('small'); e.className = 'err'; f.appendChild(e); } e.textContent = el.validationMessage; } else if (e) e.remove();
  };
  $$('input,select,textarea', form).forEach(el => {
    el.addEventListener('blur', () => el.value && flag(el));
    el.addEventListener('input', () => el.closest('.fld')?.classList.contains('bad') && flag(el));
  });

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const fields = $$('input,select,textarea', form), bad = fields.filter(el => !el.checkValidity()); fields.forEach(flag);
    if (bad.length) { bad[0].focus(); return show('er', 'Please complete the highlighted fields and try again.'); }
    if (form.elements.website.value || Date.now() - opened < 2500) return show('er', 'Submission blocked. Please try again.');
    const key = 'cabs_last_' + type, last = +localStorage.getItem(key) || 0;
    if (Date.now() - last < 45000) return show('er', 'You have just submitted this form. Please wait a minute before sending another.');
    if (type === 'application') {
      if (!EMAIL_OK.test(String(form.elements.email.value).trim())) return show('er', 'Please enter a simple email address (letters, numbers and . _ % + - only).');
      if (phoneKey(form.elements.phone.value).length < 7) return show('er', 'Please enter a valid phone / WhatsApp number.');
    }
    const db = window.CABS_DB && window.CABS_DB();
    if (!db) return show('er', `We could not connect to our admissions system. Check your internet connection and reload the page, or email ${mailLink()}.`);

    const btn = $('button[type=submit]', form), label = btn.innerHTML;
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Sending…';
    const reset = () => { btn.disabled = false; btn.innerHTML = label; };
    if (type === 'application' && window.CABS_ADMISSIONS) { const adm = await window.CABS_ADMISSIONS.check(); if (adm.closed) { reset(); return closedNotice(); } }

    const data = {};
    fields.forEach(el => {
      if (!el.name || el.name === 'website') return;
      if (el.type === 'checkbox') { if (el.checked) data[el.name] = true; } else if (el.value.trim()) data[el.name] = clean(el.value);
    });
    const ref = rid(), rec = Object.assign({}, data, { ref, status: 'new', seen: false, createdAt: firebase.database.ServerValue.TIMESTAMP });
    try {
      if (type === 'application') {
        /* One application per email address and per phone number: the claims are written in the same atomic update as the
           application, and the database rejects the whole write if either claim exists, the person is blocked, or admissions are closed. */
        rec.emailKey = emailKey(data.email); rec.phoneKey = phoneKey(data.phone);
        const id = db.ref(NODE.application).push().key, claim = { ref, createdAt: firebase.database.ServerValue.TIMESTAMP }, upd = {};
        upd['applications/' + id] = rec; upd['applicants/e_' + rec.emailKey] = claim; upd['applicants/p_' + rec.phoneKey] = claim;
        await timeout(db.ref().update(upd), 20000);
      } else await timeout(db.ref(NODE[type]).push(rec), 20000);
      try { localStorage.setItem(key, Date.now()); } catch (_) {}
      notify(type, ref, data);
      form.reset(); form.hidden = true; success(type, ref, data, false);
    } catch (err) {
      console.error('[Conlons] submission failed:', err);
      const denied = /permission/i.test((err && err.message) || '');
      if (denied && type === 'application') {                      // closed since the page loaded, already applied, or blocked
        reset();
        const adm = window.CABS_ADMISSIONS ? await window.CABS_ADMISSIONS.check() : { closed: false };
        if (adm.closed) return closedNotice();
        db.ref('attempts').push({ fullName: data.fullName, email: data.email, phone: data.phone, diploma: data.diploma || '', kind: 'duplicate', emailKey: emailKey(data.email), phoneKey: phoneKey(data.phone), ref, status: 'new', seen: false, createdAt: firebase.database.ServerValue.TIMESTAMP }).catch(() => {});
        notify('duplicate', ref, data).catch(() => {});
        return show('er', `<b>We could not accept this application.</b> An application using this email address or phone number has already been received, or this applicant cannot apply online. Each person may submit one application. To change your diploma or correct a mistake, please contact Admissions (WhatsApp ${esc('+233 200 833 688')} or ${esc('+44 7544 975 680')}, or ${mailLink()}) and we will help.`);
      }
      /* The online system could not confirm the save: send the form by e-mail instead so it is not lost. */
      const mailed = !denied && CFG.notifyEmail ? await timeout(notify(type, ref, data), 12000).catch(() => false) : false;
      if (mailed) { form.reset(); form.hidden = true; success(type, ref, data, true); return; }
      reset();
      show('er', denied ? 'Your submission was refused by the server. Please check your details and try again, or contact us directly.' : `We could not confirm that your form was sent. Please check your connection and try again, or email ${mailLink()}.`);
    }
  });

  /* e-mail copy to the admissions inbox (+ optional auto-reply to the sender); never blocks the submission */
  function notify(t, ref, data) {
    if (!CFG.notifyEmail) return Promise.resolve(false);
    const mail = Object.assign({}, data, { declared: data.declared ? 'Yes' : undefined, privacy: data.privacy ? 'Yes' : undefined, Reference: ref, _subject: `${TITLE[t]} - ${data.fullName || ref} (${ref})`, _template: 'table', _captcha: 'false' });
    if (CFG.autoReply && data.email && ['application', 'enquiry', 'prospectus', 'mou', 'interest'].includes(t)) {
      mail._replyto = data.email;
      mail._autoresponse = `Dear ${(data.fullName || '').split(' ')[0] || 'applicant'}, thank you for contacting Conlons Academy of Business and Sustainability. We have received your ${t === 'application' ? 'application' : t === 'prospectus' ? 'request for fee details' : 'message'} (reference ${ref}). ` +
        (t === 'application' ? `Please email your supporting documents to ${CFG.notifyEmail} with your Application ID (${ref}) in the subject line. ` : '') + 'Our Admissions Office will reply within two working days. WhatsApp: +233 200 833 688 or +44 7544 975 680.';
    }
    return fetch('https://formsubmit.co/ajax/' + CFG.notifyEmail, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(mail), keepalive: true, referrerPolicy: 'no-referrer' })
      .then(r => r.ok ? r.json().then(j => j.success === true || j.success === 'true') : false).catch(() => false);
  }

  function success(t, ref, data, viaEmail) {
    const first = esc((data.fullName || '').split(' ')[0]);
    const intro = { application: 'Your application has been received by the Admissions Office.', prospectus: 'Your request for the fee schedule has been received.', mou: 'Your partnership enquiry has been received by our leadership team.', interest: 'You are on our list. We will tell you as soon as the next batch opens.' }[t] || 'Your message has been received by the Admissions Office.';
    const warn = viaEmail ? `<p style="margin-top:.8rem"><b>Note:</b> our online system could not be reached just now, so your submission was sent to the Admissions Office by email instead. Please keep your reference number.</p>` : '';
    const docs = t === 'application' ? `<div class="next"><b>Next step: email your documents</b><p>Please email the documents below to ${mailLink()} and put your Application ID <b>${esc(ref)}</b> in the subject line.</p><ul>${DOCS.map(d => `<li>${esc(d)}</li>`).join('')}</ul>
      <p class="btnrow"><a class="btn btn-gold" id="docMail" href="${esc(documentsMailto(ref, data))}">Click here to email my documents</a><button class="btn btn-green" id="dl" type="button">Download my application (PDF)</button></p></div>` : '';
    show('ok', `<h3>Thank you, ${first}.</h3><p>${intro} ${t === 'interest' ? '' : 'Our team has been notified and will reply within two working days.'}</p><p style="margin-top:1rem">${t === 'application' ? 'Your Application ID' : 'Your reference number'}<br><span class="ref">${esc(ref)}</span></p>${warn}${docs}<p style="margin-top:1rem"><a href="index.html">Back to home</a></p>`);
    const dl = $('#dl');
    if (dl) dl.addEventListener('click', () => window.CABS_PDF(Object.keys(LABEL).filter(k => data[k]).map(k => [LABEL[k], data[k]]), ref, 'Application Form · March 2027 Intake'));
  }
});
})();
