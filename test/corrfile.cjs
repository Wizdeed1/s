// The corrections file (js/portal.js corrRead/corrApply), in the browser, made-up people (test/fixture.js), September 2026 a draft
// month the tool scores again. A workbook with a sheet called "Cadence corrections" (its title names the month; National ID, Name,
// What, Value, Why) is recognised as corrections and made line by line, each as its screen makes it, with that screen's permissions:
// 1. The admin drops it on Import: a KPI value is typed by hand (Tardiness 0 instead of the tool's 31: 92% -> 100%; "How this was
//    counted" says typed by hand), Eligible Yes pays an agent the months-in-the-job rule holds back, Eligible No pays one nothing;
//    a Final % waits for the month to be final and the senior manager; a name not on the roster and a KPI not on the card are not
//    made, each named in the notes; the rules are as they were; one Undo takes it all back, Redo makes it again; the same file
//    again changes nothing ("already in").
// 2. An analyst drops it: the values typed by hand are made, Eligible is not theirs (said in the notes).
// 3. The senior manager, September final: Recognise a file places it on the corrections, and the Final % lines are made (95% and
//    a fraction typed as text, 0.9: both read as percentages).
// Usage: node test/corrfile.cjs [page.html] [outDir]
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const Writer2 = require(path.join(__dirname, '..', 'js', 'writer2.js'));
require(path.join(__dirname, 'fixture.js'));
const page0 = path.resolve(process.argv[2] || 'final/Cadence.html');
const out = path.resolve(process.argv[3] || 'test/shots'); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };

// four made-up Virgin CC agents of the fixture's September, in the top band of every KPI but A's late minutes
const F = globalThis.__FIX__;
const S9 = F.history['2026-09'].rows.filter(r => r.team === 'CC' && r.brand === 'Virgin' && r.id).slice(0, 4);
if (S9.length < 4) throw new Error('the fixture needs four Virgin CC agents in September');
const [A, B, C, D] = S9, FILE = { 'drc csat': 0.9, 'quality observations': 0.96, 'empowerment utilization': 0.96, 'call reason fcr accuracy': 0.96 };
const TOOL = { [A.id]: 31, [B.id]: 0, [C.id]: 0, [D.id]: 3 };

async function corrections() {
  const S = new Writer2.Styles(), W = new Writer2.Sheet('Cadence corrections');
  W.set(1, 1, 'Cadence corrections · September 2026'); W.set(2, 1, 'Each line as its screen makes it: drop the file on Import.');
  ['National ID', 'Name', 'What', 'Value', 'Why'].forEach((h, j) => W.set(4, j + 1, h));
  [[A.id, A.n, 'Tardiness', '0', 'the workbook has 0'], [B.id, B.n, 'Eligible', 'Yes', 'the workbook pays him'], [C.id, C.n, 'Eligible', 'No', 'not in the workbook'],
    [D.id, D.n, 'Final %', '95%', 'typed in the workbook'], [C.id, C.n, 'Final %', '0.9', 'a fraction typed as text'], ['', 'Nobody Q.', 'Tardiness', '0', ''], [A.id, A.n, 'Contact Rate', '98', ''], [B.id, B.n, 'Adherence', '97%', '']]
    .forEach((r, i) => r.forEach((v, j) => W.set(5 + i, j + 1, j === 0 && v ? Number(v) : v)));
  return Writer2.pack([W], S);
}
async function open(b, role, uid) {
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', colorScheme: 'light' })).newPage(), errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.addInitScript(([fx, u]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; }, [fixture, { id: uid, name: 'Made Up', username: uid, role }]);
  await p.goto('file://' + page0);
  await p.waitForFunction(() => window.__mc && window.__mc.state && window.__mc.state.rosterReady);
  await p.evaluate(([tool, file, bid]) => {   // September as the tool's draft; B joined in August (the 6-month rule holds him back)
    const M = window.__mc, H = JSON.parse(JSON.stringify(window.__FIX__.history)), S = H['2026-09'];
    for (const [id, t] of Object.entries(tool)) { const r = S.rows.find(x => String(x.id) === id); Object.assign(r, { adh: 0.97, aht: 140, tardy: t, ks: 22, ka: 22, kat: 22, absent: 0, worked: 22, kr: 0 }); delete r.d; delete r.dx; delete r.kdr; }
    M.state.kpiFiles['2026-09'] = { at: '2026-10-01T09:00:00Z', rows: Object.keys(tool).map(id => ({ id, name: S.rows.find(x => String(x.id) === id).n, cols: file })) };
    M.state.roster.find(x => String(x.nid) === bid).joined = '2026-08-17';
    M.state.history = H; M.state.finals = {}; M.state.histVer++; M.state.finVer++; M.state.ver++; M.state.wsMonth = '2026-09';
  }, [TOOL, FILE, String(B.id)]);
  return { p, errs };
}
const row = (p, r) => p.evaluate(id => { const x = window.__mc.liveRows('2026-09').find(z => String(z.id) === id); const t = (x.kpi || []).find(z => /tardi/i.test(z[0])); return { fin: x.fin, earned: Math.round(x.earned || 0), rank: t ? t[4] : null, ok: !!(x._el && x._el.ok), why: (x._el && x._el.why) || [] }; }, String(r.id));
const drop = async (p, f) => { await p.evaluate(() => { const M = window.__mc; M.setWs('build'); M.setStep('import'); }); await p.setInputFiles('#picker', f); await p.waitForFunction(() => !window.__mc.state.pending.length, null, { timeout: 30000 }); await p.waitForTimeout(500); };
const toastText = p => p.evaluate(() => document.getElementById('toastMsg').textContent.replace(/\s+/g, ' ').trim());
const notes = p => p.evaluate(() => window.__mc.impLog().map(x => x.text).join(' | '));

(async () => {
  const f = path.join(out, 'Cadence corrections - Sep 2026.xlsx'); fs.writeFileSync(f, Buffer.from(await corrections()));
  const b = await chromium.launch();
  // ---- 1. the admin, on Import
  let { p, errs } = await open(b, 'admin', 'u9');
  const rec = await p.evaluate(async b64 => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), o = await Recog.run('recog', 'Cadence corrections - Sep 2026.xlsx', bin); return { kind: o.rec.kind, level: o.rec.level, month: o.rec.month ? `${o.rec.month.y}-${o.rec.month.m}` : '' }; }, fs.readFileSync(f).toString('base64'));
  ok(rec.kind === 'corrections' && rec.level === 'sure' && rec.month === '2026-9', `recognised: ${JSON.stringify(rec)}`);
  let R = { a: await row(p, A), b: await row(p, B), c: await row(p, C), d: await row(p, D) };
  ok(R.a.fin === 0.92 && R.a.rank === 1 && R.b.earned === 0 && R.b.why.some(w => /^joined 17 Aug 2026: earns from/.test(w)) && R.c.earned === 1000 && R.d.fin === 1,
    `before: A 92% (31 late minutes), B ${R.b.earned} SR (${R.b.why.join('; ')}), C ${R.c.earned} SR, D ${R.d.fin * 100}%`);
  await drop(p, f);
  const t1 = await toastText(p);
  ok(/^Corrections for Sep 2026 from Cadence corrections - Sep 2026\.xlsx: 2 values typed by hand, 2 eligibility decisions; 4 lines not made \(see the notes\)/.test(t1), `the toast: "${t1}"`);
  R = { a: await row(p, A), b: await row(p, B), c: await row(p, C), d: await row(p, D) };
  ok(R.a.fin === 1 && R.a.rank === 5 && R.a.earned === 1000, `A: Tardiness 0 typed by hand, ranks ${R.a.rank}: ${R.a.fin * 100}%, ${R.a.earned} SR`);
  ok(R.b.ok && R.b.earned === 1000, `B: Eligible Yes, the senior manager's decision: ${R.b.earned} SR (the rule stays: ${JSON.stringify(await p.evaluate(() => window.__mc.rulesFor('2026-09').elig.minMonths))} months)`);
  ok(!R.c.ok && R.c.earned === 0, `C: Eligible No: ${R.c.earned} SR`);
  ok(R.d.fin === 1 && R.d.earned === 1000, 'D: the Final % line waits for the month to be final (still 100%)');
  const kh = await p.evaluate(([a, bb]) => { const M = window.__mc, pid = id => M.state.roster.find(x => String(x.nid) === id)._id, H = M.state.khand['2026-09'] || {}; return { a: H[pid(a)], b: H[pid(bb)] }; }, [String(A.id), String(B.id)]);
  ok(kh.a && kh.a.tardy === 0 && kh.b && kh.b.adh === 0.97 && Object.keys(kh.a).length === 1, `typed by hand, as Review › KPI results keeps them: ${JSON.stringify(kh)}`);
  const said = await notes(p), why = ['Nobody Q.: not on the roster', `${A.n}: Contact Rate is not on their scorecard`, `${D.n}: Final % is changed by the senior manager once Sep 2026 is final`];
  ok(why.every(w => said.includes(w)), `Import's log names the lines not made: ${why.map(w => (said.includes(w) ? '✓ ' : '✗ ') + w).join(' · ')}`);
  // "How this was counted": A's Tardiness typed by hand
  await p.evaluate(id => { const M = window.__mc, pid = M.state.roster.find(x => String(x.nid) === id)._id, x = document.createElement('button'); x.dataset.how = pid; x.dataset.howk = '2026-09'; document.body.append(x); x.click(); x.remove(); }, String(A.id));
  await p.waitForSelector('#dHow:not([hidden]) #howBody');
  const how = await p.$$eval('#howBody tr', L => L.map(tr => tr.textContent.replace(/\s+/g, ' ').trim()).filter(t => /^Tardiness/.test(t)));
  ok(how.length === 1 && /\(typed by hand\)/.test(how[0]), `How this was counted: "${how[0] || ''}"`);
  await p.keyboard.press('Escape');
  // Undo and Redo: the whole file
  await p.evaluate(() => window.__mc.undo()); await p.waitForTimeout(300);
  R = { a: await row(p, A), b: await row(p, B), c: await row(p, C) };
  ok(R.a.fin === 0.92 && R.b.earned === 0 && R.c.earned === 1000, `Undo: all back (A ${R.a.fin * 100}%, B ${R.b.earned} SR, C ${R.c.earned} SR)`);
  await p.evaluate(() => window.__mc.redo()); await p.waitForTimeout(300);
  R = { a: await row(p, A), b: await row(p, B), c: await row(p, C) };
  ok(R.a.fin === 1 && R.b.earned === 1000 && R.c.earned === 0, 'Redo: made again');
  await drop(p, f);
  const t2 = await toastText(p);
  ok(/nothing new for Sep 2026 \(4 lines already in\)/.test(t2), `the same file again: "${t2}"`);
  await p.screenshot({ path: path.join(out, 'corrfile.png') });
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors (admin)');
  await p.context().close();

  // ---- 2. an analyst: the values typed by hand, not the decisions
  ({ p, errs } = await open(b, 'user', 'u5'));
  await drop(p, f);
  const t3 = await toastText(p);
  R = { a: await row(p, A), b: await row(p, B), c: await row(p, C) };
  ok(R.a.fin === 1 && R.b.earned === 0 && R.c.earned === 1000 && /2 values typed by hand; 6 lines not made/.test(t3), `an analyst: the typed values only ("${t3}")`);
  ok((await notes(p)).includes(`${B.n}: Eligible is decided by the senior manager or an admin`), 'Eligible is not the analyst\'s: said in Import\'s log');
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors (analyst)');
  await p.context().close();

  // ---- 3. the senior manager, September final: Recognise a file, the corrections route; only the Final % line is new
  ({ p, errs } = await open(b, 'senior', 'u3'));
  await p.evaluate(() => {   // final, as finalizeMonth keeps it (the rows as they were, the adjustments with them)
    const M = window.__mc, k = '2026-09', H = M.state.history[k];
    const rows = M.liveRows(k).map(r => { const o = {}; for (const [kk, v] of Object.entries(r)) if (!kk.startsWith('_') || kk === '_el') o[kk] = v; return o; });
    M.state.finals[k] = { y: H.y, m: H.m, status: 'final', at: '2026-10-05T09:00:00Z', by: 'u3', byName: 'Made Up', rows, adj: {}, log: [] }; M.state.finVer++;
  });
  await p.evaluate(async b64 => { const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), file = new File([bin], 'Cadence corrections - Sep 2026.xlsx'); await window.__mc.recogFiles([file], 'pick'); }, fs.readFileSync(f).toString('base64'));
  await p.waitForSelector('#dRecog:not([hidden]) [data-ruse$="|corrections"]', { timeout: 15000 });
  const card = await p.$eval('#dRecog [data-ruse$="|corrections"]', x => x.textContent.replace(/\s+/g, ' ').trim());
  await p.click('#dRecog [data-ruse$="|corrections"]'); await p.waitForTimeout(500);
  const t4 = await toastText(p), d4 = await row(p, D), c4 = await row(p, C);
  ok(/the corrections of Sep 2026/i.test(card) && /the Final % of 2 people/.test(t4) && d4.fin === 0.95 && c4.fin === 0.9, `the senior manager on a final month: "${card}" → "${t4}" (D ${d4.fin * 100}% from "95%", C ${c4.fin * 100}% from the text "0.9")`);
  const adj = await p.evaluate(() => Object.values((window.__mc.state.finals['2026-09'] || {}).adj || {}).map(a => ({ fin: a.fin, elig: a.elig, note: a.note })));
  ok(adj.some(a => a.fin === 0.95 && /^From Cadence corrections - Sep 2026\.xlsx$/.test(a.note)), `kept as the senior manager's change, with where it came from: ${JSON.stringify(adj)}`);
  ok((await notes(p)).includes(`${A.n}: Sep 2026 is final: a value typed by hand no longer changes its results`), 'on a final month a value typed by hand is not made: said in the log');
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors (senior manager)');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
