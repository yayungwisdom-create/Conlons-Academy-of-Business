# Conlons Academy website + admissions dashboard

A static website (no build step) connected to the Firebase project **conlons-academy**. It runs on GitHub Pages, Firebase Hosting or any static host (HTTPS required).

## What this version adds
1. **Documents are emailed, not uploaded.** The application page lists the required documents and tells applicants to email them to `conlonsacademy@gmail.com` with their **Application ID** in the subject line. After applying, a button opens that email with the ID pre-filled. The "application received" message in the dashboard reminds applicants to send documents the same way.
2. **Admissions control.** *Dashboard → Admissions*: open or close admissions by hand and set a **deadline** (Nigeria time). At the deadline the form closes automatically, enforced by the database itself. While closed, visitors see your message, a "notify me when applications reopen" sign-up (saved under **Interest list**) and the deadline/next-batch note. **Announcements** are posted from *Dashboard → Announcements* and appear on the Announcements page and the home page.
3. **Legal and compliance pages:** Privacy Notice, Terms & Conditions, Regulatory Information (company registration, what the NUC CCMAS / UK QAA wording means, accessibility statement, complaints procedure). Consent boxes are on the application forms.
4. **School letterhead on every email.** Messages sent from the dashboard use your letterhead (crest, company name, CAC registration, address, contacts, Our Ref / Your Ref / Date).
5. **Search visibility:** page titles and descriptions, social share image, structured data (organisation, FAQ, course list, breadcrumbs), sitemap, robots, web-app manifest, a crawlable full-curriculum list and share buttons.
6. Cleaner code (see *Files*).

## One-time Firebase setup (required)
In the Firebase console (project **conlons-academy**):
1. **Authentication → Sign-in method → Email/Password → Enable.** **Users → Add user** `conlonsacademy@gmail.com`. Under *Settings → User actions* untick *Enable create (sign-up)*.
2. **Authentication → Settings → Authorized domains:** add every address the site and dashboard are served from (for example `yayungwisdom-create.github.io`, `conlonsacademy.com`, `www.conlonsacademy.com`).
3. **Realtime Database → Rules:** replace everything with the contents of **`database.rules.json`** and **Publish**. **Republish it with every new version** (this one adds admissions control, announcements and the interest list; until you do, applications are refused).
4. Firebase Storage is **no longer used**. You can ignore or delete any Storage rules you set up earlier.

## Using the dashboard (`/admin/index.html`, or *Staff login* in the footer)
- **Admissions:** set the deadline and the closed-page message, then *Save*. *Close admissions now* / *Reopen* are one click. To reopen after a deadline, set a new deadline (or clear it) and tick "Admissions are open".
- **Announcements:** *New announcement* (category, pin, optional button link). Edit or delete at any time.
- **Messages → Outbox:** every submission (applications, enquiries, partnerships, fee requests, interest sign-ups) gets a drafted reply. For email choose **Copy letterhead email & open Gmail**: the message is copied with the letterhead; in the Gmail window click the message area and press **Ctrl+V**, then Send. **Letter (PDF)** opens an A4 letterhead page: choose *Save as PDF*. "Gmail / Mail app (plain text)" and **WhatsApp** are also available. Everything sent is logged in *History*.
- **Messages → Sender details:** set your signature, fee information, payment instructions and the next letter reference (shown as *Our Ref: CABS/2026/011*). **Fill these in before sending offers.**
- **Duplicates / Blocklist:** one application per email and phone number; blocked attempts are tracked; you can block or release people.
- **Curriculum:** import the 14 diplomas once, then add, edit or delete courses.

Note: a website cannot send email or WhatsApp by itself. The dashboard drafts every reply and opens it ready to send from your own Gmail / WhatsApp. Links cannot carry a letterhead image into an email, which is why the letterhead is copied and pasted into Gmail. The optional automatic acknowledgement email to applicants (`autoReply` in `js/firebase-config.js`) is sent by the third-party FormSubmit service as **plain text**; test it with your own email.

## Please review the legal pages
The privacy notice, terms and regulatory information are carefully drafted for a school operating in Nigeria, Ghana and the UK, but they are **not legal advice**. Please have a qualified Nigerian lawyer review them, and confirm in particular: the **data-retention periods**, the **complaints timelines**, the **governing law / jurisdiction** (Lagos State), the **refund and withdrawal terms** (currently "as stated in your offer"), and whether you need to **register with the Nigeria Data Protection Commission**.

## Make the site easy to find
1. Connect your domain `www.conlonsacademy.com` to the site. Every page declares it as the canonical address; if the site is only on a `github.io` address, search engines may prefer the domain once it is live.
2. Add the site to **Google Search Console** and **Bing Webmaster Tools** and submit `https://www.conlonsacademy.com/sitemap.xml`.
3. Create a **Google Business Profile** with the Lagos address and phone numbers.
4. Post announcements regularly (they are indexed) and share them with the **Share** button.
5. Ask partner institutions and the Academy of African Studies UK to link to the site.

## Files
| Path | Purpose |
|---|---|
| `*.html` | Public pages (home, programmes, handbook, partnerships, about, apply, announcements, contact, privacy, terms, compliance, 404) |
| `css/style.css` | All public styles |
| `js/main.js` | Header, image fallbacks, hero slideshow, reveal, mobile menu |
| `js/cabs-rest.js`, `js/admissions.js`, `js/announcements.js` | Light readers for public data (admissions status, announcements, live curriculum) |
| `js/forms.js` | Forms; Application ID and documents-by-email step |
| `js/catalogue.js`, `js/programmes-data.js`, `js/partners.js`, `js/partners-data.js` | Diplomas and partner pathways |
| `js/showcase.js`, `js/prospectus.js`, `js/pdf.js` | Showcase, prospectus download, application PDF |
| `js/firebase-config.js` | Firebase settings, admin emails, notification email |
| `admin/index.html`, `admin.js`, `admin.css` | Sign-in, dashboard core, curriculum |
| `admin/site.js` | Admissions and announcements |
| `admin/messages.js`, `templates.js`, `letterhead.js` | Message centre, templates, school letterhead |
| `database.rules.json`, `firebase.json`, `.firebaserc` | Firebase rules and hosting |
| `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, `.well-known/security.txt` | Search and security files |
| `assets/img/` | Crest, letterhead logo, share image, icons, founder photo, course cover art |

## Security notes
- The public can only create records in the exact format the forms send, never read, change or delete them. Applications are accepted only while admissions are open, once per person, and never from blocked people, all enforced by the database rules. Only authorised admin emails can read inboxes or change settings.
- Forms have a honeypot, a minimum-time check and a client-side rate limit; add Firebase App Check later for stronger anti-spam.
- Everything submitted is escaped before it is shown in the dashboard; CSV exports neutralise spreadsheet formulas.
- To add another admin: create the user in Authentication, add the email to `adminEmails` in `js/firebase-config.js` and to `database.rules.json`, then republish the rules.
