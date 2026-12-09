// Settle the scorecards from a KPIs file (made-up file, test/kpidefs_fix.js: the built-in cards written out with a few changes; no
// people in it). The senior manager picks it in Settings › Scorecards: the drawer lists each difference, ticked unless it needs a look
// (a ranking 5 that is not the file's own target, a lower base); ticking counts; Apply puts the ticked ones into the rules shown, with
// a line in their history; Undo takes them all back. Dropped on Build › Import, the same file opens the same list (nothing applied).
// A WFM analyst sees no way to apply it.
// Usage: node test/kpidefs.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const Kpi = require(path.join(__dirname, '..', 'js', 'kpi.js')), Writer2 = require(path.join(__dirname, '..', 'js', 'writer2.js')), { defsRows } = require('./kpidefs_fix.js');
require(path.join(__dirname, 'fixture.js'));
const [page0, out = path.join(__dirname, 'out-kpidefs')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
(async () => {
  // the file: SM's first two weights moved, the Champions' DRC-CSAT from 4.5 (its target still 85%), DE on 1000, TS on 1200
  const tweak = (key, card, b) => {
    if (key === 'SM') { b.kpis[0].weight = 0.25; b.kpis[1].weight = 0.05; }
    if (key === 'CC') b.kpis[0].bands = ['4.5 -5', '4-4.4', '3-3.9', 'n/a', '<3'];
    if (key === 'DE') b.base = 1000;
    if (key === 'TS') b.base = 1200;
  };
  const S = new Writer2.Styles(), W = new Writer2.Sheet('KPIs'); defsRows(Kpi.DEFAULTS().teams, { tweak }).forEach((r, i) => r.forEach((v, j) => { if (v != null) W.set(i + 1, j + 1, v); }));
  const file = path.join(out, 'KPIs 2026 (made-up).xlsx'); fs.writeFileSync(file, Buffer.from(await Writer2.pack([W], S, {}, {})));

  const b = await chromium.launch(), errs = [];
  const open = async (role, id) => {
    const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-12-09T10:00:00'));
    const U = { id, name: 'Amal A.', username: 'amal.a', role };
    await p.addInitScript(([fx, u]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; }, [fixture, U]);
    await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
    return p;
  };
  const p = await open('senior', 'u7'), ev = (fn, a) => p.evaluate(fn, a);
  await ev(() => { document.getElementById('scoreBtn').click(); }); await p.waitForTimeout(300);
  ok(await ev(() => !!document.getElementById('kdPick')), 'Settings › Scorecards: "Settle the scorecards from a KPIs file"');
  await p.setInputFiles('#kdPicker', file);
  await p.waitForSelector('#kdCard'); await p.waitForTimeout(200);
  const rows = await ev(() => [...document.querySelectorAll('#kdCard tbody tr')].map(tr => { const c = tr.querySelector('[data-kdc]'); return [tr.children[1].querySelector('b').textContent, [...tr.children[2].childNodes].map(n => n.textContent.trim()).filter(Boolean).join(' '), c ? c.checked : null, tr.children[5].textContent.trim()]; }));
  ok(JSON.stringify(rows) === JSON.stringify([
    ['CC', 'DRC-CSAT Bands', false, "the file's own target is 85%, but its ranking 5 starts at 90%"],
    ['SM', 'Quality Observations Weight', true, ''], ['SM', 'Empowerment Utilization Weight', true, ''],
    ['TS', 'Incentive base Base', true, ''], ['DE', 'Incentive base Base', false, 'lowers the base']]), `the differences, ticked unless they need a look: ${JSON.stringify(rows)}`);
  const head = await ev(() => document.querySelector('#kdCard h3').textContent + ' | ' + document.querySelector('#kdCard .cap').textContent.replace(/\s+/g, ' '));
  ok(/From KPIs 2026 \(made-up\)\.xlsx \| 15 scorecards read\. The ticked changes go into the rules every month/.test(head), `what it read, where it goes: "${head}"`);
  const same = await ev(() => ((document.querySelector('#kdCard .hint') || {}).textContent || ''));
  ok(/^Already the same as the file: /.test(same) && /OP/.test(same) && !/\bCC\b/.test(same), `the rest already match: "${same.slice(0, 80)}…"`);
  ok(await ev(() => /^Apply 3 changes$/i.test(document.getElementById('kdApply').textContent)), 'Apply 3 changes');
  await p.check('[data-kdc="CC|bands|csat"]'); ok(await ev(() => /^Apply 4 changes$/i.test(document.getElementById('kdApply').textContent)), 'ticking one counts it: Apply 4 changes');
  await p.uncheck('[data-kdc="CC|bands|csat"]'); ok(await ev(() => /^Apply 3 changes$/i.test(document.getElementById('kdApply').textContent)), 'and unticking it again: Apply 3 changes');
  await p.screenshot({ path: path.join(out, 'kpidefs-preview.png') });
  await p.click('#kdApply'); await p.waitForTimeout(300);
  const after = await ev(() => { const T = window.__mc.state.cards.teams, log = window.__mc.state.cards.log || []; return { sm: T.SM.kpis.slice(0, 2).map(k => k.weight), ts: T.TS.pay, de: T.DE.pay, cc: T.CC.kpis[0].bands, log: (log[log.length - 1] || {}).what, card: !!document.getElementById('kdCard') }; });
  ok(JSON.stringify(after.sm) === '[0.25,0.05]' && after.ts === 1200 && after.de === 1600 && JSON.stringify(after.cc) === '[0.85,0.8,0.6,null]' && !after.card, `applied: SM weights, TS base; the unticked CC bands and DE base as they were · ${JSON.stringify(after)}`);
  ok(after.log === 'Scorecards from KPIs 2026 (made-up).xlsx: 3 changes (SM, TS)', `the rules' history: "${after.log}"`);
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.click('#undoBtn'); await p.waitForTimeout(400);
  const undone = await ev(() => { const T = window.__mc.state.cards.teams; return [T.SM.kpis.slice(0, 2).map(k => k.weight), T.TS.pay]; });
  ok(JSON.stringify(undone) === '[[0.2,0.1],1000]', `Undo takes them all back: ${JSON.stringify(undone)}`);

  // dropped on Build › Import: the same list opens, nothing applied
  await ev(() => { window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', file); await p.waitForSelector('#kdCard', { timeout: 15000 }); await p.waitForTimeout(200);
  const dropped = await ev(() => ({ n: document.querySelectorAll('#kdCard [data-kdc]').length, open: !document.getElementById('dScore').hidden, sm: window.__mc.state.cards.teams.SM.kpis[0].weight }));
  ok(dropped.n === 5 && dropped.open && dropped.sm === 0.2, `dropped on Import: the scorecards drawer opens on its 5 differences, nothing applied · ${JSON.stringify(dropped)}`);

  // a WFM analyst: no way to apply it
  const q = await open('wfm', 'u8');
  await q.evaluate(() => { const b0 = document.getElementById('scoreBtn'); if (b0) b0.click(); }); await q.waitForTimeout(300);
  ok(await q.evaluate(() => !document.getElementById('kdPick') && !document.getElementById('kdApply')), 'a WFM analyst sees no Settle button and no Apply');
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
