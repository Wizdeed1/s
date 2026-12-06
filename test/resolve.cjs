// Edition 2.0, phase 3: Import with Resolve, and Build all (Master Document 4.2, 7 "The Resolve queue", 9.1).
// 1. The tabs: This month is 1 Import, 2 Build, 3 Deduction email; the roster and the history are under Keep (People, History).
// 2. Resolve, under Import's drop: the sure fixes in one line (Apply sure fixes, one change in the history: Ctrl Z, Ctrl Y); one card
//    per decision (a KPI with no value among them, opening KPI results), names first, each with its evidence and its choices; the filter by kind; J and K move, 1 to 4 choose, S is Not
//    now; each answer is the same as Fix the roster's (kept in the roster, in Undo) and the queue counts again; text stays text.
// 3. My work and the Import tab say how many decisions wait in Resolve.
// 4. Build all: one dialog (Cancel focused), then the deduction workbook, the incentive data workbook, the month in the history and
//    Smart-Link's file when it has people, in one zip; each workbook is byte for byte the one its own button makes.
// 5. Apply and rebuild: the corrections become the month's and the incentive file is built again, after one dialog.
// Made-up people and exports (the roster fix suite's planted problems). Usage: node test/resolve.cjs page.html exportsDir outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const Core = require('../js/core.js');
const [page0, exp, out = path.join(__dirname, 'out-resolve')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const unzip = async buf => { const z = await Core.readZip(buf), o = {}; for (const n of z.names()) o[n] = Buffer.from(await z.bytes(n)); return o; };
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-11-04T10:00:00'));   // fixed: a workbook made twice is the same file
  await p.addInitScript(([fx]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = { id: 'u1', name: 'Yousef T.', username: 'yousef.t', role: 'user' }; }, [fixture]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  const files = fs.readdirSync(exp).filter(f => /\.(csv|xlsx)$/i.test(f) && !/^Book1/.test(f)).map(f => path.join(exp, f));
  const ls0 = await p.evaluate(() => Object.keys(localStorage).sort().join('|'));
  await p.evaluate(() => {   // the roster fix suite's problems, and one name with markup
    const M = window.__mc, S = M.state, F = window.__FIX__, by = id => S.roster.find(x => x._id === id);
    S.history = Object.fromEntries(Object.entries(F.history).filter(([k]) => k !== '2026-09')); S.finals = F.finals; S.histVer++; S.finVer++;
    S.roster.push({ _id: 'pnp1', name: 'Absent', nid: '', brand: 'Virgin', team: 'CC', status: 'Active', order: 990 }, { _id: 'pnp2', name: 'AL', nid: '', brand: 'Virgin', team: 'CC', status: 'Active', order: 991 });
    const h = by('p17'); h.sys = h.name; h.name = 'Hassan Example Mansour'; S.roster.push({ ...JSON.parse(JSON.stringify(h)), _id: 'pdup1', order: 999 });
    const w = by('p19'); w.name = 'Waleed Example Saleh'; S.roster.push({ ...JSON.parse(JSON.stringify(w)), _id: 'pdup2', name: 'Walid Example Saleh', nid: '', order: 1000 });
    const a = by('p22'), aId = a.nid; a.sys = a.name; for (const k of Object.keys(S.history)) for (const r of S.history[k].rows) if (r.id === aId) r.gn = a.name; a.nid = '';
    by('p27').nid = ''; by('p32').nid = '12345';
    S.roster.push({ _id: 'pleft', name: 'Fahad Example Left', nid: '1999000999', brand: 'Virgin', team: 'CC', status: 'Active', spv: 'p0', order: 1001 });
    S.history['2026-06'].rows.push({ ...S.history['2026-06'].rows[0], id: '1999000999', n: 'Fahad Example Left' });
    const q = by('p42'), t = by('p47');
    S.idsFile = { name: 'IDs - made up.xlsx', at: '2026-10-01T09:00:00Z', keep: [], rows: [{ id: '1999000777', name: q.name, brand: q.brand, team: q.team }, { id: t.nid, name: t.name, brand: t.brand, team: 'SM' }, { id: '1999000888', name: '<img src=x onerror="window.__xss=1"><b>Rana</b> Example', brand: 'Virgin', team: 'CC' }] };
    S.ver++; M.refresh();
  });
  await p.evaluate(() => { window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', files); await p.waitForFunction(() => window.__mc.state.ctx && Object.keys(window.__mc.state.slots).length >= 4, null, { timeout: 60000 });
  await p.waitForSelector('#rsvCard:not([hidden]) .rsvitem'); await p.waitForTimeout(400);

  // ---- 1. the tabs
  const tabs = await p.evaluate(() => [...document.querySelectorAll('#wfmTabs .wfmgrp')].map(g => `${g.querySelector('small').textContent}: ${[...g.querySelectorAll('[data-wt]')].map(x => x.textContent.replace(/Step \d: /, '').replace(/\s+/g, ' ').trim()).join(', ')}`));
  ok(/^This month: 1\s?Import[^,]*, 2\s?Build[^,]*, 3\s?Deduction email$/i.test(tabs[0]) && tabs.some(t => /^Keep: People[^,]*, History, Leaves, Data$/i.test(t)) && !/Review|Export/.test(tabs.join(' ')), `the tabs: ${tabs.join(' | ')}`);
  await p.click('#wfmTabs [data-wt="hist"]'); await p.waitForTimeout(400);
  const h1 = await p.evaluate(() => [window.__mc.state.step, window.__mc.state.tab, document.querySelector('#wfmTabs [data-wt="hist"]').getAttribute('aria-pressed')]);
  await p.click('#wfmTabs [data-wt="review"]'); await p.waitForTimeout(400);
  const h2 = await p.evaluate(() => [window.__mc.state.step, window.__mc.state.tab, document.querySelector('#wfmTabs [data-wt="review"]').getAttribute('aria-pressed')]);
  ok(h1.join() === 'review,history,true' && h2.join() === 'review,people,true', `Keep › History opens the history (${h1}); Keep › People the roster (${h2})`);
  await p.click('#wfmTabs [data-wt="import"]'); await p.waitForSelector('#rsvCard .rsvitem');

  // ---- 2. Resolve
  const Q = () => p.evaluate(() => ({ cards: [...document.querySelectorAll('#rsvCard .rsvitem')].map(li => li.dataset.rsvid), kinds: [...document.querySelectorAll('#rsvCard .rsvitem .rsvkind')].map(x => x.textContent), sure: !!document.querySelector('#rsvCard [data-rsvall]'), n: +(document.querySelector('#rsvCard .rsvhead .cnt') || {}).textContent, focus: document.activeElement && document.activeElement.dataset.rsvid || '' }));
  let R = await Q();
  ok(R.sure && R.n === R.cards.length && R.n >= 8, `Resolve under the drop: ${R.n} decisions and the sure fixes' line (${R.cards.join(', ')})`);
  ok(['sys:nour x.', 'sys:zaid q.', 'dup:same:p19|pdup2', 'idfill:p27', 'idbad:p32', 'off:pleft', 'ids:clash:p42', 'ids:noton:1999000888'].every(id => R.cards.includes(id)), 'every planted question is a card: the names nobody matches, two spellings, the IDs, the status, the IDs file\'s questions');
  const order = R.kinds.map(k => ({ Name: 0, Duplicate: 1, 'National ID': 2, Status: 3, Value: 4, Check: 5 }[k]));
  ok(R.kinds[0] === 'Name' && order.every((x, i) => !i || x >= order[i - 1]), `the most blocking first: ${[...new Set(R.kinds)].join(' → ')}`);
  ok(await p.evaluate(() => !window.__xss && !document.querySelector('#rsvCard .rsvitem b b, #rsvCard img') && [...document.querySelectorAll('#rsvCard .rsvitem')].some(li => li.textContent.includes('<b>Rana</b>'))), 'a name with markup stays text on its card');
  const tabN = await p.evaluate(() => [...document.querySelectorAll('#wfmTabs [data-wt="import"] .cnt')].map(x => x.textContent).join('/'));
  ok(tabN.endsWith('/' + R.n), `the Import tab counts the decisions (${tabN})`);
  const mw = await p.evaluate(() => { window.__mc.setWs('dash'); const L = [...document.querySelectorAll('.mywork .mwlist > li')].map(li => li.querySelector('.tli b').textContent); window.__mc.setWs('build'); window.__mc.setStep('import'); return L; });
  ok(mw.some(t => t === `${R.n} decisions waiting in Import › Resolve`) && mw.some(t => /sure fix(es)? ready in Resolve$/.test(t)), `My work says so: ${mw.filter(t => /Resolve/.test(t)).join(' | ')}`);
  await p.waitForSelector('#rsvCard .rsvitem');
  // the filter by kind
  await p.click('#rsvCard [data-rsvk="ids"]'); await p.waitForTimeout(200);
  const ids = await Q();
  ok(ids.kinds.length && ids.kinds.every(k => k === 'National ID') && await p.evaluate(() => document.querySelector('#rsvCard [data-rsvk="ids"]').getAttribute('aria-pressed') === 'true'), `IDs alone: ${ids.cards.join(', ')}`);
  await p.click('#rsvCard [data-rsvk="all"]'); await p.waitForTimeout(200);
  // a KPI with no value: its card opens KPI results, where the month's figures and one person's values are typed
  if (R.cards.includes('kpi:miss')) {
    await p.click('#rsvCard .rsvitem[data-rsvid="kpi:miss"] [data-rsvdo="0"]'); await p.waitForTimeout(400);
    const kp = await p.evaluate(() => [window.__mc.state.step, window.__mc.state.tab]);
    ok(kp.join() === 'review,kpi', `the Values card ("KPI values missing…") opens KPI results (${kp})`);
    await p.click('#wfmTabs [data-wt="import"]'); await p.waitForSelector('#rsvCard .rsvitem');
    const back = await p.evaluate(() => [[...document.querySelectorAll('#rsvCard .rsvitem')].some(li => li.dataset.rsvid === 'kpi:miss'), /1 question put aside for [A-Z][a-z]{2} \d{4}/.test(document.getElementById('rsvCard').textContent)]);
    ok(!back[0] && back[1], 'back on Import, the card is not asked again: a choice that opens another page puts it aside ("1 question put aside", with Show again)');
  } else ok(false, 'a card for the KPI values missing');
  // Apply sure fixes: one change in the history
  const st = () => p.evaluate(() => { const S = window.__mc.state, by = id => S.roster.find(x => x._id === id) || null; return { np: !!(by('pnp1') || by('pnp2')), p22: (by('p22') || {}).nid || '', left: (by('pleft') || {}).status }; });
  const s0 = await st();
  await p.click('#rsvCard [data-rsvall]'); await p.waitForTimeout(1200);
  let s1 = await st(), lab = await p.evaluate(() => window.__mc.undoLabels().undo);
  R = await Q();
  ok(s0.np && !s1.np && s1.p22 && !R.sure && /Fixed \d+ things in the roster/.test([].concat(lab).pop()), `Apply sure fixes: the rows that are not people gone, the sure ID in, the line gone; one change: "${[].concat(lab).pop()}"`);
  await p.evaluate(() => document.body.focus()); await p.keyboard.press('Control+z'); await p.waitForTimeout(1200);
  const s2 = await st(), R2 = await Q();
  await p.keyboard.press('Control+y'); await p.waitForTimeout(1200);
  const s3 = await st();
  ok(s2.np && !s2.p22 && R2.sure && !s3.np && s3.p22, 'Ctrl Z puts every sure fix back (the line returns), Ctrl Y does them again');
  // the keys: J and K move, S is Not now, 1 chooses
  await p.focus('#rsvCard .rsvitem'); R = await Q(); const first = R.focus;
  await p.keyboard.press('j'); await p.waitForTimeout(100); const second = (await Q()).focus;
  await p.keyboard.press('k'); await p.waitForTimeout(100); const back = (await Q()).focus;
  ok(first === R.cards[0] && second === R.cards[1] && back === first, `J and K move between the cards (${first} → ${second} → ${back})`);
  await p.keyboard.press('s'); await p.waitForTimeout(400);
  const afterS = await Q(), aside = await p.evaluate(() => /2 questions put aside for [A-Z][a-z]{2} \d{4}/.test(document.getElementById('rsvCard').textContent));
  ok(!afterS.cards.includes(first) && afterS.n === R.n - 1 && afterS.focus === afterS.cards[0] && aside, `S is Not now: the card goes, the next takes the focus (${afterS.focus}), "put aside" with Show again`);
  await p.click('#rsvCard [data-rsvunskip]'); await p.waitForTimeout(300);
  ok((await Q()).cards.includes(first), 'Show again brings it back');
  await p.focus('#rsvCard .rsvitem[data-rsvid="off:pleft"]'); await p.keyboard.press('1'); await p.waitForTimeout(800);
  const s4 = await st(), R4 = await Q(); lab = await p.evaluate(() => window.__mc.undoLabels().undo);
  ok(s4.left === 'Inactive' && !R4.cards.includes('off:pleft') && R4.n === (await Q()).cards.length, `1 takes the card's first choice ("Set Inactive"): kept in the roster, the queue counts again (${R4.n}); in Undo: "${[].concat(lab).pop()}"`);
  await p.keyboard.press('Control+z'); await p.waitForTimeout(800);
  ok((await st()).left === 'Active' && (await Q()).cards.includes('off:pleft'), 'Ctrl Z puts it back, and its card returns');
  await p.screenshot({ path: path.join(out, 'resolve.png') });

  // ---- 4. Build all
  await p.click('#wfmTabs [data-wt="export"]'); await p.waitForSelector('#baCard #buildAll:not([disabled])');
  await p.click('#buildAll'); await p.waitForSelector('#dBuildAll:not([hidden])'); await p.waitForTimeout(250);
  const dlg = await p.evaluate(() => ({ focus: document.activeElement && document.activeElement.id, body: document.getElementById('baDlgBody').textContent.replace(/\s+/g, ' ') }));
  ok(dlg.focus === 'baCancel' && /deduction workbook/.test(dlg.body) && /incentive data workbook/.test(dlg.body) && /history/.test(dlg.body), `one dialog, Cancel focused: "${dlg.body.slice(0, 160)}…"`);
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.getElementById('dBuildAll').hidden && !Object.keys(window.__mc.state.history).includes(window.__mc.monthKey ? window.__mc.monthKey() : '2026-10')), 'Escape: nothing built');
  await p.click('#buildAll'); await p.waitForSelector('#dBuildAll:not([hidden])');
  const [zd] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('#baGo')]);
  const zf = path.join(out, zd.suggestedFilename()); await zd.saveAs(zf); await p.waitForTimeout(800);
  const Z = await unzip(fs.readFileSync(zf)), zn = Object.keys(Z).sort();
  ok(/^[A-Z][a-z]+ 2026 - the month built\.zip$/.test(zd.suggestedFilename()) && zn.length >= 2 && zn.every(n => /\.xlsx$/.test(n)), `one zip: ${zd.suggestedFilename()} with ${zn.join(', ')}`);
  const hist = await p.evaluate(() => { const S = window.__mc.state, k = `${S.y}-${String(S.m).padStart(2, '0')}`; return { k, has: !!S.history[k], undo: window.__mc.undoLabels().undo }; });
  ok(hist.has && [].concat(hist.undo).some(x => /added to the history|updated in the history/.test(x)), `${hist.k} is in the history, in Undo`);
  const one = async sel => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click(sel)]); const f = path.join(out, 'one-' + d.suggestedFilename()); await d.saveAs(f); return { name: d.suggestedFilename(), bytes: fs.readFileSync(f) }; };
  await p.click('#build'); await p.waitForSelector('#dBuild:not([hidden])'); const ded = await one('#buildGo'); await p.waitForTimeout(600);
  const inc = await one('#buildInc'); await p.waitForTimeout(600);
  ok(Z[ded.name] && Buffer.compare(Z[ded.name], ded.bytes) === 0, `the deduction workbook in the zip is byte for byte its own build (${ded.name})`);
  ok(Z[inc.name] && Buffer.compare(Z[inc.name], inc.bytes) === 0, `the incentive data workbook too (${inc.name})`);
  const note = await p.evaluate(() => document.getElementById('baNote').textContent);
  ok(/^Built .+: the deduction workbook, the incentive data workbook, .+ in the history/.test(note), `the card says what was built: "${note}"`);

  // ---- 5. Apply and rebuild
  await p.click('#wfmTabs [data-wt="emails"]'); await p.waitForTimeout(600);
  const hasBox = await p.evaluate(() => !!document.querySelector('#wfmUpd:not([hidden]) [data-updtext]'));
  if (!hasBox) ok(false, 'the corrections box is on 3 Deduction email');
  else {
    const who = await p.evaluate(() => { const S = window.__mc.state, m = S.model.find(x => x.shown && x.p.brand === 'Virgin' && x.p.team === 'CC' && x.p.status !== 'Inactive'); return { pid: m.p._id, name: m.p.name, k: `${S.y}-${String(S.m).padStart(2, '0')}`, mon: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][S.m - 1] }; });
    await p.fill('#wfmUpd [data-updtext]', `set ${who.name} as absent on 20 ${who.mon}`); await p.press('#wfmUpd [data-updtext]', 'Control+Enter');   // Ctrl Enter reads the box
    await p.waitForSelector('#wfmUpd .updgrp', { timeout: 10000 }); await p.waitForTimeout(300);
    const btns = await p.evaluate(() => [...document.querySelectorAll('#wfmUpd .updgo button')].map(x => x.textContent.trim()));
    ok(/^Apply and rebuild$/i.test(btns[0]) && /^Apply 1 change$/i.test(btns[1]), `the analyst with the month read: ${btns.join(' · ')}`);
    await p.click('#wfmUpd [data-updrebuild]'); await p.waitForSelector('#dUpdRebuild:not([hidden])'); await p.waitForTimeout(200);
    const f2 = await p.evaluate(() => [document.activeElement && document.activeElement.id, document.getElementById('urDlgBody').textContent.replace(/\s+/g, ' ')]);
    ok(f2[0] === 'urCancel' && /1 change for 1 person/.test(f2[1]) && /built again/.test(f2[1]), `one dialog, Cancel focused: "${f2[1].slice(0, 140)}…"`);
    const [rd] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('#urGo')]); await p.waitForTimeout(600);
    const e = await p.evaluate(([pid, k]) => { const E = window.__mc.state.attEditsBy[k]; const x = E && E.get(pid); return x ? JSON.stringify(x.days) : ''; }, [who.pid, who.k]);
    ok(/"20":\{"v":"Absent"/.test(e) || /"20":\{"v":"A/.test(e), `the correction is the month's (${e.slice(0, 80)})`);
    ok(rd.suggestedFilename() === inc.name, `and the incentive file is built again (${rd.suggestedFilename()})`);
  }
  const ls1 = await p.evaluate(() => Object.keys(localStorage).sort().join('|'));
  ok(!/rsv|resolve|buildall|mc-aside/i.test(ls1.replace(ls0, '')), 'nothing is left stored for Resolve or Build all once Show again brought the questions back');
  ok(!errs.length, errs.length ? `page errors: ${errs.join(' | ')}` : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
