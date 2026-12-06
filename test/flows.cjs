// The flows walked after UX round 2's build (docs/UX-ROUND-2.md, section 13), kept as a test. First the walks themselves, with
// every check they make (tools/ux/walk_jobs.cjs): Match system names, Duplicates, Reconcile with the old Excel, vacation cover,
// Saved uploads, opening the shared data the first time and a second person's access, and an agent's one-to-one (their part,
// the supervisor's final, the signature, an objection and its answer). Then what the walks found, fixed and kept fixed: a saved
// file moved back to the month Build holds is back in Build; a final sent closes its form's history (Ctrl Z never takes it back
// from the agent); an objection's correction closes the agent's month's attendance history; a backup imported closes the
// history; an Undo already on its way when its records are closed does not run. Then R15 and R16 in Match (the not-found list
// by team, the finder) and R19 (in the second person's walk: the admin's bell number). Last, Match and Duplicates' other actions, each done, undone and redone: Not this person, a free Use, a field of a
// duplicate's card, Remove, These are different people. Made-up people and the made-up exports only.
// Usage: node test/flows.cjs page.html exportsDir outDir
const fs = require('node:fs'), path = require('node:path');
const [page0, exp, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
process.env.UX_EXPORTS = path.resolve(exp); process.env.UX_DIR = path.resolve(out);   // the walks' files go to outDir
const { walk, chromium } = require('../tools/ux/walk_lib.cjs'), { JOBS } = require('../tools/ux/walk_jobs.cjs');
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8'), page = path.resolve(page0);
const files = fs.readdirSync(exp).filter(f => /\.(csv|xlsx)$/i.test(f) && !/^Book1/.test(f)).map(f => path.join(exp, f));
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const errs = [];
const USER = { id: 'u1', name: 'Yousef T.', username: 'yousef.t', role: 'user' }, SPV = { id: 'u4', name: '', username: 'spv.one', role: 'spv', pid: 'p0' };
/** a shared store in memory, live as the real one (its listeners are called after each write) */
const STORE = () => {
  const S = window.__mc.state, mem = {}, subs = [], cp = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  const snap = p => ({ docs: Object.keys(mem).filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).map(k => ({ id: k.slice(p.length + 1), data: () => cp(mem[k]) })) });
  const tell = id => subs.forEach(x => { if (id.startsWith(x.p + '/') && !id.slice(x.p.length + 1).includes('/')) setTimeout(() => x.cb(snap(x.p)), 0); });
  S.db = { local: true, persistent: true, doc: id => ({ set: async v => { mem[id] = cp(v); tell(id); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...cp(v) }; tell(id); }, delete: async () => { delete mem[id]; tell(id); }, get: async () => ({ exists: id in mem, data: () => cp(mem[id]) }) }),
    collection: p => ({ onSnapshot: cb => { subs.push({ p, cb }); setTimeout(() => cb(snap(p)), 0); return () => {}; }, get: async () => snap(p) }) };
  window.__mem = mem;
};
async function open(b, user, clock) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  if (clock) await p.clock.setFixedTime(new Date(clock));
  await p.addInitScript(([fx, u]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; }, [fixture, user]);
  await p.goto('file://' + page); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  return { ctx, p };
}
const labels = p => p.evaluate(() => window.__mc.undoLabels());
const key = async (p, k) => { await p.keyboard.press(k); await p.waitForTimeout(500); };
/** the month's exports dropped on Import (September; the history without it), as the walks do */
async function month(p) {
  await p.evaluate(() => { const S = window.__mc.state, F = window.__FIX__; S.history = Object.fromEntries(Object.entries(F.history).filter(([k]) => k !== '2026-09')); S.finals = F.finals; S.histVer++; S.finVer++; S.wsMonth = '2026-09'; window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', files);
  await p.waitForFunction(() => window.__mc.state.ctx && Object.keys(window.__mc.state.slots).length >= 4 && !window.__mc.state.pending.length, null, { timeout: 60000 });
}
(async () => {
  const b = await chromium.launch();
  // ---- 1. the walks, each with its own checks (FLOWS_NOWALKS=1 leaves them out, for a quick run of the rest)
  for (const id of process.env.FLOWS_NOWALKS ? [] : ['MN1', 'DU1', 'RC1', 'VC1', 'SU1', 'OD1', 'OD2', 'AG1']) {
    const def = JOBS.find(j => j.id === id), r = await walk(b, def, { page });
    console.log(`${id}: ${def.job}`);
    for (const c of r.checks) ok(c.ok, `  ${c.what}`);
    ok(r.ok && !r.err, `${id} walked to the end${r.err ? ` (${r.err})` : ''}: ${r.clicks} clicks, ${r.keys} keys, ${r.decisions.length} decisions`);
    if (r.errs.length) ok(false, `${id}: page errors: ${r.errs.join(' | ')}`);
  }

  // ---- 2. a saved file moved to another month by mistake, then back: it is back in Build (it used to stay out, with the month
  // saying "in Build now" and no way to load it but dropping it again)
  {
    const { ctx, p } = await open(b, USER, '2026-10-20T10:00:00');
    await p.evaluate(() => window.__mc.setStep('import'));
    await p.setInputFiles('#picker', files);
    await p.waitForFunction(() => Object.keys(window.__mc.state.slots).length >= 4 && window.__mc.state.ctx, null, { timeout: 60000 });
    await p.waitForFunction(() => document.querySelectorAll('#upCard .uplist li').length >= 4, null, { timeout: 30000 });
    await p.click('#upCard summary'); await p.waitForTimeout(200);   // Saved uploads is folded away on Import
    const slots = () => p.evaluate(() => Object.keys(window.__mc.state.slots).sort().join(','));
    const all = await slots(), sel = await p.$('#upCard [data-upk]'), id = await sel.getAttribute('data-upk'), was = await sel.evaluate(el => el.value);
    const other = await sel.evaluate(el => [...el.options].map(o => o.value).find(v => v !== el.value));
    await sel.selectOption(other); await p.waitForTimeout(600);
    const s1 = await slots();
    ok(s1.split(',').length === all.split(',').length - 1, `moved to ${other}: it leaves Build (${s1})`);
    await p.selectOption(`#upCard [data-upk="${id}"]`, was); await p.waitForTimeout(1500);
    ok(await slots() === all && /back in Build/.test(await p.textContent('#toastMsg')), `moved back to ${was}: it is back in Build, and the message says so (${await slots()})`);
    ok(await p.evaluate(() => !document.querySelector('#upCard [data-upload]')), 'the month is in Build whole again (nothing left to load)');
    await ctx.close();
  }

  // ---- 3. one supervisor session: the one-to-one saved (in the history), the agent's part comes in, the final sent. The final
  // closes the form's history: Ctrl Z used to undo the earlier save and take the final back from the agent's page, unasked.
  // Then an objection on a day of attendance, accepted with the day corrected: the agent's month's earlier edits leave the history.
  {
    const { ctx, p } = await open(b, SPV, '2026-10-05T10:00:00');
    await p.evaluate(STORE);
    await p.evaluate(() => { const M = window.__mc, S = M.state, F = window.__FIX__; S.history = F.history; S.finals = F.finals; S.histVer++; S.finVer++; S.wsMonth = '2026-09';
      M.peopleSet([{ id: 'a12', name: 'Omar H.', username: 'omar.h', role: 'agent', pid: 'p12' }]); M.setWs('team'); M.renderWs(); });
    const FID = '1to1_2026-09_p12';
    await p.click('#tt-one'); await p.waitForTimeout(300);
    await p.fill('[data-arrdate="p12"]', '2026-10-05'); await p.click('[data-arrange="p12"]'); await p.waitForTimeout(400);
    await p.click(`[data-openf="${FID}"]`); await p.waitForSelector('#dForm:not([hidden])');
    await p.click('#dForm [data-fstatus="held"]'); await p.waitForTimeout(200); await p.fill('#dForm [data-ff="date"]', '2026-10-05');
    await p.fill('#dForm [data-fa="0"][data-k="action"]', 'Keep the hold time under a minute');
    await p.click('#formSave'); await p.waitForTimeout(600);
    ok(/One-to-one form of Omar H\. saved/.test((await labels(p)).undo), `the save is in the history (${(await labels(p)).undo})`);
    await p.evaluate(i => window.__mc.state.db.doc('agent/p12/reply/' + i).set({ formId: i, k: '2026-09', kind: '1to1', at: new Date(Date.now() + 1000).toISOString(), name: 'Omar H.', discussion: 'We went over the holds.', agentComments: 'Outages; I will log them.' }), FID);
    await p.waitForTimeout(800);
    await p.click('#dForm [data-fvd="accepted"]'); await p.fill('#dForm [data-ff="vc"]', 'Agreed: log every outage.');
    await p.click('#dForm [data-fsendfinal]'); await p.waitForTimeout(700);
    const fin = () => p.evaluate(i => ({ here: !!((window.__mc.state.forms.find(x => x.id === i) || {}).verdict), agent: !!((window.__mem['agent/p12/forms/' + i] || {}).verdict), kept: !!((window.__mem['forms/' + i] || {}).verdict) }), FID);
    let F = await fin();
    ok(F.here && F.agent && F.kept, 'the final is sent: in the form, in the data and on the agent\'s page');
    ok(!/Omar H\./.test((await labels(p)).undo), `the form's earlier changes left the history (${(await labels(p)).undo})`);
    await key(p, 'Escape'); await key(p, 'Control+z');
    F = await fin();
    ok(F.here && F.agent && F.kept, 'Ctrl Z after the final: the final stays, on the agent\'s page too');
    await key(p, 'Control+y');
    // an attendance edit of Omar's September in the history, another record's change too; then his objection on a day, accepted
    // with the day corrected
    await p.evaluate(() => { const R = window.__mc.undoRecord; R({ label: 'Omar H., day 3: Absent', keys: ['att/2026-09/edits/p12'], month: '2026-09', undo: () => {}, redo: () => {} }); R({ label: 'Another record', keys: ['config/other'], undo: () => {}, redo: () => {} }); });
    const oid = '2026-09_test1';
    await p.evaluate(id => window.__mc.state.db.doc('agent/p12/obj/' + id).set({ id, k: '2026-09', at: new Date().toISOString(), name: 'Omar H.', by: 'Omar H.', spv: 'p0', spvName: 'Waleed G.', item: { kind: 'att', day: 3, value: 'Absent' }, want: 'Attend', text: 'I was at work on the 3rd; my badge was not read at the door.', status: 'open', log: [{ at: new Date().toISOString(), by: 'Omar H.', role: 'agent', what: 'Raised the objection' }] }), oid);
    await p.waitForFunction(id => window.__mc.state.objs && window.__mc.state.objs.has && window.__mc.state.objs.has(id), oid, { timeout: 10000 });
    await p.evaluate(() => { window.__mc.setWs('team'); window.__mc.renderWs(); });
    await p.click('#tt-obj'); await p.waitForTimeout(300);
    await p.click(`[data-objopen="${oid}"]`); await p.waitForSelector('#dObj:not([hidden]) [data-objact="fixatt"]');
    await p.fill('#objNote', 'Your badge read failed; corrected.'); await p.click('#dObj [data-objact="fixatt"]'); await p.waitForTimeout(800);
    const o = await p.evaluate(id => window.__mem['agent/p12/obj/' + id], oid), ed = await p.evaluate(() => window.__mem['att/2026-09/edits/p12']);
    ok(o && o.status === 'fixed' && ed && ed.days && ed.days[3] && ed.days[3].v === 'Attend', 'the objection is accepted and the day corrected');
    const L = await p.evaluate(() => window.__mc.undoList().map(e => e.label));
    ok(!L.some(l => /day 3/.test(l)) && L.includes('Another record'), `the correction closed Omar's month's attendance history, and only that (${L.join(' | ')})`);
    await ctx.close();
  }

  // ---- 4. a backup imported: the data is the backup's, so the history is closed (an Undo would write the old data over it)
  {
    const { ctx, p } = await open(b, USER);
    await p.evaluate(STORE);
    await p.evaluate(() => { const M = window.__mc, S = M.state; M.undoRecord({ label: 'A setting', keys: ['config/settings'], undo: () => {}, redo: () => {} });
      S.bkIn = { name: 'made-up.mcbak', made: '2026-11-01T09:00:00Z', by: 'Test', from: 'Test', recs: [{ path: 'config/settings', body: { made: 'up' } }], cols: [['config', 1]] }; S.wfmTab = 'data'; M.setWs('wfm'); M.renderWs(); });
    await p.waitForSelector('#bkImport'); ok(/A setting/.test((await labels(p)).undo), 'a change in the history before the import');
    await p.click('#bkImport'); await p.waitForTimeout(800);
    ok(await p.evaluate(() => !!window.__mem['config/settings']) && (await labels(p)).undo === 'Nothing to undo', `imported: the history is closed (${(await labels(p)).undo})`);
    // an Undo already on its way (its records being read again) when they are closed: it does not run
    const race = await p.evaluate(async () => { const M = window.__mc; let ran = false; M.undoRecord({ label: 'A change', keys: ['config/race'], undo: () => { ran = true; }, redo: () => {} });
      const run = M.undo(); M.undoClose(['config/race']); const r = await run; return { ran, r, redo: M.undoLabels().redo, toast: document.getElementById('toastMsg').textContent }; });
    ok(!race.ran && race.redo === 'Nothing to redo' && /can no longer be undone/.test(race.toast), `an Undo on its way when its records are closed does not run (${race.toast})`);
    await ctx.close();
  }

  // ---- 5. Match system names and Duplicates: the actions the walks did not press, each done, undone (Ctrl Z) and redone (Ctrl Y)
  {
    const { ctx, p } = await open(b, USER);
    await p.evaluate(() => { const S = window.__mc.state, by = id => S.roster.find(x => x._id === id);
      const h = by('p17'); S.roster.push({ ...JSON.parse(JSON.stringify(h)), _id: 'pdup1', name: h.name.replace(/\.$/, ''), order: 999 });
      const w = by('p19'); w.name = 'Waleed Example Saleh'; S.roster.push({ ...JSON.parse(JSON.stringify(w)), _id: 'pdup2', name: 'Walid Example Saleh', nid: '', order: 1000 });
      S.ver++; window.__mc.refresh(); });
    await month(p);
    await p.evaluate(() => { window.__mc.setWs('build'); window.__mc.setStep('review'); window.__mc.setTab('people'); });
    await p.click('#t-people').catch(() => {}); await p.waitForTimeout(300);
    await p.click('#matchSys'); await p.waitForSelector('#dMatch:not([hidden]) #matchBody', { timeout: 15000 }); await p.waitForTimeout(400);
    // R15: the roster people not found in any export: those of the teams the exports count listed, the others folded, their teams named
    const nf = await p.evaluate(() => { const s = [...document.querySelectorAll('#matchBody .msec')].find(x => /not found in any export/.test(x.querySelector('h3').textContent)); if (!s) return null;
      const d = s.querySelector('details.mfold'); return { badge: +s.querySelector('.badge').textContent, listed: [...s.querySelectorAll(':scope > .mlist > li')].map(li => li.querySelector('small').textContent), folded: d ? [...d.querySelectorAll('li')].map(li => li.querySelector('small').textContent) : [], sum: d ? d.querySelector('summary').textContent : '', open: d ? d.open : null }; });
    const unitsOf = L => new Set(L.map(t => t.split(' · system')[0]));
    ok(nf && nf.listed.length && nf.folded.length && nf.badge === nf.listed.length && nf.open === false && [...unitsOf(nf.listed)].every(u => !unitsOf(nf.folded).has(u)) && /in teams with nobody in these exports/.test(nf.sum),
      `R15: not found in any export: ${nf && nf.listed.length} listed (the exports' teams), ${nf && nf.folded.length} folded: "${nf && nf.sum}"`);
    // R16: the finder beside a name's picker: the likely people, then by name, Genesys name or National ID; a pick ticks the row; Escape closes the finder only
    const k16 = await p.$eval('#matchBody li[data-mk]', li => li.dataset.mk), row16 = `#matchBody li[data-mk="${k16}"]`;
    await p.click(`${row16} [data-mfind]`); await p.waitForTimeout(300);
    const f1 = await p.evaluate(() => ({ focus: !!(document.activeElement && document.activeElement.matches('[data-mfq]')), exp: document.querySelector('[data-mfind][aria-expanded="true"]') !== null }));
    const target = await p.evaluate(() => { const q = window.__mc.state.roster.find(x => x._id === 'p17'); return { id: q._id, name: q.name, nid: String(q.nid || '') }; });
    await p.fill('#matchBody [data-mfq]', target.nid.slice(-6)); await p.waitForTimeout(300);
    const byId = await p.$$eval('#mfList [data-mfto]', L => L.map(x => x.dataset.mfto));
    await p.fill('#matchBody [data-mfq]', target.name); await p.waitForTimeout(300);
    await p.click(`#mfList [data-mfto="${target.id}"]`); await p.waitForTimeout(300);
    const f2 = await p.evaluate(r => ({ sel: document.querySelector(`${r} [data-mpid]`).value, on: document.querySelector(`${r} [data-mon]`).checked, panel: !!document.querySelector('[data-mfpanel]'), focus: !!(document.activeElement && document.activeElement.matches('[data-mpid]')) }), row16);
    await p.click(`${row16} [data-mfind]`); await p.waitForTimeout(200); await key(p, 'Escape');
    const f3 = await p.evaluate(() => ({ drawer: !document.getElementById('dMatch').hidden, panel: !!document.querySelector('[data-mfpanel]') }));
    ok(f1.focus && f1.exp && byId.includes(target.id) && f2.sel === target.id && f2.on && !f2.panel && f2.focus && f3.drawer && !f3.panel,
      `R16: the finder opens on its search box; by National ID it finds the person (${byId.length} found), by name too; the pick ticks the row; Escape closes the finder, not the drawer`);
    await p.selectOption(`${row16} [data-mpid]`, ''); await p.waitForTimeout(200);
    // Not this person (the names the tool could link are linked already: a person is picked for a name first, as one would)
    const mk0 = await p.$eval('#matchBody li[data-mk]', li => li.dataset.mk).catch(() => '');
    if (mk0 && !(await p.$(`#matchBody li[data-mk="${mk0}"] [data-mno]`))) {
      const who = await p.$eval(`#matchBody li[data-mk="${mk0}"] [data-mpid]`, s => [...s.options].map(o => o.value).find(v => v));
      await p.selectOption(`#matchBody li[data-mk="${mk0}"] [data-mpid]`, who); await p.waitForTimeout(400);
    }
    const row = await p.$('#matchBody li[data-mk] [data-mno]');
    if (!row) ok(false, 'a Genesys name with a person offered (Not this person)');
    else {
      const li = await row.evaluateHandle(x => x.closest('li[data-mk]')), mk = await li.evaluate(x => x.dataset.mk), pid = await li.evaluate(x => x.querySelector('[data-mpid]').value);
      const no = () => p.evaluate(pid => Object.values(window.__mc.state.nameMemo.no || {}).some(L => L.includes(pid)), pid);
      await row.click(); await p.waitForTimeout(500);
      const a = await no(); await key(p, 'Control+z'); const z = await no(); await key(p, 'Control+y'); const y = await no(); await key(p, 'Control+z');
      ok(a && !z && y, `Not this person ("${mk}"): never offered again; Ctrl Z offers them again; Ctrl Y not again (${a} ${z} ${y})`);
    }
    // a roster person not found in any export: their Genesys name typed or picked, then Use
    const fr = await p.$$eval('#matchBody li.mfree[data-fid]', L => L.map(li => ({ id: li.dataset.fid, v: li.querySelector('[data-fsys]').value })).filter(x => x.v));
    if (!fr.length) ok(false, 'a roster person not found in any export, with a likely Genesys name');
    else {
      const { id, v } = fr[0], sys = () => p.evaluate(i => window.__mc.state.roster.find(x => x._id === i).sys || '', id), s0 = await sys();
      await p.click(`#matchBody li.mfree[data-fid="${id}"] [data-fuse]`); await p.waitForTimeout(600);
      const a = await sys(); await key(p, 'Control+z'); const z = await sys(); await key(p, 'Control+y'); const y = await sys();
      ok(a === v && z === s0 && y === v, `Use (a person not in the exports): their system name is "${v}"; Ctrl Z puts back "${s0}"; Ctrl Y "${v}" again (${a} | ${z} | ${y})`);
      await key(p, 'Control+z');
    }
    await key(p, 'Escape');
    // Duplicates
    await p.click('[data-f="dup"]'); await p.waitForSelector('#dupPanel [data-dg]', { timeout: 15000 });
    const person = id => p.evaluate(i => { const q = window.__mc.state.roster.find(x => x._id === i); return q ? { name: q.name, nid: q.nid || '' } : null; }, id);
    const n0 = (await person('pdup1')).name;
    await p.fill('#dupPanel [data-id="pdup1"] [data-df="name"]', 'Hassan M. copy'); await p.dispatchEvent('#dupPanel [data-id="pdup1"] [data-df="name"]', 'change'); await p.waitForTimeout(500);
    await p.click('body', { position: { x: 5, y: 5 } }).catch(() => {});
    let a = (await person('pdup1')).name; await key(p, 'Control+z'); let z = (await person('pdup1')).name; await key(p, 'Control+y'); let y = (await person('pdup1')).name; await key(p, 'Control+z');
    ok(a === 'Hassan M. copy' && z === n0 && y === 'Hassan M. copy' && (await person('pdup1')).name === n0, `a field of a duplicate's card (the name): saved, undone, redone (${a} | ${z} | ${y})`);
    await p.click('#dupPanel [data-ddel="pdup1"]'); await p.waitForTimeout(500);
    a = !(await person('pdup1')); await key(p, 'Control+z'); z = !!(await person('pdup1')); await key(p, 'Control+y'); y = !(await person('pdup1')); await key(p, 'Control+z');
    ok(a && z && y && !!(await person('pdup1')), 'Remove (a duplicate\'s card): removed; Ctrl Z brings them back; Ctrl Y removes them again');
    const dg = await p.evaluate(() => { const b = [...document.querySelectorAll('#dupPanel [data-ddistinct]')].find(x => x.closest('[data-dg]').querySelector('[data-id="pdup2"]')); return b ? b.dataset.ddistinct : ''; });
    if (!dg) ok(false, 'the two spellings\' group offers These are different people');
    else {
      const has = () => p.evaluate(k => !!document.querySelector(`#dupPanel [data-dg="${CSS.escape(k)}"]`), dg);
      await p.click(`#dupPanel [data-ddistinct="${dg}"]`); await p.waitForTimeout(500);
      a = !(await has()); await key(p, 'Control+z'); z = await has(); await key(p, 'Control+y'); y = !(await has());
      ok(a && z && y, `These are different people: the group goes; Ctrl Z brings it back; Ctrl Y takes it away again (${a} ${z} ${y})`);
    }
    await p.screenshot({ path: path.join(out, 'flows-dups.png') });
    await ctx.close();
  }
  await b.close();
  console.log(errs.length ? errs.join('\n') : 'no errors'); if (bad || errs.length) process.exitCode = 1;
})().catch(e => { console.error(e); process.exit(1); });
