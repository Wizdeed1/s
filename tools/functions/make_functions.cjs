// Cadence - Functions and processes.docx: every function of Cadence and the process behind it. For each: who uses it, where, what it
// takes in, what it gives, what it keeps, the steps it runs, its rules, and the code that does it. Two diagrams (how the pieces fit,
// how the month is counted) and the records kept in the shared data. The facts come from the code (each module's own description,
// the counting engine js/core.js, js/kpi.js, js/extras.js), the tool's guide (js/shell.js) and the README. Made-up names only.
// Usage: NODE_PATH=$(npm root -g) node tools/functions/make_functions.cjs [out.docx]
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, LevelFormat,
  ImageRun, Footer, Header, PageNumber, BorderStyle, VerticalAlign } = require('docx');
const root = path.join(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || path.join(root, 'final', 'Cadence - Functions and processes.docx'));

// ------------------------------------------------------------------------------------------------ the look (as the journeys document)
const INK = '111827', MUTED = '5B6472', ACCENT = '0D76BD', LINE = 'D7DCE3', HEAD = 'EEF2F7', SOFT = 'F6F8FB', W = 9638;
function runs(text, o = {}) {
  const out = [], re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g; let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...o }));
    const t = m[0];
    out.push(t.startsWith('**') ? new TextRun({ text: t.slice(2, -2), bold: true, ...o }) : t.startsWith('`') ? new TextRun({ text: t.slice(1, -1), font: 'Consolas', ...o, size: (o.size || 21) - 2 }) : new TextRun({ text: t.slice(1, -1), italics: true, ...o }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...o }));
  return out;
}
const P = (text, o = {}) => new Paragraph({ children: runs(text, o.run || {}), spacing: { after: o.after ?? 120, before: o.before ?? 0 }, alignment: o.align, keepNext: o.keepNext });
const H1 = t => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)], pageBreakBefore: true });
const H2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const H3 = t => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] });
let listN = 0;
const bullets = L => L.map(t => new Paragraph({ children: runs(t), numbering: { reference: 'bul', level: 0 }, spacing: { after: 50 } }));
const steps = L => { const inst = ++listN; return L.map(t => new Paragraph({ children: runs(t), numbering: { reference: 'num', level: 0, instance: inst }, spacing: { after: 50 } })); };
const border = { style: BorderStyle.SINGLE, size: 4, color: LINE }, borders = { top: border, bottom: border, left: border, right: border };
function cell(text, w, o = {}) {
  const paras = (Array.isArray(text) ? text : [text]).map(t => new Paragraph({ children: runs(String(t), { size: o.size || 18, color: o.color, bold: o.bold }), spacing: { after: 30 } }));
  return new TableCell({ children: paras, width: { size: w, type: WidthType.DXA }, borders, shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: 'auto' } : undefined, margins: { top: 60, bottom: 60, left: 100, right: 100 }, verticalAlign: VerticalAlign.TOP });
}
function table(rows, widths, o = {}) {
  const sum = widths.reduce((a, b) => a + b, 0); if (sum !== W) throw new Error(`widths ${sum} ≠ ${W}`);
  return new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: widths,
    rows: rows.map((r, i) => new TableRow({ tableHeader: i === 0 && o.head !== false, cantSplit: true,
      children: r.map((c, j) => cell(c, widths[j], i === 0 && o.head !== false ? { bold: true, fill: HEAD } : { fill: o.fills ? o.fills(i, j) : undefined })) })) });
}
const note = (title, lines) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W], rows: [new TableRow({ children: [new TableCell({ width: { size: W, type: WidthType.DXA }, borders,
  shading: { fill: SOFT, type: ShadingType.CLEAR, color: 'auto' }, margins: { top: 120, bottom: 120, left: 160, right: 160 },
  children: [new Paragraph({ children: [new TextRun({ text: title, bold: true, color: ACCENT })], spacing: { after: 60 } }), ...lines.map(t => new Paragraph({ children: runs(t, { size: 19 }), spacing: { after: 40 } }))] })] })] });
const gap = (n = 120) => new Paragraph({ children: [], spacing: { after: n } });

/** one function: its card, how it works (numbered), its rules */
let fnN = 0;
function fn(f) {
  const out = [H2(`${f.no} ${f.title}`), P(f.what, { after: 100 })];
  const card = [['Who', f.who], ['Where', f.where], ['Takes in', f.takes], ['Gives', f.gives], ['Kept in', f.kept], ['Code', f.code]].filter(([, v]) => v);
  out.push(table(card, [1500, W - 1500], { head: false, fills: (i, j) => (j === 0 ? HEAD : undefined) }));
  out.push(new Paragraph({ children: [new TextRun({ text: 'How it works', bold: true, color: ACCENT })], spacing: { before: 140, after: 60 }, keepNext: true }), ...steps(f.how));
  if (f.rules && f.rules.length) out.push(new Paragraph({ children: [new TextRun({ text: 'Rules', bold: true, color: ACCENT })], spacing: { before: 120, after: 60 }, keepNext: true }), ...bullets(f.rules));
  if (f.extra) out.push(gap(60), ...f.extra);
  fnN++;
  return out;
}

// ------------------------------------------------------------------------------------------------ the diagrams
async function shot(svg, w, h) {
  const b = await chromium.launch(), p = await (await b.newContext({ deviceScaleFactor: 2, viewport: { width: w, height: h } })).newPage();
  await p.setContent(`<html><body style="margin:0">${svg}</body></html>`); const png = await p.locator('svg').screenshot({ type: 'png' }); await b.close();
  return { png, w, h };
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const boxSvg = (x, y, w, h, lines, fill, stroke, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 12}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>` +
  lines.map((t, i) => `<text x="${x + w / 2}" y="${y + h / 2 + (i - (lines.length - 1) / 2) * 19 + 6}" text-anchor="middle" font-size="${i === 0 && o.title ? 16 : 15}" font-weight="${i === 0 && o.title ? 700 : 400}" fill="#111827">${esc(t)}</text>`).join('');
const DEFS = `<defs><marker id="h" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#4B5563"/></marker><style>.ar{fill:none;stroke:#4B5563;stroke-width:1.8;marker-end:url(#h)}.ar2{fill:none;stroke:#4B5563;stroke-width:1.8;marker-end:url(#h);marker-start:url(#h)}</style></defs>`;
async function archDiagram() {
  const Wd = 900, Hd = 560;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${Hd}" viewBox="0 0 ${Wd} ${Hd}" font-family="Arial, Helvetica, sans-serif">${DEFS}<rect width="${Wd}" height="${Hd}" fill="#fff"/>
  ${boxSvg(20, 20, 250, 170, ['Files in', 'Genesys exports', 'attendance sheets, EVAL', 'IDs file, HR hire dates', 'Outlook emails (.msg)'], '#F6F8FB', '#9CA3AF', { title: true })}
  ${boxSvg(320, 20, 260, 520, ['', '', '', '', '', '', '', '', '', '', '', '', ''], '#E3F0FA', '#4A90C8')}
  <text x="450" y="52" text-anchor="middle" font-size="17" font-weight="700" fill="#111827">Cadence.html</text>
  <text x="450" y="74" text-anchor="middle" font-size="13.5" fill="#374151">in Edge or Chrome, on each</text><text x="450" y="92" text-anchor="middle" font-size="13.5" fill="#374151">person's own computer</text>
  ${boxSvg(340, 112, 220, 62, ['The pages', 'one set per role'], '#FFFFFF', '#4A90C8', { title: true, rx: 9 })}
  ${boxSvg(340, 188, 220, 62, ['Readers', 'every file, on this computer'], '#FFFFFF', '#4A90C8', { title: true, rx: 9 })}
  ${boxSvg(340, 264, 220, 62, ['The counting engine', 'month, KPIs, incentive'], '#FFFFFF', '#4A90C8', { title: true, rx: 9 })}
  ${boxSvg(340, 340, 220, 62, ['Writers', 'Excel, PDF, PowerPoint, .eml'], '#FFFFFF', '#4A90C8', { title: true, rx: 9 })}
  ${boxSvg(340, 416, 220, 62, ['The store', 'locks and unlocks records'], '#FFFFFF', '#4A90C8', { title: true, rx: 9 })}
  <text x="450" y="512" text-anchor="middle" font-size="13.5" font-weight="700" fill="#B42318">No server · no web request</text>
  ${boxSvg(630, 20, 250, 170, ['Files out', 'workbooks, PDFs, decks', 'Outlook drafts (.eml)', 'the person sends them'], '#F6F8FB', '#9CA3AF', { title: true })}
  ${boxSvg(630, 330, 250, 210, ['MC Data folder', 'next to the HTML', 'one locked file a record', '(AES-GCM)', '_changes markers: others', 'see a save in seconds'], '#E3F5EC', '#2E9E6A', { title: true })}
  <path d="M270,105 L338,218" class="ar"/><path d="M560,370 L628,105" class="ar"/><path d="M560,447 L628,447" class="ar2"/>
</svg>`;
  return shot(svg, Wd, Hd);
}
async function pipeDiagram() {
  const Wd = 900, Hd = 700, bw = 380, bh = 66, x1 = 40, x2 = 480, ys = [20, 116, 212, 308, 404, 500, 596];
  const L = [['Files dropped on Import', 'all at once, any order'], ['Recognise files', 'what each is, its month, where it goes'], ['The month\'s context', 'export names matched to the roster'],
    ['Attendance', 'Genesys (CC, SM), sheets, corrections'], ['The month model', 'schedule, actual, deduction, adherence, AHT'], ['KPIs and scores', 'ranks 1-5, weights, the final %'], ['The incentive', 'base × days % × final %, eligibility']];
  const R = [['Names not on the roster', 'auto-linked, or for you to link'], ['The IDs file', 'IDs filled; its questions'], ['Duplicates, Fix the roster', 'one person twice, wrong data'], ['Checks', 'only what needs a person'],
    ['The deduction workbook', 'live formulas on the raw exports'], ['The incentive data workbook', 'for the senior manager'], ['Emails, agents\' pages', 'drafts; each agent their own']];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${Hd}" viewBox="0 0 ${Wd} ${Hd}" font-family="Arial, Helvetica, sans-serif">${DEFS}<rect width="${Wd}" height="${Hd}" fill="#fff"/>
  ${L.map((l, i) => boxSvg(x1, ys[i], bw, bh, l, '#E3F0FA', '#4A90C8', { title: true })).join('')}
  ${R.map((l, i) => boxSvg(x2, ys[i], bw, bh, l, i < 4 ? '#FDEBD8' : '#E3F5EC', i < 4 ? '#D9822B' : '#2E9E6A', { title: true })).join('')}
  ${ys.slice(0, -1).map((y, i) => `<path d="M${x1 + bw / 2},${y + bh} L${x1 + bw / 2},${ys[i + 1]}" class="ar"/>`).join('')}
  ${[[2, 0], [2, 1], [2, 2], [4, 3], [4, 4], [6, 5], [6, 6]].map(([a, b]) => `<path d="M${x1 + bw},${ys[a] + bh / 2} C${x1 + bw + 30},${ys[a] + bh / 2} ${x2 - 30},${ys[b] + bh / 2} ${x2},${ys[b] + bh / 2}" class="ar"/>`).join('')}
</svg>`;
  return shot(svg, Wd, Hd);
}
const img = (d, w, title) => new Paragraph({ children: [new ImageRun({ type: 'png', data: d.png, transformation: { width: w, height: Math.round(w * d.h / d.w) }, altText: { title, description: title, name: title } })], spacing: { after: 80 }, alignment: AlignmentType.CENTER });

// ------------------------------------------------------------------------------------------------ the functions
const PARTS = [];
const part = (no, title, intro, fns) => PARTS.push({ no, title, intro, fns });

part('A', 'The platform', 'What every function stands on: one file, the shared data, the accounts, the pages each role has, the history of changes, and the tools every page shares.', [
  { no: 'A1', title: 'One file, no network', what: 'Cadence is a single HTML page that carries all of its code, fonts and images. It is opened from the common folder in Microsoft Edge or Google Chrome and needs nothing installed and no server.',
    who: 'Everyone', where: 'The common folder, next to MC Data', takes: '-', gives: 'The whole tool, in the browser', kept: '-', code: '`js/combine.py`, `js/assemble_standalone.sh` (the build), `js/csp_boot.html` (the no-network rule)',
    how: ['The sources in `js/` are joined into one page: `combine.py` puts the page\'s modules into one script; `assemble_standalone.sh` adds the page, the counting engine, the file writers, the motion and figure libraries and the fonts.',
      'The very first thing the page does is tell the browser to refuse any web address: only what is inside the file can be used.',
      'The page starts: it finds the shared data (A2), asks the person to sign in (A3) and opens the person\'s first page.'],
    rules: ['The tool makes no network request and sends no email itself: every email is an Outlook draft the person sends.', 'Text from files and from people is escaped on every page and in every email body, so planted text cannot run.'] },
  { no: 'A2', title: 'The shared data', what: 'Everyone works on one set of data: the MC Data folder next to the HTML, where every record is one locked file. A save on one computer reaches everyone else\'s page within seconds.',
    who: 'Everyone', where: 'The first screen: Connect the shared data', takes: 'The data folder, chosen once per computer', gives: 'Every record, read and kept live', kept: 'MC Data: one file per record, and small markers in `_changes`', code: '`js/store.js` (FolderStore), `js/ui3.js` (`folderStart`), `js/busy.js`',
    how: ['The first time, the person chooses the folder in the browser\'s own box and allows Edit files; the browser remembers it, and asks once per visit before the page may open it again.',
      'An empty folder is offered to be set up (the first admin); a folder with data opens to the sign-in.',
      'Each record is locked with AES-GCM: staff records with the team\'s data key, each agent\'s own records with that agent\'s key; account files stay readable but hold only scrambled passwords and locked keys.',
      'Every save writes the record and drops a small marker in `_changes`; every open page reads the markers every few seconds and reloads only the records that changed.',
      'While records are still being opened, a pill at the top says what is being read and how far it is.'],
    rules: ['Two people saving the very same record within seconds: the last save wins.', 'Measured: 100 people at once, every save reaching the others (median 23 s with a busy day\'s markers); the limit of the test, not of the tool.', 'Without a shared folder the tool can keep its data in this browser only ("Use this computer only").'] },
  { no: 'A3', title: 'Accounts, roles and keys', what: 'Each person signs in with a username and password. The role decides the pages; the keys decide what the person can read.',
    who: 'Everyone; the admin manages them', where: 'The sign-in screen; account menu › Manage accounts', takes: 'Name, username, password, what the person is (I am …)', gives: 'A signed-in person with a role', kept: '`accounts/<id>`, `dir/<id>` (role, person), `meta/keys`', code: '`js/auth.js`',
    how: ['Creating an account makes the person\'s own key pair (RSA-OAEP 2048), locked with their password (PBKDF2-SHA256, 600,000 rounds, 16-byte salt).',
      'The first account in an empty folder is the admin; later accounts wait for a role ("Waiting for access"); an agent picks their supervisor and waits for them.',
      'When the admin gives a staff role, the team\'s data key is locked for that person\'s key and stored with the account; when a supervisor approves an agent, only that agent\'s key is given.',
      'Signing in unlocks the person\'s keys with the password, in memory only. After 15 minutes away (the admin can change it) the page locks; the password unlocks it.'],
    rules: ['Roles: admin, WFM analyst, WFM manager, senior manager, supervisor, quality team, agent (and waiting).', 'A file read outside the tool is noise: only an account\'s keys open it.', '"Built in" admins come only from the team copy\'s own settings, never from an account file.', 'Five wrong passwords bring a short wait before the next try.'] },
  { no: 'A4', title: 'Pages, permissions, View as and vacation cover', what: 'Each role sees its own pages, in the order the month is done. The admin can preview any role; a WFM manager and a WFM analyst can stand in for each other.',
    who: 'Everyone', where: 'The sidebar; account menu › View as; WFM team › Vacation cover', takes: 'The role', gives: 'The role\'s pages and what they may change', kept: '`cover/now` (who is away, who ticked it, since when)', code: '`js/portal.js` (`WS_OF`, `isBuilder`), `js/viewas.js`, `js/cover.js`',
    how: ['The role decides the pages: admin (every page), WFM analyst (Dashboard, WFM team, Team), WFM manager (Dashboard, WFM team, Results, Team), senior manager (Dashboard, Supervisors, Team, Results, WFM team), supervisor (Team), quality team (Quality), agent (My page).',
      'Each change checks its own permission again when it runs (the WFM team changes the roster; only an agent\'s supervisor changes their attendance; only the senior manager or an admin changes the rules).',
      '**View as**: the admin opens any role\'s interface on the shared data; while it is on, the store refuses every write, so nothing a click does is kept.',
      '**Vacation cover**: the WFM manager ticks an analyst as away and gets the analysts\' tabs; an analyst ticks the manager and gets the manager\'s pages; unticking ends it. Everyone sees who is away.'],
    rules: ['Supervisors and WFM analysts do not see incentive amounts (earned SR).', 'Vacation cover is outside Undo: it is access, with its own tick.'] },
  { no: 'A5', title: 'Undo and Redo', what: 'Every change that can be put back exactly is kept in a history: Ctrl Z puts it back, Ctrl Y makes it again.',
    who: 'Every role but the agent', where: 'The two arrows before Refresh data; Ctrl Z, Ctrl Y; the message after a change', takes: 'The person\'s changes', gives: 'The last 50 changes, one at a time', kept: 'In memory only: gone after a reload or a sign-out', code: '`js/undo.js`',
    how: ['A change records how to put itself back and how to make itself again, the records it touches and its month.',
      'Before an Undo or a Redo it checks: the person may still make it, its month is not final, its save went through, and nobody else changed its records since (they are read again first).',
      'If someone else changed them, it asks: keep their change, or put yours back over it.',
      'A change that goes to someone else, or replaces the data (a supervisor\'s final, an objection\'s correction, a backup imported), closes the history of the records it wrote: their earlier changes leave the history.',
      'Several changes made as one (Fix the roster\'s sure fixes) are one entry.'],
    rules: ['Not in the history: finalizing, anything sent or signed, files made, accounts and keys, the data import, and what the tool does on its own.', 'In a text box being typed in, Ctrl Z is the browser\'s own.'] },
  { no: 'A6', title: 'The bell, Today and the month close calendar', what: 'The bell lists what is due for the person; the month close calendar gives every close step an owner and a due day.',
    who: 'Everyone', where: 'The bell at the top; Supervisors › Month close', takes: 'What the tool already knows', gives: 'A list of what to do now, each line opening its place', kept: '`steps/<month>` (steps ticked by hand), `config/calendar` (the days)', code: '`js/today.js`, `js/calendar.js`',
    how: ['For each person the tool lists their late and coming steps, one-to-ones to hold, objections to answer, forms to sign, agents and accounts waiting, stale daily data and names to link.',
      'The bell\'s number counts what is late or due in two days, the checks waiting for the WFM team, and (for the admin) the accounts waiting for a role.',
      'The ten close steps have due days (2, 3, 5, 5, 8, 9, 9, 10, 10, and the deduction after its period); most tick themselves when the tool sees them done.'],
    rules: ['Late steps show in red, the next two days in amber.', 'The senior manager can change the days.'] },
  { no: 'A7', title: 'Search', what: 'One box on every page that answers a line in plain words: a person, a measure, a month, a team, a page.',
    who: 'Everyone', where: 'Ctrl K (or /)', takes: 'A line typed ("lowest adherence Virgin", "absent yesterday")', gives: 'Answers straight away, and the place to open', kept: 'What each person picks, in this browser only', code: '`js/find.js`',
    how: ['Each word is matched against people, measures, months, days, teams, brands, supervisors and pages.', 'It completes the word being typed (Tab) and offers the next words.', 'It reads only what the signed-in person may see.'] },
  { no: 'A8', title: 'Settings', what: 'The numbers the counting uses and the tool\'s look.', who: 'Admin, WFM team', where: 'The gear (Settings)', takes: 'Targets, floors, scopes, the logo, the lock time', gives: 'Every page and file counted with them', kept: '`config/settings`, `config/logo`', code: '`js/ui3.js` (`persistSettings`, `fillSettings`)',
    how: ['The adherence target and floor, the deduction scope (which brands and teams), the deduction period (13th to 12th by default), the teams with no Genesys data, the people with no schedule, the logo, the sign-in lock time and the scorecards.', 'A change counts the month again at once; every setting change is in Undo.'] },
  { no: 'A9', title: 'Data export and import', what: 'Everything the tool keeps, out to one file locked with a password, and back.', who: 'WFM manager, WFM analysts, admin', where: 'WFM team › Data', takes: 'A password; or a .mcbak file and its password', gives: 'One .mcbak file; or the records written back', kept: 'The records themselves', code: '`js/backup.js`',
    how: ['Export opens every record with the team\'s key, then locks the whole set again with the chosen password (PBKDF2-SHA256, 600,000 rounds, AES-GCM), in one file; the kept files only when ticked.',
      'Import opens the file with its password, shows what is in it by kind, then writes every record back (the same records are replaced; nothing else is removed).',
      'After an import the history of changes is closed: an Undo would write the old data over the new.'],
    rules: ['Accounts, passwords and keys are never in the file: everyone keeps their own sign-in.', 'A made-up round count in a file is refused.'] },
  { no: 'A10', title: 'Saved uploads and saved workbooks', what: 'Every export and attendance sheet dropped is kept, so signing out loses nothing; every workbook built is kept to download again.',
    who: 'WFM team', where: 'WFM team › Import › Saved uploads; Export › Saved workbooks', takes: 'The files dropped; the workbooks built', gives: 'The month back in Build after a sign-in; the files to download again', kept: '`upmeta/<id>`, `upfile/<id>`, `repmeta/<id>`, `repfile/<id>`', code: '`js/uploads.js`',
    how: ['Each file is kept as it was dropped, with its month (from its own rows), its kind, who and when.',
      'At the first visit after a sign-in the latest month goes back in Build by itself, when Build is empty and the month is the one being closed.',
      'The list moves a file to another month, replaces it with a newer one, or deletes it (it asks once); a file moved back to the month Build holds goes back in Build.'],
    rules: ['A file taken out of Build is deleted from the saved ones too; Undo brings both back.', 'The online page keeps smaller files than a data folder.'] },
  { no: 'A11', title: 'Recognise files', what: 'Drop or choose anything: each file is recognised on this computer and sent where it belongs.', who: 'WFM team, quality team', where: 'WFM team › Import; any drop zone; the Recognise files panel', takes: 'Any file: .xlsx, .xlsb, .csv, .msg, .eml, images', gives: 'Each file in its place, or a question', kept: '`config/recog` (what the tool was taught)', code: '`js/recog.js`, `js/recog_core.js`',
    how: ['Each file gets a verdict from its sheet names, its columns (English and Arabic, spelling slips allowed), its title rows, its dates and its first values.',
      'Sure files of the month go to their place at once (the four Genesys exports, attendance sheets, the IDs file, the EVAL, the KPI file, the old Excel); the month in the file beats the month in its name.',
      'Anything unsure opens the panel: what the file looks like and why, its month, who in it is on the roster, and where it can go.'],
    rules: ['Genesys exports of another month go to the history, not to this month.', 'A file it does not know stays aside with "What is it?".'] },
]);

part('B', 'The roster', 'The roster is the list of people every report and every incentive is counted for. These functions keep it right.', [
  { no: 'B1', title: 'The roster and its people', what: 'One record per person: name, National ID, brand, team, status, supervisor, email, Genesys system name, other spellings, joining date, scorecard and own base.',
    who: 'WFM team changes it; everyone reads it', where: 'WFM team › Review › People (cards or table); each person\'s page', takes: 'Typing, a roster file, HR\'s hire dates', gives: 'The people of every report', kept: '`roster/<id>`', code: '`js/ui3.js` (`updatePerson`, `addPerson`, `removePeople`)',
    how: ['**Add person**, edit in the table or on the person\'s page, or **Import roster** (a roster file, or HR\'s hire dates as a workbook or an Outlook email: then only the joining dates change).',
      '**Export roster** gives the roster as a file (a cell starting with = + - @ is kept as text).',
      'Every change is saved as it is made and counted at once; each is in Undo.'],
    rules: ['Status Inactive leaves a person out unless they worked enough days that month.', 'Rows that are day codes or headings (an attendance sheet\'s legend read as names) are not people.'] },
  { no: 'B2', title: 'The IDs file', what: 'HR\'s list of National IDs, brands and teams, kept beside the roster to keep it in line.', who: 'WFM team', where: 'Import (dropped with the month); Review › Checks; Fix the roster', takes: 'The IDs file (ID, name, brand, team)', gives: 'IDs filled; its questions answered', kept: '`config/ids`', code: '`js/ui3.js` (`idSync`, `idsAction`)',
    how: ['Each row is matched to a person by ID, then by name, then by a close name (only when one person clearly fits and has no ID).',
      'An exact name match with no ID on the roster: the ID is filled by itself.',
      'The rest become questions: same person? (a close name), two National IDs (keep or use the file\'s), brand or team differs, in the file but not on the roster (add).'],
    rules: ['An answer "keep the roster" is remembered with the file and not asked again.'] },
  { no: 'B3', title: 'Supervisors and teams', what: 'Each person\'s supervisor is another person on the roster.', who: 'WFM team, admin', where: 'People › Supervisors…; Manage accounts › Agents', takes: 'The Teams Distribution email or file', gives: 'Each person\'s supervisor', kept: 'The roster (each person\'s supervisor); `meta/supervisors`', code: '`js/extras.js` (`showDistribution`, `planDistribution`)',
    how: ['The distribution is read: team leads and their agents; each lead is found on the roster.', 'It shows what would change (changes, already right, not matched) before it is applied.', 'Only the Supervisor column changes; people not in the distribution keep theirs.'] },
  { no: 'B4', title: 'Genesys names', what: 'Genesys writes people\'s names its own way. A person\'s system name links their roster record to the exports.',
    who: 'WFM team', where: 'Review › Checks (Link panel), People › Match system names', takes: 'The names in the exports nobody on the roster matches', gives: 'Each export name linked to a person, or a new person', kept: 'The roster (system name, other spellings), `config/nameLinks` (not this person, different people)', code: '`js/sysnames.js`, `js/checks.js` (Link panel)',
    how: ['After each count, an export name nobody matches is compared with every roster name and system name.',
      'Names that clearly match one person are linked by themselves (auto-link), and the month is counted again.',
      'The rest: the **Link panel** offers the likely people and a search; **Match system names** lists every such name with its suggestion and confidence (Ready, Check, Conflicts, No match); the find button searches the roster by name, Genesys name or National ID.',
      'Saving a match sets the system name; with "Use the Genesys name as the name" on, the roster name becomes the Genesys name and the old one is kept as another spelling.'],
    rules: ['"Not this person" is remembered: that person is never offered for that name again.', 'The roster people not found in any export are listed by team: the teams the exports count first, the others folded.'] },
  { no: 'B5', title: 'Duplicates', what: 'Finds one person entered twice, and combines them.', who: 'WFM team', where: 'People › Duplicates; Review › Checks', takes: 'The roster, the exports', gives: 'One record per person', kept: 'The roster; `config/nameLinks` (different people)', code: '`js/sysnames.js` (`dupGroups`, `combinePlan`, `combineApply`)',
    how: ['Groups: the same National ID, the same Genesys name, the same person under two spellings (alike names), one name twice inside an export.',
      'A plan says which record stays (the one with the ID, or found in the exports) and what moves to it: forms, quality rows, attendance corrections, supervised people, the incentive list.',
      '**Combine** applies the plan (one Undo puts everything back); **These are different people** stops the pair being offered again.'],
    rules: ['A group is "sure" (combined in bulk) only with the same ID or Genesys name and names alike in two or more words, or the same name where only one is in the exports.'] },
  { no: 'B6', title: 'Fix the roster', what: 'One panel that finds everything wrong with the roster, with the evidence for each, and fixes it.', who: 'WFM team', where: 'People › Fix the roster; Review › Checks (one line)', takes: 'The roster, the exports, the incentive files in the history, the IDs file, the duplicate finder, Match\'s proposals', gives: 'Findings in three groups, each with its fixes', kept: 'Nothing new: each fix is the page\'s own change', code: '`js/rosterfix.js` (`rosterScan`, `rfFixSure`)',
    how: ['One scan finds: rows that are not people, duplicates, export names nobody matches, missing or odd National IDs, a status the exports contradict, system names no export has, the IDs file\'s questions, missing joining dates, agents with no supervisor.',
      '**Sure** findings (the evidence leaves no doubt) are fixed one by one or all together as one change in the history.',
      '**To check** findings are one at a time, each with its evidence and choices; **For information** findings open the place that fixes them.'],
    rules: ['A missing ID is "sure" only when an incentive file wrote it next to the person\'s own Genesys name, in the same brand and team, and nobody else has it; found by name alone it is to check.',
      'A status change is never sure; a new joiner (never in an incentive file) is not asked about as gone.', '"Not now" lasts for the visit.'] },
  { no: 'B7', title: 'Names from other files', what: 'The EVAL, the interactions export, the daily review and the KPI file name people their own way; the tool works out who is who.',
    who: 'Automatic', where: 'Wherever such a file is read', takes: 'A name ("Sara Saleh")', gives: 'The roster person it is ("Sara Ahmed Salih"), or a question', kept: 'The answers, per file kind', code: '`js/namelink.js`',
    how: ['Each name is compared with each person\'s name, Genesys name and work email: the first name, then the family name by how it sounds, then the names in between, with the brand and team as a check.', 'A name is linked only when one person clearly fits best and nobody else fits nearly as well; the rest are asked, and the answers remembered.'] },
]);

part('C', 'Building and counting the month', 'How the month\'s files become the numbers every report, email, page and incentive uses.', [
  { no: 'C1', title: 'Reading the Genesys exports', what: 'The four monthly Genesys exports are read on this computer.', who: 'WFM analyst', where: 'WFM team › Import', takes: 'Monthly Adherence; Agents Performance Summary (AHT); Schedule activities; Agent Status Timeline (.csv or .xlsx)', gives: 'Each export in its slot, read', kept: 'Saved uploads (A10)', code: '`js/core.js` (`parseGenesysAdh`, `parseAHT`, `parseSchedule`, `parseTimeline`), `js/ui3.js` (`addFiles`)',
    how: ['Each file is read (CSV, or the Excel zip read by the tool\'s own reader) and its kind found from its columns.', 'Adherence: a value per agent per day. AHT: seconds per agent (the voice row when there are several media).', 'Schedule: each agent\'s timed activities. Timeline: each agent\'s statuses with their start and end.', 'The month is guessed from the dates in the files unless chosen by hand.'],
    rules: ['A newer export of the same kind replaces the older one.', 'One display name twice in the adherence export: only the first row is used, and a check says so.'] },
  { no: 'C2', title: 'Counting the month', what: 'Every time something changes, the whole month is counted again, in one pass.', who: 'Automatic', where: 'Every page', takes: 'The exports, the attendance, the roster, the settings', gives: 'The month model every page and file reads', kept: 'The month being built is saved as the analyst works', code: '`js/ui3.js` (`refresh`, `computeModel`), `js/glue.js`',
    how: ['The exports and the roster make the month\'s context: each export row is matched to a person by system name, name or ID.',
      'Attendance is put together (C5): Genesys for CC and SM, the supervisors\' sheets for the rest, then the supervisors\' corrections.',
      'The month model is made per person (C3, C4): schedule, actual, deduction, adherence, AHT, whether they are shown.',
      'The KPIs and scores (C6), the names not on the roster (B4), the auto-links, the IDs file (B2), the duplicates (B5) and the checks (C8) follow; then every page is drawn again.'],
    extra: [] },
  { no: 'C3', title: 'Schedule, actual and the deduction', what: 'The deduction is the minutes an agent was scheduled to work but was not working, day by day.', who: 'Automatic', where: 'The deduction workbook; the deduction email', takes: 'Schedule activities; Agent Status Timeline; exceptions', gives: 'Scheduled and actual minutes per day; the Diff; the month\'s deduction', kept: 'The month', code: '`js/core.js` (`computeDaily`), `js/ui3.js` (`computeModel`)',
    how: ['**Shift days**: an agent\'s timed activities are grouped into shifts; a new shift day starts when the gap since the last activity is more than 3 hours.',
      '**Scheduled minutes** of a day: the activities with a working code (On Queue, Break, Meal, Update Break Time, Training).',
      '**Actual minutes** of a day: the time in a working status (On Queue, Break, Meal, Training, Meeting) inside the scheduled work, rounded to the minute.',
      '**Exceptions** the supervisors send (a reason, a time span, a whole day) count as worked.',
      '**Diff** of a day = scheduled minus actual, never below zero; a day with no actual at all is an absence, counted in attendance, not in the Diff.',
      'The month\'s deduction is the sum of the Diffs, for the brands and teams in the deduction scope (Settings).'] },
  { no: 'C4', title: 'Adherence and AHT', what: 'How each agent\'s adherence and handling time are taken for the month.', who: 'Automatic', where: 'Review, Results, the workbooks', takes: 'Monthly Adherence; Agents Performance Summary', gives: 'Adherence per day and for the month; days under target; AHT', kept: 'The month', code: '`js/core.js` (`adhVal`, `ahtSeconds`), `js/ui3.js` (`computeModel`)',
    how: ['A day\'s adherence counts only at or above the floor (Settings); days under it are treated as not applicable.', 'The month\'s adherence is the average of the days that count; "days under target" counts the days under the target.', 'AHT is the agent\'s seconds from the performance summary (voice first).'] },
  { no: 'C5', title: 'Attendance', what: 'Each person\'s day: Attend, a number of minutes late, OFF, a leave code, or Absent.', who: 'WFM team; supervisors correct it', where: 'Import (sheets, templates); Team › Attendance; Review › Checks', takes: 'Genesys (CC, SM); the supervisors\' templates and sheets (TS, MG, CT, QA, DE, WF); the CT incentive workbook; corrections', gives: 'One attendance month per person', kept: '`att/<month>/edits/<person>` (corrections); `dednext/<month>` (the period\'s first days)', code: '`js/attendance.js`, `js/atttpl.js`, `js/attui.js`, `js/extras.js` (Genesys attendance), `js/attupd.js`',
    how: ['CC and SM: each day from the Schedule and the Timeline (worked, late, absent, off).',
      'Other teams: **Attendance templates** (one per department or supervisor) carry a row only for a late, absent, leave or day off; every other day is a working day.',
      'Sheets from several supervisors are merged with safe automatic fixes (dates, tabs); where two files disagree on a day, a check asks which.',
      'Supervisors correct a day on Team › Attendance; corrections after the review come back through the deduction email (D3).'],
    rules: ['**Attended** = Attend days + late days (a day late by more than the rule\'s minutes can count as Absent; its minutes still count as tardy).', '**Scheduled days** = attended + the days whose code the rules count (AL, SL, National Day, Compassionate, Eid, ML, Unpaid, Absent by default).',
      '**Counted days** = attended less any absence penalty the month\'s rules set.', 'OFF and blank days are not scheduled.'] },
  { no: 'C6', title: 'KPIs and scorecards', what: 'Each person\'s KPIs are ranked 1 to 5 and weighted into a final rank and a final %.', who: 'Automatic; the senior manager sets the rules', where: 'Review › KPI results; Results; the incentive file', takes: 'Genesys (adherence, AHT), attendance (tardy), the quality EVAL, the KPI file, the month\'s figures, values typed by hand', gives: 'A rank per KPI; the final rank and final %', kept: '`kpi/<month>`, `quality/<month>`, `rules/<from>`', code: '`js/kpi.js` (`rank`, `score`), `js/ui3.js` (`computeKpi`)',
    how: ['Each department has a scorecard (CC, SM, CT, QA, WF, TS, DE, the SPVs) and some people a card of their own: a list of KPIs with weights and bands.',
      'Each KPI\'s value comes from its source: Genesys, attendance, the EVAL, the KPI file, the month\'s figure (one per brand), or a value typed by hand; NA where it does not apply.',
      'Percent KPIs are rounded to a whole % (94.99% → 95%) and seconds to whole seconds before ranking.',
      '**Rank**: 5 at or past the first band, 4 the second, 3 the third, 2 the fourth, else 1 (for "lower is better" KPIs the bands are maximums).',
      '**Final rank** = the weighted average of the ranks (a missing KPI: the others are scaled to their weights), rounded to 2 decimals; **final %** = final rank ÷ 5, rounded to a whole %.'],
    rules: ['A KPI marked NA counts as rank 5 by default.', 'Team Performance (for supervisors) is the average final % of the people they supervise.'] },
  { no: 'C7', title: 'The incentive and who earns it', what: 'How much each person earns, and the barriers that stop it.', who: 'Automatic; the senior manager decides exceptions', where: 'Results; the incentive file; My page', takes: 'The final %, the days, the base, the joining date, the EVAL\'s critical errors', gives: 'Days %, target, earned SR; eligible or why not', kept: 'The month; the senior manager\'s decisions with it', code: '`js/kpi.js` (`score`), `js/extras.js` (`baseOf`, `eligibility`, `eligFrom`)',
    how: ['**Base**: the person\'s own base for that month in the rules, else their own base on the roster, else their scorecard\'s base (one per brand for the SPVs and managers), else the brand\'s base.',
      '**Days %** = counted days ÷ scheduled days (never rounded).',
      '**Target** = base × days %; **earned** = base × days % × final %, rounded (for example 1,000 × 18/22 × 87% = 712).',
      '**Eligibility**: not eligible with a final % under the minimum (80%), an attitude critical error, fewer days than the minimum (5) attended, or fewer full months in the job than the rule (from the joining date).',
      'The senior manager can decide eligibility either way, or adjust a result; each decision is logged.'],
    rules: ['Months in the job: the month someone joined counts as the first only when they joined on the 1st.', 'Every month is scored with the rules in force for it, so a change never touches a closed month.'] },
  { no: 'C8', title: 'Checks', what: 'Only what needs a person, grouped by how urgent it is.', who: 'WFM team', where: 'Review › Checks; the bell', takes: 'The month model and every file', gives: 'Checks: decide, warnings, information, fixed', kept: '-', code: '`js/ui3.js` (`computeNotes`), `js/checks.js`',
    how: ['Each part of the count adds its checks: rows that are not people, files that disagree on a day, names not on the roster, people with no schedule, the IDs file\'s questions, missing KPI values, missing joining dates, duplicates, the roster\'s things to fix.',
      'Each check carries its fix where it is named (link, add, use, keep, open).', 'The bell counts the checks that need a decision or are warnings.'] },
  { no: 'C9', title: 'The deduction workbook', what: 'The month\'s workbook of adherence, AHT, the deduction and attendance, with live Excel formulas.', who: 'WFM analyst', where: 'WFM team › Export › Build Excel', takes: 'The month model', gives: 'A workbook; a plain copy in MC Data › MC Reports only if chosen', kept: 'Saved workbooks (locked)', code: '`js/writer2.js`',
    how: ['The raw exports go in Raw Adherence, Raw AHT, Raw Schedule and Raw Actual.', 'Adherence Detail, the average adherence, AHT, the Monthly Deduction, the Monthly Summary and the Attendance Report are formulas on those raw sheets, so any number can be checked in Excel.', 'People with no schedule in the month are left out of every sheet (Settings).'] },
  { no: 'C10', title: 'The incentive data workbook', what: 'The incentive file sent to the champions: every person\'s KPIs, final %, days and earned.', who: 'WFM analyst builds it; the senior manager sends it', where: 'WFM team › Export › Build incentive file', takes: 'The month model, the scores, the rules', gives: '"MC_all_team_incentive _data" workbook (4 tabs)', kept: 'With the shared data, for the senior manager', code: '`js/writer_inc.js`',
    how: ['The file is made from the same model the emails and checks use: the attendance report with its counted columns, the KPIs and ranks, the final % and the earned.', 'It is kept with the shared data; the senior manager\'s incentive email attaches it, without National IDs.', 'After corrections the card (and the bell) says the file is older than the last correction; building it again replaces it.'] },
  { no: 'C11', title: 'The history', what: 'Every month the tool has, its own and the old ones: the basis of trends, dashboards and comparisons.', who: 'WFM team', where: 'Review › History; Export › Add to the history', takes: 'The month built; old incentive workbooks; Genesys exports of other months', gives: 'One row per person per month', kept: '`history/<month>`, `final/<month>` (frozen when finalized)', code: '`js/history.js`',
    how: ['**Add to the history** keeps the month built.', 'Old "MC_all_team_incentive _data" workbooks (any layout) are read into one row per person.', 'Genesys exports of another month are added to that month\'s history (deduction only for agents whose schedule covers the whole month).'] },
  { no: 'C12', title: 'Smart-Link attendance', what: 'The month\'s attendance of Smart-Link\'s agents in Smart-Link\'s own file.', who: 'WFM analyst', where: 'Export › Smart-Link attendance', takes: 'Smart-Link\'s list (set once from any of its files); the shared month', gives: 'Smart-Link\'s attendance workbook, with its formulas', kept: '`config/smartlink`; Saved workbooks', code: '`js/ui3.js` (`buildSl`)',
    how: ['Set Smart-Link\'s list once from one of its attendance files (its ID and Name columns).', 'Each day\'s code, the late minutes and the counts with Smart-Link\'s own formulas, and the National IDs, as its file has them.', 'Made from the shared month with the supervisors\' corrections; sent to Smart-Link by the analyst.'] },
  { no: 'C13', title: 'Reconcile with the old Excel', what: 'While the old way still runs beside the tool, the old Excel of a month is lined up against the tool\'s.', who: 'Senior manager', where: 'Results › Reconcile with the old Excel', takes: 'Up to three old files (the final result, the incentive data, the deduction workbook), or the results table pasted from the email', gives: 'Every person lined up; each difference with its cause and its fix', kept: '`cmp/<month>` (the summary)', code: '`js/compare.js`, `js/recon.js`',
    how: ['Each file is recognised (its dates and title beat its name).', 'Every person is lined up (National ID, then name).', 'Each difference is put down to its cause: an own incentive base, days taken off for absences, days counted differently, a typing error in the old file.', 'Each cause has a fix (save the old bases into the rules, take an adjustment).'] },
]);

part('D', 'Emails and corrections', 'Every email is an Outlook draft the person sends; the tool sends nothing itself.', [
  { no: 'D1', title: 'Outlook drafts', what: 'How every email leaves the tool.', who: 'Every role that sends', where: 'Copy for Outlook; Download .eml', takes: 'The email the page made', gives: 'An .eml file Outlook opens as a draft, or the email copied', kept: '-', code: '`js/extras.js` (`saveEml`, `emlFile`)',
    how: ['The page makes the email (subject, recipients, body, attachments).', '**Download .eml** saves it as a file Outlook opens as a ready draft; **Copy for Outlook** copies it to paste.', 'The person sends it from Outlook and marks it sent where the page asks.'],
    rules: ['A line break in an address or a file name cannot start a header of its own.'] },
  { no: 'D2', title: 'The deduction and absences email', what: 'The month\'s deduction and absences to the champions: for review, then final.', who: 'WFM manager, WFM analysts', where: 'WFM team › Emails › Deduction and absences', takes: 'The shared month, the supervisors\' corrections, the period\'s first days', gives: 'The review email and the final email, each with one workbook (Attendance Report and Monthly Deduction, no National IDs)', kept: '`config/email`, `dednext/<month>`', code: '`js/dedcycle.js`, `js/ui3.js` (`renderEmail`)',
    how: ['The email, its tables (the conformance deduction, the absenteeism) and its workbook run from the 13th of the month before to the 12th of the month (Settings › Deduction period).',
      'The **period box**, beside the email, takes the supervisors\' sheets and the exports for the month\'s first days.',
      'The page opens on the stage that comes next for the month: **For review**, then **Final** after the review deadline; the final lists what changed.', 'Any field, or the text in the preview, can be edited before it is copied.'] },
  { no: 'D3', title: 'Corrections after the review', what: 'What the champions and supervisors send back after the review email.', who: 'WFM manager, WFM analysts', where: 'WFM team › Emails › Corrections after the review', takes: 'A pasted table, the email itself (.msg, .eml), a sheet, or lines typed in plain words', gives: 'The month\'s corrections', kept: '`att/<month>/edits/<person>`, marked as corrections', code: '`js/attupd.js` (UpdParse)',
    how: ['The corrections are read: "set Nawaf as absent on 10 Oct", "Sara K. SL 27-29 Oct", "Omar late 20 min on 5 Oct", "clear Nawaf 10 Oct", and exceptions with a day, the name and a reason or a time span.',
      'Each day shows now → new, for the person it matched, or the names to choose from when two fit.',
      '**Apply** makes them the month\'s corrections: every sheet, both workbooks and the final email follow.', 'An exception excuses the day\'s lateness, or its minutes or the whole day come off the deduction.'],
    rules: ['Undo, or Remove in the list, takes them back.'] },
  { no: 'D4', title: 'The incentive email', what: 'The incentive data to the champions: for review (step 1), then final (step 8).', who: 'Senior manager', where: 'Supervisors › Incentive email (steps 1 and 8)', takes: 'The incentive file the WFM analysts built', gives: 'The email with the file attached, without National IDs', kept: '`config/email-inc`', code: '`js/senior.js`',
    how: ['The file kept with the shared data is attached by itself; an edited one can be dropped to use instead.', 'The final has its usual body; what changed since the review is shown for checking, not in the email.'] },
  { no: 'D5', title: 'The senior manager\'s other emails', what: 'The month close\'s drafts.', who: 'Senior manager', where: 'Supervisors › Month close', takes: 'The month, the supervisors\' state, the addresses set once', gives: '"One-to-ones are ready", the deadline reminder, the results for review to the VP, the final result form', kept: '`config/contacts` (addresses)', code: '`js/senior.js`',
    how: ['**One-to-ones are ready**: to the supervisors.', '**The reminder**: to the supervisors not finished.', '**Results for review**: to the VP, the people on the incentive list who earned it.', '**The final result form**: each person\'s final %, the month\'s total and the table, only those who earned it.'] },
]);

part('E', 'Every day and every week', 'The WFM team\'s daily reports and weekly decks, and the month-to-date numbers they feed.', [
  { no: 'E1', title: 'Report builder', what: 'The day\'s exports become MC Leaders, the WFM Daily Review and the four brand emails.', who: 'WFM analyst', where: 'WFM team › Report builder', takes: 'Yesterday\'s exports (on a Sunday, Thursday to Saturday); the IVR exports; tickets to exclude', gives: 'MC Leaders, the WFM Daily Review, the four brand emails, the IVR scorecard', kept: '`daily/<day>`, `dailymail/<day>`, `dailytool/…`, `ivr/<day>`', code: '`js/rbx.js`, `js/dailyx.js`',
    how: ['The day\'s exports are read; each brand\'s day is counted and kept in the brands\' history.', 'MC Leaders and the WFM Daily Review are made; when the review is built, each agent\'s day is kept too.', 'The four brand emails (Virgin Postpaid, Virgin Mobile, FRiENDi Mobile, FRiENDi Pay) go to WFM team › Emails.', 'Each day is kept in the shared data, so every page shows the month so far without waiting for the monthly exports.'],
    rules: ['A month built from the monthly exports always takes over from the daily days.'] },
  { no: 'E2', title: 'The daily brand emails', what: 'The four emails the WFM manager (or an analyst) checks and sends each morning.', who: 'WFM manager, WFM analysts', where: 'WFM team › Emails › Daily brand emails', takes: 'The emails the builder made', gives: 'The emails sent from Outlook; marked sent', kept: '`dailymail/<day>` (with who marked it sent)', code: '`js/rbx.js` (`dmRender`)',
    how: ['The four are a board: To check, Ready to send, Sent.', 'The person writes the SLA insight, checks the warnings, copies or downloads the email, sends it from Outlook and drags it to Sent (Undo on every move).', 'The brands\' history can be exported to a file and imported again.'] },
  { no: 'E3', title: 'The IVR scorecard and daily record', what: 'The IVR numbers as a picture for Teams, with a daily table and a workbook.', who: 'WFM analyst', where: 'From the Virgin emails', takes: 'The IVR\'s Flow Outcome Detail, Flow Milestone Detail and Data Actions Performance exports', gives: 'The IVR scorecard picture and its email; a workbook for the stakeholders', kept: '`ivr/<day>`', code: '`js/rbx.js`',
    how: ['The day\'s IVR exports are read with the day\'s other exports.', 'The scorecard draws the day\'s IVR measures; each day\'s numbers are kept for the daily table and the stakeholders\' workbook.'],
    rules: ['**Deflected** = the calls that never reached a queue, less those that ended within 40 seconds: the calls that stayed in the IVR longer than 40 seconds and were served there.', '**Transfer to Agent** = the calls that reached a queue.', 'Data action runs and their errors give the error rate.'] },
  { no: 'E4', title: 'This month so far', what: 'While the month runs, each agent sees where it is heading.', who: 'Agents (their own), managers', where: 'My page; the bell', takes: 'The stored daily data', gives: 'The projected final %, the incentive and the weakest KPI', kept: 'With the agent\'s month', code: '`js/mtd.js`',
    how: ['The month\'s numbers come from the stored days.', 'KPIs that come only at month end (the KPI file, the EVAL) use last month\'s values until this month\'s arrive.', 'Minutes late and days under target are scaled to the whole month.'] },
  { no: 'E5', title: 'Weekly commercial', what: 'The Weekly Commercial Presentation for the VP: a 7-slide PowerPoint.', who: 'WFM manager, WFM analysts', where: 'WFM team › Weekly commercial', takes: 'The brands\' history; the Call history export; the complaints email (.msg); the outages', gives: 'The deck and its Outlook draft to the VP', kept: '`config/weekly`, `config/outages`, `config/decklogos`', code: '`js/weekly.js`',
    how: ['The service level and the daily and monthly trends come from the brands\' history by themselves.', 'The call reasons from the month-to-date Call history export; the complaints, resolved on time, still open and the top tickets from the complaints email.', 'Each outage is added once; the last 3 months go in the deck.', '**Download deck**; **Email with the deck**.'] },
  { no: 'E6', title: 'Performance Review', what: 'The Member Care Performance Review deck.', who: 'WFM manager, WFM analysts', where: 'WFM team › Performance Review', takes: 'The "MC performance Review" email; the Call history export; the MC KPIs workbook; an old deck once', gives: 'The deck and its Outlook draft', kept: '`config/calldays` (OTP and termination calls by day)', code: '`js/perfrev.js`',
    how: ['The email\'s tables are read (Rebooking, Network issues, Web + App, Social media, Vnet).', 'The Call history export adds the OTP calls day by day and the final termination calls by month; each week\'s export adds its days.', 'An old deck\'s numbers are kept as they are; the exports only add the days after them.'] },
  { no: 'E7', title: 'Interactions', what: 'The Genesys interactions export, day by day.', who: 'WFM manager adds it; the senior manager and analysts read it', where: 'WFM team › Interactions', takes: 'The interactions export', gives: 'Day totals per queue and per agent', kept: '`inter/<…>` (day totals only)', code: '`js/inter.js`',
    how: ['The export is read in a background worker and kept only as day totals.', 'The callers\' numbers are used only inside the worker to count repeat calls, and are never kept.'] },
  { no: 'E8', title: 'Dashboard and Analytics', what: 'The month against the months before, for the WFM roles, the senior manager and the admin.', who: 'Admin, WFM roles, senior manager', where: 'Dashboard; WFM team › Analytics, Agents', takes: 'The shared history, Today, the month close steps', gives: 'The six measures and their trend; when each source last came in', kept: 'Nothing new', code: '`js/dash.js`, `js/wfmx.js`',
    how: ['Built only from what the tool already has.', 'The first load of a visit plays once; returning or changing a filter does not.'] },
]);

part('F', 'The month close and the people', 'From the results on the agents\' pages to the final month.', [
  { no: 'F1', title: 'The month close', what: 'The senior manager\'s month in eight numbered steps.', who: 'Senior manager', where: 'Supervisors › Month close', takes: 'The built month, the incentive file, the supervisors\' progress', gives: 'The month closed', kept: '`cycle/<month>` (the deadline), `spvdone` (finished teams), `steps/<month>`, `cyclelog`', code: '`js/senior.js`, `js/calendar.js`',
    how: ['1 the incentive data for review to the champions; 2 the results on the agents\' pages; 3 the one-to-ones deadline and the ready email; 4 the supervisors who finished and the objections; 5 the results for review to the VP; 6 Finalize on Results; 7 the final result form; 8 the final incentive data.', 'Each step shows when it is done; the next one is marked.'] },
  { no: 'F2', title: 'Results, Finalize and Reopen', what: 'The senior manager\'s decisions on the month, and freezing it.', who: 'Senior manager', where: 'Results', takes: 'The month\'s scores', gives: 'A final month', kept: '`final/<month>`', code: '`js/portal.js`, `js/extras.js`',
    how: ['Decide eligibility where the rules say otherwise, adjust a result where needed; every change is logged.', '**Finalize** freezes the month and shares the final results to the agents\' pages.', '**Reopen** opens it again (outside Undo, with its own confirm).'] },
  { no: 'F3', title: 'Incentive rules', what: 'The scorecards, bases and eligibility barriers, as sets in force from a month.', who: 'Senior manager, admin', where: 'Supervisors › Incentive rules', takes: 'Scorecards (KPIs, weights, bands), bases, barriers, how days are counted', gives: 'The rules each month is scored with', kept: '`rules/<from>`, `config/scorecards`, `config/spvcard`', code: '`js/rules.js`',
    how: ['A new set starts from a month; every month is scored with the set in force for it.', 'Each change is logged with who and when, and is in Undo.', 'Everyone else sees the rules read-only.'] },
  { no: 'F4', title: 'The agents\' pages', what: 'Each agent\'s own place in the shared data, locked with their own key.', who: 'Senior manager and supervisors publish; agents read', where: 'Supervisors (step 2); My page', takes: 'The month, the forms', gives: 'Each agent\'s profile, months and forms', kept: '`agent/<person>`, `agent/<person>/months/<month>`, `agent/<person>/forms/<id>`', code: '`js/extras.js` (`publishAgent`), `js/agentws.js`',
    how: ['The agent\'s profile (name, ID, brand, team, supervisor) and their month row (their own numbers only) are written to their place.', 'Their forms are copied there when saved.', 'My page reads only that place; the agent can read nothing else.'] },
  { no: 'F5', title: 'One-to-ones', what: 'The monthly one-to-one between a supervisor and each agent, with its form, the agent\'s part, the final and the signature.', who: 'Supervisors, agents', where: 'Team › One-to-ones; My page', takes: 'The agent\'s results, last month\'s actions', gives: 'The form (PDF) signed by the agent', kept: '`forms/<id>`; the agent\'s part `agent/<p>/reply/<id>`; the signature `agent/<p>/sign/<id>`', code: '`js/ui3.js` (forms), `js/team.js`, `js/followup.js`, `js/forms.js` (PDF), `js/agentws.js`',
    how: ['Arrange: one agent, or tick several and **Arrange on this day**.', 'After the meeting: held, the date, what was discussed, the actions (action, owner, due date), the review date; the form starts with the results, and last month\'s actions with their status.',
      'An agent with an account fills their part and sends it; the supervisor accepts or rejects it with a final comment and sends the final.', 'The agent signs (drawn or typed, and the statement ticked); the signature is kept with the version signed, and asked again if the form changes after.'],
    rules: ['The final cannot be taken back by Undo.', 'The PDF is made on this computer (the tool\'s own PDF writer).'] },
  { no: 'F6', title: 'Objections', what: 'An agent questions a number; the supervisor answers; the senior manager can decide.', who: 'Agents, supervisors, the senior manager, the team that fixes', where: 'My page › My objections; Team › Objections', takes: 'What is not right, what it should be, why', gives: 'An answer; a correction', kept: '`agent/<person>/obj/<id>`', code: '`js/objections.js`',
    how: ['The agent raises it until the month\'s window closes (the objections day, or the month final).', 'The supervisor accepts (and corrects the day, for attendance), says why not, or sends it to the senior manager.', 'An accepted one that needs the WFM team, the quality team or the senior manager waits for them; they correct it and mark it fixed.', 'An agent whose objection was not accepted can ask the senior manager once.'] },
  { no: 'F7', title: 'The supervisor\'s team page', what: 'The supervisor\'s month: attendance, objections, one-to-ones, the team\'s KPIs and approvals.', who: 'Supervisors (managers see every team)', where: 'Team', takes: 'Their own agents', gives: 'Corrections, answers, forms, Finish my team', kept: '`att/<month>/edits/<person>`, `spvdone`', code: '`js/team.js`',
    how: ['The team\'s KPIs (each agent KPI averaged over the team) and the supervisor scorecard.', 'Only an agent\'s supervisor can correct their attendance.', '**Finish my team** tells the senior manager (in the tool, and with an email draft).', 'New agent accounts wait for their supervisor\'s approval.'] },
  { no: 'F8', title: 'Quality', what: 'The quality team\'s month: the Final EVAL in six steps.', who: 'Quality team', where: 'Quality', takes: 'The Final EVAL (one sheet per brand, a Leaders sheet)', gives: 'The quality KPIs for every scorecard', kept: '`quality/<month>`', code: '`js/quality.js`',
    how: ['1 the EVAL template with every agent\'s National ID; 2 drop the Final EVAL; 3 link every name (remembered next month); 4 the month\'s DRC-CSAT; 5 check and correct (logged); 6 fix the accepted objections.',
      'Call QA counts as Quality Observations (the Final Score where there is no Call QA, as on CT), Ticket QA as Empowerment Utilization, CR as Call Reason & FCR Accuracy.'],
    rules: ['An attitude critical error stops the incentive.', 'Changes count in every scorecard until the month is finalized.'] },
]);

part('G', 'Accounts and meetings', 'The admin\'s functions.', [
  { no: 'G1', title: 'Manage accounts', what: 'The admin\'s list of every account.', who: 'Admin', where: 'Account menu › Manage accounts', takes: 'The accounts', gives: 'Roles, links, resets', kept: '`accounts/<id>`, `dir/<id>`', code: '`js/auth.js` (`renderAccounts`, `adminAct`)',
    how: ['Search and the role chips; waiting accounts first.', 'Give a role (the data key goes with it); link a supervisor or an agent to their name; choose a supervisor\'s agents.', 'Reset a password (a temporary one, changed at the next sign-in); open access again; turn an account off; remove it (each with a second click).', '**Team copy**: the HTML with the built-in admins, for the common folder.'],
    rules: ['Keep at least one admin.'] },
  { no: 'G2', title: 'The Showcase', what: 'How Cadence counts every bonus, told for a meeting.', who: 'Admin', where: 'Showcase; the stand-alone file', takes: 'Made-up numbers; the month\'s totals (never a name)', gives: 'The story, Present, Try it, View a role', kept: 'Nothing', code: '`js/showcase.js`, `js/showstory.js`',
    how: ['A made-up champion is counted by the tool\'s own engine with the champion\'s scorecard and the month\'s rules.', '**Try it** lets the room move her numbers and watch the ranks, the barriers and the bonus follow.', '**View** opens a role\'s interface live (a preview that saves nothing).'] },
]);

// ------------------------------------------------------------------------------------------------ the document
(async () => {
  const arch = await archDiagram(), pipe = await pipeDiagram();
  const C = [];
  C.push(new Paragraph({ children: [], spacing: { before: 2600 } }),
    new Paragraph({ children: [new TextRun({ text: 'Cadence', bold: true, size: 64, color: INK })], spacing: { after: 120 } }),
    new Paragraph({ children: [new TextRun({ text: 'Every function, and how it works', size: 40, color: ACCENT })], spacing: { after: 360 } }),
    P('Each function of Cadence, the Member Care workforce tool, and the process behind it: who uses it, where it is, what it takes in, what it gives, what it keeps, the steps it runs and its rules, down to the code that does it.', { run: { size: 24, color: MUTED }, after: 240 }),
    P('Member Care · Beyond One (Virgin Mobile, FRiENDi mobile, FRiENDi pay) · December 2026', { run: { size: 20, color: MUTED }, after: 120 }),
    P('Every name and number here is made up. The rules described are the defaults; the senior manager can change most of them for a month.', { run: { size: 18, color: MUTED, italics: true } }));
  // contents
  const rows = [['Part', 'Functions']];
  for (const p of PARTS) rows.push([`${p.no}. ${p.title}`, p.fns.map(f => `${f.no} ${f.title}`).join(' · ')]);
  rows.push(['H. The records kept', 'Every kind of record in the shared data']);
  C.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Contents')], pageBreakBefore: true }), table(rows, [2700, W - 2700]),
    gap(), note('How each function is written', ['**The card**: who uses it, where it is, what it takes in, what it gives, where it is kept, and the code (for whoever maintains the tool).', '**How it works**: the process, step by step, in the order the tool runs it.', '**Rules**: the numbers and conditions that decide the result.']));
  // overview
  C.push(H1('How the pieces fit'), P('Cadence is one page that runs in each person\'s own browser. It reads every file on that computer, counts the month there, writes every file there, and keeps its data in the MC Data folder next to the HTML. There is no server and no web request.'),
    img(arch, 560, 'How the pieces fit'), P('*Files come in, are read and counted on the person\'s own computer, and go out as files and Outlook drafts; the shared data lives in the MC Data folder.*', { run: { size: 18, color: MUTED } }),
    H2('How the month is counted'), img(pipe, 560, 'How the month is counted'), P('*Left: the steps of one count, in order. Right: what each step feeds.*', { run: { size: 18, color: MUTED } }));
  for (const p of PARTS) { C.push(H1(`${p.no}. ${p.title}`), P(p.intro)); for (const f of p.fns) C.push(...fn(f)); }
  // records
  C.push(H1('H. The records kept'), P('Every record is one file in MC Data, locked as A2 describes. The names below are the record paths; `<month>` is a month (2026-09), `<person>` a person\'s record id.'),
    table([['Records', 'What they hold'],
      ['`roster/<person>`', 'One person (B1)'], ['`accounts/<id>`, `dir/<id>`, `meta/keys`, `meta/supervisors`', 'Accounts, their roles and keys; the supervisors list for the sign-up (A3)'],
      ['`history/<month>`, `final/<month>`', 'Each month\'s rows; a finalized month, frozen (C11, F2)'], ['`att/<month>/edits/<person>`, `dednext/<month>`, `dedfix`', 'Attendance corrections and exceptions; the period\'s first days (C5, D2, D3)'],
      ['`kpi/<month>`, `ksrc/<…>`, `quality/<month>`', 'The KPI values and their sources; the quality EVAL (C6, F8)'], ['`rules/<from>`, `config/scorecards`, `config/spvcard`', 'The incentive rules and scorecards (F3)'],
      ['`forms/<id>`', 'One-to-one forms (F5)'], ['`agent/<person>` and its `months`, `forms`, `reply`, `sign`, `obj`', 'An agent\'s own place: profile, months, forms, their part, signatures, objections (F4–F6)'],
      ['`cycle/<month>`, `spvdone`, `steps/<month>`, `cyclelog`', 'The month close: the deadline, finished teams, steps ticked, its log (F1)'], ['`cmp/<month>`', 'A reconciliation\'s summary (C13)'],
      ['`daily/<day>`, `dailymail/<day>`, `dailytool/…`, `ivr/<day>`, `inter/<…>`', 'The daily data, the brand emails, the daily review, the IVR record, the interactions (E1–E7)'],
      ['`upmeta/<id>`, `upfile/<id>`, `repmeta/<id>`, `repfile/<id>`', 'Saved uploads and saved workbooks (A10)'],
      ['`config/settings`, `config/logo`, `config/calendar`', 'Settings, the logo, the month close days (A6, A8)'], ['`config/email`, `config/email-inc`, `config/contacts`', 'The emails\' settings and the addresses set once (D2, D4, D5)'],
      ['`config/ids`, `config/nameLinks`, `config/attLinks`, `config/recog`', 'The IDs file; name answers; attendance links; what Recognise files was taught (B2, B4, A11)'],
      ['`config/inclist`, `config/smartlink`, `config/weekly`, `config/outages`, `config/decklogos`, `config/calldays`', 'The incentive list, Smart-Link\'s list, the decks\' settings, outages, logos, call days (C10, C12, E5, E6)'],
      ['`cover/now`, `fresh/<kind>`', 'Vacation cover; when each kind of data last came in (A4, E8)']], [3800, W - 3800]),
    gap(), H2('Security in numbers'),
    ...bullets(['Passwords: PBKDF2-SHA256, 600,000 rounds, 16-byte salts.', 'Records: AES-GCM-256, a new IV each time; keys: RSA-OAEP 2048.', 'The data export: PBKDF2-SHA256, 600,000 rounds, AES-GCM.', 'No web request: the page tells the browser to refuse any web address.', 'Open by design: staff share one data key, which is not rotated.']));
  const doc = new Document({
    creator: 'Cadence', title: 'Cadence - Functions and processes', description: 'Every function of Cadence and how it works',
    styles: {
      default: { document: { run: { font: 'Calibri', size: 21, color: INK } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Calibri', size: 34, bold: true, color: INK }, paragraph: { spacing: { before: 240, after: 160 }, keepNext: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Calibri', size: 26, bold: true, color: ACCENT }, paragraph: { spacing: { before: 300, after: 80 }, keepNext: true, outlineLevel: 1 } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Calibri', size: 22, bold: true, color: INK }, paragraph: { spacing: { before: 160, after: 80 }, keepNext: true, outlineLevel: 2 } },
      ],
    },
    numbering: { config: [
      { reference: 'bul', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] },
      { reference: 'num', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 420, hanging: 300 } } } }] },
    ] },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      headers: { default: new Header({ children: [new Paragraph({ children: [new TextRun({ text: 'Cadence · Every function, and how it works', size: 16, color: MUTED })], alignment: AlignmentType.RIGHT })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ children: [new TextRun({ text: 'Made-up names and numbers only · Page ', size: 16, color: MUTED }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: MUTED })], alignment: AlignmentType.RIGHT })] }) },
      children: C,
    }],
  });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, await Packer.toBuffer(doc));
  console.log(`${path.relative(process.cwd(), OUT)}: ${Math.round(fs.statSync(OUT).size / 1024)} KB, ${fnN} functions`);
})().catch(e => { console.error(e); process.exit(1); });
