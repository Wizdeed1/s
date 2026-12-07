// Supervisors › the month close › Incentive list › Paste IDs: National IDs pasted (a column from Excel, or lines with other
// columns), what they are said as they are typed (the people to add, those on the list already, IDs the roster does not have,
// lines without an ID), added in the pasted order as one change (Undo, Redo), a second paste adding only who is new, and the
// final result form with nobody on the list offering Paste IDs, which opens the box.
// Made-up people (test/fixture.js). Usage: node test/incpaste.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const [page0, out = path.join(__dirname, 'out-incpaste')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-10-20T10:00:00'));   // September is the month being closed
  const U = { id: 's1', name: 'Huda S.', username: 'huda.s', role: 'senior' };
  await p.addInitScript(([fx, u]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; }, [fixture, U]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  const ev = (fn, a) => p.evaluate(fn, a);
  // the made-up months and the shared data, in memory: the month close is the senior manager's page over the shared months
  await ev(() => {
    const M = window.__mc, F = window.__FIX__, S = M.state, mem = window.__mem = {}, copy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
    S.history = F.history; S.finals = copy(F.finals || {}); S.histVer++; S.finVer++; S.wsMonth = '2026-09';
    S.db = { local: true, persistent: true, problems: () => [], doc: id => ({ id: id.split('/').pop(), path: id, get: async () => ({ exists: id in mem, data: () => copy(mem[id]) }), set: async v => { mem[id] = copy(v); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...copy(v) }; }, delete: async () => { delete mem[id]; } }),
      collection: () => ({ get: async () => ({ docs: [], size: 0, empty: true, forEach() {} }), onSnapshot: () => () => {} }) };
  });
  const P = await ev(() => window.__mc.state.roster.filter(x => x.name && x.status === 'Active' && x.nid).slice(3, 7).map(x => ({ id: x._id, nid: x.nid, name: x.name })));
  const list = () => ev(() => window.__mc.incListNow().map(x => x.pid));
  // the month close's step "Results for review", where the list lives, opened as a link to it opens it; the list unfolded
  await ev(() => { window.__mc.state.incOpen = true; window.__mc.todayGo('cstep:st-review'); });
  await p.waitForSelector('#cycleBody [data-incpaste]', { state: 'visible' });
  ok((await list()).length === 0, 'the incentive list starts with nobody');

  // ---- 1. the box, and what the paste is, as it is typed
  await p.click('#cycleBody [data-incpaste]'); await p.waitForSelector('#incPasteTx');
  ok(await ev(() => document.activeElement && document.activeElement.id === 'incPasteTx'), 'Paste IDs opens the box, the cursor in it');
  ok(await p.isDisabled('[data-incpasteadd]'), 'nothing to add yet: the button waits');
  const lines = [P[0].nid, `90000001\t${P[1].name}\t${P[1].nid}`, P[0].nid, '9999999999', 'Lina A.', P[2].nid, ''];
  await p.fill('#incPasteTx', lines.join('\n'));
  const prev = (await p.textContent('#incPastePrev')).trim(), btn = (await p.textContent('[data-incpasteadd]')).trim();
  ok(prev === `3 people to add: ${P[0].name}, ${P[1].name}, ${P[2].name} · 1 ID not on the roster (9999999999) · 1 line without an ID`, `read as it is typed: "${prev}"`);
  ok(/^add 3 people$/i.test(btn) && !(await p.isDisabled('[data-incpasteadd]')), `the button says how many: "${btn}"`);

  // ---- 2. added in the pasted order, as one change
  await p.click('[data-incpasteadd]');
  const l1 = await list();
  ok(JSON.stringify(l1) === JSON.stringify([P[0].id, P[1].id, P[2].id]), 'added in the pasted order (an employee number on a line passed over, the repeated ID once)');
  const t1 = await p.textContent('#toastMsg');
  ok(t1 === '3 people added to the incentive list; 1 ID not on the roster.' && await p.isVisible('#toastAct') && !(await p.isVisible('#incPasteTx')), `the toast says it, with Undo; the box closed ("${t1}")`);
  await p.waitForFunction(() => !!window.__mem['config/inclist']);
  const kept = await ev(() => (window.__mem['config/inclist'] || {}).items || []);
  ok(JSON.stringify(kept.map(x => x.pid)) === JSON.stringify(l1) && kept.every(x => x.n === ''), 'kept in the shared data as the list is kept (config/inclist): the people, in order');
  await ev(() => window.__mc.undo());
  ok((await list()).length === 0, 'Undo: nobody on the list again');
  await ev(() => window.__mc.redo());
  ok(JSON.stringify(await list()) === JSON.stringify(l1), 'Redo: the three again, in order');

  // ---- 3. a second paste adds only who is new
  await p.click('#cycleBody [data-incpaste]'); await p.waitForSelector('#incPasteTx');
  await p.fill('#incPasteTx', `${P[1].nid}\n${P[3].nid}`);
  const prev2 = (await p.textContent('#incPastePrev')).trim();
  ok(prev2 === `1 person to add: ${P[3].name} · 1 person on the list already`, `the second paste: "${prev2}"`);
  await p.click('[data-incpasteadd]');
  ok(JSON.stringify(await list()) === JSON.stringify([P[0].id, P[1].id, P[2].id, P[3].id]), 'only the new person added, at the end');
  ok((await p.textContent('#toastMsg')) === '1 person added to the incentive list (1 on it already).', 'the toast counts who was there already');
  await p.screenshot({ path: path.join(out, 'incpaste.png') });

  // ---- 4. the final result form with nobody on the list: Paste IDs is offered, and opens the box
  await ev(() => window.__mc.undo()); await ev(() => window.__mc.undo());
  ok((await list()).length === 0, 'both pastes undone: nobody on the list');
  await ev(() => window.__mc.todayGo('cstep:st-form'));
  await p.waitForSelector('#cycleBody [data-mail4="final"]', { state: 'visible' });
  await p.click('#cycleBody [data-mail4="final"]');
  await p.waitForFunction(() => /incentive list is empty/.test(document.getElementById('toastMsg').textContent));
  const t4 = await p.textContent('#toastMsg'), act = await p.textContent('#toastAct');
  ok(t4 === 'The incentive list is empty: add the people, or paste their National IDs.' && act === 'Paste IDs', `the final result form says why and how ("${t4}" · ${act})`);
  await p.click('#toastAct');
  await p.waitForFunction(() => document.activeElement && document.activeElement.id === 'incPasteTx', null, { timeout: 5000 }).catch(() => {});
  ok(await ev(() => document.activeElement && document.activeElement.id === 'incPasteTx'), 'Paste IDs from the toast: the list opened at its box, the cursor in it');
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
