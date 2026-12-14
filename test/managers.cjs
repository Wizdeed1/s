// Managers over supervisors (13 December 2026): on the roster's Supervisor column a manager leads supervisors, who lead agents.
// 1. A manager's account (the Supervisor role, linked to the manager) has everyone under them: their own people and their
//    supervisors' teams, each agent with their supervisor under their name, and a Supervisor filter (the people they lead, or one
//    supervisor's team) that the tiles follow. Finish my team still counts the people they lead themselves.
// 2. The manager can act on anyone under them: open the agent's panel, correct an attendance day, answer an objection, approve an
//    agent's account; a supervisor beside them cannot, and their to-dos stay with their own people.
// 3. A supervisor with agents only sees what they saw before (no filter, no supervisor line); the senior manager picking the
//    manager on the Team page sees the whole department.
// 4. The Teams Distribution, pasted, changes the Supervisor column with one Undo (and Redo).
// Made-up people only (the synthetic fixture). Usage: node test/managers.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const [page0, out = path.join(__dirname, 'out-managers')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const errs = [];
const STORE = () => {
  const S = window.__mc.state, mem = {}, subs = [], cp = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  const snap = p => ({ docs: Object.keys(mem).filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).map(k => ({ id: k.slice(p.length + 1), data: () => cp(mem[k]) })) });
  const tell = id => subs.forEach(x => { if (id.startsWith(x.p + '/') && !id.slice(x.p.length + 1).includes('/')) setTimeout(() => x.cb(snap(x.p)), 0); });
  S.db = { local: true, persistent: true, problems: () => [], doc: id => ({ set: async v => { mem[id] = cp(v); tell(id); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...cp(v) }; tell(id); }, delete: async () => { delete mem[id]; tell(id); }, get: async () => ({ exists: id in mem, data: () => cp(mem[id]) }) }),
    collection: p => ({ onSnapshot: cb => { subs.push({ p, cb }); setTimeout(() => cb(snap(p)), 0); return () => {}; }, get: async () => snap(p) }) };
  window.__mem = mem;
};
// the fixture's first supervisors: p0 becomes a manager over p1 and p2 (who keep their own agents)
const ROSTER = () => { const R = window.__FIX__.roster.map(x => ({ ...x })); R[1].spv = 'p0'; R[2].spv = 'p0'; return R; };
async function open(b, user) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-10-06T10:00:00'));
  await p.addInitScript(([fx, u, rs]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = (0, eval)(rs)(); window.__mcUser = u; try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } }, [fixture, user, `(${ROSTER})`]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  await p.evaluate(STORE);
  await p.evaluate(() => { const M = window.__mc, S = M.state, F = window.__FIX__; S.history = F.history; S.finals = F.finals; S.histVer++; S.finVer++; S.wsMonth = '2026-09'; });
  return { ctx, p };
}
const K = '2026-09';
const team = async (p, tab) => { await p.evaluate(t => { const M = window.__mc; M.state.teamTab = t || 'agents'; M.setWs('team'); M.renderWs(); }, tab); await p.waitForSelector('#teamBody .tiles'); };
const tileAgents = p => p.$eval('#teamBody .tiles', el => { const t = [...el.querySelectorAll('.tile')].find(x => (x.querySelector('.tl') || {}).textContent === 'agents'); return t ? parseInt(t.querySelector('b').textContent, 10) : NaN; });
(async () => {
  const b = await chromium.launch();
  // ---- 1. the manager
  const MGR = { id: 'u7', name: 'Manager M.', username: 'mgr.one', role: 'spv', pid: 'p0' };
  let { ctx, p } = await open(b, MGR);
  const T = await p.evaluate(() => {
    const M = window.__mc, S = M.state, act = x => x.status !== 'Inactive', name = id => S.roster.find(x => x._id === id).name;
    const direct = S.roster.filter(x => x.spv === 'p0' && x.name), all = M.teamAll('p0'), mine = M.myTeam();
    const sub1 = S.roster.filter(x => x.spv === 'p1' && x.name), sub2 = S.roster.filter(x => x.spv === 'p2' && x.name);
    return { direct: direct.map(x => x._id), directAct: direct.filter(act).length, all: all.map(x => x._id), mine: mine.map(x => x._id), sub1: sub1.map(x => x._id), sub2: sub2.map(x => x._id),
      sub1All: M.teamAll('p1').length, n1: name('p1'), n2: name('p2'), peer: S.roster.filter(x => x.spv === 'p3' && x.status !== 'Inactive').map(x => x._id) };
  });
  const want = new Set([...T.direct, ...T.sub1, ...T.sub2]);
  ok(T.mine.length === want.size && T.mine.every(id => want.has(id)) && T.direct.includes('p1') && T.direct.includes('p2'), `the manager's people: ${T.direct.length} they lead (with 2 supervisors) and ${T.sub1.length} + ${T.sub2.length} in the supervisors' teams = ${T.mine.length}`);
  await team(p);
  const n0 = await tileAgents(p);
  const sel = await p.$$eval('#teamBody [data-wsspv] option', L => L.map(o => o.textContent.trim()));
  ok(n0 === T.all.length && sel.length === 4 && sel[0] === 'Everyone under you' && /^The people you lead \(\d+\)$/.test(sel[1]) && sel.slice(2).every(t => /'s team \(\d+\)$/.test(t)), `the Team page: ${n0} agents, and a Supervisor filter (${sel.join(' · ')})`);
  const lines = await p.$$eval('#teamAgents tbody tr .spvl', L => L.length), rows = await p.$$eval('#teamAgents tbody tr', L => L.length);
  ok(rows > 0 && lines === rows, `each agent shows their supervisor under their name (${lines} of ${rows} rows)`);
  const sub = await p.$eval('#teamSub', el => el.textContent);
  ok(/^Everyone under you/.test(sub) && /Finish my team counts the people you lead yourself/.test(sub), `the heading says what the page holds: "${sub.slice(0, 60)}…"`);
  await p.selectOption('#teamBody [data-wsspv]', 'p1'); await p.waitForTimeout(300);
  const n1 = await tileAgents(p), chip = await p.$$eval('#teamBody .fpill', L => L.map(x => x.textContent.trim()));
  ok(n1 === T.sub1All && chip.some(t => t === `Supervisor: ${T.n1}`), `filtered to ${T.n1}'s team: ${n1} agents, the chip "Supervisor: ${T.n1}"`);
  await p.selectOption('#teamBody [data-wsspv]', 'p0'); await p.waitForTimeout(300);
  const n2 = await tileAgents(p);
  ok(n2 === T.direct.length, `filtered to the people they lead: ${n2}`);
  await p.click('#teamBody [data-tclear="spv"]'); await p.waitForTimeout(300);
  ok(await tileAgents(p) === T.all.length, 'Clear brings everyone back');
  const fin = await p.$eval('#teamBar [data-spvdone]', el => el.textContent.trim()), why = await p.$eval('#finWhy', el => el.textContent);
  ok(new RegExp(`0/${T.directAct}$`).test(fin) && /with the people you lead still to do/.test(why), `Finish my team counts the ${T.directAct} people they lead ("${fin}" · "${why}")`);
  // ---- 2. acting on someone in a supervisor's team
  const ag = T.sub1[0];
  await p.evaluate(id => window.__mc.openPerson(id), ag); await p.waitForTimeout(400);
  const pb = await p.$eval('#personBody', el => el.textContent);
  ok(!/Not in your team/.test(pb) && pb.length > 40, 'the manager opens the panel of an agent in a supervisor\'s team');
  await p.evaluate(() => document.querySelectorAll('aside.drawer:not([hidden]) [data-close]').forEach(x => x.click()));
  const att = await p.evaluate(([id, k]) => window.__mc.editAttDay(id, k, 3, 'Absent', 'test'), [ag, K]);
  ok(att === true, 'the manager corrects an attendance day of an agent in a supervisor\'s team');
  const O = { id: 'o-t1', pid: ag, k: K, status: 'open', at: '2026-10-05T09:00:00Z', name: 'Agent', item: { kind: 'att', day: 3 } };
  const c1 = await p.evaluate(o => window.__mc.objCan(o), O);
  ok(c1.answer && !c1.mine, `the manager can answer the objection, which stays the supervisor's to-do (answer ${c1.answer}, mine ${c1.mine})`);
  const tm = await p.evaluate(k => window.__mc.todayItems(k).length, K).catch(() => -1);
  ok(tm >= 0, 'the manager\'s My work builds');
  await p.evaluate(() => { window.__mc.state.objs.clear(); });
  // an agent who made an account and chose a supervisor under the manager waits for the manager's approval too
  const W = [{ id: 'acct-x', name: 'New Agent', username: 'new.agent', role: 'pending', kind: 'agent', wantSpv: 'p1' }];
  const wm = await p.evaluate(w => { window.__mc.state.people = w; return window.__mc.waitingList('p0').map(a => a.id); }, W);
  ok(wm.includes('acct-x'), 'an agent waiting for a supervisor under the manager is on the manager\'s Waiting for approval');
  await p.screenshot({ path: path.join(out, 'managers-team.png') });
  await ctx.close();
  // ---- the supervisor beside them: none of it
  ({ ctx, p } = await open(b, { id: 'u8', name: 'Peer P.', username: 'peer.one', role: 'spv', pid: 'p3' }));
  const att2 = await p.evaluate(([id, k]) => window.__mc.editAttDay(id, k, 4, 'Absent', 'test'), [ag, K]), t2 = await p.$eval('#toastMsg', el => el.textContent);
  ok(att2 === false && /Only the agent's supervisor, or a manager above them, can change attendance/.test(t2), `a supervisor outside the department cannot correct it ("${t2}")`);
  const c2 = await p.evaluate(o => window.__mc.objCan(o), O);
  ok(!c2.answer, 'nor answer the objection');
  const wp = await p.evaluate(w => { window.__mc.state.people = w; return window.__mc.waitingList('p3').map(a => a.id); }, W);
  ok(!wp.includes('acct-x'), 'nor see the agent waiting for that department');
  const pm = await p.evaluate(() => window.__mc.myTeam().map(x => x._id));
  ok(pm.length === T.peer.length + (await p.evaluate(() => window.__mc.state.roster.filter(x => x.spv === 'p3' && x.status === 'Inactive').length)) && pm.every(id => !want.has(id)), `their own team only (${pm.length})`);
  await ctx.close();
  // ---- 3. a supervisor with agents only: as before
  ({ ctx, p } = await open(b, { id: 'u9', name: 'Sup S.', username: 'sup.one', role: 'spv', pid: 'p1' }));
  await team(p);
  const s1 = await p.evaluate(() => ({ mine: window.__mc.myTeam().length, sel: document.querySelectorAll('#teamBody [data-wsspv]').length, spvl: document.querySelectorAll('#teamAgents tbody tr .spvl').length, sub: document.getElementById('teamSub').textContent }));
  ok(s1.mine === T.sub1.length && !s1.sel && !s1.spvl && /^Each agent's performance/.test(s1.sub), `a supervisor of agents sees their ${s1.mine} agents, no filter, no supervisor line`);
  const c3 = await p.evaluate(o => window.__mc.objCan(o), O);
  ok(c3.answer && c3.mine, 'the objection is theirs to answer and on their to-dos');
  await ctx.close();
  // ---- the senior manager picks the manager
  ({ ctx, p } = await open(b, { id: 'u10', name: 'Senior S.', username: 'senior.one', role: 'senior' }));
  await p.evaluate(() => { window.__mc.state.wsSpv = 'p0'; }); await team(p);
  ok(await tileAgents(p) === T.all.length, `the senior manager picking the manager sees the whole department (${T.all.length})`);
  const opt = await p.$eval(`#teamBody [data-wsspv] option[value="p0"]`, el => el.textContent);
  ok(new RegExp(`\\(${T.all.length - (await p.evaluate(() => window.__mc.teamAll('p0').filter(x => x.status === 'Inactive').length))}\\)$`).test(opt), `the picker counts the active people under the manager ("${opt}")`);
  // the other Supervisor filters take everyone under the manager too: Results and the WFM team's Agents table list the people with a
  // row in the month, so the manager's filter holds the two supervisors' teams (before 14 December it held their own 16 only)
  const F = await p.evaluate(k => { const M = window.__mc, map = M.rowsByPid(k), n = L => L.filter(x => map.get(x._id)).length;
    return { all: n(M.teamAll('p0')), sub1: n(M.teamAll('p1')), direct: n(M.state.roster.filter(x => x.spv === 'p0')) }; }, K);
  const tileOf = (sel, label) => p.$eval(sel, (el, l) => { const t = [...el.querySelectorAll('.tile')].find(x => (x.querySelector('.tl') || {}).textContent === l); return t ? parseInt(t.querySelector('b').textContent.replace(/,/g, ''), 10) : NaN; }, label);
  const res = {};
  for (const sp of ['p0', 'p1']) { await p.evaluate(s => { const M = window.__mc; M.state.resSpv = s; M.setWs('results'); M.renderWs(); }, sp); await p.waitForSelector('#resultsBody .tiles'); res[sp] = await tileOf('#resultsBody .tiles', 'agents shown'); }
  ok(res.p0 === F.all && res.p1 === F.sub1 && F.all > F.direct, `Results filtered by the manager: ${res.p0} (everyone under them, not their own ${F.direct}); by a supervisor: ${res.p1}`);
  await p.evaluate(() => { const M = window.__mc; M.state.resSpv = ''; M.state.agSpv = 'p0'; M.state.wfmTab = 'agents'; M.setWs('wfm'); M.renderWs(); }); await p.waitForSelector('#wfmBody .tiles');
  const agN = await tileOf('#wfmBody .tiles', 'agents');
  ok(agN === F.all, `the Agents table filtered by the manager: ${agN} agents`);
  await p.evaluate(() => { window.__mc.state.agSpv = ''; });
  // search: a measure for the manager's team ("adherence" and the manager's first name) counts everyone under them
  const mgrName = await p.evaluate(() => window.__mc.state.roster.find(x => x._id === 'p0').name), reName = mgrName.replace(/[.]/g, '\\.');
  await p.keyboard.press('Control+k'); await p.waitForSelector('#findQ'); await p.fill('#findQ', `adherence ${mgrName.split(' ')[0]}`); await p.waitForTimeout(1200);
  const fa = await p.evaluate(() => (document.getElementById('findQ').closest('[role="dialog"], dialog, aside, section') || document.body).innerText.replace(/\s+/g, ' '));
  ok(new RegExp(`${reName}'s team · ${F.all} agents`).test(fa), `search scoped to the manager's team: "${(fa.match(new RegExp(`Lowest adherence[^·]*· ${reName}'s team · \\d+ agents`)) || [''])[0]}"`);
  await p.keyboard.press('Escape');
  await ctx.close();
  // ---- 4. the Teams Distribution, pasted, with one Undo
  ({ ctx, p } = await open(b, { id: 'u0', name: 'Admin A.', username: 'admin.a', role: 'admin' }));
  // the team lead by first name, as the Teams Distribution email writes it (one whose first name nobody else has); the agent by a
  // name nobody else shares (the fixture's made-up names repeat first names, which the tool rightly will not guess between)
  const D = await p.evaluate(() => { const S = window.__mc.state, first = n => n.split(' ')[0], a = S.roster.find(x => x.spv === 'p1' && x.status !== 'Inactive');
    a.name = 'Zubair Q.';
    const lead = y => ['MG', 'OP', 'QA', 'TS', 'WF'].includes(y.team), s2 = S.roster.filter(x => /^p([2-9]|1[01])$/.test(x._id)).find(x => S.roster.filter(y => lead(y) && first(y.name) === first(x.name)).length === 1);
    return { id: a._id, n: a.name, lead: first(s2.name), lid: s2._id }; });
  await p.evaluate(() => window.__mc.openDistPaste()); await p.waitForSelector('#distText');
  await p.fill('#distText', `Name\tSupervisor\n${D.n}\t${D.lead}`); await p.click('#distRead'); await p.waitForTimeout(300);
  const conf = await p.$eval('#confirmBody', el => el.textContent);
  ok(/1\s*supervisor changes/.test(conf.replace(/\s+/g, " ")), `the paste shows the change first (${conf.replace(/\s+/g, " ").slice(0, 160)})`);
  await p.click('#confirmOk'); await p.waitForTimeout(400);
  const after = await p.evaluate(id => window.__mc.state.roster.find(x => x._id === id).spv, D.id), tu = await p.evaluate(() => ({ msg: document.getElementById('toastMsg').textContent, act: (document.getElementById('toastAct') || {}).textContent || '' }));
  ok(after === D.lid && /Supervisors updated for 1 person/.test(tu.msg) && /Undo/.test(tu.act), `applied: ${D.n} now under ${D.lead} ("${tu.msg}" · ${tu.act})`);
  await p.evaluate(() => window.__mc.undo()); await p.waitForTimeout(300);
  const undone = await p.evaluate(id => window.__mc.state.roster.find(x => x._id === id).spv, D.id);
  await p.evaluate(() => window.__mc.redo()); await p.waitForTimeout(300);
  const redone = await p.evaluate(id => window.__mc.state.roster.find(x => x._id === id).spv, D.id);
  ok(undone === 'p1' && redone === D.lid, `Undo puts the supervisor back (${undone}), Redo again (${redone})`);
  await ctx.close();
  ok(!errs.length, errs.length ? `page errors: ${errs.join(' | ')}` : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
