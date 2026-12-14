/* KPI scorecards: rank each KPI 1-5 from its bands, weight them, and turn the final % into the incentive. Pure functions. */
'use strict';
const Kpi = ((C) => {
const { normSpace, normName } = C;
// src: where the value comes from. adh = monthly adherence (Genesys), adhUnder = days under the adherence target,
// aht = AHT seconds (Genesys), tardy = tardy minutes (attendance), file = a column in the KPI file, team = the average final % of
// the people the person supervises (Team Performance).
// unit: pct (0-1), sec, min, days, num. dir: high = higher is better (bands are minimums), low = lower is better (bands are maximums).
// bands: [rank5, rank4, rank3, rank2] thresholds; null = that rank is not used ("NIL"/"n/a"). Anything outside rank 2 (or 3) = 1.
// fig: the KPI takes the month's figure (one number per brand, typed once a month) when there is one. A card's scope says which
// figure: 'all' (all brands; the average of the brands when no all-brands figure is typed) or 'brand' (the person's brand).
// A card's pay: its own incentive base, one number or one per brand (the SPVs' and the managers' cards); none (or null, a base cleared by hand) = the brand's base.
const K = (id, name, src, unit, dir, weight, bands, aliases = [], more) => ({ id, name, src, unit, dir, weight, bands, aliases, ...(more || {}) });
const PCT4 = [0.95, 0.90, 0.85, 0.80], QOW = [0.98, 0.95, 0.90, null], AHT4 = [150, 160, 170, 180], SL4 = [0.85, 0.80, 0.75, 0.70];
const FIG = { fig: true };
// the leads' base: 1600 SR for Virgin, 1000 SR for FRiENDi. The WF, Quality and Digital experience managers: 1600 SR, as the final
// October 2026 incentive workbook pays them (MGR_PAY)
const LEAD = { Virgin: 1600, Friendi: 1000, 'Friendi Pay': 1000 }, MGR_PAY = 1600;
// the KPIs many cards share (as the September 2026 incentive file has them)
const csat = w => K('csat', 'DRC-CSAT', 'file', 'pct', 'high', w, [0.85, 0.80, 0.60, null], ['drc csat', 'csat', 'drccsat']);
const qow = (w, b = QOW) => K('qow', 'Quality of Work', 'file', 'pct', 'high', w, b, ['quality', 'quality of work']);
const adhd = w => K('adhd', 'Adherence (days under 95%)', 'adhUnder', 'days', 'low', w, [2, 4, 6, null], []);
const fqos = w => K('fqos', 'Floor Quality of Service / Empowerment', 'file', 'pct', 'high', w, PCT4, ['floor quality of service', 'floor quality of service empowerment', 'floor quality', 'empowerment'], FIG);
const ahtF = w => K('aht', 'AHT', 'aht', 'sec', 'low', w, AHT4, ['average handling time', 'average handling time aht'], FIG);
const sl = w => K('sl', 'Service Level', 'file', 'pct', 'high', w, SL4, ['service level', 'service level %', 'sla'], FIG);
const radh = w => K('radh', 'Resources Adherence', 'file', 'pct', 'high', w, PCT4, ['resources adherence', 'resource adherence', 'resources adherance'], FIG);
const tperf = w => K('tperf', 'Team Performance', 'team', 'pct', 'high', w, SL4, ['team performance']);
const cresp = w => K('cresp', 'Complaints Resolution Time', 'file', 'pct', 'high', w, [0.85, 0.80, 0.70, 0.60], ['complaints resolution time', 'complaint resolution time', 'complaints resoluion time'], FIG);
const ssat = w => K('ssat', 'Staff Satisfaction (HR)', 'file', 'pct', 'high', w, [0.74, 0.70, 0.65, null], ['staff satisfaction hr', 'staff satisfaction', 'staff satisfaction -hr']);
const ssmc = w => K('ssmc', 'Staff Satisfaction (MC)', 'file', 'pct', 'high', w, [0.80, 0.75, 0.70, null], ['staff satisfaction mc', 'staff satisfaction-mc']);
const util = (w, more) => K('util', 'Utilization', 'file', 'pct', 'high', w, PCT4, ['utilisation'], more);
const DEFAULTS = {
  base: 1000,
  teams: {
    CC: { title: 'Member Care Champion', kpis: [
      K('csat', 'DRC-CSAT', 'file', 'pct', 'high', 0.25, [0.85, 0.80, 0.60, null], ['drc csat', 'csat', 'drccsat']),
      K('qobs', 'Quality Observations', 'file', 'pct', 'high', 0.25, PCT4, ['quality', 'quality observation', 'quality obs']),
      K('aht', 'AHT', 'aht', 'sec', 'low', 0.05, [150, 159, 169, null], ['average handling time', 'aht']),   // R11: 151–159 is 4, 160–169 is 3, 170 and over is 1
      K('emp', 'Empowerment Utilization', 'file', 'pct', 'high', 0.15, PCT4, ['empowerment', 'empowerment utilisation']),
      K('fcr', 'Call Reason & FCR Accuracy', 'file', 'pct', 'high', 0.10, PCT4, ['call reason fcr accuracy', 'fcr accuracy', 'call reason', 'fcr']),
      K('adh', 'Adherence', 'adh', 'pct', 'high', 0.10, PCT4, ['adherance']),
      K('tardy', 'Tardiness', 'tardy', 'min', 'low', 0.10, [4, 10, 15, 20], ['tardy']),
    ] },
    SM: { title: 'Member Care Social Media', kpis: [
      K('qobs', 'Quality Observations', 'file', 'pct', 'high', 0.20, PCT4, ['quality', 'quality observation']),
      K('emp', 'Empowerment Utilization', 'file', 'pct', 'high', 0.10, PCT4, ['empowerment']),
      K('fcr', 'Call Reason & FCR Accuracy', 'file', 'pct', 'high', 0.15, PCT4, ['call reason fcr accuracy', 'fcr accuracy', 'fcr']),
      K('adh', 'Adherence', 'adh', 'pct', 'high', 0.20, PCT4, ['adherance']),
      K('aht', 'SM AHT', 'aht', 'sec', 'low', 0.25, [179, 239, 359, 479], ['sm average handling time', 'aht']),   // R11: 180–239 is 4, 480 and over is 1
      K('tardy', 'Tardiness', 'tardy', 'min', 'low', 0.10, [9, 14, 20, 29], ['tardy']),
    ] },
    CT: { title: 'Member Care Complaint Team Champion', kpis: [
      K('csat', 'DRC-CSAT', 'file', 'pct', 'high', 0.25, [0.85, 0.80, 0.60, null], ['drc csat', 'csat']),
      K('qow', 'Quality of Work', 'file', 'pct', 'high', 0.25, [0.98, 0.95, 0.90, null], ['quality', 'quality of work']),
      K('qa', 'QA Evaluation', 'file', 'pct', 'high', 0.20, PCT4, ['qa evaluation', 'qa']),
      K('util', 'Utilization', 'file', 'pct', 'high', 0.20, PCT4, ['utilisation']),
      K('adhd', 'Adherence (days under 95%)', 'adhUnder', 'days', 'low', 0.10, [2, 4, 6, null], []),
    ] },
    // the specialists rank their own brand's figures (Virgin's Floor QoS and AHT for a Virgin specialist)
    QA: { title: 'Member Care Quality Specialist', scope: 'brand', kpis: [
      K('csat', 'DRC-CSAT', 'file', 'pct', 'high', 0.25, [0.85, 0.80, 0.60, null], ['drc csat', 'csat']),
      K('fqos', 'Floor Quality of Service / Empowerment', 'file', 'pct', 'high', 0.25, PCT4, ['floor quality of service', 'floor quality', 'empowerment'], FIG),
      K('aht', 'AHT', 'aht', 'sec', 'low', 0.10, [150, 160, 170, 180], ['average handling time'], FIG),
      K('qow', 'Quality of Work', 'file', 'pct', 'high', 0.20, [0.98, 0.95, 0.90, null], ['quality', 'quality of work']),
      K('dev', 'Agent Development', 'file', 'pct', 'high', 0.20, PCT4, ['agent development', 'development']),
    ] },
    WF: { title: 'Member Care Support WF Specialist', kpis: [
      K('sl', 'Service Level', 'file', 'pct', 'high', 0.30, [0.85, 0.80, 0.75, 0.70], ['service level'], FIG),
      K('radh', 'Resources Adherence', 'file', 'pct', 'high', 0.25, PCT4, ['resources adherence', 'resource adherence', 'resources adherance'], FIG),
      K('qow', 'Quality of Work', 'file', 'pct', 'high', 0.40, QOW, ['quality', 'quality of work']),   // R11 (6.4): Quality of Work has the same bands on every card
      K('adhd', 'Adherence (days under 95%)', 'adhUnder', 'days', 'low', 0.05, [2, 4, 6, null], []),
    ] },
    TS: { title: 'Tele Sales Champion', pay: 1000, kpis: [
      K('qobs', 'Quality Observations', 'file', 'pct', 'high', 0.25, PCT4, ['quality', 'quality observation', 'quality observations']),
      K('cfb', 'Customer Feedback / Wrap-up Code', 'file', 'pct', 'high', 0.20, PCT4, ['customer feedback wrap up code', 'customer feedback', 'wrap up code']),
      util(0.20),
      K('crate', 'Contact Rate', 'file', 'num', 'high', 0.25, [100, 90, 80, 70], ['contact rate']),
      adhd(0.10),
    ] },
    DE: { title: 'Member Care Digital Experience Champion', pay: 1600, kpis: [csat(0.25), fqos(0.20), ahtF(0.15), qow(0.30), adhd(0.10)] },
    OP: { title: 'Member Care SPV / Leaders', pay: LEAD, kpis: [tperf(0.25), sl(0.30), ahtF(0.10), qow(0.25), ssmc(0.10)] },
    // the cards of one role (a person takes one on their page, or with the roster's Scorecard column)
    'OP-DIG': { title: 'Member Care Digital Manager', pay: LEAD, kpis: [tperf(0.25), util(0.20, FIG),
      K('dres', 'Digital Team Resolution Time', 'file', 'sec', 'low', 0.20, [1800, 2099, 2399, 2699], ['digital team resolution time', 'digtal team resolution time'], FIG), qow(0.25), ssmc(0.10)] },
    'CT-SPV': { title: 'Complaint SPV', pay: LEAD, kpis: [csat(0.25), tperf(0.20), cresp(0.20), qow(0.25), ssmc(0.10)] },
    'CT-CCM': { title: 'Member Care Complaint and Control Manager', pay: 1000, kpis: [csat(0.25), K('cstc', 'CST Compliance', 'file', 'pct', 'high', 0.15, PCT4, ['cst compliance']), cresp(0.20),
      K('csts', 'CST SLA', 'file', 'pct', 'high', 0.20, PCT4, ['cst sla']), qow(0.20)] },
    'CT-SGM': { title: 'Member Care Complaint Management & Service Governance Senior Manager', kpis: [csat(0.25), tperf(0.20), cresp(0.20), qow(0.25), ssat(0.10)] },
    'QA-MGR': { title: 'Member Care Quality Manager', pay: MGR_PAY, kpis: [csat(0.25), fqos(0.30), ahtF(0.10), qow(0.25), ssat(0.10)] },
    'WF-MGR': { title: 'Member Care Support WF Manager', pay: MGR_PAY, kpis: [sl(0.30), radh(0.25), qow(0.35), ssat(0.10)] },
    'DE-MGR': { title: 'Member Care Digital Experience Manager', pay: MGR_PAY, kpis: [csat(0.25), fqos(0.20), ssat(0.10), sl(0.10),
      K('dproj', 'Digital Projects Achievements', 'file', 'pct', 'high', 0.35, PCT4, ['digital projects achievements', 'digital projects'])] },
  },
};
/** the cards of one role, not of a whole team (their keys are not departments) */
const isRoleCard = key => /-/.test(String(key || ''));
const SRC = { adh: 'Adherence from Genesys', adhUnder: 'Days under the adherence target (Genesys; Tele Sales and Digital Experience: the fingerprint report)', aht: 'AHT from Genesys (seconds)', tardy: 'Tardy minutes from the attendance', file: 'The quality EVAL, or a value typed in KPI results',
  team: 'Team Performance: the average final % of the people they supervise' };
/** a KPI that is not applicable this month ("NA" in the KPI file, or typed by hand) */
const NA = 'NA';
const clone = o => JSON.parse(JSON.stringify(o));

/** rank 1-5 for one value; null when there is no value. edge 'out': a value exactly on a band edge does not reach it */
function rank(k, v, edge) {
  if (v == null || !Number.isFinite(v)) return null;
  const b = k.bands, levels = [5, 4, 3, 2], out = edge === 'out';
  for (let i = 0; i < 4; i++) {
    const t = b[i]; if (t == null || t === '') continue;
    if (out ? (k.dir === 'low' ? v < t - 1e-9 : v > t + 1e-9) : (k.dir === 'low' ? v <= t + 1e-9 : v >= t - 1e-9)) return levels[i];
  }
  return 1;
}

// ---------------------------------------------------------------- how it is counted: one section of every set of rules
// The day codes that can make a scheduled day (besides Attend and late days), with the incentive workbook's column header and
// COUNTIF criterion. The first eight are the tool's own columns, in their order; the other leaves count only when the rules tick them.
const DC = (code, head, crit, test) => ({ code, head, crit, test });
const same = code => v => normName(v) === normName(code);
const DAY_CODES = [
  DC('AL', 'AL leave', 'AL', v => v === 'AL'), DC('SL', 'SL leaves', 'SL', v => v === 'SL'), DC('National Day', 'National Day', 'National Day*', v => /^national day/i.test(v)),
  DC('Compassionate Leave', 'Compassionate Leave', 'Compassionate*', v => /^compassionate/i.test(v)), DC('Eid', 'EID', 'Eid', v => /^eid$/i.test(v)), DC('ML', 'ML', 'ML', v => v === 'ML'),
  DC('Unpaid', 'Unpaid', 'Unpaid', v => v === 'Unpaid'), DC('Absent', 'Absent', 'Absent', v => v === 'Absent'),
];
const MORE_CODES = [DC('Founding Day', 'Founding Day', 'Founding Day', same('Founding Day')), DC('Paternity', 'Paternity leave', 'Paternity', same('Paternity')),
  DC('Marriage', 'Marriage leave', 'Marriage', same('Marriage')), DC('Exam', 'Exam', 'Exam', same('Exam')), DC('Other leave', 'Other leave', 'Other leave', same('Other leave'))];
/** every code the rules can count as a scheduled day, in the workbook's column order */
const CODES = [...DAY_CODES, ...MORE_CODES].map(d => d.code);
/** a code's entry: the tool's own, a known leave, or any other leave counted by its name (the workbook column takes its name) */
const dayCode = code => DAY_CODES.find(d => d.code === code) || MORE_CODES.find(d => d.code === code) || DC(code, code, code, same(code));
// the defaults count as the tool always did, except that percent KPIs and the final % are rounded to a whole % (94.99% → 95%), as the
// old incentive files did. The days % is never rounded: the old files pay with the exact days. cv: 2 marks a section saved since then.
// secDp: seconds KPIs (AHT) are ranked on whole seconds, as the incentive file shows them (150.29 s ranks as 150, 159.97 s as 160).
// na: a KPI marked NA for a person ranks 5, as the September 2026 file has it ('scale': it is left out and the others are scaled).
// money: 'exact' keeps the target and the earned amount with their decimals (shown as whole SR; a total adds the exact amounts), as
// the final October 2026 incentive workbook does (Edition 2.0, R15); 'round', 'floor' and 'ceil' make whole SR. cv 3: a section
// saved before then with the old default, 'round', takes 'exact'.
const CV = 3;
const COUNT0 = { sched: DAY_CODES.map(d => d.code), lateOver: 0, absentExtra: 0, absentPer: 'day', absentFlat: 0, countedMin: 0, eligDays: 'attended', missing: 'scale', edge: 'in',
  rankDp: 2, valDp: 0, secDp: 0, na: 'rank5', pctOf: 'rank5', pctTable: [], pctDp: 2, daysPct: 'ratio', money: 'exact', attitude: 'attitude|abuse|hr action', cv: CV };
const NORMED = new WeakSet();   // sections already made whole (they are never changed: an edit makes a new one)
/** a saved 'count' section made whole and safe: anything missing or out of range takes the default */
function normCount(c) {
  if (c && NORMED.has(c)) return c;
  const o = c && typeof c === 'object' ? c : {}, D = COUNT0;
  const num = (v, lo, hi, def) => { const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? +v : NaN; return Number.isFinite(n) ? Math.round(Math.min(hi, Math.max(lo, n))) : def; };
  const one = (v, list, def) => (list.includes(v) ? v : def);
  const sched = Array.isArray(o.sched) ? [...new Set(o.sched.filter(x => typeof x === 'string').map(x => normSpace(x)).filter(x => x && !/^(attend|off)$/i.test(x)))] : D.sched.slice();
  sched.sort((a, b) => (CODES.indexOf(a) + 1 || 99) - (CODES.indexOf(b) + 1 || 99));
  const pctTable = (Array.isArray(o.pctTable) ? o.pctTable : []).map(x => ({ min: x && Number.isFinite(+x.min) ? Math.min(5, Math.max(0, +x.min)) : NaN, pct: x && Number.isFinite(+x.pct) ? Math.min(2, Math.max(0, +x.pct)) : NaN }))
    .filter(x => Number.isFinite(x.min) && Number.isFinite(x.pct)).sort((a, b) => b.min - a.min);
  let attitude = typeof o.attitude === 'string' ? o.attitude.trim() : D.attitude;
  try { new RegExp(attitude, 'i'); } catch (e) { attitude = D.attitude; }
  const n = { sched, lateOver: num(o.lateOver, 0, 1440, 0), absentExtra: num(o.absentExtra, 0, 31, 0), absentPer: one(o.absentPer, ['day', 'run'], 'day'), absentFlat: num(o.absentFlat, 0, 31, 0),
    countedMin: num(o.countedMin, 0, 31, 0), eligDays: one(o.eligDays, ['attended', 'counted'], 'attended'), missing: one(o.missing, ['scale', 'rank1', 'none'], 'scale'), edge: one(o.edge, ['in', 'out'], 'in'),
    rankDp: num(o.rankDp, -1, 4, 2), valDp: num(o.valDp, -1, 4, 0), secDp: num(o.secDp, -1, 3, 0), na: one(o.na, ['rank5', 'scale'], 'rank5'), pctOf: one(o.pctOf, ['rank5', 'table'], 'rank5'), pctTable, pctDp: num(o.pctDp, -1, 6, 2),
    daysPct: one(o.daysPct, ['ratio', 'full'], 'ratio'), money: one(o.money, ['exact', 'round', 'floor', 'ceil'], D.money), attitude, cv: CV };
  NORMED.add(n); return n;
}
/** a 'count' section as it was saved. One saved before the rounding defaults (no cv) had 'not rounded' as its default, so 'not
    rounded' there takes today's default; one saved before cv 3 had 'round' as the default for the money, so 'round' there takes
    'exact' (Edition 2.0, R15: the earned amount keeps its decimals, as the final workbook); anything saved since stays as it is */
function fromSaved(c) {
  if (!c || typeof c !== 'object' || +c.cv >= CV) return c;
  const old = +c.cv || 0;
  return { ...c, cv: CV, ...(old < 2 && +c.valDp === -1 ? { valDp: COUNT0.valDp } : {}), ...(old < 2 && +c.pctDp === -1 ? { pctDp: COUNT0.pctDp } : {}), ...(old < 3 && (c.money == null || c.money === 'round') ? { money: 'exact' } : {}) };
}
/** the fields of a 'count' section that differ from the defaults ({} when it counts with the defaults) */
function countDiff(cfg) { const c = normCount(cfg), out = {}; for (const f of Object.keys(COUNT0)) if (JSON.stringify(c[f]) !== JSON.stringify(COUNT0[f])) out[f] = c[f]; return out; }
/** which days count (the codes and the late limit): rows counted with other day rules are counted again */
const dayRulesKey = cfg => { const c = normCount(cfg); return JSON.stringify([c.sched, c.lateOver]); };
/** days taken off for absence, and the days that count for the incentive (never above the days attended, never below 0) */
function penalty(attended, absent, runs, cfg) {
  const c = normCount(cfg), extra = c.absentExtra * (c.absentPer === 'run' ? runs || 0 : absent || 0) + (absent > 0 ? c.absentFlat : 0);
  if (!extra || attended == null) return { extra: 0, counted: attended };
  return { extra, counted: Math.max(0, Math.min(attended, Math.max(c.countedMin, attended - extra))) };
}
/**
 * One person's month of days: day codes, late minutes (numbers), 'Attend', 'OFF', or blank.
 * attended = Attend + late days (a day late by more than lateOver minutes counts as Absent; its minutes still count as tardy);
 * sched = attended + every day whose code is in cfg.sched; runs = runs of Absent days (OFF and blank days do not break a run);
 * counted = attended less the absence penalty. With the defaults this is exactly the count of the incentive workbook.
 */
function countDays(days, cfg) {
  const c = normCount(cfg), tests = c.sched.map(dayCode);
  const byCode = {}, other = {}; c.sched.forEach(x => { byCode[x] = 0; });
  let attended = 0, attend = 0, late = 0, lateAbs = 0, tardy = 0, absent = 0, sched = 0, off = 0, runs = 0, inRun = false;
  for (const d of days || []) {
    let v = d;
    if (v == null || v === '') continue;
    if (typeof v === 'number') {
      if (v > 0) tardy += v;
      if (!(c.lateOver > 0 && v > c.lateOver)) { attended++; sched++; if (v > 0) late++; else attend++; inRun = false; continue; }
      lateAbs++; v = 'Absent';
    }
    if (v === 'Attend') { attended++; attend++; sched++; inRun = false; continue; }
    v = String(v);
    if (v === 'OFF') { off++; continue; }
    if (v === 'Absent') { absent++; if (!inRun) runs++; inRun = true; } else inRun = false;
    const j = tests.findIndex(t => t.test(v));
    if (j >= 0) { byCode[c.sched[j]]++; sched++; } else other[v] = (other[v] || 0) + 1;
  }
  const p = penalty(attended, absent, runs, c);
  return { byCode, other, attended, attend, late, lateAbs, tardy, absent, runs, sched, off, extra: p.extra, counted: p.counted };
}
const bandVal = (k, v) => (k.unit === 'pct' ? `${+(Math.floor(v * 100000) / 1000).toFixed(3)}%` : `${Math.floor(+v * 1000) / 1000}`);
/** the band a rank was given for, in words: '≥ 90%', '≤ 4', or below the last band */
function bandOf(k, r, edge) {
  if (r == null) return '';
  const out = edge === 'out', lo = k.dir === 'low', b = k.bands || [];
  if (r >= 2) { const t = b[5 - r]; return t == null || t === '' ? '' : `${lo ? (out ? '<' : '≤') : (out ? '>' : '≥')} ${bandVal(k, t)}`; }
  const used = b.filter(t => t != null && t !== ''), t = used[used.length - 1];
  return t == null ? 'no bands' : `${lo ? (out ? '≥' : '>') : (out ? '≤' : '<')} ${bandVal(k, t)}`;
}
/** seconds from a time typed as h:mm:ss or mm:ss ('2:32' is 152), or null */
function clockSec(t) { const m = /^(\d+):([0-5]?\d)(?::([0-5]?\d(?:\.\d+)?))?$/.exec(t); if (!m) return null; return m[3] == null ? +m[1] * 60 + +m[2] : +m[1] * 3600 + +m[2] * 60 + +m[3]; }
/** turn a raw file value into the KPI's unit: percentages may come as 0.89, 89, "89%" or a 1-5 score (CSAT); seconds as 152, '2:32' or
    an Excel time (a fraction of a day). "NA" or "N/A" marks a KPI that is not applicable this month (NA); any other text is no value */
function normValue(k, raw) {
  if (raw == null || raw === '') return null;
  if (raw === NA) return NA;
  let s = raw, pctSign = false;
  if (raw instanceof Date && k.unit === 'sec') return Number.isFinite(raw.getTime()) ? raw.getUTCHours() * 3600 + raw.getUTCMinutes() * 60 + raw.getUTCSeconds() : null;
  if (typeof s === 'string') {
    s = normSpace(s); if (/^n\s*[./]?\s*a\.?$/i.test(s)) return NA;
    if (k.unit === 'sec' && s.includes(':')) return clockSec(s);
    pctSign = /%$/.test(s); s = s.replace(/[%,\s]/g, ''); if (!s || !Number.isFinite(+s)) return null; s = +s;
  }
  if (typeof s !== 'number' || !Number.isFinite(s)) return null;
  if (k.unit === 'sec' && s > 0 && s < 1) return Math.round(s * 86400 * 1000) / 1000;   // an Excel time: 0:02:32 is 0.00176 of a day
  if (k.unit === 'pct') {
    if (pctSign) return s / 100;
    if (k.id === 'csat' && s > 1 && s <= 5) return s / 5;      // a 1-5 satisfaction score
    if (s > 1.5) return s / 100;                                   // 89 -> 0.89
    return s;
  }
  return s;
}
const fmtVal = (k, v) => {
  if (v == null) return '–';
  if (v === NA) return 'N/A';
  if (k.unit === 'pct') { const p = Math.round(v * 10000) / 100; return p.toFixed(Number.isInteger(p) ? 0 : 2) + '%'; }   // 0.57 reads 57%, not 57.00%
  if (k.unit === 'sec') return String(Math.round(v * 10) / 10);
  return String(Math.round(v * 100) / 100);
};
const bandText = k => {
  const f = v => bandVal(k, v);
  const b = k.bands, out = [];
  for (let i = 0; i < 4; i++) if (b[i] != null && b[i] !== '') out.push(`${5 - i}: ${k.dir === 'low' ? '≤' : '≥'} ${f(b[i])}`);
  out.push('1: otherwise'); return out.join(' · ');
};
const target = k => (k.bands[0] == null ? '' : (k.dir === 'low' ? '≤ ' : '≥ ') + (k.unit === 'pct' ? `${+(k.bands[0] * 100).toFixed(2)}%` : `${+(+k.bands[0]).toFixed(2)}`));

const roundTo = (x, dp) => { const f = Math.pow(10, dp); return Math.round(x * f) / f; };
/** rounded half up as Excel shows it, on the 15 digits it keeps: 28.5% is 29%, though 0.285 × 100 is 28.499999999999996 */
const roundXl = (x, dp) => { const f = Math.pow(10, dp); return Math.round(+(x * f).toPrecision(15)) / f; };
/** the value a KPI was ranked with: rounded when the rules round percent KPIs (or seconds), NA when it was not applicable */
const rankedVal = x => (x.na ? NA : x.vr !== undefined ? x.vr : x.v);
/**
 * score one person. vals: {adh, adhUnder, aht, tardy, team, file: {kpiId: value}, over: {kpiId: value}, from: {kpiId: 'hand' | 'fig'}}:
 * over = values that win over the KPI's own source (typed by hand, or the month's figure), from = where each of those came from;
 * att: {sched, attended (or actual), absent, runs} ;
 * cfg: the month's 'count' rules (the defaults when left out). actual = the days counted (attended less any absence penalty),
 * worked out here only, so a penalty is never taken twice. how = every step, for "How this was counted".
 */
function score(card, vals, att, base, cfg) {
  const c = normCount(cfg), over = vals.over || {}, from = vals.from || {}, typed = vals.ranks || {}, mail = new Set(vals.email || []);
  const rows = card.kpis.map(k => {
    const s = over[k.id] != null ? from[k.id] || 'hand' : null, w = +k.weight || 0, em = !s && mail.has(k.id);
    // a KPI that ranks the month's figure takes that figure (or a value typed for the person) and nothing else: never the person's
    // own AHT from Genesys, nor a column of a KPI file. With none typed it has no value (the incentive workbook's brand table). A KPI
    // whose value comes by email for this person (the rules' list) takes only the value typed from it: until then it has none (em)
    const v = s ? over[k.id] : em || k.fig ? null : k.src === 'file' ? (vals.file ? vals.file[k.id] ?? null : null) : (vals[k.src] ?? null);
    if (v === NA) return { k, v: null, na: true, r: c.na === 'rank5' ? 5 : null, w, ...(s ? { s } : {}) };   // not applicable: ranks 5, or is left out
    const vr = v == null || !Number.isFinite(v) ? v : c.valDp >= 0 && k.unit === 'pct' ? roundXl(v * 100, c.valDp) / 100 : c.secDp >= 0 && k.unit === 'sec' ? roundXl(v, c.secDp) : v;
    // a rank the month's final incentive workbook typed (ranks: { kpiId: 1-5 }): it counts as typed, even where the bands give
    // another (or no value is there to rank); the bands' own is kept beside it (br)
    const br = rank(k, vr, c.edge), t = typed[k.id], tr = Number.isInteger(t) && t >= 1 && t <= 5 && t !== br ? t : null;
    return { k, v, ...(vr === v ? {} : { vr }), r: tr ?? br, w, ...(s ? { s } : {}), ...(tr != null ? { tr, br } : {}), ...(em ? { em: 1 } : {}) };
  });
  // a KPI left out as not applicable weighs nothing: the others make the final rank, whatever is done with missing ones
  const used = rows.filter(x => !(x.na && x.r == null)), have = used.filter(x => x.r != null), wAll = rows.reduce((a, x) => a + x.w, 0);
  const wSum = used.reduce((a, x) => a + x.w, 0), wHave = have.reduce((a, x) => a + x.w, 0);
  const missing = used.filter(x => x.r == null).map(x => x.k.name);
  // missing KPIs: the final rank uses the KPIs that have a value, scaled to their weights (or ranks them 1, or waits for them)
  const fr = c.missing === 'none' && missing.length ? null
    : c.missing === 'rank1' && missing.length ? (have.length && wSum > 0 ? used.reduce((a, x) => a + (x.r ?? 1) * x.w, 0) / wSum : null)
    : wHave > 0 ? have.reduce((a, x) => a + x.r * x.w, 0) / wHave : null;
  const finalRank = fr == null ? null : c.rankDp >= 0 ? roundTo(fr, c.rankDp) : fr;
  let finalPct = finalRank == null ? null : finalRank / 5, tRow = null;
  if (finalRank != null && c.pctOf === 'table' && c.pctTable.length) { tRow = c.pctTable.find(x => finalRank >= x.min - 1e-9) || null; finalPct = tRow ? tRow.pct : 0; }
  if (finalPct != null && c.pctDp >= 0) finalPct = roundXl(finalPct, c.pctDp);
  const sched = att ? att.sched : null, attended = att ? (att.attended !== undefined ? att.attended : att.actual) : null;
  const absent = att && att.absent != null ? +att.absent || 0 : 0, runs = att && att.runs != null ? +att.runs || 0 : absent > 0 ? 1 : 0;
  const pen = penalty(attended, absent, runs, c), actual = pen.counted;
  const daysPct = sched ? (c.daysPct === 'full' ? 1 : actual / sched) : null;
  const B = base ?? 1000, X = c.money === 'exact', M = c.money === 'floor' ? x => Math.floor(x + 1e-9) : c.money === 'ceil' ? x => Math.ceil(x - 1e-9) : null;
  const tgt = daysPct == null ? null : X ? B * daysPct : M ? M(B * daysPct) : Math.round(B * daysPct);
  // earned = base x actual-days % x final %: exact (22 sched / 18 actual at 87% -> 711.82, shown as 712), or rounded to whole SR
  const earned = daysPct == null || finalPct == null ? null : X ? B * daysPct * finalPct : M ? M(B * daysPct * finalPct) : Math.round(B * daysPct * finalPct + 1e-9);
  // every step in short keys (kept on the month's rows as kx, without the KPIs, which the rows carry already)
  const how = { rr: fr, ws: wHave, wt: wSum, mm: c.missing, rd: c.rankDp, fr: finalRank, po: c.pctOf, tr: tRow ? { min: tRow.min, pct: tRow.pct } : null, pd: c.pctDp, fp: finalPct, vd: c.valDp, ed: c.edge,
    ...(c.secDp !== COUNT0.secDp ? { sd: c.secDp } : {}), ...(rows.some(x => x.na) ? { na: c.na } : {}),
    s: sched, a: attended, ab: absent, ru: runs, ex: pen.extra, pen: pen.extra ? { k: c.absentExtra, per: c.absentPer, flat: c.absentFlat, min: c.countedMin } : null, c: actual,
    df: c.daysPct, dp: daysPct, b: B, mo: c.money, t: tgt, e: earned,
    kpis: rows.map(x => ({ id: x.k.id, name: x.k.name, v: x.v, ...(x.vr !== undefined ? { vr: x.vr } : {}), ...(x.na ? { na: 1 } : {}), ...(x.s ? { s: x.s } : {}),
      band: x.na ? (x.r ? 'N/A counts as 5' : 'N/A, left out') : x.tr != null ? `${x.tr} as the incentive workbook typed it (the bands give ${x.br ?? 'no rank'})` : x.em ? 'comes by email: not typed yet' : bandOf(x.k, x.r, c.edge), r: x.r, w: x.w, ...(x.tr != null ? { tr: x.tr } : {}), ...(x.em ? { em: 1 } : {}) })) };
  return { rows, finalRank, finalPct, sched, actual, daysPct, target: tgt, earned, missing, complete: !missing.length, weightsOk: Math.abs(wAll - 1) < 0.001,
    attended, absent, runs, extra: pen.extra, how };
}

/** KPI file: any sheet with an ID or Name column plus KPI columns. Returns {rows:[{id, name, cols:{normHeader: raw}}], headers} */
function readFile(sheets, cards) {
  const known = new Set();
  for (const c of Object.values(cards.teams)) for (const k of c.kpis) if (k.src === 'file') [k.name, ...(k.aliases || [])].forEach(a => known.add(key(a)));
  const out = { rows: [], headers: new Set(), sheets: [] };
  for (const S of sheets) {
    const hi = S.rows.findIndex(r => r && r.some(v => /^(id|national id|name|agent name|employee name)$/i.test(normSpace(v))) && r.some(v => known.has(key(v))));
    if (hi < 0) continue;
    const H = S.rows[hi].map(v => normSpace(v));
    const idI = H.findIndex(v => /^(id|national id|nid)$/i.test(v)), nI = H.findIndex(v => /^(name|agent name|employee name|member care champions)$/i.test(v));
    const cols = H.map((h, i) => (known.has(key(h)) ? [key(h), i] : null)).filter(Boolean);
    cols.forEach(([h]) => out.headers.add(h));
    let n = 0;
    for (const r of S.rows.slice(hi + 1)) {
      if (!r) continue; const name = nI >= 0 ? normSpace(r[nI]) : '', id = idI >= 0 ? C.cleanId(r[idI]) : '';
      if (!name && !id) continue;
      const c = {}; for (const [h, i] of cols) if (r[i] != null && r[i] !== '') c[h] = r[i];
      if (!Object.keys(c).length) continue;
      out.rows.push({ id, name, cols: c, sheet: S.name }); n++;
    }
    out.sheets.push({ name: S.name, rows: n, cols: cols.map(c => H[c[1]]) });
  }
  out.headers = [...out.headers];
  return out;
}
const key = s => normName(String(s ?? '').replace(/&/g, ' ').replace(/[^\p{L}\p{N}%]+/gu, ' '));
/** a person's KPI columns in a final incentive workbook ([[header, value, typed rank], …], their department block's order) lined up with
    their card's KPIs: by the KPI's name or an alias, else (as many columns as KPIs) by place -> Map(kpiId -> { v, r }) */
function bookPairs(cols, card) {
  const out = new Map(); if (!Array.isArray(cols) || !card || !Array.isArray(card.kpis)) return out;
  const used = new Set(), names = card.kpis.map(k => new Set([k.name, ...(k.aliases || [])].map(key).filter(Boolean)));
  card.kpis.forEach((k, j) => { const i = cols.findIndex((x, n) => !used.has(n) && names[j].has(key(x && x[0]))); if (i >= 0) { used.add(i); out.set(k.id, { v: cols[i][1] ?? null, r: cols[i][2] ?? null }); } });
  if (cols.length === card.kpis.length) card.kpis.forEach((k, j) => { if (!out.has(k.id) && !used.has(j)) { used.add(j); out.set(k.id, { v: cols[j][1] ?? null, r: cols[j][2] ?? null }); } });
  return out;
}
/** the file value for one KPI of one person's card */
function fileValue(k, cols) {
  if (!cols) return null;
  for (const a of [k.name, ...(k.aliases || [])]) { const h = key(a); if (cols[h] != null) return normValue(k, cols[h]); }
  return null;
}
// ---------------------------------------------------------------- the KPIs file: every role's scorecard written out (one block each)
// A block: its title (the role), "Monthly (1,600 SAR)" (the base, the Virgin amount), a header row with KPI, Target, Weight (%) and
// the rankings 5 4 3 2 1, then a row per KPI down to "Total". It changes nothing by itself: defPlan lines it up with the scorecards in
// force and lists the differences, and defApply puts in the ones the senior manager keeps.
const NIL = /^(nil|n\s*[./]?\s*a\.?|-+|–|—)$/i;
/** the scorecards a KPIs file writes out -> { cards: [{ title, base, sheet, row, kpis: [{ name, scope, target, weight, bands: [rank 5..1] }] }] } */
function readDefs(sheets) {
  const cards = [], txt = v => normSpace(v instanceof Date ? '' : v);
  for (const S of sheets || []) {
    const R = (S && S.rows) || [];
    for (let i = 0; i < R.length; i++) {
      const r = R[i] || [], H = r.map(txt), ti = H.findIndex(v => /^target$/i.test(v)), wi = H.findIndex(v => /^weight\b/i.test(v));
      if (ti < 0 || wi < 0) continue;
      const rk = [5, 4, 3, 2, 1].map(n => r.findIndex((v, j) => j > Math.max(ti, wi) && (v === n || txt(v) === String(n))));
      if (rk.some(j => j < 0)) continue;
      // the KPI names: under 'KPI', else under the first heading of the row (some blocks have a stray mark there)
      let ki = H.findIndex(v => /^kpis?$/i.test(v)); if (ki < 0) ki = Math.max(0, H.findIndex(Boolean));
      if (ki >= Math.min(ti, wi)) ki = 0;
      const si = H.findIndex(v => /^scope$/i.test(v));
      // the title and the base: the rows just above (never past a 'Total' row of the block before)
      let title = '', base = null;
      for (let j = i - 1; j >= Math.max(0, i - 3) && !title; j--) {
        const L = (R[j] || []).map(txt).filter(Boolean); if (L.some(v => /^total\b/i.test(v))) break;
        for (const t of L) {
          const m = /monthly\s*\(?\s*([\d][\d,.]*)\s*(?:sar|sr)?/i.exec(t); if (m) { if (base == null) base = +m[1].replace(/,/g, ''); continue; }
          if (/^(ranking|kpi|target|weight\b)/i.test(t) || !/[a-z]/i.test(t)) continue;
          if (!title) title = t;
        }
      }
      const kpis = []; let blank = 0;
      for (let j = i + 1; j < R.length; j++) {
        const x = R[j] || [], X = x.map(txt), name = X[ki] || '';
        if (/^total\b/i.test(name) || X.some(v => /^total:?$/i.test(v))) break;
        if (X.findIndex(v => /^target$/i.test(v)) >= 0 && X.findIndex(v => /^weight\b/i.test(v)) >= 0) break;
        if (!X.some(Boolean)) { if (++blank >= 2) break; continue; }
        blank = 0;
        if (!name || /^monthly\b/i.test(name)) continue;   // a second line of bands under a KPI (the adherence %), or a stray line
        const w = x[wi], wv = typeof w === 'number' ? w : Number.isFinite(parseFloat(String(w ?? '').replace(/[%\s]/g, ''))) ? parseFloat(String(w).replace(/[%\s]/g, '')) : null;
        const scope = si >= 0 ? X[si] : ki + 1 < Math.min(ti, wi) ? X[ki + 1] : '';
        kpis.push({ name, scope: scope || '', target: x[ti] ?? null, weight: wv == null ? null : wv > 1 ? wv / 100 : wv, bands: rk.map(c => x[c] ?? null) });
      }
      if (kpis.length) cards.push({ title: title || `Scorecard at row ${i + 1}`, base, sheet: S.name, row: i + 1, kpis });
    }
  }
  return { cards };
}
/** the numbers in a band's text in the KPI's unit: percentages as 0.85 ('85%', or a 4.25 of 5 for a 1-5 score), seconds ('2:30', '30 Min',
    150), anything else as written; strict: a '<' or 'less than' (ranking 5 of 'less than 5' is 4 or under). null: not used (NIL, n/a, -) */
function defNums(k, t) {
  if (t == null || t === '') return null;
  if (typeof t === 'number') return { v: [k.unit === 'pct' && t > 1 ? (t <= 5 ? t / 5 : t / 100) : t], strict: false };
  const s = normSpace(t); if (!s || NIL.test(s)) return null;
  const mins = /\bmin/i.test(s) || /\d\s*m$/i.test(s), v = [], re = /(\d+):(\d{2})|(\d+(?:\.\d+)?)\s*(%)?/g; let m;
  while ((m = re.exec(s))) {
    if (m[1] != null) { v.push(+m[1] * 60 + +m[2]); continue; }
    const n = +m[3];
    v.push(k.unit === 'pct' ? (m[4] ? n / 100 : n <= 1 ? n : n <= 5 ? n / 5 : n / 100) : k.unit === 'sec' && mins ? n * 60 : n);
  }
  if (!v.length) return undefined;
  return { v, strict: /(^|[^=<>])<(?!\s*=)/.test(s) || /\bless than\b|\bbelow\b|\bunder\b/i.test(s) };
}
/** one ranking's band from its text: the lowest value of the range when higher is better, the highest when lower is better (a strict
    '< 180' of a whole-number unit is 179). null = not used; undefined = not read */
function defBand(k, t) {
  const n = defNums(k, t); if (n == null) return n === null ? null : undefined;
  if (k.dir === 'low') { const x = Math.max(...n.v); return n.strict && n.v.length === 1 && k.unit !== 'pct' ? x - 1 : x; }
  return Math.min(...n.v);
}
/** the target of a KPI in the file, when it is one number (85/60 or 95%-0 is not) */
function defTarget(k, t) { const n = defNums(k, t); return n && n.v.length === 1 ? n.v[0] : null; }
const sameBand = (a, b) => (a == null || a === '' ? b == null || b === '' : b != null && b !== '' && Math.abs(+a - +b) < 1e-6);
/** a KPI name as the scorecards match it: without what is in brackets ("Service Level (Friendi/Virgin) %" is Service Level %) */
const defKeys = s => { const a = String(s ?? ''), b = a.replace(/\([^)]*\)/g, ' '); return [key(a), key(b), key(b.replace(/%/g, ' '))].filter(Boolean); };
/** the KPI of a card that a file's KPI name is (its name or an alias, with or without what is in brackets) */
function defKpi(card, name, used) {
  const want = new Set(defKeys(name));
  return card.kpis.find(kk => !used.has(kk.id) && [kk.name, ...(kk.aliases || [])].some(a => defKeys(a).some(x => want.has(x)))) || null;
}
/** a new KPI's unit and direction read from its bands (typed per person: no system gives it) */
function defGuess(d) {
  const T = d.bands.map(t => normSpace(t)).join(' '), unit = /%/.test(T) ? 'pct' : /\d:\d\d|\bmin|\bsec/i.test(T) ? 'sec' : 'num';
  const t5 = normSpace(d.bands[0]), dir = /and above|>\s*=?|above/i.test(t5) ? 'high' : /<|less|below|under/i.test(t5) ? 'low' : 'high';
  return { unit, dir };
}
/** the base a card pays a Virgin person: its own (one number, or the Virgin one of several), else the brand's (virgin) */
const defPayV = (card, virgin) => { const p = card.pay; return p == null ? virgin : typeof p === 'object' ? (Number(p.Virgin) > 0 ? Number(p.Virgin) : virgin) : Number(p); };
/**
 * a KPIs file (readDefs) lined up with the scorecards in force (teams): each block found by its title (the card's, or the card's
 * default title), each KPI by its name. -> { cards: [{ key, title, fileTitle, changes }], unmatched: [titles], notIn: [card keys] }.
 * A change: { id, key, kind: weight | bands | base | add | remove, kpi, name, old, now, tick, note }: ticked unless it needs a look (a
 * ranking 5 that is not the file's own target, bands out of order or not read, a lower base, a KPI added or taken off).
 * o.virgin = the Virgin brand base (cards without a base of their own).
 */
function defPlan(teams, defs, o = {}) {
  const T = teams || {}, out = { cards: [], unmatched: [], notIn: [] }, virgin = Number(o.virgin) > 0 ? Number(o.virgin) : 1000, byTitle = new Map();
  for (const [k, c] of Object.entries(T)) byTitle.set(key(c.title), k);
  for (const [k, c] of Object.entries(DEFAULTS.teams)) if (T[k] && !byTitle.has(key(c.title))) byTitle.set(key(c.title), k);
  const seen = new Set(), pct = (k, v) => (v == null ? '–' : k.unit === 'pct' ? `${+(v * 100).toFixed(2)}%` : String(+(+v).toFixed(3)));
  for (const d of (defs && defs.cards) || []) {
    const ck = byTitle.get(key(d.title)); if (!ck || seen.has(ck)) { out.unmatched.push(d.title); continue; }
    seen.add(ck);
    const card = T[ck], used = new Set(), ch = [], add = c => ch.push({ key: ck, id: `${ck}|${c.kind}|${c.kpi || ''}`, ...c });
    for (const dk of d.kpis) {
      const kk = defKpi(card, dk.name, used);
      if (!kk) {
        const g = defGuess(dk), nk = { unit: g.unit, dir: g.dir }, bands = [0, 1, 2, 3].map(i => defBand(nk, dk.bands[i]));
        add({ kind: 'add', kpi: key(dk.name).replace(/\s+/g, '-'), name: normSpace(dk.name), now: { name: normSpace(dk.name), unit: g.unit, dir: g.dir, weight: dk.weight ?? 0, bands: bands.map(b => (b === undefined ? null : b)) }, tick: false, note: 'not on the scorecard: added as a KPI typed per person' });
        continue;
      }
      used.add(kk.id);
      if (dk.weight != null && Math.abs((+kk.weight || 0) - dk.weight) > 1e-9) add({ kind: 'weight', kpi: kk.id, name: kk.name, old: +kk.weight || 0, now: dk.weight, tick: true, note: '' });
      const nb = [0, 1, 2, 3].map(i => defBand(kk, dk.bands[i]));
      if (nb.some(b => b === undefined)) { add({ kind: 'bands', kpi: kk.id, name: kk.name, old: kk.bands.slice(), now: kk.bands.slice(), tick: false, unread: true, note: `the bands could not be read (${dk.bands.map(t => normSpace(t) || '–').join(' · ')}): they stay as they are` }); continue; }
      if (nb.every((b, i) => sameBand(b, kk.bands[i]))) continue;
      const used4 = nb.filter(b => b != null), order = used4.every((b, i) => !i || (kk.dir === 'low' ? b >= used4[i - 1] : b <= used4[i - 1]));
      const tg = defTarget(kk, dk.target), agree = tg == null || nb[0] == null || Math.abs(tg - nb[0]) < (kk.unit === 'pct' ? 0.0051 : 1.01);
      add({ kind: 'bands', kpi: kk.id, name: kk.name, old: kk.bands.slice(), now: nb, tick: order && agree,
        note: !order ? 'the bands are out of order' : agree ? '' : `the file's own target is ${pct(kk, tg)}, but its ranking 5 starts at ${pct(kk, nb[0])}` });
    }
    for (const kk of card.kpis) if (!used.has(kk.id)) add({ kind: 'remove', kpi: kk.id, name: kk.name, old: null, now: null, tick: false, note: 'on the scorecard, not in the file' });
    if (Number(d.base) > 0) {
      const cur = defPayV(card, virgin), nb = Number(d.base);
      if (cur !== nb) add({ kind: 'base', name: 'Incentive base', old: cur, now: nb, tick: nb > cur, note: nb < cur ? 'lowers the base' : '' });
    }
    out.cards.push({ key: ck, title: card.title, fileTitle: d.title, changes: ch });
  }
  out.notIn = Object.keys(T).filter(k => !seen.has(k));
  return out;
}
/** put the changes picked (a Set of change ids) into the scorecards (teams, changed in place); a base for Virgin is the card's own
    base: one number stays one number, a base per brand changes its Virgin one, and a card on the brands' bases takes it for Virgin
    only (the others keep their brand's). -> the number of changes made */
function defApply(teams, plan, picked, o = {}) {
  const virgin = Number(o.virgin) > 0 ? Number(o.virgin) : 1000; let n = 0;
  for (const c of (plan && plan.cards) || []) {
    const card = teams[c.key]; if (!card) continue;
    for (const x of c.changes) {
      if (!picked.has(x.id)) continue;
      const kk = x.kpi ? card.kpis.find(q => q.id === x.kpi) : null;
      if (x.kind === 'weight' && kk) { kk.weight = x.now; n++; }
      else if (x.kind === 'bands' && kk && !x.unread) { kk.bands = x.now.slice(); n++; }
      else if (x.kind === 'remove' && kk) { card.kpis = card.kpis.filter(q => q !== kk); n++; }
      else if (x.kind === 'add' && !card.kpis.some(q => key(q.name) === key(x.now.name))) {
        let id = x.kpi || 'k', i = 2; while (card.kpis.some(q => q.id === id)) id = `${x.kpi}-${i++}`;
        card.kpis.push({ id, name: x.now.name, src: 'file', unit: x.now.unit, dir: x.now.dir, weight: x.now.weight, bands: x.now.bands.slice(), aliases: [x.now.name] }); n++;
      } else if (x.kind === 'base') {
        const p = card.pay;
        card.pay = p != null && typeof p === 'object' ? { ...p, Virgin: x.now } : p != null ? x.now : x.now === virgin ? p : { Virgin: x.now }; n++;
      }
    }
  }
  return n;
}
// ---------------------------------------------------------------- the month's figures written in a sheet (the quality sheet's table)
// Two layouts: a table with a column per brand (Figure | Virgin | FRiENDi | FRiENDi Pay | All brands), or the incentive workbook's
// brand table (one row per figure with the brand in its label, the value last: "Virgin AHT | 150 | 2:38"). A label names the KPI
// (Complaints resolution time before any other resolution time; "Floor Empowerment" alone is not Floor QoS); averages, team
// performances and the TKT evaluation are not read (Cadence works them out).
const FIG_LBL = [['cresp', /complain/i, /resol/i], ['dres', /resolution/i], ['fqos', /quality\s*of\s*service|\bqos\b/i], ['aht', /\baht\b|handl(e|ing)\s*time/i],
  ['sl', /\bsla\b|service\s*level/i], ['radh', /adher/i], ['util', /utili[sz]/i], ['csat', /drc[\s-]*c[\s-]*sat|\bc[\s-]*sat\b|\bfcr\b/i]];
const FIG_UNIT = { cresp: 'pct', dres: 'sec', fqos: 'pct', aht: 'sec', sl: 'pct', radh: 'pct', util: 'pct', csat: 'pct' };
/** the KPI a figure's label names, or null */
function figOf(t) { const s = normSpace(t); if (!s) return null; for (const [id, a, b] of FIG_LBL) if (a.test(s) && (!b || b.test(s))) return id; return null; }
/** the brand a label or a column heading names: 'Virgin', 'Friendi', 'Friendi Pay', or 'all' (none, both, or all brands) */
function figBrand(t) {
  const s = normSpace(t), pay = /f\s*-?\s*pay\b|friendi\s*pay/i.test(s), fr = /\bfr\w{0,3}di\b/i.test(s), vi = /virgin/i.test(s);
  return pay ? 'Friendi Pay' : fr && vi ? 'all' : fr ? 'Friendi' : vi ? 'Virgin' : 'all';
}
/** a sheet's month figures -> { figs: { kpiId: { Virgin, Friendi, 'Friendi Pay', all } }, n } (percentages as 0.85, times in seconds),
    or null when it has none */
function readFigs(sheets) {
  const figs = {}; let n = 0;
  // the Digital team's resolution time typed as a number is in minutes (27); a time ("27:00", an Excel 0:27) is read as a time
  const mins = (id, raw) => id === 'dres' && ((typeof raw === 'number' && raw >= 1) || (typeof raw === 'string' && /^\s*\d+(\.\d+)?\s*$/.test(raw)));
  const put = (id, col, raw) => {
    const v0 = mins(id, raw) ? +raw * 60 : normValue({ id, unit: FIG_UNIT[id] }, raw); if (v0 == null || v0 === NA) return;
    (figs[id] = figs[id] || {})[col] = FIG_UNIT[id] === 'pct' ? Math.round(v0 * 1e6) / 1e6 : Math.round(v0 * 1000) / 1000; n++;   // 94.2% is 0.942
  };
  const isVal = v => (typeof v === 'number' && Number.isFinite(v)) || v instanceof Date || (typeof v === 'string' && /^\s*\d+([.:]\d+)*\s*%?\s*$/.test(v));
  for (const S of sheets || []) {
    const R = (S && S.rows) || [];
    // a heading row with a column per brand
    const hi = R.findIndex(r => r && r.filter(v => /^(virgin|fr\w{0,3}di|f(riendi)?\s*pay|all( brands)?)$/i.test(normSpace(v))).length >= 2);
    if (hi >= 0) {
      const H = R[hi].map(v => normSpace(v)), cols = H.map((h, c) => (/^(virgin|fr\w{0,3}di|f(riendi)?\s*pay|all( brands)?)$/i.test(h) ? [c, figBrand(h)] : null)).filter(Boolean), c0 = Math.min(...cols.map(x => x[0]));
      for (const r of R.slice(hi + 1)) {
        if (!r) continue; const lab = r.slice(0, c0).map(v => normSpace(v)).filter(Boolean).join(' '), id = figOf(lab); if (!id) continue;
        for (const [c, b] of cols) if (isVal(r[c])) put(id, b, r[c]);
      }
      continue;
    }
    // the workbook's brand table: the label (with its brand) and the value last on the row; only short rows (a label, a target, a
    // value), never a person's row of an EVAL sheet
    for (const r of R) {
      if (!r || r.filter(v => v != null && v !== '').length > 4) continue;
      const li = r.findIndex(v => typeof v === 'string' && normSpace(v).length <= 60 && figOf(v)); if (li < 0) continue;
      const rest = r.slice(li + 1), vi = rest.map((v, i) => (isVal(v) ? i : -1)).filter(i => i >= 0).pop(); if (vi == null) continue;
      const lab = normSpace(r[li]); put(figOf(lab), figBrand(lab), rest[vi]);
    }
  }
  return n ? { figs, n } : null;
}
function validate(cards) {
  const issues = [];
  for (const [t, c] of Object.entries(cards.teams)) {
    const w = c.kpis.reduce((a, k) => a + (+k.weight || 0), 0);
    if (Math.abs(w - 1) > 0.001) issues.push(`${t}: weights add up to ${Math.round(w * 1000) / 10}%, not 100%`);
    for (const k of c.kpis) {
      const b = k.bands.filter(x => x != null && x !== '');
      for (let i = 1; i < b.length; i++) if (k.dir === 'low' ? b[i] < b[i - 1] : b[i] > b[i - 1]) { issues.push(`${t} · ${k.name}: the bands are out of order`); break; }
    }
  }
  return issues;
}
return { DEFAULTS: () => clone(DEFAULTS), SRC, NA, isRoleCard, bookPairs, clockSec, rank, score, normValue, fmtVal, rankedVal, bandText, target, readFile, fileValue, key, validate,
  readDefs, defBand, defTarget, defPlan, defApply, readFigs, figOf, figBrand,
  COUNT0: () => clone(COUNT0), normCount, fromSaved, countDiff, countDays, penalty, dayRulesKey, DAY_CODES, CODES, dayCode, bandOf, bandVal };
})(typeof Core !== 'undefined' ? Core : require('./core.js'));
if (typeof module !== 'undefined') module.exports = Kpi;
