// Adherence from the fingerprint report for Tele Sales and the Digital Experience champions (no Genesys calls: their manager counts
// it from the punches), on a made-up November 2026 (made-up people, test/fixture.js; exports, test/exports.cjs; made-up punch times):
// a day's adherence is its first punch to its last against 8 hours (never over 100%); a punch alone, or a day under the NA cut-off
// (50%), is NA and not counted; the days under 95% are the scorecard's "Adherence (days under 95%)". A supervisor's exception counts
// its minutes as worked, a day corrected to a leave is not counted. On these teams the fingerprint report comes before Genesys; a CC
// agent is not touched. The KPI card says where the days come from (or why they are missing), the person page shows the strip, and
// the month's rows keep the days for the saved months; the incentive data workbook's adherence tabs stay Genesys's.
// Usage: node test/fpadh.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const Writer2 = require(path.join(__dirname, '..', 'js', 'writer2.js'));
require(path.join(__dirname, 'fixture.js'));
const [page0, out = path.join(__dirname, 'out-fpadh')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
(async () => {
  const F = globalThis.__FIX__, A = F.roster.filter(p => p.team !== 'OP'), agents = A.slice(0, 40);
  // T1, T2 and D1 are not in the made-up Genesys exports (they cover the first 40 agents); G1 is, and moves to Tele Sales; C1 stays CC
  const T1 = A[50], T2 = A[51], D1 = A[52], G1 = agents[5], C1 = agents[6], CT1 = F.roster.find(p => p.team === 'CT');   // CT1: the CT team, no Genesys adherence
  const dir = path.join(out, 'exports-11-fpadh'); execFileSync(process.execPath, [path.join(__dirname, 'exports.cjs'), dir, '11']);
  const files = fs.readdirSync(dir).filter(f => /\.csv$/i.test(f) && !/^Book1/.test(f)).map(f => path.join(dir, f));
  // the fingerprint report as the MCFP logs write it (every cell text, the dates month first)
  const punches = [
    [T1, 1, '8:02:11 AM'], [T1, 1, '4:05:47 PM'],   // 8 h 03: 100%
    [T1, 2, '8:10:12 AM'], [T1, 2, '3:40:12 PM'],   // 7 h 30: 93.75%, under
    [T1, 3, '8:00:52 AM'], [T1, 3, '4:01:37 PM'],   // 100%
    [T1, 4, '8:32:58 AM'], [T1, 4, '3:56:58 PM'],   // 7 h 24: 92.5%, under (98.75% with a 30-minute exception)
    [T1, 5, '8:05:00 AM'], [T1, 5, '12:01:00 PM'],  // 3 h 56: 49.2%, under the cut-off: NA
    [T1, 8, '4:04:33 PM'],                          // a punch alone: NA
    [T1, 9, '7:57:53 AM'], [T1, 9, '12:26:03 PM'], [T1, 9, '1:01:19 PM'], [T1, 9, '4:02:51 PM'],   // a break punched: first to last, 100%
    [T1, 10, '8:19:41 AM'], [T1, 10, '3:31:41 PM'], // 7 h 12: 90%, under (not counted once corrected to AL)
    [D1, 2, '9:00:00 AM'], [D1, 2, '5:12:20 PM'], [D1, 3, '9:15:00 AM'], [D1, 3, '4:30:00 PM'],   // 100%, then 7 h 15: 90.6%
    [G1, 2, '8:00:00 AM'], [G1, 2, '4:10:00 PM'],   // in Genesys too: the fingerprint report counts for Tele Sales
    [C1, 2, '8:00:00 AM'], [C1, 2, '1:00:00 PM'],   // CC: Genesys's, whatever the punches
  ];
  const WS = new Writer2.Styles(), FS = new Writer2.Sheet('MCFPLogs01112026_30112026');
  [['Name', 'No.', 'Date/Time', 'Location ID'], ...punches.map(([q, d, t], i) => [q.name, String(700 + i), `11/${d}/2026 ${t}`, '3'])].forEach((r, i) => r.forEach((v, j) => FS.set(i + 1, j + 1, v)));
  const fp = path.join(out, 'MCFPLogs01112026_30112026.xlsx'); fs.writeFileSync(fp, Buffer.from(await Writer2.pack([FS], WS)));
  // T2 is on the Tele Sales supervisor's attendance sheet (Fri and Sat off) and has no punch in the report
  const AS = new Writer2.Styles(), dSt = AS.get({ numFmt: 'dd\\-mmm' }), AT = new Writer2.Sheet('Attendance Report Template'), ND = 30;
  ['ID', 'Name', 'Team', 'Dep'].forEach((h, j) => AT.set(1, j + 1, h)); for (let d = 1; d <= ND; d++) AT.set(1, 4 + d, new Date(Date.UTC(2026, 10, d)), dSt);
  [String(T2.nid), T2.name, T2.brand, 'TS'].forEach((v, j) => AT.set(2, j + 1, v));
  for (let d = 1; d <= ND; d++) AT.set(2, 4 + d, [5, 6].includes(new Date(Date.UTC(2026, 10, d)).getUTCDay()) ? 'OFF' : 'Attend');
  [String(CT1.nid), CT1.name, CT1.brand, 'CT'].forEach((v, j) => AT.set(3, j + 1, v));   // and a CT agent, on the same sheet
  for (let d = 1; d <= ND; d++) AT.set(3, 4 + d, [5, 6].includes(new Date(Date.UTC(2026, 10, d)).getUTCDay()) ? 'OFF' : 'Attend');
  const sheetPath = path.join(out, 'Attendance TS Report Template Nov 2026.xlsx'); fs.writeFileSync(sheetPath, Buffer.from(await Writer2.pack([AT], AS)));

  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
  const U = { id: 'u9', name: 'Amal A.', username: 'amal.a', role: 'admin' };
  await p.addInitScript(([fx, u, ts, de]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true;
    window.__ROSTER__ = window.__FIX__.roster.map(q => (ts.includes(q.name) ? { ...q, team: 'TS' } : de.includes(q.name) ? { ...q, team: 'DE' } : q)); window.__mcUser = u; }, [fixture, U, [T1.name, T2.name, G1.name], [D1.name]]);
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
  const idOf = n => ev(x => window.__mc.state.roster.find(q => q.name === x)._id, n);
  const [t1, t2, d1, g1, c1] = [await idOf(T1.name), await idOf(T2.name), await idOf(D1.name), await idOf(G1.name), await idOf(C1.name)];
  await ev(() => { window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', files);
  await p.waitForFunction(() => { const St = window.__mc.state; return St.ctx && !St.pending.length && St.y === 2026 && St.m === 11; }, null, { timeout: 60000 });
  // before the report: Tele Sales has no days under the target, and the card says where they come from
  const before = await ev(x => { const K = window.__mc.state.kpi.get(x), r = K && K.res.rows.find(z => z.k.id === 'adhd'); return K ? { v: r ? r.v : 'none', card: K.card.title } : null; }, g1);
  ok(before && before.card === 'Tele Sales Champion', `${G1.name} moved to Tele Sales has the Tele Sales card (${JSON.stringify(before)})`);

  await p.setInputFiles('#picker', [fp, sheetPath]);
  await p.waitForFunction(x => { const St = window.__mc.state, a = St.attRes && St.attRes.byPerson.get(x); return !St.pending.length && a && (a.srcs || []).includes('Fingerprint'); }, t1, { timeout: 30000 });
  const f1 = await ev(x => window.__mc.fpAdh(x, 2026, 11), t1);
  ok(f1 && f1.counted === 6 && f1.under === 3 && JSON.stringify(f1.low) === JSON.stringify([[2, 0.9375], [4, 0.925], [10, 0.9]]),
    `${T1.name} (Tele Sales): 6 days counted, 3 under 95% (the 2nd 93.75%, the 4th 92.5%, the 10th 90%) · ${JSON.stringify(f1 && { counted: f1.counted, under: f1.under, low: f1.low })}`);
  ok(f1 && f1.days[0] === 1 && f1.days[2] === 1 && f1.days[8] === 1, `a day of 8 hours or more is 100%, a break punched between changes nothing (the 9th) · ${f1 && [f1.days[0], f1.days[2], f1.days[8]]}`);
  ok(f1 && f1.days[4] != null && f1.days[4] < 0.5 && f1.days[7] === 0 && f1.days[6] == null, `3 h 56 (the 5th) and a punch alone (the 8th) are under the cut-off, NA; the 7th has no punch · ${f1 && [f1.days[4], f1.days[7], f1.days[6]]}`);
  const k1 = await ev(x => { const K = window.__mc.state.kpi.get(x), r = K.res.rows.find(z => z.k.id === 'adhd'); return { v: r.v, r: r.r, fin: K.res.finalRank != null }; }, t1);
  ok(k1.v === 3 && k1.r === 4 && k1.fin, `the Tele Sales card's "Adherence (days under 95%)": 3 days ranks 4 (3 to 4), and the final ranking takes it · ${JSON.stringify(k1)}`);
  // the person page: the KPI card's line, the strip
  await ev(x => window.__mc.openPerson(x), t1);
  await p.waitForSelector('[data-fpadh]', { timeout: 15000 });
  const line = (await p.textContent('[data-fpadh]')).replace(/\s+/g, ' ');
  ok(line === 'Adherence from the fingerprint report: 6 days counted, 3 under 95% (2 Nov 93.8%, 4 Nov 92.5%, 10 Nov 90.0%). Each day is its first punch to its last, against 8 hours; 2 days under 50% (a punch alone, or a few hours) are NA. An exception on the day counts as worked.', `the KPI card says where the days come from: "${line}"`);
  const strip = await ev(() => { const S = document.querySelector('[data-fpstrip]'); if (!S) return null; const c = [...S.children]; return { n: c.length, cls: [1, 2, 5, 7, 8].map(d => c[d - 1].className), t8: c[7].title, t2: c[1].title, b2: c[1].querySelector('b').textContent }; });
  ok(strip && strip.n === 30 && JSON.stringify(strip.cls) === JSON.stringify(['ok', 'low', 'na', 'na', 'na']) && /a punch alone/.test(strip.t8) && /08:10 to 15:40, 93\.75%/.test(strip.t2) && strip.b2 === '93.75',
    `the person page's Daily adherence: the fingerprint strip (100, 93.75 under, NA, no punch, a punch alone) · ${JSON.stringify(strip)}`);
  const minis = await ev(() => { const S = document.querySelector('[data-fpstrip]'), D = S && S.closest('aside, .drawer, section').parentElement, M = D && D.querySelector('.minis'); return M ? M.textContent.replace(/\s+/g, ' ').trim() : null; });
  ok(minis && /^96\.04% ?Adherence Avr\. \(fingerprint\) ?6 ?Days counted/.test(minis), `its tiles: the average of the 6 days counted, 96.04% (fingerprint) · "${minis && minis.slice(0, 60)}"`);
  await p.screenshot({ path: path.join(out, 'fpadh-person.png'), fullPage: false });
  await p.keyboard.press('Escape');
  // the supervisor's corrections: an exception of 30 minutes on the 4th, AL on the 10th
  await ev(x => window.__mc.state.db.doc(`att/2026-11/edits/${x}`).set({ n: 'x', days: { 4: { x: 1, exc: 30, why: 'PC loading' }, 10: { v: 'AL' } } }), t1);
  await p.waitForFunction(x => { const K = window.__mc.state.kpi.get(x), r = K && K.res.rows.find(z => z.k.id === 'adhd'); return r && r.v === 1; }, t1, { timeout: 15000 }).catch(() => {});
  const f2 = await ev(x => { const f = window.__mc.fpAdh(x, 2026, 11), K = window.__mc.state.kpi.get(x), r = K.res.rows.find(z => z.k.id === 'adhd'); return { counted: f.counted, under: f.under, d4: f.days[3], d10: f.days[9], v: r.v, r: r.r }; }, t1);
  ok(f2.counted === 5 && f2.under === 1 && f2.d4 === 0.9875 && f2.d10 == null && f2.v === 1 && f2.r === 5,
    `with the corrections: the 4th's 30 minutes count as worked (98.75%), the 10th is AL and not counted; 1 day under ranks 5 · ${JSON.stringify(f2)}`);
  // nobody's punches for T2: the card says why the KPI is missing
  await ev(x => window.__mc.openPerson(x), t2);
  await p.waitForSelector('[data-fpmiss]', { timeout: 15000 });
  const miss = (await p.textContent('[data-fpmiss]')).replace(/\s+/g, ' ');
  ok(miss.startsWith('Adherence (days under 95%): Tele Sales and Digital Experience count it from the fingerprint report, and Nov 2026\'s report has no punch for them.'), `${T2.name} (Tele Sales, no punch): "${miss.slice(0, 160)}…"`);
  await p.keyboard.press('Escape');
  // Digital Experience; Tele Sales in Genesys too; CC untouched
  const o = await ev(([d, g, c]) => { const St = window.__mc.state, row = x => { const K = St.kpi.get(x), r = K && K.res.rows.find(z => z.k.id === 'adhd'); return r ? { v: r.v, r: r.r } : null; }, m = St.byId.get(g);
    return { d: row(d), dcard: St.kpi.get(d).card.title, g: row(g), gfp: window.__mc.fpAdh(g, 2026, 11), gGen: m && m.adh ? m.adh.filter(v => v != null && v < St.settings.target).length : null, c: window.__mc.fpAdh(c, 2026, 11) }; }, [d1, g1, c1]);
  ok(o.dcard === 'Member Care Digital Experience Champion' && o.d && o.d.v === 1 && o.d.r === 5, `${D1.name} (Digital Experience): 2 days counted, 1 under (7 h 15) ranks 5 · ${JSON.stringify(o.d)}`);
  ok(o.gfp && o.gfp.counted === 1 && o.g && o.g.v === 0 && o.gGen != null, `${G1.name} (Tele Sales, in Genesys too): the fingerprint report's days count (0 under), not Genesys's (${o.gGen}) · ${JSON.stringify(o.g)}`);
  ok(o.c === null, `${C1.name} (CC): no fingerprint adherence, whatever the punches`);
  // the CT team has no Genesys adherence (100% in the incentive file's Adherence tab): no day under the target, as the October workbook
  const ct = await ev(n => { const St = window.__mc.state, q = St.roster.find(z => z.name === n), K = q && St.kpi.get(q._id), r = K && K.res.rows.find(z => z.k.id === 'adhd'); return K ? { card: K.card.title, v: r ? r.v : 'none', r: r ? r.r : null } : null; }, CT1.name);
  ok(ct && ct.card === 'Member Care Complaint Team Champion' && ct.v === 0 && ct.r === 5, `${CT1.name} (CT, no Genesys adherence): "Adherence (days under 95%)" is 0 days, ranking 5 · ${JSON.stringify(ct)}`);
  // the month's rows (as they are saved) keep the days; the incentive data workbook's adherence tabs stay Genesys's. The row's KPI is
  // drawn after the KPI card it follows: read once it has the 1 day under (up to 15 s), as a busy machine can be later than the card
  await p.waitForFunction(x => {
    const H = window.__mc.histAll().find(h => h.key === '2026-11'), St = window.__mc.state, n = (St.roster.find(q => q._id === x) || {}).name;
    const z = H && H.rec.rows.find(y => y.n === n), t = z && (z.kpi || []).find(u => /days under/.test(u[0])); return !!t && t[3] === '1';
  }, t1, { timeout: 15000 }).catch(e => { if (!(e && e.name === 'TimeoutError')) throw e; });
  const rows = await ev(([a, d]) => { const H = window.__mc.histAll().find(x => x.key === '2026-11'), St = window.__mc.state, nm = x => St.roster.find(q => q._id === x).name;
    const r = n => { const z = H && H.rec.rows.find(y => y.n === n); return z ? { adhUnder: z.adhUnder, adhDays: z.adhDays, afp: z.afp, ad: z.ad || null, kpi: (z.kpi || []).find(t => /days under/.test(t[0])) } : null; };
    return { t1: r(nm(a)), d1: r(nm(d)) }; }, [t1, d1]);
  ok(rows.t1 && rows.t1.adhUnder === 1 && rows.t1.adhDays === 5 && rows.t1.afp === 1 && rows.t1.ad === null && rows.t1.kpi && rows.t1.kpi[3] === '1' && rows.t1.kpi[4] === 5,
    `the month's row keeps 1 day under of 5 counted from the fingerprint report (no Genesys daily adherence), and the KPI as ranked · ${JSON.stringify(rows.t1)}`);
  ok(rows.d1 && rows.d1.adhUnder === 1 && rows.d1.afp === 1, `and ${D1.name}'s · ${JSON.stringify(rows.d1)}`);
  const det = await ev(x => { const St = window.__mc.state, nm = St.roster.find(q => q._id === x).name; return { n: St.incModelCache ? St.incModelCache.det.filter(r => r.name === nm).length : -1 }; }, t1);
  ok(det.n === 0, `the incentive data workbook's Adherence -In Detail has no fingerprint rows (${det.n})`);
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
