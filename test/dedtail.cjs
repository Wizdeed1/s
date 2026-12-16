// December's deduction (the period 13 Nov – 12 Dec) in the browser, as the WFM analyst, with made-up people: the month before's days
// of the period read from the files dropped in the box, and Tardy over the period's own days (15 December 2026: a December workbook
// had days of the month before empty and Tardy that did not match the sheets; the people and numbers here are made up).
// November 2026 is in the shared history: Omar (Virgin CC) late 12 min on 5 Nov and 5 min on 18 Nov (his November Tardy 17, not in
// November's own deduction box), Rayan (CC) with minutes only to 16 Nov (November saved with a short Schedule), Lina (CC) late 4 min
// on 3 Nov (counted in November's deduction), Hadi (another Virgin team) with only 13 Nov filled.
// 1. Before anything is dropped: Tardy over 13–30 Nov only (Omar 5, not 17); the page says Rayan attended 17–30 Nov with no Sched.
//    and Hadi's 14–30 Nov are not filled though filled for others.
// 2. Dropped: Rayan's sheet of the whole period (2 min on 30 Nov, 5 on 6 Dec; its Tardy column 7), the CC sheet of 1–12 Dec (Omar 3
//    min on 2 Dec), Hadi's team's November and December tabs, two Schedules (13 Nov – 5 Dec and 6–12 Dec: both count) and an
//    Agent Status Timeline of 13 Nov – 12 Dec: the box
//    reads 13–30 Nov from them too; Hadi's November days fill in; Rayan's 17–30 Nov get their minutes (23 Nov: 10 min late, a Diff
//    of 10); Tardy Omar 8 (5 + 3), Rayan 7 (his sheet's column once, not 7 + November's 2), Lina 0; the warnings go; kept as
//    dednext/2026-12 (version 2, with the month before's part). Mona (MG, no sheet anywhere) is listed with every day by the MG rule
//    (Attend Sunday to Thursday, OFF Friday and Saturday), and a correction for her (AL on 2 Dec) counts on top.
//    The corrections boxes (the WFM team's, and the supervisors' after the review) show a day's Now as the deduction counts it, the
//    month before's dropped days too (checkup of 16 December 2026): with Rayan's sheet saying Absent on 24 Nov where November in the
//    tool says Attend, "attend on 24 Nov" is a change to make (ticked), not one already made; applied, the workbook has it.
// 3. Cleared, then the December sheet with a Schedule of 6–12 Dec only: the box says which days the Schedule does not reach; the page
//    lists the days attended with no Sched. (17–30 Nov for Rayan, 1–3 Dec for the December sheet's people); its Timeline stops before
//    10 Dec: that day has its Sched. but no Actual and no Diff (not an Actual of 0), and the box says so; no errors. (Friday and
//    Saturday are everyone's days off here, so they have no shifts either.)
// 4. November in the tool with no days: the page says 13–30 Nov are empty until its sheets are dropped in the box, then not.
// Usage: node test/dedtail.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const Core = require('../js/core.js');
const [page0, out = 'test/shots'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const csv = rows => rows.map(r => r.map(v => (/[",]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(',')).join('\r\n') + '\r\n';
const iso = (m, d) => `2026-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const wd = (m, d) => new Date(Date.UTC(2026, m - 1, d)).getUTCDay(), work = (m, d) => ![5, 6].includes(wd(m, d));   // Friday and Saturday off
const PERIOD = [...Array.from({ length: 18 }, (_, i) => [11, 13 + i]), ...Array.from({ length: 12 }, (_, i) => [12, 1 + i])];
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', colorScheme: 'light', acceptDownloads: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-15T10:00:00'));
  await p.addInitScript(fx => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = { id: 'u2', name: 'Noura B.', username: 'noura.b', role: 'wfm' };
    try { localStorage.setItem('mc-today-toast:u2', '2026-12-15'); } catch (e) { /* none */ } }, fixture);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  const T = await p.evaluate(() => {
    const M = window.__mc, S = M.state, mem = {}, subs = [];
    const snap = path => ({ docs: Object.keys(mem).filter(k => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map(k => ({ id: k.slice(path.length + 1), data: () => mem[k] })) });
    const tell = id => subs.forEach(s => { if (id.startsWith(s.path + '/')) setTimeout(() => s.cb(snap(s.path)), 0); });
    S.db = { doc: id => ({ set: async v => { mem[id] = JSON.parse(JSON.stringify(v)); tell(id); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...v }; tell(id); }, delete: async () => { delete mem[id]; tell(id); }, get: async () => ({ exists: !!mem[id], data: () => mem[id] }) }),
      collection: path => ({ onSnapshot: cb => { subs.push({ path, cb }); setTimeout(() => cb(snap(path)), 0); return () => {}; }, get: async () => snap(path) }) };
    window.__mem = mem;
    const cc = S.roster.filter(x => x.team === 'CC' && x.brand === 'Virgin').slice(0, 3), other = S.roster.filter(x => x.brand === 'Virgin' && x.team && x.team !== 'CC')[0];
    const R = [...cc, other], names = ['Omar Al Demo', 'Rayan Alexample', 'Lina Sampleton', 'Hadi Testman'];
    R.forEach((q, i) => { q.name = names[i]; q.sys = ''; });
    const mg = S.roster.filter(x => x.team === 'CC' && x.brand === 'Virgin')[5]; mg.name = 'Mona Mgtest'; mg.team = 'MG'; mg.sys = '';   // no sheet, no month: the MG rule
    const wf = S.roster.filter(x => x.team === 'CC' && x.brand === 'Virgin')[6]; wf.name = 'Walid Wftest'; wf.team = 'WF'; wf.sys = '';   // the Workforce team: the same rule
    // November's own deduction box counted Lina's 4 minutes of 1–12 Nov, not Omar's 12 (typed on his sheet after it)
    mem['dednext/2026-11'] = { k: '2026-11', dm: '2026-11', att: {}, tard: { [R[2]._id]: 4 }, sch: {}, act: {}, files: [], unmatched: [] };
    const work = d => ![5, 6].includes(new Date(Date.UTC(2026, 10, d)).getUTCDay());
    const d = (f = () => true) => Array.from({ length: 30 }, (_, i) => (!f(i + 1) ? '-' : work(i + 1) ? 'A' : 'O')).join('');
    const mins = (upto = 30, late = {}) => [Array.from({ length: 30 }, (_, i) => (work(i + 1) && i + 1 <= upto ? 480 : '')).join(','), Array.from({ length: 30 }, (_, i) => (work(i + 1) && i + 1 <= upto ? 480 - (late[i + 1] || 0) : '')).join(',')];
    const [os, oa] = mins(30, { 18: 5 }), [rs, ra] = mins(16), [ls, la] = mins(30);
    const rows = [
      { id: String(R[0].nid), n: names[0], brand: 'Virgin', team: 'CC', d: d(), dx: { 5: 12, 18: 5 }, tardy: 17, worked: 22, ds: os, da: oa, ded: 5 },
      { id: String(R[1].nid), n: names[1], brand: 'Virgin', team: 'CC', d: d(), dx: { 30: 2 }, tardy: 2, worked: 22, ds: rs, da: ra, ded: 0 },
      { id: String(R[2].nid), n: names[2], brand: 'Virgin', team: 'CC', d: d(), dx: { 3: 4 }, tardy: 4, worked: 22, ds: ls, da: la, ded: 0 },
      { id: String(R[3].nid), n: names[3], brand: 'Virgin', team: other.team, d: d(x => x === 13), worked: 0 },
    ];
    S.history['2026-11'] = { y: 2026, m: 11, rows, tool: true, at: new Date().toISOString() }; S.histVer++; S.wsMonth = '2026-11';
    S.wfmTab = 'emails'; S.mailSub = 'month'; M.setWs('wfm'); M.renderWs();
    return { pids: R.map(q => q._id), nids: R.map(q => String(q.nid)), names, team: other.team };
  });
  await p.waitForSelector('#dnCard:not([hidden]) .dnlist', { timeout: 15000 }); await p.waitForTimeout(400);
  const card = () => p.evaluate(() => { const c = document.getElementById('dnCard'); return { h: c.querySelector('h2').textContent, li: [...c.querySelectorAll('.dnlist li')].map(li => `${li.className}: ${li.textContent.replace(/\s+/g, ' ').trim()}`), msg: (c.querySelector('.dnmsg') || {}).textContent || '', help: (c.querySelector('#dnHelp') || {}).textContent || '' }; });
  const warns = () => p.evaluate(() => [...document.querySelectorAll('#mailWarns li')].map(li => li.textContent));
  const book = async tag => {
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click('#attBtn')]);
    const f = path.join(out, `dedtail-${tag}-${dl.suggestedFilename()}`); await dl.saveAs(f);
    const X = await Core.readXlsx(fs.readFileSync(f)), A = X.find(t => t.name === 'Attendance Report').rows, D = X.find(t => t.name === 'Monthly Deduction').rows;
    const dates = A[1].filter(v => v instanceof Date).map(v => v.toISOString().slice(0, 10)), H = A[1];
    const ar = n => A.find(r => r && r[0] === n), dr = n => D.find(r => r && r[0] === n);
    return { name: dl.suggestedFilename(), dates, day: (n, k) => { const r = ar(n); return r ? r[3 + dates.indexOf(k)] : undefined; }, cnt: (n, h) => { const r = ar(n); return r ? r[H.indexOf(h)] : undefined; },
      dd: (n, k, j) => { const r = dr(n), i = dates.indexOf(k); return r && i >= 0 ? r[3 + i * 3 + j] : undefined; }, people: A.slice(2).filter(r => r && r[0]).map(r => r[0]) };
  };
  // ---- 1. before anything is dropped
  let C = await card(), W = await warns(), X = await book('before');
  ok(/^The period: 13 Nov – 12 Dec$/.test(C.h) && X.name === 'MC Monthly Deduction - Dec 2026.xlsx' && X.dates.length === 30 && X.dates[0] === '2026-11-13' && X.dates[29] === '2026-12-12', `December's workbook runs ${X.dates[0]} – ${X.dates[29]} (${C.h})`);
  ok(X.cnt('Omar Al Demo', 'Tardy') === 5 && X.cnt('Rayan Alexample', 'Tardy') === 2 && X.cnt('Lina Sampleton', 'Tardy') === 0,
    `Tardy over the period's days only: Omar ${X.cnt('Omar Al Demo', 'Tardy')} (his 5 min of 18 Nov, not November's 17: his 12 of 5 Nov were never in November's box), Rayan ${X.cnt('Rayan Alexample', 'Tardy')}, Lina ${X.cnt('Lina Sampleton', 'Tardy')}`);
  const none = v => v == null || v === '';
  ok(X.dd('Rayan Alexample', '2026-11-16', 0) === 480 && none(X.dd('Rayan Alexample', '2026-11-23', 0)) && none(X.day('Hadi Testman', '2026-11-22')) && X.day('Hadi Testman', '2026-11-13') === 'OFF',
    `from the tool alone: Rayan's minutes stop on 16 Nov, Hadi has only 13 Nov`);
  const noSch = W.find(w => /^No Sched\. on days attended/.test(w)) || '', gap = W.find(w => /not filled for/.test(w)) || '';
  ok(/17–19 Nov, 22–26 Nov, 29–30 Nov/.test(noSch) && /Rayan Alexample/.test(noSch) && !/Omar/.test(noSch) && /Hadi Testman \(.+\) 14–30 Nov/.test(gap),
    `the page says what is missing: "${noSch.slice(0, 110)}…" · "${gap.slice(0, 110)}…"`);
  ok(/^ok: 13–30 Nov From November in the tool$/.test(C.li[0]) && /Every day of 13 Nov – 12 Dec they have is read/.test(C.help), `the box: ${C.li[0]} · "${C.help.slice(-45)}"`);
  // ---- 2. the files dropped in the box
  const head = ['Name', 'National ID', 'Team', 'Dep'];
  const code = (who, m, d) => (!work(m, d) ? 'OFF' : who === 1 && m === 11 && d === 30 ? '2' : who === 1 && m === 12 && d === 6 ? '5' : who === 0 && m === 12 && d === 2 ? '3' : 'Attend');
  const periodF = path.join(out, 'Attendance Report 13 Nov - 12 Dec (made-up).csv');
  fs.writeFileSync(periodF, csv([[...head, ...PERIOD.map(([m, d]) => iso(m, d)), 'Tardy'], [T.names[1], T.nids[1], 'Virgin', 'CC', ...PERIOD.map(([m, d]) => code(1, m, d)), 7]]));
  const decDays = Array.from({ length: 12 }, (_, i) => i + 1), decF = path.join(out, 'CC attendance 1-12 Dec (made-up).csv');
  fs.writeFileSync(decF, csv([[...head, ...decDays.map(d => iso(12, d)), 'Tardy'], ...[0, 2].map(i => [T.names[i], T.nids[i], 'Virgin', 'CC', ...decDays.map(d => code(i, 12, d)), i === 0 ? 3 : 0])]));
  const tNov = path.join(out, `${T.team} - November (made-up).csv`), tDec = path.join(out, `${T.team} - December (made-up).csv`);
  fs.writeFileSync(tNov, csv([[...head, ...Array.from({ length: 30 }, (_, i) => iso(11, i + 1))], [T.names[3], T.nids[3], 'Virgin', T.team, ...Array.from({ length: 30 }, (_, i) => (work(11, i + 1) ? 'Attend' : 'OFF'))]]));
  fs.writeFileSync(tDec, csv([[...head, ...decDays.map(d => iso(12, d))], [T.names[3], T.nids[3], 'Virgin', T.team, ...decDays.map(d => (work(12, d) ? 'Attend' : 'OFF'))]]));
  const dt = (m, d, h, mi) => `${m}/${d}/2026 ${((h + 11) % 12) + 1}:${String(mi).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`, hms = s => `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  const exports = (days, tag, tlTo = () => true) => {
    const sch = [['Agent Name', 'Activity Code Name', 'Start', 'End', 'Length In Minutes']], tl = [['Agent Name', 'Start Time', 'End Time', 'Primary Status', 'Duration', 'Interval Start']];
    for (const n of [T.names[0], T.names[1], T.names[2]]) for (const [m, d] of PERIOD) {
      if (!work(m, d)) continue;
      for (const [c, h0, m0, len] of [['On Queue', 9, 0, 180], ['Break', 12, 0, 30], ['On Queue', 12, 30, 240], ['Meal', 16, 30, 30]]) {
        const end = h0 * 60 + m0 + len;
        if (days(m, d)) sch.push([n, c, dt(m, d, h0, m0), dt(m, d, Math.floor(end / 60), end % 60), len]);
        const late = n === T.names[1] && m === 11 && d === 23 && h0 === 9 ? 10 : 0;   // Rayan 10 minutes late on 23 Nov
        if (tlTo(m, d)) tl.push([n, dt(m, d, h0, m0 + late), '', c === 'On Queue' ? 'On Queue' : c, hms((len - late) * 60), dt(m, 1, 0, 0)]);
      }
    }
    const sF = path.join(out, `Activities - ${tag} (made-up).csv`), tF = path.join(out, `Agent Status Timeline - ${tag} (made-up).csv`); fs.writeFileSync(sF, csv(sch)); fs.writeFileSync(tF, csv(tl));
    return [sF, tF];
  };
  const [s1, t1] = exports((m, d) => m === 11 || d <= 5, '13 Nov - 5 Dec'), [s2] = exports((m, d) => m === 12 && d >= 6, '6-12 Dec part');   // two Schedules, one Timeline
  await p.setInputFiles('#dnPicker', [periodF, decF, tNov, tDec, s1, s2, t1]);
  await p.waitForFunction(() => !window.__mc.state.dnBusy && window.__mc.state.dedNext['2026-12'], null, { timeout: 30000 }); await p.waitForTimeout(500);
  C = await card(); W = await warns(); X = await book('after');
  ok(/^ok: 13–30 Nov From the files dropped here \(2 people's attendance and 3 people's minutes\); November in the tool for the rest$/.test(C.li[0]) && /has no shifts on 13–14 Nov, 20–21 Nov, 27–28 Nov, 4–5 Dec, 11–12 Dec:/.test(C.msg),   // only the Fridays and Saturdays, everyone's days off here
    `the box reads the month before's days from the files too: ${C.li[0]}`);
  ok(X.day('Hadi Testman', '2026-11-20') === 'OFF' && X.day('Hadi Testman', '2026-11-22') === 'Attend' && X.day('Hadi Testman', '2026-11-30') === 'Attend' && X.day('Hadi Testman', '2026-12-03') === 'Attend',
    `Hadi's 14–30 Nov from his team's November tab (22 Nov ${X.day('Hadi Testman', '2026-11-22')}, 20 Nov ${X.day('Hadi Testman', '2026-11-20')}), December's from its December tab`);
  ok(X.dd('Rayan Alexample', '2026-11-23', 0) === 480 && X.dd('Rayan Alexample', '2026-11-23', 1) === 470 && X.dd('Rayan Alexample', '2026-11-23', 2) === 10 && X.dd('Rayan Alexample', '2026-11-30', 0) === 480 && X.dd('Omar Al Demo', '2026-12-08', 0) === 480,
    `Rayan's 17–30 Nov get their minutes from the dropped Schedule and Timeline (23 Nov: Sched. ${X.dd('Rayan Alexample', '2026-11-23', 0)}, Actual ${X.dd('Rayan Alexample', '2026-11-23', 1)}, Diff ${X.dd('Rayan Alexample', '2026-11-23', 2)}); December's too`);
  ok(X.cnt('Omar Al Demo', 'Tardy') === 8 && X.cnt('Rayan Alexample', 'Tardy') === 7 && X.cnt('Lina Sampleton', 'Tardy') === 0 && X.cnt('Hadi Testman', 'Tardy') === 0,
    `Tardy as the sheets count it over 13 Nov – 12 Dec: Omar ${X.cnt('Omar Al Demo', 'Tardy')} (5 + 3), Rayan ${X.cnt('Rayan Alexample', 'Tardy')} (his whole-period sheet's 7 once, not 7 + November's 2), Lina ${X.cnt('Lina Sampleton', 'Tardy')}`);
  ok(!W.some(w => /^No Sched\. on days attended|not filled for/.test(w)), `the warnings about missing days are gone (${W.filter(w => /Sched|filled/.test(w)).length})`);
  // the corrections boxes (the WFM team's, and the supervisors' after the review) show a day's Now as the deduction counts it: the
  // month before's days dropped here too, not the month in the tool, so a correction is never taken for one already made
  const pidOf = n => p.evaluate(n => (window.__mc.state.roster.find(x => x.name === n) || {})._id || '', n);
  const [hadi, rayan] = [await pidOf(T.names[3]), await pidOf(T.names[1])];
  const NOW = await p.evaluate(([a, b]) => {
    const M = window.__mc, U = M.upd().now, S = M.spvUpd().now || (() => 'n/a');
    return { hadi22: U(a, '2026-11', 22), rayan30: U(b, '2026-11', 30), rayan6: U(b, '2026-12', 6), spvHadi22: S(a, '2026-11', 22, 2026, 12), spvRayan30: S(b, '2026-11', 30, 2026, 12) };
  }, [hadi, rayan]);
  ok(NOW.hadi22 === 'Attend' && NOW.rayan30 === 2 && NOW.rayan6 === 5 && NOW.spvHadi22 === 'Attend' && NOW.spvRayan30 === 2,
    `a day's Now in the corrections boxes is the dropped one: Hadi 22 Nov ${NOW.hadi22} (supervisors' box ${NOW.spvHadi22}; November in the tool has none), Rayan 30 Nov ${NOW.rayan30} late minutes (${NOW.spvRayan30}), Rayan 6 Dec ${NOW.rayan6}`);
  // as if Rayan's whole-period sheet had Absent on 24 Nov where November in the tool has Attend: the deduction counts Absent, so
  // "attend on 24 Nov" is a change to make (ticked), not one taken for already made; the sheet's day is put back after
  const tail24 = v => p.evaluate(([b, v]) => { const B = window.__mc.state.dedNext['2026-12'].tail.att[b], was = B[11]; B[11] = v; return was; }, [rayan, v]);
  const was24 = await tail24('Absent'); const tool24 = await p.evaluate(b => (window.__mc.rowsByPid('2026-11').get(b) || {}).d, rayan);
  await p.fill('#wfmUpd [data-updtext]', `${T.names[1]} attend on 24 Nov`); await p.click('#wfmUpd [data-updread]'); await p.waitForTimeout(250);
  const U = await p.evaluate(() => [...document.querySelectorAll('#wfmUpd .updtab tbody tr')].map(tr => ({ t: [...tr.cells].map(c => c.textContent.trim()).filter(Boolean).join(' '), on: !!(tr.querySelector('[data-updon]') || {}).checked })));
  ok(U.length === 1 && U[0].on && /^24 Nov Absent → Attend\b/.test(U[0].t) && !/already so/.test(U[0].t), `"${T.names[1]} attend on 24 Nov", the sheet's Absent (November in the tool: ${String(tool24 || '').charAt(23) === 'A' ? 'Attend' : String(tool24 || '').charAt(23)}): a change to make, ticked (${JSON.stringify(U)})`);
  // applied, it reaches the workbook: 24 Nov Attend, on top of the sheet's Absent (taken back after, so the checks below are as before)
  await p.click('#wfmUpd [data-updapply]'); await p.waitForTimeout(400);
  const fixed24 = (await book('tailfix')).day('Rayan Alexample', '2026-11-24');
  ok(fixed24 === 'Attend', `applied, the correction reaches the workbook: Rayan 24 Nov ${fixed24}`);
  await p.fill('#wfmUpd [data-updtext]', `clear ${T.names[1]} 24 Nov`); await p.click('#wfmUpd [data-updread]'); await p.waitForTimeout(250);
  await p.click('#wfmUpd [data-updapply]'); await p.waitForTimeout(400);
  if (await p.$('#wfmUpd [data-updclear]')) { await p.click('#wfmUpd [data-updclear]'); await p.waitForTimeout(150); }   // applied, the box is empty again
  await tail24(was24);
  const back24 = await p.evaluate(b => { const E = window.__mc.state.attEditsBy['2026-11'], e = E && E.get(b); return e && e.days ? Object.keys(e.days).join(',') : ''; }, rayan);
  ok(!back24.split(',').includes('24'), `taken back: no correction left on 24 Nov (${back24 || 'none'})`);
  // the MG rule (Settings, MG by default): listed every month with no sheet, Attend Sunday to Thursday, OFF Friday and Saturday
  const mgDays = X.dates.map(k => X.day('Mona Mgtest', k)), fs0 = X.dates.filter(k => [5, 6].includes(new Date(k + 'T00:00:00Z').getUTCDay()));
  ok(X.people.includes('Mona Mgtest') && fs0.length === 10 && X.dates.every((k, i) => mgDays[i] === (fs0.includes(k) ? 'OFF' : 'Attend')) && X.cnt('Mona Mgtest', 'Attend') === 20 && X.cnt('Mona Mgtest', 'Tardy') === 0,
    `MG with no sheet: Attend Sunday to Thursday (${X.cnt('Mona Mgtest', 'Attend')} days), OFF Friday and Saturday (${fs0.length}), Tardy ${X.cnt('Mona Mgtest', 'Tardy')}`);
  ok(X.people.includes('Walid Wftest') && X.dates.every((k, i) => X.day('Walid Wftest', k) === mgDays[i]) && X.cnt('Walid Wftest', 'Attend') === 20,
    `the Workforce team (WF, also by default) too: ${X.cnt('Walid Wftest', 'Attend')} days Attend, Friday and Saturday OFF`);
  const kept = await p.evaluate(([r, h]) => { const x = window.__mem['dednext/2026-12']; return x ? { v: x.v, tk: x.tail && x.tail.k, from: x.tail && x.tail.from, tt: x.tail && x.tail.tard[r], ht: x.tard[r], hn: ((x.tail && x.tail.att[h]) || []).length, sn: ((x.tail && x.tail.sch[r]) || []).length } : null; }, [T.pids[1], T.pids[3]]);
  ok(kept && kept.v === 2 && kept.tk === '2026-11' && kept.from === 13 && kept.tt === 2 && kept.ht === 5 && kept.hn === 18 && kept.sn === 18,
    `kept with the shared data (dednext/2026-12, version ${kept && kept.v}): the month before's part ${kept && kept.tk} from the ${kept && kept.from}th (Rayan's Tardy ${kept && kept.tt} there and ${kept && kept.ht} in December; ${kept && kept.hn} days of Hadi's)`);
  await p.evaluate(() => document.getElementById('dnCard').scrollIntoView({ block: 'center' })); await p.screenshot({ path: path.join(out, 'dedtail-after.png') });
  await p.fill('#wfmUpd [data-updtext]', 'Mona Mgtest AL 2 Dec'); await p.click('#wfmUpd [data-updread]'); await p.waitForTimeout(300);
  await p.click('#wfmUpd [data-updapply]'); await p.waitForTimeout(500);
  X = await book('mg');
  ok(X.day('Mona Mgtest', '2026-12-02') === 'AL leave' && X.day('Mona Mgtest', '2026-12-03') === 'Attend' && X.cnt('Mona Mgtest', 'AL leave') === 1, `a correction on top of the MG rule: 2 Dec ${X.day('Mona Mgtest', '2026-12-02')}, 3 Dec ${X.day('Mona Mgtest', '2026-12-03')}`);
  // ---- 3. a Schedule that does not reach the whole period
  await p.click('#dnCard [data-dnclear]'); await p.waitForTimeout(400);
  await p.setInputFiles('#dnPicker', [decF, ...exports((m, d) => m === 12 && d >= 6, '6-12 Dec', (m, d) => !(m === 12 && d >= 10))]);
  await p.waitForFunction(() => !window.__mc.state.dnBusy && window.__mc.state.dedNext['2026-12'], null, { timeout: 30000 }); await p.waitForTimeout(500);
  C = await card(); W = await warns();
  const ns = W.find(w => /^No Sched\. on days attended/.test(w)) || '';
  ok(/The Schedule dropped \(it runs 6 Dec – 10 Dec\) has no shifts on 13 Nov – 5 Dec, 11–12 Dec: those days keep what the tool has/.test(C.msg), `the box says what the Schedule does not reach: "${C.msg.slice(0, 120)}…"`);
  ok(/17–19 Nov, 22–26 Nov, 29 Nov – 3 Dec/.test(ns) && /Omar Al Demo/.test(ns) && /Rayan Alexample/.test(ns), `the page lists the days attended with no Sched.: "${ns.slice(0, 140)}…"`);
  // a Timeline that stops before the Schedule (here before 10 Dec): that day has its Sched. but no Actual and no Diff, not an Actual of 0
  X = await book('short');
  ok(/The Agent Status Timeline dropped \(it runs 15 Nov – 9 Dec\) has nothing on 13–14 Nov, 20–21 Nov, 27–28 Nov, 4–5 Dec, 10–12 Dec: those days have no Actual/.test(C.msg)
    && X.dd('Omar Al Demo', '2026-12-10', 0) === 480 && none(X.dd('Omar Al Demo', '2026-12-10', 1)) && none(X.dd('Omar Al Demo', '2026-12-10', 2)) && X.dd('Omar Al Demo', '2026-12-09', 1) === 480 && X.dd('Omar Al Demo', '2026-12-09', 2) === 0,
    `a day the Timeline does not reach (10 Dec): Sched. ${X.dd('Omar Al Demo', '2026-12-10', 0)}, Actual "${X.dd('Omar Al Demo', '2026-12-10', 1) ?? ''}", no Diff; 9 Dec as usual; the box says so`);
  // ---- 4. November in the tool with no days at all: the box alone gives 13–30 Nov, and the page no longer says they are empty
  await p.click('#dnCard [data-dnclear]'); await p.waitForTimeout(300);
  await p.evaluate(() => { const S = window.__mc.state; S.history['2026-11'] = { ...S.history['2026-11'], rows: [] }; S.histVer++; window.__mc.renderWs(); }); await p.waitForTimeout(300);
  W = await warns();
  ok(W.some(w => /^No attendance in November 2026 yet, so 13–30 Nov are empty/.test(w)), `November with no days: "${(W.find(w => /November 2026/.test(w)) || '').slice(0, 70)}"`);
  await p.setInputFiles('#dnPicker', [periodF, tNov]);
  await p.waitForFunction(() => !window.__mc.state.dnBusy && window.__mc.state.dedNext['2026-12'], null, { timeout: 30000 }); await p.waitForTimeout(500);
  C = await card(); W = await warns();
  ok(!W.some(w => /November 2026/.test(w)) && /^ok: 13–30 Nov From the files dropped here \(2 people's attendance\)$/.test(C.li[0]), `the dropped sheets give 13–30 Nov: ${C.li[0]}; the page says nothing is empty`);
  ok(!errs.length, `no errors ${errs.join('; ')}`);
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})();
