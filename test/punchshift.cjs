// A fingerprint report for someone with no Genesys schedule (the SM team is not in the Schedule export), on a made-up November 2026
// (made-up people, test/fixture.js; exports, test/exports.cjs): an SM agent's days are the days they punched, late from the SM
// shift start (06:00 or 14:00) nearest the first punch, in whole minutes; a punch out alone is no late start; their Tardiness ranks
// on the SM card. A CC agent with no schedule is not given the SM shifts (the days they came, no late minutes). The attendance card
// says how many SM agents have no schedule. An SM agent who is in the Schedule is late from the scheduled start by their punch, and on
// a day the report covers a Genesys sign-on is never late for them (the SM team's late minutes come from the fingerprint); a CC
// agent's Genesys late minutes stay. An SM agent on a supervisor's attendance sheet keeps the sheet's leave and days off, takes their
// late minutes from the punches, and so does one whose sheet has late minutes typed (21 December 2026: the WFM team's decision, the
// late minutes come from Genesys and the fingerprint report for everyone, the supervisors correct them in Cadence; a late day typed on
// the sheet, on a day the report covers with no punch, is not late). The SM team works nights too (21 December 2026, its schedules in
// the Activities exports): a scheduled shift's punch in is the first punch from two hours before its start, not the day's first punch
// (a night shift's punch out the next morning), and a punch after the shift's end is none (Genesys has the day); with no schedule, the
// morning after a night shift is not a day of theirs. An SM agent the report does not have at all keeps their Genesys late minutes.
// Usage: node test/punchshift.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const Writer2 = require(path.join(__dirname, '..', 'js', 'writer2.js'));
require(path.join(__dirname, 'fixture.js'));
const [page0, out = path.join(__dirname, 'out-punchshift')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
(async () => {
  const F = globalThis.__FIX__, agents = F.roster.filter(p => p.team !== 'OP').slice(0, 40), S = agents[9], T = agents[10], R = agents[11], Q = agents[12], Q2 = agents[13], C2 = agents[14];   // C2: a CC agent in the Schedule who punches too
  const N = agents[15];   // SM, in the Schedule, on nights the 2nd, 3rd and 4th (22:00–06:00)
  // November's made-up exports, with S and T taken out of the Schedule export (still in the status timeline, adherence and AHT)
  const dir = path.join(out, 'exports-11-punchshift'); execFileSync(process.execPath, [path.join(__dirname, 'exports.cjs'), dir, '11']);
  const files = fs.readdirSync(dir).filter(f => /\.csv$/i.test(f) && !/^Book1/.test(f)).map(f => path.join(dir, f));
  for (const f of files.filter(x => /Schedule/.test(x))) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').split('\r\n').filter(l => !l.startsWith(S.name + ',') && !l.startsWith(T.name + ',')).join('\r\n'));
  // N's days shifts on the 2nd to the 5th become nights on the 2nd, 3rd and 4th (the 5th off: its morning punch is the 4th's punch out)
  const night = d => [[N.name, 'On Queue', `11/${d}/2026 10:00 PM`, `11/${d + 1}/2026 2:00 AM`, 240], [N.name, 'Break', `11/${d + 1}/2026 2:00 AM`, `11/${d + 1}/2026 2:30 AM`, 30], [N.name, 'On Queue', `11/${d + 1}/2026 2:30 AM`, `11/${d + 1}/2026 6:00 AM`, 210]].map(r => r.join(','));
  for (const f of files.filter(x => /Schedule/.test(x))) { const L = fs.readFileSync(f, 'utf8').split('\r\n').filter(l => !(l.startsWith(N.name + ',') && [2, 3, 4, 5].some(d => l.includes(`,11/${d}/2026 `)))); L.splice(L.length - 1, 0, ...[2, 3, 4].flatMap(night)); fs.writeFileSync(f, L.join('\r\n')); }
  // X: an SM agent in the Schedule the fingerprint report does not have, with a late Genesys sign-on in the days the report covers
  const tlText = files.filter(x => /Timeline/.test(x)).map(f => fs.readFileSync(f, 'utf8')).join('\n');
  const X = agents.slice(0, 9).reverse().find(a => [2, 3, 4, 5, 8, 9].some(d => new RegExp(`^${a.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')},11/${d}/2026 9:0[1-6] AM`, 'm').test(tlText)));
  // two CC agents in the Schedule for the CC sheet below (21 December 2026); the second taken out of the status timeline: in the
  // Schedule with no sign-on all month
  const CCs = agents.filter((x, i) => i > 15 && x.team === 'CC'), C3 = CCs[0], C4 = CCs[1];
  for (const f of files.filter(x => /Timeline/.test(x))) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').split('\r\n').filter(l => !l.startsWith(C4.name + ',')).join('\r\n'));
  // the fingerprint report as the MCFP logs write it (every cell text, the dates month first)
  const punches = [[S.name, '2:07:36 PM', 3], [S.name, '10:05:44 PM', 3], [S.name, '1:51:22 PM', 2], [S.name, '10:04:13 PM', 2], [S.name, '6:03:33 AM', 4], [S.name, '2:02:19 PM', 4],
    [S.name, '5:57:12 AM', 5], [S.name, '2:01:46 PM', 5], [S.name, '10:06:47 PM', 9], [S.name, '9:52:18 PM', 6], [S.name, '6:04:27 AM', 7], [S.name, '9:57:40 PM', 7], [S.name, '6:02:55 AM', 8],
    [N.name, '9:55:10 PM', 2], [N.name, '6:02:41 AM', 3], [N.name, '10:07:29 PM', 3], [N.name, '6:01:05 AM', 4], [N.name, '9:58:33 PM', 4], [N.name, '6:03:12 AM', 5], [N.name, '5:10:22 PM', 9],
    [T.name, '2:20:52 PM', 3], [R.name, '9:04:37 AM', 3], [R.name, '8:58:14 AM', 4], [Q.name, '9:06:58 AM', 3], [Q.name, '8:59:01 AM', 4], [Q.name, '9:20:05 AM', 10], [Q2.name, '9:08:43 AM', 3], [C2.name, '9:41:27 AM', 3]];
  const WS = new Writer2.Styles(), FS = new Writer2.Sheet('MCFPLogs01112026_30112026');
  [['Name', 'No.', 'Date/Time', 'Location ID'], ...punches.map(([n, t, d]) => [n, n === S.name ? '911' : n === T.name ? '912' : n === R.name ? '913' : n === Q2.name ? '915' : n === C2.name ? '916' : n === N.name ? '917' : '914', `11/${d}/2026 ${t}`, '3'])].forEach((r, i) => r.forEach((v, j) => FS.set(i + 1, j + 1, v)));
  const fp = path.join(out, 'MCFPLogs01112026_30112026.xlsx'); fs.writeFileSync(fp, Buffer.from(await Writer2.pack([FS], WS)));
  // the SM supervisor's attendance sheet with Q on it, no late minutes typed: Fri and Sat off, AL on the 10th
  const AS = new Writer2.Styles(), dSt = AS.get({ numFmt: 'dd\\-mmm' }), AT = new Writer2.Sheet('Attendance Report Template'), ND = 30;
  ['ID', 'Name', 'Team', 'Dep'].forEach((h, j) => AT.set(1, j + 1, h)); for (let d = 1; d <= ND; d++) AT.set(1, 4 + d, new Date(Date.UTC(2026, 10, d)), dSt);
  [String(Q.nid), Q.name, Q.brand, 'SM'].forEach((v, j) => AT.set(2, j + 1, v));
  for (let d = 1; d <= ND; d++) { const wd = new Date(Date.UTC(2026, 10, d)).getUTCDay(); AT.set(2, 4 + d, [5, 6].includes(wd) ? 'OFF' : d === 10 ? 'AL' : 'Attend'); }
  const sheetPath = path.join(out, 'Attendance SM Report Template Nov 2026.xlsx'); fs.writeFileSync(sheetPath, Buffer.from(await Writer2.pack([AT], AS)));
  // another SM supervisor's sheet, with Q2 on it and the late minutes typed (12 on the 5th, 15 on the 11th): the supervisor's own count
  const AS2 = new Writer2.Styles(), dSt2 = AS2.get({ numFmt: 'dd\\-mmm' }), AT2 = new Writer2.Sheet('Attendance Report Template');
  ['ID', 'Name', 'Team', 'Dep'].forEach((h, j) => AT2.set(1, j + 1, h)); for (let d = 1; d <= ND; d++) AT2.set(1, 4 + d, new Date(Date.UTC(2026, 10, d)), dSt2);
  [String(Q2.nid), Q2.name, Q2.brand, 'SM'].forEach((v, j) => AT2.set(2, j + 1, v));
  for (let d = 1; d <= ND; d++) { const wd = new Date(Date.UTC(2026, 10, d)).getUTCDay(); AT2.set(2, 4 + d, [5, 6].includes(wd) ? 'OFF' : d === 5 ? 12 : d === 11 ? 15 : 'Attend'); }
  const sheet2Path = path.join(out, 'Attendance SM2 Report Template Nov 2026.xlsx'); fs.writeFileSync(sheet2Path, Buffer.from(await Writer2.pack([AT2], AS2)));
  // a CC supervisor's sheet (21 December 2026): a CC agent in the Schedule, every working day Attend, Fri and Sat off, AL on the 12th,
  // and a Tardy column with 99 minutes typed: their late minutes come from Genesys now, the sheet keeps its leave and days off
  const AS3 = new Writer2.Styles(), dSt3 = AS3.get({ numFmt: 'dd\\-mmm' }), AT3 = new Writer2.Sheet('Attendance Report Template');
  ['ID', 'Name', 'Team', 'Dep'].forEach((h, j) => AT3.set(1, j + 1, h)); for (let d = 1; d <= ND; d++) AT3.set(1, 4 + d, new Date(Date.UTC(2026, 10, d)), dSt3); AT3.set(1, 5 + ND, 'Tardy');
  [String(C3.nid), C3.name, C3.brand, 'CC'].forEach((v, j) => AT3.set(2, j + 1, v));
  for (let d = 1; d <= ND; d++) { const wd = new Date(Date.UTC(2026, 10, d)).getUTCDay(); AT3.set(2, 4 + d, [5, 6].includes(wd) ? 'OFF' : d === 12 ? 'AL' : 'Attend'); }
  AT3.set(2, 5 + ND, 99);
  // and C4 (no sign-on in Genesys this month) with 55 minutes in the Tardy column: the sheet stands for them
  [String(C4.nid), C4.name, C4.brand, 'CC'].forEach((v, j) => AT3.set(3, j + 1, v));
  for (let d = 1; d <= ND; d++) { const wd = new Date(Date.UTC(2026, 10, d)).getUTCDay(); AT3.set(3, 4 + d, [5, 6].includes(wd) ? 'OFF' : 'Attend'); }
  AT3.set(3, 5 + ND, 55);
  const sheet3Path = path.join(out, 'Attendance CC Report Template Nov 2026.xlsx'); fs.writeFileSync(sheet3Path, Buffer.from(await Writer2.pack([AT3], AS3)));

  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
  const U = { id: 'u9', name: 'Amal A.', username: 'amal.a', role: 'admin' };
  await p.addInitScript(([fx, u, sm]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true;
    window.__ROSTER__ = window.__FIX__.roster.map(q => (sm.includes(q.name) ? { ...q, team: 'SM' } : q)); window.__mcUser = u; }, [fixture, U, [S.name, R.name, Q.name, Q2.name, N.name, X.name]]);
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
  const [Sid, Tid] = [await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, S.name), await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, T.name)];
  await ev(() => { window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', files);
  await p.waitForFunction(() => { const St = window.__mc.state; return St.ctx && !St.pending.length && St.y === 2026 && St.m === 11; }, null, { timeout: 60000 });
  const found = await ev(([s]) => { const m = window.__mc.state.byId.get(s); return m ? m.found : null; }, [Sid]);
  ok(found && !found.sch && found.tl && found.adh, `${S.name} is in the status timeline and the adherence, not in the Schedule (${JSON.stringify(found)})`);

  const C3id = await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, C3.name);
  const g3 = await ev(x => { const a = window.__mc.state.attRes && window.__mc.state.attRes.byPerson.get(x); return a ? a.days.slice() : null; }, C3id);   // Genesys's days, no sheet yet
  const Xid = await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, X.name);
  const gX = await ev(x => { const a = window.__mc.state.attRes && window.__mc.state.attRes.byPerson.get(x); return a ? a.days.slice() : null; }, Xid);
  await p.setInputFiles('#picker', [fp, sheetPath, sheet2Path, sheet3Path]);
  await p.waitForFunction(x => { const St = window.__mc.state, a = St.attRes && St.attRes.byPerson.get(x); return !St.pending.length && a && (a.srcs || []).includes('Fingerprint'); }, Sid, { timeout: 30000 });
  const a = await ev(([s, t]) => { const St = window.__mc.state, A = St.attRes.byPerson, x = A.get(s), y = A.get(t); return { s: [2, 3, 4, 5, 9].map(d => x.days[d - 1]), n: [6, 7, 8].map(d => x.days[d - 1]), other: x.days.filter((v, i) => ![1, 2, 3, 4, 5, 6, 7, 8].includes(i) && v != null).length, t3: y ? y.days[2] : 'none', tardy: x.dayTardy }; }, [Sid, Tid]);
  ok(JSON.stringify(a.s) === JSON.stringify(['Attend', 7, 3, 'Attend', 'Attend']) && a.other === 0, `${S.name} (SM, no schedule): the 2nd on time for 14:00 (13:51), late 7 on the 3rd (14:07:36), 3 on the 4th for 06:00 (06:03:33), on time the 5th, the 9th a punch out alone (22:06) and no late start; no other day · ${JSON.stringify(a)}`);
  ok(JSON.stringify(a.n) === JSON.stringify(['Attend', 'Attend', null]), `${S.name}'s nights with no schedule: in at 21:52 on the 6th and 21:57 on the 7th (no late start without the schedule), and the mornings' punches out (06:04 on the 7th, 06:02 on the 8th) are no late start for 06:00: the 8th is not a day of theirs · ${JSON.stringify(a.n)}`);
  ok(a.tardy === 10, `their late minutes: ${a.tardy} (7 + 3)`);
  ok(a.t3 === 'Attend', `${T.name} (CC, no schedule): the day they came, no SM shift and no late minutes (${a.t3})`);
  const k = await ev(s => { const K = window.__mc.state.kpi.get(s); if (!K) return null; const r = K.res.rows.find(x => x.k.id === 'tardy'); return { card: K.card.title, v: r && r.v, r: r && r.r }; }, Sid);
  ok(k && k.card === 'Member Care Social Media' && k.v === 10 && k.r === 4, `on the SM card, Tardiness 10 minutes ranks 4 (10–14) · ${JSON.stringify(k)}`);
  // R: SM and in the Schedule (9:00 every working day); the report covers the 2nd to the 9th
  const r = await ev(([x]) => { const St = window.__mc.state, A = St.attRes.byPerson, a = A.get(x), cov = [2, 5, 8, 9].map(d => a.days[d - 1]);
    const cc = [...A.entries()].filter(([pid]) => { const q = St.roster.find(z => z._id === pid); return q && q.team === 'CC'; }).filter(([, v]) => v.days.slice(1, 9).some(d => typeof d === 'number')).length;
    return { d3: a.days[2], d4: a.days[3], cov, cc }; }, [await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, R.name)]);
  ok(r.d3 === 4 && r.d4 === 'Attend' && r.cov.every(v => typeof v !== 'number'), `${R.name} (SM, in the Schedule): late 4 on the 3rd by the punch against the scheduled 9:00 (9:04:37), on time the 4th (8:58:14), and no Genesys late minutes on the other days the report covers · ${JSON.stringify(r)}`);
  ok(r.cc > 0, `the CC agents keep their Genesys late minutes on those days (${r.cc} with some)`);
  // a CC agent in the Schedule who punches is counted from Genesys: the punch (the building's whole report has everyone) is not their sign-on
  const c2 = await ev(x => { const a = window.__mc.state.attRes.byPerson.get(x); return { d3: a.days[2], srcs: a.srcs }; }, await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, C2.name));
  ok(c2.d3 !== 41 && !c2.srcs.includes('Fingerprint'), `${C2.name} (CC, in the Schedule, a punch 41 minutes late on the 3rd): the day is Genesys's (${c2.d3}), not the punch's · ${JSON.stringify(c2)}`);
  // N: SM, nights in the Schedule; each night's punch in is that evening's, not the morning's punch out of the night before
  const nn = await ev(x => { const a = window.__mc.state.attRes.byPerson.get(x); return { d: [2, 3, 4, 5, 9].map(d => a.days[d - 1]), t: a.dayTardy, srcs: a.srcs }; }, await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, N.name));
  ok(JSON.stringify(nn.d.slice(0, 4)) === JSON.stringify(['Attend', 7, 'Attend', 'OFF']) && nn.srcs.includes('Fingerprint'), `${N.name} (SM, on nights 22:00–06:00): on time the 2nd (21:55), late 7 on the 3rd by that evening's punch (22:07:29, not the 06:02 punch out that morning), on time the 4th (21:58), the 5th off (its 06:03 punch is the 4th's punch out) · ${JSON.stringify(nn)}`);
  ok(nn.d[4] === 'Attend', `${N.name}'s 9th: the only punch is after the shift's end (17:10 for 9:00–17:00), a punch out alone and no punch in: Genesys has the day, attended, not Absent (${nn.d[4]})`);
  // X: SM, in the Schedule, not in the fingerprint report: their days stay Genesys's, late sign-ons too
  const xx = await ev(x => { const a = window.__mc.state.attRes.byPerson.get(x); return { days: a.days.slice(), srcs: a.srcs }; }, Xid);
  const xLate = (gX || []).slice(1, 9).filter(v => typeof v === 'number').length;
  ok(!!gX && xLate > 0 && JSON.stringify(xx.days) === JSON.stringify(gX) && !xx.srcs.includes('Fingerprint'), `${X.name} (SM, in the Schedule, not in the fingerprint report): every day as Genesys has it, its ${xLate} late sign-ons in the days the report covers too · ${JSON.stringify(xx.days.slice(1, 9))}`);
  // Q: SM, in the Schedule and on the supervisor's sheet
  const q = await ev(x => { const a = window.__mc.state.attRes.byPerson.get(x); return { d: [3, 4, 5, 10, 11, 6].map(d => a.days[d - 1]), t: a.dayTardy, sum: a.days.reduce((t, v) => t + (typeof v === 'number' ? v : 0), 0), srcs: a.srcs }; }, await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, Q.name));
  ok(JSON.stringify(q.d) === JSON.stringify([6, 'Attend', 'Attend', 'AL', 4, 'OFF']) && q.t === q.sum && q.srcs.includes('Fingerprint'), `${Q.name} (SM, on a supervisor's sheet with no late minutes typed): late 6 on the 3rd by the punch (9:06:58 for 9:00), on time the 4th, the 5th (no punch), AL on the 10th as the sheet says, the 11th past the report's last day late 4 by her Genesys sign-on (9:04), not the sheet's Attend, OFF stays; Tardy the days' sum (${q.t}) · ${JSON.stringify(q)}`);
  const q2 = await ev(x => { const a = window.__mc.state.attRes.byPerson.get(x); return { d: [3, 5, 11].map(d => a.days[d - 1]), t: a.dayTardy, sum: a.days.reduce((t, v) => t + (typeof v === 'number' ? v : 0), 0), file: a.tardyFile, srcs: a.srcs }; }, await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, Q2.name));
  ok(q2.d[0] === 8 && q2.d[1] === 'Attend' && q2.d[2] === 15 && q2.t === q2.sum && q2.file === null && q2.srcs.includes('Fingerprint'), `${Q2.name} (SM, on a sheet with late minutes typed): the minutes come from the punches now, 8 on the 3rd (9:08:43), the 5th's typed 12 not late (no punch on a day the report covers); the 11th keeps the sheet's 15, since Genesys has her absent that day (first sign-on 12:33 for 9:00, three hours or more) · ${JSON.stringify(q2)}`);
  // C3 (CC, on a sheet with a Tardy column typed): each attended day is Genesys's (Attend, or its late minutes), the sheet's AL and
  // days off stay, the Tardy column does not count
  await p.waitForFunction(x => { const a = window.__mc.state.attRes.byPerson.get(x); return a && (a.srcs || []).some(s => /CC Report/.test(s)); }, C3id, { timeout: 20000 });
  const c3 = await ev(x => { const a = window.__mc.state.attRes.byPerson.get(x); return { days: a.days.slice(), t: a.dayTardy, file: a.tardyFile, srcs: a.srcs }; }, C3id);
  const wd = d => new Date(Date.UTC(2026, 10, d)).getUTCDay(), want = g3 ? g3.map((g, i) => ([5, 6].includes(wd(i + 1)) ? 'OFF' : i + 1 === 12 ? 'AL' : g === 'Attend' || typeof g === 'number' ? g : 'Attend')) : null;
  const sum = L => L.reduce((t, v) => t + (typeof v === 'number' ? v : 0), 0), late3 = (c3.days || []).filter(v => typeof v === 'number').length;
  ok(!!want && JSON.stringify(c3.days) === JSON.stringify(want) && c3.t === sum(c3.days) && c3.t !== 99 && c3.file === null && late3 > 0 && c3.srcs.includes('Genesys'),
    `${C3.name} (CC, on a sheet with 99 minutes in its Tardy column): every attended day as Genesys has it (${late3} late days, ${c3.t} minutes), the sheet's AL on the 12th and its days off kept, the 99 not counted`);
  // a supervisor's correction in Cadence on top: the first late day excused (Attend)
  const d1 = c3.days.findIndex(v => typeof v === 'number') + 1, was = c3.days[d1 - 1];
  await ev(([x, d]) => window.__mc.state.db.doc(`att/2026-11/edits/${x}`).set({ n: 'x', days: { [d]: { v: 'Attend', by: 'Amal A.', at: '2026-12-07T10:00:00Z' } } }), [C3id, d1]);
  await p.waitForFunction(([x, d]) => { const a = window.__mc.state.attRes.byPerson.get(x); return a && a.days[d - 1] === 'Attend'; }, [C3id, d1], { timeout: 20000 }).catch(() => {});
  const c3b = await ev(x => { const a = window.__mc.state.attRes.byPerson.get(x); return { days: a.days.slice(), t: a.dayTardy }; }, C3id);
  ok(c3b.days[d1 - 1] === 'Attend' && c3b.t === c3.t - was, `a supervisor's correction in Cadence stands on top: day ${d1} (${was} late by Genesys) corrected to Attend, ${c3b.t} minutes now (${c3.t} − ${was})`);
  // C4 (CC, in the Schedule with no sign-on all month, on the sheet with 55 minutes in its Tardy column): no Genesys minutes to take,
  // so the sheet stands, its 55 too, and Review › Checks names them
  const C4id = await ev(n => window.__mc.state.roster.find(x => x.name === n)._id, C4.name);
  const c4 = await ev(x => { const a = window.__mc.state.attRes.byPerson.get(x); return { days: a.days.filter(v => v != null), t: a.tardyFile, srcs: a.srcs }; }, C4id);
  const chk4 = await ev(n => { window.__mc.setStep('checks'); const h = document.querySelector('#checksBody [data-chk="nosign"]'); if (!h) return ''; h.click(); return h.closest('li').textContent.replace(/\s+/g, ' ').trim(); }, C4.name);
  await ev(() => window.__mc.setStep('import'));
  ok(c4.t === 55 && c4.days.every(v => v === 'Attend' || v === 'OFF') && /1 person on the sheets with no Genesys sign-on this month/.test(chk4) && chk4.includes(C4.name),
    `${C4.name} (CC, in the Schedule, no sign-on all month): the sheet stands, its Tardy 55 counts, and Review › Checks names them ("${chk4.slice(0, 90)}…")`);
  const card = (await p.textContent('#attCard')).replace(/\s+/g, ' ');
  ok(card.includes("3 people on the sheets take their late minutes from Genesys (2 of the SM team from the fingerprint report, against the scheduled shift), not from the sheets' Tardy: the sheets keep their leaves, absences and days off, and the days Genesys has nothing for. The supervisors correct the days in Cadence."), `the attendance card says where the late minutes come from: "${(card.match(/\d+ people on the sheets[^.]*\.[^.]*\./) || [''])[0]}"`);
  ok(card.includes('1 person on the sheets has no sign-on in Genesys this month (in the Schedule, not in the Agent Status Timeline): their sheet\'s days and Tardy count.'), 'the attendance card says who has no sign-on in Genesys');
  ok(card.includes('1 SM agent has no Genesys schedule and is on no sheet: their days are the days they punched, late from the shift start nearest the punch in (06:00 or 14:00; a night shift\'s late start needs their schedule in the Schedule export).'), 'the attendance card says it, with the sheets too');
  await p.screenshot({ path: path.join(out, 'punchshift.png') });
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
