// Cadence - Employee journeys.docx: every role's journey through Cadence, from the first day to the month's end, step by step
// (where, what the person does, what Cadence does for them, what they get, who is next), with the month close as a diagram and
// the effort the walker measured on the made-up month. Made-up names and numbers only. The facts come from the tool's own
// guide (js/shell.js "How to use"), its month close (js/calendar.js) and the walks (tools/ux/walk_jobs.cjs, docs/UX-ROUND-2.md).
// Usage: NODE_PATH=$(npm root -g) node tools/journeys/make_journeys.cjs [out.docx]
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const D = require('docx');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, LevelFormat,
  PageBreak, ImageRun, Footer, Header, PageNumber, BorderStyle, TabStopType, VerticalAlign } = D;
const root = path.join(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || path.join(root, 'final', 'Cadence - Employee journeys.docx'));

// ------------------------------------------------------------------------------------------------ the look
const INK = '111827', MUTED = '5B6472', ACCENT = '0D76BD', LINE = 'D7DCE3', HEAD = 'EEF2F7', SOFT = 'F6F8FB';
const W = 9638;   // A4 with 2 cm margins: the text width in DXA
const ROLE_COL = { analyst: 'E3F0FA', quality: 'EFE7FB', senior: 'FDEBD8', spv: 'E3F5EC', agent: 'FBE7EE', manager: 'FFF6D6', admin: 'ECEFF3' };

// a line of text with **bold** and *italic*
function runs(text, o = {}) {
  const out = [], re = /(\*\*[^*]+\*\*|\*[^*]+\*)/g; let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...o }));
    const t = m[0]; out.push(t.startsWith('**') ? new TextRun({ text: t.slice(2, -2), bold: true, ...o }) : new TextRun({ text: t.slice(1, -1), italics: true, ...o }));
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
const bullets = L => L.map(t => new Paragraph({ children: runs(t), numbering: { reference: 'bul', level: 0 }, spacing: { after: 60 } }));
const steps = L => { const inst = ++listN; return L.map(t => new Paragraph({ children: runs(t), numbering: { reference: 'num', level: 0, instance: inst }, spacing: { after: 60 } })); };
const border = { style: BorderStyle.SINGLE, size: 4, color: LINE }, borders = { top: border, bottom: border, left: border, right: border };
function cell(text, w, o = {}) {
  const paras = (Array.isArray(text) ? text : [text]).map(t => new Paragraph({ children: runs(String(t), { size: o.size || 18, color: o.color, bold: o.bold }), spacing: { after: 40 } }));
  return new TableCell({ children: paras, width: { size: w, type: WidthType.DXA }, borders, shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
    margins: { top: 70, bottom: 70, left: 100, right: 100 }, verticalAlign: o.v || VerticalAlign.TOP, columnSpan: o.span });
}
/** a table: the first row is the heading; widths in DXA sum to the text width */
function table(rows, widths, o = {}) {
  const sum = widths.reduce((a, b) => a + b, 0); if (sum !== W) throw new Error(`widths ${sum} ≠ ${W}`);
  return new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: widths,
    rows: rows.map((r, i) => new TableRow({ tableHeader: i === 0 && o.head !== false, cantSplit: true,
      children: r.map((c, j) => cell(c, widths[j], i === 0 && o.head !== false ? { bold: true, fill: HEAD } : { fill: o.fills ? o.fills(i, j) : undefined })) })) });
}
/** a note set apart: one shaded cell */
const note = (title, lines) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W], rows: [new TableRow({ children: [new TableCell({ width: { size: W, type: WidthType.DXA }, borders,
  shading: { fill: SOFT, type: ShadingType.CLEAR, color: 'auto' }, margins: { top: 120, bottom: 120, left: 160, right: 160 },
  children: [new Paragraph({ children: [new TextRun({ text: title, bold: true, color: ACCENT })], spacing: { after: 60 } }), ...lines.map(t => new Paragraph({ children: runs(t, { size: 19 }), spacing: { after: 40 } }))] })] })] });
const gap = (n = 120) => new Paragraph({ children: [], spacing: { after: n } });
/** a role's journey: one table, a row per step (where, what the person does, what Cadence does, what they get and who is next) */
const journey = rows => table([['#', 'Where', 'You do', 'Cadence does', 'You get · then'], ...rows.map((r, i) => [String(i + 1), ...r])], [420, 1700, 2650, 2650, 2218]);
const glance = rows => table(rows, [2300, W - 2300], { head: false, fills: (i, j) => (j === 0 ? HEAD : undefined) });

// ------------------------------------------------------------------------------------------------ the month close, drawn
async function monthDiagram() {
  // days down the side, roles across: it reads top to bottom, and fits a portrait page at a size that can be read when printed
  const rows = ['Before the month ends', 'Days 1–2', 'Day 3', 'Day 5', 'Days 5–8', 'Day 8', 'Day 9', 'Day 10 and after'];
  const cols = [['WFM analyst', 'analyst'], ['Quality team', 'quality'], ['Senior manager', 'senior'], ['Supervisor', 'spv'], ['Agent', 'agent'], ['WFM manager', 'manager']];
  const fill = { analyst: '#E3F0FA', quality: '#EFE7FB', senior: '#FDEBD8', spv: '#E3F5EC', agent: '#FBE7EE', manager: '#FFF6D6' };
  const stroke = { analyst: '#4A90C8', quality: '#8B6BD1', senior: '#D9822B', spv: '#2E9E6A', agent: '#C9507A', manager: '#B8921C' };
  const LW = 124, CW = 136, RH = 104, TOP = 56, Wd = LW + CW * cols.length + 6, Hd = TOP + RH * rows.length + 6;
  const box = (r, c, lines) => ({ r, c, lines });
  const B = [
    box(0, 0, ['Attendance', 'templates', 'made and sent']), box(0, 3, ['Attendance', 'templates filled', 'and sent back']),
    box(1, 0, ['Build the month:', 'Import, Review,', 'Export, Emails']), box(1, 5, ['Deduction', 'email for', 'review']),
    box(2, 1, ['Final EVAL in,', 'every name', 'linked']),
    box(3, 2, ['Results on the', 'agents\' pages;', '"one-to-ones', 'are ready"']),
    box(4, 4, ['Sees the results;', 'objects; fills', 'their part']), box(4, 3, ['One-to-ones', 'arranged', 'and held']),
    box(5, 3, ['Objections', 'answered']), box(6, 3, ['Finals sent;', 'Finish my team']), box(6, 4, ['Signs the', 'final']),
    box(6, 2, ['Results for', 'review to', 'the VP']), box(7, 2, ['Finalize; final', 'result form;', 'final incentive', 'data']), box(7, 5, ['Final deduction', 'and absences', 'email']),
  ];
  const at = b => ({ x: LW + b.c * CW + 8, y: TOP + b.r * RH + 8, w: CW - 16, h: RH - 16 });
  // the hand-offs: templates to the build; the build and the EVAL to the results; the results to the agents and the supervisors;
  // the objections; the one-to-ones to the finals; the final to the signature; finishing the teams to the review; the review to the final
  const arrows = [[1, 2], [2, 5], [4, 5], [5, 6], [5, 7], [6, 8], [7, 9], [9, 10], [9, 11], [11, 12], [3, 13]];
  const line = (a, b) => {
    const A = at(B[a]), Z = at(B[b]);
    if (Z.y >= A.y + A.h) {   // below: from the bottom edge to the top edge
      const x1 = A.x + A.w / 2, y1 = A.y + A.h, x2 = Z.x + Z.w / 2, y2 = Z.y, my = (y1 + y2) / 2;
      return `<path d="M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}" class="ar"/>`;
    }
    const right = Z.x > A.x, x1 = right ? A.x + A.w : A.x, x2 = right ? Z.x : Z.x + Z.w, y = A.y + A.h / 2, y2 = Z.y + Z.h / 2;   // the same row: side to side
    return `<path d="M${x1},${y} L${x2},${y2}" class="ar"/>`;
  };
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Wd}" height="${Hd}" viewBox="0 0 ${Wd} ${Hd}" font-family="Arial, Helvetica, sans-serif">
  <defs><marker id="h" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#4B5563"/></marker>
  <style>.ar{fill:none;stroke:#4B5563;stroke-width:1.8;marker-end:url(#h)}</style></defs>
  <rect width="${Wd}" height="${Hd}" fill="#FFFFFF"/>
  ${rows.map((r, i) => `<rect x="0" y="${TOP + i * RH}" width="${Wd}" height="${RH}" fill="${i % 2 ? '#FFFFFF' : '#F6F8FB'}"/>` +
    r.split(' ').reduce((L, w) => { const l = L[L.length - 1]; if (l && (l + ' ' + w).length <= 11) L[L.length - 1] = l + ' ' + w; else L.push(w); return L; }, []).map((t, j, L) => `<text x="10" y="${TOP + i * RH + RH / 2 + (j - (L.length - 1) / 2) * 18 + 6}" font-size="15" font-weight="700" fill="#111827">${t}</text>`).join('')).join('')}
  ${cols.map(([l, k], i) => `<rect x="${LW + i * CW + 8}" y="10" width="${CW - 16}" height="34" rx="8" fill="${stroke[k]}"/><text x="${LW + i * CW + CW / 2}" y="32" text-anchor="middle" font-size="15" font-weight="700" fill="#FFFFFF">${l}</text>`).join('')}
  ${arrows.map(([a, b]) => line(a, b)).join('')}
  ${B.map(b => { const A = at(b), k = cols[b.c][1]; return `<rect x="${A.x}" y="${A.y}" width="${A.w}" height="${A.h}" rx="10" fill="${fill[k]}" stroke="${stroke[k]}" stroke-width="1.6"/>` +
    b.lines.map((t, i) => `<text x="${A.x + A.w / 2}" y="${A.y + A.h / 2 + (i - (b.lines.length - 1) / 2) * 18 + 6}" text-anchor="middle" font-size="15" fill="#111827">${t.replace(/&/g, '&amp;')}</text>`).join(''); }).join('')}
</svg>`;
  const b = await chromium.launch(), p = await (await b.newContext({ deviceScaleFactor: 2, viewport: { width: Wd, height: Hd } })).newPage();
  await p.setContent(`<html><body style="margin:0">${svg}</body></html>`); const png = await p.locator('svg').screenshot({ type: 'png' }); await b.close();
  return { png, w: Wd, h: Hd };
}

// ------------------------------------------------------------------------------------------------ the document
(async () => {
  const dia = await monthDiagram();
  const dW = 620, dH = Math.round(dW * dia.h / dia.w);
  const C = [];
  // ---- cover
  C.push(new Paragraph({ children: [], spacing: { before: 2600 } }),
    new Paragraph({ children: [new TextRun({ text: 'Cadence', bold: true, size: 64, color: INK })], spacing: { after: 120 } }),
    new Paragraph({ children: [new TextRun({ text: 'Every employee\'s journey', size: 40, color: ACCENT })], spacing: { after: 360 } }),
    P('How each role works through Cadence, the Member Care workforce tool, from the first day to the end of the month: where each step is, what the person does, what Cadence does for them, what they get, and who is next.', { run: { size: 24, color: MUTED }, after: 240 }),
    P('Member Care · Beyond One (Virgin Mobile, FRiENDi mobile, FRiENDi pay) · December 2026', { run: { size: 20, color: MUTED }, after: 120 }),
    P('Every name and number in this document is made up. The effort figures were measured on a made-up month with the tool\'s own walker; real months vary with the size of the team and the month\'s problems.', { run: { size: 18, color: MUTED, italics: true } }));
  // ---- contents
  C.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun('Contents')], pageBreakBefore: true }),
    table([['Chapter', 'What is in it'],
      ['1. How to read this document', 'The roles, their pages, and how each journey is written'],
      ['2. The month at a glance', 'The month close drawn day by day, its ten steps, and the rhythm of the rest of the month'],
      ['3. Getting in', 'The first day, a new person, every visit'],
      ['4. The WFM analyst', 'The daily reports, the weekly decks, building the month, corrections'],
      ['5. The WFM manager', 'The daily emails, the weekly decks, the deduction and absences email'],
      ['6. The senior manager', 'The month close in eight steps, the rules, reconciling'],
      ['7. The supervisor', 'Approvals, attendance, objections, one-to-ones, finishing the team'],
      ['8. The quality team', 'The Final EVAL in six steps'],
      ['9. The agent', 'My page, objections, their part of the one-to-one, the signature'],
      ['10. The admin', 'The setup, the accounts, the settings, View as, the Showcase'],
      ['11. Who hands off to whom', 'Every moment one person\'s work becomes another\'s'],
      ['12. The effort, measured', 'Every job walked: clicks, keys, decisions, look-ups, trips out of Cadence'],
      ['13. Words used', 'The terms of the month']], [3400, W - 3400]));

  // ---- 1. how to read
  C.push(H1('1. How to read this document'),
    P('Cadence is one HTML file. Everyone opens it from the common folder, next to the **MC Data** folder that holds the shared data, in Microsoft Edge or Google Chrome. Nothing leaves the computer and the folder: the tool makes no network request and sends no email itself; every email is an Outlook draft the person sends.'),
    P('Each person signs in and sees only the pages of their role, in the order the month is done. The **bell** at the top lists what is due for them. Every change they make can be put back with **Undo** (Ctrl Z) and made again with **Redo** (Ctrl Y), except what is sent to someone else or signed.'),
    H2('The roles'),
    table([['Role', 'Their pages (the sidebar)', 'In one line'],
      ['Admin', 'Dashboard, WFM team, Quality, Supervisors, Team, Results, Showcase', 'Sets up the shared data and the accounts; can do everything the analysts do'],
      ['WFM analyst', 'Dashboard, WFM team, Team', 'Makes the daily reports and builds the month from the Genesys exports'],
      ['WFM manager', 'Dashboard, WFM team, Results, Team', 'Sends the daily emails and the deduction email; the weekly decks'],
      ['Senior manager', 'Dashboard, Supervisors, Team, Results, WFM team', 'Runs the month close and finalizes the incentive'],
      ['Supervisor', 'Team', 'Attendance, objections and one-to-ones for their own agents'],
      ['Quality team', 'Quality', 'The month\'s Final EVAL, linked to every agent'],
      ['Agent', 'My page', 'Their own results, objections, one-to-ones and signatures']], [1700, 3700, 4238]),
    gap(),
    H2('How each journey is written'),
    P('Every role has a chapter: **at a glance** (pages, rhythm, what they make, who they work with), then **the journey** as a table, one row per step:'),
    ...bullets(['**Where**: the page and tab, written *Page › Tab*.', '**You do**: the person\'s own actions and decisions.', '**Cadence does**: what the tool does for them by itself (reading, checking, counting, keeping, telling others).',
      '**You get · then**: the result, and who takes the next step.']),
    P('Then **what the bell tells them**, **good to know**, and the **effort** the walker measured: real clicks, keys typed, decisions, things looked up elsewhere and trips out of Cadence (to Outlook, or to tell someone).'));

  // ---- 2. the month at a glance
  C.push(H1('2. The month at a glance'),
    P('Most of the work is in the first ten days of the next month, when the month is closed. Every step has an owner and a due day (the senior manager can change the days). Most steps tick themselves when Cadence sees them done; late ones show in red and the next two days in amber, on the Supervisors page and in each owner\'s bell.'),
    new Paragraph({ children: [new ImageRun({ type: 'png', data: dia.png, transformation: { width: dW, height: dH }, altText: { title: 'The month close', description: 'Who does what on each day of the month close, and who hands off to whom', name: 'month-close' } })], spacing: { after: 80 } }),
    P('*The month close: each box is a step, in the row of the role that does it; the arrows are the hand-offs.*', { run: { size: 18, color: MUTED } }),
    H2('The ten steps of the month close'),
    table([['Due', 'Step', 'Owner', 'Ticks itself when'],
      ['Day 2', 'Month built from the Genesys exports', 'WFM analysts', 'the month is built'],
      ['Day 3', 'Final EVAL in, every name linked', 'Quality team', 'the EVAL is in and linked'],
      ['Day 5', 'Results on the agents\' pages', 'Senior manager', 'the results are shared'],
      ['Day 5', '"One-to-ones are ready" email to the supervisors', 'Senior manager', 'the email is made'],
      ['Day 8', 'Agents\' objections answered', 'Supervisors', 'none is waiting'],
      ['Day 9', 'One-to-ones held, every team finished', 'Supervisors', 'every team is finished'],
      ['Day 9', 'Results for review sent to the VP', 'Senior manager', 'the email is made'],
      ['Day 10', 'Month finalized', 'Senior manager', 'Finalize'],
      ['Day 10', 'Final result form sent', 'Senior manager', 'the form is made'],
      ['After its period', 'Final deduction and absences email', 'WFM manager', 'the final email is made']], [1300, 3900, 1800, 2638]),
    gap(),
    H2('The rhythm of the rest of the month'),
    table([['When', 'Who', 'What'],
      ['Every working day', 'WFM analyst, WFM manager', 'Yesterday\'s exports into Report builder; the four daily brand emails and the IVR scorecard sent from Outlook'],
      ['Every week', 'WFM analyst, WFM manager', 'The Weekly Commercial Presentation and its email to the VP; the MC performance Review; the interactions export'],
      ['During the month', 'Agents, supervisors', 'The agent sees the month so far (a projection) on My page; supervisors correct attendance'],
      ['Before the month ends', 'WFM analyst, supervisors', 'Attendance templates for the teams Genesys does not count (TS, MG, CT, QA, DE, WF), filled by the supervisors'],
      ['When it happens', 'WFM analyst, admin', 'Corrections after the review; a new person; a roster import; a vacation']], [1900, 2300, 5438]));

  // ---- 3. getting in
  C.push(H1('3. Getting in (everyone)'),
    P('The same steps for every role, the first time and on each visit. The admin does the very first one, once.'),
    H2('The very first time (the admin, once)'),
    journey([
      ['The common folder', 'Put **Cadence.html** next to the **MC Data** folder and open it in Edge or Chrome', 'Shows **Connect the shared data**', 'The first screen'],
      ['Connect the shared data', '**Choose the data folder**; in the browser\'s box pick MC Data and allow **Edit files**', 'Checks the folder: empty, so it offers to set it up', '**Set up the shared data here?**'],
      ['Set up', '**Set up the shared data here**, then the admin account: full name, username, password twice', 'Makes the team\'s data key and locks the folder\'s data with it; the first account is the admin', 'The Dashboard, signed in as admin'],
    ]),
    P('Measured (OD1): 3 clicks, 37 keys (4 values typed), 3 decisions, 2 browser boxes, under a second of waiting.', { run: { size: 19, color: MUTED } }),
    H2('A new person'),
    journey([
      ['Connect the shared data', 'On their own computer: **Choose the data folder** and allow **Edit files**', 'Opens the shared folder', '**Sign in**'],
      ['Sign in', '**Create an account**: full name, username, *I am* (an agent, a supervisor, the Quality team, the WFM team, the senior manager, someone else), password twice; an agent also picks **My supervisor**', 'Makes the person\'s own key pair; the account waits', '**Waiting for access** (or *Waiting for your supervisor*, for an agent)'],
      ['The admin\'s bell', 'The admin opens **Manage accounts** (account menu) and gives the role', 'Counts the account in the admin\'s bell; gives the data key with the role at once', 'If the person\'s page is still open it says their access is open and loads again; they sign in'],
      ['Team › Waiting for approval (agents)', 'The supervisor approves the agent and links them to their name on the roster', 'Gives the agent their own key: they see only their own records', 'The agent\'s **My page**'],
    ]),
    P('Measured (OD2): the person 3 clicks and 41 keys, the admin 2 clicks, the person again 1 click and 20 keys; 4 trips out of Cadence (two browser boxes, and the person and the admin telling each other).', { run: { size: 19, color: MUTED } }),
    H2('Every visit'),
    ...bullets(['**Open the shared data**: the browser asks once per visit before the page may open the folder; choose **Allow**.', '**Sign in** with the username and password. After 15 minutes away (the admin can change it) the page locks; the password unlocks it.',
      'Each person lands on their own first page. **Refresh data** (the round arrows) reads the shared data again at once.', 'The account menu (the initials at the top right): Appearance, Less transparency, the username and password, Lock now, Sign out.']));

  // ---- 4. roles
  // 4.1 WFM analyst
  C.push(H1('4. The WFM analyst'),
    glance([['Pages', 'Dashboard, **WFM team** (This month: Import, Review, Export, Emails; Every day: Daily, Report builder; Every week: Weekly commercial, Performance Review; Insight: Analytics, Agents, Interactions; Keep: Data), Team'],
      ['First page', 'The Dashboard'], ['Rhythm', 'Every working day (the daily reports), every week (the decks), the month close (days 1 to 2, then corrections)'],
      ['Makes', 'MC Leaders and the WFM Daily Review; the four daily brand emails and the IVR scorecard; the deduction workbook; the incentive data workbook; the history; Smart-Link\'s attendance file; the weekly decks'],
      ['Works with', 'The WFM manager (the emails are shared), the supervisors (attendance templates), the quality team (the EVAL), the senior manager (the incentive file)']]),
    H2('Every morning: the day\'s reports'),
    journey([
      ['WFM team › Report builder', 'Drop yesterday\'s exports (on a Sunday, Thursday to Saturday); for the IVR scorecard, the IVR exports with them', 'Reads every export, counts the day, keeps it in the brands\' history; writes the four brand emails', 'MC Leaders and the WFM Daily Review; a message offers the day\'s emails'],
      ['WFM team › Emails › Daily brand emails', 'For each brand: check, **Copy for Outlook** (or Download .eml), send from Outlook, then drag it to **Sent**', 'Keeps the board (To check, Ready to send, Sent) shared with the WFM manager; Undo on every move', 'The four emails sent; whoever is in sends them'],
      ['The IVR scorecard', 'Open it from the Virgin emails, save its email or picture for Teams', 'Draws the IVR numbers as a picture', 'The IVR picture for Teams'],
    ]),
    P('Effort: about 17 actions and 5 trips to Outlook a day, counted from the suites (each brand: open, copy or save, drag to Sent; then the IVR scorecard).', { run: { size: 19, color: MUTED } }),
    H2('Every week'),
    ...bullets(['**WFM team › Weekly commercial**: the service level and trends come from the brands\' history by themselves; drop the month-to-date Call history export and the complaints email (.msg); add each outage once. **Download deck**, then **Email with the deck** (an Outlook draft to the VP).',
      '**WFM team › Performance Review**: drop the "MC performance Review" email (.msg), the Call history export, the MC KPIs workbook; **Download deck** and the email draft.']),
    H2('Before the month ends'),
    journey([['WFM team › Import › Attendance templates', 'Make the templates for TS, MG, CT, QA, DE and WF (one per department or supervisor, or all as one .zip) and send them', 'Fills each template with the team and the month; each opens on *How to fill*', 'The supervisors fill them: a row only for a late, absent, leave or day off']]),
    P('Measured (W2): 3 clicks, 1 trip out (sending them).', { run: { size: 19, color: MUTED } }),
    H2('Days 1 to 2: building the month'),
    journey([
      ['WFM team › Import (step 1)', 'Drop every file of the month at once: the four Genesys exports, the filled attendance templates, the IDs file, the quality Final EVAL, the CT incentive workbook; type the month\'s DRC-CSAT once', 'Recognises each file and puts it where it belongs; asks about anything it is not sure of; keeps every file (Saved uploads)', 'The month read; the checks counted'],
      ['WFM team › Review › Checks (step 2)', 'Decide what the tool asks (a name in two files that disagree, a file that does not fit)', 'Lists only what needs a person: decide, warnings, information', 'A month with no open question'],
      ['Review › People › **Fix the roster**', 'Fix the sure ones in one click; choose for each of the others (a name nobody matches, two spellings of one person, a missing ID, a status the exports contradict, the IDs file\'s questions)', 'Finds every roster problem with its evidence; one Undo for the sure fixes', 'A roster that agrees with the exports'],
      ['Review › People › Match system names', 'For a name the analyst knows: the find button, type the name or ID, pick', 'Lists the export names nobody matches; folds the roster people of teams the exports do not count', 'Each Genesys name saved as a system name'],
      ['Review › KPI results', 'Month figures once a month (one per brand); a value typed by hand where no file has it, or NA', 'Works out every KPI and score at once', 'The KPI results for every card'],
      ['WFM team › Export (step 3)', '**Build Excel**; **Build incentive file**; **Add to the history**; **Smart-Link attendance**', 'Says which of the four are done this month; keeps each file locked in Saved workbooks; the incentive file waits for the senior manager', 'The deduction workbook and the incentive data; step 1 of the senior manager\'s close'],
      ['WFM team › Emails (step 4)', 'With the WFM manager: the deduction and absences email for review', 'Makes the email and its workbook from the shared month', 'The review email (an Outlook draft)'],
    ]),
    P('Measured: building the month (W1) 15 clicks, 4 keys, 7 places, 3 decisions, 3 look-ups; fixing the roster (RF1) 15 clicks, 7 keys, 10 decisions, all in one place; matching two names (MN1) 6 clicks and 8 keys; two duplicates (DU1) 4 clicks.', { run: { size: 19, color: MUTED } }),
    H2('After the review: corrections'),
    journey([['WFM team › Emails › Corrections after the review', 'Paste the table from a champion\'s or supervisor\'s email, drop the email (.msg or .eml) or a sheet, or type them (*Sara K. SL 27-29 Oct*); then **Apply**', 'Shows each day (now → new); asks only when two people have the name; every sheet, workbook and the final email follow', 'The month corrected; the bell says the incentive file is older than the last correction'],
      ['WFM team › Export', '**Build incentive file** again', 'Keeps the newer file for the senior manager', 'Step 8 of the close uses it']]),
    P('Measured (W3): 7 clicks, 16 keys, 1 decision.', { run: { size: 19, color: MUTED } }),
    H2('What the bell tells the analyst'),
    ...bullets(['The month close steps that are theirs, late or due in the next two days.', 'The checks that need a decision (with how many), the roster\'s things to fix among them.', 'The incentive file older than the last correction; names to check in the exports; daily emails not sent; yesterday\'s Daily Review not built.']),
    note('Good to know', ['Everything dropped is kept (**Import › Saved uploads**): sign out and in, and the month is back in Build by itself. A file moved to the wrong month goes back into Build when moved back.',
      'When the WFM manager is away, tick it under **Vacation cover** on the WFM team page: the analyst has their pages until they are back.', 'Ctrl Z puts back the last change, including a whole "Fix the sure ones".']));

  // 4.2 WFM manager
  C.push(H1('5. The WFM manager'),
    glance([['Pages', 'Dashboard, **WFM team** (Emails, Daily, Weekly commercial, Performance Review, Analytics, Agents, Interactions, Data), Results, Team'],
      ['Rhythm', 'Every morning (the brand emails), every week (the decks and interactions), the month close (the deduction email)'],
      ['Makes', 'The four daily brand emails sent; the weekly decks; the deduction and absences email (review, then final)'],
      ['Works with', 'The WFM analysts (shared emails, vacation cover), the champions and supervisors (corrections), the VP (the decks)']]),
    H2('Every morning'),
    journey([['WFM team › Emails › Daily brand emails', 'Write the SLA insight, check the warnings, **Copy for Outlook**, send, then **Mark as sent** (or drag to Sent)', 'Shows the four emails the analysts made, as a board (To check, Ready to send, Sent); Undo on every move', 'The four brand emails sent; the IVR scorecard picture for Teams']]),
    H2('Every week'),
    ...bullets(['**Weekly commercial** and **Performance Review**: as for the analyst; the manager often sends them.', '**WFM team › Interactions**: add the week\'s interactions export (the manager adds it; the senior manager and the analysts read it).', '**Brands\' history**: export it to a file, or import a file or the stand-alone Report Builder page.']),
    H2('The month: the deduction and absences email'),
    journey([
      ['WFM team › Emails › Deduction and absences', '**For review**: check, edit any field or the preview, **Copy for Outlook** or **Download .eml**, send', 'Opens on the stage that comes next for the month; makes the email and one workbook (Attendance Report and Monthly Deduction, no National IDs) from the shared month', 'The review email to the champions'],
      ['The period box (beside the email)', 'Drop the supervisors\' attendance sheets for the month\'s first days (the period runs from the 13th to the 12th)', 'Counts the period\'s days, Virgin only in the Attendance Report', 'The whole period covered'],
      ['Corrections after the review', 'As the analyst: paste, drop or type, then Apply', 'Every sheet and the final email follow', 'The corrections in the final'],
      ['Deduction and absences, final', 'After the review deadline: **Final**, send', 'Lists what changed since the review', 'The final email; its close step ticks itself'],
    ]),
    P('Measured (M1): 8 clicks, 10 keys, 2 trips to Outlook, 3 places.', { run: { size: 19, color: MUTED } }),
    note('Good to know', ['**Team › Objections**: the manager fixes the accepted objections on adherence and AHT.', 'When an analyst is away, tick them under Vacation cover: the manager has their tabs (Import, Review, Export, Report builder).', '**WFM team › Data**: export everything to one file locked with a password, or import such a file. Accounts and passwords are never in it.']));

  // 4.3 Senior manager
  C.push(H1('6. The senior manager'),
    glance([['Pages', 'Dashboard, **Supervisors** (Month close, Incentive email, Set once), Team, **Results**, WFM team'],
      ['Rhythm', 'The month close, days 5 to 10; the incentive rules when they change'],
      ['Makes', 'The incentive emails (review and final), the results on the agents\' pages, the "one-to-ones are ready" email, the review email to the VP, the final month, the final result form'],
      ['Works with', 'The WFM analysts (the incentive file), the supervisors (one-to-ones, objections), the champions, the VP']]),
    H2('The month close in eight steps (Supervisors › Month close)'),
    journey([
      ['Step 1 · Incentive email', 'The incentive data for review to the champions: **Copy for Outlook** or **Download .eml**', 'Attaches the incentive file the analysts built, without National IDs', 'The champions review it'],
      ['Step 2 · Agents\' pages', 'Share the results', 'Puts each agent\'s month on their own page (only theirs)', 'Agents see their results; objections open'],
      ['Step 3 · One-to-ones', 'Set the one-to-ones deadline; the "One-to-ones are ready" email', 'Sets the deadline the supervisors\' bells count down to', 'Supervisors start their one-to-ones'],
      ['Step 4 · Supervisors', 'Follow who finished and the objections; remind before the deadline', 'Shows each team\'s state; objections sent to the senior manager are theirs to decide', 'Every team finished'],
      ['Step 5 · Review to the VP', 'The results for review email', 'Fills the VP\'s address from Set once', 'The VP reviews'],
      ['Step 6 · Results › Finalize', 'Decide eligibility where the rules say otherwise; adjust a result where needed (logged); **Finalize**', 'Freezes the month; shares the final results to the agents\' pages', 'The month is final'],
      ['Step 7 · Final result form', 'The form, for those who earned it', 'Leaves out 0 or no earned SR', 'The final result form sent'],
      ['Step 8 · Final incentive data', 'The final incentive email', 'Attaches the newest incentive file; shows what changed since the review (for checking, not in the email)', 'The month closed'],
    ]),
    P('Measured (S1): 17 clicks, 39 keys, 3 places, 5 trips to Outlook, 3 decisions.', { run: { size: 19, color: MUTED } }),
    H2('Set once, and the rules'),
    ...bullets(['**Set once**: the supervisor scorecard, the email addresses (the VP\'s), the month close days.', '**Incentive rules**: the scorecards per department, the bases (a card can have its own base per brand), who is eligible, and how days and KPIs are counted. Percent KPIs and the Final % are rounded to a whole % before they count.',
      '**Results › Reconcile with the old Excel**: drop the old workbooks; every person lined up, every difference with its cause and its fix (measured RC1: 2 clicks and the files).']),
    note('What the bell tells them', ['Their close steps that are late or due soon; supervisors past the one-to-one deadline; supervisors who finished; agents not eligible by the rules; objections sent to them.']));

  // 4.4 Supervisor
  C.push(H1('7. The supervisor'),
    glance([['Pages', '**Team** only: Agents, 1 Attendance, 2 Objections, 3 One-to-ones, Team KPIs, Waiting for approval'],
      ['Rhythm', 'During the month (attendance), days 5 to 9 (objections and one-to-ones)'],
      ['Makes', 'Attendance corrections, objection answers, one-to-one forms and finals'],
      ['Works with', 'Their own agents, the WFM team (attendance templates), the senior manager']]),
    H2('The journey'),
    journey([
      ['Team › Waiting for approval', 'Approve each new agent account and link it to the agent\'s name', 'Gives the agent their own key', 'The agent sees their page'],
      ['Team › 1 Attendance', 'Correct a day when Genesys is wrong (a sick day shown as absent becomes SL); for TS, MG, CT, QA, DE, WF fill the attendance template and send it to the WFM team', 'Only the agent\'s supervisor can change it; each change is logged and can be undone', 'The month\'s attendance right'],
      ['Team › 2 Objections', 'Before the deadline (day 8): accept, not accept (with a note), or send to the senior manager; correct an accepted day', 'Accepted ones go to whoever fixes them (the supervisor, WFM, quality or the senior manager); the agent sees the answer', 'Every objection answered'],
      ['Team › 3 One-to-ones', 'Tick the agents, **Arrange on this day**; after each meeting **Fill in** the form: held, the date, the actions (an action, an owner, a due date), the review date; **Save**', 'Starts the form with the agent\'s results; the next action\'s owner as the one above; the review date as the last due date', 'The form on the agent\'s page'],
      ['The form (agents with an account)', 'Read the agent\'s part when it arrives; **Accepted** or **Rejected** with a final comment; **Send the final**', 'Merges the agent\'s part into the form; the final cannot be taken back by Undo', 'The agent signs it'],
      ['Team', '**Finish your team** when every one-to-one is done', 'Tells the senior manager straight away', 'Step 4 of the close ticks'],
    ]),
    P('Measured: arranging the team (P8B) 3 clicks and 10 keys; one agent\'s one-to-one (P1) 6 clicks and 123 keys (× about 14 agents); a final on an agent\'s part 4 clicks and 40 keys; an objection answered 3 clicks and 52 keys.', { run: { size: 19, color: MUTED } }),
    note('What the bell tells them', ['One-to-ones to hold and their due day; agents who sent their part; one-to-ones without a final; finals waiting for the agent\'s signature; objections to answer and to correct; agents waiting for approval; last month\'s actions to check.']));

  // 4.5 Quality team
  C.push(H1('8. The quality team'),
    glance([['Pages', '**Quality** only: the month\'s quality work in six numbered steps'], ['Rhythm', 'Once a month, by day 3'], ['Makes', 'The month\'s quality scores, linked to every agent'], ['Works with', 'The WFM analysts (the EVAL also goes in with the month), the supervisors (objections on quality)']]),
    H2('The journey'),
    journey([
      ['Quality › 1 Get the EVAL template', '**EVAL template with IDs**', 'Gives a workbook in the team\'s template with every agent\'s National ID, so each row links by its ID', 'The template to fill'],
      ['2 Drop the Final EVAL', 'Drop the month\'s Final EVAL (Agent Name, Call QA, Ticket QA, Call Reason & FCR Accuracy, Final Score, critical errors)', 'Reads it; counts Call QA as Quality Observations, Ticket QA as Empowerment Utilization, CR as Call Reason & FCR Accuracy', 'The scores in the month'],
      ['3 Link every name', 'Check the names the tool linked; link the ones left', 'Links by ID and by name; remembers the answers next month', 'Every name linked; the close step ticks'],
      ['4 Type the month\'s DRC-CSAT', 'Type **DRC-CSAT** once for the month (only when a scorecard has it)', 'Counts it for every agent', ''],
      ['5 Check and correct', 'Correct any score in the table', 'Logs each change; an Attitude critical error stops the incentive', 'The scores final'],
      ['6 Fix the accepted objections', 'Fix the objections the supervisors accepted on a quality KPI; mark each fixed', 'Tells the agent', 'Objections closed'],
    ]),
    P('Measured (Q1): 2 clicks and the file, 1 trip out (the filled EVAL).', { run: { size: 19, color: MUTED } }));

  // 4.6 Agent
  C.push(H1('9. The agent'),
    glance([['Page', '**My page** only, in English or Arabic (the العربية button)'], ['Rhythm', 'During the month (the month so far), days 5 to 9 (results, objections, the one-to-one)'], ['Sees', 'Their adherence, KPI results, attendance and one-to-ones; nothing of anyone else'], ['Works with', 'Their supervisor (and the senior manager, once, on an objection)']]),
    H2('The journey'),
    journey([
      ['Getting in', 'Create an account: *I am* an agent, **My supervisor**; wait', 'Shows *Waiting for your supervisor*', 'Their supervisor approves'],
      ['My page', 'Read the month: the results (draft until final), attendance, the month box to change month; the KPI card as a PDF', 'Shows the month so far while it runs; the final results after the close', ''],
      ['My page › My objections', 'Within the window shown (until the objections day): **Raise an objection**: what is not right (a day of attendance or adherence, a KPI, AHT, quality, the incentive), what it should be, why', 'Shows the value in the tool now; sends it to the supervisor', 'The answer on their page; if not accepted, they may ask the senior manager once'],
      ['My page › One-to-one', 'Fill in their part (what was discussed, the root cause, their comments, their actions); **Send to my supervisor**', 'Keeps the places the supervisor left for them', 'The supervisor reads it and sends the final'],
      ['My page › Sign', 'Read the final (accepted or rejected, with the comment); draw or type the signature, tick that they read it; **Sign**; download or email the signed PDF', 'Keeps the signature with the very version signed; asks again if the form changes after', 'The one-to-one closed'],
    ]),
    P('Measured (AG1): their part 2 clicks and 113 keys; the signature 4 clicks (with the PDF); an objection 2 clicks and 79 keys.', { run: { size: 19, color: MUTED } }),
    note('What the bell tells them', ['A one-to-one to fill in or to sign; an answer to an objection; the month so far. One waiting for them also shows at the top of My page.']));

  // 4.7 Admin
  C.push(H1('10. The admin'),
    glance([['Pages', 'Every page: Dashboard, WFM team, Quality, Supervisors, Team, Results, Showcase; Settings; Manage accounts'], ['Rhythm', 'Once (the setup), then when people join, leave or forget a password'], ['Makes', 'The shared data, the accounts and roles, the settings, the team copy'], ['Works with', 'Everyone']]),
    H2('The journey'),
    journey([
      ['The first day', 'Set up the shared data and the admin account (chapter 3)', 'Makes the team\'s data key', 'The shared data ready'],
      ['Settings', 'Targets, the deduction scope, the logo, the sign-in lock time, the scorecards', 'Applies them to every page and file', ''],
      ['Manage accounts › Team copy', 'Make the team copy (the built-in admins) and put it in the common folder', 'Built-in admins can always sign in', 'The file everyone opens'],
      ['Manage accounts', 'Give each new person a role; link supervisors to their names and choose their agents; reset a password (a temporary one); open access again; turn an account off or remove it', 'Counts accounts waiting for a role in the bell; gives the data key with the role', 'People at work'],
      ['Account menu › View as', 'See any role\'s page as a preview', 'Saves nothing while previewing', 'Back to the admin\'s own pages'],
      ['WFM team', 'Anything the analysts do; WFM team › Data (export or import all the data)', '', ''],
      ['Showcase', 'Present how Cadence counts every bonus; Try it; View a role live', 'Made-up numbers only', 'A meeting'],
    ]),
    P('Measured: View as (AD1) 2 clicks; giving a role (OD2) 2 clicks.', { run: { size: 19, color: MUTED } }));

  // ---- 11. hand-offs
  C.push(H1('11. Who hands off to whom'),
    P('Each line is a moment one person\'s work becomes another\'s, and how the next person learns of it.'),
    table([['From', 'To', 'What', 'How they learn'],
      ['WFM analyst', 'Supervisors (TS, MG, CT, QA, DE, WF)', 'Attendance templates', 'Sent from Outlook'],
      ['Supervisors', 'WFM analyst', 'Filled templates', 'Sent back; dropped on Import'],
      ['Quality team', 'WFM analyst, senior manager', 'The Final EVAL, linked', 'Its close step ticks'],
      ['WFM analyst', 'Senior manager', 'The incentive file', 'Kept with the shared data; step 1'],
      ['WFM analyst', 'WFM manager', 'The month built', 'The deduction email is ready to make'],
      ['Senior manager', 'Agents', 'The results', 'Shared to My page'],
      ['Senior manager', 'Supervisors', '"One-to-ones are ready"', 'An email, and the bell'],
      ['Agent', 'Supervisor', 'An objection; their part of the one-to-one', 'The supervisor\'s bell'],
      ['Supervisor', 'Agent', 'The answer; the final', 'My page and the agent\'s bell'],
      ['Supervisor', 'Senior manager', 'Finish my team', 'Told straight away'],
      ['Senior manager', 'VP, champions', 'Review and final emails', 'Outlook'],
      ['Champions, supervisors', 'WFM analyst, WFM manager', 'Corrections after the review', 'Their email, pasted or dropped'],
      ['New person', 'Admin', 'An account waiting for a role', 'The admin\'s bell number']], [1900, 2200, 2700, 2838]));

  // ---- 12. effort
  C.push(H1('12. The effort, measured'),
    P('Each job walked with the tool\'s own walker on a made-up month (September 2026, 176 people, 12 supervisors). Only real clicks and keys are counted; a choice in a list counts as a decision.'),
    table([['Job', 'Role', 'Clicks', 'Keys', 'Decisions', 'Looked up', 'Out of Cadence', 'Places'],
      ['W1 Build the month', 'WFM analyst', '15', '4', '3', '3', '1', '7'], ['W2 Attendance templates', 'WFM analyst', '3', '0', '0', '1', '1', '2'],
      ['W3 A correction', 'WFM analyst', '7', '16', '1', '1', '1', '3'], ['RF1 Fix the roster', 'WFM analyst', '15', '7', '10', '3', '0', '1'],
      ['MN1 Match system names', 'WFM analyst', '6', '8', '2', '2', '0', '1'], ['DU1 Duplicates', 'WFM analyst', '4', '0', '2', '1', '0', '2'],
      ['SU1 Saved uploads', 'WFM analyst', '3', '0', '2', '0', '0', '2'], ['VC1 Vacation cover', 'WFM analyst', '5', '0', '2', '0', '0', '3'],
      ['M1 Deduction email', 'WFM manager', '8', '10', '1', '1', '2', '3'], ['S1 The month close', 'Senior manager', '17', '39', '3', '1', '5', '3'],
      ['RC1 Reconcile', 'Senior manager', '2', '0', '2', '1', '0', '1'], ['P8B Arrange the team', 'Supervisor', '3', '10', '1', '0', '0', '2'],
      ['P1 One one-to-one', 'Supervisor', '6', '123', '2', '0', '0', '2'], ['Q1 The Final EVAL', 'Quality team', '2', '0', '0', '0', '1', '1'],
      ['AG1 One-to-one, signature, objection', 'Supervisor and agent', '15', '292', '6', '0', '1', '3'], ['OD1 The shared data, first time', 'Admin', '3', '37', '3', '2', '2', '2'],
      ['OD2 A new person', 'Person and admin', '6', '62', '5', '2', '4', '3'], ['AD1 View as', 'Admin', '2', '0', '1', '0', '0', '1']],
    [2650, 1500, 760, 760, 1000, 1000, 1100, 868]),
    gap(),
    note('Where the effort goes, a month', ['The supervisors\' typing: about 1,700 keys a month each on one-to-ones (123 a form, about 14 agents).', 'The analyst\'s daily emails: about 17 actions and 5 trips to Outlook every working day.',
      'The hand-offs of the close: 10 steps over 6 roles, with emails and messages between people.', 'Ways to reduce each have been proposed and wait for approval.']));

  // ---- glossary
  C.push(H1('13. Words used'),
    table([['Word', 'Meaning'],
      ['Genesys exports', 'The month\'s Monthly Adherence, Agents Performance Summary (AHT), Schedule activities and Agent Status Timeline files from Genesys'],
      ['Adherence', 'How closely an agent followed the schedule; the deduction comes from the minutes scheduled but not worked'],
      ['AHT', 'Average handling time of a call'], ['Final EVAL', 'The quality team\'s month of evaluations: Call QA, Ticket QA, Call Reason & FCR Accuracy, critical errors'],
      ['Incentive data', 'The workbook of each agent\'s KPIs, final % and earned incentive; reviewed by the champions, then final'],
      ['Champions', 'The people who review the incentive data for their teams'], ['Deduction and absences', 'The email and workbook of the attendance and the deduction for the period (13th to 12th)'],
      ['System name', 'A person\'s Genesys name, when it is not their roster name'], ['Smart-Link', 'The partner company whose agents\' attendance goes back to them in their own file'],
      ['The shared data', 'The MC Data folder next to the HTML: every record, locked so only Cadence accounts can read it'], ['Undo, Redo', 'Put back the last change (Ctrl Z), make it again (Ctrl Y): the last 50 in the tab']], [2300, W - 2300]));

  const doc = new Document({
    creator: 'Cadence', title: 'Cadence - Employee journeys', description: 'Every role\'s journey through Cadence',
    features: { updateFields: true },
    styles: {
      default: { document: { run: { font: 'Calibri', size: 21, color: INK } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Calibri', size: 34, bold: true, color: INK }, paragraph: { spacing: { before: 240, after: 160 }, keepNext: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Calibri', size: 26, bold: true, color: ACCENT }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, outlineLevel: 1 } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Calibri', size: 22, bold: true, color: INK }, paragraph: { spacing: { before: 160, after: 80 }, keepNext: true, outlineLevel: 2 } },
      ],
    },
    numbering: { config: [
      { reference: 'bul', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] },
      { reference: 'num', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 420, hanging: 300 } } } }] },
    ] },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      headers: { default: new Header({ children: [new Paragraph({ children: [new TextRun({ text: 'Cadence · Every employee\'s journey', size: 16, color: MUTED })], alignment: AlignmentType.RIGHT })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ children: [new TextRun({ text: 'Made-up names and numbers only · Page ', size: 16, color: MUTED }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: MUTED })], alignment: AlignmentType.RIGHT })] }) },
      children: C,
    }],
  });
  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, await Packer.toBuffer(doc));
  console.log(`${path.relative(process.cwd(), OUT)}: ${Math.round(fs.statSync(OUT).size / 1024)} KB`);
})().catch(e => { console.error(e); process.exit(1); });
