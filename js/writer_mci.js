/* "Member Care Monthly incentive - <Mon> <YYYY>.xlsx": the incentive workbook sent to higher management (Master Document 6.3,
   decided 2 December 2026), laid out as the final October 2026 one: the same 15 sheets in the same order, with the same names,
   columns, blocks and formulas. The department sheets read the data sheets by National ID; the ranks are numbers worked out from
   the bands (R10, R11); the final rank, final %, days %, target and earned stay live formulas, so a value corrected in the file
   counts again in Excel. Only the October file's layout is here: every value comes from the month as Cadence has it.
   A formula is written where it gives Cadence's own number; a number set by hand (a final % the senior manager changed, a value
   typed for one person) is written as that number, so the file always says what Cadence says.
   The model is plain data (WriterMCI.build(model)); the page makes it from the month's rows (mciModel, mcibook.js). */
'use strict';
const WriterMCI = ((C, W, K) => {
const MON = C.MON;
const fileName = (y, m) => `Member Care Monthly incentive - ${MON[m - 1]} ${y}.xlsx`;
const colL = n => { let s = ''; for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s; return s; };
const sq = s => (/^[A-Za-z_][A-Za-z0-9_]*$/.test(s) ? s : `'${s.replace(/'/g, "''")}'`);   // a sheet's name in a formula
const isNum = v => typeof v === 'number' && Number.isFinite(v);
const same = (a, b) => (isNum(a) && isNum(b) ? Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)) : a === b);
const avg = L => { const v = L.filter(isNum); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const roundTo = (x, dp) => { const f = Math.pow(10, dp); return Math.round(x * f) / f; };
const roundXl = (x, dp) => { const f = Math.pow(10, dp); return Math.round(+(x * f).toPrecision(15)) / f; };
/** a National ID as the October file has it: a number (a text ID, or none, stays as it is) */
const idv = id => { const s = String(id ?? '').trim(); return /^[1-9]\d{0,14}$/.test(s) ? Number(s) : s || null; };
const key = id => String(id ?? '').trim();
/** what Excel's COUNTIF(range, crit) counts in a row of days: text equal to crit, any case ("National Day*": starting with it) */
const cif = (days, crit) => { const w = crit.endsWith('*'), c = (w ? crit.slice(0, -1) : crit).toLowerCase(); return days.filter(d => typeof d === 'string' && (w ? d.toLowerCase().startsWith(c) : d.toLowerCase() === c)).length; };
const NPS = 'NPS', QAR = 'QA results', AHTS = 'AHT', ADH = 'Adherance & Utilization', TAR = 'Tardiness+attendenced';

// the department sheets, in the October file's order: the cards on each (Cadence's card keys), one header row each
const DEPTS = [
  { name: 'Operation', groups: ['OP', 'OP-DIG'], rank: 'ranking', days: ['scheduled day ', 'actual days '], note: 'comment', lq: true, freeze: [2, 3], pctFx: r => `(${r}/5)` },
  { name: 'WF', groups: ['WF', 'WF-MGR'], rank: 'ranking', days: ['scheduled day ', 'actual days '], note: 'comment' },
  { name: 'Quality', groups: ['QA', 'QA-MGR'], rank: 'ranking', days: ['scheduled day ', 'actual days '], note: 'Comment' },
  { name: 'TS and Digital', groups: ['TS', 'DE', 'DE-MGR'], rank: 'Ranking', days: ['Scheduled day ', 'Actual days '] },
  { name: 'Complaint team', groups: ['CT', 'CT-SPV', 'CT-CCM', 'CT-SGM'], rank: 'Ranking', days: ['scheduled day ', 'actual days '], freeze: [1, 3] },
  { name: 'SM Team', groups: ['SM'], rank: 'Ranking', days: ['scheduled day ', 'actual days '], freeze: [1, 3], at: 5, scope: false },
  { name: 'CC', groups: ['CC'], rank: 'Ranking', days: ['Scheduled day ', 'Actual days '], note: 'Comment', team: true, freeze: [1, 11], at: 5, filter: true },
];
// each card's KPI columns as the October file heads them, and where the value is read from: a data sheet by ID (nps, qa:<column>,
// aht, adh, tardy), a month figure on the Virgin sheet (fig:<figure>; fig:<figure>@ = the person's own brand's, else all brands'),
// the average final % of a group above (avg:CT, avg:above) or the leaders' quality table (lq); none = typed
const HEAD = {
  CC: [['csat', 'DRC-CSAT', 'nps'], ['qobs', 'Quality', 'qa:4'], ['aht', 'AHT', 'aht'], ['emp', 'Empowerment Utilization', 'qa:6'], ['fcr', 'Call Reason & FCR Accuracy', 'qa:5'], ['adh', 'Adherance', 'adh'], ['tardy', 'Tardiness', 'tardy']],
  SM: [['qobs', 'Quality', 'qa:4'], ['emp', 'Empowerment Utilization', 'qa:6'], ['fcr', 'Call Reason & FCR Accuracy', 'qa:5'], ['adh', 'Adherance', 'adh'], ['aht', 'AHT', 'aht'], ['tardy', 'Tardiness', 'tardy']],
  CT: [['csat', 'DRC-CSAT', 'fig:fcr'], ['qow', 'Quality Of Work'], ['qa', 'QA evaluation'], ['util', 'Utilization'], ['adhd', 'Adherence ']],
  'CT-SPV': [['csat', 'DRC-CSAT', 'fig:fcr'], ['tperf', 'Team Performance', 'avg:CT'], ['cresp', 'Complaints resoluion Time', 'fig:cresp'], ['qow', 'Quality of Work '], ['ssmc', 'Staff Satisfaction-MC']],
  'CT-CCM': [['csat', 'DRC-CSAT', 'fig:fcr'], ['cstc', 'CST Compliance '], ['cresp', 'Complaint resolution time ', 'fig:cresp'], ['csts', 'CST SLA'], ['qow', 'Quality Of Work']],
  'CT-SGM': [['csat', 'DRC-CSAT', 'fig:fcr'], ['tperf', 'Team Performance', 'avg:above'], ['cresp', 'Complaints resoluion Time', 'fig:cresp'], ['qow', 'Quality Of Work'], ['ssat', 'Staff Satisfaction -HR']],
  TS: [['qobs', 'Quality Observations', 'qa:4'], ['cfb', 'Customer feedback/Wrap up code'], ['util', 'Utilization'], ['crate', 'Contact Rate'], ['adhd', 'Adherence']],
  DE: [['csat', 'DRC-CSAT', 'fig:fcr'], ['fqos', 'Floor Quality of service / Empowerment', 'fig:qos'], ['aht', 'Average Handling Time (AHT)', 'fig:aht'], ['qow', 'Quality of Work '], ['adhd', 'Adherence']],
  'DE-MGR': [['csat', 'DRC-CSAT', 'fig:fcr'], ['fqos', 'Floor Quality of service / Empowerment', 'fig:qos'], ['ssat', 'Staff Satisfaction -HR'], ['sl', 'Service Level %', 'fig:sla'], ['dproj', 'Digital projects achievements  ']],
  QA: [['csat', 'DRC-CSAT', 'fig:fcr@'], ['fqos', 'Floor Quality of service / Empowerment', 'fig:qos@'], ['aht', 'Average Handling Time (AHT)', 'fig:aht@'], ['qow', 'Quality of Work '], ['dev', 'Agent development ']],
  'QA-MGR': [['csat', 'DRC-CSAT', 'fig:fcr'], ['fqos', 'Floor Quality of service / Empowerment', 'fig:qos'], ['aht', 'Average Handling Time (AHT)', 'fig:aht'], ['qow', 'Quality of Work '], ['ssat', 'Staff Satisfaction -HR']],
  WF: [['sl', 'Service Level %', 'fig:sla'], ['radh', 'Resources Adherance ', 'fig:ccadh'], ['qow', 'Quality of Work '], ['adhd', 'Adherance']],
  'WF-MGR': [['sl', 'Service Level %', 'fig:sla'], ['radh', 'Resources Adherance ', 'fig:ccadh'], ['qow', 'Quality of Work '], ['ssat', 'Staff Satisfaction -HR']],
  OP: [['tperf', 'Team Performance'], ['sl', 'Service Level %', 'fig:sla'], ['aht', ' AHT', 'fig:aht'], ['qow', 'Quality of Work ', 'lq'], ['ssmc', 'Staff Satisfaction-MC']],
  'OP-DIG': [['tperf', 'Team Performance', 'fig:smperf'], ['util', 'Utilization', 'fig:smutil'], ['dres', 'Digtal Team Resolution time', 'fig:resolution'], ['qow', 'Quality of Work ', 'lq'], ['ssmc', 'Staff Satisfaction-MC']],
};
/** a card's columns: the October heading when the card has the October KPIs, else the card's own names (a card changed in Settings) */
const headOf = (g, card) => (HEAD[g] && HEAD[g].length === card.kpis.length && HEAD[g].every((h, i) => h[0] === card.kpis[i].id) ? HEAD[g] : card.kpis.map(k => [k.id, k.name]));
// the month's figures under the Virgin sheet (6.5): [figure, label, target, number format, how]. how: n = the average of the n
// rows above; ct, smutil, smperf, tkt = worked out from the sheets; none = the figure typed for the month
const FIGS = [
  ['qos:Virgin', 'Virgin Quality of service / Empowerment', 0.95, '0%'], ['qos:Friendi', 'FRiENDi Quality of service / Empowerment', 0.95, '0%'], ['qos', 'Virgin & FRiENDi', null, '0%', 2],
  ['floor:Virgin', ' Virgin Floor Empowerment', 0.95, '0%'], ['floor:Friendi', 'FRiENDi Floor Empowerment', 0.95, '0%'], ['floor', 'Virgin & FRiENDi', null, '0%', 2],
  ['resolution', ' Resolution', 2 / 24, 'h:mm:ss'],
  ['aht:Virgin', ' Virgin AHT', 150, '[s]'], ['aht:Friendi', 'FRiENDi AHT', 150, '[s]'], ['aht', 'Virgin & FRiENDi', null, '[s]', 2],
  ['sla:Virgin', 'Virgin SLA', '80%/30sec', '0%'], ['sla:Friendi', 'FRiENDi SLA', '80%/30sec', '0%'], ['sla:Friendi Pay', 'Fpay SLA', '80%/30sec', '0%'], ['sla', 'All brands', '80%/30sec', '0%', 3],
  ['fcr:Friendi', 'FRiNDi FCR', '4-5', '0%'], ['fcr:Virgin', 'Virgin FCR', '4-5', '0%'], ['fcr', 'FCR', '4-5', '0%', 2],
  ['ccadh:Virgin', ' Virgin CC Adherance', 1, '0%'], ['ccadh:Friendi', ' FRiENDi CC Adherance', 1, '0%'], ['ccadh', 'Virgin & FRiENDi', null, '0%', 2],
  ['ctperf', 'CT Performance', 0.95, '0%', 'ct'], ['smutil', 'SM Utilization', 1, '0%', 'smutil'], ['smperf', 'SM Performance', 1, '0%', 'smperf'],
  ['tkt', 'TKT Evaluation', 1, '0%', 'tkt'], ['cresp', 'Complaints resolution Time', 0.85, '0%'],
];
const LQ_HEAD = ['No of Observation 5%', 'Observation Accuracy 10%', 'My Work Accuracy 5%', 'Deadline 5%', 'Objection validation 5%', 'Quality Escalation Reports 5%',
  'Operations 30%', 'Call Back 5%', 'Adherence 10%', 'Deadline 5%', 'Reporting 5%', 'One to One 5%', 'Other Task 5%'];

/** a card's band texts for ranks 5 to 1, as the October card tables write them ("95% and above", "90% - 94.99%", "< 80%") */
function bandTexts(k) {
  const b = (k.bands || []).slice(0, 4), low = k.dir === 'low', pct = k.unit === 'pct', clock = k.unit === 'sec' && b.some(v => isNum(+v) && +v >= 600);
  const f = v => (pct ? `${+(v * 100).toFixed(2)}%` : clock ? `${Math.floor(v / 60)}:${String(Math.round(v % 60)).padStart(2, '0')}` : `${+(+v).toFixed(2)}`);
  const step = pct ? 0.0001 : 1, out = []; let prev = null;
  for (const v0 of b) {
    if (v0 == null || v0 === '') { out.push('NIL'); continue; }
    const v = +v0;
    out.push(prev == null ? (low ? `< = ${f(v)}` : `${f(v)} and above`) : low ? `${f(prev + step)} - ${f(v)}` : `${f(v)} - ${f(prev - step)}`);
    prev = v;
  }
  while (out.length < 4) out.push('NIL');
  out.push(prev == null ? '' : low ? `> ${f(prev)}` : `< ${f(prev)}`);
  return out;
}

/**
 * md: { y, m, nd, count (the month's rules), cards: { key: card }, people: [person], virgin: [person], friendi: [person], att, nps,
 * qa, aht, adh, lq, figs: { figure: value }, signers: [[name, designation]] }. A person: { id, name, brand, team (the Virgin and
 * FRiENDi sheets' Team), spv (the CC sheet's Team), card (a card key), base, vals, ranks, weights (by KPI id), finalRank, finalPct,
 * sched, actual, daysPct, target, earned (0 when not eligible), earnedCalc (what the month earns before eligibility), ok, why }.
 */
async function build(md) {
  const S = new W.Styles(), { Sheet } = W;
  const CNT = md.count || K.COUNT0(), people = md.people || [], cards = md.cards || {}, ND = md.nd || C.daysIn(md.y, md.m);
  const F = (o = {}) => ({ name: 'Calibri', sz: 11, color: 'FF000000', ...o });
  const box = 'FF000000', mid = { h: 'center', v: 'center' };
  const st = {
    head: S.get({ font: F({ sz: 12, b: true, color: 'FFFF0000' }), fill: 'FF000000', border: box, align: { ...mid, wrap: true } }),
    headF: S.get({ font: F({ b: true }), fill: 'FF05AAD1', border: box, align: mid }),
    headN: S.get({ font: F({ b: true, color: 'FFC00000' }), fill: 'FFFFFFFF', border: box, align: mid }),
    headQ: S.get({ font: F({ sz: 12, b: true, color: 'FFFFFFFF' }), fill: 'FFC00000', border: box, align: mid }),
    headA: S.get({ font: F({ sz: 10, b: true, color: 'FFFFFFFF' }), fill: 'FFDA8F2B', border: box, align: mid }),
    headU: S.get({ font: { name: 'Segoe UI', sz: 10, b: true, color: 'FFFFFFFF' }, fill: 'FF073673', border: box, align: { ...mid, wrap: true } }),
    headT: S.get({ font: { name: 'Arial', sz: 10, b: true, color: 'FFFFFFFF' }, fill: 'FF7F7F7F', border: box, align: { ...mid, wrap: true } }),
    dayH: S.get({ font: { name: 'Arial', sz: 10, b: true, color: 'FFFFFFFF' }, fill: 'FF7F7F7F', border: box, align: mid, numFmt: 'dd\\-mmm' }),
    plain: S.get({ font: F(), border: box, align: { h: 'center' } }),
    name: S.get({ font: F(), border: box, align: { h: 'center', wrap: true } }),
    note: S.get({ font: F({ b: true }), border: box, align: { h: 'center', wrap: true } }),
    pct: S.get({ font: F(), border: box, align: { h: 'center' }, numFmt: '0%' }),
    n0: S.get({ font: F(), border: box, align: { h: 'center' }, numFmt: '0' }),
    sec: S.get({ font: F(), border: box, align: { h: 'center' }, numFmt: '[s]' }),
    clock: S.get({ font: F(), border: box, align: { h: 'center' }, numFmt: 'h:mm:ss' }),
    rank: S.get({ font: F(), fill: 'FFDBDBDB', border: box, align: { h: 'center' } }),
    fr: S.get({ font: F(), fill: 'FFD9D9D9', border: box, align: { h: 'center' }, numFmt: '0.00' }),
    sr: S.get({ font: F(), border: box, align: { h: 'center' }, numFmt: '0' }),
    tot: S.get({ font: F({ sz: 12, b: true }), border: box, align: { h: 'center' }, numFmt: '_(* #,##0_);_(* \\(#,##0\\);_(* "-"??_);_(@_)' }),
    day: S.get({ font: { name: 'Arial', sz: 10, color: 'FF000000' }, border: box, align: { h: 'center' } }),
    cardT: S.get({ font: F({ sz: 12, b: true }), align: { h: 'left' } }),
    cardS: S.get({ font: F({ b: true }), align: { h: 'left' } }),
    cardH: S.get({ font: F({ b: true }), fill: 'FFD9E1F2', border: box, align: { ...mid, wrap: true } }),
    cardC: S.get({ font: F(), border: box, align: { h: 'center', wrap: true } }),
    cardK: S.get({ font: F({ b: true }), border: box, align: { h: 'left', wrap: true } }),
    figL: S.get({ font: F(), border: box, align: { h: 'left' } }),
    figA: S.get({ font: F({ b: true }), border: box, align: { h: 'left' } }),
    // the approval form
    apT: S.get({ font: F({ sz: 14, b: true }), align: mid }),
    apH: S.get({ font: F({ sz: 12, b: true, color: 'FFFFFFFF' }), fill: 'FFC00000', border: box, align: mid }),
    apC: S.get({ font: F(), border: box, align: { h: 'center' } }),
    apN: S.get({ font: F(), border: box, align: { h: 'left' } }),
    apP: S.get({ font: F(), border: box, align: { h: 'center' }, numFmt: '0%' }),
    apE: S.get({ font: F(), border: box, align: { h: 'center' }, numFmt: '0' }),
    apTot: S.get({ font: F({ sz: 12, b: true, color: 'FFFFFFFF' }), fill: 'FFC00000', border: box, align: { h: 'center' }, numFmt: '_(* #,##0_);_(* \\(#,##0\\);_(* "-"??_);_(@_)' }),
    apSH: S.get({ font: { name: 'Verdana', sz: 8, b: true, color: 'FFFFFFFF' }, fill: 'FFC00000', border: box, align: mid }),
    apS: S.get({ font: { name: 'Verdana', sz: 8, color: 'FF000000' }, border: box, align: { ...mid, wrap: true } }),
  };
  const byName = (a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'en', { sensitivity: 'base' });
  /** rows by ID, for the IDs that appear once in L (a lookup by an ID two rows share would read the first of them) */
  const once = L => { const n = new Map(); L.forEach(r => { const k = key(r.id); if (k) n.set(k, (n.get(k) || 0) + 1); }); return new Map(L.filter(r => n.get(key(r.id)) === 1).map(r => [key(r.id), r])); };
  const ids = once(people);   // a person whose ID is not theirs alone gets typed values, not lookups
  const write = (sh, r, c, v, s, f) => sh.set(r, c, v == null || v === '' ? null : v, s, f || undefined);

  // ---------------- the data sheets (the department sheets read them by ID, so their rows are known first)
  // Tardiness+attendenced: each person's code for every day, the counted columns, scheduled and actual days, minutes late; the block
  // on the right (ID, Name, Scheduled days, Actual days, Tardy) is what the department sheets look up
  const CODES = (CNT.sched || []).map(K.dayCode), iAbs = (CNT.sched || []).indexOf('Absent'), PEN = CNT.absentExtra > 0 || CNT.absentFlat > 0;
  const TA = new Sheet(TAR); TA.tab = 'FFFF0000'; TA.freeze = [2, 5];
  ['ID', 'Name', 'Team', 'Dep'].forEach((h, j) => TA.set(1, j + 1, h, st.headT));
  for (let d = 1; d <= ND; d++) { TA.set(1, 4 + d, new Date(Date.UTC(md.y, md.m - 1, d)), st.dayH); TA.width(4 + d, 8.5); }
  const T0 = 5 + ND, TH = ['Tardy', ...CODES.map(c => c.head), 'Attend', 'Scheduled days', 'Actual days', 'Review Notes'];
  TH.forEach((h, j) => { TA.set(1, T0 + j, h, st.headT); TA.width(T0 + j, 11); });
  const cA = T0 + 1 + CODES.length, M0 = T0 + TH.length + 1;   // Attend; the lookup block's first column (its ID), after a gap
  ['ID', 'Name', 'Scheduled days', 'Actual days', 'Tardy'].forEach((h, j) => TA.set(1, M0 + j, h, st.headT));
  [[1, 12], [2, 32], [3, 11], [4, 7]].forEach(([c, w]) => TA.width(c, w)); TA.width(cA + 3, 30); TA.width(M0, 12); TA.width(M0 + 1, 32); TA.heights[1] = 30;
  const att = md.att || [], fd = colL(5), ld = colL(4 + ND);
  att.forEach((r, i) => {
    const R = 2 + i, rg = `${fd}${R}:${ld}${R}`, actual = r.actual ?? r.attend ?? 0;
    write(TA, R, 1, idv(r.id), st.plain); write(TA, R, 2, r.name, st.name); write(TA, R, 3, r.team, st.plain); write(TA, R, 4, r.dep, st.plain);
    for (let j = 0; j < ND; j++) write(TA, R, 5 + j, (r.days || [])[j], st.day);
    TA.set(R, T0, r.tardy || 0, st.plain);
    // the counts as COUNTIF reads the days (a day the rules count otherwise, such as late beyond the limit, keeps Cadence's number)
    const dd = (r.days || []).slice(0, ND), n = (r.counts || []).map(x => x ?? 0), at0 = r.attend ?? 0;
    CODES.forEach((c, j) => TA.set(R, T0 + 1 + j, n[j] ?? 0, st.plain, cif(dd, c.crit) === (n[j] ?? 0) ? `COUNTIF(${rg},"${c.crit}")` : undefined));
    TA.set(R, cA, at0, st.plain, cif(dd, 'Attend') + dd.filter(isNum).length === at0 ? `COUNTIF(${rg},"Attend")+COUNT(${rg})` : undefined);
    TA.set(R, cA + 1, r.sched ?? 0, st.plain, `SUM(${C.ref(R, T0 + 1)}:${C.ref(R, cA)})`);
    if (!PEN) TA.set(R, cA + 2, actual, st.plain, C.ref(R, cA));
    else {   // Actual days = MIN(Attend, MAX(fewest, Attend - the days taken off for absence)), as the month's rules count them
      const a = C.ref(R, cA), x = iAbs >= 0 && CNT.absentPer === 'day' ? C.ref(R, T0 + 1 + iAbs) : null;
      const off = x ? [CNT.absentExtra ? `${CNT.absentExtra}*${x}` : '', CNT.absentFlat ? `IF(${x}>0,${CNT.absentFlat},0)` : ''].filter(Boolean).join('+') : String(r.extra || 0);
      TA.set(R, cA + 2, actual, st.plain, `MIN(${a},MAX(${CNT.countedMin},${a}-(${off})))`);
    }
    write(TA, R, cA + 3, r.note, st.plain);
    write(TA, R, M0, idv(r.id), st.plain); write(TA, R, M0 + 1, r.name, st.name);
    TA.set(R, M0 + 2, r.sched ?? 0, st.plain, C.ref(R, cA + 1)); TA.set(R, M0 + 3, actual, st.plain, C.ref(R, cA + 2)); TA.set(R, M0 + 4, r.tardy || 0, st.plain, C.ref(R, T0));
  });
  TA.filter = `A1:${colL(M0 + 4)}${att.length + 1}`;
  const TL = n => `${sq(TAR)}!${colL(M0)}:${colL(M0 + n - 1)}`, attBy = once(att);

  // NPS: each agent's DRC-CSAT (Count Response, Score, Final score) and the average under them
  const NP = new Sheet(NPS); NP.grid = true;
  ['ID', 'Employee Name', 'Count Response', 'Score', ' Final score'].forEach((h, j) => NP.set(1, j + 1, h, st.headN));
  [[1, 13], [2, 34], [3, 15], [4, 10], [5, 13]].forEach(([c, w]) => NP.width(c, w));
  const nps = (md.nps || []).slice().sort(byName);
  nps.forEach((r, i) => { const R = 2 + i; write(NP, R, 1, idv(r.id), st.plain); write(NP, R, 2, r.name, st.name); write(NP, R, 3, r.count, st.plain); write(NP, R, 4, r.score, st.plain); write(NP, R, 5, r.final, st.pct); });
  if (nps.length && nps.some(r => isNum(r.final))) { const R = nps.length + 2, a = avg(nps.map(r => r.final)); NP.set(R, 4, a, st.pct, `AVERAGE(E2:E${R - 1})`); NP.set(R, 7, a, st.pct, `D${R}`); }
  NP.filter = `A1:E${nps.length + 1}`; const npsBy = once(nps);

  // QA results: each evaluated person's Calls Score, CR and TKT and their average; the averages under them (TKT Evaluation)
  const QA = new Sheet(QAR); QA.grid = true;
  ['ID', 'Champion Names', 'Team', 'Calls Score', 'CR', 'TKT ', 'Final '].forEach((h, j) => QA.set(1, j + 1, h, st.headQ));
  [[1, 13], [2, 34], [3, 10], [4, 12], [5, 10], [6, 10], [7, 10]].forEach(([c, w]) => QA.width(c, w));
  const qa = (md.qa || []).slice().sort(byName), qaAvgRow = qa.length + 2, qaCol = { 4: 'calls', 5: 'cr', 6: 'tkt' };
  qa.forEach((r, i) => {
    const R = 2 + i; write(QA, R, 1, idv(r.id), st.plain); write(QA, R, 2, r.name, st.name); write(QA, R, 3, r.team, st.plain);
    write(QA, R, 4, r.calls, st.pct); write(QA, R, 5, r.cr, st.pct); write(QA, R, 6, r.tkt, st.pct);
    const a = avg([r.calls, r.cr, r.tkt]); QA.set(R, 7, a, st.pct, a == null ? undefined : `AVERAGE(D${R}:F${R})`);
  });
  if (qa.length) [4, 5, 6, 7].forEach(c => { const a = avg(qa.map(r => (c === 7 ? avg([r.calls, r.cr, r.tkt]) : r[qaCol[c]]))); QA.set(qaAvgRow, c, a, st.pct, a == null ? undefined : `AVERAGE(${colL(c)}2:${colL(c)}${qaAvgRow - 1})`); });
  QA.filter = `A1:G${qa.length + 1}`; const qaBy = once(qa);

  // AHT: each person's AHT in seconds; Adherance & Utilization: each person's average adherence
  const AH = new Sheet(AHTS); AH.grid = true;
  ['ID', 'Name', 'Team', 'AHT'].forEach((h, j) => AH.set(1, j + 1, h, st.headA)); [[1, 13], [2, 34], [3, 11], [4, 10]].forEach(([c, w]) => AH.width(c, w));
  const aht = (md.aht || []).slice().sort(byName);
  aht.forEach((r, i) => { const R = 2 + i; write(AH, R, 1, idv(r.id), st.plain); write(AH, R, 2, r.name, st.name); write(AH, R, 3, r.team, st.plain); write(AH, R, 4, r.sec, st.n0); });
  AH.filter = `A1:D${aht.length + 1}`; const ahtBy = once(aht);
  const AD = new Sheet(ADH); AD.tab = 'FF0070C0';
  ['ID', 'Name', 'Team', 'Avg Adherence (%)'].forEach((h, j) => AD.set(1, j + 1, h, st.headU)); [[1, 13], [2, 34], [3, 11], [4, 17]].forEach(([c, w]) => AD.width(c, w));
  const adh = (md.adh || []).slice().sort(byName);
  adh.forEach((r, i) => { const R = 2 + i; write(AD, R, 1, idv(r.id), st.plain); write(AD, R, 2, r.name, st.name); write(AD, R, 3, r.team, st.plain); write(AD, R, 4, r.avg, isNum(r.avg) ? st.pct : st.plain); });
  AD.filter = `A1:D${adh.length + 1}`; const adhBy = once(adh);

  // ---------------- the month's figures: worked out first, as the department sheets point at their rows on the Virgin sheet
  const vir = md.virgin || [], fri = md.friendi || [];
  const FG = md.figs || {}, figVal = {}, figRow = {}, vTot = vir.length + 3, fig0 = vTot + 1;
  const ofCard = g => people.filter(p => p.card === g);
  FIGS.forEach(([k0, , , , how], i) => {
    figRow[k0] = fig0 + 1 + i;
    if (typeof how === 'number') { const a = avg(FIGS.slice(i - how, i).map(x => figVal[x[0]])); figVal[k0] = isNum(FG[k0]) ? FG[k0] : a; }
    else if (!how) figVal[k0] = isNum(FG[k0]) ? FG[k0] : null;
  });
  figVal.ctperf = avg(ofCard('CT').map(p => p.finalPct));
  figVal.smperf = avg(ofCard('SM').map(p => p.finalPct));
  figVal.smutil = avg(ofCard('SM').map(p => p.vals && p.vals.adh));
  figVal.tkt = qa.length ? avg(qa.map(q => q.tkt)) : null;

  // ---------------- the department sheets
  const deptAt = new Map(), lqCells = [];   // card key → where its people are; the leaders' Quality of Work cells, once the table is written
  for (const D of DEPTS) {
    const sh = new Sheet(D.name); sh.grid = true; if (D.freeze) sh.freeze = D.freeze;
    let R = 1; const done = [];
    for (const g of D.groups) {
      const card = cards[g]; if (!card) continue;
      const L = ofCard(g).sort(byName); if (!L.length && g !== D.groups[0]) continue;
      const H = headOf(g, card), lead = D.team ? 3 : 2, v0 = lead + 1, cFR = v0 + H.length * 2, cFP = cFR + 1, cS = cFP + 1, cA2 = cS + 1, cDP = cA2 + 1, cT = cDP + 1, cE = cT + 1, cN = cE + 1;
      ['ID', 'Name', ...(D.team ? ['Team'] : [])].forEach((h, j) => sh.set(R, j + 1, h, st.head));
      H.forEach(([, l], i) => { sh.set(R, v0 + i * 2, l, st.head); sh.set(R, v0 + i * 2 + 1, D.rank, st.head); });
      ['Final ranking %', 'Final %', D.days[0], D.days[1], 'Actual Days %', 'Incentive Target', 'Earned SR', ...(D.note ? [D.note] : [])].forEach((h, j) => sh.set(R, cFR + j, h, st.head));
      sh.heights[R] = 31.2;
      const first = R + 1, rows = new Map();
      L.forEach((p, i) => {
        const r = first + i, id = key(p.id), mine = ids.has(id) && /^\d/.test(id); rows.set(id, r);
        write(sh, r, 1, idv(p.id), st.plain); write(sh, r, 2, p.name, st.name); if (D.team) write(sh, r, 3, p.spv, st.plain);
        const terms = []; let wSum = 0, raw = 0;
        H.forEach(([kid, , src = ''], i2) => {
          const k = card.kpis[i2], v = p.vals ? p.vals[kid] ?? null : null, rk = p.ranks ? p.ranks[kid] ?? null : null, c = v0 + i2 * 2;
          const dur = /^fig:(aht|resolution)/.test(src), fmt = v === 'NA' ? st.plain : k.unit === 'pct' ? st.pct : dur ? (/resolution/.test(src) ? st.clock : st.sec) : st.n0;
          const xv = v === 'NA' ? 'NA' : !isNum(v) ? null : dur ? v / 86400 : v;
          let f = null;
          const look = (by, field, sheet, n) => { const x = mine ? by.get(id) : null; return x && same(x[field], v) ? `VLOOKUP(A${r},${sheet}!A:${colL(n)},${n},FALSE)` : null; };
          if (src === 'nps') f = look(npsBy, 'final', NPS, 5);
          else if (/^qa:/.test(src)) { const n = +src.slice(3); f = look(qaBy, qaCol[n], sq(QAR), n); }
          else if (src === 'aht') f = look(ahtBy, 'sec', AHTS, 4);
          else if (src === 'adh') f = look(adhBy, 'avg', sq(ADH), 4);
          else if (src === 'tardy') { const x = mine ? attBy.get(id) : null; if (x && same(x.tardy || 0, v)) f = `VLOOKUP(A${r},${TL(5)},5,FALSE)`; }
          else if (/^fig:/.test(src)) {
            const base = src.slice(4).replace('@', ''), own = src.endsWith('@') ? `${base}:${/^virgin/i.test(p.brand || '') ? 'Virgin' : 'Friendi'}` : null;
            const at = [own, base].filter(Boolean).find(x => figRow[x] && isNum(figVal[x])); if (at && same(figVal[at], v)) f = `Virgin!D${figRow[at]}`;
          } else if (src === 'avg:CT' || src === 'avg:above') {
            const G = src === 'avg:CT' ? done.filter(x => x.g === 'CT') : done;
            const fps = people.filter(q => G.some(x => x.g === q.card)).map(q => q.finalPct);
            if (G.length && G.every(x => x.cFP === G[0].cFP) && isNum(avg(fps)) && same(avg(fps), v)) f = `AVERAGE(${colL(G[0].cFP)}${Math.min(...G.map(x => x.first))}:${colL(G[0].cFP)}${Math.max(...G.map(x => x.last))})`;
          } else if (src === 'lq' && D.lq && mine) lqCells.push({ id, r, c, v: xv });
          sh.set(r, c, xv, fmt, f || undefined);
          sh.set(r, c + 1, isNum(rk) ? rk : null, st.rank);
          const w = p.weights && isNum(p.weights[kid]) ? p.weights[kid] : +k.weight || 0;
          if (isNum(rk)) { terms.push(`${colL(c + 1)}${r}*${+w.toFixed(6)}`); wSum += w; raw += rk * w; }
        });
        // the final rank: each rank by its weight (scaled when a KPI has no rank, as Cadence scores it); rounded as the rules round it
        const all = Math.abs(wSum - 1) < 1e-9, sum = terms.join('+'), frF = !terms.length || !isNum(p.finalRank) ? null : all ? sum : `(${sum})/${+wSum.toFixed(6)}`;
        const frRaw = terms.length ? (all ? raw : raw / wSum) : null;
        const frFx = !frF ? null : same(frRaw, p.finalRank) ? frF : CNT.rankDp >= 0 && same(roundTo(frRaw, CNT.rankDp), p.finalRank) ? `ROUND(${frF},${CNT.rankDp})` : null;
        sh.set(r, cFR, p.finalRank ?? null, st.fr, frFx || undefined);
        // the final %: the final rank out of 5 (a table of final %s, or a final % set by hand, is written as it is)
        const FRc = `${colL(cFR)}${r}`, fq = isNum(p.finalRank) ? p.finalRank / 5 : null;
        const fpFx = !isNum(p.finalPct) || fq == null || CNT.pctOf === 'table' ? null : same(fq, p.finalPct) ? (D.pctFx ? D.pctFx(FRc) : `${FRc}/5`) : CNT.pctDp >= 0 && same(roundXl(fq, CNT.pctDp), p.finalPct) ? `ROUND(${FRc}/5,${CNT.pctDp})` : null;
        sh.set(r, cFP, p.finalPct ?? null, st.pct, fpFx || undefined);
        // the days: from the Tardiness+attendenced sheet by ID; the days %, the target and the earned amount from them
        const ax = mine ? attBy.get(id) : null;
        sh.set(r, cS, p.sched ?? null, st.plain, ax && same(ax.sched ?? 0, p.sched) ? `VLOOKUP(A${r},${TL(3)},3,FALSE)` : undefined);
        sh.set(r, cA2, p.actual ?? null, st.plain, ax && same(ax.actual ?? ax.attend ?? 0, p.actual) ? `VLOOKUP(A${r},${TL(4)},4,FALSE)` : undefined);
        const S_ = `${colL(cS)}${r}`, A_ = `${colL(cA2)}${r}`, DP = `${colL(cDP)}${r}`, T_ = `${colL(cT)}${r}`, FP = `${colL(cFP)}${r}`, B = p.base ?? 1000;
        sh.set(r, cDP, p.daysPct ?? null, st.pct, isNum(p.daysPct) && isNum(p.sched) && p.sched > 0 && same(p.actual / p.sched, p.daysPct) ? `${A_}/${S_}` : undefined);
        // money as the month's rules keep it: exact (R15), or made whole SR (rounded, down or up)
        const M = CNT.money || 'exact', whole = e => (M === 'round' ? `ROUND(${e},0)` : M === 'floor' ? `ROUNDDOWN(${e},0)` : M === 'ceil' ? `ROUNDUP(${e},0)` : e);
        const mval = x => (M === 'round' ? Math.round(x) : M === 'floor' ? Math.floor(x + 1e-9) : M === 'ceil' ? Math.ceil(x - 1e-9) : x);
        const tq = isNum(p.daysPct) ? p.daysPct * B : null;
        sh.set(r, cT, p.target ?? null, st.sr, tq != null && isNum(p.target) && same(mval(tq), p.target) ? whole(`${DP}*${B}`) : undefined);
        const E = p.earnedCalc ?? p.earned ?? null;
        const eFx = !isNum(E) || !isNum(p.finalPct) || !isNum(p.target) ? null : M === 'exact' ? (same(p.finalPct * p.target, E) ? `${FP}*${T_}` : null)
          : isNum(p.daysPct) && same(mval(B * p.daysPct * p.finalPct), E) ? whole(`${FP}*${DP}*${B}`) : null;
        sh.set(r, cE, E, st.sr, eFx || undefined);
        if (D.note) write(sh, r, cN, p.ok === false ? p.why || 'Not eligible' : null, st.note);
      });
      const last = first + L.length - 1;
      if (D.filter && g === D.groups[0]) sh.filter = `A${first - 1}:${colL(D.note ? cN : cE)}${Math.max(first - 1, last)}`;   // filters on the header, as October
      done.push({ g, first, last, cFP });
      deptAt.set(g, { sheet: D.name, rows, first, last, cFP, cE, v0, H });
      R = Math.max(R + 1, last + 1);
    }
    // Operation: the leaders' quality table (the EVAL part, 35%; the operations part, 65%, is the senior manager's) and its Final
    if (D.lq) {
      R += 2;
      ['ID', 'Name', ...LQ_HEAD, 'Final'].forEach((h, j) => sh.set(R, j + 1, h, st.head)); sh.heights[R] = 31.2;
      const at = new Map();
      (md.lq || []).slice().sort(byName).forEach((x, i) => {
        const r = R + 1 + i, items = x.items || [], tot = items.some(isNum) ? items.filter(isNum).reduce((a, b) => a + b, 0) : null;
        write(sh, r, 1, idv(x.id), st.plain); write(sh, r, 2, x.name, st.name);
        LQ_HEAD.forEach((h, j) => write(sh, r, 3 + j, isNum(items[j]) ? items[j] : null, st.pct));
        sh.set(r, 3 + LQ_HEAD.length, tot, st.pct, `SUM(C${r}:${colL(2 + LQ_HEAD.length)}${r})`);
        at.set(key(x.id), { r, v: tot });
      });
      R += 1 + (md.lq || []).length;
      for (const o of lqCells) { const q = at.get(o.id); if (q && isNum(o.v) && same(q.v, o.v)) sh.set(o.r, o.c, o.v, st.pct, `${colL(3 + LQ_HEAD.length)}${q.r}`); }
    }
    // the card tables: each card's KPIs, scope, target, weight and the bands for ranks 5 to 1
    R += 3;
    for (const g of D.groups) {
      const card = cards[g]; if (!card) continue;
      const at = D.at || 2, sc = D.scope !== false, cK = at, cTg = sc ? at + 2 : at + 1, cW = cTg + 1, cB = cW + 1, H = headOf(g, card);
      sh.set(R, cK, card.title || g, st.cardT); R++;
      sh.set(R, cK, `Monthly (${Number(card.base || 1000).toLocaleString('en-US')} SAR)`, st.cardS); sh.set(R, cTg, 'Ranking', st.cardS); R++;
      sh.set(R, cK, 'KPI', st.cardH); if (sc) sh.set(R, cK + 1, 'Scope', st.cardH); sh.set(R, cTg, 'Target', st.cardH); sh.set(R, cW, 'Weight (%)', st.cardH);
      [5, 4, 3, 2, 1].forEach((n, j) => sh.set(R, cB + j, n, st.cardH)); R++;
      const w0 = R;
      card.kpis.forEach((k, i) => {
        sh.set(R, cK, (H[i] && H[i][1]) || k.name, st.cardK);
        if (sc) sh.set(R, cK + 1, k.fig ? (card.scope === 'brand' ? 'Own brand' : 'Virgin & FRiENDi') : null, st.cardC);
        sh.set(R, cTg, K.target(k) || null, st.cardC); sh.set(R, cW, +k.weight || 0, st.pct);
        bandTexts(k).forEach((t, j) => sh.set(R, cB + j, t || null, st.cardC)); R++;
      });
      sh.set(R, cK, 'Total:', st.cardK); sh.set(R, cW, card.kpis.reduce((a, k) => a + (+k.weight || 0), 0), st.pct, `SUM(${colL(cW)}${w0}:${colL(cW)}${R - 1})`); R += 3;
    }
    [[1, 13], [2, 32]].forEach(([c, w]) => sh.width(c, w)); for (let c = 3; c <= 24; c++) if (sh.widths[c] == null) sh.width(c, 14);
    deptAt.set('#' + D.name, sh);
  }

  // ---------------- Virgin and FRiENDi: each person's final % and earned from their department sheet; the total; the figures
  const brandSheet = (name, L) => {
    const sh = new Sheet(name); sh.grid = true;
    ['ID', 'Name', 'Team', 'Final %', 'Earned SR', 'Comment'].forEach((h, j) => sh.set(1, j + 1, h, name === 'Virgin' ? st.head : st.headF));
    [[1, 13.3], [2, 39.3], [3, 19.1], [4, 12.6], [5, 15.6], [6, 36.3]].forEach(([c, w]) => sh.width(c, w)); sh.filter = `A1:F${L.length + 1}`;
    L.forEach((p, i) => {
      const r = 2 + i, at = deptAt.get(p.card), id = key(p.id), row = at && ids.has(id) && /^\d/.test(id) ? at.rows.get(id) : null;
      write(sh, r, 1, idv(p.id), st.plain); write(sh, r, 2, p.name, st.name); write(sh, r, 3, p.team, st.plain);
      const look = col => `VLOOKUP(A${r},${sq(at.sheet)}!A:${colL(col)},${col},FALSE)`;
      sh.set(r, 4, p.finalPct ?? null, st.pct, row ? look(at.cFP) : undefined);
      const earned = p.ok === false ? 0 : p.earned ?? null, dept = p.earnedCalc ?? p.earned ?? null;
      sh.set(r, 5, earned, st.sr, row && p.ok !== false && isNum(earned) && same(dept, earned) ? look(at.cE) : undefined);   // not eligible: 0, and why
      write(sh, r, 6, p.ok === false ? p.why || 'Not eligible' : null, st.note);
    });
    if (name !== 'Virgin') return sh;
    sh.set(vTot, 5, L.reduce((a, p) => a + (p.ok === false ? 0 : isNum(p.earned) ? p.earned : 0), 0), st.tot, L.length ? `SUM(E2:E${L.length + 1})` : undefined);
    sh.set(fig0, 2, 'KPI', st.cardH); sh.set(fig0, 3, 'Target', st.cardH); sh.set(fig0, 4, null, st.cardH);
    FIGS.forEach(([k0, label, tg, fmt, how], i) => {
      const r = figRow[k0], style = fmt === '0%' ? st.pct : fmt === '[s]' ? st.sec : st.clock, v = figVal[k0], xv = isNum(v) && (fmt === '[s]' || fmt === 'h:mm:ss') ? v / 86400 : v;
      sh.set(r, 2, label, typeof how === 'number' ? st.figA : st.figL);
      sh.set(r, 3, tg, typeof tg === 'string' ? st.plain : fmt === '[s]' ? st.n0 : style);
      let f = null;
      if (typeof how === 'number') { const parts = FIGS.slice(i - how, i).map(x => figVal[x[0]]); if (parts.some(isNum) && same(avg(parts), v)) f = `AVERAGE(D${r - how}:D${r - 1})`; }
      else if (how === 'ct' || how === 'smperf' || how === 'smutil') {
        const d = deptAt.get(how === 'ct' ? 'CT' : 'SM'), ai = d ? d.H.findIndex(h => h[0] === 'adh') : -1;
        const col = !d || d.last < d.first ? 0 : how === 'smutil' ? (ai >= 0 ? d.v0 + ai * 2 : 0) : d.cFP;
        if (col && isNum(v)) f = `AVERAGE(${sq(d.sheet)}!${colL(col)}${d.first}:${colL(col)}${d.last})`;
      } else if (how === 'tkt' && qa.length && isNum(v)) f = `${sq(QAR)}!F${qaAvgRow}`;
      sh.set(r, 4, xv ?? null, style, f || undefined);
    });
    return sh;
  };
  const VS = brandSheet('Virgin', vir), FS = brandSheet('FRiENDi', fri);

  // ---------------- Approval Forms: "Final result For <Mon>. <YYYY> Incentive": the Virgin sheet's people, zero earners included
  // (R24), their total and the four signatures (the names and designations of Supervisors › Set once)
  const AF = new Sheet('Approval Forms'); AF.grid = true; AF.print = { onePage: true };   // printed on one page to be signed, as October
  AF.set(1, 1, ` Final result For ${MON[md.m - 1]}. ${md.y} Incentive `, st.apT); AF.merge(1, 1, 1, 5); AF.heights[1] = 18;
  ['ID', 'Name', 'Final %', 'Earned SR'].forEach((h, j) => AF.set(2, j + 1, h, st.apH)); AF.heights[2] = 15.6;
  [[1, 14.66], [2, 38.89], [3, 21.89], [4, 12.33], [5, 17.11]].forEach(([c, w]) => AF.width(c, w));
  const vOnce = once(vir);
  vir.forEach((p, i) => {
    const r = 3 + i, ok = vOnce.has(key(p.id)) && /^\d/.test(key(p.id));
    write(AF, r, 1, idv(p.id), st.apC); write(AF, r, 2, p.name, st.apN);
    AF.set(r, 3, p.finalPct ?? null, st.apP, ok ? `VLOOKUP(A${r},Virgin!A:D,4,FALSE)` : undefined);
    AF.set(r, 4, p.ok === false ? 0 : p.earned ?? null, st.apE, ok ? `VLOOKUP(A${r},Virgin!A:E,5,FALSE)` : undefined);
  });
  const aT = 3 + vir.length;
  [1, 2, 3].forEach(c => AF.set(aT, c, null, st.apTot)); AF.merge(aT, 1, aT, 3); AF.heights[aT] = 15.6;
  AF.set(aT, 4, vir.reduce((a, p) => a + (p.ok === false ? 0 : isNum(p.earned) ? p.earned : 0), 0), st.apTot, vir.length ? `SUM(D3:D${aT - 1})` : undefined);
  let r2 = aT + 2;
  [null, null, 'Designation', 'Signature', 'Date'].forEach((h, j) => AF.set(r2, j + 1, h, st.apSH)); AF.merge(r2, 1, r2, 2); r2++;
  (md.signers || []).forEach(([nm, des], i) => {
    const n = i < 2 ? 2 : 3;   // as on the form: two rows for the first two, three for the others
    for (let j = 0; j < n; j++) for (let c = 1; c <= 5; c++) AF.set(r2 + j, c, j === 0 && c === 1 ? nm || null : j === 0 && c === 3 ? des || null : null, st.apS);
    AF.merge(r2, 1, r2 + n - 1, 2); AF.merge(r2, 3, r2 + n - 1, 3); AF.merge(r2, 4, r2 + n - 1, 4); AF.merge(r2, 5, r2 + n - 1, 5); r2 += n;
  });

  // the October file's order: the approval form, the two brands, the department sheets, the data sheets (checked again on the final
  // October 2026 workbook on 21 December 2026: the approval form is its first sheet, Virgin its second)
  return W.pack([AF, VS, FS, ...DEPTS.map(D => deptAt.get('#' + D.name)), NP, QA, AH, AD, TA], S);
}
return { build, fileName, bandTexts, DEPTS, HEAD, FIGS, LQ_HEAD };
})(typeof Core !== 'undefined' ? Core : require('./core.js'), typeof Writer2 !== 'undefined' ? Writer2 : require('./writer2.js'), typeof Kpi !== 'undefined' ? Kpi : require('./kpi.js'));
if (typeof module !== 'undefined') module.exports = WriterMCI;
