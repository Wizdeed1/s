// Edition 2.0, phase 2: the Daily run and the Weekly run (Master Document 4.2, 4.3, 9.1). The WFM team page groups the day's work
// in one Daily run (the analysts' drop and builds, then Check and send) and the week's in one Weekly run (one drop for both decks).
// 1. The tabs: Every day is Daily run and Daily, Every week is Weekly run; Emails holds the month's emails only; old links land on
//    the new tabs.
// 2. Check and send, as the WFM manager: the day's four emails as a list (the board stays as a view), each with where it stands and
//    its SLA insight typed in place (the email's own panel follows); Download all drafts gives one zip whose every .eml is byte for
//    byte the one its own Download gives; Mark all sent marks the four at once, one change in the history (Ctrl Z, Ctrl Y).
// 3. The analyst's Daily run: the drop and the builds first, Check and send below (the old "sent to the WFM manager" card goes).
// 4. The Weekly run: one drop (a made-up "MC performance Review" email goes to the Performance Review), what each deck still needs,
//    Make both decks: one zip with both decks and both emails, each what its own buttons make (an email's random MIME boundaries set aside).
// Made-up numbers and people only. Usage: node test/dailyrun.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const Core = require('../js/core.js'), { msgFile, sampleBody } = require('./msgfile.cjs');
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8'), [page0, out = path.join(__dirname, 'out-dailyrun')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const MGR = { id: 'u2', name: 'Noura B.', username: 'noura.b', role: 'wfm' }, ANALYST = { id: 'u1', name: 'Yousef T.', username: 'yousef.t', role: 'user' }, DAY = '2026-10-21';
const errs = [];
async function open(b, user, o = {}) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', colorScheme: 'light', acceptDownloads: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date(o.clock || '2026-10-22T10:00:00'));   // fixed: the drafts' MIME boundaries and the decks' times are the same each time they are made
  await p.addInitScript(([fx, u]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; }, [fixture, user]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  return { ctx, p };
}
/** a shared store in memory and a report day with its four emails, as test/mailboard.cjs has them */
async function seedDay(p) {
  await p.evaluate(async d => {
    const S = window.__mc.state, mem = window.__mem = {}, subs = [];
    const snap = path => ({ docs: Object.keys(mem).filter(k => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map(k => ({ id: k.slice(path.length + 1), data: () => mem[k] })) });
    S.db = { doc: id => ({ set: async v => { mem[id] = v; subs.forEach(s => { if (id.startsWith(s.path + '/')) setTimeout(() => s.cb(snap(s.path)), 0); }); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...v }; }, get: async () => ({ exists: !!mem[id], data: () => mem[id] }), delete: async () => { delete mem[id]; } }),
      collection: path => ({ onSnapshot: cb => { subs.push({ path, cb }); setTimeout(() => cb(snap(path)), 0); return () => {}; }, get: async () => snap(path) }) };
    window.__mc.watchDaily(S.db);
    const at = new Date().toISOString();
    await S.db.doc(`dailymail/${d}`).set({ k: d, date: d, start: d, end: d, multi: false, at, by: 'Yousef T.', files: 3,
      brands: { postpaid: { warn: 2, kpis: [['Calls', '1,234'], ['SL', '78%']] }, virgin: { warn: 0, kpis: [['Calls', '5,210'], ['SL', '84%']] }, friendi: { warn: 0, kpis: [['Calls', '2,044'], ['SL', '91%']] }, fpay: { warn: 1, kpis: [['Tickets', '37']] } } });
    S.wfmTab = 'run'; window.__mc.setWs('wfm');
  }, DAY);
  await p.waitForSelector('#wfmDm .dmlist .dmrow', { timeout: 20000 });
  await p.evaluate(async d => {
    const S = window.__mc.state, B = window.Build, P = B.makePeriod(d, d), at = new Date().toISOString();
    const bag = { calls: {}, sm: {}, queue: {}, dated: { calls: {}, sm: {}, queue: {} }, undated: [], datedFiles: [], history: null, tickets: null, historyFiles: {}, ticketFiles: {}, fpayTicketsFile: null, leaderRows: null };
    for (const key of ['postpaid', 'virgin', 'friendi', 'fpay']) {
      const cfg = B.REPORTS[key], rules = cfg.channels.length ? ['all', 'facebook', 'total', 'weighted'] : [cfg.asaRule], data = {}, hist = {};
      for (const rule of rules) { data[rule] = B.computeData(key, P, bag, { asaRule: rule, hist: {} }); hist[rule] = {}; }
      await S.db.doc(`dailymail/${d}/brands/${key}`).set({ key, period: P, data, hist, nvDays: {}, pre: [], at, by: 'Yousef T.' });
    }
  }, DAY);
  await p.waitForFunction(() => document.querySelectorAll('#wfmDm .dmrow:not(.is-none)').length === 4 && document.querySelector('#wfmDm [data-dmpanel] iframe.rbprev'), null, { timeout: 20000 }); await p.waitForTimeout(400);
}
const dl = async (p, sel) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), p.click(sel)]); const f = path.join(out, d.suggestedFilename()); await d.saveAs(f); return { name: d.suggestedFilename(), bytes: fs.readFileSync(f) }; };
const unzip = async buf => { const z = await Core.readZip(buf), o = {}; for (const n of z.names()) o[n] = Buffer.from(await z.bytes(n)); return o; };

(async () => {
  const b = await chromium.launch();
  // ---- 1 and 2: the WFM manager
  {
    const { ctx, p } = await open(b, MGR); await seedDay(p);
    const t = await p.evaluate(() => [...document.querySelectorAll('#wfmTabs .wfmgrp')].map(g => `${g.querySelector('small').textContent}: ${[...g.querySelectorAll('[data-wt]')].map(x => x.dataset.wt).join(',')}`));
    ok(t.some(x => x === 'Every day: run,daily') && t.some(x => x === 'Every week: wrun') && !t.join().includes('builder') && !/weekly|perf/.test(t.join().replace('Every week', '')), `the tabs by rhythm: ${t.join(' | ')}`);
    const shown = await p.evaluate(() => ({ dm: !document.getElementById('wfmDm').hidden, rb: !document.getElementById('wfmRb').hidden, sub: !!document.querySelector('#wfmBar [data-mailsub]'), h: (document.querySelector('#wfmDm .dmtitle h2') || {}).textContent }));
    ok(shown.dm && !shown.rb && !shown.sub && shown.h === 'Check and send', 'the WFM manager\'s Daily run: Check and send, without the analysts\' drop, and no Daily / Month switch');
    const rows = await p.evaluate(() => [...document.querySelectorAll('#wfmDm .dmrow')].map(li => ({ c: li.className.replace('dmrow ', ''), t: li.querySelector('.dmopen').innerText.replace(/\s+/g, ' ') })));
    ok(rows.length === 4 && rows[0].c === 'is-warn' && /2 checks/.test(rows[0].t) && rows[1].c === 'is-ready', `the list: ${rows.map(r => r.t).join(' | ')}`);
    // the SLA insight typed in the list is the email's own field
    await p.click('#wfmDm [data-dmtab="virgin"]'); await p.waitForTimeout(600);
    await p.fill('#wfmDm [data-dmins="virgin"]', 'Network issue in the morning'); await p.waitForTimeout(900);
    const ins = await p.evaluate(() => ({ field: (document.querySelector('#wfmDm [data-dmpanel] [data-rbf="insight"]') || {}).value, pref: ((((window.__mc.state.rbPrefs.virgin || {}).days || {})['2026-10-21'] || {}).insight) }));
    ok(ins.field === 'Network issue in the morning' && ins.pref === 'Network issue in the morning', `the insight typed in the list is kept with the email and its panel shows it ("${ins.field}")`);
    await p.screenshot({ path: path.join(out, 'dailyrun-manager.png') });
    // the board is still there as a view
    await p.click('#wfmDm [data-dmview="board"]'); await p.waitForTimeout(300);
    const bd = await p.evaluate(() => document.querySelectorAll('#wfmDm .mboard .mlane').length);
    await p.click('#wfmDm [data-dmview="list"]'); await p.waitForTimeout(300);
    ok(bd === 3 && await p.$('#wfmDm .dmlist'), 'Board shows the three lanes; List comes back');
    // Download all drafts: one zip, every draft byte for byte its own Download
    const all = await dl(p, '#wfmDm [data-dmall]'), Z = await unzip(all.bytes), names = Object.keys(Z).sort();
    const single = {};
    for (const k of ['postpaid', 'virgin', 'friendi', 'fpay']) {
      await p.click(`#wfmDm [data-dmtab="${k}"]`); await p.waitForFunction(k2 => { const pn = document.querySelector('#wfmDm [data-dmpanel]'); return pn && pn.dataset.dk && pn.dataset.dk.includes('|' + k2 + '|') && !pn.querySelector('.previewWrap.loading'); }, k, { timeout: 15000 }); await p.waitForTimeout(500);
      const one = await dl(p, '#wfmDm [data-dmpanel] [data-rba="eml"]'); single[one.name] = one.bytes;
    }
    const same = Object.keys(single).filter(n => Z[n] && Buffer.compare(Z[n], single[n]) === 0);
    ok(/^Daily emails - .*\.zip$/.test(all.name) && names.length === 4 && same.length === 4, `Download all drafts: ${all.name} with ${names.join(', ')}; ${same.length} of 4 byte for byte their own Download`);
    // Mark all sent: one change, back with Ctrl Z, again with Ctrl Y
    await p.click('#wfmDm [data-dmallsent]'); await p.waitForTimeout(700);
    const sentN = () => p.evaluate(() => ['postpaid', 'virgin', 'friendi', 'fpay'].filter(k => ((((window.__mc.state.rbPrefs[k] || {}).days || {})['2026-10-21'] || {}).sent)).length);
    const s1 = await sentN(), lab = await p.evaluate(() => { const L = window.__mc.undoLabels(); return [].concat(L.undo || L).pop(); });
    await p.keyboard.press('Control+z'); await p.waitForTimeout(700); const s2 = await sentN();
    await p.keyboard.press('Control+y'); await p.waitForTimeout(700); const s3 = await sentN();
    ok(s1 === 4 && /4 emails marked as sent/.test(lab || '') && s2 === 0 && s3 === 4, `Mark all sent: ${s1} sent, one change ("${lab}"); Ctrl Z: ${s2}; Ctrl Y: ${s3}`);
    const done = await p.evaluate(() => { const b2 = document.querySelector('#wfmDm [data-dmallsent]'); return b2 && b2.disabled && /All sent/i.test(b2.textContent); });
    ok(done, 'with every email sent the button says All sent');
    // old links land on the new tabs
    const land = await p.evaluate(() => { const M = window.__mc, S = M.state, r = {}; for (const [t, sub] of [['builder'], ['dmail'], ['emails', 'daily'], ['weekly'], ['perf']]) { S.wfmTab = t; if (sub) S.mailSub = sub; M.renderWs(); r[t + (sub ? '/' + sub : '')] = S.wfmTab + (S.wfmTab === 'wrun' ? '/' + S.wkDeck : ''); } return r; });
    ok(land.builder === 'run' && land.dmail === 'run' && land['emails/daily'] === 'run' && land.weekly === 'wrun/weekly' && land.perf === 'wrun/perf', `old links: ${JSON.stringify(land)}`);
    await ctx.close();
  }
  // ---- 3: the analyst's Daily run
  {
    const { ctx, p } = await open(b, ANALYST); await seedDay(p);
    await p.waitForSelector('#wfmRb .rbgrid', { timeout: 30000 }); await p.waitForTimeout(400);
    const d = await p.evaluate(() => { const rb = document.getElementById('wfmRb'), dm = document.getElementById('wfmDm'); return { rb: !rb.hidden, dm: !dm.hidden, order: !!(rb.compareDocumentPosition(dm) & Node.DOCUMENT_POSITION_FOLLOWING), send: (rb.querySelector('[data-rbsend]') || {}).hidden }; });
    ok(d.rb && d.dm && d.order && d.send === true, 'the analyst\'s Daily run: the drop and the builds, then Check and send; the old "sent to the WFM manager" card goes');
    await p.screenshot({ path: path.join(out, 'dailyrun-analyst.png'), fullPage: true });
    await ctx.close();
  }
  // ---- 4: the Weekly run
  {
    const { ctx, p } = await open(b, MGR, { clock: '2026-11-04T10:00:00' });
    await p.evaluate(() => { const M = window.__mc; M.state.contacts = { vp: 'Huda S. <huda.s@example.com>' }; M.state.wfmTab = 'wrun'; M.setWs('wfm'); });
    await p.waitForSelector('#wfmWk .wkrun', { timeout: 30000 });
    const n0 = await p.evaluate(() => ({ both: document.querySelector('#wfmWk [data-wkboth]').disabled, decks: [...document.querySelectorAll('#wfmWk .wkdecks h3')].map(h => h.textContent).join('|') }));
    ok(n0.both && n0.decks === 'Weekly Commercial Presentation|MC Performance Review', 'the Weekly run: one drop, what each deck needs; Make both decks waits for the review\'s email');
    const msg = path.join(out, 'MC performance Review.msg'); fs.writeFileSync(msg, msgFile(sampleBody({ extra: true })));
    await p.setInputFiles('#wfmWk [data-wkpick]', msg); await p.waitForFunction(() => !document.querySelector('#wfmWk [data-wkboth]').disabled, null, { timeout: 20000 });
    ok(await p.evaluate(() => /6 tables read/.test(document.querySelector('#wfmWk .wkdecks').textContent)), 'the email dropped on the Weekly run went to the Performance Review (its tables read)');
    const both = await dl(p, '#wfmWk [data-wkboth]'), Z = await unzip(both.bytes), names = Object.keys(Z).sort();
    // each deck's own buttons
    await p.click('#wfmWk [data-wkdeck="weekly"]'); await p.waitForSelector('#wfmBar [data-wcdeck], #wfmBody [data-wcdeck]', { timeout: 30000 });
    const wd = await dl(p, '#wfmBar [data-wcdeck], #wfmBody [data-wcdeck]'), wm = await dl(p, '#wfmBar [data-wcmail], #wfmBody [data-wcmail]');
    await p.click('#wfmWk [data-wkdeck="perf"]'); await p.waitForSelector('#wfmBar [data-prdeck]', { timeout: 30000 });
    const rd = await dl(p, '#wfmBar [data-prdeck]'), rm = await dl(p, '#wfmBar [data-prmail]');
    // an email's MIME boundaries are random each time a draft is made (as before): they are set aside, every other byte compared
    const nb = buf => buf.toString('latin1').replace(/\b(mc|mcrel|mcalt)_[a-z0-9]+/g, '$1_*');
    const eq = [wd, wm, rd, rm].filter(x => Z[x.name] && (/\.eml$/.test(x.name) ? nb(Z[x.name]) === nb(x.bytes) : Buffer.compare(Z[x.name], x.bytes) === 0)).map(x => x.name);
    ok(/^Weekly decks - .*\.zip$/.test(both.name) && names.length === 4 && eq.length === 4, `Make both decks: ${both.name} with ${names.join(', ')}; ${eq.length} of 4 the same as their own buttons (decks byte for byte; emails but for their random MIME boundaries)`);
    await p.screenshot({ path: path.join(out, 'weeklyrun.png') });
    await ctx.close();
  }
  await b.close();
  ok(!errs.length, `no page errors${errs.length ? ': ' + errs.join(' | ') : ''}`);
  console.log(bad ? `\n${bad} check(s) failed` : '\nall checks passed');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
