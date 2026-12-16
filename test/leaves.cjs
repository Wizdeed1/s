// Annual leave in the page: the schedule's annual leave kept by month as Build counts December (and the January days the same
// export holds), the WFM team's Leaves tab (a balance typed on a person's row, Undo and Redo, a wrong number refused, HR's balances
// pasted, a new joiner counted from 0, the filters and the search), the profile an agent's page gets from the WFM team, and the
// agent's Annual leave card (English and Arabic, counted on the day it is opened).
// Made-up people (test/fixture.js); the December 2026 schedule and status timeline are made up here, today is 6 December 2026.
// Usage: node test/leaves.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const [page0, out = path.join(__dirname, 'out-leaves')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const near = (a, b) => typeof a === 'number' && Math.abs(a - b) < 0.006;
const csv = rows => rows.map(r => r.map(v => (/[",]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(',')).join('\r\n') + '\r\n';
const dt = (m, d, h, mi, y = 2026) => `${m}/${d}/${y}${h == null ? '' : ` ${((h + 11) % 12) + 1}:${String(mi).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`}`;
const work = d => ![5, 6].includes(new Date(Date.UTC(2026, 11, d)).getUTCDay());   // Friday and Saturday off
/** December's Schedule (and 3 January) and the status timeline of 1 to 3 December, for three people of the roster */
function exportsFor(A) {
  const [a1, a2, a3] = A, sch = [['Agent Name', 'Activity Code Name', 'Start', 'End', 'Length In Minutes']], tl = [['Agent Name', 'Start Time', 'End Time', 'Primary Status', 'Duration', 'Interval Start']];
  const leave = { [a1]: [2, 3, 20, 21, 22], [a2]: [], [a3]: [] };
  for (const n of A) for (let d = 1; d <= 31; d++) {
    if (!work(d)) continue;
    if (leave[n].includes(d)) { sch.push([n, 'Annual Leave', dt(12, d), '', 480]); continue; }
    if (n === a2 && d === 10) { sch.push([n, 'Annual Leave', dt(12, d, 9, 0), dt(12, d, 17, 0), 480]); continue; }   // a leave with times
    if (n === a3 && d === 2) { sch.push([n, 'Sick Leave', dt(12, d), '', 480]); continue; }                          // not annual leave
    sch.push([n, 'On Queue', dt(12, d, 9, 0), dt(12, d, 16, 0), 420]);
    if (d <= 3) tl.push([n, dt(12, d, 9, 2), '', 'On Queue', '06:55:00', dt(12, 1, 0, 0)]);
  }
  sch.push([a1, 'Annual Leave', dt(1, 3, null, null, 2027), '', 480]);   // planned leave in the next month, in the same export
  const dir = path.join(out, 'exports'); fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'Schedule activities.csv'), csv(sch)); fs.writeFileSync(path.join(dir, 'Agent Status Timeline Details.csv'), csv(tl));
  return ['Schedule activities.csv', 'Agent Status Timeline Details.csv'].map(f => path.join(dir, f));
}
(async () => {
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-06T10:00:00'));
  const U = { id: 'u9', name: 'Amal A.', username: 'amal.a', role: 'admin' };
  await p.addInitScript(([fx, u]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; }, [fixture, U]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  const ev = (fn, a) => p.evaluate(fn, a);
  // the shared data, in memory; no saved months, so the leave days come from this December only
  await ev(() => {
    const S = window.__mc.state, mem = window.__mem = {}, subs = [];
    const snap = path => ({ docs: Object.keys(mem).filter(k => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map(k => ({ id: k.slice(path.length + 1), data: () => mem[k] })) });
    const tell = id => subs.forEach(x => { if (id.startsWith(x.path + '/')) setTimeout(() => x.cb(snap(x.path)), 0); });
    S.db = { local: true, persistent: true, problems: () => [], doc: id => ({ id: id.split('/').pop(), path: id, set: async v => { mem[id] = JSON.parse(JSON.stringify(v)); tell(id); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...v }; tell(id); }, delete: async () => { delete mem[id]; tell(id); }, get: async () => ({ exists: !!mem[id], data: () => mem[id] }) }),
      collection: path => ({ onSnapshot: cb => { subs.push({ path, cb }); setTimeout(() => cb(snap(path)), 0); return () => {}; }, get: async () => snap(path) }) };
    S.history = {}; S.finals = {}; S.histVer++; S.finVer++;
    S.lvGot = 3;   // the balances and the schedule's leave are in (the harness does not watch the shared data)
  });
  // three people of the roster (Virgin, FRiENDi, FRiENDi Pay) on the exports, two more Virgin people for the joining days
  const P = await ev(() => {
    const S = window.__mc.state, R = S.roster.filter(x => x.team !== 'OP' && x.status === 'Active' && x.name);
    const pick = (re, not = []) => R.find(x => re.test(x.brand) && !not.includes(x._id));
    const a1 = pick(/^virgin/i), a2 = pick(/^friendi$/i), a3 = pick(/pay/i), a4 = pick(/^virgin/i, [a1._id]), a5 = pick(/^virgin/i, [a1._id, a4._id]);
    a1.joined = '2023-02-01'; a4.joined = '2021-12-20'; a5.joined = '2026-12-03'; S.ver++;
    return [a1, a2, a3, a4, a5].map(x => ({ id: x._id, name: x.name, nid: x.nid, brand: x.brand }));
  });
  const [A1, A2, A3, A4, A5] = P;

  // ---- 1. Build counts December: the schedule's annual leave is kept by month
  await ev(() => { window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', exportsFor([A1.name, A2.name, A3.name]));
  await p.waitForFunction(() => { const S = window.__mc.state; return S.ctx && !S.pending.length && S.y === 2026 && S.m === 12; }, null, { timeout: 60000 });
  await p.waitForFunction(() => !!(window.__mem['leaveplan/2026-12'] && window.__mem['leaveplan/2027-01']), null, { timeout: 20000 });
  const pl = await ev(() => ({ dec: window.__mem['leaveplan/2026-12'], jan: window.__mem['leaveplan/2027-01'] }));
  ok(JSON.stringify(pl.dec.days[A1.id]) === '[2,3,20,21,22]' && JSON.stringify(pl.dec.days[A2.id]) === '[10]' && !pl.dec.days[A3.id] && pl.dec.from === 1 && pl.dec.to === 31,
    `December's schedule kept by month: ${A1.brand} ${JSON.stringify(pl.dec.days[A1.id])}, FRiENDi [10] (a leave with times), the sick leave not counted; covers ${pl.dec.from} to ${pl.dec.to}`);
  ok(JSON.stringify(pl.jan.days) === JSON.stringify({ [A1.id]: [3] }) && pl.jan.from === 3 && pl.jan.to === 3, `and 3 January from the same export, in January's month (${JSON.stringify(pl.jan.days)})`);

  // ---- 2. WFM team › Leaves: nobody has a balance yet
  await ev(() => window.__mc.setWs('wfm')); await p.click('#wfmTabs [data-wt="leaves"]');
  await p.waitForSelector('#wfmBody .lvtab');
  const row = id => p.locator(`#wfmBody .lvtab tbody tr:has([data-open="${id}"])`);
  const cells = async id => (await row(id).locator('td').allTextContents()).map(t => t.replace(/\s+/g, ' ').trim());
  const t0 = await ev(() => [...document.querySelectorAll('#wfmBody .tile')].map(t => t.textContent.replace(/\s+/g, ' ').trim()));
  const people = await ev(() => window.__mc.state.roster.filter(x => x.name && x.status !== 'Inactive').length);
  ok(t0[0] === `people${people}0 with a balance` && t0[1].startsWith(`no balance yet${people}`), `the tab lists ${people} people, none with a balance yet (${t0.slice(0, 2).join(' | ')})`);
  ok(/^type balance$/i.test(await row(A1.id).locator('[data-lvedit]').textContent()), 'each row offers Type balance');

  // ---- 3. a balance typed on a person's row: from 1 December, the leave on the schedule from then on taken off
  await row(A1.id).locator('[data-lvedit]').click();
  await p.fill('[data-lvform] [name="open"]', '999'); await p.fill('[data-lvform] [name="asOf"]', '2026-12-01'); await p.click('[data-lvform] button[type="submit"]');
  const e1 = await p.textContent('[data-lvform] .lverr');
  ok(/a number from -60 to 120/.test(e1) && !(await ev(id => !!window.__mem['leaves/' + id], A1.id)), `a balance out of range (999) is refused on the row ("${e1}")`);
  await p.fill('[data-lvform] [name="open"]', '10'); await p.click('[data-lvform] button[type="submit"]');
  await p.waitForFunction(id => !!window.__mem['leaves/' + id], A1.id);
  const doc1 = await ev(id => window.__mem['leaves/' + id], A1.id), c1 = await cells(A1.id);
  ok(doc1.open === 10 && doc1.asOf === '2026-12-01' && doc1.by === 'Amal A.', `kept in the shared data: leaves/<person> ${JSON.stringify({ open: doc1.open, asOf: doc1.asOf, by: doc1.by })}`);
  const L1 = await ev(id => window.__mc.leaves().lvOf(window.__mc.state.roster.find(x => x._id === id)), A1.id);
  ok(L1 && L1.year === 21 && near(L1.earned, 1.75 * 5 / 31) && JSON.stringify(L1.taken) === '["2026-12-02","2026-12-03"]' && JSON.stringify(L1.planned) === '["2026-12-20","2026-12-21","2026-12-22","2027-01-03"]' && near(L1.balance, 10 + 1.75 * 5 / 31 - 6),
    `Virgin under 5 years: 21 a year, ${L1.earned} earned (1 to 5 December), 2 days taken, 4 planned (January's too), balance ${L1.balance}`);
  ok(c1[3] === '10on 1 Dec 2026' && c1[4] === '+0.28' && c1[5] === '2' && c1[6] === '4' && c1[7] === '4.281.75 would go on 31 Dec', `the row: ${c1.slice(1, 8).join(' | ')} (December: 10 + 1.75 - 5 days is 1.75 above the 5 carried)`);
  const t1 = await p.textContent('#toastMsg');
  ok(/Annual leave of .+: 10 on 1 Dec 2026/.test(t1), `the toast says it, with Undo ("${t1}")`);
  await ev(() => window.__mc.undo()); await p.waitForFunction(id => !window.__mem['leaves/' + id], A1.id);
  ok(/^type balance$/i.test(await row(A1.id).locator('[data-lvedit]').textContent()), 'Undo takes the balance away again');
  await ev(() => window.__mc.redo()); await p.waitForFunction(id => !!window.__mem['leaves/' + id], A1.id);
  ok((await cells(A1.id))[7].startsWith('4.28'), 'Redo puts it back');

  // ---- 4. 5 years in the job in December; a new joiner after the first balance starts from 0
  const L4 = await ev(id => window.__mc.leaves().lvOf(window.__mc.state.roster.find(x => x._id === id)), A4.id), c4 = await cells(A4.id);
  ok(L4 === null && /no balance yet/.test(c4[7]) && c4[2] === '21', `Virgin who completes 5 years on 20 December, no balance typed: 21 a year for now, no balance yet (${c4[2]} | ${c4[7]})`);
  const L5 = await ev(id => window.__mc.leaves().lvOf(window.__mc.state.roster.find(x => x._id === id)), A5.id), c5 = await cells(A5.id);
  ok(L5 && L5.from === 'joined' && L5.asOf === '2026-12-03' && near(L5.balance, 1.75 * 3 / 31) && /^0from joining, 3 Dec 2026$/.test(c5[3]), `joined on 3 December, after the first balance (1 December): from 0 on the joining day, ${L5.balance} by today (${c5[3]})`);

  // ---- 5. HR's balances pasted: two people found, an ID not on the roster, a line without a balance
  await p.click('[data-lvpaste]'); await p.waitForSelector('#lvPasteTx');
  await p.fill('#lvPasteTx', [`${A2.nid}\t12.5`, `${A3.name}\t${A3.nid}\t3`, `${A4.nid}\t8`, '9999999999\t4', `${A1.nid}`, ''].join('\n'));
  const prev = await p.textContent('#lvPastePrev');
  ok(/3 people found · 1 National ID not on the roster \(9999999999\) · 1 line without an ID and a balance/.test(prev), `the paste is read as it is typed: "${prev.trim()}"`);
  await p.click('[data-lvapply]');
  await p.waitForFunction(ids => ids.every(id => !!window.__mem['leaves/' + id]), [A2.id, A3.id, A4.id]);
  const L2 = await ev(id => window.__mc.leaves().lvOf(window.__mc.state.roster.find(x => x._id === id)), A2.id), L3 = await ev(id => window.__mc.leaves().lvOf(window.__mc.state.roster.find(x => x._id === id)), A3.id);
  ok(L2.year === 30 && L2.open === 12.5 && L2.asOf === '2026-12-06' && JSON.stringify(L2.planned) === '["2026-12-10"]' && L2.balance === 11.5, `FRiENDi: 30 a year, 12.5 today, the planned day off at once: ${L2.balance}`);
  ok(L3.year === 30 && L3.carry === 20 && L3.balance === 3, `FRiENDi Pay as FRiENDi: 30 a year, 20 carried, its sick leave not taken off (${L3.balance})`);
  const c4b = await cells(A4.id);
  ok(c4b[2] === '2130 from 20 Dec 2026' && /^84\.76 would go on 31 Dec$/.test(c4b[7]), `Virgin: "30 from 20 Dec 2026" shown until the anniversary, December earned at 21 then 30 (${c4b[2]} | ${c4b[7]})`);
  const t2 = await p.textContent('#toastMsg');
  ok(/Annual leave balances of 3 people on 6 Dec 2026/.test(t2) && !(await p.isVisible('#lvPasteTx')), `one change, one Undo: "${t2}"`);
  await ev(() => window.__mc.undo()); await p.waitForFunction(ids => ids.every(id => !window.__mem['leaves/' + id]), [A2.id, A3.id, A4.id]);
  ok(true, 'Undo takes the three pasted balances away together');
  await ev(() => window.__mc.redo()); await p.waitForFunction(ids => ids.every(id => !!window.__mem['leaves/' + id]), [A2.id, A3.id, A4.id]);

  // ---- 6. the filters and the search
  await p.click('[data-lvshow="planned"]');
  const pl6 = await ev(() => [...document.querySelectorAll('#wfmBody .lvtab tbody [data-open]')].map(b => b.dataset.open).sort());
  ok(JSON.stringify(pl6) === JSON.stringify([A1.id, A2.id].sort()), `Leave planned: the two people with planned days (${pl6.length})`);
  await p.click('[data-lvshow="all"]'); await p.fill('#lvQ', A3.nid);
  const q6 = await ev(() => [...document.querySelectorAll('#wfmBody .lvtab tbody [data-open]')].map(b => b.dataset.open));
  ok(JSON.stringify(q6) === JSON.stringify([A3.id]) && (await ev(() => document.activeElement && document.activeElement.id)) === 'lvQ', 'the search finds a person by National ID, and keeps the cursor in the box');
  await p.fill('#lvQ', '');
  await p.screenshot({ path: path.join(out, 'leaves-tab.png'), fullPage: false });

  // ---- 7. what the agent's page gets
  await ev(id => window.__mc.publishAgent(id, null), A1.id); await p.waitForFunction(id => !!window.__mem['agent/' + id], A1.id);
  const prof = await ev(id => window.__mem['agent/' + id], A1.id);
  ok(prof.leave && prof.leave.open === 10 && prof.leave.asOf === '2026-12-01' && prof.leave.joined === '2023-02-01' && JSON.stringify(prof.leave.days) === '["2026-12-02","2026-12-03","2026-12-20","2026-12-21","2026-12-22","2027-01-03"]',
    `the agent's profile carries their balance, its day, their joining day and their own leave days (${prof.leave && prof.leave.days.length} days)`);
  await p.click('[data-lvshare]');
  await p.waitForFunction(() => /agent/.test(document.getElementById('toastMsg').textContent));
  ok(/No agent with an account has a balance yet|Shared with/.test(await p.textContent('#toastMsg')), `Share with the agents says what it did ("${await p.textContent('#toastMsg')}")`);
  await ctx.close();

  // ---- 8. the agent's Annual leave card, on 10 January 2027 (counted that day from what was shared), in English and Arabic
  for (const lang of ['en', 'ar']) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), q = await c.newPage();
    q.on('pageerror', e => errs.push(e.message));
    await q.clock.setFixedTime(new Date('2027-01-10T10:00:00'));
    await q.addInitScript(([fx, lg, pid]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = { id: 'a1', name: 'Agent A.', username: 'agent.a', role: 'agent', pid }; try { if (lg === 'ar') localStorage.setItem('mc-lang:a1', 'ar'); } catch (e) { /* none */ } }, [fixture, lang, A1.id]);
    await q.goto('file://' + path.resolve(page0)); await q.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
    await q.evaluate(([pr, lg]) => { const M = window.__mc; M.state.me = { pid: 'x', prof: pr, months: {}, forms: {} }; if (lg === 'ar') M.state.lang = 'ar'; M.setWs('me'); M.renderWs(); }, [prof, lang]);
    await q.waitForSelector('#meLeave');
    const tiles = await q.$$eval('#meLeave .tile', T => T.map(t => t.textContent.replace(/\s+/g, ' ').trim()));
    const runs = await q.$$eval('#meLeave .lvruns li', L => L.map(li => li.textContent.replace(/\s+/g, ' ').trim()));
    if (lang === 'en') {
      ok(tiles[0].startsWith('days left') && near(+tiles[0].replace(/^days left/, '').split(' ')[0], 5 + 1.75 * 9 / 31 - 1) && /^days a year21/.test(tiles[1]),
        `the card counts today: ${tiles.slice(0, 2).join(' | ')} (5 carried into January, January's days earned, 3 January taken off)`);
      ok(runs.some(r => /^3 Jan 2027\s*1 day\s*Taken$/.test(r)) || runs.length === 0, `the leave to come is listed; the leave taken folded (${runs.join(' / ') || 'none to come'})`);
      const past = await q.textContent('#meLeave .lvpast summary');
      ok(/^Taken since 1 Dec 2026: 6 days$/.test(past.trim()), `the leave taken, folded: "${past.trim()}"`);
    } else {
      const h = await q.textContent('#meLeave h2'), dir = await q.$eval('#v-me', e => e.dir);
      ok(h === 'إجازة سنوية' && dir === 'rtl' && tiles[0].startsWith('يومًا متبقيًا'), `in Arabic, right to left: "${h}" · ${tiles[0]}`);
      await q.screenshot({ path: path.join(out, 'leaves-agent-ar.png') });
    }
    const over = await q.evaluate(() => document.documentElement.scrollWidth > innerWidth);
    ok(!over, `${lang}: no sideways scroll at phone width`);
    if (lang === 'en') await q.screenshot({ path: path.join(out, 'leaves-agent-en.png') });
    await c.close();
  }
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
