// Fix the roster (People): one scan finds what is wrong with the roster and says why; the sure fixes go in one click (one change in
// the history), the others one by one, each with Undo and Redo. Made-up people and the made-up exports, with problems planted:
// two rows that are not people, one person entered twice (one National ID, one Genesys name), one person under two spellings,
// a missing National ID an incentive file wrote next to the person's own Genesys name (sure) and one next to the name only (to
// check), an ID that is not one, a person set Inactive who works this month, the IDs file's questions (another ID, another
// brand and team, someone not on the roster), and the two names in the exports nobody matches.
// Usage: node test/rosterfix.cjs page.html exportsDir outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const [page0, exp, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(([fx]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = { id: 'u1', name: 'Yousef T.', username: 'yousef.t', role: 'user' }; }, [fixture]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  const files = fs.readdirSync(exp).filter(f => /\.(csv|xlsx)$/i.test(f) && !/^Book1/.test(f)).map(f => path.join(exp, f));
  const P = await p.evaluate(() => {
    const M = window.__mc, S = M.state, F = window.__FIX__, by = id => S.roster.find(x => x._id === id);
    S.history = Object.fromEntries(Object.entries(F.history).filter(([k]) => k !== '2026-09')); S.finals = F.finals; S.histVer++; S.finVer++;
    S.roster.push({ _id: 'pnp1', name: 'Absent', nid: '', brand: 'Virgin', team: 'CC', status: 'Active', order: 990 }, { _id: 'pnp2', name: 'AL', nid: '', brand: 'Virgin', team: 'CC', status: 'Active', order: 991 });
    const h = by('p17'), hs = h.name; h.sys = hs; h.name = 'Hassan Example Mansour'; S.roster.push({ ...JSON.parse(JSON.stringify(h)), _id: 'pdup1', order: 999 });   // entered twice
    const w = by('p19'); w.name = 'Waleed Example Saleh'; S.roster.push({ ...JSON.parse(JSON.stringify(w)), _id: 'pdup2', name: 'Walid Example Saleh', nid: '', order: 1000 });   // two spellings
    const a = by('p22'), aId = a.nid; a.sys = a.name; for (const k of Object.keys(S.history)) for (const r of S.history[k].rows) if (r.id === aId) r.gn = a.name; a.nid = '';
    const c = by('p27'), cId = c.nid; c.nid = '';
    by('p32').nid = '12345';
    // in June's incentive file, in neither August's nor this month's exports: left (a new joiner, never in a file, is not asked about)
    S.roster.push({ _id: 'pleft', name: 'Fahad Example Left', nid: '1999000999', brand: 'Virgin', team: 'CC', status: 'Active', spv: 'p0', order: 1001 });
    S.history['2026-06'].rows.push({ ...S.history['2026-06'].rows[0], id: '1999000999', n: 'Fahad Example Left' });
    const q = by('p42'), t = by('p47');
    S.idsFile = { name: 'IDs - made up.xlsx', at: '2026-10-01T09:00:00Z', keep: [], rows: [{ id: '1999000777', name: q.name, brand: q.brand, team: q.team }, { id: t.nid, name: t.name, brand: t.brand, team: 'SM' }, { id: '1999000888', name: 'Rana Example Test', brand: 'Virgin', team: 'CC' }] };
    S.ver++; M.refresh();
    return { aId, cId, q: q.nid, t: { brand: t.brand, team: t.team } };
  });
  await p.evaluate(() => { window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', files); await p.waitForFunction(() => window.__mc.state.ctx && Object.keys(window.__mc.state.slots).length >= 4, null, { timeout: 60000 });
  const inact = await p.evaluate(() => { const S = window.__mc.state, m = S.model.find(x => x.shown && S.byId.get(x.p._id) && S.byId.get(x.p._id).any && !['p17', 'p19', 'p22', 'p27', 'p32', 'p42', 'p47'].includes(x.p._id)); m.p.status = 'Inactive'; window.__mc.refresh(); return m.p._id; });
  await p.evaluate(() => { window.__mc.setStep('review'); window.__mc.setTab('people'); }); await p.click('#t-people').catch(() => {}); await p.waitForTimeout(400);
  const ids = () => p.evaluate(() => [...document.querySelectorAll('#rfBody .rfitem')].map(li => `${li.closest('.rfgrp').querySelector('h3').id.replace('rf-h-', '')}:${li.dataset.rfid}`));
  const badge = () => p.evaluate(() => { const b = document.getElementById('bRosterFix'); return b.hidden ? 0 : +b.textContent; });
  const key = async k => { await p.keyboard.press(k); await p.waitForTimeout(700); };
  const st = () => p.evaluate(() => { const S = window.__mc.state, by = id => S.roster.find(x => x._id === id) || null; return { np: !!(by('pnp1') || by('pnp2')), dup: !!by('pdup1'), p22: (by('p22') || {}).nid || '' }; });
  const n0 = await badge();
  await p.click('#rosterFix'); await p.waitForSelector('#dRoster:not([hidden]) #rfBody .rfitem'); await p.waitForTimeout(300);
  let L = await ids();
  const want = { 'sure:np': 1, 'sure:idfill:p22': 1, 'check:dup:same:p19|pdup2': 1, 'check:idfill:p27': 1, 'check:idbad:p32': 1, [`check:on:${inact}`]: 1, 'check:ids:clash:p42': 1, 'check:sys:nour x.': 1, 'check:sys:zaid q.': 1, 'check:off:pleft': 1 };
  const dupSure = L.find(x => /^sure:dup:/.test(x) && /hassan m\.|nid:/.test(x));
  ok(Object.keys(want).every(k => L.includes(k)) && !!dupSure, `every planted problem is found, in its group (${L.length}: ${L.join(', ')})`);
  ok(L.some(x => /^check:ids:/.test(x) && x.includes('p47')) && L.some(x => x === 'check:ids:noton:1999000888'), 'the IDs file\'s questions: another brand and team, someone not on the roster');
  ok(n0 === L.filter(x => !x.startsWith('info:')).length, `the People button's badge counts them (${n0})`);
  const why = await p.$eval('#rfBody [data-rfid="idfill:p22"] .rfwhy', u => u.textContent);
  ok(/Genesys name/.test(why) && /same brand and team/.test(why) && /Nobody else/.test(why), `a sure ID says why: ${why.slice(0, 140)}`);
  await p.screenshot({ path: path.join(out, 'rosterfix.png') });
  // ---- every sure fix at once: one change in the history
  const nSure = L.filter(x => x.startsWith('sure:')).length;
  await p.click('#rfBody [data-rfall]'); await p.waitForTimeout(1500);
  let s = await st(), lab = await p.evaluate(() => window.__mc.undoLabels().undo);
  ok(!s.np && !s.dup && s.p22 === P.aId && new RegExp(`Fixed ${nSure} things in the roster`).test(lab), `Fix the ${nSure} sure ones: not-people removed, the duplicate combined, the ID filled; one change in the history ("${lab}")`);
  ok(!(await ids()).some(x => x.startsWith('sure:')), 'nothing sure is left');
  await key('Escape'); await key('Control+z'); s = await st();
  ok(s.np && s.dup && s.p22 === '', 'Ctrl Z puts all of them back');
  await key('Control+y'); s = await st();
  ok(!s.np && !s.dup && s.p22 === P.aId, 'Ctrl Y fixes them all again');
  // ---- the ones to check, one by one, each with Undo and Redo
  const open = async () => { if (await p.$('#dRoster[hidden]')) { await p.click('#rosterFix'); await p.waitForSelector('#dRoster:not([hidden]) #rfBody'); await p.waitForTimeout(250); } };
  const btn = (id, i) => p.click(`#rfBody [data-rfid="${id}"] [data-rfdo="${i}"]`).then(() => p.waitForTimeout(800));
  const zy = async f => { const a = await f(); await key('Escape'); await key('Control+z'); const z = await f(); await key('Control+y'); const y = await f(); return [a, z, y]; };
  const stat = id => p.evaluate(i => (window.__mc.state.roster.find(x => x._id === i) || {}).status, id);
  await open(); await btn(`on:${inact}`, 0); let r = await zy(() => stat(inact));
  ok(r[0] === 'Active' && r[1] === 'Inactive' && r[2] === 'Active', `Set Active (Inactive, but in the exports): ${r.join(' / ')}`);
  const nour = () => p.evaluate(() => window.__mc.state.roster.some(x => x.name === 'Nour X.'));
  await open(); await btn('sys:nour x.', 0);
  // the card asks the brand, team and National ID first (a wrong ID is refused on the card), then adds the person in one change
  const form = await p.evaluate(() => { const f = document.querySelector('#rfBody [data-rfid="sys:nour x."] [data-rfaddform]'); return f ? [...f.querySelectorAll('select, input')].map(x => x.name).join(',') + '|' + (document.activeElement && document.activeElement.name) : ''; });
  await p.selectOption('#rfBody [data-rfaddform] [name="brand"]', 'Friendi'); await p.selectOption('#rfBody [data-rfaddform] [name="team"]', 'SM');
  await p.fill('#rfBody [data-rfaddform] [name="nid"]', '12a'); await p.press('#rfBody [data-rfaddform] [name="nid"]', 'Enter'); await p.waitForTimeout(300);
  const refused = await p.evaluate(() => { const e = document.querySelector('#rfBody [data-rfadderr]'); return !!e && !e.hidden && /not a National ID/.test(e.textContent) && !window.__mc.state.roster.some(x => x.name === 'Nour X.'); });
  await p.fill('#rfBody [data-rfaddform] [name="nid"]', '1999000444'); await p.press('#rfBody [data-rfaddform] [name="nid"]', 'Enter'); await p.waitForTimeout(800);
  const added = await p.evaluate(() => { const x = window.__mc.state.roster.find(y => y.name === 'Nour X.'); return x ? `${x.brand}|${x.team}|${x.nid}` : ''; });
  ok(form === 'brand,team,nid|brand' && refused && added === 'Friendi|SM|1999000444', `Add as a new person asks the brand, team and National ID on the card (${form}); "12a" is refused there; added as ${added}`);
  r = await zy(nour);
  ok(r[0] && !r[1] && r[2], 'Add as a new person (a name nobody matches): added; Ctrl Z, Ctrl Y');
  const np = await p.evaluate(() => (window.__mc.state.roster.find(x => x.name === 'Nour X.') || {})._id || ''); await open();
  ok(!!np && !(await ids()).some(x => x.endsWith(`:idnone:${np}`) || x.endsWith(`:sys:nour x.`)), 'and nothing more is asked about the new person (no "has no National ID" card)');
  const nid27 = () => p.evaluate(() => window.__mc.state.roster.find(x => x._id === 'p27').nid || '');
  await open(); await btn('idfill:p27', 0); r = await zy(nid27);
  ok(r[0] === P.cId && r[1] === '' && r[2] === P.cId, 'Fill the ID found next to the name only (checked first): filled; Ctrl Z, Ctrl Y');
  const g19 = () => p.evaluate(() => !!(window.__mc.state.dups || []).find(g => g.pids.includes('pdup2')));
  await open(); await btn('dup:same:p19|pdup2', 1); r = await zy(g19);
  ok(!r[0] && r[1] && !r[2], 'These are different people: the group goes; Ctrl Z, Ctrl Y');
  const nid42 = () => p.evaluate(() => window.__mc.state.roster.find(x => x._id === 'p42').nid);
  await open(); await btn('ids:clash:p42', 0); r = await zy(nid42);
  ok(r[0] === '1999000777' && r[1] === P.q && r[2] === '1999000777', 'the IDs file\'s other ID: used; Ctrl Z, Ctrl Y');
  await open(); const diffId = (await ids()).find(x => /^check:ids:/.test(x) && x.includes('p47')).slice(6);
  await btn(diffId, 1);
  ok(!(await ids()).some(x => x.includes(diffId)) && await p.evaluate(() => (window.__mc.state.idsFile.keep || []).length > 0) && await p.evaluate(t => { const q = window.__mc.state.roster.find(x => x._id === 'p47'); return q.brand === t.brand && q.team === t.team; }, P.t), 'Keep the roster (the IDs file says another team): kept, not asked again');
  const rana = () => p.evaluate(() => window.__mc.state.roster.some(x => x.name === 'Rana Example Test' && x.nid === '1999000888'));
  await open(); await btn('ids:noton:1999000888', 0); r = await zy(rana);
  ok(r[0] && !r[1] && r[2], 'Add to the roster (in the IDs file only): added with the file\'s ID; Ctrl Z, Ctrl Y');
  const offs = (await ids()).filter(x => x.startsWith('check:off:'));
  ok(offs.length === 1 && offs[0] === 'check:off:pleft', `Active but gone: asked only about the person June's file had (${offs.join(', ')}), not the new joiner just added`);
  const off = await p.$eval('#rfBody [data-rfid="off:pleft"] .rfwhy', u => u.textContent);
  ok(/Last in the incentive file of Jun 2026/.test(off), `its evidence: ${off.slice(0, 120)}`);
  // ---- Not now: put aside for this visit; Show again
  await open(); const b1 = await badge(); await p.click('#rfBody [data-rfid="idbad:p32"] [data-rfskip]'); await p.waitForTimeout(300);
  const b2 = await badge(), gone = !(await ids()).includes('check:idbad:p32');
  await p.click('#rfBody [data-rfunskip]'); await p.waitForTimeout(300);
  ok(gone && b2 === b1 - 1 && (await ids()).includes('check:idbad:p32'), `Not now puts one aside (badge ${b1} → ${b2}); Show again brings it back`);
  // ---- Review › Checks: one line opens it
  await key('Escape');
  await p.evaluate(() => { window.__mc.setStep('review'); window.__mc.setTab('checks'); }); await p.waitForTimeout(400);
  const line = await p.evaluate(() => { const n = window.__mc.state.notes.find(x => x.id === 'rosterfix'); return n ? n.title : ''; });
  await p.evaluate(() => { const h = document.querySelector('#checksBody [data-chk="rosterfix"]'); if (h && h.getAttribute('aria-expanded') === 'false') h.click(); }); await p.waitForTimeout(300);
  await p.click('#checksBody [data-gonote="rosterfix"]'); await p.waitForTimeout(400);
  ok(/^Roster: \d+ things? to fix/.test(line) && await p.evaluate(() => !document.getElementById('dRoster').hidden), `Review › Checks: "${line}", and its button opens Fix the roster`);
  console.log(errs.length ? errs.join('\n') : 'no errors'); if (bad || errs.length) process.exitCode = 1;
  await b.close();
})().catch(e => { console.log('✗ ' + (e && e.stack || e)); process.exit(1); });
