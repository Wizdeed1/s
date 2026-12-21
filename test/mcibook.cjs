// The incentive workbook for higher management on the page (Master Document 6.3, R24; js/mcibook.js, js/writer_mci.js).
// 1. The Build page's card says what the workbook needs: the month in the history, someone of the month on the incentive list.
//    Build all lists it, or says why not this time.
// 2. The workbook is the month as the final result form has it: the list's Virgin people by final %, highest first (zero earners
//    included, with why), its FRiENDi people by name; people off the list, and names on it not yet linked, are left out.
// 3. Built from its own button: "Member Care Monthly incentive - Sep 2026.xlsx", 15 sheets, every formula giving back the number
//    Cadence worked out, a name with markup kept as text; the card says when it was saved; it is kept in Saved workbooks; the approval
//    form is its first sheet, Virgin its second, as the final October 2026 workbook's.
// 4. An AHT over an hour (made up) is named on the card, to be checked before the workbook goes out.
// Rendering the card stores nothing. Made-up people only. Usage: node test/mcibook.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const { unzip, book, recheck, wellFormed } = require('./xlsxcalc.cjs');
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
  const rec0 = await p.evaluate(() => Object.keys(window.__mem).sort().join('|'));
  let c = await card();
  ok(c.dis && c.name === 'Member Care Monthly incentive - Sep 2026.xlsx' && c.note === 'Not yet: Sep 2026 is not in the history yet: build the month first.', `not in the history yet: "${c.note}"`);
  ok(/^off The workbook for higher management \(not this time: the incentive list is empty/.test(c.ba), `Build all, with nobody on the list: "${c.ba}"`);
  await p.evaluate(() => { const M = window.__mc, F = window.__FIX__, S = M.state; S.history = F.history; S.histVer++; M.setStep('export'); }); await p.waitForTimeout(200);
  c = await card();
  ok(c.dis && c.note === 'Not yet: the incentive list is empty (the senior manager adds the people on the month close).', `in the history, the list empty: "${c.note}"`);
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
  await p.locator('#mciCard').screenshot({ path: path.join(out, 'mci-card.png') }).catch(() => {});

  ok(!errs.length, errs.length ? `page errors: ${errs.join(' | ')}` : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
