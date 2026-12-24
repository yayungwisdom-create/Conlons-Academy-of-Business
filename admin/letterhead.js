/* The school's official letterhead (from the printed letterhead design) used for every email and PDF letter.
 * - emailHTML(): inline-styled, table-based HTML that survives being pasted into Gmail and other mail apps.
 * - pageHTML():  a full A4 page (with "Page 1 of 1" footer) for printing or saving as a PDF letter.
 * - plainHeader(): the same header as plain text for plain-text emails. */
window.CABS_LETTER = (() => {
'use strict';
const NAVY = '#0e2358', GREEN = '#1b6b3c', GOLD = '#b8934a';
const ORG = {
  name: 'CONLONS ACADEMY OF BUSINESS AND SUSTAINABILITY LTD',
  tagline: 'EXECUTIVE EDUCATION • SUSTAINABLE DEVELOPMENT • FRONTIER TECH • INDUSTRIAL OPERATIONS • APPLIED RESEARCH',
  reg: ['CAC Reg: RC9978394', 'Federal Republic of Nigeria'],
  office: ['77 Ajewole street, Off Governors Road,', 'Ikotun, Egbe,', 'Lagos State, Nigeria'],
  contact: ['Email: conlonsacademy@gmail.com', 'Tel: +447544975680 UK | +233200833688 Gh'],
  site: 'www.conlonsacademy.com'
};
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function header(o) {
  const th = 'padding:7px 10px;font-size:12.5px;font-weight:bold;color:#1e2a44;text-align:left;background:#f4f7fb;border-bottom:1px solid #dbe2ee;';
  const td = 'padding:9px 10px;font-size:12.5px;color:#4b5671;line-height:1.5;vertical-align:top;';
  const reg = `<b style="color:#1e2a44">CAC Reg:</b>${esc(ORG.reg[0].slice(8))}<br>${esc(ORG.reg[1])}`;
  const contact = ORG.contact.map(l => `<b style="color:#1e2a44">${esc(l.split(':')[0])}:</b>${esc(l.slice(l.indexOf(':') + 1))}`).join('<br>');
  return `<div style="border-top:6px solid ${NAVY};height:0;line-height:0;font-size:0">&nbsp;</div>
<div style="text-align:center;padding:14px 0 4px"><img src="${esc(o.imgBase)}assets/img/letterhead-logo.jpg" width="230" alt="Conlons Academy of Business and Sustainability" style="display:inline-block;width:230px;max-width:60%;height:auto;border:0"></div>
<div style="text-align:center;font-family:Georgia,'Times New Roman',serif;font-weight:bold;font-size:19px;letter-spacing:1px;color:${NAVY};padding:10px 12px 2px;line-height:1.3">${ORG.name}</div>
<div style="text-align:center;font-weight:bold;font-size:11.5px;letter-spacing:.5px;color:${GREEN};padding:2px 24px 14px;line-height:1.5">${ORG.tagline}</div>
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-collapse:collapse;border-top:1px solid #dbe2ee;border-bottom:3px solid ${GOLD}"><tr><th width="33%" style="${th}">Statutory Registration</th><th width="34%" style="${th}text-align:center">Registered Office Address</th><th width="33%" style="${th}text-align:right">Official Contact Channels</th></tr>
<tr><td style="${td}">${reg}</td><td style="${td}text-align:center">${ORG.office.map(esc).join('<br>')}</td><td style="${td}text-align:right">${contact}</td></tr></table>
<table width="100%" cellpadding="0" cellspacing="0" role="presentation" style="border-collapse:collapse;border-bottom:1px solid #dbe2ee;margin-bottom:6px"><tr>
<td width="34%" style="padding:9px 10px;font-size:12.5px"><b style="color:#1e2a44">Our Ref: ${esc(o.ourRef)}</b></td><td width="33%" style="padding:9px 10px;font-size:12.5px;text-align:center"><b style="color:#1e2a44">Your Ref: ${esc(o.yourRef || '')}</b></td><td width="33%" style="padding:9px 10px;font-size:12.5px;text-align:right"><b style="color:#1e2a44">Date: ${esc(o.date)}</b></td></tr></table>`;
}

function footer(text) {
  return `<div style="border-top:5px solid ${NAVY};margin-top:22px;padding:9px 4px 0;font-size:11px;color:#6b7686;text-align:center;line-height:1.5">${text}</div>`;
}

/* HTML for pasting into an email (bodyHtml is already escaped / formatted by the caller). */
function emailHTML(o) {
  const note = 'This email and any attachments are intended only for the person named above. If you received it by mistake, please tell us and delete it.';
  return `<div style="max-width:680px;margin:0 auto;font-family:Arial,Helvetica,sans-serif;color:#1e293b;background:#ffffff">${header(o)}
<div style="padding:16px 8px 4px;font-size:15px;line-height:1.65;color:#1e293b">${o.bodyHtml}</div>
${footer(`${esc(ORG.name)} · CAC Reg: RC9978394 · ${esc(ORG.site)}<br>${esc(note)}`)}</div>`;
}

/* A4 letter for printing / saving as PDF. */
function pageHTML(o) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(o.subject || 'Letter')} - Conlons Academy</title><style>
@page{size:A4;margin:14mm 16mm}body{margin:0;font-family:Arial,Helvetica,sans-serif;color:#1e293b}.sheet{max-width:178mm;margin:0 auto}.subject{font-weight:bold;color:${NAVY};font-size:15px;margin:10px 8px 0}
.foot{border-top:5px solid ${NAVY};margin-top:30px;padding-top:6px;font:12px Georgia,serif;color:#6b7686}@media print{.noprint{display:none}}</style></head><body><div class="sheet">${header(o)}
${o.subject ? `<div class="subject">RE: ${esc(o.subject)}</div>` : ''}<div style="padding:12px 8px;font-size:14.5px;line-height:1.65">${o.bodyHtml}</div><div class="foot">Page 1 of 1</div></div></body></html>`;
}

function plainHeader(o) {
  return [ORG.name, ORG.tagline.replace(/ • /g, ' | '), `${ORG.reg[0]} (${ORG.reg[1]})`, `${ORG.office.join(' ')}`, ORG.contact.join(' | '), `Our Ref: ${o.ourRef}   Your Ref: ${o.yourRef || ''}   Date: ${o.date}`, '-'.repeat(46)].join('\n') + '\n\n';
}

/* Put rich HTML on the clipboard so it can be pasted into Gmail with its formatting. */
async function copyRich(html, text) {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]);
    return true;
  } catch (_) {
    const box = document.createElement('div');
    box.contentEditable = 'true'; box.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; box.innerHTML = html; document.body.appendChild(box);
    const range = document.createRange(); range.selectNodeContents(box); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
    let ok = false; try { ok = document.execCommand('copy'); } catch (_) {}
    sel.removeAllRanges(); box.remove(); return ok;
  }
}

return { ORG, emailHTML, pageHTML, plainHeader, copyRich };
})();
