// Instagram on the Virgin email (14 December 2026): Virgin's Inbound Non-Voice has an IG column beside FB, TW and WA.
// 1. The day's social/email export: the Answer of the Instagram queues is the day's IG ("Virgin Instagram" and "Virgin Instagram
//    Direct", or a queue named IG on its own); no other queue is taken for it (Virgin's own name, "Digital", "Signature" are not IG).
//    Their ASA (messages answered hours or days later) never counts in the ASA, and the export's total row, which has them in it, is
//    worked out again from the other queues: the ASA is what it was before Instagram was in the export.
// 2. The report: the monthly and daily tables have IG after WA, the months and days counted before it show NA, the MTD row and the
//    "to date" band count it, and the line under the title spells it out: "FB Facebook · TW Twitter · WA WhatsApp · IG Instagram".
// 3. The Virgin email's template (its own line named FB, TW and WA only) takes the report's line and the IG column; FRiENDi's email
//    is as it was (Facebook and Email, its own line).
// Made-up numbers only. Usage: node test/rbig.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8'), [page0, out = path.join(__dirname, 'out-rbig')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const DAY = '2026-12-12';
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1300, height: 1000 }, reducedMotion: 'reduce' })).newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(([fx]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = { id: 'u1', name: 'Yousef T.', username: 'yousef.t', role: 'user' }; }, [fixture]);
  await p.clock.setFixedTime(new Date('2026-12-13T09:00:00'));
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady && window.Build && window.Templater);
  const R = await p.evaluate(async day => {
    const el = document.getElementById('rb-data'), bin = atob(el.textContent.replace(/\s+/g, '')), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const T = JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()).templates;
    const B = window.Build, E = window.Engine, P = B.makePeriod(day, day);
    // the day's social/email export (made up): the total row first, then a queue per channel; Signature and Digital are not IG
    // the Instagram queues answer more than they are offered, hours later; Genesys's total row (first) has them in its ASA
    const sm = [['', 94, 99, '40:00:00'], ['Virgin Facebook', 16, 15, '00:01:10'], ['Virgin Twitter', 30, 27, '00:02:05'], ['Virgin WhatsApp', 30, 28, '00:00:50'],
      ['Virgin Instagram', '', 11, '90:00:00'], ['Virgin Instagram Direct', 1, 4, '100:00:00'], ['Virgin Email', 9, 8, '00:03:00'], ['Virgin Signature Desk', 3, 3, '00:00:30'], ['Virgin Digital', 3, 3, '00:00:30']]
      .map(([q, o, a, s]) => ({ 'Queue Name': q, 'Offer': String(o), 'Answer': String(a), 'ASA': s }));
    // the same day without the Instagram queues, as the export was before them: Genesys's total is then the other queues' (88 s)
    const before = E.nonVoiceFromSm([{ 'Queue Name': '', 'Offer': '84', 'Answer': '84', 'ASA': '00:01:28' }, ...sm.slice(1).filter(r => !/instagram/i.test(r['Queue Name']))], B.REPORTS.virgin.channels, 'all');
    const nv = E.nonVoiceFromSm(sm, B.REPORTS.virgin.channels, 'all');
    const ig2 = ['Virgin_IG', 'VM IG Queue', 'Virgin Insta'].map(q => E.nonVoiceFromSm([{ 'Queue Name': q, 'Answer': '5', 'ASA': '00:00:10' }], ['instagram'], 'all').channels.instagram);
    const bag = { calls: {}, sm: { virgin: { [day]: sm }, friendi: { [day]: sm.map(r => ({ ...r, 'Queue Name': r['Queue Name'].replace('Virgin', 'FRiENDi') })) } }, queue: {}, dated: { calls: {}, sm: {}, queue: {} },
      undated: [], datedFiles: [], history: null, tickets: null, historyFiles: {}, ticketFiles: {}, fpayTicketsFile: null, leaderRows: null };
    // the history before Instagram: November's month and 11 December with FB, TW, WA and Email only
    const hist = { nonvoice: { monthly: [{ date: '2026-11-01', facebook: 1111, twitter: 5555, whatsapp: 7777, email: 999, asa: 150 }], daily: [{ date: '2026-12-11', facebook: 21, twitter: 222, whatsapp: 333, email: 44, asa: 100 }] } };
    const doc = key => { const data = B.computeData(key, P, bag, { asaRule: B.REPORTS[key].asaRule, hist }); return { data, model: B.buildReport(key, P, data, hist, { notes: {} }) }; };
    const V = doc('virgin'), F = doc('friendi'), sec = m => m.sections.find(s => s.title === 'Inbound Non-Voice');
    const vs = sec(V.model), rows = vs.groups.flatMap(g => g.rows.map(r => r.cells));
    const html = window.Templater.render(T.virgin, V.model, B.REPORTS.virgin), fhtml = window.Templater.render(T.friendi, F.model, B.REPORTS.friendi);
    const dom = h => new DOMParser().parseFromString(h, 'text/html');
    const nvTables = d => [...d.querySelectorAll('table')].filter(t => { const tr = t.querySelector('tr'); if (!tr) return false; const L = [...tr.children].map(c => c.textContent.trim()); return L[0] === 'Date' && L.includes('ASA') && !L.includes('Handled'); });
    const sub = d => { const c = [...d.querySelectorAll('td')].find(x => /with average speed of answer/.test(x.textContent) && !x.querySelector('td')); return c ? c.textContent.trim() : ''; };
    const D = dom(html), FD = dom(fhtml), T2 = nvTables(D), FT = nvTables(FD);
    const rowOf = (t, lab) => { const tr = [...t.querySelectorAll('tr')].find(r => (r.children[0] || {}).textContent && r.children[0].textContent.trim() === lab); return tr ? [...tr.children].map(c => c.textContent.trim()) : null; };
    const band = [...D.querySelectorAll('td')].filter(c => !c.querySelector('td')).map(c => c.textContent.trim());
    return { day: V.data.days[day].nonvoice, nv: nv.channels, asa: nv.asa, opts: nv.asaOptions, before: before.asa, ig2, cols: vs.cols.map(c => c.label), sub: vs.subtitle, legend: vs.legend, rows, band: vs.band,
      tplSub: sub(D), tplHeads: T2.map(t => [...t.querySelector('tr').children].map(c => c.textContent.trim())), tplNov: T2[0] ? rowOf(T2[0], 'Nov-26') : null, tplDay: T2[1] ? rowOf(T2[1], '12-Dec') : null,
      tplOld: T2[1] ? rowOf(T2[1], '11-Dec') : null, tplMtd: T2[1] ? rowOf(T2[1], 'MTD') : null, tplBand: band.includes('Instagram'),
      fSub: sec(F.model).subtitle, fTplSub: sub(FD), fHeads: FT.map(t => [...t.querySelector('tr').children].map(c => c.textContent.trim())), html };
  }, DAY);
  ok(R.nv.instagram === 15 && R.day.instagram === 15 && R.nv.facebook === 15 && R.nv.email === 8, `the day's IG is the Instagram queues' Answer, Instagram and Instagram Direct (${R.nv.instagram}); the others as before (FB ${R.nv.facebook}, Email ${R.nv.email})`);
  // the ASA: Instagram left out; the total worked out from the other queues, (70×15 + 125×27 + 50×28 + 180×8 + 30×3 + 30×3) / 84 = 88 s;
  // Virgin's rule, the average of the total and each queue: (88 + 70 + 125 + 50 + 180 + 30 + 30) / 7
  ok(Math.abs(R.asa - 573 / 7) < 1e-9 && Math.abs(R.before - R.asa) < 1e-9 && R.opts.total === 88 && Math.abs(R.opts.weighted - 7445 / 84) < 1e-9 && R.opts.facebook === 70,
    `the ASA leaves Instagram out: ${R.asa.toFixed(2)} s, as the export without Instagram gives (${R.before.toFixed(2)} s); the total ${R.opts.total} s, weighted ${R.opts.weighted.toFixed(2)} s`);
  ok(R.ig2.join(',') === '5,5,0', `a queue named IG on its own is Instagram's too (Virgin_IG ${R.ig2[0]}, VM IG Queue ${R.ig2[1]}); "Insta" alone is not (${R.ig2[2]}); Signature and Digital never are`);
  ok(R.cols.join(',') === 'Date,FB,TW,WA,IG,Email,ASA', `the columns: ${R.cols.join(' · ')}`);
  const nov = R.rows.find(r => r[0] === 'Nov-26'), d11 = R.rows.find(r => r[0] === '11-Dec'), d12 = R.rows.find(r => r[0] === '12-Dec'), mtd = R.rows.find(r => r[0] === 'MTD');
  ok(nov && nov[4] === 'NA' && nov[1] === '1,111' && d11 && d11[4] === 'NA' && d12 && d12[4] === '15' && mtd && mtd[4] === '15' && mtd[1] === '36', `before Instagram NA (Nov-26 ${nov && nov[4]}, 11-Dec ${d11 && d11[4]}), 12-Dec ${d12 && d12[4]}, MTD ${mtd && mtd[4]} (FB ${mtd && mtd[1]})`);
  const bl = R.band.map(x => `${x.label} ${x.value}`);
  ok(bl.includes('Instagram 15') && bl[0] === 'Total contacts 713', `the to-date band: ${bl.join(' · ')}`);
  ok(R.sub === 'FB Facebook · TW Twitter · WA WhatsApp · IG Instagram, with average speed of answer.', `the line under the title: "${R.sub}"`);
  ok(R.tplSub === R.sub && R.tplHeads.length === 2 && R.tplHeads.every(h => h.join(',') === 'Date,FB,TW,WA,IG,Email,ASA'), `the Virgin email: "${R.tplSub}" · ${R.tplHeads.map(h => h.join(' ')).join(' | ')}`);
  ok(R.tplNov && R.tplNov[4] === 'NA' && R.tplOld && R.tplOld[4] === 'NA' && R.tplDay && R.tplDay[4] === '15' && R.tplMtd && R.tplMtd[4] === '15' && R.tplBand, `the email's rows: Nov-26 ${R.tplNov && R.tplNov.join(' ')} · 12-Dec ${R.tplDay && R.tplDay.join(' ')} · MTD ${R.tplMtd && R.tplMtd.join(' ')}; Instagram in the band`);
  ok(R.fSub === 'Facebook and email volumes, with average speed of answer.' && R.fTplSub === R.fSub && R.fHeads.every(h => h.join(',') === 'Date,Facebook,Email,ASA'), `FRiENDi as it was: "${R.fTplSub}" · ${R.fHeads.map(h => h.join(' ')).join(' | ')}`);
  // how the Virgin email looks with the IG column (the two tables side by side keep to the email's width)
  const v = await (await b.newContext({ viewport: { width: 1100, height: 1400 } })).newPage();
  await v.setContent(R.html); await v.waitForTimeout(300);
  const fit = await v.evaluate(() => { const T = [...document.querySelectorAll('table')].filter(t => { const tr = t.querySelector('tr'); return tr && [...tr.children].map(c => c.textContent.trim()).join(',') === 'Date,FB,TW,WA,IG,Email,ASA'; }); const W = document.documentElement.scrollWidth; return { n: T.length, over: T.filter(t => t.scrollWidth > t.parentElement.clientWidth + 1).length, page: W }; });
  ok(fit.n === 2 && !fit.over && fit.page <= 1100, `both tables fit their place in the email (${fit.n} tables, ${fit.over} too wide, page ${fit.page}px)`);
  const nvEl = await v.$('text=Inbound Non-Voice');
  if (nvEl) { await nvEl.scrollIntoViewIfNeeded(); const bb = await nvEl.boundingBox(); await v.screenshot({ path: path.join(out, 'virgin-nonvoice-ig.png'), clip: { x: 0, y: Math.max(0, bb.y - 40), width: 1100, height: 700 } }); }
  ok(!errs.length, errs.length ? `page errors: ${errs.join(' | ')}` : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
