// Edition 2.0, phase 5: supervisors and agents (Master Document 4.5, 4.7).
// 1. The supervisor's Team page opens on a month strip: the one-to-ones deadline (and how far), how many are done (and signed),
//    the objections to answer, the attendance days corrected. Each agent's row says where they are (an objection, days corrected).
// 2. A one-to-one starts written: a suggested action for the agent's weakest KPI (the agent as owner, the review date as due) and
//    the review date a month after the meeting; the supervisor edits it before saving.
// 3. The final on an agent's part starts as Accepted, its comment "Accepted" and editable; the last final of the team offers
//    Finish my team.
// 4. The agent's signature starts typed with their name: checked in the agent's walk (test/flows.cjs, AG1).
// Text stays text; rendering stores nothing. Made-up people only. Usage: node test/spvagent.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const [page0, out = path.join(__dirname, 'out-spvagent')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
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
async function open(b, user, clock) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date(clock));
  await p.addInitScript(([fx, u]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; }, [fixture, user]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  return { ctx, p };
}
const SPV = { id: 'u4', name: 'Rania E.', username: 'spv.one', role: 'spv', pid: 'p0' };
(async () => {
  const b = await chromium.launch();
  const { ctx, p } = await open(b, SPV, '2026-10-06T10:00:00');
  await p.evaluate(STORE);
  const T = await p.evaluate(() => {
    const M = window.__mc, S = M.state, F = window.__FIX__; S.history = F.history; S.finals = F.finals; S.histVer++; S.finVer++; S.wsMonth = '2026-09';
    S.cycles['2026-09'] = { k: '2026-09', deadline: '2026-10-09' };
    const team = S.roster.filter(x => x.spv === 'p0' && x.status !== 'Inactive').map(x => x._id);
    M.peopleSet(team.map((pid, i) => ({ id: 'a' + i, name: S.roster.find(x => x._id === pid).name, username: 'agent' + i, role: 'agent', pid })));
    M.setWs('team'); M.renderWs();
    return { team };
  });
  await p.waitForSelector('#teamBody .spvstrip');
  // ---- 1. the month strip and the rows
  const strip = await p.evaluate(() => [...document.querySelectorAll('#teamBody .spvstrip .msx')].map(x => [...x.children].map(c => c.textContent.trim()).join(' ')));
  ok(strip.length === 4 && /^One-to-ones due Fri 9 Oct in 3 days$/i.test(strip[0]) && new RegExp(`^One-to-ones done 0 / ${T.team.length}`).test(strip[1]) && /^Objections/.test(strip[2]) && /^Attendance/.test(strip[3]), `the month strip: ${strip.join(' | ')}`);
  const rec0 = await p.evaluate(() => Object.keys(window.__mem).sort().join('|'));
  ok(rec0 === '', 'rendering the Team page stores nothing');
  // ---- 2. a one-to-one starts written
  const pid = T.team[0], FID = `1to1_2026-09_${pid}`;
  await p.click('#tt-one'); await p.waitForTimeout(300);
  await p.fill(`[data-arrdate="${pid}"]`, '2026-10-06'); await p.click(`[data-arrange="${pid}"]`); await p.waitForTimeout(400);
  await p.click(`[data-openf="${FID}"]`); await p.waitForSelector('#dForm:not([hidden])');
  const F0 = await p.evaluate(() => ({ a0: document.querySelector('#dForm [data-fa="0"][data-k="action"]').value, o0: document.querySelector('#dForm [data-fa="0"][data-k="owner"]').value, d0: (document.querySelector('#dForm [data-fa="0"][data-k="due"]') || {}).value, rev: (document.querySelector('#dForm [data-ff="reviewDate"]') || {}).value, a1: document.querySelector('#dForm [data-fa="1"][data-k="action"]').value }));
  const agentName = await p.evaluate(pid => window.__mc.state.roster.find(x => x._id === pid).name, pid);
  ok(/^(Bring .+ from .+ to .+|Improve .+, now .+|Keep adherence at .+ or above every day)$/.test(F0.a0) && F0.o0 && F0.rev && F0.d0 === F0.rev, `the form starts written: "${F0.a0}" · owner ${F0.o0} · due ${F0.d0}; review date ${F0.rev}${F0.a1 ? `; and "${F0.a1}"` : ''}`);
  // ---- 3. the final starts as Accepted, and the last one offers Finish my team
  await p.click('#dForm [data-fstatus="held"]'); await p.waitForTimeout(200);
  await p.click('#formSave'); await p.waitForTimeout(600);
  await p.evaluate(i => window.__mc.state.db.doc('agent/' + i.split('_')[2] + '/reply/' + i).set({ formId: i, k: '2026-09', kind: '1to1', at: new Date(Date.now() - 60000).toISOString(), name: 'Agent', discussion: 'We went over the holds.', agentComments: 'I will log the outages.' }), FID);
  await p.waitForTimeout(900);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300); await p.click(`[data-openf="${FID}"]`); await p.waitForSelector('#dForm:not([hidden]) [data-fsendfinal]');   // opened again once the agent's part is in, as from My work
  const V = await p.evaluate(() => ({ vd: (document.querySelector('#dForm [data-fvd][aria-pressed="true"]') || {}).dataset, vc: (document.querySelector('#dForm [data-ff="vc"]') || {}).value }));
  ok(V.vd && V.vd.fvd === 'accepted' && V.vc === 'Accepted', `the final starts as Accepted, its comment "${V.vc}" editable`);
  // every other agent of the team done already (their finals sent), so this final is the last one
  await p.evaluate(([team, k, first]) => { const M = window.__mc, S = M.state; for (const pid of team) if (pid !== first) { const id = `1to1_${k}_${pid}`; S.forms.push({ id, kind: '1to1', pid, y: 2026, m: 9, status: 'held', date: '2026-10-05', agent: { name: 'X' }, verdict: { d: 'accepted', comment: 'Accepted', at: '2026-10-05T09:00:00Z' } }); } }, [T.team, '2026-09', pid]);
  await p.click('#dForm [data-fsendfinal]'); await p.waitForTimeout(800);
  const t1 = await p.evaluate(() => ({ msg: document.getElementById('toastMsg').textContent, act: (document.getElementById('toastAct') || {}).textContent || '' }));
  ok(/Every one-to-one of your team is done: finish your team now\?/.test(t1.msg) && /Finish my team/i.test(t1.act), `the last final offers Finish my team ("${t1.msg}" · ${t1.act})`);
  await ctx.close();
  // ---- 4. the agent's signature starting typed with their name is checked in the agent's own walk (flows, AG1)
  ok(!errs.length, errs.length ? `page errors: ${errs.join(' | ')}` : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
