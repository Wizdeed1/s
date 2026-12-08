// The month's figures not typed (made-up people, test/fixture.js; exports, test/exports.cjs; November 2026): a leader on the SPV card
// (Service Level and AHT rank the month's figure) with none typed is ranked on their own AHT from Genesys and has Service Level left
// out; Checks says it (what, for whom), the Month figures box says it, their KPI card says it, Import's "Needed for the workbook"
// says it with a link that opens the KPI results; once the figures are typed, all of it goes and the leader takes the figures.
// Usage: node test/figwarn.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
require(path.join(__dirname, 'fixture.js'));
const [page0, out = path.join(__dirname, 'out-figwarn')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
(async () => {
  const F = globalThis.__FIX__, agents = F.roster.filter(p => p.team !== 'OP').slice(0, 40), L = agents[5];
  const dir = path.join(out, 'exports-11-figwarn'); execFileSync(process.execPath, [path.join(__dirname, 'exports.cjs'), dir, '11']);
  const files = fs.readdirSync(dir).filter(f => /\.csv$/i.test(f) && !/^Book1/.test(f)).map(f => path.join(dir, f));
  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
  const U = { id: 'u9', name: 'Amal A.', username: 'amal.a', role: 'admin' };
  // L leads: on the SPV / leaders card (OP), and in the exports as an agent is
  await p.addInitScript(([fx, u, ln]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true;
    window.__ROSTER__ = window.__FIX__.roster.map(q => (q.name === ln ? { ...q, team: 'OP' } : q)); window.__mcUser = u; }, [fixture, U, L.name]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  const ev = (fn, a) => p.evaluate(fn, a);
  await ev(() => { const S = window.__mc.state, Fx = window.__FIX__; S.history = Object.fromEntries(Object.entries(Fx.history).filter(([k]) => k < '2026-11')); S.finals = {}; S.histVer++; S.finVer++; window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', files);
  await p.waitForFunction(() => { const S = window.__mc.state; return S.ctx && !S.pending.length && S.y === 2026 && S.m === 11 && S.kpi.size > 0; }, null, { timeout: 60000 });
  const Lid = await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, L.name);
  const own = await ev(x => { const K = window.__mc.state.kpi.get(x); const r = K.res.rows.find(z => z.k.id === 'aht'); return { card: K.card.title, aht: r.v, s: r.s || '' }; }, Lid);
  ok(own.card === 'Member Care SPV / Leaders' && own.aht > 0 && !own.s, `${L.name} on the SPV card: AHT is their own from Genesys (${own.aht} s), no month's figure`);

  // Checks
  const note = await ev(() => { const n = (window.__mc.state.notes || []).find(x => x.id === 'kpi:figs'); return n ? { title: n.title, list: n.list, sev: n.sev, go: n.go } : null; });
  ok(note && note.title === 'Month figures not typed: Service Level, AHT' && note.sev === 'warn' && note.go === 'kpi', `Checks: "${note && note.title}"`);
  ok(note && JSON.stringify(note.list) === JSON.stringify([`Service Level: left out for 1 person (${L.name})`, `AHT: 1 person ranked on their own AHT (${L.name})`]), `for whom, and what is used instead: ${JSON.stringify(note && note.list)}`);
  const miss = await ev(() => { const n = (window.__mc.state.notes || []).find(x => x.id === 'kpi:miss'); return n ? n.list : []; });
  ok(!miss.some(t => /^(Service Level|AHT):/.test(t)), `the missing KPI values check leaves the month's figures to their own check (${miss.length} lines)`);

  // Import › Needed for the workbook, with a link to the KPI results
  const need = await ev(() => [...document.querySelectorAll('#needList li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()).find(t => /Month figures/.test(t)) || '');
  ok(need === 'Month figures not typed: Service Level, AHT (1 person ranked without them) Warning Type them', `Needed for the workbook: "${need}"`);
  await p.click('#needList [data-go="kpi"]'); await p.waitForTimeout(300);
  const at = await ev(() => ({ step: window.__mc.state.step, tab: window.__mc.state.tab, box: ((document.querySelector('[data-figgaps]') || {}).textContent || '').replace(/\s+/g, ' ').trim() }));
  ok(at.step === 'review' && at.tab === 'kpi', `Type them opens Review › KPI results (${at.step} › ${at.tab})`);
  ok(at.box === `Not typed yet: Service Level: left out for 1 person (${L.name}) · AHT: 1 person ranked on their own AHT (${L.name}).`, `the Month figures box says it: "${at.box}"`);

  // their KPI card
  await ev(x => window.__mc.openPerson(x), Lid); await p.waitForTimeout(400);
  const hint = await ev(() => ((document.querySelector('[data-figown]') || {}).textContent || '').replace(/\s+/g, ' ').trim());
  ok(hint === "AHT: their own, not the month's figure (none is typed for Nov 2026). Type the month's figures in Review › KPI results.", `their KPI card says it: "${hint}"`);
  await p.screenshot({ path: path.join(out, 'figwarn-card.png') });
  await p.keyboard.press('Escape');

  // the figures typed: nothing to warn, and the leader takes them
  await ev(() => { const M = window.__mc, S = M.state; S.kfig['2026-11'] = { aht: { all: 152 }, sl: { all: 0.86 } }; S.kxVer++; M.refresh(); M.setStep('import'); });
  await p.waitForTimeout(400);
  const after = await ev(x => { const S = window.__mc.state, K = S.kpi.get(x), r = id => K.res.rows.find(z => z.k.id === id); return { note: !!(S.notes || []).find(n => n.id === 'kpi:figs'), aht: [r('aht').v, r('aht').s], sl: [r('sl').v, r('sl').s], need: [...document.querySelectorAll('#needList li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()).find(t => /month's figures|Month figures/.test(t)) || '' }; }, Lid);
  ok(!after.note && after.aht[0] === 152 && after.aht[1] === 'fig' && after.sl[0] === 0.86 && after.sl[1] === 'fig', `the figures typed: no check, the leader takes them · ${JSON.stringify(after)}`);
  ok(after.need === "The month's figures are typed", `Needed for the workbook: "${after.need}"`);
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
