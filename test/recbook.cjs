// Results › Reconcile with the final incentive workbook (the October 2026 layout), in the browser, made-up people (test/fixture.js):
// a workbook built here with its approval form, its Virgin sheet (who is paid, with a Comment) and its CC sheet (each KPI with its
// ranking, the days, the incentive target and the amount, and the band table under the people) is dropped on Results as the senior
// manager, with August 2026 a draft month in the tool. Checks the file chip; the tiles; a different Final % with the KPI the workbook
// ranks otherwise named; the base the workbook says (its target ÷ its days %); someone the workbook pays nothing, with its Comment;
// days counted differently; someone worked out on the CC sheet but on no paid list (their amounts compared, no "paid" said); a Final %
// on the Virgin sheet that is not the CC sheet's (a slip, listed apart); the band table never read as people; the person-by-person
// table; taking the workbook's 0 SR (Undo, Redo) and the base into the rules; no page errors.
// Usage: node test/recbook.cjs [page.html] [outDir]
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const Writer2 = require(path.join(__dirname, '..', 'js', 'writer2.js')), Kpi = require(path.join(__dirname, '..', 'js', 'kpi.js'));
require(path.join(__dirname, 'fixture.js'));
const page0 = path.resolve(process.argv[2] || 'final/Cadence.html');
const out = path.resolve(process.argv[3] || 'test/shots'); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };

// ---- seven made-up CC agents of Virgin, and what the workbook and the tool say of each
const F = globalThis.__FIX__, CARD = Kpi.DEFAULTS().teams.CC.kpis;
const P = F.roster.filter(p => p.brand === 'Virgin' && p.team === 'CC' && p.status !== 'Inactive' && p.nid).slice(0, 7);
if (P.length < 7) throw new Error('the fixture needs seven Virgin CC agents');
const VALS = { csat: 0.9, qobs: 0.93, aht: 149.6, emp: 0.97, fcr: 0.97, adh: 0.96, tardy: 3 };
// tool: { fin, earned, ks, ka, base, q (Quality Observations' rank), calc }; book: { fin, ks, ka, base, q, paid (undefined: on no paid list), why, shown }
const CASES = [
  { tool: { fin: 0.95, ks: 22, ka: 22, q: 4 }, book: { fin: 0.97, ks: 22, ka: 22, q: 5 } },                        // a Quality rank typed a band higher
  { tool: { fin: 0.9, ks: 22, ka: 22 }, book: { fin: 0.9, ks: 22, ka: 22, base: 1200 } },                            // the workbook's own base
  { tool: { fin: 0.88, ks: 22, ka: 22 }, book: { fin: 0.88, ks: 22, ka: 22, paid: 0, why: 'Final warning in the month' } },
  { tool: { fin: 0.92, ks: 22, ka: 22 }, book: { fin: 0.92, ks: 22, ka: 22 } },                                       // the same
  { tool: { fin: 0.9, ks: 22, ka: 21 }, book: { fin: 0.9, ks: 22, ka: 20 } },                                         // days
  { tool: { fin: 1, ks: 22, ka: 1, elig: false }, book: { fin: 1, ks: 22, ka: 1, paid: undefined } },                // on no paid list
  { tool: { fin: 1, ks: 22, ka: 22 }, book: { fin: 1, ks: 22, ka: 22, shown: 0.93 } },                               // a slip on the Virgin sheet
];
const amount = (o, base = 1000) => base * o.ka / o.ks * o.fin;
const tuples = q => CARD.map(k => [k.name, Math.round(k.weight * 1000) / 10, Kpi.target(k), Kpi.fmtVal(k, VALS[k.id]), k.id === 'qobs' ? q ?? 5 : 5, '']);

async function book() {
  const S = new Writer2.Styles(), pc = S.get({ numFmt: '0%' });
  const AF = new Writer2.Sheet('Approval Forms'), V = new Writer2.Sheet('Virgin'), CC = new Writer2.Sheet('CC');
  AF.set(1, 1, 'Final result For Aug. 2026 Incentive'); ['ID', 'Name', 'Final %', 'Earned SR'].forEach((h, j) => AF.set(2, j + 1, h));
  ['ID', 'Name', 'Team', 'Final %', 'Earned SR', 'Comment'].forEach((h, j) => V.set(1, j + 1, h));
  const H = ['ID', 'Name', 'Team', 'DRC-CSAT', 'Ranking', 'Quality', 'Ranking', 'AHT', 'Ranking', 'Empowerment Utilization', 'Ranking', 'Call Reason & FCR Accuracy', 'Ranking', 'Adherance', 'Ranking', 'Tardiness', 'Ranking',
    'Final ranking %', 'Final %', 'Scheduled day ', 'Actual days ', 'Actual Days %', 'Incentive Target', 'Earned SR', 'Comment'];
  H.forEach((h, j) => CC.set(1, j + 1, h));
  let vr = 2;
  CASES.forEach(({ book: b }, i) => {
    const p = P[i], r = 2 + i, dp = b.ka / b.ks, base = b.base || 1000, worked = amount(b, base);
    CC.set(r, 1, Number(p.nid)); CC.set(r, 2, p.name); CC.set(r, 3, 'Rania');
    CARD.forEach((k, j) => { CC.set(r, 4 + 2 * j, VALS[k.id], k.unit === 'pct' ? pc : undefined); CC.set(r, 5 + 2 * j, k.id === 'qobs' ? b.q ?? 5 : 5); });
    [b.fin * 5, b.fin, b.ks, b.ka, dp, dp * base, worked].forEach((v, j) => CC.set(r, 18 + j, v));
    if (!('paid' in b) || b.paid !== undefined) {
      const paid = b.paid ?? worked, fin = b.shown ?? b.fin;
      [Number(p.nid), p.name, 'Rania', fin, paid, b.why || ''].forEach((v, j) => V.set(vr, j + 1, v));
      [Number(p.nid), p.name, fin, paid].forEach((v, j) => AF.set(vr + 1, j + 1, v)); vr++;
    }
  });
  // the band table under the people, after an empty row, its KPI names in the Name column
  const T = 2 + CASES.length + 2;
  CC.set(T, 2, 'Monthly (1,000 SAR)'); ['KPI', '', 'Target', 'Weight (%)', 5, 4, 3, 2, 1].forEach((h, j) => CC.set(T + 1, 2 + j, h));
  CARD.forEach((k, j) => { CC.set(T + 2 + j, 2, k.name); CC.set(T + 2 + j, 4, Kpi.target(k)); CC.set(T + 2 + j, 5, k.weight); CC.set(T + 2 + j, 6, Kpi.bandText(k, 0) || ''); });
  return Writer2.pack([AF, V, CC], S);
}

(async () => {
  const f = path.join(out, 'Member Care Monthly incentive - Aug 2026.xlsx'); fs.writeFileSync(f, Buffer.from(await book()));
  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', colorScheme: 'light' })).newPage();
  p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.addInitScript(([fx]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = { id: 'u3', name: 'Faisal M.', username: 'faisal.m', role: 'senior' }; }, [fixture]);
  await p.goto('file://' + page0);
  await p.waitForFunction(() => window.__mc && window.__mc.state && window.__mc.state.rosterReady);
  // August as a draft month of the tool: each agent's Final %, amounts, days, base and KPI tuples as the tool has them
  await p.evaluate(rows => {
    const M = window.__mc, Fx = window.__FIX__, H = JSON.parse(JSON.stringify(Fx.history)), A = H['2026-08'];
    for (const f of ['tool', 'auto', 'page', 'daily']) delete A[f];   // kept as saved (as a month from an incentive file): the rows below are the tool's numbers
    for (const x of rows) {
      let r = A.rows.find(z => String(z.id) === String(x.nid));
      if (!r) { r = { id: x.nid, n: x.name, brand: 'Virgin', team: 'CC', adh: 0.96, aht: 150, tardy: 0 }; A.rows.push(r); }
      Object.assign(r, { fin: x.fin, earned: x.earned, earnedCalc: x.calc, ks: x.ks, ka: x.ka, kat: x.ka, absent: 0, kr: 0, worked: x.ka, kpi: x.kpi, kc: 'Member Care Champion' });
      if (x.elig === false) r._el = { ok: false, why: ['under 5 days attended'] };
    }
    M.state.history = H; M.state.finals = {}; M.state.histVer++; M.state.finVer++; M.state.wsMonth = '2026-08';
    M.setWs('results'); M.renderWs();
  }, CASES.map(({ tool: t }, i) => ({ nid: P[i].nid, name: P[i].name, fin: t.fin, ks: t.ks, ka: t.ka, calc: amount(t), earned: t.elig === false ? 0 : amount(t), elig: t.elig, kpi: tuples(t.q) })));
  await p.waitForSelector('#reconCard');
  await p.setInputFiles('#cmpPicker', f);
  await p.waitForSelector('#reconCard .rchips .rchip', { timeout: 20000 }); await p.waitForTimeout(300);
  const chip = (await p.textContent('#reconCard .rchip')).replace(/\s+/g, ' ');
  ok(/Final incentive workbook · Aug 2026/.test(chip), `the file is read as the final incentive workbook of Aug 2026 ("${chip.slice(0, 90)}")`);
  const groups = () => p.$$eval('#reconCard details.rgroup[data-rcg]', L => Object.fromEntries(L.map(d => [d.dataset.rcg, [...d.querySelector('table tbody').rows].map(r => r.textContent.replace(/\s+/g, ' ').trim())])));
  let G = await groups();
  ok(JSON.stringify(Object.keys(G).sort()) === JSON.stringify(['base', 'days', 'fin', 'oldElig']), `the causes: ${Object.keys(G).join(', ')}`);
  const tiles = await p.$$eval('#reconCard .cmptiles .tile', L => L.map(t => t.textContent.replace(/\s+/g, ' ').trim()));
  ok(tiles.some(t => /^lined up ?7 ?0 only in the old · /.test(t)) && tiles.some(t => /^the same ?3/.test(t)) && tiles.some(t => /^different ?4/.test(t)), `tiles: ${tiles.join(' | ')}`);
  ok(G.fin && G.fin.length === 1 && G.fin[0].includes(P[0].name) && G.fin[0].includes('Quality Observations: 93% ranked 5 in the old Excel, 93% ranked 4 in the tool'), `a different Final %, the KPI named: "${(G.fin || [''])[0]}"`);
  ok(G.base && G.base.length === 1 && G.base[0].includes(P[1].name) && /1,200$/.test(G.base[0]), `the workbook's own base, read (not worked out): "${(G.base || [''])[0]}"`);
  ok(G.oldElig && G.oldElig.length === 1 && G.oldElig[0].includes(P[2].name) && G.oldElig[0].includes('Final warning in the month'), `paid nothing by the workbook, with its Comment: "${(G.oldElig || [''])[0]}"`);
  ok(G.days && G.days.length === 1 && G.days[0].includes(P[4].name) && G.days[0].includes('20 of 22') && G.days[0].includes('21 of 22'), `days counted differently: "${(G.days || [''])[0]}"`);
  const all = Object.values(G).flat().join(' ');
  ok(!all.includes(P[5].name) && !all.includes(P[6].name), 'the agent on no paid list (amounts worked out compared) and the one with the slip are the same: no cause');
  const slips = await p.$$eval('#reconCard details.rgroup', L => { const d = L.find(x => /Slips in the final incentive workbook/.test(x.querySelector('summary').textContent)); return d ? [...d.querySelectorAll('li')].map(li => li.textContent.trim()) : []; });
  ok(slips.length === 1 && slips[0] === `${P[6].name}: the Virgin sheet shows a Final % of 93%; the CC sheet works the amount out with 100%`, `the slip, listed apart: ${JSON.stringify(slips)}`);
  const only = await p.$$eval('#reconCard details.cmpmore', L => L.map(d => d.querySelector('summary').textContent.trim()));
  ok(!only.some(t => /Only in the old Excel/.test(t)), `the band table is not read as people (${only.join(' | ') || 'nobody only in the old Excel'})`);
  const pp = await p.$$eval('#reconCard details.rgroup', L => { const d = L.find(x => /person by person/.test(x.querySelector('summary').textContent)); return d ? [...d.querySelectorAll('tbody tr')].map(r => [...r.cells].map(c => c.textContent.trim())) : []; });
  ok(pp.some(r => r[1] === 'Quality Observations' && r[2] === '93% · ranking 5' && r[3] === '93% · ranking 4' && r[4] === '−1 ranking'), 'person by person: the KPI ranked otherwise has its own row');
  await p.screenshot({ path: path.join(out, 'recbook.png'), fullPage: true });

  // ---- the workbook's 0 SR taken as the senior manager's adjustment: the group goes; Undo brings it back, Redo takes it again
  await p.click('#reconCard [data-rcfix="earned|oldElig"]'); await p.waitForTimeout(300);
  const earnedOf = () => p.evaluate(nid => { const M = window.__mc, F2 = M.state.finals['2026-08'], a = F2 && F2.adj ? Object.values(F2.adj) : []; return a.length ? a.map(x => x.earned) : null; }, P[2].nid);
  G = await groups();
  ok(!G.oldElig && JSON.stringify(await earnedOf()) === '[0]', 'Take the old earned SR: 0 SR for that agent, the group gone');
  await p.evaluate(() => window.__mc.undo()); await p.waitForTimeout(300); G = await groups();
  ok(G.oldElig && G.oldElig.length === 1, 'Undo: the agent is back in the group');
  await p.evaluate(() => window.__mc.redo()); await p.waitForTimeout(300); G = await groups();
  ok(!G.oldElig, 'Redo: taken again');

  // ---- the base into the rules: the base group goes
  await p.click('#reconCard [data-rcfix="bases|base"]'); await p.waitForTimeout(400);
  const own = await p.evaluate(pid => { const M = window.__mc, R = M.rulesFor ? M.rulesFor('2026-08') : null, C = R ? R.cards : M.state.cards; return Object.values((C && C.people) || {}).map(x => x.base); });
  G = await groups();
  ok(JSON.stringify(own) === '[1200]' && !G.base, `Use these bases: the agent's own base 1200 in the rules, the group gone (${JSON.stringify(own)})`);
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
