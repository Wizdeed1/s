// Cadence - Backend.docx: what Cadence has instead of a server, and how it works. The build and the start, the modules, the data
// layer (the store's interface, the shared folder's files, the locked file, reading, saving, seeing other people's changes,
// conflicts), security and keys, the records, the counting engine, the readers and writers, background work and performance,
// Undo's internals, the tests and tools, deployment and operations, and the limits. The facts come from the code (js/store.js,
// js/auth.js, js/ui3.js, js/undo.js, js/backup.js, js/uploads.js, js/core.js, js/kpi.js, js/extras.js, js/assemble_standalone.sh,
// js/csp_boot.html), package.json, tools/runall.sh, the load test and the README. Made-up names only.
// Usage: NODE_PATH=$(npm root -g) node tools/backend/make_backend.cjs [out.docx]
const path = require('node:path');
const K = require('../dockit.cjs');
const { P, H1, H2, H3, caption, label, bullets, steps, table, card, note, gap, img, W, box, txt, svgDoc, svgShot } = K;
const root = path.join(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || path.join(root, 'final', 'Cadence - Backend.docx'));

// ------------------------------------------------------------------------------------------------ the diagrams
async function archDiagram() {
  const Wd = 920, Hd = 640;
  const body =
    box(20, 40, 250, 120, ['The common folder', 'Cadence.html: one file with', 'all its code, fonts, pictures'], '#F6F8FB', '#9CA3AF', { title: true }) +
    box(20, 200, 250, 300, ['MC Data folder', 'meta/d_store.json (the mark)', 'one folder per collection', 'd_<id>.mcd: a locked record', 'accounts, meta: readable .json', '_changes: one empty file', 'per save (a marker)'], '#E3F5EC', '#2E9E6A', { title: true }) +
    `<rect x="310" y="40" width="300" height="580" rx="16" fill="#E3F0FA" stroke="#4A90C8" stroke-width="1.6"/>` +
    txt(460, 66, 'A browser tab (Edge or Chrome)', { fs: 16, b: true, c: '#111827' }) + txt(460, 86, 'on each person\'s own computer', { fs: 13 }) +
    box(330, 104, 260, 58, ['Pages and panels', 'ui3.js and the page modules'], '#FFFFFF', '#4A90C8', { title: true, rx: 9, ts: 15, fs: 13.5 }) +
    box(330, 174, 260, 58, ['State and refresh()', 'one count of the month'], '#FFFFFF', '#4A90C8', { title: true, rx: 9, ts: 15, fs: 13.5 }) +
    box(330, 244, 260, 58, ['The counting engine', 'core.js, kpi.js, glue.js, extras.js'], '#FFFFFF', '#4A90C8', { title: true, rx: 9, ts: 15, fs: 13.5 }) +
    box(330, 314, 260, 58, ['Web Workers', 'files read off the page'], '#FFFFFF', '#4A90C8', { title: true, rx: 9, ts: 15, fs: 13.5 }) +
    box(330, 384, 260, 58, ['Writers', 'xlsx, pdf, pptx, eml, mcbak'], '#FFFFFF', '#4A90C8', { title: true, rx: 9, ts: 15, fs: 13.5 }) +
    box(330, 454, 260, 58, ['The store', 'FolderStore, localDb, the page\'s db'], '#FFFFFF', '#4A90C8', { title: true, rx: 9, ts: 15, fs: 13.5 }) +
    box(330, 524, 260, 58, ['WebCrypto, gzip', 'AES-GCM, RSA-OAEP, PBKDF2'], '#FFFFFF', '#4A90C8', { title: true, rx: 9, ts: 15, fs: 13.5 }) +
    box(650, 40, 250, 120, ['Files in', 'Genesys exports, sheets,', 'EVAL, IDs, Outlook .msg'], '#F6F8FB', '#9CA3AF', { title: true }) +
    box(650, 200, 250, 150, ['This browser', 'IndexedDB: the folder\'s handle;', 'saved uploads (one computer)', 'localStorage: the data (one', 'computer), choices per browser'], '#FDF3E7', '#D9822B', { title: true }) +
    box(650, 390, 250, 110, ['Files out', 'downloads the person keeps;', 'Outlook drafts they send'], '#F6F8FB', '#9CA3AF', { title: true }) +
    box(650, 530, 250, 90, ['No network', 'the page refuses', 'every web address'], '#FDECEC', '#D64545', { title: true }) +
    '<path d="M270,100 L328,130" class="ar"/><path d="M648,100 L592,330" class="ar"/><path d="M272,400 L328,480" class="ar2"/><path d="M592,412 L648,445" class="ar"/><path d="M592,470 L648,290" class="ar2"/>' +
    txt(283, 470, 'files', { fs: 12, a: 'start' }) + txt(283, 484, 'API', { fs: 12, a: 'start' });
  return svgShot(svgDoc(Wd, Hd, body), Wd, Hd);
}
async function fileDiagram() {
  const Wd = 920, Hd = 250, segs = [['"MCD1"', '4 bytes', 110, '#E3F0FA'], ['n', '1 byte', 60, '#E3F0FA'], ['the key\'s tag', 'n bytes: dk1 or ak:<person>', 210, '#FDF3E7'], ['IV', '12 bytes, new each save', 170, '#E3F5EC'], ['ciphertext', 'AES-GCM of gzip(JSON), with its 16-byte tag', 310, '#F3E8FD']];
  let x = 30, body = txt(460, 28, 'One record on disk: MC Data/<collection>/d_<id>.mcd', { fs: 15, b: true, c: '#111827' });
  for (const [t, s, w, f] of segs) { body += `<rect x="${x}" y="50" width="${w}" height="90" fill="${f}" stroke="#4B5563" stroke-width="1.4"/>` + txt(x + w / 2, 88, t, { fs: 15, b: true, c: '#111827' }) + txt(x + w / 2, 112, s, { fs: 12.5 }); x += w; }
  body += txt(460, 176, 'Additional data, checked on opening: "<record path>|<tag>". A file moved to another path, or given another tag, does not open.', { fs: 13.5 }) +
    txt(460, 204, 'accounts and meta are plain JSON (.json): they must be read before anyone has signed in.', { fs: 13.5 }) +
    txt(460, 232, 'Folder and file names: a-z 0-9 . _ - @ as they are; a capital A becomes ^a; anything else ~hh.', { fs: 13.5 });
  return svgShot(svgDoc(Wd, Hd, body), Wd, Hd);
}
async function keysDiagram() {
  const Wd = 920, Hd = 720;
  const b = (x, y, w, h, l, f, s) => box(x, y, w, h, l, f, s, { title: true, ts: 15, fs: 13 });
  const body =
    b(330, 20, 260, 56, ['The password', 'typed at the sign-in, never stored'], '#F6F8FB', '#9CA3AF') +
    b(290, 106, 340, 56, ['PBKDF2-SHA256', '600,000 rounds, the account\'s 16-byte salt'], '#E3F0FA', '#4A90C8') +
    b(150, 192, 280, 66, ['First 256 bits', 'the password check (kept as hash)'], '#F6F8FB', '#9CA3AF') +
    b(490, 192, 280, 66, ['Last 256 bits', 'unlocks the private key (never kept)'], '#FDF3E7', '#D9822B') +
    b(440, 290, 380, 66, ['The person\'s private key', 'RSA-OAEP 2048, kept locked in accounts/<id>'], '#FDF3E7', '#D9822B') +
    b(90, 400, 360, 70, ['Grant dk (staff)', 'the team\'s data key (AES-GCM 256), wrapped', 'for the person\'s public key'], '#E3F5EC', '#2E9E6A') +
    b(500, 400, 360, 70, ['Grant ak:<person> (an agent)', 'that agent\'s own key, wrapped for', 'the agent\'s public key'], '#E3F5EC', '#2E9E6A') +
    b(30, 520, 260, 70, ['Staff records', 'roster, history, forms, rules…', 'everything but agent/…'], '#FFFFFF', '#4A90C8') +
    b(310, 520, 260, 70, ['akeys/<person>', 'every agent\'s key,', 'locked with the data key'], '#FFFFFF', '#4A90C8') +
    b(600, 520, 290, 70, ['agent/<person>/…', 'the agent\'s own place: months,', 'forms, their part, signatures'], '#FFFFFF', '#4A90C8') +
    '<path d="M460,76 L460,104" class="ar"/><path d="M400,162 L320,190" class="ar"/><path d="M520,162 L600,190" class="ar"/><path d="M630,258 L630,288" class="ar"/>' +
    '<path d="M520,356 L330,398" class="ar"/><path d="M660,356 L680,398" class="ar"/><path d="M200,470 L170,518" class="ar"/><path d="M330,470 L420,518" class="ar"/><path d="M440,590 C470,640 700,640 730,592" class="ar"/><path d="M700,470 L730,518" class="ar"/>' +
    txt(585, 660, 'staff open an agent\'s place through akeys', { fs: 12.5 }) + txt(460, 700, 'Every key lives in the tab\'s memory only, from the sign-in to the sign-out or the lock.', { fs: 13.5, b: true, c: '#111827' });
  return svgShot(svgDoc(Wd, Hd, body), Wd, Hd);
}
async function syncDiagram() {
  const Wd = 920, Hd = 560, xa = 150, xf = 460, xb = 770, bw = 230;
  const lane = (x, t) => `<rect x="${x - 120}" y="20" width="240" height="44" rx="10" fill="#E3F0FA" stroke="#4A90C8" stroke-width="1.6"/>` + txt(x, 48, t, { fs: 15, b: true, c: '#111827' }) + `<path d="M${x},64 L${x},540" stroke="#9CA3AF" stroke-width="1.4" stroke-dasharray="5 5" fill="none"/>`;
  const step = (x, y, t, s) => `<rect x="${x - bw / 2}" y="${y}" width="${bw}" height="48" rx="9" fill="#FFFFFF" stroke="#4B5563" stroke-width="1.2"/>` + txt(x, y + 21, t, { fs: 13.5, b: true, c: '#111827' }) + txt(x, y + 39, s, { fs: 12 });
  const across = (x1, x2, y, t, dash) => `<path d="M${x1},${y} L${x2},${y}" class="${dash ? 'dash' : 'ar'}"/>` + txt((x1 + x2) / 2, y - 8, t, { fs: 12 });
  const down = (x, y1, y2) => `<path d="M${x},${y1} L${x},${y2}" class="ar"/>`;
  const body = lane(xa, 'Person A\'s page') + lane(xf, 'MC Data folder') + lane(xb, 'Person B\'s page') +
    step(xa, 80, 'A change', 'the page shows it at once') + step(xa, 146, 'queueWrite', 'in order per record, 6 at once') + step(xa, 212, 'seal', 'gzip, then AES-GCM') +
    step(xf, 212, 'd_<id>.mcd written', 'the record, whole') + step(xf, 278, 'a marker in _changes', '<time>-<window>-<path>') +
    step(xb, 344, 'every 5 seconds', 'lists _changes (30 s if hidden)') + step(xf, 344, '_changes listed', 'new markers from others') +
    step(xf, 410, 'd_<id>.mcd read', 'only the records named') + step(xb, 410, 'the records again', 'opened with the key') +
    step(xb, 476, 'onSnapshot, refresh()', 'the page counts and redraws') +
    down(xa, 128, 144) + down(xa, 194, 210) + across(xa + bw / 2, xf - bw / 2 - 2, 236, 'write') + down(xf, 260, 276) +
    across(xb - bw / 2, xf + bw / 2 + 2, 368, 'look', true) + across(xf + bw / 2, xb - bw / 2 - 2, 434, 'read') + down(xb, 458, 474);
  return svgShot(svgDoc(Wd, Hd, body), Wd, Hd);
}
async function pipeDiagram() {
  const Wd = 920, Hd = 640, L = [
    ['Something changed', 'a file in, a value typed, someone else\'s save'],
    ['Glue.makeContext', 'export rows matched to people (system name, name, ID)'],
    ['Attendance', 'autoAttendance (Genesys) + Att.merge (sheets) + overlayAttEdits'],
    ['computeModel', 'per person: schedule, actual, deduction, adherence, AHT'],
    ['attachReview, computeKpi', 'ranks 1–5, weights, final %, days %, earned, eligibility'],
    ['computeIssues, autoLinkNames', 'names not on the roster; sure links made, then counted again'],
    ['idSync, dupGroups, computeNotes', 'the IDs file, duplicates, the checks'],
    ['render, scheduleAutoSave, publishSupervisors, notify', 'every page drawn; the month saved; the teams told'],
  ];
  const bw = 640, bh = 58, x = 140;
  const body = L.map(([t, s], i) => box(x, 20 + i * 76, bw, bh, [t, s], i === 0 ? '#F6F8FB' : i === L.length - 1 ? '#E3F5EC' : '#E3F0FA', i === 0 ? '#9CA3AF' : i === L.length - 1 ? '#2E9E6A' : '#4A90C8', { title: true, ts: 15, fs: 13.5 })).join('') +
    L.slice(0, -1).map((_, i) => `<path d="M${x + bw / 2},${20 + i * 76 + bh} L${x + bw / 2},${20 + (i + 1) * 76 - 2}" class="ar"/>`).join('');
  return svgShot(svgDoc(Wd, Hd, body), Wd, Hd);
}

// ------------------------------------------------------------------------------------------------ the content
(async () => {
  const arch = await archDiagram(), file = await fileDiagram(), keys = await keysDiagram(), sync = await syncDiagram(), pipe = await pipeDiagram();
  const C = [];
  C.push(...K.cover('The backend: how it works underneath', 'Cadence has no server. This is what it has instead, and how it works: the build and the start, the modules, the data layer and how everyone shares one set of data, security and keys, the records, the counting engine, the readers and writers, background work, Undo underneath, the tests, deployment and the limits.',
    ['For whoever maintains Cadence or reviews it. Every name and number in the examples is made up.']));
  const parts = [['1', 'There is no server', 'What stands in for each part of a usual backend; the architecture'], ['2', 'The build and the start', 'From the sources to one HTML file; what the page does as it opens; the browser features it needs'],
    ['3', 'The modules', 'The 64 modules, by what they do'], ['4', 'The data layer', 'One interface, three stores; files and paths; the locked file; reading; saving; other people\'s changes; conflicts; what stays in the browser'],
    ['5', 'Security and keys', 'What is protected and how; the keys; grants; sessions; no network; backups; the open risks'], ['6', 'The records', 'Every kind of record, and the key that locks it'],
    ['7', 'The counting engine', 'One count of the month, step by step; its rules'], ['8', 'Readers and writers', 'Every file format in and out'],
    ['9', 'Background work and performance', 'Workers, pools, caches; the load test'], ['10', 'Undo and Redo underneath', 'Fingerprints, the checks, closing a history'],
    ['11', 'Tests and tools', 'The suites, the walker, the comparisons, the load test, CI'], ['12', 'Deployment and operations', 'Putting it in place, updating, backing up, recovering'], ['13', 'Limits and known issues', 'What the design accepts']];
  C.push(new K.Paragraph({ heading: K.HeadingLevel.HEADING_1, children: [new K.TextRun('Contents')], pageBreakBefore: true }), table([['Part', 'What it covers'], ...parts.map(([n, t, s]) => [`${n}. ${t}`, s])], [3300, W - 3300]));

  // 1
  C.push(H1('1. There is no server'),
    P('Cadence is one HTML file. It runs in each person\'s own browser, reads every file on that computer, counts the month there, writes every file there, and keeps its data as locked files in a shared folder (MC Data) next to the HTML. Nothing runs anywhere else, and the page makes no web request. What a usual backend does is done like this:'),
    table([['A usual backend has', 'Cadence has', 'Where'],
      ['A web server', 'None: the HTML is opened from the common folder', '`final/Cadence.html`'],
      ['A database', 'The MC Data folder: one locked file per record; or this browser only; or the online page\'s own data', '`js/store.js`, `localDb()` in `js/ui3.js`'],
      ['An API', 'The store\'s calls: `doc(path).get/set/update/delete`, `collection(path).get/onSnapshot`', '`js/store.js`'],
      ['Sign-in and permissions', 'Accounts in the shared data; keys made, locked and opened in the browser; each change checks its permission when it runs', '`js/auth.js`, `js/portal.js`'],
      ['Business logic', 'The counting engine, in the page and in a Web Worker', '`js/core.js`, `js/kpi.js`, `js/glue.js`, `js/extras.js`'],
      ['File processing', 'Readers for every file, off the page in a worker', '`js/core.js`, `js/recog_core.js`, `js/inter.js`'],
      ['Push and sync', 'A marker file per save; every open page looks for new markers every few seconds', '`js/store.js` (`mark`, `poll`)'],
      ['Email', 'Outlook drafts (.eml) the person sends; the tool sends nothing', '`js/extras.js`, `js/rbx.js`'],
      ['Scheduled jobs', 'None: what is due happens when someone opens the page (grants, checks, the bell)', '`js/auth.js` (`autoGrants`), `js/today.js`'],
      ['Audit and logs', 'Logs kept with the records they explain (decisions, the month close\'s log); the Undo history in memory', '`cycle/<month>`, `cyclelog`, `js/undo.js`'],
      ['Backups', 'WFM team › Data › Export: every record in one password-locked file', '`js/backup.js`']], [2300, 4600, W - 6900]),
    H2('The architecture'), img(arch, 600, 'The architecture'), caption('Files come in, are read and counted in the tab, and go out as downloads; the data lives in MC Data, reached through the browser\'s File System Access API; nothing reaches the network.'));

  // 2
  C.push(H1('2. The build and the start'),
    H2('From the sources to one file'),
    ...steps(['`npm run build`: `js/combine.py` puts the page\'s modules into `js/ui3.js` at its markers, as one script (one closure, no globals but the test hooks); `node --check` makes sure it parses.',
      '`js/assemble_standalone.sh` writes one HTML document: the head (the no-network rule, the theme before the first paint, the start guard, the styles from `js/ui6/`), the body (`js/ui3_body.html`), the Report builder\'s template, then the scripts.',
      'The scripts, in order: `#engine-src` (`core.js` and `recog_core.js`: the engine, kept as text so a worker can be started from it), the engine and writer modules (`writer2.js`, `atttpl.js`, `glue.js`, `attendance.js`, `history.js`, `kpi.js`, `writer_inc.js`, `forms.js`, `recon.js`, `bologos.js`, `tpllogos.js`, `pptx.js`, `bodeck.js`, `wcdeck.js`, `ivrbook.js`, `updparse.js`, `prdeck.js`), the motion library (GSAP), the line figures (Hairline), then the main script.',
      'The fonts (Geist, Poppins, Archivo Expanded) and the logos are inside the file; it needs nothing installed and nothing from the internet.',
      'The result, `out/mc.html` (about 4.6 MB), is copied to `final/Cadence.html`.']),
    H2('What happens when the page opens'),
    ...steps(['**No network**: the very first script, when the page is opened as a file, adds the rule `default-src \'unsafe-inline\' data: blob:; form-action \'none\'; base-uri \'none\'`: only what is inside the file can be used, and any web address is refused.',
      '**The theme** (System, Light, Dark, Less transparency) is applied before anything is drawn.',
      '**The start guard** watches the start: each wait has a time limit, and if one runs out the screen says what it was waiting for.',
      '**Where the data is**: in the browsers that can open a folder (Edge, Chrome), the shared folder, unless this browser chose "this computer only"; otherwise the data saved in this browser. In the online page, that page\'s own data.',
      '**The shared folder**: the folder remembered by this browser (4 seconds to find it) is asked for permission; the folder is checked for the tool\'s mark (20 seconds); the accounts are read (45 seconds); the sign-in screen opens.',
      '**The sign-in** unlocks the person\'s keys (section 5) and gives them to the store; the store starts looking for other people\'s changes; settings, the roster and the month are read; the first count runs; the person\'s first page opens.',
      'For an admin, 1.5 seconds later, accounts that were given a role before they had keys get the data key (section 5).']),
    H2('What it needs from the browser'),
    table([['Browser feature', 'Used for'],
      ['File System Access API (`showDirectoryPicker`, file handles)', 'Reading and writing MC Data. Edge and Chrome have it; other browsers keep the data in this browser only'],
      ['WebCrypto (`crypto.subtle`)', 'PBKDF2, AES-GCM, RSA-OAEP, SHA-256'],
      ['Compression streams (gzip, deflate-raw)', 'Each record is gzipped before it is locked; the Excel files\' zip is read with the browser\'s own inflater'],
      ['Web Workers from a Blob', 'Reading files and the interactions export off the page'],
      ['IndexedDB, localStorage, sessionStorage', 'The folder\'s handle; saved uploads on one computer; the one-computer data; choices per browser'],
      ['Blob downloads', 'Every file the tool makes']], [4000, W - 4000]));

  // 3
  C.push(H1('3. The modules'),
    P('64 modules in `js/`, each with its purpose written at its top. By what they do:'),
    table([['Group', 'Modules'],
      ['The page and its frame', '`ui3.js` (the main script: state, storage, files, refresh, the builds), `shell.js`, `portal.js` (roles, pages, the shared data), `glass.js`, `motion.js`, `ux.js`, `caps.js`, `find.js`, `busy.js`, `today.js`, `viewas.js`, `cover.js`, `i18n.js`'],
      ['Data and security', '`store.js` (the shared folder), `auth.js` (accounts, roles, keys), `backup.js` (the data export), `uploads.js` (saved uploads), `undo.js`'],
      ['The counting engine', '`core.js` (readers, the exports, the daily count), `kpi.js` (ranks, scores, the incentive), `glue.js` (exports to people), `extras.js` (shared pieces: supervisors, rules, Genesys attendance, freshness, drafts, the .msg reader), `attendance.js`, `history.js`, `rules.js`, `mtd.js` (the month so far), `dedcycle.js` (the 13th-to-12th period)'],
      ['Names and the roster', '`namelink.js`, `sysnames.js` (system names, duplicates, the Match finder), `rosterfix.js` (Fix the roster)'],
      ['Recognising files', '`recog_core.js` (what a file is, its month, who is in it, where it goes), `recog.js` (the panel), `updparse.js` (corrections in any form), `inter.js` (the interactions export)'],
      ['The pages\' own work', '`dash.js`, `team.js`, `senior.js`, `agentws.js`, `objections.js`, `followup.js`, `calendar.js`, `checks.js`, `wfmx.js`, `quality.js`, `dailyx.js`, `rbx.js` (the Report builder), `attui.js`, `attupd.js`, `weekly.js`, `perfrev.js`, `compare.js`, `recon.js`, `showcase.js`, `showstory.js`'],
      ['Writers', '`writer2.js` (the formula workbook), `writer_inc.js` (the incentive data), `atttpl.js` (attendance templates), `ivrbook.js`, `forms.js` (PDF), `pptx.js` (PowerPoint), `bodeck.js`, `bologos.js`, `wcdeck.js`, `prdeck.js`']], [2300, W - 2300]),
    gap(), note('One closure, a few hooks', ['The main script is one closure: its functions are not global. The test suites reach it through `window.__mc` (the state, refresh, and named hooks), so those names are kept when the code changes.']));

  // 4
  C.push(H1('4. The data layer'),
    H2('One interface, three stores'),
    P('Every page reads and writes through the same small interface, whatever holds the data:'),
    table([['Call', 'What it does'],
      ['`doc(path).get()`', 'The record as it is now: the file is looked at again (an unchanged file comes from memory)'],
      ['`doc(path).set(body)`, `.update(patch)`, `.delete()`', 'Write the whole record; merge a patch onto the latest copy; remove it'],
      ['`collection(path).get()`, `.onSnapshot(cb)`', 'Every record of a collection; and be told each time one changes'],
      ['`unlock(keys)`, `readOnly(on)`, `resync()`', 'Keys from the sign-in; the admin\'s preview (every write refused); tell every listener again'],
      ['`dump(skip)`', 'Every record, opened (for the data export)'],
      ['`poll()`, `rescan()`, `onBusy(fn)`, `problems()`', 'The shared folder only: look for changes now; look at everything again; the first reads\' progress; records that could not be opened']], [3600, W - 3600]),
    gap(80),
    table([['Store', 'When', 'How it keeps the data'],
      ['**The shared folder** (`FolderStore`)', 'Edge or Chrome with a folder chosen: the normal case', 'One locked file per record in MC Data; other people\'s changes seen within seconds'],
      ['**This computer only** (`localDb`)', 'No folder (another browser, or chosen)', 'One JSON object in localStorage (`wf-db`); "This browser blocks saving" when storage is refused; a full storage says so'],
      ['**The online page**', 'The page served online with its own data', 'That page\'s database, through the same calls']], [2700, 2900, W - 5600]),
    H2('Paths, folders and files'),
    bullets(['A record\'s path is collection / id, and a record can hold collections of its own: `agent/<person>/forms/<id>`. A path to a record always has an even number of parts.',
      'On disk: one folder per collection; a record is `d_<id>.mcd` (locked) or `d_<id>.json` (readable: only `accounts` and `meta`); a record\'s own collections sit in `d_<id>.sub/`.',
      'Names keep a to z, 0 to 9 and `. _ - @`; a capital becomes `^` and the letter (Windows ignores case); anything else `~` and its hex code.',
      '`meta/d_store.json` marks the folder as Cadence\'s: `{ app, v, created, by }`. A folder without it is offered to be set up only when it is empty.']),
    H2('The locked file'),
    img(file, 600, 'The locked file'), caption('Each save writes the whole record again: the JSON, gzipped, then locked with AES-GCM under a new IV.'),
    H2('Reading'),
    bullets(['The first time a collection is needed, its folder is listed and its files are read 8 at a time; the busy pill shows how many.',
      'Each record is kept in memory with its file\'s signature (last modified and size); a file whose signature has not changed is not read again.',
      'A file that does not answer (OneDrive still downloading it, a network drive that stalls) fails after 30 seconds instead of holding everything up, and is read again on the next look.',
      'A record that cannot be opened (no key for it, damaged, timed out) is listed in `problems()`; the rest of the data still loads.']),
    H2('Saving'),
    bullets(['Every save goes through `queueWrite(record, write)`: saves of one record run one after the other, in order; at most 6 run at once.',
      'The save state says Saving…, then All changes saved. A save that fails keeps its record\'s latest write; the state says "Not saved (the reason). Check your connection." with **Try again**, which sends the latest of each once more.',
      'While a save is in flight or a file is being read, leaving the page asks first.',
      'In the admin\'s preview (View as) every write is refused by the store itself, and nothing is kept to try again.']),
    H2('Seeing other people\'s changes'),
    img(sync, 600, 'Seeing other people\'s changes'), caption('A save leaves a marker; every open page looks for new markers and reads only the records they name.'),
    bullets(['A marker is an empty file in `_changes` named `<time>-<window>-<path>` (the time in base 36, a random id of the window, the record\'s path encoded).',
      'Each open page lists `_changes` every 5 seconds (30 when its tab is hidden, at once when it comes back), skips its own markers, and reads again only the records named by new ones.',
      'The first look reads again what changed from 5 minutes before the window opened, so a save made while it was loading, or by a computer whose clock is a little off, is not missed.',
      'After a gap of more than 90 minutes (the computer slept) the page looks at every record again, since old markers may be gone.',
      'Markers older than 2 hours are removed, a few each round, by whoever looks.']),
    H2('When two people change the same thing'),
    bullets(['Each record is written whole: when two people save the very same record within a few seconds, the last save wins. Different records never collide.', '`update()` merges a patch onto the latest copy read; it is not a transaction across computers.', 'Most records are one person\'s, one month\'s or one form\'s, so two people rarely write the same one; the Undo history checks before putting anything back (section 10).']),
    H2('What stays in this browser'),
    table([['Kept', 'Where', 'What'],
      ['The folder\'s handle', 'IndexedDB `mc-report-builder`', 'So the next visit opens the same folder (the browser asks again for permission)'],
      ['Saved uploads, one computer', 'IndexedDB `mc-uploads`', 'The month\'s files when there is no shared data (with shared data they are records: `upmeta/<id>`, `upfile/<id>`)'],
      ['The one-computer data', 'localStorage `wf-db`', 'Every record, when there is no shared folder'],
      ['Wrong password tries', 'localStorage `wf-fails`', 'Per account, on this device'],
      ['Choices', 'localStorage, sessionStorage', 'The theme, Less transparency, Show guidance, the steps left open, "this computer only" for this visit']], [2400, 2600, W - 5000]));

  // 5
  C.push(H1('5. Security and keys'),
    H2('What is protected, and from whom'),
    P('Everyone on the team can reach the common folder, so the files themselves must be useless without an account: every record but the accounts is locked, and only a signed-in person\'s keys open it. The people with a role are trusted with what their role shows; the tool keeps each role to its own data, and an agent to their own place. The page cannot send anything anywhere.'),
    H2('The keys'),
    img(keys, 600, 'The keys'), caption('From a password to the records: the password unlocks the person\'s private key, which opens the keys granted to them.'),
    table([['', 'Numbers'],
      ['Passwords', 'PBKDF2-SHA256, 600,000 rounds, a 16-byte salt per account; 512 bits in the shared folder (the check and the key that unlocks the private key), 256 elsewhere'],
      ['Records', 'AES-GCM 256, a new 12-byte IV each save, the record\'s path and tag as additional data'],
      ['A person\'s keys', 'RSA-OAEP 2048 (SHA-256); the private key kept locked with AES-GCM'],
      ['The data export', 'PBKDF2-SHA256, 600,000 rounds, AES-GCM 256, a password of at least 8 characters (older files at 250,000 still open)']], [2000, W - 2000]),
    H2('Grants'),
    bullets(['**A staff role** (admin, WFM analyst, WFM manager, senior manager, supervisor, quality team): when an admin gives it, the team\'s data key is wrapped for that person\'s public key and kept in their account.',
      '**An agent**: when their supervisor approves them, only that agent\'s own key is wrapped for them; they open only `agent/<their record>/…`.',
      '**Agents\' keys** are kept in `akeys/<person>`, locked with the data key: staff open an agent\'s place through them.',
      '**The data key** is made by the very first admin of a new shared folder (`meta/keys` says when and by whom; it never holds the key).',
      '**A role given early**: when someone is given a role before they ever signed in (so before they had keys), the next admin session after their first sign-in gives them the data key and records their key\'s fingerprint with the role; after that, a changed key is not trusted by itself.',
      '**The role** is kept in `dir/<id>`, locked with the data key, so only staff can change it; "built-in" admins come only from the team copy\'s own settings, never from an account file.',
      'A password reset makes the old keys unusable: the person gets a new key pair at the next sign-in, and their access is given again.']),
    H2('Sessions'),
    bullets(['Keys exist only in the tab\'s memory, from the sign-in to the sign-out (which reloads the page) or the lock.', 'The page locks after 5, 15, 30 or 60 minutes without activity (15 by default, each person chooses), checked every 15 seconds; while locked, everything behind the lock screen is inert.', 'Five wrong passwords bring a short wait before the next try. A username that does not exist takes as long to check as one that does.']),
    H2('No network, and text that cannot run'),
    bullets(['The no-network rule is set by the page itself as it opens (section 2): any web address is refused, so neither a mistake nor planted text could send the data anywhere.', 'Every text from a file or a person is escaped before it is shown or put in an email body (`test/xss.cjs` plants text in every place it can go).', 'The emails are drafts the person sends from Outlook.']),
    H2('Backups'),
    P('WFM team › Data › Export (admin and the WFM team): every record, opened with the team\'s key, then locked again with a password chosen there, in one `.mcbak` file. Accounts, passwords and keys never go in it (`accounts`, `meta`, `akeys`, `dir` are left out): everyone keeps their own sign-in. The saved files go in only when asked. Import shows what is in a file, then writes every record back, replacing the same records, and closes the Undo history.'),
    H2('The open risks, by design'),
    table([['Risk', 'Why it is accepted', 'What limits it'],
      ['Staff share one data key, which is not changed', 'A shared folder with no server cannot hand out keys per record', 'Turning an account off stops it signing in; the folder\'s own permissions decide who can copy the files'],
      ['Account files are readable', 'They must be read before anyone signs in', 'They hold names, usernames, sign-in times, a password check and locked keys: nothing that opens a record without the password'],
      ['File names show record paths', 'Paths are how records are found', 'They name collections and ids (a month, a record id), not what the record says'],
      ['Anyone who can write to the folder can delete or damage files', 'There is no server to refuse them', 'The share\'s own permissions and backups, and the data export'],
      ['The last save wins', 'No server to merge two saves', 'Records are small and mostly one person\'s; Undo checks before it puts back']], [3000, 3100, W - 6100]));

  // 6
  C.push(H1('6. The records'),
    P('Every record is one file in MC Data. `<month>` is a month (2026-09), `<person>` a person\'s record id.'),
    table([['Records', 'What they hold', 'Locked with'],
      ['`accounts/<id>`', 'An account: name, username, the password check, the locked private key, the grants', 'Readable'],
      ['`meta/…`', 'The folder\'s mark, the sign-in settings, the supervisors list for the sign-up, when the data key was made (never the key)', 'Readable'],
      ['`dir/<id>`', 'The account\'s role, person and key fingerprint', 'Data key'],
      ['`akeys/<person>`', 'An agent\'s own key', 'Data key'],
      ['`agent/<person>` and its `months`, `forms`, `reply`, `sign`, `obj`', 'An agent\'s own place: profile, months, forms, their part, signatures, objections', 'That agent\'s key'],
      ['`roster/<person>`', 'One person', 'Data key'],
      ['`history/<month>`, `final/<month>`', 'Each month\'s rows; a finalized month, frozen', 'Data key'],
      ['`att/<month>/edits/<person>`, `dednext/<month>`, `dedfix`', 'Attendance corrections and exceptions; the deduction period\'s days dropped in its box (both months)', 'Data key'],
      ['`kpi/<month>`, `ksrc/<…>`, `quality/<month>`', 'The KPI values and their sources; the quality EVAL', 'Data key'],
      ['`rules/<from>`, `config/scorecards`, `config/spvcard`', 'The incentive rules and scorecards', 'Data key'],
      ['`forms/<id>`', 'One-to-one forms', 'Data key'],
      ['`cycle/<month>`, `spvdone`, `steps/<month>`, `cyclelog`', 'The month close: the deadline, finished teams, steps ticked, its log', 'Data key'],
      ['`daily/<day>`, `dailymail/<day>`, `dailytool/…`, `ivr/<day>`, `inter/<…>`', 'The daily data, the brand emails, the daily review, the IVR record, the interactions', 'Data key'],
      ['`upmeta/<id>`, `upfile/<id>`, `repmeta/<id>`, `repfile/<id>`', 'Saved uploads and saved workbooks', 'Data key'],
      ['`config/…`', 'Settings, the logo, the calendar, the emails\' settings, the addresses, the IDs file, name answers, attendance links, what Recognise files was taught, the incentive list, Smart-Link\'s list, the decks\' settings, outages, logos, call days', 'Data key'],
      ['`cmp/<month>`, `cover/now`, `fresh/<kind>`', 'A reconciliation\'s summary; vacation cover; when each kind of data last came in', 'Data key']], [3500, 4300, W - 7800]));

  // 7
  C.push(H1('7. The counting engine'),
    P('The whole month is counted again, in one pass, each time something changes: a file in, a value typed, someone else\'s save. The count is a chain of plain functions over the state; every page, workbook, email and incentive reads its result, so they cannot disagree.'),
    img(pipe, 560, 'One count of the month'), caption('refresh() in js/ui3.js: each step feeds the next. When auto-linking made a sure link, the month is counted once more.'),
    H2('The rules it applies'),
    table([['Measure', 'How it is counted'],
      ['Shift days', 'An agent\'s timed activities are grouped into shifts; a new shift day starts after a gap of more than 3 hours'],
      ['Scheduled minutes', 'The activities with a working code: On Queue, Break, Meal, Update Break Time, Training'],
      ['Actual minutes', 'Time in a working status (On Queue, Break, Meal, Training, Meeting) inside the scheduled work, to the minute; exceptions count as worked'],
      ['Deduction (Diff)', 'Scheduled minus actual each day, never below zero; a day with no actual is an absence (attendance), not a Diff; the month\'s deduction sums the days in the deduction scope; the deduction email\'s period runs from the 13th of the month before to the 12th'],
      ['Adherence', 'A day counts only at or above the floor; the month is the average of the days that count'],
      ['Attendance', 'Genesys for CC and SM; the supervisors\' templates and sheets for the rest, merged with safe fixes; corrections on top'],
      ['KPI rank', '5 at or past the first band, 4, 3, 2 for the next bands, else 1 ("lower is better" KPIs use maximums); percentages to a whole % and seconds to whole seconds first; NA counts as 5 by default'],
      ['Final rank, final %', 'The weighted average of the ranks (a missing KPI scales the others), to 2 decimals; final % = final rank ÷ 5, to a whole %'],
      ['Days %', 'Counted days ÷ scheduled days (AL, SL, National Day, Compassionate, Eid, ML, Unpaid, Absent count as scheduled by default)'],
      ['Earned', 'Base × days % × final %, rounded: 1,000 × 18/22 × 87% = 712'],
      ['Eligibility', 'Not eligible under the minimum final % (80%), with an attitude critical error, under 5 days attended, or under the months in the job the rule asks; the senior manager can decide either way, logged']], [2300, W - 2300]),
    gap(80), note('Always the month\'s own rules', ['Every month is counted with the rules in force for it (`rules/<from>`), so a change of rules never touches a closed month; a finalized month is frozen (`final/<month>`).']),
    H2('Where it runs'),
    P('`js/core.js` has no dependencies and runs in a browser or in Node 18 and later: `npm test` runs the same engine the page runs. The engine\'s source is also kept as text in the page (`#engine-src`), so the files are read in a Web Worker started from it; if a worker cannot start, the page does the work itself.'));

  // 8
  C.push(H1('8. Readers and writers'),
    H2('Files in'),
    table([['Format', 'Read by', 'For'],
      ['.xlsx, .xlsm', 'The tool\'s own zip reader (on the browser\'s deflate-raw) and XML reading, `core.js`', 'Genesys exports, attendance sheets, the EVAL, the IDs file, HR\'s hire dates, old incentive workbooks, the old Excel of a month'],
      ['.xlsb', 'Its own binary (BIFF12) reader, `core.js`', 'The same, saved as binary'],
      ['.csv, .txt', '`core.js`; the interactions export in its own worker (`inter.js`)', 'Genesys exports as CSV; the interactions export'],
      ['.msg (Outlook)', 'The message\'s body text, `extras.js`', 'The Teams Distribution email, FRiENDi hire dates, corrections after the review, the performance review email'],
      ['.eml', '`attupd.js`, `updparse.js`', 'Corrections after the review'],
      ['.xls (old Excel)', 'Not read: the tool asks for it to be saved as .xlsx', '']], [1900, 3700, W - 5600]),
    P('Whatever the file, **Recognise files** works out what it is from its sheet names and columns (English and Arabic), its month and the people in it, and where it goes; it runs in the worker with the reading, in one pass.', { before: 100 }),
    H2('Files out'),
    table([['Output', 'Written by', 'How'],
      ['The deduction workbook (.xlsx)', '`writer2.js`', 'Its own workbook writer: the raw exports in raw sheets, every figure a live formula on them'],
      ['The incentive data workbook', '`writer_inc.js`', 'The four tabs of the file sent to the champions'],
      ['Attendance templates, the IVR workbook, Smart-Link\'s file', '`atttpl.js`, `ivrbook.js`, `ui3.js`', 'Each with its own formulas'],
      ['One-to-one and final forms (.pdf)', '`forms.js`', 'Its own PDF writer: Helvetica, lines, boxes, one logo'],
      ['Decks (.pptx)', '`pptx.js`, `bodeck.js`, `wcdeck.js`, `prdeck.js`, `tpllogos.js`', 'Its own PowerPoint writer: shapes, text, pictures (PNG, GIF), tables and native charts; the Weekly commercial deck in the team\'s own template (its logos built in), the others on the Beyond One template\'s look'],
      ['Emails (.eml)', '`extras.js`, `rbx.js`', 'Outlook drafts: `X-Unsent: 1` opens them as a new mail ready to send; pictures travel inside'],
      ['The data export (.mcbak)', '`backup.js`', 'Section 5']], [3000, 2700, W - 5700]),
    P('Every file is a download the person keeps (a link to a Blob); the online page uses its own downloads. No writer needs a library from outside the file.', { before: 100 }));

  // 9
  C.push(H1('9. Background work and performance'),
    bullets(['**Workers**: files are read and recognised in a Web Worker started from the engine\'s text; the interactions export (the biggest file) has its own worker. The page stays usable while they work.',
      '**Pools**: reads 8 files at a time; saves run 6 at a time, in order per record.',
      '**Memory**: each record is kept once in memory with its signature; a collection is read from disk once, then only what changed.',
      '**One count**: the month is counted in one pass and the pages are drawn from it; what did not change on screen is not redrawn with motion.']),
    H2('How many people at once'),
    P('`tools/loadtest/run.cjs` opens many people in one browser, each a page with the tool\'s own shared-folder code, the team\'s key, two collections watched as staff pages watch them, and a save of their own record every 15 to 45 seconds, on a folder that starts with a busy day\'s markers. At the end it checks each person\'s last save as every other person sees it.'),
    table([['People', 'Old markers', 'Saves', 'Failed', 'Lost', 'A save reached each other person in (median / 95% / slowest)'],
      ['10', '500', '45', '0', '0', '3.0 / 5.0 / 5.0 s'], ['50', '0', '167', '0', '0', '2.8 / 5.0 / 5.5 s'], ['50', '3,000', '166', '0', '0', '10.3 / 16.8 / 19.2 s'], ['100', '3,000', '262', '0', '0', '23.1 / 40.3 / 63.0 s']], [1100, 1400, 1000, 1000, 1000, W - 5500]),
    P('All the people ran on one 4-core computer, sharing its processor and disk; each person\'s own computer does only their share, and the team\'s network share was not measured. 200 people did not fit in that computer\'s memory: the limit of the test, not of the tool.', { before: 100 }));

  // 10
  C.push(H1('10. Undo and Redo underneath'),
    bullets(['**What is kept**: for each change a person makes that can be put back exactly, its words, how to put it back and how to make it again (the change\'s own code), the records it touches and its month. The last 50, in memory only, one history per person in the tab. The history writes nothing itself.',
      '**Fingerprints**: every write the tab makes goes through a thin wrapper around the store\'s `doc()`, which notes what this tab last wrote to each record (canonical JSON, keys sorted).',
      '**Before an Undo or a Redo**: the person may still make that change; the month is not final; its save went through (not waiting on Try again); and the records it touches are read again (only those) and compared with what this tab wrote. If someone else changed them, the person chooses: **Keep their change** or **Undo anyway**.',
      '**Several as one**: a change made of many writes (Fix the roster\'s sure fixes, a bulk decision) is grouped as one entry.',
      '**Closing**: when a change is sent to someone or replaced (a supervisor\'s final sent to an agent, an accepted objection fixed in the attendance) or a backup is imported, the history of the records it wrote is closed, so Ctrl Z cannot take back what someone else now has.',
      '**A race**: an entry is used only if it is still in the list when it runs, so two quick presses cannot run one entry twice.']));

  // 11
  C.push(H1('11. Tests and tools', { br: false }),
    table([['Run', 'What it is', 'What it covers'],
      ['`npm test`', '14 suites in Node: unit, rules, recon_unit, recog, atttpl, ctbook, smartlink, weekly, updparse, prdeck, onepage, ivrbook, joining, supply', 'The engine, the rules, the readers and the writers, with no browser; includes counting 10,000 made-up people'],
      ['`bash tools/runall.sh`', '48 browser suites against one built page, four at a time; the made-up exports come from `test/exports.cjs`, the made-up roster from `test/fixture.js`', 'Every page and flow: the build, the shared folder, accounts, trust, the XSS check, Undo, the flows walked, Fix the roster, the look'],
      ['`tools/ux/walk_jobs.cjs`', 'The walker', 'Each job\'s clicks, keys, places and trips out of Cadence'],
      ['`tools/ux/compare_outputs.cjs`', 'The outputs against the baseline', 'Workbooks, emails and files unchanged by a change to the interface'],
      ['`tools/loadtest/run.cjs`', 'Many people on one folder', 'Section 9'],
      ['GitHub Actions (`node.js.yml`)', 'Node 18, 20 and 22: install, build, `npm test`', 'Each push and pull request to the branch the workflow names']], [2600, 3600, W - 6200]),
    gap(), note('Made-up data only', ['Every test, fixture and screenshot uses made-up people: a first name and an initial, made-up IDs, example.com addresses. Real files never go into the repository.']));

  // 12
  C.push(H1('12. Deployment and operations'),
    H2('Putting it in place'),
    ...steps(['Put `Cadence.html` in the team\'s common folder. **Manage accounts › Team copy** makes the copy that carries the built-in admins.',
      'The first person opens it in Edge or Chrome, chooses the folder (or the MC Data folder inside it) and allows Edit files. An empty folder is set up and the first account becomes the admin.',
      'Everyone else opens the same file, chooses the same folder once per computer, makes an account and waits for a role (an agent for their supervisor).',
      'A folder in OneDrive or SharePoint: right-click it in File Explorer and choose **Always keep on this device**, so its files are there when the tool reads them.']),
    H2('Updating'),
    P('A new version is a new `Cadence.html` in the common folder (and a new team copy for the built-in admins); the data in MC Data stays where it is and the new version reads it.'),
    H2('Backing up and recovering'),
    bullets(['**WFM team › Data › Export**: the data in one password-locked `.mcbak` file; **Import** writes it back.', 'The share\'s own backups keep the files themselves.', 'A record that cannot be opened is listed, and the rest of the data still works; a folder that does not answer says so with the steps to take.', 'An account that lost its password: the admin resets it (a temporary password, changed at the next sign-in) and the access is given again.']));

  // 13
  C.push(H1('13. Limits and known issues', { br: false }),
    table([['Limit', 'What it means'],
      ['The last save wins', 'Two people saving the very same record within seconds: the later one is kept'],
      ['Seconds, not instantly', 'Others see a change within about 5 seconds (30 in a hidden tab); with 100 people and a busy day, a median of 23 seconds'],
      ['Edge and Chrome', 'Only browsers that can open a folder share the data; others keep it in that browser'],
      ['One data key for staff', 'Not changed when someone leaves (section 5)'],
      ['Undo is per tab, in memory', 'Gone after a reload or a sign-out; 50 changes'],
      ['Old Excel (.xls)', 'Not read: saved as .xlsx first'],
      ['Clocks', 'Markers carry the computer\'s time; the first look covers 5 minutes before a window opened, and a long sleep brings a full look']], [2600, W - 2600]),
    gap(), P('*Every name and number in this document is made up.*', { run: { color: K.MUTED } }));

  const d = K.doc({ title: 'Cadence - Backend', description: 'What Cadence has instead of a server, and how it works', header: 'Cadence · The backend: how it works underneath', children: C });
  const kb = await K.write(OUT, d); await K.close();
  console.log(`${path.relative(process.cwd(), OUT)}: ${kb} KB`);
})().catch(async e => { console.error(e); await K.close(); process.exit(1); });
