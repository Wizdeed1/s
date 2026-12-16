// The month's figures not typed (made-up people, test/fixture.js; exports, test/exports.cjs; November 2026): a leader on the SPV card
// (Service Level and AHT rank the month's figure) with none typed has both left out, never ranked on their own AHT from Genesys;
// Checks says it (what, for whom), the Month figures box says it, their KPI card says it, Import's "Needed for the workbook" says it
// with a link that opens the KPI results; once the figures are typed, all of it goes and the leader takes the figures. Their Team
// Performance is everyone under them (the people they supervise and the people those supervise). Someone in a team with no
// scorecard is named in Checks.
// Usage: node test/figwarn.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
require(path.join(__dirname, 'fixture.js'));
const [page0, out = path.join(__dirname, 'out-figwarn')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
(async () => {
  const F = globalThis.__FIX__, agents = F.roster.filter(p => p.team !== 'OP').slice(0, 40), L = agents[5], A7 = agents[7], A8 = agents[8], MG = agents[6];
  const idOf = q => 'p' + F.roster.indexOf(q);   // the test roster's ids are 'p' + its row
  const dir = path.join(out, 'exports-11-figwarn'); execFileSync(process.execPath, [path.join(__dirname, 'exports.cjs'), dir, '11']);
  const files = fs.readdirSync(dir).filter(f => /\.csv$/i.test(f) && !/^Book1/.test(f)).map(f => path.join(dir, f));
  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
  const U = { id: 'u9', name: 'Amal A.', username: 'amal.a', role: 'admin' };
  // L leads: on the SPV / leaders card (OP), and in the exports as an agent is
  // A7 reports to L, A8 to A7 (L's team is both); MG is in a team with no scorecard
  await p.addInitScript(([fx, u, ln, a7, a8, mg, lid, a7id]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true;
    window.__ROSTER__ = window.__FIX__.roster.map(q => (q.name === ln ? { ...q, team: 'OP' } : q.name === a7 ? { ...q, spv: lid } : q.name === a8 ? { ...q, spv: a7id } : q.name === mg ? { ...q, team: 'MG' } : q)); window.__mcUser = u; }, [fixture, U, L.name, A7.name, A8.name, MG.name, idOf(L), idOf(A7)]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  const ev = (fn, a) => p.evaluate(fn, a);
  await ev(() => { const S = window.__mc.state, Fx = window.__FIX__; S.history = Object.fromEntries(Object.entries(Fx.history).filter(([k]) => k < '2026-11')); S.finals = {}; S.histVer++; S.finVer++; window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', files);
  await p.waitForFunction(() => { const S = window.__mc.state; return S.ctx && !S.pending.length && S.y === 2026 && S.m === 11 && S.kpi.size > 0; }, null, { timeout: 60000 });
  const Lid = await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, L.name);
  const own = await ev(x => { const S = window.__mc.state, K = S.kpi.get(x), r = K.res.rows.find(z => z.k.id === 'aht'); return { card: K.card.title, aht: r.v, r: r.r, s: r.s || '', genesys: S.model.find(m => m.p._id === x).aht }; }, Lid);
  ok(own.card === 'Member Care SPV / Leaders' && own.genesys > 0 && own.aht == null && own.r == null && !own.s, `${L.name} on the SPV card: AHT left out with no month's figure, not their own from Genesys (${own.genesys} s) · ${JSON.stringify(own)}`);
  const tp = await ev(([x, a, c]) => { const S = window.__mc.state, K = S.kpi.get(x), fin = id => S.kpi.get(id).res.finalPct; return { v: K.res.rows.find(z => z.k.id === 'tperf').v, want: (fin(a) + fin(c)) / 2, direct: fin(a) }; }, [Lid, idOf(A7), idOf(A8)]);
  ok(Math.abs(tp.v - tp.want) < 1e-12 && tp.want !== tp.direct, `Team Performance: everyone under ${L.name} (the person they supervise and the one that person supervises) · ${JSON.stringify(tp)}`);
  const nc = await ev(() => { const n = (window.__mc.state.notes || []).find(x => x.id === 'kpi:nocard'); return n ? { title: n.title, list: n.list, sev: n.sev } : null; });
  ok(nc && nc.title === 'No scorecard for 1 person: no KPI results and no incentive' && nc.sev === 'warn' && JSON.stringify(nc.list) === JSON.stringify([`MG: ${MG.name}`]), `Checks names who has no scorecard: ${JSON.stringify(nc)}`);

  // Checks
  const note = await ev(() => { const n = (window.__mc.state.notes || []).find(x => x.id === 'kpi:figs'); return n ? { title: n.title, list: n.list, sev: n.sev, go: n.go } : null; });
  ok(note && note.title === 'Month figures not found: Service Level, AHT' && note.sev === 'warn' && note.go === 'kpi', `Checks: "${note && note.title}"`);
  ok(note && JSON.stringify(note.list) === JSON.stringify([`Service Level: left out for 1 person (${L.name})`, `AHT: left out for 1 person (${L.name})`]), `for whom: ${JSON.stringify(note && note.list)}`);
  const miss = await ev(() => { const n = (window.__mc.state.notes || []).find(x => x.id === 'kpi:miss'); return n ? n.list : []; });
  ok(!miss.some(t => /^(Service Level|AHT):/.test(t)), `the missing KPI values check leaves the month's figures to their own check (${miss.length} lines)`);

  // Import › Needed for the workbook, with a link to the KPI results
  const need = await ev(() => [...document.querySelectorAll('#needList li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()).find(t => /Month figures/.test(t)) || '');
  ok(need === 'Month figures not found: Service Level, AHT (1 person ranked without them) Warning See them', `Needed for the workbook: "${need}"`);
  await p.click('#needList [data-go="kpi"]'); await p.waitForTimeout(300);
  const at = await ev(() => ({ step: window.__mc.state.step, tab: window.__mc.state.tab, box: ((document.querySelector('[data-figgaps]') || {}).textContent || '').replace(/\s+/g, ' ').trim() }));
  ok(at.step === 'review' && at.tab === 'kpi', `Type them opens Review › KPI results (${at.step} › ${at.tab})`);
  ok(at.box === `Not found in the month's uploads: Service Level: left out for 1 person (${L.name}) · AHT: left out for 1 person (${L.name}).`, `the Month figures box says it: "${at.box}"`);

  // their KPI card
  await ev(x => window.__mc.openPerson(x), Lid); await p.waitForTimeout(400);
  const hint = await ev(() => ((document.querySelector('[data-figmiss]') || {}).textContent || '').replace(/\s+/g, ' ').trim());
  ok(hint === "Service Level, AHT: the month's figure, and Cadence found none in Nov 2026's uploads. It comes from the Daily run or the quality sheet's Month figures table (or type it in Review › KPI results › Month figures); until then the final ranking uses the other KPIs.", `their KPI card says it: "${hint}"`);
  await p.screenshot({ path: path.join(out, 'figwarn-card.png') });
  await p.keyboard.press('Escape');

  // the figures typed: nothing to warn, and the leader takes them
  await ev(() => { const M = window.__mc, S = M.state; S.kfig['2026-11'] = { aht: { all: 152 }, sl: { all: 0.86 } }; S.kxVer++; M.refresh(); M.setStep('import'); });
  await p.waitForTimeout(400);
  const after = await ev(x => { const S = window.__mc.state, K = S.kpi.get(x), r = id => K.res.rows.find(z => z.k.id === id); return { note: !!(S.notes || []).find(n => n.id === 'kpi:figs'), aht: [r('aht').v, r('aht').s], sl: [r('sl').v, r('sl').s], need: [...document.querySelectorAll('#needList li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()).find(t => /month's figures|Month figures/.test(t)) || '' }; }, Lid);
  ok(!after.note && after.aht[0] === 152 && after.aht[1] === 'fig' && after.sl[0] === 0.86 && after.sl[1] === 'fig', `the figures typed: no check, the leader takes them · ${JSON.stringify(after)}`);
  ok(after.need === "The month's figures are in", `Needed for the workbook: "${after.need}"`);
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
