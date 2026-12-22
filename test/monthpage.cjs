// Edition 2.0, phase 4: the Month page and the five stages; the deduction email in three stages (Master Document 3.1, 4.3, 4.4).
// 1. The Month page is on the admin's, the WFM roles' and the senior manager's pages (not a supervisor's, the quality team's or an
//    agent's): one lane per role in the order the month is done; the lane of the person looking is open, the others folded and
//    read-only; each step with its due day and where it stands. Rendering it stores nothing.
// 2. The senior manager closes the month in five stages, each one action: A the incentive data for review (the email made from
//    the analysts' file, recorded); B the one-to-ones opened after one dialog (Cancel focused): the deadline filled from the
//    calendar's day 9, kept in cycle/<month>, the "One-to-ones are ready" draft; C the board, Remind the late ones; D Send for VP
//    review, Finalize (its own dialog); E the final result form, the final incentive data and the workbook for higher management
//    (Master Document 6.3) in one zip. Text stays text.
//    The workbook for higher management waits until every employee's data is complete (22 December 2026): the analyst's month and
//    the month the senior manager finalizes have NA typed for every KPI with no value first, as the WFM team types it.
// 3. The deduction email as one card in three stages: For review with the Period coverage line, Corrections (the box), Final after
//    the review deadline; My work says when the final is ready to make.
// Made-up people and exports. Usage: node test/monthpage.cjs page.html exportsDir outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const Core = require('../js/core.js');
const [page0, exp, out = path.join(__dirname, 'out-monthpage')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const unzip = async buf => { const z = await Core.readZip(buf), o = {}; for (const n of z.names()) o[n] = Buffer.from(await z.bytes(n)); return o; };
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', colorScheme: 'light', acceptDownloads: true });
  const open = async (user, clock = '2026-10-20T10:00:00') => {
    const p = await ctx.newPage();
    p.on('pageerror', e => errs.push(`${user.role}: ${e.message}`));
    await p.clock.setFixedTime(new Date(clock));
    await p.addInitScript(([fx, u]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; }, [fixture, user]);
    await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state && window.__mc.state.rosterReady);
    return p;
  };
  // the shared data, in memory (the harness has none of its own): every record the page writes, and dump() for the export's list
  const mem = p => p.evaluate(() => {
    const S = window.__mc.state, mem = {}, subs = [];
    const snap = path => ({ docs: Object.keys(mem).filter(k => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map(k => ({ id: k.slice(path.length + 1), data: () => mem[k] })) });
    const tell = id => subs.forEach(x => { if (id.startsWith(x.path + '/')) setTimeout(() => x.cb(snap(x.path)), 0); });
    S.db = { local: true, persistent: true, problems: () => [], doc: id => ({ id: id.split('/').pop(), path: id, set: async v => { mem[id] = JSON.parse(JSON.stringify(v)); tell(id); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...v }; tell(id); }, delete: async () => { delete mem[id]; tell(id); }, get: async () => ({ exists: !!mem[id], data: () => mem[id] }) }),
      collection: path => ({ onSnapshot: cb => { subs.push({ path, cb }); setTimeout(() => cb(snap(path)), 0); return () => {}; }, get: async () => snap(path) }),
      dump: async () => ({ records: Object.keys(mem).map(path => ({ path, body: mem[path] })), bad: [] }) };
    window.__mem = mem;
  });
  const dl = async (p, fn) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), fn()]); const f = path.join(out, d.suggestedFilename()); await d.saveAs(f); return { name: d.suggestedFilename(), bytes: fs.readFileSync(f) }; };
  const lanes = p => p.evaluate(() => [...document.querySelectorAll('#monBody details[data-lane]')].map(d => ({ id: d.dataset.lane, open: d.open, mine: d.classList.contains('mine'), acts: d.querySelectorAll('[data-mon]').length, steps: d.querySelectorAll('.monstep').length })));
  const stages = p => p.evaluate(() => [...document.querySelectorAll('#monBody .monstage')].map(x => ({ id: x.dataset.stage, st: x.className.replace(/^monstage st-/, ''), steps: [...x.querySelectorAll('.monstep')].map(s => `${s.dataset.step}:${s.className.replace(/^monstep st-/, '')}`) })));

  // ---- the analyst builds September (Build all), then looks at the Month page
  const a = await open({ id: 'u1', name: 'Yousef T.', username: 'yousef.t', role: 'user' });
  await mem(a);
  await a.evaluate(() => { const M = window.__mc, F = window.__FIX__; M.state.history = Object.fromEntries(Object.entries(F.history).filter(([k]) => k !== '2026-09')); M.state.finals = F.finals; M.state.histVer++;
    M.state.incList = { items: M.state.roster.filter(q => q.team === 'CC' && q.status !== 'Inactive').slice(0, 3).map(q => ({ pid: q._id })), at: '', by: '' };   // three people on the incentive list
    M.setWs('build'); });
  await a.setInputFiles('#picker', fs.readdirSync(exp).map(f => path.join(exp, f)));
  await a.waitForFunction(() => !window.__mc.state.pending.length && window.__mc.state.ctx && window.__mc.state.kpi && window.__mc.state.kpi.size > 0, null, { timeout: 40000 });
  // the month's data completed first (22 December 2026: the workbook for higher management waits until it is): NA typed for every KPI
  // with no value, as the WFM team would type it, or drop it in the card's corrections box
  await a.evaluate(() => { const S = window.__mc.state, H = S.khand['2026-09'] = { ...(S.khand['2026-09'] || {}) };
    for (const K of S.kpi.values()) { const miss = new Set(K.res.missing || []); for (const kk of K.card.kpis) if (miss.has(kk.name)) H[K.m.p._id] = { ...(H[K.m.p._id] || {}), [kk.id]: 'NA' }; }
    S.kxVer++; return S.db.doc('khand/2026-09').set(JSON.parse(JSON.stringify(H))); });   // saved as Review › KPI results saves it, for the senior manager's page too
  await a.evaluate(() => window.__mc.setStep('export')); await a.waitForSelector('#buildAll:not([disabled])');
  await a.click('#buildAll'); await a.waitForSelector('#dBuildAll:not([hidden])');
  const baBody = await a.evaluate(() => document.getElementById('baDlgBody').textContent.replace(/\s+/g, ' '));
  const bz = await dl(a, () => a.click('#baGo')); await a.waitForTimeout(1200);
  const bzn = Object.keys(await unzip(bz.bytes)).sort();
  ok(/Member Care Monthly incentive - Sep 2026\.xlsx, the workbook for higher management/.test(baBody) && bzn.includes('Member Care Monthly incentive - Sep 2026.xlsx'), `Build all: the month goes into the history first, then the workbook for higher management is built from it (${bzn.join(', ')})`);
  await a.waitForTimeout(2500);   // the build's own writes land first
  const rec0 = await a.evaluate(async () => (await window.__mc.state.db.dump()).records.map(r => r.path).sort());
  await a.click('#wsSeg [data-ws="month"]'); await a.waitForSelector('#monBody details[data-lane]');
  let L = await lanes(a);
  ok(L.map(x => x.id).join() === 'user,quality,senior,spv,wfm' && L[0].open && L[0].mine && L.slice(1).every(x => !x.open && !x.mine), `the analyst: one lane per role in the order the month is done, theirs open, the others folded (${L.map(x => `${x.id}${x.open ? '*' : ''}`).join(' ')})`);
  ok(await a.evaluate(() => /Done/.test(document.querySelector('#monBody [data-lane="user"] .monstep[data-step="built"]').textContent)) && L.find(x => x.id === 'senior').acts === 0, 'the month built is done in their lane; the senior manager\'s lane is read-only for them (no stage buttons)');
  await a.waitForTimeout(1500);
  const rec1 = await a.evaluate(async () => (await window.__mc.state.db.dump()).records.map(r => r.path).sort());
  ok(rec0.join('|') === rec1.join('|'), `rendering the Month page stores nothing${rec0.join('|') === rec1.join('|') ? '' : ` (new: ${rec1.filter(x => !rec0.includes(x)).join(', ')})`}`);

  // ---- who has the page
  const navOf = async role => { const p = await open({ id: 'n-' + role, name: 'Sam P.', username: 'sam.p', role }); const n = await p.evaluate(() => [...document.querySelectorAll('#wsSeg button[data-ws]')].filter(x => !x.hidden).map(x => x.dataset.ws)); await p.close(); return n; };
  const navs = {}; for (const r of ['admin', 'wfm', 'senior', 'spv', 'quality']) navs[r] = await navOf(r);
  ok(['admin', 'wfm', 'senior'].every(r => navs[r][1] === 'month') && ['spv', 'quality'].every(r => !navs[r].includes('month')), `the Month page, second after the Dashboard, for the admin, the WFM roles and the senior manager; not for a supervisor or the quality team (${Object.entries(navs).map(([r, n]) => `${r}: ${n.join(',')}`).join(' · ')})`);

  // ---- the senior manager: the five stages
  const s = await open({ id: 'u3', name: 'Huda S.', username: 'huda.s', role: 'senior' }); await mem(s);
  await s.evaluate(() => { const M = window.__mc, F = window.__FIX__, S = M.state; S.history = F.history; S.finals = {}; S.histVer++; S.finVer++; S.wsMonth = '2026-09';
    const sp = S.roster.find(p => p._id === 'p0'); if (sp) sp.name = '<b>Rania</b> Example'; S.ver++;
    const map = M.rowsByPid('2026-09'); S.incList = { items: [...map.keys()].filter(pid => (map.get(pid).earned || 0) > 0).slice(0, 4).map(pid => ({ pid })) };   // the people on the incentive list
    M.setWs('month'); });
  await s.waitForSelector('#monBody .monstage');
  L = await lanes(s); let G = await stages(s);
  ok(L[0].id === 'senior' && L[0].open && L[0].mine && G.map(x => x.id).join('') === 'ABCDE' && G[0].st === 'next', `the senior manager's lane first and open, in five stages A to E, A next (${G.map(x => `${x.id}:${x.st}`).join(' ')})`);
  ok(await s.evaluate(() => !document.querySelector('#monBody .monstage b b') && /<b>Rania<\/b> Example/.test(document.querySelector('#monBody [data-stage="C"]').textContent)), 'a supervisor\'s name with markup stays text on the board');
  // A: the incentive data for review
  const ea = await dl(s, () => s.click('#monBody [data-mon="A"]'));
  ok(/incentive Data for review\.eml$/i.test(ea.name) && /MC_all_team_incentive/.test(ea.bytes.toString('latin1')), `A: the review email, with the analysts' file attached (${ea.name})`);
  await s.evaluate(() => window.__mc.setWs('month')); await s.waitForSelector('#monBody .monstage'); G = await stages(s);
  const sentA = await s.evaluate(() => (window.__mc.state.cycles['2026-09'] || {}).sent || {});
  ok(G[0].st === 'done' && /Downloaded/.test(sentA.incReview && sentA.incReview.how), `A is done, recorded as Downloaded (${G.map(x => `${x.id}:${x.st}`).join(' ')})`);
  // B: open the one-to-ones, after one dialog
  const dl0 = await s.inputValue('#monBody [data-mondl]');
  ok(dl0 === '2026-10-09', `B: the deadline filled from the calendar's day 9 (${dl0})`);
  await s.click('#monBody [data-mon="B"]'); await s.waitForSelector('#dMonOpen:not([hidden])'); await s.waitForTimeout(200);
  const dB = await s.evaluate(() => [document.activeElement && document.activeElement.id, document.getElementById('monOpenBody').textContent.replace(/\s+/g, ' ')]);
  ok(dB[0] === 'monOpenCancel' && /own page/.test(dB[1]) && /count down to/.test(dB[1]), `one dialog, Cancel focused: "${dB[1].slice(0, 140)}…"`);
  await s.keyboard.press('Escape'); await s.waitForTimeout(300);
  ok(await s.evaluate(() => !(window.__mc.state.cycles['2026-09'] || {}).deadline), 'Escape: nothing changed');
  await s.click('#monBody [data-mon="B"]'); await s.waitForSelector('#dMonOpen:not([hidden])');
  const eb = await dl(s, () => s.click('#monOpenGo')); await s.waitForTimeout(500);
  const cyc = await s.evaluate(() => window.__mc.state.cycles['2026-09'] || {});
  ok(/One-to-ones/i.test(eb.name) && cyc.deadline === '2026-10-09' && cyc.sent && cyc.sent.ready, `B: the deadline kept in the month's cycle, the "One-to-ones are ready" draft (${eb.name})`);
  // C: remind the late ones
  const ec = await dl(s, () => s.click('#monBody [data-mon="C"]'));
  ok(/\.eml$/.test(ec.name), `C: Remind the late ones makes the reminder (${ec.name})`);
  // D: VP review, then Finalize
  const ed = await dl(s, () => s.click('#monBody [data-mon="D1"]'));
  ok(/Results for review/i.test(ed.name), `D: Send for VP review (${ed.name})`);
  // before Finalize, the month this page has is completed too (NA for every KPI with no value): the workbook for higher management at E
  // waits until everyone's data is complete (22 December 2026)
  const naS = await s.evaluate(() => { const M = window.__mc, S = M.state, md = M.mciModel('2026-09'); if (!md) return -1; const H = S.khand['2026-09'] = { ...(S.khand['2026-09'] || {}) }; let n = 0;
    for (const q of md.people) for (const kk of (md.cards[q.card] || { kpis: [] }).kpis) if (q.vals[kk.id] == null) { H[q.pid] = { ...(H[q.pid] || {}), [kk.id]: 'NA' }; n++; }
    S.kxVer++; return n; });
  ok(naS > 0, `the month completed before Finalize (${naS} values typed NA)`);
  await s.click('#monBody [data-mon="D2"]'); await s.waitForSelector('#dFinal:not([hidden])'); await s.waitForTimeout(200);
  ok(await s.evaluate(() => document.activeElement && document.activeElement.id === 'finalCancel'), 'Finalize asks first, Cancel focused');
  await s.click('#finalGo'); await s.waitForFunction(() => window.__mc.state.finals['2026-09'] && window.__mc.state.finals['2026-09'].status === 'final', null, { timeout: 20000 });
  await s.evaluate(() => window.__mc.setWs('month')); await s.waitForSelector('#monBody [data-mon="E"]:not([disabled])');
  // E: the two final emails in one download
  const ez = await dl(s, () => s.click('#monBody [data-mon="E"]')); await s.waitForTimeout(600);
  const Z = await unzip(ez.bytes), zn = Object.keys(Z).sort();
  const sentE = await s.evaluate(() => (window.__mc.state.cycles['2026-09'] || {}).sent || {});
  const wbn = zn.find(n => n === 'Member Care Monthly incentive - Sep 2026.xlsx');
  ok(/^Sep 2026 - the final emails\.zip$/.test(ez.name) && zn.length === 3 && zn.some(n => /^Final result For Sep\. 2026 Incentive\.eml$/.test(n)) && zn.some(n => /incentive/i.test(n) && /\.eml$/.test(n) && !/Final result/.test(n)) && !!wbn, `E: one zip with the final result form, the final incentive data and the workbook for higher management (${zn.join(', ')})`);
  if (wbn) {   // the workbook (Master Document 6.3): its 15 sheets, the list's Virgin people on the approval form, its FRiENDi people on theirs
    const W = await unzip(Z[wbn]), sheets = [...W['xl/workbook.xml'].toString().matchAll(/<sheet name="([^"]+)"/g)].map(x => x[1]);
    const L = await s.evaluate(() => { const m = window.__mc.mciModel('2026-09'); return { v: m.virgin.map(p => p.name), f: m.friendi.map(p => p.name) }; });
    const x = n => n.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), af = W['xl/worksheets/sheet1.xml'].toString(), fr = W['xl/worksheets/sheet3.xml'].toString();
    ok(sheets.length === 15 && sheets[0] === 'Approval Forms' && sheets[1] === 'Virgin' && L.v.length + L.f.length === 4 && L.v.every(n => af.includes(x(n))) && L.f.every(n => fr.includes(x(n))), `the workbook: ${sheets.length} sheets, the list's ${L.v.length} Virgin people on the approval form, ${L.f.length} on FRiENDi`);
  }
  ok(sentE.final && sentE.incFinal, 'both are recorded as made');
  await s.evaluate(() => window.__mc.setWs('month')); await s.waitForSelector('#monBody .monstage'); G = await stages(s);
  ok(G.find(x => x.id === 'E').st === 'done' && G.find(x => x.id === 'D').st === 'done', `D and E are done (${G.map(x => `${x.id}:${x.st}`).join(' ')})`);
  await s.screenshot({ path: path.join(out, 'month-senior.png'), fullPage: true });

  // ---- the deduction email in three stages, as the WFM manager (October's email: 13 Sep – 12 Oct, its final due 15 Oct)
  const m = await open({ id: 'u2', name: 'Noura B.', username: 'noura.b', role: 'wfm' }, '2026-10-14T10:00:00'); await mem(m);
  await m.evaluate(() => { const M = window.__mc, F = window.__FIX__, S = M.state; S.history = F.history; S.finals = {}; S.histVer++; S.finVer++; S.wfmTab = 'emails'; S.mailSub = 'month'; M.setWs('wfm'); M.renderWs(); });
  await m.waitForSelector('#dedStages:not([hidden]) [data-dedst]', { timeout: 20000 });
  const D1 = await m.evaluate(() => ({ items: [...document.querySelectorAll('#dedStages [data-dedst]')].map(b => b.textContent.replace(/\s+/g, ' ').trim()), cur: document.querySelector('#dedStages li.cur [data-dedst]').dataset.dedst, cov: document.querySelector('#dedStages .dscov').textContent.replace(/\s+/g, ' ') }));
  ok(D1.items.length === 3 && /^1 ?For review/i.test(D1.items[0]) && /^2 ?Corrections/i.test(D1.items[1]) && /^3 ?Final/i.test(D1.items[2]) && D1.cur === '1' && /^Period coverage · /.test(D1.cov), `three stages, For review first, with the Period coverage line: "${D1.cov.slice(0, 120)}…"`);
  ok(/Opens after the review deadline, Thu 15 Oct/i.test(D1.items[2]), `Final opens after the review deadline: "${D1.items[2]}"`);
  await m.click('#dedStages [data-dedst="2"]'); await m.waitForTimeout(300);
  ok(await m.evaluate(() => document.activeElement && document.activeElement.matches('#wfmUpd [data-updtext]')), 'Corrections: the box, ready to type');
  await m.click('#dedStages [data-dedst="3"]'); await m.waitForTimeout(400);
  ok(await m.evaluate(() => window.__mc.state.mailStage === 'final' && document.querySelector('#mStage [data-f="final"]').getAttribute('aria-pressed') === 'true'), 'Final: the same email on its final stage');
  await m.click('#dedStages [data-dedst="1"]'); await m.waitForTimeout(400);
  await dl(m, () => m.click('#emlBtn')); await m.waitForTimeout(400);
  ok(await m.evaluate(() => /Done/.test(document.querySelector('#dedStages [data-dedst="1"]').textContent)), 'the review draft made: For review is done');
  await m.evaluate(() => window.__mc.setWs('dash')); await m.waitForSelector('.mywork .mwlist > li'); await m.waitForTimeout(300);
  const mwOf = p => p.evaluate(() => [...document.querySelectorAll('.mywork .mwlist > li')].map(li => `${li.querySelector('.mwchip') ? li.querySelector('.mwchip').textContent.trim() + ' ' : ''}${li.querySelector('.tli b').textContent}`));
  let mw = await mwOf(m);
  ok(mw.some(t => /Deduction email: the review deadline is Thu 15 Oct · Sep 2026$/.test(t)) && !mw.some(t => /Deduction email for review ready/.test(t)), `My work, once the review is made: the review deadline (${mw.filter(t => /eduction/.test(t)).join(' | ')})`);
  await m.close();
  const m2 = await open({ id: 'u2', name: 'Noura B.', username: 'noura.b', role: 'wfm' }, '2026-10-17T10:00:00'); await mem(m2);
  await m2.evaluate(() => { const M = window.__mc, F = window.__FIX__, S = M.state; S.history = F.history; S.finals = {}; S.histVer++; S.finVer++; localStorage.setItem('mc-dedstage:2026-10', 'final'); M.setWs('dash'); });
  await m2.waitForSelector('.mywork .mwlist > li'); await m2.waitForTimeout(300);
  mw = await mwOf(m2);
  ok(mw.some(t => /^Late .*Final deduction and absences email · Sep 2026$/.test(t)) && !mw.some(t => /review deadline/.test(t)), `after the review deadline, the final's own close step, late (${mw.filter(t => /eduction/.test(t)).join(' | ')})`);
  ok(!errs.length, errs.length ? `page errors: ${errs.join(' | ')}` : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
