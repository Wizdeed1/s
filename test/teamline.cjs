// The reporting line (16 December 2026): a supervisor sees and changes only the people they lead, a manager over supervisors only
// the people under them, and nobody touches someone under another supervisor or manager. In the browser, made-up people only (the
// synthetic fixture), September 2026:
// 1. A supervisor: their own people in, their manager's own agents, another supervisor's, their manager and themselves out; their
//    Team page lists their people only; another team's agent's page says Not in your team; a form for them does not open, and one
//    forced in (as from the console) is not saved; nor a one-to-one arranged, an attendance day, an agent's page shared, an answer
//    to their question; every record that is one person's (attendance and deduction corrections, forms and their final copies, the
//    agent's page and questions, annual leave) refused by the write queue itself, the roster (who leads whom) and another
//    supervisor's Finish my team too, while their own people's records, and records of no one person, go through.
// 2. Both data stores refuse such a write by themselves (this browser's, and the shared folder's, before any key is asked for).
// 3. A manager: their own agents and their supervisors' teams in (forms, attendance), another manager's team out.
// 4. A supervisor beside them cannot act on the manager's people; one with nobody under them on the roster gets no attendance
//    template (it lists people and their National IDs), where every department's was offered before; their own template only.
// 5. An account not linked to a name on the roster: the teams the admin gave it. The WFM team: nothing changes for them.
// Usage: node test/teamline.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const [page0, out = path.join(__dirname, 'out-teamline')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
// served from localhost, a secure place for the browser, so the shared folder's store can be tried in its private folder
const URL = 'http://localhost:8767/mc.html', html = fs.readFileSync(path.resolve(page0));
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const errs = [], warns = [];
// an in-memory store, as the page uses one: every write is kept in window.__mem
const STORE = () => {
  const S = window.__mc.state, mem = {}, subs = [], cp = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  const snap = p => ({ docs: Object.keys(mem).filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).map(k => ({ id: k.slice(p.length + 1), data: () => cp(mem[k]) })) });
  const tell = id => subs.forEach(x => { if (id.startsWith(x.p + '/') && !id.slice(x.p.length + 1).includes('/')) setTimeout(() => x.cb(snap(x.p)), 0); });
  S.db = { local: true, persistent: true, problems: () => [],
    doc: id => ({ set: async v => { mem[id] = cp(v); tell(id); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...cp(v) }; tell(id); }, delete: async () => { delete mem[id]; tell(id); },
      get: async () => ({ exists: id in mem, data: () => cp(mem[id]) }) }),
    collection: p => ({ onSnapshot: cb => { subs.push({ p, cb }); setTimeout(() => cb(snap(p)), 0); return () => {}; }, get: async () => snap(p) }) };
  window.__mem = mem;
};
// the fixture's supervisors: Waleed G. (p0) becomes a manager over Mazen O. (p1); Lama W. (p2) leads a team beside them; Mazen E.
// (p3) has nobody under him any more (his people went to Mazen B., p4); three of the CT agents of Ghada S. (p6) are now Mazen O.'s
const ROSTER = () => {
  const R = window.__FIX__.roster.map((x, i) => ({ _id: 'p' + i, ...x }));
  R[1].spv = 'p0';
  for (const p of R) if (p.spv === 'p3') p.spv = 'p4';
  R.filter(p => p.spv === 'p6').slice(0, 3).forEach(p => { p.spv = 'p1'; });
  return R.map(({ _id, ...x }) => x);
};
const K = '2026-09';
async function open(b, user) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  p.on('console', m => { if (m.type() === 'warning' && /outside the reporting line/.test(m.text())) warns.push(m.text()); });
  await p.clock.setFixedTime(new Date('2026-10-06T10:00:00'));
  await p.addInitScript(([fx, u, rs]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = (0, eval)(rs)(); window.__mcUser = u; try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } }, [fixture, user, `(${ROSTER})`]);
  await ctx.route(URL, r => r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: html }));
  await p.goto(URL); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  await p.evaluate(STORE);
  await p.evaluate(k => {
    const M = window.__mc, S = M.state, F = window.__FIX__; S.history = F.history; S.finals = F.finals; S.histVer++; S.finVer++; S.wsMonth = k;
    S.settings.attTplTeams = ['CT'];
    const first = spv => S.roster.find(x => x.spv === spv && x.status !== 'Inactive' && !['CT', 'OP'].includes(x.team));   // an agent (the supervisors are OP)
    window.__T = { A: first('p0')._id, H: first('p1')._id, Z: first('p2')._id, H2: S.roster.filter(x => x.spv === 'p1' && !['CT', 'OP'].includes(x.team))[1]._id,
      CT: S.roster.find(x => x.spv === 'p1' && x.team === 'CT')._id, CT6: S.roster.find(x => x.spv === 'p6')._id };
    window.__T.nm = Object.fromEntries(Object.entries(window.__T).map(([k, id]) => [k, (S.roster.find(x => x._id === id) || {}).name]));
  }, K);
  return { ctx, p, T: await p.evaluate(() => window.__T) };
}
/** queueWrite of one record, as any page would: 'ok', or the refusal's code */
const qw = (p, key) => p.evaluate(key => window.__mc.queueWrite(key, () => window.__mc.state.db.doc(key).set({ at: 'test' })).then(() => 'ok', e => (e && e.code) || 'error'), key);
const has = (p, key) => p.evaluate(key => key in window.__mem, key);
const toastNow = p => p.evaluate(() => document.getElementById('toastMsg').textContent);
(async () => {
  const b = await chromium.launch();

  // ---- 1. a supervisor: Mazen O. (p1), under the manager Waleed G.
  let { ctx, p, T } = await open(b, { id: 'u2', name: 'Mazen O.', username: 'spv.two', role: 'spv', pid: 'p1' });
  const line = await p.evaluate(T => { const M = window.__mc; return Object.fromEntries(['A', 'H', 'Z', 'CT', 'CT6'].map(k => [k, M.inMyLine(T[k])]).concat([['manager', M.inMyLine('p0')], ['self', M.inMyLine('p1')]])); }, T);
  ok(line.H && line.CT && !line.A && !line.Z && !line.CT6 && !line.manager && !line.self, `a supervisor: their own people in (CC and CT); their manager's own agent, another supervisor's, their manager and themselves out (${JSON.stringify(line)})`);
  await p.evaluate(() => { const M = window.__mc; M.state.teamTab = 'agents'; M.setWs('team'); M.renderWs(); }); await p.waitForSelector('#teamBody .tiles');
  const rows = await p.evaluate(T => { const M = window.__mc, ids = new Set(M.myTeam().map(x => x._id)), on = [...document.querySelectorAll('#teamBody [data-open]')].map(e => e.dataset.open); return { n: ids.size, all: on.every(id => ids.has(id)), H: on.includes(T.H), Z: on.includes(T.Z), A: on.includes(T.A) }; }, T);
  ok(rows.all && rows.H && !rows.Z && !rows.A, `their Team page lists their own people only (${rows.n} people)`);
  await p.evaluate(T => window.__mc.openPerson(T.Z), T);
  ok(/Not in your team\./.test(await p.$eval('#personBody', e => e.textContent)), 'another team\'s agent\'s page: Not in your team');
  await p.evaluate(T => window.__mc.openPerson(T.H), T);
  ok(!/Not in your team/.test(await p.$eval('#personBody', e => e.textContent)), 'their own agent\'s page opens');
  await p.keyboard.press('Escape');
  await p.evaluate(([T, k]) => { const M = window.__mc; M.state.form = null; M.openForm('1to1', T.Z, k); }, [T, K]);
  const zf = await p.evaluate(() => ({ form: window.__mc.state.form }));
  ok(!zf.form && new RegExp(`${T.nm.Z.replace('.', '\\.')} is not in your team\\. Their own supervisor, or a manager above them, sees to their forms\\.`).test(await toastNow(p)), `a form for ${T.nm.Z} (another supervisor's agent) does not open, and says why`);
  await p.evaluate(([T, k]) => window.__mc.openForm('1to1', T.H, k), [T, K]);
  await p.waitForFunction(() => window.__mc.state.form && !document.getElementById('formSave').hidden);
  await p.click('#formSave');
  ok(await has(p, `forms/1to1_${K}_${T.H}`), 'their own agent\'s one-to-one: saved');
  // a form forced to another team's agent, as from the console: not saved, and said
  await p.evaluate(([T, k, nm]) => { const S = window.__mc.state; S.form = { ...S.form, id: `1to1_${k}_${T.Z}`, pid: T.Z, agent: { ...S.form.agent, name: nm } }; }, [T, K, T.nm.Z]);
  await p.click('#formSave');
  ok(!(await has(p, `forms/1to1_${K}_${T.Z}`)) && !(await p.evaluate(T => window.__mc.state.forms.some(f => f.pid === T.Z), T)), 'a form switched to another team\'s agent: not saved, not kept');
  ok((await toastNow(p)) === `Not saved: ${T.nm.Z} is not in your team.`, `said: "${await toastNow(p)}"`);
  await p.evaluate(() => { const S = window.__mc.state; S.form = null; });
  const arr = await p.evaluate(([T, k]) => window.__mc.arrangeOneToOne(T.Z, k, '2026-10-08'), [T, K]);
  ok(arr === null && !(await has(p, `forms/1to1_${K}_${T.Z}`)), 'a one-to-one arranged for another team\'s agent: refused');
  const att = await p.evaluate(([T, k]) => ({ z: window.__mc.editAttDay(T.Z, k, 3, 'Absent', 'test'), h: window.__mc.editAttDay(T.H, k, 3, 'Absent', 'test') }), [T, K]);
  await p.waitForTimeout(50);
  ok(!att.z && !(await has(p, `att/${K}/edits/${T.Z}`)) && att.h && (await has(p, `att/${K}/edits/${T.H}`)), 'an attendance day: their own agent\'s saved, another team\'s refused');
  const pub = await p.evaluate(async ([T, k]) => ({ z: await window.__mc.publishAgent(T.Z, k, { quiet: true }), h: await window.__mc.publishAgent(T.H, k, { quiet: true }) }), [T, K]);
  ok(!pub.z && !(await has(p, `agent/${T.Z}`)) && pub.h && (await has(p, `agent/${T.H}`)), 'an agent\'s own page shared: their own agent\'s, not another team\'s');
  const obj = await p.evaluate(T => {
    const M = window.__mc, S = M.state, c = o => M.objCan({ id: 'x', k: '2026-09', status: 'open', item: { kind: 'att', day: 3 }, ...o });
    const H2 = S.roster.find(x => x._id === T.H2), was = H2.spv; H2.spv = '';   // their agent with no supervisor on the roster any more
    const r = { z: c({ pid: T.Z }), a: c({ pid: T.A }), h: c({ pid: T.H }), moved: c({ pid: T.Z, spv: 'p1' }), none: c({ pid: T.H2, spv: 'p1' }) };
    H2.spv = was; return r;
  }, T);
  ok(obj.h.answer && obj.h.mine && !obj.z.answer && !obj.a.answer && !obj.moved.answer && !obj.moved.mine && !obj.none.answer && !obj.none.mine,
    'a question: their own agent\'s answered; not another supervisor\'s, not their manager\'s, not one who moved to another team or has no supervisor any more, even if they once asked them');
  // ---- the write queue itself
  const keys = {
    [`att/${K}/edits/${T.Z}`]: 'not_in_team', [`dedfix/${K}/edits/${T.Z}`]: 'not_in_team', [`forms/final_${K}_${T.Z}`]: 'not_in_team', [`final/${K}/forms/1to1_${K}_${T.Z}`]: 'not_in_team',
    [`agent/${T.Z}`]: 'not_in_team', [`agent/${T.Z}/obj/q1`]: 'not_in_team', [`leaves/${T.Z}`]: 'not_in_team', [`att/${K}/edits/${T.A}`]: 'not_in_team', [`att/${K}/edits/p1`]: 'not_in_team',
    [`roster/${T.H}`]: 'not_in_team', [`spvdone/${K}_p2`]: 'not_in_team',
    [`dedfix/${K}/edits/${T.H}`]: 'ok', [`agent/${T.H}/obj/q1`]: 'ok', [`forms/final_${K}_${T.CT}`]: 'ok', [`spvdone/${K}_p1`]: 'ok', 'cyclelog/t1': 'ok',
  };
  const got = {}; for (const key of Object.keys(keys)) got[key] = await qw(p, key);
  const off = Object.keys(keys).filter(key => got[key] !== keys[key]);
  ok(!off.length, `the write queue: ${Object.values(keys).filter(v => v !== 'ok').length} records refused (of people outside the line, a roster record, another supervisor's Finish my team); their own people's and records of no one person saved${off.length ? ' · differs: ' + off.map(x => `${x} ${got[x]}`).join(', ') : ''}`);
  const kept = await p.evaluate(() => Object.keys(window.__mem));
  const missing = Object.keys(keys).filter(k => keys[k] === 'ok' && !kept.includes(k)), leaked = Object.keys(keys).filter(k => keys[k] !== 'ok' && kept.includes(k));
  ok(!missing.length && !leaked.length && !kept.some(x => x.includes(T.Z) || x.startsWith('roster/')), `the store holds their own people's records and none of the refused ones${missing.length || leaked.length ? ` (missing ${missing.join(', ')}; there ${leaked.join(', ')})` : ''}`);
  ok(warns.length >= 10 && warns.every(w => /outside the reporting line/.test(w)), `each refusal kept in the console (${warns.length})`);
  // ---- 2. the data stores by themselves: this browser's, and the shared folder's (in the browser's private folder)
  const st = await p.evaluate(async T => {
    const M = window.__mc, code = pr => pr.then(() => 'ok', e => (e && e.code) || 'error');
    const L = M.localDb(); L.guard(M.lineRefusal);
    const loc = { z: await code(L.doc(`att/2026-09/edits/${T.Z}`).set({ x: 1 })), h: await code(L.doc(`att/2026-09/edits/${T.H}`).set({ x: 1 })), zd: await code(L.doc(`agent/${T.Z}`).delete()), r: await code(L.doc(`roster/${T.H}`).update({ spv: 'p1' })) };
    const root = await (await navigator.storage.getDirectory()).getDirectoryHandle('teamline', { create: true }), D = M.FolderStore.folderDb(root); D.guard(M.lineRefusal);
    const fol = { z: await code(D.doc(`att/2026-09/edits/${T.Z}`).set({ x: 1 })), h: await code(D.doc(`att/2026-09/edits/${T.H}`).set({ x: 1 })), zd: await code(D.doc(`agent/${T.Z}`).delete()) };
    return { loc, fol };
  }, T);
  ok(st.loc.z === 'not_in_team' && st.loc.zd === 'not_in_team' && st.loc.r === 'not_in_team' && st.loc.h === 'ok', `this browser's store refuses by itself (${JSON.stringify(st.loc)})`);
  ok(st.fol.z === 'not_in_team' && st.fol.zd === 'not_in_team' && st.fol.h !== 'not_in_team', `the shared folder's store refuses by itself, before any key (${JSON.stringify(st.fol)}: their own agent's only stops at the lock, as no key is open here)`);
  const tp = await p.evaluate(() => window.__mc.tplShown());
  ok(tp.why === 'own' && tp.list.length === 1 && tp.list[0].pid === 'p1' && tp.list[0].people.length === 3, `the attendance template: their own CT people only (${tp.list.map(g => `${g.key} ${g.people.length}`).join(', ')})`);
  await p.screenshot({ path: path.join(out, 'teamline-spv.png') });
  await ctx.close();

  // ---- 3. the manager, Waleed G. (p0)
  ({ ctx, p, T } = await open(b, { id: 'u1', name: 'Waleed G.', username: 'spv.one', role: 'spv', pid: 'p0' }));
  const ml = await p.evaluate(T => { const M = window.__mc; return { A: M.inMyLine(T.A), H: M.inMyLine(T.H), CT: M.inMyLine(T.CT), spv: M.inMyLine('p1'), Z: M.inMyLine(T.Z), CT6: M.inMyLine(T.CT6), self: M.inMyLine('p0') }; }, T);
  ok(ml.A && ml.H && ml.CT && ml.spv && !ml.Z && !ml.CT6 && !ml.self, `a manager: their own agents, their supervisor and his team in; another team out (${JSON.stringify(ml)})`);
  await p.evaluate(([T, k]) => window.__mc.openForm('1to1', T.H, k), [T, K]);
  await p.waitForFunction(() => window.__mc.state.form && !document.getElementById('formSave').hidden);
  await p.click('#formSave');
  const ma = await p.evaluate(([T, k]) => ({ h: window.__mc.editAttDay(T.H, k, 4, 'Absent', 'test'), z: window.__mc.editAttDay(T.Z, k, 4, 'Absent', 'test') }), [T, K]);
  await p.waitForTimeout(50);
  ok((await has(p, `forms/1to1_${K}_${T.H}`)) && ma.h && (await has(p, `att/${K}/edits/${T.H}`)), 'the manager saves a form and an attendance day for an agent of their supervisor');
  ok(!ma.z && (await qw(p, `forms/1to1_${K}_${T.Z}`)) === 'not_in_team' && !(await has(p, `att/${K}/edits/${T.Z}`)), 'not for another manager\'s team');
  const mt = await p.evaluate(() => window.__mc.tplShown());
  ok(mt.list.length === 1 && mt.list[0].pid === 'p1', 'the manager\'s attendance template: their supervisor\'s part');
  await ctx.close();

  // ---- 4. a supervisor beside them, Lama W. (p2); one with nobody under him, Mazen E. (p3)
  ({ ctx, p, T } = await open(b, { id: 'u3', name: 'Lama W.', username: 'spv.three', role: 'spv', pid: 'p2' }));
  const la = await p.evaluate(([T, k]) => ({ z: window.__mc.inMyLine(T.Z), h: window.__mc.inMyLine(T.H), a: window.__mc.inMyLine(T.A), att: window.__mc.editAttDay(T.H, k, 5, 'Absent', 'test') }), [T, K]);
  ok(la.z && !la.h && !la.a && !la.att && !(await has(p, `att/${K}/edits/${T.H}`)) && (await qw(p, `forms/1to1_${K}_${T.A}`)) === 'not_in_team', 'a supervisor beside them: their own team only, none of the manager\'s people');
  await p.evaluate(T => window.__mc.openPerson(T.H), T);
  ok(/Not in your team\./.test(await p.$eval('#personBody', e => e.textContent)), 'the manager\'s agent\'s page: Not in your team');
  const lt = await p.evaluate(() => window.__mc.tplShown());
  ok(lt.why === 'genesys' && !lt.list.length, 'their team is all CC: no template');
  await ctx.close();
  ({ ctx, p, T } = await open(b, { id: 'u5', name: 'Mazen E.', username: 'spv.four', role: 'spv', pid: 'p3' }));
  const nt = await p.evaluate(() => ({ t: window.__mc.tplShown() }));
  ok(nt.t.why === 'nobody' && !nt.t.list.length, 'nobody under him on the roster: no attendance template (every department\'s, with their people and IDs, before)');
  await p.evaluate(() => { const M = window.__mc; M.state.teamTab = 'att'; M.setWs('team'); M.renderWs(); });
  ok(!(await p.$('#teamBody .tplbar')), 'and no template bar on his Team page');
  await ctx.close();

  // ---- 5. an account not linked to a name: the teams the admin gave it; the WFM team: as before
  ({ ctx, p, T } = await open(b, { id: 'u6', name: 'CT lead', username: 'spv.ct', role: 'spv', pid: '', scope: { units: ['Virgin · CT'] } }));
  const un = await p.evaluate(T => ({ ct: window.__mc.inMyLine(T.CT6), z: window.__mc.inMyLine(T.Z), t: window.__mc.tplShown() }), T);
  ok(un.ct && !un.z && (await qw(p, `forms/1to1_${K}_${T.CT6}`)) === 'ok' && (await qw(p, `forms/1to1_${K}_${T.Z}`)) === 'not_in_team', 'an account not linked to a name: the CT team the admin gave it, nobody else');
  ok(un.t.list.length === 2 && un.t.list.every(g => g.dep === 'CT'), `its templates: the CT ones (${un.t.list.map(g => g.key).join(', ')})`);
  await ctx.close();
  ({ ctx, p, T } = await open(b, { id: 'u7', name: 'Huda R.', username: 'wfm.one', role: 'user' }));
  const wf = await p.evaluate(T => { const M = window.__mc; M.state.tplOwn = 'p3'; return { z: M.inMyLine(T.Z), r: M.lineRefusal('roster/' + T.Z), t: M.tplShown() }; }, T);
  ok(wf.z && !wf.r && (await qw(p, `att/${K}/edits/${T.Z}`)) === 'ok' && (await qw(p, `roster/${T.Z}`)) === 'ok', 'the WFM analyst: anyone, the roster too, as before');
  ok(wf.t.why === 'unlinked' && wf.t.list.length === 2, 'the WFM team looking at a supervisor with nobody under him: every department\'s template, as before');
  await ctx.close();

  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
