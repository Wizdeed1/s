// Someone left out of every sheet, and an inactive person with no attended day (22 December 2026), on a made-up November 2026
// (made-up people, test/fixture.js; exports, test/exports.cjs):
// 1. An inactive agent still in the Schedule export but with no sign-on, no adherence and no AHT (they left): with Settings › Inactive
//    days limit at 0 they are still left out of the month's reports, the incentive data and the deduction; an inactive agent who did
//    work this month stays.
// 2. An agent ticked "Leave out of every sheet" on their page: out of the month's model, the incentive data, the deduction, the month
//    in the history (its rows, the workbook for higher management), and their export rows are not "not on the roster"; the People
//    table and their page say it; Undo brings them back.
// Usage: node test/sheetout.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
require(path.join(__dirname, 'fixture.js'));
const [page0, out = path.join(__dirname, 'out-sheetout')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
(async () => {
  const F = globalThis.__FIX__, agents = F.roster.filter(p => p.team !== 'OP').slice(0, 40);
  const O = agents.find((p, i) => i > 2 && p.brand === 'Virgin' && p.team === 'CC'), I0 = agents.find((p, i) => i > 4 && p !== O && p.brand === 'Virgin' && p.team === 'CC' && p.status !== 'Inactive'), I1 = agents.find((p, i) => i > 4 && p !== O && p !== I0 && p.brand === 'Virgin' && p.team === 'CC' && p.status !== 'Inactive');
  // November's made-up exports; I0 left: still in the Schedule, nowhere else
  const dir = path.join(out, 'exports-11'); execFileSync(process.execPath, [path.join(__dirname, 'exports.cjs'), dir, '11']);
  const files = fs.readdirSync(dir).filter(f => /\.csv$/i.test(f) && !/^Book1/.test(f)).map(f => path.join(dir, f));
  for (const f of files.filter(x => !/Schedule/.test(x))) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').split('\r\n').filter(l => !l.startsWith(I0.name + ',')).join('\r\n'));
  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
  const U = { id: 'u9', name: 'Amal A.', username: 'amal.a', role: 'admin' };
  await p.addInitScript(([fx, u, ina]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true;
    window.__ROSTER__ = window.__FIX__.roster.map(q => (ina.includes(q.name) ? { ...q, status: 'Inactive' } : q)); window.__mcUser = u; }, [fixture, U, [I0.name, I1.name]]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  const ev = (fn, a) => p.evaluate(fn, a);
  await ev(() => {
    const St = window.__mc.state, mem = {}, subs = [];
    const snap = q => ({ docs: Object.keys(mem).filter(k => k.startsWith(q + '/') && !k.slice(q.length + 1).includes('/')).map(k => ({ id: k.slice(q.length + 1), data: () => mem[k] })) });
    const tell = id => subs.forEach(x => { if (id.startsWith(x.path + '/')) setTimeout(() => x.cb(snap(x.path)), 0); });
    St.db = { local: true, persistent: true, problems: () => [], doc: id => ({ id: id.split('/').pop(), path: id, set: async v => { mem[id] = JSON.parse(JSON.stringify(v)); tell(id); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...v }; tell(id); }, delete: async () => { delete mem[id]; tell(id); }, get: async () => ({ exists: id in mem, data: () => mem[id] }) }),
      collection: q => ({ onSnapshot: cb => { subs.push({ path: q, cb }); setTimeout(() => cb(snap(q)), 0); return () => {}; }, get: async () => snap(q) }) };
    const Fx = window.__FIX__; St.history = Object.fromEntries(Object.entries(Fx.history).filter(([k]) => k < '2026-11')); St.finals = {}; St.histVer++; St.finVer++;
  });
  const id = n => ev(x => window.__mc.state.roster.find(q => q.name === x)._id, n);
  const [Oid, I0id, I1id] = [await id(O.name), await id(I0.name), await id(I1.name)];
  await ev(() => { window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', files);
  await p.waitForFunction(() => { const St = window.__mc.state; return St.ctx && St.model && !St.pending.length && St.y === 2026 && St.m === 11; }, null, { timeout: 60000 });
  // ---- 1. inactive with no attended day: out, even with the Inactive days limit at 0
  await ev(() => { const M = window.__mc; M.state.settings.inactiveMin = 0; M.refresh(); });
  const who = () => ev(([a, b2, c]) => { const M = window.__mc, S = M.state, m = pid => S.byId.get(pid), md = M.incModel(), P = M.dedPeriodPeople(M.dedPeriod(2026, 12)).map(x => x.pid);
    const inc = pid => md.att.some(x => x.pid === pid);
    return { i0: { shown: m(b2) ? m(b2).shown : null, att: m(b2) ? m(b2).attended : null, inc: inc(b2), ded: P.includes(b2) }, i1: { shown: m(c) ? m(c).shown : null, att: m(c) ? m(c).attended : null, inc: inc(c), ded: P.includes(c) },
      o: { model: !!m(a), inc: inc(a), ded: P.includes(a), raw: S.ctx.rawAdh.some(x => x.name === S.roster.find(q => q._id === a).name), notOn: [...S.ctx.checks.adh, ...S.ctx.checks.aht, ...S.ctx.checks.sched].includes(S.roster.find(q => q._id === a).name) } }; }, [Oid, I0id, I1id]);
  let W = await who();
  ok(W.i0.shown === false && W.i0.att === 0 && !W.i0.inc && !W.i0.ded, `${I0.name} (inactive, in the Schedule, no sign-on, no adherence): out of the month's reports, the incentive data and the deduction with the limit at 0 (${JSON.stringify(W.i0)})`);
  ok(W.i1.shown === true && W.i1.att > 0 && W.i1.inc && W.i1.ded, `${I1.name} (inactive, worked this month): stays in them (${JSON.stringify(W.i1)})`);
  ok(W.o.model && W.o.inc && W.o.ded && W.o.raw, `${O.name} is in them before (${JSON.stringify(W.o)})`);
  // ---- 2. leave out of every sheet, on their page
  const M10 = await ev(x => { const M = window.__mc; return { row: M.rowsByPid('2026-09').has(x), rows: M.liveRows('2026-09').length }; }, Oid);
  await ev(x => window.__mc.openPerson(x), Oid); await p.waitForSelector('#personBody details.pedit');
  await ev(() => { const d = document.querySelector('#personBody details.pedit'); d.open = true; });
  await p.click('#personBody [data-pf="out"]'); await p.waitForTimeout(600);
  W = await who();
  ok(!W.o.model && !W.o.inc && !W.o.ded && !W.o.raw && !W.o.notOn, `${O.name}, ticked "Leave out of every sheet": out of the month's model, the incentive data, the deduction; their export rows set aside, not "not on the roster" (${JSON.stringify(W.o)})`);
  const H = await ev(x => { const M = window.__mc, S = M.state; S.incList = { items: [...M.rowsByPid('2026-09').keys()].slice(0, 3).map(pid => ({ pid })).concat([{ pid: x }]), at: '', by: '' };
    const md = M.mciModel('2026-09'), nm = S.roster.find(q => q._id === x).name;
    return { row: M.rowsByPid('2026-09').has(x), rows: M.liveRows('2026-09').length, mci: !!md && [...md.people, ...md.virgin, ...md.friendi].some(q => q.pid === x), att: !!md && md.att.some(a => a.name === nm), out: M.isOutRow({ n: nm }) }; }, Oid);
  ok(M10.row && !H.row && H.rows === M10.rows - 1 && !H.mci && !H.att && H.out, `September in the history (built before): their row left out (${M10.rows} → ${H.rows} rows), not in the workbook for higher management, the incentive list's line for them dropped`);
  const banner = await ev(() => (document.querySelector('#personBody .banner') || {}).textContent || '');
  ok(/^Left out of every sheet/.test(banner), `their page says it: "${banner.slice(0, 70)}…"`);
  await ev(() => { window.__mc.setStep('review'); }); await p.keyboard.press('Escape').catch(() => {});
  await ev(n => { const q = document.getElementById('rq'); q.value = n; q.dispatchEvent(new Event('input', { bubbles: true })); }, O.name); await p.waitForTimeout(300);
  const pill = await ev(x => { const tr = document.querySelector(`#roster tr[data-id="${x}"]`); return tr ? !!tr.querySelector('[aria-label="Left out of every sheet"]') : null; }, Oid);
  ok(pill === true, `the People table marks them (${pill === null ? 'their row is not there' : pill ? 'marked' : 'not marked'})`);
  await ev(() => { const q = document.getElementById('rq'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); });
  await ev(() => window.__mc.undo()); await p.waitForTimeout(600);
  W = await who();
  ok(W.o.model && W.o.inc && W.o.ded && W.o.raw, `Undo: ${O.name} counted again (${JSON.stringify(W.o)})`);
  await p.screenshot({ path: path.join(out, 'sheetout.png') });
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
