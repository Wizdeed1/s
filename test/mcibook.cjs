// The incentive workbook for higher management on the page (Master Document 6.3, R24; js/mcibook.js, js/writer_mci.js).
// 1. The Build page's card says what the workbook needs: the month in the history, someone of the month on the incentive list.
//    Build all lists it, or says why not this time.
// 2. The workbook is the month as the final result form has it: the list's Virgin people by final %, highest first (zero earners
//    included, with why), its FRiENDi people by name; people off the list, and names on it not yet linked, are left out.
// 3. Built from its own button: "Member Care Monthly incentive - Sep 2026.xlsx", 15 sheets, every formula giving back the number
//    Cadence worked out, a name with markup kept as text; the card says when it was saved; it is kept in Saved workbooks; the approval
//    form is its first sheet, Virgin its second, as the final October 2026 workbook's.
// 4. An AHT over an hour (made up) is named on the card, to be checked before the workbook goes out.
// 5. (22 December 2026) The workbook waits until every employee's data is complete: the card names who and what (every KPI of their
//    scorecard needs a value, or NA), Build all says why; the corrections file comes down with what is missing in it, filled and
//    dropped back in the card's box it is made (one Undo), and the workbook can be built. A Tardiness typed by hand shows the same
//    on the department sheet and on Tardiness+attendenced.
// Rendering the card stores nothing. Made-up people only. Usage: node test/mcibook.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const { unzip, book, recheck, wellFormed } = require('./xlsxcalc.cjs');
const Core = require(path.join(__dirname, '..', 'js', 'core.js')), Writer2 = require(path.join(__dirname, '..', 'js', 'writer2.js'));
const [page0, out = path.join(__dirname, 'out-mcibook')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const errs = [];
const x = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', colorScheme: 'light', acceptDownloads: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-10-06T10:00:00'));
  await p.addInitScript(([fx]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = { id: 'u1', name: 'Yousef T.', username: 'yousef.t', role: 'user' }; }, [fixture]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  // the shared data, in memory: every record the page writes
  await p.evaluate(() => {
    const S = window.__mc.state, mem = {}, subs = [], cp = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
    const snap = pa => ({ docs: Object.keys(mem).filter(k => k.startsWith(pa + '/') && !k.slice(pa.length + 1).includes('/')).map(k => ({ id: k.slice(pa.length + 1), data: () => cp(mem[k]) })) });
    const tell = id => subs.forEach(s => { if (id.startsWith(s.pa + '/')) setTimeout(() => s.cb(snap(s.pa)), 0); });
    S.db = { local: true, persistent: true, problems: () => [], doc: id => ({ id: id.split('/').pop(), path: id, set: async v => { mem[id] = cp(v); tell(id); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...cp(v) }; tell(id); }, delete: async () => { delete mem[id]; tell(id); }, get: async () => ({ exists: id in mem, data: () => cp(mem[id]) }) }),
      collection: pa => ({ onSnapshot: cb => { subs.push({ pa, cb }); setTimeout(() => cb(snap(pa)), 0); return () => {}; }, get: async () => snap(pa) }) };
    window.__mem = mem;
  });
  const card = () => p.evaluate(() => ({ dis: document.getElementById('buildMci').disabled, name: document.getElementById('mciName').textContent, note: document.getElementById('mciNote').textContent,
    ba: [...document.querySelectorAll('#baWhat li')].map(li => `${li.className === 'off' ? 'off ' : ''}${li.textContent.replace(/\s+/g, ' ').trim()}`).find(t => /higher management/.test(t)) || '' }));

  // ---- 1. what the workbook needs
  await p.evaluate(() => { const M = window.__mc, F = window.__FIX__, S = M.state; S.history = Object.fromEntries(Object.entries(F.history).filter(([k]) => k !== '2026-09')); S.finals = {}; S.histVer++; S.finVer++; M.setWs('build'); M.setStep('export'); });
  await p.waitForSelector('#mciCard'); await p.waitForTimeout(300);
  let rec0 = await p.evaluate(() => Object.keys(window.__mem).sort().join('|'));
  let c = await card();
  ok(c.dis && c.name === 'Member Care Monthly incentive - Sep 2026.xlsx' && c.note === 'Not yet: Sep 2026 is not in the history yet: build the month first.', `not in the history yet: "${c.note}"`);
  ok(/^off The workbook for higher management \(not this time: the incentive list is empty/.test(c.ba), `Build all, with nobody on the list: "${c.ba}"`);
  await p.evaluate(() => { const M = window.__mc, F = window.__FIX__, S = M.state; S.history = F.history; S.histVer++; M.setStep('export'); }); await p.waitForTimeout(200);
  c = await card();
  ok(c.dis && c.note === 'Not yet: the incentive list is empty (the senior manager adds the people on the month close).', `in the history, the list empty: "${c.note}"`);
  await p.evaluate(() => { const M = window.__mc, S = M.state; S.incList = { items: [...M.rowsByPid('2026-09').keys()].slice(0, 3).map(pid => ({ pid })), at: '', by: '' }; M.setStep('export'); });
  await p.waitForTimeout(200); c = await card();
  // ---- 5. not until everyone's data is complete: the gate, the file with what is missing, dropped back in the box
  const G = await p.evaluate(() => ({ miss: window.__mc.mciMissing('2026-09'), box: document.getElementById('mciCorr').innerText.replace(/\s+/g, ' ') }));
  const nMiss = G.miss.reduce((t, x) => t + x.what.length, 0);
  ok(c.dis && new RegExp(`^Not yet: the data of ${G.miss.length} employees is not complete, so the workbook waits\\. Every KPI of their scorecard needs a value, or NA where it does not apply`).test(c.note) && G.miss.length > 0 && G.box.includes(G.miss[0].name) && G.box.includes(G.miss[0].what[0]),
    `the gate: ${G.miss.length} employees not complete, named on the card with what each is missing ("${c.note.slice(0, 80)}…")`);
  ok(/^off The workbook for higher management \(not this time: the data of \d+ employees is not complete yet/.test(c.ba), `Build all says why: "${c.ba.slice(0, 110)}…"`);
  const [dc] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click('#mciCorr [data-mcitpl]')]);
  const cf = path.join(out, dc.suggestedFilename()); await dc.saveAs(cf);
  const CT = (await Core.readXlsx(fs.readFileSync(cf)))[0], CR = CT.rows, hRow = CR.findIndex(r => r && r[0] === 'National ID');
  ok(dc.suggestedFilename() === 'Cadence corrections - Sep 2026.xlsx' && CT.name === 'Cadence corrections' && CR[0][0] === 'Cadence corrections · Sep 2026' && hRow >= 0 && CR[hRow].join('|') === 'National ID|Name|What|Value|Why' && CR.slice(hRow + 1).filter(r => r && r[2]).length === nMiss,
    `${dc.suggestedFilename()}: the month in its title, one line for each of the ${nMiss} values missing`);
  // filled: NA for each, 0% for two Virgin agents' (so they earn nothing: the list's zero earners below), and a Tardiness typed for one CC
  // agent of the month; dropped in the card's box
  const T = G.miss.find(x => x.team === 'CC'), low = new Set(G.miss.filter(x => x.brand === 'Virgin' && x !== T).slice(0, 2).map(x => x.name)), CS = new Writer2.Styles(), Csh = new Writer2.Sheet('Cadence corrections');
  CR.forEach((r, i) => (r || []).forEach((v, j) => Csh.set(i + 1, j + 1, i > hRow && j === 3 ? (low.has(r[1]) ? '0%' : 'NA') : v)));
  [T.id, T.name, 'Tardiness', 77, 'made up'].forEach((v, j) => Csh.set(CR.length + 1, j + 1, v));
  const filled = path.join(out, 'Cadence corrections - Sep 2026 filled.xlsx'); fs.writeFileSync(filled, Buffer.from(await Writer2.pack([Csh], CS)));
  await p.setInputFiles('#mciCorrPick', filled);
  await p.waitForFunction(() => !document.getElementById('buildMci').disabled, null, { timeout: 30000 }).catch(() => {});
  c = await card();
  const msg = await p.evaluate(() => (document.querySelector('#mciCorr .mcicorrmsg') || {}).textContent || '');
  ok(!c.dis && new RegExp(`^Corrections for Sep 2026 from Cadence corrections - Sep 2026 filled\\.xlsx: ${nMiss + 1} values typed by hand`).test(msg) && !(await p.evaluate(() => window.__mc.mciMissing('2026-09').length)),
    `dropped back in the box: "${msg.slice(0, 90)}", and the workbook can be built`);
  await p.waitForTimeout(400); rec0 = await p.evaluate(() => Object.keys(window.__mem).sort().join('|'));   // what the corrections stored is theirs
  // the list: Virgin people (two of them not eligible, one with markup in the name), FRiENDi and FRiENDi Pay people, someone who is
  // not in the month, and a name typed but not linked yet
  const L = await p.evaluate(() => {
    const M = window.__mc, S = M.state, map = M.rowsByPid('2026-09'), P = pid => S.roster.find(q => q._id === pid);
    const out = r => (r._el && r._el.ok === false) || (Array.isArray(r.inelig) && r.inelig.length > 0), ins = [...map.keys()].filter(pid => P(pid).brand === 'Virgin' && out(map.get(pid))).slice(0, 2);
    const vir = [...map.keys()].filter(pid => P(pid).brand === 'Virgin' && (map.get(pid).earned || 0) > 0).slice(0, 4);
    const fri = [...map.keys()].filter(pid => P(pid).brand === 'Friendi').slice(0, 3), pay = [...map.keys()].filter(pid => P(pid).brand === 'Friendi Pay').slice(0, 1);
    const off = S.roster.find(q => !map.has(q._id));
    P(vir[0]).name = '<b>Huda</b> Example'; S.ver++;
    S.incList = { items: [...vir, ...ins, ...fri, ...pay, off ? off._id : null].filter(Boolean).map(pid => ({ pid })).concat([{ pid: '', n: 'Someone Typed' }]), at: '', by: '' };
    M.setStep('export');
    return { vir, ins, fri, pay, off: off ? off._id : '', mark: vir[0] };
  });
  await p.waitForTimeout(200); c = await card();
  ok(!c.dis && /^The 15 sheets of the final October 2026 workbook, with Sep 2026's results as the final result form has them/.test(c.note), `with people on the list, ready: "${c.note.slice(0, 110)}…"`);
  ok(c.ba === 'The workbook for higher management', `Build all lists it: "${c.ba}"`);

  // ---- 2. the month as the final result form has it (R24)
  const m = await p.evaluate(() => { const M = window.__mc, md = M.mciModel('2026-09'), map = M.rowsByPid('2026-09');
    const one = q => ({ pid: q.pid, name: q.name, fp: q.finalPct, earned: q.earned, ok: q.ok, why: q.why, row: (map.get(q.pid) || {}).fin, rowE: (map.get(q.pid) || {}).earned });
    return { v: md.virgin.map(one), f: md.friendi.map(one), people: md.people.length, rows: map.size, att: md.att.length, sheets: Object.keys(md.cards).length }; });
  const desc = m.v.every((q, i) => !i || m.v[i - 1].fp > q.fp || (m.v[i - 1].fp === q.fp && m.v[i - 1].name.localeCompare(q.name, 'en', { sensitivity: 'base' }) <= 0));
  ok(L.vir.length === 4 && m.v.length === 6 && desc && m.v.every(q => q.fp === q.row), `Virgin: the list's ${m.v.length} Virgin people by final %, highest first, as the month's rows have it (${m.v.map(q => Math.round(q.fp * 100) + '%').join(' ')})`);
  ok(L.ins.length === 2 && L.ins.every(pid => { const q = m.v.find(z => z.pid === pid); return q && q.ok === false && q.earned === 0 && /under/.test(q.why); }), `zero earners included, with why ("${(m.v.find(q => q.ok === false) || {}).why}")`);
  ok(m.f.length === L.fri.length + L.pay.length && m.f.every((q, i) => !i || m.f[i - 1].name.localeCompare(q.name, 'en', { sensitivity: 'base' }) <= 0), `FRiENDi: its ${m.f.length} people (FRiENDi Pay with them) by name`);
  ok(![...m.v, ...m.f].some(q => q.pid === L.off) && m.people === m.rows && m.att === m.rows, `off the list, or not in the month, left out of Virgin and FRiENDi; the data sheets have all ${m.rows} of the month`);

  // ---- 3. built from its own button
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('#buildMci')]);
  const f = path.join(out, d.suggestedFilename()); await d.saveAs(f); await p.waitForTimeout(800);
  const Z = unzip(fs.readFileSync(f)), B = book(Z), names = B.map(s => s.name);
  ok(d.suggestedFilename() === 'Member Care Monthly incentive - Sep 2026.xlsx' && names.length === 15 && names[0] === 'Approval Forms' && names[1] === 'Virgin' && names[14] === 'Tardiness+attendenced', `${d.suggestedFilename()}: ${names.length} sheets, ${names[0]} … ${names[14]}`);
  ok(Object.entries(Z).every(([n, t]) => !/\.(xml|rels)$/.test(n) || wellFormed(t)), 'every part well formed');
  const [n, badF] = recheck(B);
  ok(n > 1000 && !badF.length, `every formula gives back the number Cadence worked out (${n} formulas${badF.length ? `; ${badF.length} differ: ${badF.slice(0, 3).join(' | ')}` : ''})`);
  const af = B.find(q => q.name === 'Approval Forms'), vs = B.find(q => q.name === 'Virgin'), afNames = m.v.map((_, i) => (af.cells.get('B' + (3 + i)) || {}).v);
  ok(afNames.join('|') === m.v.map(q => q.name).join('|') && m.v.every((q, i) => (af.cells.get('D' + (3 + i)) || {}).v === q.earned), 'the approval form: the Virgin sheet\'s people in its order, zero earners with 0');
  ok(af.xml.includes(x('<b>Huda</b> Example')) && !af.xml.includes('<b>Huda'), 'a name with markup stays text');
  const vRow = m.v.findIndex(q => q.ok === false) + 2;
  ok((vs.cells.get('E' + vRow) || {}).v === 0 && !(vs.cells.get('E' + vRow) || {}).f && /under/.test((vs.cells.get('F' + vRow) || {}).v || ''), 'Virgin: not eligible, 0 typed and why in Comment');
  c = await card();
  ok(/^Saved Member Care Monthly incentive - Sep 2026\.xlsx /.test(c.note), `the card says it was saved: "${c.note}"`);
  // an AHT over an hour (made up): no handle time, so the card names it, to be checked before the workbook goes out
  await p.evaluate(() => { const M = window.__mc, S = M.state, r = S.history['2026-09'].rows.find(x => typeof x.aht === 'number'); r.aht = 98765; S.histVer++; M.setStep('export'); });
  await p.waitForTimeout(300); c = await card();
  ok(/ Check first: .+ has an AHT of 27:26:05 \(98,765 seconds\), over an hour, so not a handle time/.test(c.note), `an AHT over an hour is named on the card: "${c.note.slice(c.note.indexOf('Check first'))}"`);
  await p.waitForSelector('#repCard:not([hidden]) .uplist li', { timeout: 10000 }).catch(() => {});
  const rep = await p.evaluate(() => [...document.querySelectorAll('#repCard .uplist li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()));
  ok(rep.some(t => /^Member Care Monthly incentive - Sep 2026\.xlsx\s*Sep 2026 · Workbook for higher management · /.test(t)), `kept in Saved workbooks: ${rep.map(t => `"${t.slice(0, 90)}"`).join(', ') || 'nothing'}`);
  const recs = await p.evaluate(() => Object.keys(window.__mem).sort());
  ok(recs.filter(r => !rec0.split('|').includes(r)).every(r => /^up|rep|blob/i.test(r)), `rendering stored nothing; the build kept only the file (${recs.filter(r => !rec0.split('|').includes(r)).join(', ') || 'no new records'})`);
  // the Tardiness typed by hand: on the department sheet, and on Tardiness+attendenced the same
  const TA = B.find(q => q.name === 'Tardiness+attendenced'), CC = B.find(q => q.name === 'CC');
  const rowOf = (S, n) => { for (const [a, v] of S.cells) if (/^B\d+$/.test(a) && v.v === n) return +a.slice(1); return 0; };
  const tr = rowOf(TA, T.name), cr = rowOf(CC, T.name), ccT = cr ? [...CC.cells].filter(([a]) => new RegExp(`^[A-Z]+${cr}$`).test(a)).map(([, v]) => v).find(v => v.v === 77) : null;
  ok(tr && (TA.cells.get('AI' + tr) || {}).v === 77 && ccT && /VLOOKUP\(A\d+,'Tardiness\+attendenced'!/.test(ccT.f || ''), `${T.name}'s Tardiness typed by hand (77): on Tardiness+attendenced and on the CC sheet, read from it (${(ccT || {}).f || 'no formula'})`);
  await p.locator('#mciCard').screenshot({ path: path.join(out, 'mci-card.png') }).catch(() => {});

  ok(!errs.length, errs.length ? `page errors: ${errs.join(' | ')}` : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
