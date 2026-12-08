// A fingerprint report for someone with no Genesys schedule (the SM team is not in the Schedule export), on a made-up November 2026
// (made-up people, test/fixture.js; exports, test/exports.cjs): an SM agent's days are the days they punched, late from the SM
// shift start (06:00 or 14:00) nearest the first punch, in whole minutes; a punch out alone is no late start; their Tardiness ranks
// on the SM card. A CC agent with no schedule is not given the SM shifts (the days they came, no late minutes). The attendance card
// says how many SM agents have no schedule. An SM agent who is in the Schedule is late from the scheduled start by their punch, and on
// a day the report covers a Genesys sign-on is never late for them (the SM team's late minutes come from the fingerprint); a CC
// agent's Genesys late minutes stay.
// Usage: node test/punchshift.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const Writer2 = require(path.join(__dirname, '..', 'js', 'writer2.js'));
require(path.join(__dirname, 'fixture.js'));
const [page0, out = path.join(__dirname, 'out-punchshift')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
(async () => {
  const F = globalThis.__FIX__, agents = F.roster.filter(p => p.team !== 'OP').slice(0, 40), S = agents[9], T = agents[10], R = agents[11];
  // November's made-up exports, with S and T taken out of the Schedule export (still in the status timeline, adherence and AHT)
  const dir = path.join(out, 'exports-11'); execFileSync(process.execPath, [path.join(__dirname, 'exports.cjs'), dir, '11']);
  const files = fs.readdirSync(dir).filter(f => /\.csv$/i.test(f) && !/^Book1/.test(f)).map(f => path.join(dir, f));
  for (const f of files.filter(x => /Schedule/.test(x))) fs.writeFileSync(f, fs.readFileSync(f, 'utf8').split('\r\n').filter(l => !l.startsWith(S.name + ',') && !l.startsWith(T.name + ',')).join('\r\n'));
  // the fingerprint report as the MCFP logs write it (every cell text, the dates month first)
  const punches = [[S.name, '2:07:36 PM', 3], [S.name, '10:05:44 PM', 3], [S.name, '1:51:22 PM', 2], [S.name, '10:04:13 PM', 2], [S.name, '6:03:33 AM', 4], [S.name, '2:02:19 PM', 4],
    [S.name, '5:57:12 AM', 5], [S.name, '2:01:46 PM', 5], [S.name, '10:06:47 PM', 9], [T.name, '2:20:52 PM', 3], [R.name, '9:04:37 AM', 3], [R.name, '8:58:14 AM', 4]];
  const WS = new Writer2.Styles(), FS = new Writer2.Sheet('MCFPLogs01112026_30112026');
  [['Name', 'No.', 'Date/Time', 'Location ID'], ...punches.map(([n, t, d]) => [n, n === S.name ? '911' : n === T.name ? '912' : '913', `11/${d}/2026 ${t}`, '3'])].forEach((r, i) => r.forEach((v, j) => FS.set(i + 1, j + 1, v)));
  const fp = path.join(out, 'MCFPLogs01112026_30112026.xlsx'); fs.writeFileSync(fp, Buffer.from(await Writer2.pack([FS], WS)));

  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
  const U = { id: 'u9', name: 'Amal A.', username: 'amal.a', role: 'admin' };
  await p.addInitScript(([fx, u, sm]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true;
    window.__ROSTER__ = window.__FIX__.roster.map(q => (sm.includes(q.name) ? { ...q, team: 'SM' } : q)); window.__mcUser = u; }, [fixture, U, [S.name, R.name]]);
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

  await p.setInputFiles('#picker', [fp]);
  await p.waitForFunction(x => { const St = window.__mc.state, a = St.attRes && St.attRes.byPerson.get(x); return !St.pending.length && a && (a.srcs || []).includes('Fingerprint'); }, Sid, { timeout: 30000 });
  const a = await ev(([s, t]) => { const St = window.__mc.state, A = St.attRes.byPerson, x = A.get(s), y = A.get(t); return { s: [2, 3, 4, 5, 9].map(d => x.days[d - 1]), other: x.days.filter((v, i) => ![1, 2, 3, 4, 8].includes(i) && v != null).length, t3: y ? y.days[2] : 'none', tardy: x.dayTardy }; }, [Sid, Tid]);
  ok(JSON.stringify(a.s) === JSON.stringify(['Attend', 7, 3, 'Attend', 'Attend']) && a.other === 0, `${S.name} (SM, no schedule): the 2nd on time for 14:00 (13:51), late 7 on the 3rd (14:07:36), 3 on the 4th for 06:00 (06:03:33), on time the 5th, the 9th a punch out alone (22:06) and no late start; no other day · ${JSON.stringify(a)}`);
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
  const card = (await p.textContent('#attCard')).replace(/\s+/g, ' ');
  ok(card.includes('1 SM agent has no Genesys schedule: their days are the days they punched, late from the shift start nearest the first punch (06:00 or 14:00).'), 'the attendance card says it');
  await p.screenshot({ path: path.join(out, 'punchshift.png') });
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
