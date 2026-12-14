// People's own sources (14 December 2026, agreed with the senior manager), in the browser, made-up people (test/fixture.js):
// 1. Settings › Scorecards, new rules from September: a leader's Team Performance from whole departments (Virgin · CC) instead of
//    the people under them. September's Team Performance is the average final % of every Virgin CC agent with one; July (the rules
//    before) keeps the people under them; "How this was counted" names the department. Undo puts it back, Redo again.
// 2. Values that come by email: a KPI of an agent's scorecard ticked as by email takes only the value typed by hand. Until it is
//    typed, it has no value ("comes by email: not typed yet"), whatever the system had; typed, it counts.
// 3. The WFM analyst's My work (and the bell): "Values that come by email, not typed yet" names the agent and the KPI until it is
//    typed; "KPI values missing" names every other KPI with no value; both open Review › KPI results.
// Usage: node test/psrc.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8'), [page0, out = path.join(__dirname, 'out-psrc')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const STORE = () => {
  const S = window.__mc.state, mem = {}, subs = [], cp = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  const snap = p => ({ docs: Object.keys(mem).filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).map(k => ({ id: k.slice(p.length + 1), data: () => cp(mem[k]) })) });
  const tell = id => subs.forEach(x => { if (id.startsWith(x.p + '/') && !id.slice(x.p.length + 1).includes('/')) setTimeout(() => x.cb(snap(x.p)), 0); });
  S.db = { local: true, persistent: true, problems: () => [], doc: id => ({ set: async v => { mem[id] = cp(v); tell(id); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...cp(v) }; tell(id); }, delete: async () => { delete mem[id]; tell(id); }, get: async () => ({ exists: id in mem, data: () => cp(mem[id]) }) }),
    collection: p => ({ onSnapshot: cb => { subs.push({ p, cb }); setTimeout(() => cb(snap(p)), 0); return () => {}; }, get: async () => snap(p) }) };
  window.__mem = mem;
};
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-10-06T10:00:00'));
  await p.addInitScript(([fx]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = { id: 'u0', name: 'Admin A.', username: 'admin.a', role: 'admin' }; try { localStorage.setItem('mc-today-toast:u0', new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } }, [fixture]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  await p.evaluate(STORE);
  // the history, with a made-up leader (the fixture's supervisor p3, on the OP scorecard: Team Performance) in July and September
  const T = await p.evaluate(() => {
    const M = window.__mc, S = M.state, F = window.__FIX__, H = JSON.parse(JSON.stringify(F.history)), L = S.roster.find(x => x._id === 'p3');
    for (const k of ['2026-07', '2026-09']) { const base = H[k].rows.find(r => r.team === 'CC'); H[k].rows.push({ ...base, n: L.name, id: L.nid, team: 'OP', brand: L.brand, kc: undefined, kpi: undefined, kv: undefined, kx: undefined, fin: undefined }); }
    S.history = H; S.finals = F.finals; S.histVer++; S.finVer++;
    const A = S.roster.find(x => x.team === 'CC' && x.brand === 'Virgin' && x.status !== 'Inactive' && x.spv && x.spv !== 'p3' && M.rowsByPid('2026-09').get(x._id));
    return { lead: L.name, agent: { id: A._id, name: A.name } };
  });
  const tp = k => p.evaluate(k => { const M = window.__mc, r = M.rowsByPid(k).get('p3'); return r && r.kv ? r.kv.tperf : null; }, k);
  const meanOf = (k, f) => p.evaluate(([k, f]) => { const M = window.__mc, S = window.__mc.state, map = M.rowsByPid(k), L = [];
    for (const [pid, r] of map) { const q = S.roster.find(x => x._id === pid); if (!q || pid === 'p3' || !r || !r.kc || typeof r.fin !== 'number') continue; if (f === 'unit' ? `${q.brand} · ${q.team}` === 'Virgin · CC' : M.teamAll('p3').some(x => x._id === pid)) L.push(r.fin); }
    return L.length ? L.reduce((a, v) => a + v, 0) / L.length : null; }, [k, f]);
  const sep0 = await tp('2026-09'), team9 = await meanOf('2026-09', 'team'), jul0 = await tp('2026-07');
  ok(sep0 != null && Math.abs(sep0 - team9) < 1e-9, `before: ${T.lead}'s Team Performance is the people under them (Sep ${(sep0 * 100).toFixed(2)}%)`);
  // ---- 1. new rules from September, the leader's Team Performance from Virgin · CC
  await p.evaluate(() => window.__mc.openRules()); await p.waitForSelector('#dScore:not([hidden]) #ruleFrom');
  await p.selectOption('#ruleFrom', '2026-09'); await p.click('#ruleNew'); await p.waitForTimeout(400);
  await p.waitForSelector('#pplSrc [data-psrcwho="tp"]');
  await p.selectOption('#pplSrc [data-psrcwho="tp"]', 'p3'); await p.waitForTimeout(200);
  await p.check('#pplSrc [data-psrcunit="Virgin · CC"]'); await p.click('#pplSrc [data-psrcadd="tperf"]'); await p.waitForTimeout(500);
  const sep1 = await tp('2026-09'), unit9 = await meanOf('2026-09', 'unit'), jul1 = await tp('2026-07');
  const listed = await p.$eval('#pplSrc', el => el.innerText.replace(/\s+/g, ' '));
  ok(Math.abs(sep1 - unit9) < 1e-9 && Math.abs(sep1 - sep0) > 1e-6, `September: the average final % of every Virgin CC agent (${(sep1 * 100).toFixed(2)}%), no longer their own people (${(sep0 * 100).toFixed(2)}%)`);
  ok(jul1 === jul0, `July, under the rules before, keeps the people under them (${jul1 == null ? '–' : (jul1 * 100).toFixed(2) + '%'})`);
  ok(new RegExp(`${T.lead.replace('.', '\\.')} Virgin · CC`).test(listed), `the drawer lists it: "${(listed.match(/Team Performance from whole departments.{0,80}/) || [''])[0]}"`);
  await p.evaluate(() => document.querySelectorAll('aside.drawer:not([hidden]) [data-close]').forEach(x => x.click())); await p.waitForTimeout(200);
  await p.evaluate(() => { window.__mc.state.wsMonth = '2026-09'; window.__mc.openPerson('p3'); }); await p.waitForTimeout(500);
  const how = await p.evaluate(() => { document.querySelectorAll('#personBody details.howdet').forEach(d => { d.open = true; }); return (document.getElementById('personBody') || {}).innerText || ''; });
  ok(/the average final % of Virgin · CC/.test(how), 'How this was counted names the department');
  await p.evaluate(() => document.querySelectorAll('aside.drawer:not([hidden]) [data-close]').forEach(x => x.click())); await p.waitForTimeout(200);
  await p.evaluate(() => window.__mc.undo()); await p.waitForTimeout(400);
  const und = await tp('2026-09');
  await p.evaluate(() => window.__mc.redo()); await p.waitForTimeout(400);
  const red = await tp('2026-09');
  ok(Math.abs(und - sep0) < 1e-9 && Math.abs(red - sep1) < 1e-9, `Undo puts the people under them back (${(und * 100).toFixed(2)}%), Redo the department (${(red * 100).toFixed(2)}%)`);
  // ---- 2. a value that comes by email: DRC-CSAT of a made-up agent, in the same rules
  const kpis = () => p.evaluate(id => { const r = window.__mc.rowsByPid('2026-09').get(id); return { csat: (r.kpi || []).find(t => t[0] === 'DRC-CSAT') || null, fin: r.fin, kv: r.kv ? r.kv.csat : undefined }; }, T.agent.id);
  const c0 = await kpis();
  await p.evaluate(() => window.__mc.openRules('2026-09')); await p.waitForSelector('#pplSrc [data-psrcwho="em"]');
  await p.selectOption('#pplSrc [data-psrcwho="em"]', T.agent.id); await p.waitForTimeout(200);
  await p.check('#pplSrc [data-psrckpi="csat"]'); await p.click('#pplSrc [data-psrcadd="email"]'); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelectorAll('aside.drawer:not([hidden]) [data-close]').forEach(x => x.click())); await p.waitForTimeout(200);
  // the system had a value for it (made up here: the month's CSAT on Quality), which no longer counts for them
  await p.evaluate(() => { const S = window.__mc.state; S.quality['2026-09'] = { ...(S.quality['2026-09'] || {}), csat: 0.9 }; S.qualityVer++; });
  const c1 = await kpis();
  ok(c1.csat && c1.csat[4] == null && /comes by email: not typed yet/.test(c1.csat[5]) && c1.kv === undefined, `${T.agent.name}'s DRC-CSAT comes by email: no value until typed ("${c1.csat && c1.csat[5]}"), though the month's CSAT is in`);
  const todo1 = await p.evaluate(() => window.__mc.todayItems().map(x => ({ t: x.t, s: x.s, go: x.go, bell: x.bell, cls: x.cls })));
  const em1 = todo1.find(x => /^Values that come by email, not typed yet · Sep 2026$/.test(x.t)), miss1 = todo1.find(x => /^KPI values missing for \d+ (person|people) · Sep 2026$/.test(x.t));
  ok(em1 && em1.s === `${T.agent.name}: DRC-CSAT` && em1.bell && em1.cls === 'todo' && em1.go === 'kpi@2026-09', `My work: "${em1 && em1.t}" — ${em1 && em1.s}`);
  ok(miss1 && /Quality Observations: /.test(miss1.s) && miss1.bell && miss1.cls === 'todo', `My work: "${miss1 && miss1.t}" — ${(miss1 && miss1.s || '').slice(0, 90)}…`);
  const bellN = await p.evaluate(() => { window.__mc.renderWs(); const b = document.getElementById('bellN'); return b && !b.hidden ? +b.textContent : 0; });
  ok(bellN >= 2, `the bell counts them (${bellN})`);
  // typed by hand (from the email): it counts, and the line leaves My work
  await p.evaluate(id => { const S = window.__mc.state; S.khand['2026-09'] = { ...(S.khand['2026-09'] || {}), [id]: { csat: 0.88 } }; S.kxVer++; }, T.agent.id);
  const c2 = await kpis(), todo2 = await p.evaluate(() => window.__mc.todayItems().map(x => x.t));
  ok(c2.kv === 0.88 && c2.csat[4] != null && !todo2.some(t => /^Values that come by email/.test(t)), `typed (88%): DRC-CSAT ranks ${c2.csat[4]}, and the line is gone from My work`);
  await p.evaluate(() => window.__mc.todayGo('kpi@2026-09')); await p.waitForTimeout(300);
  const at = await p.evaluate(() => ({ ws: window.__mc.state.ws, step: window.__mc.state.step, tab: window.__mc.state.tab }));
  ok(at.ws === 'build' && at.step === 'review' && at.tab === 'kpi', `the line opens Review › KPI results (${at.ws} › ${at.step} › ${at.tab})`);
  ok(c0.csat && c0.csat[0] === 'DRC-CSAT', 'the agent\'s scorecard has DRC-CSAT');
  const saved = await p.evaluate(() => { const r = window.__mem['rules/2026-09']; return r ? { tperf: Object.keys(r.cards.tperf || {}), email: Object.keys(r.cards.email || {}) } : null; });
  ok(saved && saved.tperf.join() === 'p3' && saved.email.join() === T.agent.id, `kept with the rules from September (rules/2026-09: Team Performance ${saved && saved.tperf.join()}, by email ${saved && saved.email.join()})`);
  ok(!errs.length, errs.length ? `page errors: ${errs.join(' | ')}` : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
