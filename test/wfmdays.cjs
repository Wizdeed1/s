// WFM team › Report builder › WFM Daily Review, as a WFM analyst, a Sunday's drop: Thursday to Saturday (17 to 19 December 2026)
// at once, made-up people and exports only (20 December 2026). Each day has its own agent performance and status summaries, its
// Interactions export and its three HistoricalAdherence exports ("HistoricalAdherence 12_18 (1).csv": the day is in the name, the
// brand is not, and the numbers do not follow the brands: on Friday (1) is FRiENDi Pay's and (3) Virgin's), with the brands' calls
// exports and the Virgin PostPaid export of each day and one month's schedule. Before, the first file of each kind served every
// day and the adherence files went to the brands in the order they came.
// 1. Every file read and said with its day; each day's review reads that day's own files, the adherence files paired with their
//    brands by their agents (FRiENDi Pay's agents answer FRiENDi's queues too, and their file still goes to FRiENDi Pay);
// 2. the reviews differ as the days did: Thursday Rana did not sign on, Friday Mona signed on 20 minutes late, Saturday nobody;
//    each day's calls are its own;
// 3. each day's .eml carries that day's files only (11: the summaries, the Interactions, the 3 adherence, the schedule, the 3
//    calls exports and the Virgin PostPaid one);
// 4. a day without one of its exports (Friday's status summary not dropped): that slot is empty for Friday, never another day's;
// 5. a file moved by hand stays where it was put, that day only.
// Usage: node test/wfmdays.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8'), [page0, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const csv = rows => rows.map(r => r.map(v => (/[",]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(',')).join('\r\n') + '\r\n';
const BR = { A: ['Hadi Example', 'Rana Sample', 'Omar Testline', 'Sami Demoson'], B: ['Lina Fakeson', 'Mona Demo', 'Fahad Testone', 'Nora Mockup'], C: ['Saad Mockup', 'Huda Placeholder'] };
const ALL = [...BR.A, ...BR.B, ...BR.C], brandOf = n => Object.keys(BR).find(k => BR[k].includes(n));
const DAYS = [17, 18, 19], iso = d => `2026-12-${d}`, us = (d, h, m) => `12/${d}/26 ${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
const absent = { 17: ['Rana Sample'] }, lateBy = { 18: { 'Mona Demo': 20 } };   // the days differ
const present = d => ALL.filter(n => !(absent[d] || []).includes(n));
const QUEUE = { A: 'Virgin_Ar', B: 'FRiENDi_Ar', C: 'FPay_Ar' };
// the files of a day, named as Genesys names them (the time of the export in the name; the adherence ones numbered as they came)
function dayFiles(d) {
  const t = `2026-12-20T12${40 + DAYS.indexOf(d) * 4}`, f = [];
  const status = [['Interval Start', 'Interval End', 'Interval Complete', 'Filters', 'Agent Id', 'Agent Name', 'Not Responding', 'Logged In', 'Log In', 'Log Out'],
    ...present(d).map((n, i) => { const late = (lateBy[d] || {})[n] || 0; return [us(d, 0, 0), us(d + 1, 0, 0), 'TRUE', '', `id-${i}`, n, '', ` 0${7 - (late ? 1 : 0)}:5${late ? 0 : 8}:00.000`, us(d, 7 + (late ? 1 : 0), late ? late : 58), us(d, 16, 2)]; })];
  f.push([`2026-07-27 Agent Status Summary - ${t}10.000.csv`, csv(status)]);
  const perf = [['Interval Start', 'Interval End', 'Interval Complete', 'Filters', 'Media Type', 'Agent Id', 'Agent Name', 'Answered', 'Avg Handle', 'Avg Talk', 'Avg Hold', 'Avg ACW', 'Total Handle', 'Held', 'Transferred', 'Outbound'],
    ...present(d).map((n, i) => [us(d, 0, 0), us(d + 1, 0, 0), 'TRUE', '', 'voice', `id-${i}`, n, String(30 + d + i), ' 00:02:40.000', ' 00:02:20.000', ' 00:00:20.000', '', ' 01:30:00.000', '1', '0', ''])];
  f.push([`2026-07-29 Agent Performance Summary - ${t}05.000.csv`, csv(perf)]);
  // the Interactions: each one on their brand's queue; FRiENDi Pay's agents answer FRiENDi's too, three calls to one
  const ix = [['Full Export Completed', 'Partial Result Timestamp', 'Filters', 'Media Type', 'Users', 'Remote', 'Date', 'Duration', 'Direction', 'Queue', 'Wrap-up', 'ANI', 'Disconnect Type', 'Error Code']];
  present(d).forEach((n, i) => [0, 1, 2, 3].forEach(j => { const q = brandOf(n) === 'C' && j < 3 ? QUEUE.B : QUEUE[brandOf(n)]; ix.push(['YES', '', 'Direction: Inbound', 'voice', n, 'Caller, Example', us(d, 9 + j, 10 + i), ' 00:02:30.000', 'Inbound', q, 'Resolved', 'tel:+966500000000', 'Peer', '']); }));
  f.push([`2026-09-14 Interactions (${90 + d - 16}).csv`, csv(ix)]);
  // the adherence exports: the day in the name, the brands numbered as they came (Friday: (1) FRiENDi Pay, (3) Virgin)
  const order = d === 18 ? ['C', 'B', 'A'] : ['A', 'B', 'C'];
  order.forEach((k, i) => f.push([`HistoricalAdherence 12_${d} (${i + 1}).csv`, csv([['Agent', 'Adherence (%)', 'Conformance (%)', 'Exceptions', 'Exceptions Duration (Adherence)', 'Net Impact'],
    ...BR[k].map((n, j) => [n, (absent[d] || []).includes(n) ? '0.00%' : `${(95 + j * 0.5).toFixed(2)}%`, '98.00%', '1', '5', 'Neutral'])])]));
  // the brands' calls exports and the Virgin PostPaid one: a day's own numbers
  const calls = (q, off) => csv([['Interval Start', 'Interval End', 'Interval Complete', 'Filters', 'Media Type', 'Queue Id', 'Queue Name', 'Offer', 'Answer', 'Answer %', 'Abandon', 'Abandon %', 'ASA', 'Service Level %', 'Service Level Target %', 'Avg Handle'],
    [us(d, 0, 0), us(d + 1, 0, 0), 'TRUE', '', '', '', '', off, off - 4, '', 4, '', ' 00:00:08.000', '0.9', '', ' 00:02:40.000'],
    [us(d, 0, 0), us(d + 1, 0, 0), 'TRUE', '', 'voice', 'q-1', q, off, off - 4, '', 4, '', ' 00:00:08.000', '0.9', '0.85', ' 00:02:40.000']]);
  f.push([`Virgin Calls - ${t}20.000.csv`, calls('Virgin_Ar', 1000 + d)], [`Friendi Calls - ${t}21.000.csv`, calls('FRiENDi_Ar', 1500 + d)],
    [`FPay Calls - ${t}22.000.csv`, calls('FPay_Ar', 100 + d)], [`Virgin PostPaid - ${t}23.000.csv`, calls('Virgin Postpaid_Ar', 120 + d)]);
  return f;
}
// one month's schedule: everyone 08:00 to 16:00 every day, with a break
const sched = [['Agent Name', 'Activity Code Name', 'Start', 'End', 'Description', 'Is Paid', 'Length In Minutes', 'Start (Riyadh)', 'End (Riyadh)']];
for (const d of [16, ...DAYS, 20]) for (const n of ALL) for (const [c, h0, m0, h1, m1] of [['On Queue', 8, 0, 12, 0], ['Break', 12, 0, 12, 30], ['On Queue', 12, 30, 16, 0]]) {
  const z = (h, m) => `2026-12-${d}T${String(h - 3).padStart(2, '0')}:${String(m).padStart(2, '0')}:00.000Z`, l = (h, m) => `2026-12-${d} ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  sched.push([n, c, z(h0, m0), z(h1, m1), '', 'Yes', String((h1 - h0) * 60 + m1 - m0), l(h0, m0), l(h1, m1)]);
}
const SCHED = ['Activities - 2026-12-06 Dec.csv', csv(sched)];
const batch = DAYS.flatMap(dayFiles);
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', acceptDownloads: true }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(([fx]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = { id: 'u1', name: 'Huda R.', username: 'huda.r', role: 'user' }; }, [fixture]);
  await p.clock.setFixedTime(new Date('2026-12-20T13:00:00'));   // the Sunday after
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  await p.evaluate(() => {   // a shared store in memory, as test/rb158.cjs has it
    const S = window.__mc.state, mem = {}, subs = [];
    const snap = path => ({ docs: Object.keys(mem).filter(k => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map(k => ({ id: k.slice(path.length + 1), data: () => mem[k] })) });
    S.db = { doc: id => ({ set: async v => { mem[id] = v; subs.forEach(s => { if (id.startsWith(s.path + '/')) setTimeout(() => s.cb(snap(s.path)), 0); }); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...v }; }, get: async () => ({ exists: !!mem[id], data: () => mem[id] }) }),
      collection: path => ({ onSnapshot: cb => { subs.push({ path, cb }); setTimeout(() => cb(snap(path)), 0); return () => {}; }, get: async () => snap(path) }) };
    S.wfmTab = 'builder'; window.__mc.setWs('wfm');
  });
  await p.waitForSelector('#wfmRb [data-rbpick]', { timeout: 30000, state: 'attached' });
  const drop = async files => { const n0 = await p.evaluate(() => window.__mc.rb().files.length); await p.setInputFiles('#wfmRb [data-rbpick]', files.map(([name, text]) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(text, 'utf8') }))); await p.waitForFunction(n => { const R = window.__mc.rb(); return !R.busy && R.files.length >= n; }, n0 + files.length, { timeout: 60000 }); await p.waitForTimeout(600); };
  // the review of a day, as the analyst makes it: its chip, Build report; what each slot reads, and what the review says
  const review = async d => {
    await p.click(`#wfmRb .wfm-day[data-day="${iso(d)}"]`); await p.waitForTimeout(150);
    await p.click('#wfmBuild'); await p.waitForTimeout(250);
    return p.evaluate(() => {
      const S = window.WFM._state, M = S.model, slot = {}; Object.keys(S.files).forEach(k => { const t = S.files[k]; slot[k] = (t.parts || [t.fileName]).join(' + '); });
      const T = k => M && M.teams[k] ? { s: M.teams[k].scheduled, w: M.teams[k].worked, absent: M.teams[k].absent.slice(), late: M.teams[k].tardy.map(x => x.agent + ' ' + x.mins) } : null;
      return { date: S.date, slot, A: T('A'), B: T('B'), C: T('C'), att: window.WFM.attachments().files, checks: (S.checks || []).map(c => c.tone + ': ' + c.title + ' — ' + c.detail) };
    });
  };
  // ---- 1. the whole Sunday's drop at once (the files of the three days mixed, as a folder gives them)
  const mixed = [SCHED, ...batch].sort((a, b) => (a[0].length * 7 + a[0].charCodeAt(5)) % 11 - (b[0].length * 7 + b[0].charCodeAt(5)) % 11);
  await drop(mixed);
  const L = await p.evaluate(() => window.__mc.rb().files.map(f => ({ name: f.name, label: f.label, bad: !!f.bad })));
  ok(L.length === mixed.length && !L.some(f => f.bad), `all ${mixed.length} files read, none set aside`);
  const lab = n => (L.find(f => f.name === n) || {}).label || '';
  ok(/^WFM · Agent performance · 18 Dec · \d+ rows$/.test(lab(batch.find(f => /Performance/.test(f[0]) && /T1244/.test(f[0]))[0])) && /^WFM · Adherence · 18 Dec · 2 rows$/.test(lab('HistoricalAdherence 12_18 (1).csv')),
    `each one-day export says its day: "${lab(batch.find(f => /Performance/.test(f[0]) && /T1244/.test(f[0]))[0])}", "${lab('HistoricalAdherence 12_18 (1).csv')}"`);
  await p.evaluate(() => { window.__mc.state.rbActive = 'wfm'; }); await p.click('#wfmRb [data-rbtab="wfm"]');
  await p.waitForSelector('#wfmRb .wfm-day[data-day="2026-12-17"]', { timeout: 20000 });
  const R = {}; for (const d of DAYS) R[d] = await review(d);
  // ---- each day its own files
  const own = d => { const r = R[d], ex = `2026-12-20T12${40 + DAYS.indexOf(d) * 4}`; return r.slot.perf.includes(ex) && r.slot.status.includes(ex) && r.slot.interactions === `2026-09-14 Interactions (${90 + d - 16}).csv`; };
  ok(DAYS.every(own), `each day's review reads its own summaries and Interactions: ${DAYS.map(d => `${d} Dec ← ${R[d].slot.interactions}`).join(', ')}`);
  const adh = d => ['adhA', 'adhB', 'adhC'].map(k => R[d].slot[k]).join(' | ');
  ok(adh(17) === 'HistoricalAdherence 12_17 (1).csv | HistoricalAdherence 12_17 (2).csv | HistoricalAdherence 12_17 (3).csv' && adh(18) === 'HistoricalAdherence 12_18 (3).csv | HistoricalAdherence 12_18 (2).csv | HistoricalAdherence 12_18 (1).csv'
    && adh(19) === 'HistoricalAdherence 12_19 (1).csv | HistoricalAdherence 12_19 (2).csv | HistoricalAdherence 12_19 (3).csv',
  `adherence by day and brand (Virgin | FRiENDi | FRiENDi Pay): Friday's ${adh(18)}`);
  ok(DAYS.every(d => R[d].checks.some(c => /^ok: Adherence files matched to their brands — .*matched by its agents/.test(c)) && R[d].checks.some(c => /^ok: Each day reads its own exports/.test(c)) && !R[d].checks.some(c => /Exports of another day|assigned by load order/.test(c))),
    'the checks say each day reads its own exports and its adherence files were matched by their agents');
  // ---- 2. the reviews differ as the days did
  ok(R[17].A.absent.join() === 'Rana Sample' && !R[18].A.absent.length && !R[19].A.absent.length && R[17].A.s === 4 && R[17].A.w === 3 && R[19].A.w === 4,
    `Thursday Rana did not sign on (Virgin ${R[17].A.w} of ${R[17].A.s} worked), Friday and Saturday all of them (${R[18].A.w}, ${R[19].A.w} of 4)`);
  ok(R[18].B.late.join() === 'Mona Demo 20' && !R[17].B.late.length && !R[19].B.late.length && R[18].C.s === 2 && R[18].C.w === 2,
    `Friday Mona signed on 20 minutes late (${R[18].B.late.join()}), not on the other days; FRiENDi Pay ${R[18].C.w} of ${R[18].C.s}`);
  // ---- 3. each day's .eml: that day's files only
  const tag = d => `2026-12-20T12${40 + DAYS.indexOf(d) * 4}`;
  ok(DAYS.every(d => R[d].att.length === 11 && R[d].att.filter(n => n.includes(tag(d))).length === 6 && R[d].att.filter(n => n.startsWith(`HistoricalAdherence 12_${d} `)).length === 3 && R[d].att.includes(`2026-09-14 Interactions (${90 + d - 16}).csv`) && R[d].att.includes(SCHED[0])),
    `each day's .eml carries its own 11 files (Saturday: ${R[19].att.length}, ${R[19].att.filter(n => n.includes(tag(19))).length} of them exported with Saturday's)`);
  ok(!R[17].att.some(n => n.includes(tag(18)) || n.includes(tag(19)) || /12_1[89]/.test(n)), 'Thursday\'s carries none of Friday\'s or Saturday\'s');
  // ---- 5. a file moved by hand: stays, that day only
  await p.click('#wfmRb .wfm-day[data-day="2026-12-19"]'); await p.waitForTimeout(150);
  await p.click('#wfmSlots [data-move="adhB"][data-to="adhC"]'); await p.waitForTimeout(200);
  const m19 = await review(19), m17 = await review(17);
  ok(m19.slot.adhB === 'HistoricalAdherence 12_19 (3).csv' && m19.slot.adhC === 'HistoricalAdherence 12_19 (2).csv' && adh(17) === ['adhA', 'adhB', 'adhC'].map(k => m17.slot[k]).join(' | '),
    `Saturday's FRiENDi and FRiENDi Pay files swapped by hand stay so (${m19.slot.adhB}, ${m19.slot.adhC}); Thursday's as it was`);
  // ---- 4. Clear, then the batch without Friday's status summary
  await p.evaluate(() => document.querySelector('#wfmRb [data-rbclear]').click()); await p.waitForTimeout(400);
  await drop(mixed.filter(f => !(/Agent Status Summary/.test(f[0]) && f[0].includes(tag(18)))));
  await p.click('#wfmRb [data-rbtab="wfm"]').catch(() => {});
  await p.waitForSelector('#wfmRb .wfm-day[data-day="2026-12-18"]', { timeout: 20000 });
  await p.click('#wfmRb .wfm-day[data-day="2026-12-18"]'); await p.waitForTimeout(200);
  const f18 = await p.evaluate(() => ({ status: window.WFM._state.files.status ? window.WFM._state.files.status.fileName : null, slot: [...document.querySelectorAll('#wfmSlots .wslot')].map(s => s.textContent.replace(/\s+/g, ' ').trim()).find(t => /^Agent status/.test(t)) || '', built: !document.querySelector('#wfmBuild').disabled }));
  const r19 = await review(19);
  ok(f18.status === null && /None for 18 Dec/.test(f18.slot) && !f18.built && r19.slot.status.includes(tag(19)),
    `a day without its status summary: none for Friday ("${f18.slot}"; Build ${f18.built ? 'on' : 'off'}), never another day's; Saturday's still its own`);
  ok(!errs.length, 'no errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
