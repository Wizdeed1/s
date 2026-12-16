// WFM team › Report builder › WFM Daily Review › Open in Outlook (.eml), as a WFM analyst, made-up exports only (16 December 2026).
// The draft carries the day's exports, as the WFM team sends them with the review:
// 1. the brands' calls exports (Virgin, FRiENDi, FRiENDi Pay, and Virgin Postpaid's, which the review does not read), the agent
//    performance and status summaries, the Interactions export and the three adherence exports: byte for byte, in the order they
//    were dropped, each as an attachment beside the review (which stays as it was: its HTML and its inline pictures);
// 2. a brand report's file that is not one of them (a social media export) is not attached; the note under the buttons and the
//    toast say how many files go;
// 3. a file taken out of its slot is not attached any more; a newer Virgin Postpaid export takes the place of the one before;
// 4. Clear: nothing attached, and the draft is as before (the review alone);
// 5. a file name in Arabic letters is written so Outlook shows it as it was (RFC 2231);
// 6. Mask customer numbers on: the callers' numbers go nowhere in the draft, so the Interactions export (each call's number and
//    caller) is not attached, and the note and the message say why; off again, the 10 files go as before.
// Usage: node test/wfmeml.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8'), [page0, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const csv = rows => rows.map(r => r.map(v => (/[",]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(',')).join('\r\n') + '\r\n';
const D0 = '12/15/2026 12:00 AM', D1 = '12/16/2026 12:00 AM';   // Tuesday 15 December 2026, as Genesys writes it
const agents = [['Hadi Example', 'Team A'], ['Rana Sample', 'Team A'], ['Fahad Testone', 'Team B'], ['Mona Demo', 'Team B'], ['Saad Mockup', 'FPAY']];
const calls = q => csv([['Queue Name', 'Interval Start', 'Interval End', 'Offer', 'Answer', 'Abandon', 'Service Level %', 'Avg Handle', 'ASA'],
  ['', D0, D1, 400, 390, 10, '91.5%', '00:02:40', '00:00:09'], [q, D0, D1, 400, 390, 10, '91.5%', '00:02:40', '00:00:09']]);
const adh = team => csv([['Agent Name', 'Management Unit', 'Adherence %', 'Conformance %', 'Scheduled Minutes', 'Exceptions', 'Exceptions Duration Minutes'],
  ...agents.filter(a => a[1] === team).map(([n], i) => [n, team, `${94 + i}.5%`, '99%', 480, 1, 5])]);
// the files in the order they are dropped (the names as Genesys writes them); the social media export is a brand report's, not the review's
const files = [
  ['Virgin PostPaid - 2026-12-16T114954.266.csv', calls('Virgin PostPaid CC')],
  ['FPay Calls - 2026-12-16T114952.550.csv', calls('FPay CC')],
  ['Friendi Calls - 2026-12-16T114950.775.csv', calls('FRiENDi Mobile CC')],
  ['Virgin Calls - 2026-12-16T114948.901.csv', calls('Virgin Mobile CC')],
  ['2026-09-14 Interactions (91).csv', csv([['Media Type', 'Users', 'Date', 'Duration', 'Direction', 'Queue', 'ANI', 'Remote', 'Wrap-up'],
    ...agents.flatMap(([n], i) => [0, 1, 2].map(j => ['voice', n, `12/15/26 ${String(9 + j).padStart(2, '0')}:${String(10 + i).padStart(2, '0')} AM`, String(120 + 30 * j), 'Inbound', 'Virgin Mobile CC', 'tel:+966500000000', 'Caller, Example', 'Resolved']))])],
  ['2026-07-27 Agent Status Summary - 2026-12-16T114946.412.csv', csv([['Agent Name', 'Login', 'Logged In', 'On Queue', 'Not Responding'],
    ...agents.map(([n]) => [n, '12/15/2026 8:58 AM', '08:05:00', '07:10:00', '00:00:30'])])],
  ['2026-07-29 Agent Performance Summary - 2026-12-16T114942.489.csv', csv([['Agent Name', 'Answered', 'Avg Handle', 'Avg Talk', 'Avg Hold', 'Avg ACW'],
    ...agents.map(([n], i) => [n, 60 + i, '00:02:40', '00:02:10', '00:00:10', '00:00:20'])])],
  ['Virgin SM - 2026-12-16T115000.000.csv', csv([['Queue Name', 'Interval Start', 'Interval End', 'Offer', 'Answer', 'ASA'], ['Virgin Social Media', D0, D1, 40, 38, '00:01:00']])],
  ['HistoricalAdherence 12_15 (3).csv', adh('FPAY')],
  ['HistoricalAdherence 12_15 (2).csv', adh('Team B')],
  ['HistoricalAdherence 12_15 (1).csv', adh('Team A')],
];
const notAttached = 'Virgin SM - 2026-12-16T115000.000.csv';
/** an .eml read back: its headers, and each part of its top multipart (headers, body) */
function mime(txt) {
  const at = txt.indexOf('\r\n\r\n'), head = txt.slice(0, at), body = txt.slice(at + 4);
  const H = (h, n) => { const m = new RegExp(`^${n}:\\s*([^\\r\\n]*(?:\\r\\n[ \\t][^\\r\\n]*)*)`, 'im').exec(h); return m ? m[1].replace(/\r\n[ \t]/g, ' ') : ''; };
  const ct = H(head, 'Content-Type'), bd = (/boundary="([^"]+)"/.exec(ct) || [])[1];
  const parts = bd ? body.split(`--${bd}`).slice(1).filter(x => !x.startsWith('--')).map(x => { const i = x.indexOf('\r\n\r\n'); const h = x.slice(0, i).replace(/^\r\n/, ''); return { h, ct: H(h, 'Content-Type'), cd: H(h, 'Content-Disposition'), body: x.slice(i + 4) }; }) : [];
  return { head, ct, H, parts };
}
const fname = cd => { const a = /filename\*=UTF-8''([^;\s]+)/i.exec(cd); if (a) return decodeURIComponent(a[1]); const b = /filename="([^"]*)"/i.exec(cd); return b ? b[1] : ''; };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', acceptDownloads: true }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(([fx]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = { id: 'u1', name: 'Huda R.', username: 'huda.r', role: 'user' }; }, [fixture]);
  await p.clock.setFixedTime(new Date('2026-12-16T11:55:00'));   // the morning after the made-up report day
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  await p.evaluate(() => {   // a shared store in memory, as test/rb158.cjs has it
    const S = window.__mc.state, mem = {}, subs = [];
    const snap = path => ({ docs: Object.keys(mem).filter(k => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map(k => ({ id: k.slice(path.length + 1), data: () => mem[k] })) });
    S.db = { doc: id => ({ set: async v => { mem[id] = v; subs.forEach(s => { if (id.startsWith(s.path + '/')) setTimeout(() => s.cb(snap(s.path)), 0); }); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...v }; }, get: async () => ({ exists: !!mem[id], data: () => mem[id] }) }),
      collection: path => ({ onSnapshot: cb => { subs.push({ path, cb }); setTimeout(() => cb(snap(path)), 0); return () => {}; }, get: async () => snap(path) }) };
    S.wfmTab = 'builder'; window.__mc.setWs('wfm');
  });
  await p.waitForSelector('#wfmRb [data-rbpick]', { timeout: 30000, state: 'attached' });
  // ---- 1. the day's files dropped together
  const dir = path.join(out, 'wfmeml-files'); fs.mkdirSync(dir, { recursive: true });
  const paths = files.map(([n, t]) => { const f = path.join(dir, n); fs.writeFileSync(f, t); return f; });
  await p.setInputFiles('#wfmRb [data-rbpick]', paths);
  await p.waitForFunction(n => window.__mc.rb().files.length >= n, files.length, { timeout: 30000 }); await p.waitForTimeout(600);
  const want = files.map(f => f[0]).filter(n => n !== notAttached);
  const A1 = await p.evaluate(() => window.WFM.attachments());
  ok(JSON.stringify(A1.files) === JSON.stringify(want) && !A1.missing.length, `the files that go with the email, in the order they were dropped: ${A1.files.length} (${A1.files.join(' | ')})`);
  ok(!A1.files.includes(notAttached), 'a brand report\'s own file (the social media export) does not go with it');
  // the review of 15 Dec, built
  await p.evaluate(() => { if (!window.WFM._state.date) window.WFM.setReportDate('2026-12-15', ['2026-12-15']); window.__mc.state.rbActive = 'wfm'; });
  await p.click('#wfmRb [data-rbtab="wfm"]');
  await p.waitForFunction(() => { const b = document.querySelector('#wfmEml'); return b && !b.disabled; }, null, { timeout: 20000 });
  const note = await p.evaluate(() => ({ note: (document.querySelector('#wfmNote') || {}).textContent || '', title: document.querySelector('#wfmEml').title, date: window.WFM._state.date }));
  ok(/The \.eml carries the day's exports: 10 files\./.test(note.note) && /the day's exports attached \(10 files\)/.test(note.title), `the note says what goes with it: "${note.note}"`);
  const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.click('#wfmEml')]);
  const emlPath = path.join(out, 'wfmeml.eml'); await dl.saveAs(emlPath);
  await p.waitForTimeout(400); const toastT = await p.evaluate(() => document.getElementById('toastMsg').textContent);
  ok(/^Saved, with the day's exports attached \(10 files\)\. Double-click the \.eml file/.test(toastT), `the message after saving says the files went with it: "${toastT.slice(0, 90)}…"`);
  const eml = fs.readFileSync(emlPath, 'latin1'), M = mime(eml);
  ok(/^X-Unsent: 1$/m.test(M.head) && /^Subject: Daily WFM & Performance Review for 15\/12\/2026$/m.test(M.head) && /^multipart\/mixed;/.test(M.ct), `an Outlook draft (X-Unsent), the review's subject, a multipart/mixed message (${dl.suggestedFilename()})`);
  const rel = M.parts[0] || { ct: '', body: '' }, R = rel.ct ? mime(`Content-Type: ${rel.ct}\r\n\r\n${rel.body}`) : { parts: [] };
  const html = R.parts[0] ? Buffer.from(R.parts[0].body.replace(/\s+/g, ''), 'base64').toString('utf8') : '';
  const pics = R.parts.slice(1);
  ok(/^multipart\/related; type="text\/html"/.test(rel.ct) && /^text\/html/.test((R.parts[0] || {}).ct || '') && /cid:wfmposter1/.test(html) && pics.length >= 1 && pics.every((x, i) => /^image\/png/.test(x.ct) && new RegExp(`^Content-ID: <wfmposter${i + 1}>`, 'm').test(x.h)),
    `first, the review as before (sent as a poster, the default): its HTML and its ${pics.length} picture${pics.length === 1 ? '' : 's'} inline`);
  const att = M.parts.slice(1).map(x => ({ name: fname(x.cd), ct: x.ct, cd: x.cd, bytes: Buffer.from(x.body.replace(/\s+/g, ''), 'base64') }));
  const same = att.map(a => { const f = files.find(x => x[0] === a.name); return !!f && Buffer.compare(a.bytes, Buffer.from(f[1], 'utf8')) === 0; });
  ok(att.length === 10 && JSON.stringify(att.map(a => a.name)) === JSON.stringify(want) && same.every(Boolean), `then the 10 files, byte for byte as dropped: ${att.map((a, i) => `${a.name}${same[i] ? '' : ' (DIFFERENT)'}`).join(' | ')}`);
  ok(att.every(a => /^text\/csv; name="[^"]+\.csv"$/.test(a.ct) && /^attachment; filename="[^"]+\.csv"$/.test(a.cd)), 'each one a CSV attachment with its name (Content-Type text/csv, Content-Disposition attachment)');
  ok(eml.split('\r\n').every(l => l.length <= 998) && !/[^\x09\x0a\x0d\x20-\x7e]/.test(eml), 'every line of the draft within the 998 characters mail allows, and plain ASCII (base64)');
  // the review as HTML (Send as a poster off): its own text first, the same files after it
  const E2 = await p.evaluate(async () => { window.WFM._settings().optPoster = false; return window.WFM._eml(); }), M2 = mime(E2), R2 = M2.parts[0] ? mime(`Content-Type: ${M2.parts[0].ct}\r\n\r\n${M2.parts[0].body}`) : { parts: [] };
  const html2 = R2.parts[0] ? Buffer.from(R2.parts[0].body.replace(/\s+/g, ''), 'base64').toString('utf8') : '';
  ok(/Daily WFM &amp; Performance Review/.test(html2) && /Hadi Example|Rana Sample|Fahad Testone|Mona Demo|Saad Mockup/.test(html2) && JSON.stringify(M2.parts.slice(1).map(x => fname(x.cd))) === JSON.stringify(want),
    'sent as HTML (not a poster): the review\'s own text first (with the made-up people), the same 10 files after it');
  // ---- 6. Mask customer numbers on (its box in the panel): the callers' numbers go nowhere in the draft, so the Interactions export
  // (each call's number and caller) stays out of it, and the note and the message say so; off again, it goes as before
  const num = /966500000000/, parts = t => { const P = mime(t); return P.parts.flatMap(x => /^multipart\//.test(x.ct) ? mime(`Content-Type: ${x.ct}\r\n\r\n${x.body}`).parts : [x]); };
  const plain = t => parts(t).map(x => (/base64/i.test(x.h) ? Buffer.from(x.body.replace(/\s+/g, ''), 'base64').toString('utf8') : x.body)).join('\n');
  ok(num.test(plain(E2)), 'Mask customer numbers off (the default): the made-up caller\'s number is in the draft (the review\'s repeat callers and the Interactions export)');
  const inter = files[4][0], maskBox = on => p.evaluate(v => { const el = document.querySelector('[data-set="optMask"]'); if (el.checked !== v) el.click(); return el.checked; }, on);
  await maskBox(true); await p.waitForTimeout(400);
  const M6 = await p.evaluate(async () => ({ a: window.WFM.attachments(), eml: await window.WFM._eml(), note: (document.querySelector('#wfmNote') || {}).textContent || '', title: document.querySelector('#wfmEml').title }));
  const n6 = parts(M6.eml).filter(x => /^attachment/.test(x.cd)).map(x => fname(x.cd));
  ok(M6.a.files.length === 9 && !M6.a.files.includes(inter) && JSON.stringify(M6.a.masked) === JSON.stringify([inter]) && n6.length === 9 && !n6.includes(inter),
    `Mask customer numbers on: the Interactions export does not go (${n6.length} files, without ${inter}); the other files do`);
  ok(!num.test(plain(M6.eml)) && !/Caller, Example/.test(plain(M6.eml)), 'nowhere in the draft is the caller\'s number or name: the review masks it, and its export is not attached');
  ok(/The \.eml carries the day's exports: 9 files\./.test(M6.note) && new RegExp(`Not attached: ${inter.replace(/[()]/g, '\\$&')}, as Mask customer numbers is on`).test(M6.note) && /\(9 files\)/.test(M6.title),
    `the note says why it is not attached: "${M6.note.slice(M6.note.indexOf('The .eml'))}"`);
  const [dl6] = await Promise.all([p.waitForEvent('download', { timeout: 20000 }), p.click('#wfmEml')]); await dl6.path();
  await p.waitForTimeout(400); const toast6 = await p.evaluate(() => document.getElementById('toastMsg').textContent);
  ok(/^Saved, with the day's exports attached \(9 files; not the Interactions export, as Mask customer numbers is on\)\./.test(toast6), `the message after saving says so: "${toast6.slice(0, 120)}…"`);
  await maskBox(false); await p.waitForTimeout(400);
  const A6 = await p.evaluate(() => window.WFM.attachments());
  ok(A6.files.length === 10 && A6.files.includes(inter) && !A6.masked.length, 'Mask customer numbers off again: the 10 files go, as before');
  // ---- 3. a file taken out of its slot
  await p.evaluate(() => document.querySelector('#wfmSlots [data-drop="adhC"]').click()); await p.waitForTimeout(300);
  const A2 = await p.evaluate(() => window.WFM.attachments());
  ok(A2.files.length === 9 && !A2.files.includes('HistoricalAdherence 12_15 (3).csv'), `a file taken out of its slot does not go: ${A2.files.length} files, without HistoricalAdherence 12_15 (3).csv`);
  // a newer Virgin PostPaid export dropped: it goes in the place of the one before, as a slot keeps the newest
  const pp2 = 'Virgin PostPaid - 2026-12-16T121500.000.csv', ppBody = files.find(f => /^Virgin PostPaid/.test(f[0]))[1].replace(/\r?\n$/, '') + '\n';
  await p.setInputFiles('#wfmRb [data-rbpick]', [{ name: pp2, mimeType: 'text/csv', buffer: Buffer.from(ppBody, 'utf8') }]);
  await p.waitForFunction(n => window.WFM.attachments().files.includes(n), pp2, { timeout: 20000 });
  const A2b = await p.evaluate(() => window.WFM.attachments().files);
  ok(A2b.length === 9 && A2b.filter(n => /^Virgin PostPaid/.test(n)).length === 1 && A2b[A2b.length - 1] === pp2, `a newer Virgin PostPaid export takes the place of the one before: one Virgin PostPaid file (${A2b.filter(n => /^Virgin PostPaid/.test(n)).join(', ')})`);
  // ---- 4. Clear
  await p.evaluate(() => document.querySelector('#wfmRb [data-rbclear]').click()); await p.waitForTimeout(500);
  const A3 = await p.evaluate(async () => ({ a: window.WFM.attachments(), eml: await window.WFM._eml() }));
  ok(!A3.a.files.length && /Content-Type: multipart\/related; type="text\/html"; boundary="----=_WFM_Related_0001"\r\n\r\nThis is a multi-part message in MIME format\./.test(A3.eml) && !/multipart\/mixed/.test(A3.eml),
    'Clear: nothing goes with it, and the draft is the review alone, as before');
  // ---- 5. a name in Arabic letters (made up: "the agents' performance summary")
  // (given as bytes with its name: Playwright does not send a file from a path in Arabic letters)
  const ar = 'ملخص أداء الموظفين.csv';
  await p.setInputFiles('#wfmRb [data-rbpick]', [{ name: ar, mimeType: 'text/csv', buffer: Buffer.from(files[6][1], 'utf8') }]);
  await p.waitForFunction(() => window.WFM.attachments().files.length === 1, null, { timeout: 20000 });
  const E5 = await p.evaluate(async () => window.WFM._eml()), M5 = mime(E5), a5 = M5.parts[1] || { cd: '', ct: '' };
  const w5 = s => { const m = /="=\?UTF-8\?B\?([^?]+)\?="/.exec(s); return m ? Buffer.from(m[1], 'base64').toString('utf8') : ''; };
  ok(/filename\*=UTF-8''%D9%85/.test(a5.cd) && fname(a5.cd) === ar && w5(a5.ct) === ar && w5(a5.cd) === ar,
    `a name in Arabic letters: written in UTF-8 as Outlook writes it and as RFC 2231 has it, read back as "${fname(a5.cd)}"`);
  ok(!errs.length, 'no errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
