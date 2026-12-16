/* Annual leave, counted for each person. The WFM team types a person's balance once, on a day (HR's figure); from that day the
   tool adds the days earned as each month goes (21 days a year is 1.75 days a month, 30 days is 2.5) and takes off every day of
   annual leave on the schedule as soon as it is there, planned days too. On each 31 December what is above the days the brand
   carries into the new year goes.
     Virgin: 21 days a year until the 5th anniversary of the joining day, 30 days from it; 5 days carried.
     FRiENDi and FRiENDi Pay: 30 days a year from the first day; 20 days carried.
   Pure: no page and no shared data, so the same days give the same balance on every computer (and in Node, for the tests). */
'use strict';
const Leaves = (() => {
const DAY = 86400000;
const pad = n => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
/** 'YYYY-MM-DD' -> days since 1 January 1970 (UTC, so no clock change moves a day) */
const dn = s => Math.round(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)) / DAY);
const fromDn = n => { const d = new Date(n * DAY); return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); };
/** a real day written 'YYYY-MM-DD' (not 30 February) */
const isDay = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && fromDn(dn(s)) === s;
const daysIn = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
const yearOf = n => new Date(n * DAY).getUTCFullYear();
/** two decimals, halves away from zero, never -0 */
const r2 = v => { const a = Math.round(Math.abs(v) * 100 + 1e-7) / 100; return v < 0 && a ? -a : a; };

const RULES = {
  Virgin: { year: 21, long: 30, after: 5, carry: 5 },
  Friendi: { year: 30, long: 30, after: 0, carry: 20 },
  'Friendi Pay': { year: 30, long: 30, after: 0, carry: 20 },
};
/** the brand as the rules name it ('Virgin', 'Friendi', 'Friendi Pay'), or '' for none of them */
function brandOf(b) {
  const s = String(b || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!s) return '';
  if (s.includes('pay')) return 'Friendi Pay';
  if (s.startsWith('vir') || s.startsWith('vm')) return 'Virgin';
  if (/^f[a-z]{0,2}[ie]n[a-z]*d|^fr/.test(s)) return 'Friendi';
  return '';
}
/** a person's rule: their brand's, or Virgin's when the roster has no brand the rules know (known: false, to be told) */
function ruleOf(brand) { const b = brandOf(brand); return { ...(RULES[b] || RULES.Virgin), brand: b, known: !!b }; }
/** the day a person completes `years` years in the job: the joining day's anniversary (joined on 29 February: 1 March) */
function anniversary(joined, years) {
  if (!years || !isDay(joined)) return '';
  return fromDn(Math.round(Date.UTC(+joined.slice(0, 4) + years, +joined.slice(5, 7) - 1, +joined.slice(8, 10)) / DAY));
}
/** the days earned from day a up to day b (b not counted): each day of a month earns its share of the month, so a whole month
    earns a twelfth of the year (1.75 or 2.5 days); from the anniversary L on, the longer year */
function earnedDn(R, L, a, b) {
  let t = 0;
  for (let x = a; x < b;) {
    const d = new Date(x * DAY), ND = daysIn(d.getUTCFullYear(), d.getUTCMonth() + 1);
    let e = Math.min(b, x - d.getUTCDate() + 1 + ND);   // the 1st of the next month
    if (L != null && x < L && L < e) e = L;
    t += ((L != null && x >= L ? R.long : R.year) / 12 / ND) * (e - x);
    x = e;
  }
  return t;
}

/**
 * One person's annual leave on the day `today`.
 *   open, asOf: the balance the WFM team typed and its day (the balance at the start of that day, before any leave from it on)
 *   joined:     the joining day (Virgin: the 30 days start on its 5th anniversary; nothing is earned before it)
 *   brand:      the roster's brand
 *   days:       the annual leave days ('YYYY-MM-DD'); the days before asOf are in the typed balance already
 * The days earned count up to the day before today; every leave day from asOf on is taken off (planned ones at once). Each
 * 31 December that is over keeps at most the brand's carry. Returns null without a typed day or today.
 */
function balance(o) {
  if (!o || !isDay(o.asOf) || !isDay(o.today)) return null;
  const R = ruleOf(o.brand), T = dn(o.today), A = dn(o.asOf), open = Number(o.open);
  const J = isDay(o.joined) ? dn(o.joined) : null, Ls = R.after ? anniversary(o.joined, R.after) : '', L = Ls ? dn(Ls) : null;
  const ds = [...new Set((o.days || []).filter(isDay))].map(dn).filter(n => n >= A).sort((a, b) => a - b);
  let bal = Number.isFinite(open) ? open : 0, x = J != null && J > A ? J : A, i = 0, got = 0, gone = 0;
  const earn = to => { if (to > x) { const g = earnedDn(R, L, x, to); got += g; bal += g; x = to; } };
  const take = to => { while (i < ds.length && ds[i] < to) { bal -= 1; i++; } };
  for (let y = yearOf(A); dn(iso(y, 12, 31)) < T; y++) {   // each 31 December that is over: what is above the carry goes
    const e = dn(iso(y + 1, 1, 1)); earn(e); take(e);
    if (bal > R.carry) { gone += bal - R.carry; bal = R.carry; }
  }
  earn(T);
  // the coming 31 December: the balance then if no more leave is planned (the days still to earn this year, its planned leave)
  const ye = dn(iso(yearOf(T) + 1, 1, 1)), inYear = ds.slice(i).filter(n => n < ye).length;
  const proj = bal + earnedDn(R, L, Math.max(x, T), ye) - inYear;
  take(Infinity);
  return {
    brand: R.brand, known: R.known, carry: R.carry,
    year: L != null && T >= L ? R.long : R.year,   // the days a year now
    longFrom: L != null && L > T ? Ls : '',        // the day the year becomes R.long (Virgin, before 5 years)
    noJoin: !!R.after && J == null,                // Virgin without a joining day: 21 days until the roster has it
    open: r2(Number.isFinite(open) ? open : 0), asOf: o.asOf,
    earned: r2(got), lapsed: r2(gone),
    taken: ds.filter(n => n <= T).map(fromDn), planned: ds.filter(n => n > T).map(fromDn),
    balance: r2(bal),                              // with every planned day already taken off
    yearEnd: { day: iso(yearOf(T), 12, 31), balance: r2(proj), lapse: r2(Math.max(0, proj - R.carry)) },
  };
}

/** an annual leave activity on the schedule: a leave as the daily review reads one, whose code says annual (as attendance has AL) */
const isAnnual = c => /annual/i.test(c || '') && /leave|holiday|day\s*off/i.test(c || '');
/**
 * The schedule's annual leave by agent and month. segs: the Schedule export's rows [{name, code, s}] (s: the local time in UTC
 * terms, as the exports are read). Returns { names: Map(agent name -> Map('YYYY-MM' -> Set(day numbers))), seen: Map(agent name
 * -> Set('YYYY-MM')), the months each agent is on the schedule at all, months: Map('YYYY-MM' -> {from, to}) }: the days of each
 * month the schedule covers (any activity), first and last.
 */
function fromSchedule(segs) {
  const names = new Map(), seen = new Map(), months = new Map();
  for (const x of segs || []) {
    if (!x || !Number.isFinite(x.s)) continue;
    const d = new Date(x.s), k = `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`, day = d.getUTCDate();
    const M = months.get(k); if (!M) months.set(k, { from: day, to: day }); else { if (day < M.from) M.from = day; if (day > M.to) M.to = day; }
    if (!x.name) continue;
    if (!seen.has(x.name)) seen.set(x.name, new Set()); seen.get(x.name).add(k);
    if (!isAnnual(x.code)) continue;
    if (!names.has(x.name)) names.set(x.name, new Map());
    const P = names.get(x.name); if (!P.has(k)) P.set(k, new Set()); P.get(k).add(day);
  }
  return { names, seen, months };
}
/**
 * A month's schedule leave kept before, with a newer schedule of the same month laid over it: for the people on the newer one
 * (now.seen; everyone when it is not given), the days it covers (from..to) come from it; their other days, and everyone else's
 * days, stay (an export of one team leaves the other teams' leave as it was). old/now: { from, to, days: { id: [day numbers] } }.
 */
function mergeMonth(old, now) {
  const { seen, ...nw } = now, on = seen ? new Set(seen) : null;
  if (!old || !old.days) return nw;
  const days = {};
  for (const [id, L] of Object.entries(old.days)) { const keep = (L || []).filter(n => (on && !on.has(id)) || n < nw.from || n > nw.to); if (keep.length) days[id] = keep; }
  for (const [id, L] of Object.entries(nw.days || {})) days[id] = [...new Set([...(days[id] || []), ...L])].sort((a, b) => a - b);
  return { ...nw, from: Math.min(old.from ?? nw.from, nw.from), to: Math.max(old.to ?? nw.to, nw.to), days };
}
/**
 * A person's annual leave days from what the tool keeps: the months' attendance (hist: [{k: 'YYYY-MM', d}], one letter a day,
 * L = annual leave, - = not known; a day with any other letter is not annual leave, whatever the schedule said: the attendance
 * and its corrections were made after it) and the schedule's annual leave by month (plan: [{k, days: [day numbers]}]).
 */
function leaveDays(hist, plan) {
  const out = new Set(), known = new Set();
  for (const h of hist || []) {
    if (!h || typeof h.k !== 'string' || !/^\d{4}-\d{2}$/.test(h.k) || typeof h.d !== 'string') continue;
    for (let i = 0; i < h.d.length; i++) { const c = h.d[i]; if (c === '-') continue; const s = `${h.k}-${pad(i + 1)}`; known.add(s); if (c === 'L') out.add(s); }
  }
  for (const p of plan || []) {
    if (!p || typeof p.k !== 'string') continue;
    for (const n of p.days || []) { const s = `${p.k}-${pad(n)}`; if (isDay(s) && !known.has(s)) out.add(s); }
  }
  return [...out].sort();
}
/** a number of days as people read it: 12, 12.5, 12.25 */
const fmt = v => (v == null || !Number.isFinite(+v) ? '–' : String(r2(+v)));

return { RULES, ruleOf, brandOf, anniversary, balance, isAnnual, fromSchedule, mergeMonth, leaveDays, isDay, fmt, r2 };
})();
if (typeof module !== 'undefined') module.exports = Leaves;
