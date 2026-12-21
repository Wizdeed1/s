// The incentive workbook for higher management (js/writer_mci.js, Master Document 6.3, R24), Node only, made-up people: someone on
// every card of the defaults, scored by Cadence's own rules (Kpi.score). Its file name and the 15 sheets in the final October 2026
// workbook's order; the CC sheet's columns; the department sheets reading the data sheets by National ID; the ranks as numbers;
// every formula giving back the number Cadence wrote (a small evaluator: VLOOKUP, SUM, AVERAGE, COUNTIF, ROUND and the rest); a
// person who is not eligible (0 on the Virgin sheet with why, the formula on their department sheet); a final % set by hand, an ID
// two people share and an ID that is not a number (written as values); the Complaint team's and the leaders' cells that read
// other cells; the figures under the Virgin sheet; the card tables; the approval form; markup kept as text; every part well
// formed. Again with whole SR, an absence penalty and late days counted as absent.
// Usage: node test/mci.test.cjs [out.xlsx]   (writes the workbook there too, and the second one beside it, to look at them)
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path');
const Kpi = require(path.join(__dirname, '..', 'js', 'kpi.js'));
const WriterMCI = require(path.join(__dirname, '..', 'js', 'writer_mci.js'));
const Core = require(path.join(__dirname, '..', 'js', 'core.js')), Recon = require(path.join(__dirname, '..', 'js', 'recon.js'));
const tests = []; const ok = (name, fn) => tests.push([name, fn]);

const { unzip, wellFormed, book, recheck, colL } = require('./xlsxcalc.cjs');

// ---------------------------------------------------------------- a made-up month, September 2026, scored by Cadence's own rules
const FIGS = { 'qos:Virgin': 0.93, 'qos:Friendi': 0.91, qos: 0.92, 'aht:Virgin': 148, 'aht:Friendi': 162, aht: 155, 'sla:Virgin': 0.86, 'sla:Friendi': 0.82, 'sla:Friendi Pay': 0.9, sla: 0.86,
  fcr: 0.83, 'ccadh:Virgin': 0.96, 'ccadh:Friendi': 0.94, ccadh: 0.95, resolution: 7000, cresp: 0.88 };
const DEP = { CC: 'CC', SM: 'SM', CT: 'CT', 'CT-SPV': 'CT', 'CT-CCM': 'CT', 'CT-SGM': 'CT', QA: 'QA', 'QA-MGR': 'QA', WF: 'WF', 'WF-MGR': 'WF', TS: 'TS', DE: 'DE', 'DE-MGR': 'DE', OP: 'OP', 'OP-DIG': 'OP' };
// [card, brand, name, supervisor (CC), what is special]
const WHO = [
  ['CC', 'Virgin', 'Sara K.', 'Rania'], ['CC', 'Virgin', 'Omar T.', 'Rania'], ['CC', 'Virgin', 'Lina <b>K.</b>', 'Fadi'], ['CC', 'Virgin', 'Nour A.', 'Fadi', 'notElig'],
  ['CC', 'Virgin', 'Hadi M.', 'Rania', 'handPct'], ['CC', 'Friendi', 'Maya S.', 'Rania'], ['CC', 'Friendi', 'Tariq B.', 'Fadi', 'na'], ['CC', 'Virgin', 'Dana F.', 'Fadi', 'dup'],
  ['CC', 'Friendi', 'Dina F.', 'Fadi', 'dup'], ['CC', 'Virgin', 'Karim J.', 'Rania', 'textId'], ['CC', 'Virgin', 'Lama G.', 'Rania', 'late'],
  ['SM', 'Virgin', 'Yara L.'], ['SM', 'Friendi', 'Ziad H.'],
  ['CT', 'Virgin', 'Rami C.'], ['CT', 'Virgin', 'Huda W.'], ['CT-SPV', 'Virgin', 'Samir E.'], ['CT-CCM', 'Virgin', 'Leila D.'], ['CT-SGM', 'Virgin', 'Majed R.'],
  ['QA', 'Virgin', 'Reem P.'], ['QA', 'Friendi', 'Faris N.'], ['QA-MGR', 'Virgin', 'Nadia O.'],
  ['WF', 'Virgin', 'Basel G.'], ['WF', 'Virgin', 'Hala Q.'], ['WF-MGR', 'Virgin', 'Imad V.'],
  ['TS', 'Virgin', 'Jana U.'], ['TS', 'Virgin', 'Walid Y.', '', 'offList'], ['DE', 'Virgin', 'Mona Z.'], ['DE-MGR', 'Virgin', 'Adel X.'],
  ['OP', 'Virgin', 'Rania E.', '', 'lq'], ['OP', 'Friendi', 'Fadi I.'], ['OP-DIG', 'Virgin', 'Salma B.', '', 'lq'],
];
const SIGNERS = [['Signer A.', 'VP-Group Member Care'], ['Signer B.', 'HR Director'], ['Signer C.', 'Finance Director'], ['Signer D.', 'CEO']];
const avgOf = L => { const v = L.filter(x => typeof x === 'number'); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

/** the model WriterMCI takes, as mciModel (js/mcibook.js) makes it from a month, for the rules in cfg */
function model(cfg0 = {}) {
  const CNT = Kpi.normCount({ ...Kpi.COUNT0(), ...cfg0 }), teams = Kpi.DEFAULTS().teams;
  const cards = Object.fromEntries(Object.entries(teams).map(([k, c]) => [k, { ...c, base: c.pay == null ? 1000 : typeof c.pay === 'object' ? c.pay.Virgin : c.pay }]));
  const people = [], att = [], nps = [], qa = [], aht = [], adh = [], lq = [];
  WHO.forEach(([g, brand, name, spv = '', what = ''], n) => {
    const card = teams[g], id = what === 'textId' ? 'TMP-0007' : what === 'dup' ? '9000000100' : String(9000000001 + n);
    // the month's days: Fridays and Saturdays off, National Day on the 23rd, a leave or an absence now and then, a few minutes late
    const days = Array.from({ length: 30 }, (_, d) => {
      const wd = new Date(Date.UTC(2026, 8, d + 1)).getUTCDay();
      if (wd === 5 || wd === 6) return 'OFF';
      if (d + 1 === 23) return 'National Day';
      if (d === 2 + (n % 7) && n % 3 === 0) return 'AL';
      if (d === 9 + (n % 5) && n % 4 === 1) return 'SL';
      if (d === 14 + (n % 4) && n % 5 === 2) return 'Absent';
      if (what === 'late' && d === 7) return 20;
      if (d === 4 + (n % 9)) return 3 + (n % 6);
      return 'Attend';
    });
    const cd = Kpi.countDays(days, CNT), pct = s => 0.8 + ((n * 7 + s * 5) % 20) / 100, base = card.pay == null ? 1000 : typeof card.pay === 'object' ? card.pay[brand] ?? 1000 : card.pay;
    const ofCard = k => people.filter(p => p.card === k);
    // each KPI's value, from where the workbook reads it
    const file = {}, v = { aht: g === 'SM' ? 200 + (n * 13) % 200 : 140 + (n * 11) % 45, adh: 0.86 + ((n * 3) % 13) / 100, tardy: cd.tardy, adhUnder: n % 5, team: null };
    for (const k of card.kpis) {
      if (k.src !== 'file' && k.src !== 'team') continue;
      const id = k.id, own = brand === 'Virgin' ? 'Virgin' : 'Friendi';
      let x = id === 'crate' ? 70 + (n * 7) % 40 : id === 'dres' ? FIGS.resolution : pct(id.length);
      if (id === 'csat' && g !== 'CC') x = FIGS.fcr;
      if (id === 'fqos') x = g === 'QA' ? FIGS[`qos:${own}`] : FIGS.qos;
      if (id === 'sl') x = FIGS.sla;
      if (id === 'radh') x = FIGS.ccadh;
      if (id === 'cresp') x = FIGS.cresp;
      if (id === 'tperf' && g === 'CT-SPV') x = avgOf(ofCard('CT').map(p => p.finalPct));
      if (id === 'tperf' && g === 'CT-SGM') x = avgOf(['CT', 'CT-SPV', 'CT-CCM'].flatMap(c => ofCard(c).map(p => p.finalPct)));
      if (id === 'tperf' && g === 'OP-DIG') x = avgOf(ofCard('SM').map(p => p.finalPct));
      if (id === 'util' && g === 'OP-DIG') x = avgOf(ofCard('SM').map(p => p.vals.adh));
      if (id === 'csat' && what === 'na') x = Kpi.NA;
      if (k.src === 'team') v.team = x; else file[id] = x;
    }
    if (g === 'DE' || g === 'QA-MGR' || g === 'OP') v.aht = FIGS.aht;
    if (g === 'QA') v.aht = FIGS[brand === 'Virgin' ? 'aht:Virgin' : 'aht:Friendi'];
    // the leaders' quality table: a leader whose Quality of Work is the table's Final, and one whose is typed
    if (what === 'lq') { const items = [0.05, 0.1, 0.05, 0.05, 0.04, 0.05, 0.3, 0.05, 0.1, 0.05, 0.05, 0.05, 0.04]; lq.push({ id, name, items }); file.qow = items.reduce((a, b) => a + b, 0); }
    if (g === 'OP' && what !== 'lq') lq.push({ id, name, items: [0.05, 0.1, 0.05, 0.05, 0.05, 0.05, ...Array(7).fill(null)] });
    // a KPI that ranks the month's figure is given it as the month's figure (Kpi.score takes nothing else for it)
    const over = {}, from = {}; for (const k of card.kpis) if (k.fig) { const x = k.src === 'file' ? file[k.id] : v[k.src]; if (x != null) { over[k.id] = x; from[k.id] = 'fig'; } }
    const s = Kpi.score(card, { file, ...v, over, from }, { sched: cd.sched, attended: cd.attended, absent: cd.absent, runs: cd.runs }, base, CNT);
    let { finalPct, earned } = s; const target = s.target;
    if (what === 'handPct') { finalPct = 0.9; earned = CNT.money === 'exact' ? base * s.daysPct * finalPct : Math.round(base * s.daysPct * finalPct + 1e-9); }   // set by the senior manager
    const vals = {}, ranks = {}, weights = {};
    s.rows.forEach(x => { vals[x.k.id] = x.na ? 'NA' : x.v; ranks[x.k.id] = x.r; weights[x.k.id] = x.w; });
    const ok = what !== 'notElig';
    people.push({ pid: 'p' + n, id, name, brand, dep: DEP[g], card: g, base, team: brand === 'Virgin' ? spv || 'Management' : DEP[g], spv, vals, ranks, weights,
      finalRank: s.finalRank, finalPct, sched: s.sched, actual: s.actual, daysPct: s.daysPct, target, earned: ok ? earned : 0, earnedCalc: earned, ok, why: ok ? '' : 'Final warning in the month', what });
    att.push({ id, name, team: brand, dep: DEP[g], days, tardy: cd.tardy, counts: CNT.sched.map(c => cd.byCode[c] || 0), attend: cd.attended, sched: cd.sched, actual: cd.counted, extra: cd.extra });
    if (typeof vals.csat === 'number' && g === 'CC') nps.push({ id, name, final: vals.csat });
    if (['CC', 'SM', 'TS'].includes(g)) qa.push({ id, name, team: g === 'CC' ? (brand === 'Virgin' ? 'Virgin' : 'FRiENDi') : g, calls: file.qobs ?? null, cr: file.fcr ?? null, tkt: file.emp ?? null });
    if (['CC', 'SM'].includes(g)) { aht.push({ id, name, team: brand, sec: v.aht }); adh.push({ id, name, team: brand, avg: v.adh }); }
  });
  const byName = (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
  const L = people.filter(p => p.what !== 'offList');
  const virgin = L.filter(p => p.brand === 'Virgin').sort((a, b) => (b.finalPct ?? -1) - (a.finalPct ?? -1) || byName(a, b)), friendi = L.filter(p => p.brand !== 'Virgin').sort(byName);
  return { y: 2026, m: 9, nd: 30, count: CNT, cards, people, virgin, friendi, att, nps, qa, aht, adh, lq, figs: FIGS, signers: SIGNERS };
}

const md = model(), md2 = model({ money: 'round', absentExtra: 1, lateOver: 15 });
let Z, B, Z2, B2, BK;
const ready = (async () => {
  const bytes = Buffer.from(await WriterMCI.build(md)); if (process.argv[2]) fs.writeFileSync(process.argv[2], bytes);
  Z = unzip(bytes); B = book(Z); BK = Recon.readBook(await Core.readXlsx(new Uint8Array(bytes)));   // read back as Results › Reconcile reads it
  const bytes2 = Buffer.from(await WriterMCI.build(md2)); if (process.argv[2]) fs.writeFileSync(process.argv[2].replace(/(\.xlsx)?$/, ' (whole SR).xlsx'), bytes2);
  Z2 = unzip(bytes2); B2 = book(Z2);
})();
const sheet = (name, bk = B) => { const s = bk.find(x => x.name === name); assert.ok(s, `no sheet ${name}`); return s; };
const V = (s, ref) => (s.cells.get(ref) || {}).v ?? null, Fx = (s, ref) => (s.cells.get(ref) || {}).f ?? null;
const rowOf = (s, name, col = 'B', from = 1) => { for (let r = from; r <= s.maxRow; r++) if (V(s, col + r) === name) return r; return 0; };
const rowAll = (s, name, col = 'B') => { const out = []; for (let r = 1; r <= s.maxRow; r++) if (V(s, col + r) === name) out.push(r); return out; };
const head = (s, r) => { const out = []; for (let c = 1; c <= 80; c++) { const v = V(s, colL(c) + r); if (v == null && c > 3 && V(s, colL(c + 1) + r) == null) break; out.push(v); } return out; };
const P = name => md.people.find(p => p.name === name);

ok('its name, and the 15 sheets in the final October 2026 workbook\'s order', () => {
  assert.equal(WriterMCI.fileName(2026, 10), 'Member Care Monthly incentive - Oct 2026.xlsx');
  assert.equal(WriterMCI.fileName(2027, 1), 'Member Care Monthly incentive - Jan 2027.xlsx');
  assert.deepEqual(B.map(s => s.name), ['Approval Forms', 'Virgin', 'FRiENDi', 'Operation', 'WF', 'Quality', 'TS and Digital', 'Complaint team', 'SM Team', 'CC', 'NPS', 'QA results', 'AHT', 'Adherance & Utilization', 'Tardiness+attendenced']);
});
ok('every part is well formed, and a name with markup stays text', () => {
  for (const [n, x] of Object.entries(Z)) if (/\.(xml|rels)$/.test(n)) assert.ok(wellFormed(x), n + ' is not well formed');
  const cc = sheet('CC');
  assert.ok(cc.xml.includes('Lina &lt;b&gt;K.&lt;/b&gt;') && !/<b>K\./.test(cc.xml), 'the markup is escaped');
  assert.ok(rowOf(cc, 'Lina <b>K.</b>') > 1);
});
ok('the CC sheet: the October columns, the Team, each value read from its data sheet by National ID, the ranks as numbers', () => {
  const cc = sheet('CC');
  assert.deepEqual(head(cc, 1), ['ID', 'Name', 'Team', 'DRC-CSAT', 'Ranking', 'Quality', 'Ranking', 'AHT', 'Ranking', 'Empowerment Utilization', 'Ranking', 'Call Reason & FCR Accuracy', 'Ranking', 'Adherance', 'Ranking', 'Tardiness', 'Ranking',
    'Final ranking %', 'Final %', 'Scheduled day ', 'Actual days ', 'Actual Days %', 'Incentive Target', 'Earned SR', 'Comment']);
  const r = rowOf(cc, 'Sara K.'), p = P('Sara K.'), ta = sheet('Tardiness+attendenced'), m0 = head(ta, 1).lastIndexOf('ID') + 1, blk = `'Tardiness+attendenced'!${colL(m0)}:${colL(m0 + 4)}`, TL = n => `'Tardiness+attendenced'!${colL(m0)}:${colL(m0 + n - 1)}`;
  assert.equal(V(cc, 'A' + r), 9000000001, 'the ID is a number, as in the October file');
  assert.equal(V(cc, 'C' + r), 'Rania');
  assert.deepEqual(['D', 'F', 'H', 'J', 'L', 'N', 'P'].map(c => Fx(cc, c + r)), [`VLOOKUP(A${r},NPS!A:E,5,FALSE)`, `VLOOKUP(A${r},'QA results'!A:D,4,FALSE)`, `VLOOKUP(A${r},AHT!A:D,4,FALSE)`, `VLOOKUP(A${r},'QA results'!A:F,6,FALSE)`,
    `VLOOKUP(A${r},'QA results'!A:E,5,FALSE)`, `VLOOKUP(A${r},'Adherance & Utilization'!A:D,4,FALSE)`, `VLOOKUP(A${r},${blk},5,FALSE)`]);
  const ids = ['csat', 'qobs', 'aht', 'emp', 'fcr', 'adh', 'tardy'];
  ['E', 'G', 'I', 'K', 'M', 'O', 'Q'].forEach((c, i) => { assert.equal(Fx(cc, c + r), null, 'a rank is a number, not a formula'); assert.equal(V(cc, c + r), p.ranks[ids[i]], `${ids[i]}'s rank`); });
  assert.equal(Fx(cc, 'T' + r), `VLOOKUP(A${r},${TL(3)},3,FALSE)`); assert.equal(Fx(cc, 'U' + r), `VLOOKUP(A${r},${TL(4)},4,FALSE)`);
});
ok('the final rank, final %, days %, target and earned are live formulas', () => {
  const cc = sheet('CC'), r = rowOf(cc, 'Sara K.'), p = P('Sara K.');
  const fr = Fx(cc, 'R' + r), sum = `E${r}*0.25+G${r}*0.25+I${r}*0.05+K${r}*0.15+M${r}*0.1+O${r}*0.1+Q${r}*0.1`;
  assert.ok(fr === sum || fr === `ROUND(${sum},2)`, fr);
  assert.equal(V(cc, 'R' + r), p.finalRank);
  assert.deepEqual(['S', 'V', 'W', 'X'].map(c => Fx(cc, c + r)), [`R${r}/5`, `U${r}/T${r}`, `V${r}*1000`, `S${r}*W${r}`]);
  assert.ok(Math.abs(V(cc, 'X' + r) - p.earned) < 1e-9 && V(cc, 'X' + r) !== Math.round(V(cc, 'X' + r)), 'earned exact, as R15 keeps it');
  const op = sheet('Operation'); assert.match(Fx(op, 'N' + rowOf(op, 'Rania E.')), /^\(M\d+\/5\)$/, 'the Operation sheet writes (M/5), as October did');
});
ok('every formula gives back the number Cadence wrote', () => {
  const [n, bad] = recheck(B);
  assert.ok(n > 900, `${n} formulas`);
  assert.deepEqual(bad, []);
});
ok('not eligible: 0 on the Virgin sheet with why; the department sheet still works it out; the approval form reads the 0', () => {
  const p = P('Nour A.'), cc = sheet('CC'), vs = sheet('Virgin'), af = sheet('Approval Forms'), r = rowOf(cc, 'Nour A.'), rv = rowOf(vs, 'Nour A.'), ra = rowOf(af, 'Nour A.');
  assert.equal(Fx(cc, 'X' + r), `S${r}*W${r}`); assert.ok(V(cc, 'X' + r) > 0); assert.equal(V(cc, 'Y' + r), 'Final warning in the month');
  assert.equal(V(vs, 'E' + rv), 0); assert.equal(Fx(vs, 'E' + rv), null, 'a typed 0'); assert.equal(V(vs, 'F' + rv), 'Final warning in the month');
  assert.equal(Fx(vs, 'D' + rv), `VLOOKUP(A${rv},CC!A:S,19,FALSE)`, 'the final % still read from CC'); assert.equal(V(vs, 'D' + rv), p.finalPct);
  assert.equal(Fx(af, 'D' + ra), `VLOOKUP(A${ra},Virgin!A:E,5,FALSE)`); assert.equal(V(af, 'D' + ra), 0, 'zero earners included (R24)');
});
ok('a final % set by hand stays a number; an ID two people share and an ID that is not a number are written as values', () => {
  const cc = sheet('CC'), vs = sheet('Virgin'), r = rowOf(cc, 'Hadi M.');
  assert.equal(V(cc, 'S' + r), 0.9); assert.equal(Fx(cc, 'S' + r), null); assert.equal(Fx(cc, 'X' + r), `S${r}*W${r}`);
  for (const nm of ['Dana F.', 'Dina F.', 'Karim J.']) {
    const x = rowOf(cc, nm); assert.ok(x > 1, nm);
    assert.deepEqual(['D', 'F', 'H', 'T', 'U'].map(c => Fx(cc, c + x)), [null, null, null, null, null], nm + ': no lookups');
    assert.equal(V(cc, 'D' + x), P(nm).vals.csat, nm + ': the value as Cadence has it');
  }
  assert.equal(V(cc, 'A' + rowOf(cc, 'Karim J.')), 'TMP-0007');
  const rv = rowOf(vs, 'Dana F.'); assert.equal(Fx(vs, 'D' + rv), null); assert.equal(V(vs, 'D' + rv), P('Dana F.').finalPct);
});
ok('NA stays NA and ranks 5, as the rules have it', () => {
  const cc = sheet('CC'), r = rowOf(cc, 'Tariq B.');
  assert.equal(V(cc, 'D' + r), 'NA'); assert.equal(V(cc, 'E' + r), 5); assert.equal(Fx(cc, 'D' + r), null);
});
ok('Virgin: the list\'s Virgin people, each read from their department sheet, the total two rows under; FRiENDi by name; nobody off the list', () => {
  const vs = sheet('Virgin'), fs_ = sheet('FRiENDi');
  assert.deepEqual(head(vs, 1), ['ID', 'Name', 'Team', 'Final %', 'Earned SR', 'Comment']);
  const names = md.virgin.map(p => p.name); assert.deepEqual(names.map((_, i) => V(vs, 'B' + (2 + i))), names);
  assert.equal(rowOf(vs, 'Walid Y.'), 0, 'not on the incentive list');
  const n = md.virgin.length, tot = n + 3; assert.equal(Fx(vs, 'E' + tot), `SUM(E2:E${n + 1})`);
  assert.ok(Math.abs(V(vs, 'E' + tot) - md.virgin.reduce((a, p) => a + p.earned, 0)) < 1e-6);
  const rj = rowOf(vs, 'Jana U.'); assert.equal(Fx(vs, 'D' + rj), `VLOOKUP(A${rj},'TS and Digital'!A:N,14,FALSE)`); assert.equal(Fx(vs, 'E' + rj), `VLOOKUP(A${rj},'TS and Digital'!A:S,19,FALSE)`);
  assert.equal(V(vs, 'C' + rowOf(vs, 'Sara K.')), 'Rania'); assert.equal(V(vs, 'C' + rowOf(vs, 'Rami C.')), 'Management');
  assert.deepEqual(md.friendi.map((_, i) => V(fs_, 'B' + (2 + i))), ['Dina F.', 'Fadi I.', 'Faris N.', 'Maya S.', 'Tariq B.', 'Ziad H.']);
  assert.match(vs.xml, new RegExp(`<autoFilter ref="A1:F${n + 1}"/>`)); assert.match(fs_.xml, /<autoFilter ref="A1:F7"\/>/);
  const cc = sheet('CC'), ccLast = Math.max(...md.people.filter(p => p.card === 'CC').map(p => rowOf(cc, p.name))); assert.match(cc.xml, new RegExp(`<autoFilter ref="A1:Y${ccLast}"/>`), 'CC filters, as October');
  assert.match(sheet('Tardiness+attendenced').xml, new RegExp(`<autoFilter ref="A1:BA${md.att.length + 1}"/>`));
  assert.equal(V(fs_, 'C' + rowOf(fs_, 'Maya S.')), 'CC');
});
ok('the figures under the Virgin sheet: the brands\' figures, their averages, and the ones the sheets work out', () => {
  const vs = sheet('Virgin'), f0 = md.virgin.length + 4, lab = r => V(vs, 'B' + r);
  assert.deepEqual([V(vs, 'B' + f0), V(vs, 'C' + f0)], ['KPI', 'Target']);
  const at = l => { for (let r = f0 + 1; r <= f0 + 25; r++) if (lab(r) === l) return r; return 0; };
  const q = at('Virgin Quality of service / Empowerment'); assert.ok(q); assert.equal(V(vs, 'D' + q), 0.93); assert.equal(Fx(vs, 'D' + (q + 2)), `AVERAGE(D${q}:D${q + 1})`);
  const sla = at('All brands'); assert.equal(Fx(vs, 'D' + sla), `AVERAGE(D${sla - 3}:D${sla - 1})`);
  const a = at(' Virgin AHT'); assert.equal(V(vs, 'C' + a), 150); assert.ok(Math.abs(V(vs, 'D' + a) - 148 / 86400) < 1e-12, 'seconds as a time');
  const ct = at('CT Performance'), sm = at('SM Performance'), su = at('SM Utilization'), tk = at('TKT Evaluation');
  assert.match(Fx(vs, 'D' + ct), /^AVERAGE\('Complaint team'!N\d+:N\d+\)$/); assert.match(Fx(vs, 'D' + sm), /^AVERAGE\('SM Team'!P\d+:P\d+\)$/); assert.match(Fx(vs, 'D' + su), /^AVERAGE\('SM Team'!I\d+:I\d+\)$/);
  assert.equal(Fx(vs, 'D' + tk), `'QA results'!F${md.qa.length + 2}`);
});
ok('the department sheets read the figures, the Complaint team\'s averages and the leaders\' quality table', () => {
  const vs = sheet('Virgin'), f0 = md.virgin.length + 4, at = l => { for (let r = f0 + 1; r <= f0 + 25; r++) if (V(vs, 'B' + r) === l) return r; return 0; };
  const td = sheet('TS and Digital'), rd = rowOf(td, 'Mona Z.');
  assert.equal(Fx(td, 'C' + rd), `Virgin!D${at('FCR')}`); assert.equal(Fx(td, 'E' + rd), `Virgin!D${at('Virgin Quality of service / Empowerment') + 2}`); assert.equal(Fx(td, 'G' + rd), `Virgin!D${at(' Virgin AHT') + 2}`);
  const qs = sheet('Quality'), rf = rowOf(qs, 'Faris N.');
  assert.equal(Fx(qs, 'E' + rf), `Virgin!D${at('FRiENDi Quality of service / Empowerment')}`, 'a FRiENDi specialist reads FRiENDi\'s figure');
  const wf = sheet('WF'), rw = rowOf(wf, 'Basel G.'); assert.equal(Fx(wf, 'C' + rw), `Virgin!D${at('All brands')}`); assert.equal(Fx(wf, 'E' + rw), `Virgin!D${at(' FRiENDi CC Adherance') + 1}`);
  const ct = sheet('Complaint team'), c1 = rowOf(ct, 'Huda W.'), c2 = rowOf(ct, 'Rami C.'), sp = rowOf(ct, 'Samir E.'), sg = rowOf(ct, 'Majed R.'), lo = Math.min(c1, c2), hi = Math.max(c1, c2);
  assert.equal(Fx(ct, 'E' + sp), `AVERAGE(N${lo}:N${hi})`, 'the SPV\'s Team Performance: the champions\' average final %');
  assert.equal(Fx(ct, 'E' + sg), `AVERAGE(N${lo}:N${rowOf(ct, 'Leila D.')})`, 'the senior manager\'s: everyone\'s above');
  const op = sheet('Operation'), lh = rowAll(op, 'Name').find(r => V(op, 'P' + r) === 'Final'), lr = rowOf(op, 'Rania E.', 'B', lh), fr = rowOf(op, 'Fadi I.');
  assert.ok(lh, 'the leaders\' quality table'); assert.deepEqual(head(op, lh).slice(2, 5), ['No of Observation 5%', 'Observation Accuracy 10%', 'My Work Accuracy 5%']);
  assert.equal(Fx(op, 'P' + lr), `SUM(C${lr}:O${lr})`);
  assert.equal(Fx(op, 'I' + rowOf(op, 'Rania E.')), `P${lr}`, 'her Quality of Work is the table\'s Final');
  assert.equal(Fx(op, 'I' + fr), null, 'his is typed');
  const dg = rowOf(op, 'Salma B.'); assert.equal(Fx(op, 'C' + dg), `Virgin!D${at('SM Performance')}`); assert.equal(Fx(op, 'E' + dg), `Virgin!D${at('SM Utilization')}`); assert.equal(Fx(op, 'G' + dg), `Virgin!D${at(' Resolution')}`);
});
ok('the card tables: KPI, scope, target, weight and the bands for ranks 5 to 1; the total', () => {
  const cc = sheet('CC'), t = rowOf(cc, 'Member Care Champion', 'E');
  assert.ok(t > 1); assert.equal(V(cc, 'E' + (t + 1)), 'Monthly (1,000 SAR)');
  assert.deepEqual(head(cc, t + 2).slice(4, 13), ['KPI', 'Scope', 'Target', 'Weight (%)', 5, 4, 3, 2, 1]);
  assert.deepEqual(['E', 'H', 'I', 'J', 'K', 'L', 'M'].map(c => V(cc, c + (t + 3))), ['DRC-CSAT', 0.25, '85% and above', '80% - 84.99%', '60% - 79.99%', 'NIL', '< 60%']);
  const tot = rowOf(cc, 'Total:', 'E'); assert.equal(Fx(cc, 'H' + tot), `SUM(H${t + 3}:H${tot - 1})`); assert.ok(Math.abs(V(cc, 'H' + tot) - 1) < 1e-9);
  const sm = sheet('SM Team'), s = rowOf(sm, 'Member Care Social Media', 'E'); assert.deepEqual(head(sm, s + 2).slice(4, 8), ['KPI', 'Target', 'Weight (%)', 5], 'no Scope on the SM Team sheet');
  const ws = sheet('TS and Digital'), d = rowOf(ws, 'Member Care Digital Experience Champion'); assert.equal(V(ws, 'B' + (d + 1)), 'Monthly (1,600 SAR)');
});
ok('the approval form: its title, the Virgin sheet\'s people read from it, the total and the four signatures', () => {
  const af = sheet('Approval Forms'), n = md.virgin.length;
  assert.equal(V(af, 'A1'), ' Final result For Sep. 2026 Incentive '); assert.ok(af.merges.includes('A1:E1'));
  assert.deepEqual(head(af, 2), ['ID', 'Name', 'Final %', 'Earned SR']);
  assert.deepEqual(md.virgin.map((_, i) => V(af, 'B' + (3 + i))), md.virgin.map(p => p.name));
  const r = rowOf(af, 'Sara K.'); assert.equal(Fx(af, 'C' + r), `VLOOKUP(A${r},Virgin!A:D,4,FALSE)`); assert.equal(Fx(af, 'D' + r), `VLOOKUP(A${r},Virgin!A:E,5,FALSE)`);
  const aT = 3 + n; assert.equal(Fx(af, 'D' + aT), `SUM(D3:D${aT - 1})`); assert.ok(af.merges.includes(`A${aT}:C${aT}`));
  const sh = aT + 2; assert.deepEqual(['A', 'C', 'D', 'E'].map(c => V(af, c + sh)), [null, 'Designation', 'Signature', 'Date']); assert.ok(af.merges.includes(`A${sh}:B${sh}`));
  assert.match(af.xml, /<pageSetUpPr fitToPage="1"\/>/); assert.match(af.xml, /fitToWidth="1" fitToHeight="1"/, 'printed on one page, to be signed');
  let at = sh + 1; for (const [i, [nm, des]] of SIGNERS.entries()) { const k = i < 2 ? 2 : 3; assert.deepEqual([V(af, 'A' + at), V(af, 'C' + at)], [nm, des]); assert.ok(af.merges.includes(`A${at}:B${at + k - 1}`), `${nm}: ${k} rows`); at += k; }
});
ok('the data sheets: each day\'s code, the counts the department sheets look up, NPS, QA results, AHT, adherence', () => {
  const ta = sheet('Tardiness+attendenced'), h = head(ta, 1);
  assert.deepEqual(h.slice(0, 4), ['ID', 'Name', 'Team', 'Dep']); assert.equal(V(ta, 'E1'), (Date.UTC(2026, 8, 1) - Date.UTC(1899, 11, 30)) / 86400000, 'the 1st as a date');
  const t0 = 35; assert.deepEqual(h.slice(t0 - 1, t0 + 12), ['Tardy', 'AL leave', 'SL leaves', 'National Day', 'Compassionate Leave', 'EID', 'ML', 'Unpaid', 'Absent', 'Attend', 'Scheduled days', 'Actual days', 'Review Notes']);
  assert.deepEqual(h.slice(-5), ['ID', 'Name', 'Scheduled days', 'Actual days', 'Tardy']);
  assert.equal(Fx(ta, 'AL2'), 'COUNTIF(E2:AH2,"National Day*")'); assert.equal(Fx(ta, 'AR2'), 'COUNTIF(E2:AH2,"Attend")+COUNT(E2:AH2)'); assert.equal(Fx(ta, 'AS2'), 'SUM(AJ2:AR2)'); assert.equal(Fx(ta, 'AT2'), 'AR2');
  const np = sheet('NPS'), n = md.nps.length; assert.equal(Fx(np, 'D' + (n + 2)), `AVERAGE(E2:E${n + 1})`);
  const qa = sheet('QA results'), q = md.qa.length; assert.deepEqual(head(qa, 1), ['ID', 'Champion Names', 'Team', 'Calls Score', 'CR', 'TKT ', 'Final ']); assert.equal(Fx(qa, 'F' + (q + 2)), `AVERAGE(F2:F${q + 1})`);
  assert.deepEqual(head(sheet('AHT'), 1), ['ID', 'Name', 'Team', 'AHT']); assert.deepEqual(head(sheet('Adherance & Utilization'), 1), ['ID', 'Name', 'Team', 'Avg Adherence (%)']);
});
ok('whole SR, an absence penalty and late days counted as absent: still every formula gives back Cadence\'s number', () => {
  const [n, bad] = recheck(B2); assert.ok(n > 800, `${n} formulas`); assert.deepEqual(bad, []);
  const cc = sheet('CC', B2), r = rowOf(cc, 'Sara K.');
  assert.equal(Fx(cc, 'W' + r), `ROUND(V${r}*1000,0)`); assert.equal(Fx(cc, 'X' + r), `ROUND(S${r}*V${r}*1000,0)`); assert.equal(V(cc, 'X' + r), Math.round(V(cc, 'X' + r)));
  const ta = sheet('Tardiness+attendenced', B2), rl = rowOf(ta, 'Lama G.'), ra = rowOf(ta, 'Sara K.');
  assert.equal(Fx(ta, 'AT' + ra), `MIN(AR${ra},MAX(0,AR${ra}-(1*AQ${ra})))`, 'the actual days less the absence penalty');
  assert.equal(Fx(ta, 'AR' + rl), null, 'a day late beyond the limit counts as absent: Cadence\'s count, typed'); assert.equal(Fx(ta, 'AQ' + rl), null);
  assert.equal(V(ta, 'AQ' + rl), md2.att.find(x => x.name === 'Lama G.').counts[7]); assert.equal(V(ta, 'AR' + rl), md2.att.find(x => x.name === 'Lama G.').attend);
});

ok('read back as Results › Reconcile reads the final workbook: every person once, with the Final %, earned SR, days, base and ranks Cadence wrote', () => {
  assert.ok(BK && BK.book, 'read as the final incentive workbook');
  assert.deepEqual(BK.book.sheets, ['Operation', 'WF', 'Quality', 'TS and Digital', 'Complaint team', 'SM Team', 'CC']);
  const near = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-6;
  let n = 0;
  for (const p of md.people) {
    const L = BK.rows.filter(x => Core.normName(x.name) === Core.normName(p.name)); assert.equal(L.length, 1, `${p.name} once`); const x = L[0];
    const listed = p.what !== 'offList', card = md.cards[p.card];
    assert.ok(near(x.v.fin, p.finalPct), `${p.name}: Final % ${x.v.fin} / ${p.finalPct}`);
    assert.ok(near(x.v.earned, listed ? p.earned : p.earnedCalc), `${p.name}: earned ${x.v.earned} / ${listed ? p.earned : p.earnedCalc}${listed ? ' (paid)' : ''}`);
    assert.deepEqual([x.v.ks, x.v.ka], [p.sched, p.actual], `${p.name}: days`);
    if (p.actual > 0) assert.ok(Math.abs(x.base - p.base) < 0.01, `${p.name}: base ${x.base} / ${p.base}`);
    assert.deepEqual(x.kpis.map(k => k.r), card.kpis.map(k => p.ranks[k.id]), `${p.name}: the ranks`);
    if (!p.ok) assert.equal(x.why, p.why, `${p.name}: why they are paid nothing`);
    assert.equal(x.listed, listed, `${p.name}: on the Virgin or FRiENDi sheet`);
    n++;
  }
  assert.equal(BK.rows.length, n, 'nobody else (the band tables, the figures and the leaders\' quality table are not people)');
  assert.deepEqual(BK.rows.filter(x => x.slips.length).map(x => x.name), [], 'the Virgin and FRiENDi sheets show what the department sheets work out');
});

ok('as the KPI file: every person scored again from the workbook alone (its values, its typed ranks, its days and base) gives back the Final % and earned SR', () => {
  let n = 0;
  for (const p of md.people) {
    const x = BK.rows.find(r => Core.normName(r.name) === Core.normName(p.name)), card = md.cards[p.card], bk = Kpi.bookPairs(x.kpis.map(z => [z.h, z.v, z.r]), card);
    assert.deepEqual(card.kpis.map(k => bk.has(k.id)), card.kpis.map(() => true), `${p.name}: every KPI of ${p.card} found in the workbook`);
    const over = {}, from = {}, ranks = {};
    for (const k of card.kpis) { const y = bk.get(k.id), v = y.v == null ? null : Kpi.normValue(k, y.v); if (v != null) { over[k.id] = v; from[k.id] = 'book'; } if (Number.isInteger(y.r)) ranks[k.id] = y.r; }
    const s = Kpi.score(card, { over, from, ranks }, { sched: x.v.ks, attended: x.v.ka }, x.base, md.count);
    if (p.what === 'handPct') continue;   // a final % set by hand is not the scorecard's
    assert.ok(Math.abs(s.finalPct - p.finalPct) < 1e-9, `${p.name}: Final % ${s.finalPct} / ${p.finalPct}`);
    if (p.actual > 0) assert.ok(Math.abs(s.earned - p.earnedCalc) < 1e-6, `${p.name}: earned ${s.earned} / ${p.earnedCalc}`);
    n++;
  }
  assert.ok(n >= md.people.length - 1, `${n} people`);
});
ok('a rank typed in the workbook counts as typed, the bands\' own kept beside it; one with no value still counts', () => {
  const card = Kpi.DEFAULTS().teams.TS;
  const cols = [['Quality Observations', 0.98, 5], ['Customer feedback/Wrap up code', 0.96, 5], ['Utilization', 1, 5], ['Contact Rate', 95, 5], ['Adherence', 0, 5]];
  const bk = Kpi.bookPairs(cols, card);
  assert.deepEqual([...bk.keys()], ['qobs', 'cfb', 'util', 'crate', 'adhd'], 'by name, and Adherence (days under the target) by its place');
  const over = {}, ranks = {}; for (const k of card.kpis) { const y = bk.get(k.id); over[k.id] = Kpi.normValue(k, y.v); ranks[k.id] = y.r; }
  const s = Kpi.score(card, { over, from: {}, ranks }, { sched: 22, attended: 22 }, 1000, Kpi.normCount({}));
  const cr = s.rows.find(r => r.k.id === 'crate');
  assert.deepEqual([cr.r, cr.br, cr.tr, s.finalPct], [5, 4, 5, 1], 'Contact Rate 95: 5 as typed, the bands give 4');
  assert.equal(s.how.kpis.find(z => z.id === 'crate').band, '5 as the incentive workbook typed it (the bands give 4)');
  const s2 = Kpi.score(card, { over: { qobs: 0.98, cfb: 0.96, util: 1, crate: 100, adhd: 0 }, from: {}, ranks: { qobs: 4 } }, null, 1000, Kpi.normCount({}));
  assert.equal(s2.rows[0].r, 4);
  const s3 = Kpi.score(Kpi.DEFAULTS().teams.CC, { over: {}, from: {}, file: {}, ranks: { qobs: 4 } }, null, 1000, Kpi.normCount({}));
  assert.equal(s3.rows.find(r => r.k.id === 'qobs').r, 4, 'no value, a typed rank: it counts');
});

(async () => {
  await ready;
  let failed = 0;
  for (const [name, fn] of tests) { try { fn(); console.log('ok', name); } catch (e) { failed++; console.log('NOT OK', name, '\n ', e.message); } }
  console.log(failed ? `${failed} of ${tests.length} checks failed` : `${tests.length} checks passed`);
  if (failed) process.exitCode = 1;
})();
