// The month's KPI file is the final incentive workbook (made-up people, test/fixture.js; exports, test/exports.cjs; November 2026):
// for the people it has, every KPI is as their department sheet has it (AHT and tardiness too, over Genesys and the attendance), with
// the rank it typed (a rank the bands do not give counts, and says so); someone it does not have keeps Genesys's; a value typed by
// hand still wins (and no typed rank comes with it). The KPI file card says what the workbook gives.
// Usage: node test/kpibook.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
require(path.join(__dirname, 'fixture.js'));
const [page0, out = path.join(__dirname, 'out-kpibook')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
(async () => {
  const F = globalThis.__FIX__, agents = F.roster.filter(p => p.team !== 'OP').slice(0, 40), A = agents[3], B = agents[4];
  const dir = path.join(out, 'exports-11-kpibook'); execFileSync(process.execPath, [path.join(__dirname, 'exports.cjs'), dir, '11']);
  const files = fs.readdirSync(dir).filter(f => /\.csv$/i.test(f) && !/^Book1/.test(f)).map(f => path.join(dir, f));
  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
  const U = { id: 'u9', name: 'Amal A.', username: 'amal.a', role: 'admin' };
  await p.addInitScript(([fx, u]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; }, [fixture, U]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  const ev = (fn, a) => p.evaluate(fn, a);
  await ev(() => { const S = window.__mc.state, Fx = window.__FIX__; S.history = Object.fromEntries(Object.entries(Fx.history).filter(([k]) => k < '2026-11')); S.finals = {}; S.histVer++; S.finVer++; window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', files);
  await p.waitForFunction(() => { const S = window.__mc.state; return S.ctx && !S.pending.length && S.y === 2026 && S.m === 11 && S.kpi.size > 0; }, null, { timeout: 60000 });
  const [Aid, Bid] = [await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, A.name), await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, B.name)];
  const before = await ev(x => { const K = window.__mc.state.kpi.get(x); return K.res.rows.find(r => r.k.id === 'aht').v; }, Bid);
  // the final workbook as the month's KPI file: A on the CC sheet (Quality typed 5 where the bands give 4; AHT the Excel time of 152.5 s)
  await ev(([a]) => {
    const M = window.__mc, S = M.state;
    S.kpiFiles['2026-11'] = { name: 'Member Care Monthly incentive - Nov 2026.xlsx', at: '2026-12-07T10:00:00Z', rows: [{ id: String(a.nid), name: a.name, cols: { 'drc csat': 0.85, quality: 0.93 } }], cols: ['DRC-CSAT', 'Quality'],
      book: [{ id: String(a.nid), name: a.name, k: [['DRC-CSAT', 0.85, 5], ['Quality', 0.93, 5], ['AHT', 0.0017650462962962963, 4], ['Empowerment Utilization', 0.97, 5], ['Call Reason & FCR Accuracy', 0.97, 5], ['Adherance', 0.96, 5], ['Tardiness', 12, 3]] }] };
    M.refresh();
  }, [A]);
  await p.waitForTimeout(300);
  const ka = await ev(x => { const K = window.__mc.state.kpi.get(x), R = K.res, row = id => R.rows.find(r => r.k.id === id); return { aht: [row('aht').v, row('aht').s, row('aht').r], q: [row('qobs').r, row('qobs').br, row('qobs').tr], t: [row('tardy').v, row('tardy').r], fin: R.finalPct, band: R.how.kpis.find(z => z.id === 'qobs').band }; }, Aid);
  ok(ka.aht[0] === 152.5 && ka.aht[1] === 'book' && ka.aht[2] === 4, `${A.name}: AHT from the workbook (152.5 s, rank 4), not Genesys · ${JSON.stringify(ka.aht)}`);
  ok(JSON.stringify(ka.q) === '[5,4,5]' && ka.band === '5 as the incentive workbook typed it (the bands give 4)', `Quality 93% counts 5 as the workbook typed it, the bands' 4 kept beside it ("${ka.band}")`);
  ok(ka.t[0] === 12 && ka.t[1] === 3, `Tardiness 12 minutes from the workbook ranks 3 · ${JSON.stringify(ka.t)}`);
  ok(Math.abs(ka.fin - 0.95) < 1e-9, `the final %: 95% (4.75) · ${ka.fin}`);
  const kb = await ev(x => { const r = window.__mc.state.kpi.get(x).res.rows.find(z => z.k.id === 'aht'); return [r.v, r.s || '']; }, Bid);
  ok(kb[0] === before && kb[1] === '', `${B.name}, not in the workbook: AHT from Genesys as before (${kb[0]})`);
  // a value typed by hand wins, and no typed rank comes with it
  await ev(([x]) => { const M = window.__mc, S = M.state; S.khand['2026-11'] = { [x]: { qobs: 0.96 } }; S.kxVer++; M.refresh(); }, [Aid]);
  await p.waitForTimeout(300);
  const kh = await ev(x => { const r = window.__mc.state.kpi.get(x).res.rows.find(z => z.k.id === 'qobs'); return [r.v, r.s, r.r, r.tr ?? null]; }, Aid);
  ok(JSON.stringify(kh) === '[0.96,"hand",5,null]', `typed by hand wins: Quality 96% ranks 5 by the bands, no typed rank · ${JSON.stringify(kh)}`);
  // the KPI file card
  await ev(() => { window.__mc.setStep('import'); });
  await p.waitForTimeout(300);
  const card = await ev(() => { const el = document.getElementById('kpiCardImp'); return el ? el.textContent.replace(/\s+/g, ' ') : ''; });
  ok(card.includes('The final incentive workbook of the month: for its 1 person, every KPI is as their department sheet has it (AHT, Team Performance, adherence days and tardiness too), with the rank it typed; a value typed by hand still wins.'), 'the KPI file card says what the workbook gives');
  await p.screenshot({ path: path.join(out, 'kpibook.png') });
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
