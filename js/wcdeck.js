/* Cadence - the Weekly Commercial Presentation (Member Care Performance Review), every week for the commercial
   meeting. model(): each brand's numbers for the month to date - the service level and the daily and monthly trends from the
   brands' history (as the daily brand emails keep it), the top call reasons from the month's call history export, the complaints
   and tickets from the complaints email (complaintsOf(): the Complaint Management team's answer to "Weekly commercial meeting")
   or else the month's tickets export (FRiENDi Pay's from its tickets sheet when the export has none), and the outages the WFM team
   logs. deck(): the 7 slides of the presentation as a PowerPoint (cover, Virgin Mobile, FRiENDi Mobile, FRiENDi Pay,
   Postpaid, outages, thank you), in the team's own template (Beyond One Member Care Review: navy Cambria titles, the brands'
   colours, framed charts); a number the files do not give shows "–". The slides in the house look (bodeck.js) stay in parts, for
   the Performance Review deck (prdeck.js). */
'use strict';
const WcDeck = ((P, K, TG) => {
const BRANDS = [
  { k: 'virgin', name: 'Virgin Mobile', short: 'Virgin', color: 'E10A0A', bar: 'E10A0A' },
  { k: 'friendi', name: 'FRiENDi Mobile', short: 'FRiENDi', color: '1E9AA3', bar: '1E9AA3' },
  { k: 'fpay', name: 'FRiENDi Pay', short: 'FRiENDi Pay', color: '0B6E78', bar: '0B6E78' },
];
const POSTPAID = { k: 'postpaid', name: 'Cross-Brand Postpaid', short: 'Postpaid', color: '0D76BD', bar: '0D76BD' };
// the house look (bodeck.js), for the Performance Review deck: the brands in their logos' colours, the rest in the house ink, greys and Poppins
const NAVY = K.C.ink, BAR = K.C.bar, INK = K.C.text, MUTED = K.C.grey, SLINE = K.C.ink, HEAD = K.HEAD, FRAME = K.C.line;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DASH = '–';
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return ymd(d); };
const prevMonth = ym => { let y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1; if (!m) { m = 12; y--; } return `${y}-${pad(m)}`; };
const mShort = ym => `${MON[+ym.slice(5, 7) - 1]}-${ym.slice(2, 4)}`;                  // Jan-26
const mLong = ym => `${MON[+ym.slice(5, 7) - 1]} ${ym.slice(0, 4)}`;                   // Oct 2026
const mApos = ym => `${MON[+ym.slice(5, 7) - 1]} '${ym.slice(2, 4)}`;                  // Sep '26
const dShort = s => `${+s.slice(8, 10)}-${MON[+s.slice(5, 7) - 1]}`;                   // 6-Aug
const longDate = s => `${+s.slice(8, 10)} ${MON[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`; // 25 Oct 2026
const deckDate = s => `${s.slice(8, 10)} ${MON[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;  // 06 Oct 2026, as the slides write it
const isDay = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const numOr = v => (v === null || v === undefined || v === '' || typeof v === 'boolean' || !Number.isFinite(+v) ? null : +v);
const mean = L => { const v = L.map(numOr).filter(x => x !== null); return v.length ? v.reduce((a, x) => a + x, 0) / v.length : null; };
const int = v => (v === null || v === undefined ? DASH : Math.round(v).toLocaleString('en-US'));
const pct = v => (v === null || v === undefined ? DASH : Math.round(v * 100) + '%');
const norm = s => String(s ?? '').replace(/[’‘`´]/g, "'").replace(/\s+/g, ' ').trim().toLowerCase();
/** a table cell's text on one line: cut with … to what fits the column (8pt Calibri, about 20 characters an inch) */
const fit = (t, inches) => { const s = String(t ?? '').replace(/\s+/g, ' ').trim(), n = Math.max(8, Math.floor((inches - 0.12) * 20)); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };

// ---------------------------------------------------------------- the numbers
/** a set of days' voice numbers as the brands' history keeps them: calls presented and handled a day on average, and the service
    level as the average of the days' service levels (as the daily brand emails show the month to date) */
function voiceOf(rows) {
  if (!rows.length) return null;
  return { presented: mean(rows.map(r => r.presented)), handled: mean(rows.map(r => r.handled)), sl: mean(rows.map(r => r.sl)), days: rows.length };
}
/** one brand's voice from the history: the month's days up to ref, the month to date, the months before (this year's, at least
    six) from the history's monthly rows (or its days when a month has no monthly row), and the month before */
function brandVoice(H, b, ref) {
  const V = (H && typeof H === 'object' && H[b] && H[b].voice) || {};
  const daily = (Array.isArray(V.daily) ? V.daily : []).filter(r => r && isDay(r.date));
  const monthly = (Array.isArray(V.monthly) ? V.monthly : []).filter(r => r && isDay(r.date));
  const ym = ref.slice(0, 7), start = ym + '-01';
  const days = daily.filter(r => r.date >= start && r.date <= ref).sort((a, c) => (a.date < c.date ? -1 : a.date > c.date ? 1 : 0));
  const seen = new Set(), uniq = days.filter(r => (seen.has(r.date) ? false : (seen.add(r.date), true)));
  const monthAvg = m => {
    const e = monthly.find(r => r.date.slice(0, 7) === m);
    if (e && (numOr(e.presented) !== null || numOr(e.sl) !== null)) return { presented: numOr(e.presented), handled: numOr(e.handled), sl: numOr(e.sl) };
    return voiceOf(daily.filter(r => r.date.slice(0, 7) === m));
  };
  const months = []; let m = prevMonth(ym);
  while (months.length < 24 && (m.slice(0, 4) === ym.slice(0, 4) || months.length < 6)) { months.unshift(m); m = prevMonth(m); }
  const trend = months.map(x => ({ m: x, label: mShort(x), v: monthAvg(x) }));
  while (trend.length && !trend[0].v) trend.shift();
  const mtd = voiceOf(uniq);
  trend.push({ m: ym, label: 'MTD', v: mtd });
  return { daily: uniq, mtd, trend, prev: monthAvg(prevMonth(ym)) };
}
/** the brand a ticket is for, from its type: FRiENDi Pay, FRiENDi, or Virgin (as the daily emails split them) */
function ticketBrand(type) {
  const t = String(type ?? '').trim(); if (!t) return null;
  if (/friendi\s*pay|\bf\s*pay\b/i.test(t)) return 'fpay';
  return /friendi/i.test(t) ? 'friendi' : 'virgin';
}
/** the rows of the month up to ref (rows with no date anywhere: all of them) */
function monthRows(rows, dateOf, ym, ref) {
  const L = (rows || []).map(r => [r, dateOf(r)]);
  if (!L.some(x => x[1])) return (rows || []).slice();
  return L.filter(x => x[1] && x[1].slice(0, 7) === ym && x[1] <= ref).map(x => x[0]);
}
/** the top lines by a column: count and share of all the rows */
function topBy(rows, get, n, skip = []) {
  const sk = new Set(skip.map(norm)), counts = new Map(), first = new Map();
  rows.forEach((r, i) => { const v = String(get(r) ?? '').trim(); if (!v) return; counts.set(v, (counts.get(v) || 0) + (numOr(r.count) ?? 1)); if (!first.has(v)) first.set(v, i); });
  const base = rows.reduce((a, r) => a + (numOr(r.count) ?? 1), 0), list = [];
  counts.forEach((c, v) => { if (!sk.has(norm(v))) list.push({ label: v, count: c, pct: base ? c / base : 0, at: first.get(v) }); });
  list.sort((a, c) => c.count - a.count || a.at - c.at);
  return { base, list: list.slice(0, n) };
}
// ---------------------------------------------------------------- the complaints email
/* The Complaint Management team's answer to "Weekly commercial meeting": a block per brand (Virgin, FRiENDi, FPAY) with its month
   ("Oct 2026", "Nov-26"), No. of Complaints, Resolution Time of Closed TKT (a share), The Remaining Open TKT, and Top Complaints
   (Subcategories, Total, Percentage). An Outlook .msg keeps one table cell a line; copied from Outlook a row comes tab-separated.
   The first block of each brand with a number wins: the request quoted under the answer has the same headings and no numbers. */
const CM_BRAND = [[/^(virgin|virgin mobile|vm)$/, 'virgin'], [/^(friendi|friendi mobile|fr)$/, 'friendi'], [/^(fpay|f pay|f-pay|friendi pay|friendipay)$/, 'fpay']];
const CM_MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
const CM_FIELD = [
  ['total', /^(no\.?|number)\s*of\s*complaints?$|^complaints?\s*(logged|count)$|^total\s*complaints?$/],
  ['onTime', /^resolution\s*(time|rate)\s*of\s*closed\s*(tkts?|tickets?)$|^(closed\s*(tkts?|tickets?)\s*)?resolved\s*on\s*time$/],
  ['open', /^(the\s*)?remaining\s*open\s*(tkts?|tickets?)$|^(tkts?|tickets?)\s*still\s*open$|^still\s*open$|^open\s*(tkts?|tickets?)$/],
];
const CM_TOP = /^top\s*(\d+\s*)?(complaints?|tkts?|tickets?)\s*:?$/;
const CM_HEAD = /^(sub\s*-?\s*categor(y|ies)|categor(y|ies)|complaint\s*types?|types?|total|count|volume|vol\.?|percentage|share|%)$/;
const cmCell = s => String(s ?? '').replace(/[​-‏‪-‮﻿]/g, '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const cmKey = s => cmCell(s).toLowerCase().replace(/\s*:$/, '');
const cmInt = s => (/^\d{1,3}(,\d{3})+$|^\d+$/.test(cmCell(s)) ? +cmCell(s).replace(/,/g, '') : null);
const cmPct = s => { const x = cmCell(s).match(/^(\d+(?:\.\d+)?)\s*%$/); return x ? +x[1] / 100 : null; };
const cmBrand = s => { const k = cmKey(s); const b = CM_BRAND.find(([re]) => re.test(k)); return b ? b[1] : null; };
const cmMonth = s => { const x = cmKey(s).match(/^([a-z]{3,9})\.?[\s\-\/']*(\d{2}|\d{4})$/); const m = x && CM_MON[x[1].slice(0, x[1] === 'sept' ? 4 : 3)]; if (!m) return null; const y = x[2].length === 2 ? 2000 + +x[2] : +x[2]; return { ym: `${y}-${pad(m)}`, label: `${MON[m - 1]} ${y}` }; };
const cmField = s => { const k = cmKey(s); const f = CM_FIELD.find(([, re]) => re.test(k)); return f ? f[0] : null; };
/**
 * The complaints email's numbers: { brands: { virgin|friendi|fpay: { period: { ym, label }, total, onTime (a share), open, drivers:
 * { base, list: [{ label, count, pct }] } } }, periods: [labels] } (null when the text has no brand block with a number).
 */
function complaintsOf(text) {
  const cells = [];
  for (const line of String(text || '').split(/\r?\n/)) for (const p of line.includes('\t') ? line.split('\t') : [line]) { const c = cmCell(p); if (c) cells.push(c); }
  const isMark = c => !!(cmBrand(c) || cmField(c) || CM_TOP.test(cmKey(c)));
  const out = {}; let cur = null;
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i], b = cmBrand(c);
    if (b) {   // a block starts with the brand and, within four cells, its month or one of the headings
      const near = cells.slice(i + 1, i + 5);
      if (near.some(x => cmMonth(x) || cmField(x))) { cur = out[b] && out[b].filled ? null : (out[b] = { k: b, period: null, total: null, onTime: null, open: null, list: [], filled: false }); continue; }
    }
    if (!cur) continue;
    if (!cur.period && cmMonth(c)) { cur.period = cmMonth(c); continue; }
    const f = cmField(c);
    if (f) {   // the value is the first cell after the heading that is one, before the next heading
      for (let j = i + 1; j < Math.min(cells.length, i + 4) && !isMark(cells[j]); j++) {
        const v = f === 'onTime' ? cmPct(cells[j]) : cmInt(cells[j]);
        if (v !== null) { if (cur[f] === null) { cur[f] = v; cur.filled = true; } break; }
      }
      continue;
    }
    if (CM_TOP.test(cmKey(c))) {   // the table: its headings, then rows of a subcategory, its total and (often) its share
      let j = i + 1; while (j < cells.length && CM_HEAD.test(cmKey(cells[j]))) j++;
      while (j + 1 < cells.length && cur.list.length < 5) {
        const lab = cells[j], n = cmInt(cells[j + 1]);
        if (isMark(lab) || cmInt(lab) !== null || cmPct(lab) !== null || n === null) break;
        const p = j + 2 < cells.length ? cmPct(cells[j + 2]) : null;
        cur.list.push({ label: lab, count: n, pct: p }); j += p === null ? 2 : 3; cur.filled = true;
      }
      i = j - 1;
    }
  }
  const brands = {};
  for (const [k, x] of Object.entries(out)) {
    if (!x.filled) continue;
    const base = x.total ?? (x.list.length ? x.list.reduce((a, r) => a + r.count, 0) : null);
    brands[k] = { period: x.period, total: x.total, onTime: x.onTime, open: x.open,
      drivers: x.list.length ? { base, list: x.list.map(r => ({ label: r.label, count: r.count, pct: r.pct ?? (base ? r.count / base : null) })) } : null };
  }
  if (!Object.keys(brands).length) return null;
  return { brands, periods: [...new Set(Object.values(brands).map(x => x.period && x.period.label).filter(Boolean))] };
}
/** a brand's tickets: how many were logged, how many of the closed ones were closed within onTimeH hours, how many are not closed,
    and the complaint types they were logged for */
function ticketStats(rows, E, onTimeH, skip) {
  const T = E.TCOL, st = r => String(r[T.status] ?? '').trim().toLowerCase();
  const hasSt = rows.some(r => st(r)), closed = rows.filter(r => st(r) === 'closed');
  const hours = closed.map(r => E.lifeCycleHours(r[T.lifeCycle])).filter(h => h !== null && h !== undefined && Number.isFinite(h));
  return {
    total: rows.length, open: hasSt ? rows.filter(r => st(r) !== 'closed').length : null, closed: closed.length,
    onTime: hours.length ? hours.filter(h => h <= onTimeH).length / hours.length : null, timed: hours.length,
    drivers: topBy(rows, r => r[T.sub], 5, skip || []),
  };
}
/**
 * The presentation's numbers.
 * input: { date (the presentation's day, yyyy-mm-dd), hist (the brands' history), calls (call history rows), tickets (tickets
 * export rows), fpayTickets ([{ date, category, sub, count }] from FRiENDi Pay's tickets sheet), outages ([{ date, title, brands,
 * desc }]), onTimeH (hours within which a closed ticket counts as on time), reports (the report builder's settings per brand),
 * complaints (complaintsOf() of the complaints email: its numbers come before the tickets export's, one by one) }
 * The month is the one of the day before the presentation: its days up to that day.
 */
function model(input, E) {
  const date = isDay(input.date) ? input.date : ymd(new Date()), ref = addDays(date, -1), ym = ref.slice(0, 7);
  const onTimeH = numOr(input.onTimeH) > 0 ? +input.onTimeH : 72, R = input.reports || {}, notes = [];
  const tDate = r => (E.ticketDate ? E.ticketDate(r[E.TCOL.date]) : null) || E.rowDate(r[E.TCOL.date]);
  const calls = Array.isArray(input.calls) && input.calls.length ? monthRows(input.calls, r => E.rowDate(r[E.COL.date]), ym, ref) : null;
  const tickets = Array.isArray(input.tickets) && input.tickets.length ? monthRows(input.tickets, tDate, ym, ref) : null;
  const sheet = Array.isArray(input.fpayTickets) && input.fpayTickets.length ? monthRows(input.fpayTickets, r => (isDay(r.date) ? r.date : null), ym, ref) : null;
  const supp = k => { const keep = ((R[k] || {}).keepReasons || (k === 'fpay' ? ['Follow Up'] : [])).map(norm); return (E.DEFAULT_SUPPRESSED || []).filter(s => !keep.includes(norm(s))); };
  const reasonsOf = k => {
    if (!calls) return null;
    const t = E.topReasons(E.sliceHistory(calls, k), supp(k), 5);
    return { base: t.base, list: t.list.map(x => ({ label: x.reason, count: x.count, pct: x.pct })) };
  };
  if (!calls) notes.push('No call history export: the top call reasons show –.');
  const CM = input.complaints && input.complaints.brands ? input.complaints.brands : null;
  if (!tickets && !CM) notes.push('No tickets export or complaints email: the complaints and tickets show –.');
  const brands = BRANDS.map(B => {
    const v = brandVoice(input.hist, B.k, ref), o = { ...B, v, reasons: reasonsOf(B.k), tickets: null, from: '' };
    if (!v.daily.length) notes.push(`${B.name}: no days of ${mLong(ym)} in the brands' history.`);
    const mine = tickets ? tickets.filter(r => ticketBrand(r[E.TCOL.type]) === B.k) : [];
    const skip = (R[B.k] || {}).ticketSkip || (B.k === 'virgin' ? ['Other'] : []);
    if (mine.length) { o.tickets = ticketStats(mine, E, onTimeH, skip); o.from = 'tickets'; }
    else if (B.k === 'fpay' && sheet) {
      const total = sheet.reduce((a, r) => a + (numOr(r.count) ?? 1), 0);
      o.tickets = { total, open: null, closed: null, onTime: null, timed: 0, drivers: topBy(sheet, r => (r.sub && norm(r.sub) !== norm(r.category) ? `${r.category} / ${r.sub}` : r.category || r.sub), 5) };
      o.from = 'sheet';
    } else if (tickets && !(CM && CM[B.k])) notes.push(`${B.name}: no tickets in the tickets export${B.k === 'fpay' ? ' (drop FRiENDi Pay\'s tickets sheet)' : ''}.`);
    const e = CM && CM[B.k];
    if (e) {   // the complaints email's numbers first; what it leaves out comes from the export, if any
      const t0 = o.tickets || {}, has = v => v !== null && v !== undefined;
      o.tickets = { total: has(e.total) ? e.total : t0.total ?? null, open: has(e.open) ? e.open : t0.open ?? null, closed: t0.closed ?? null, onTime: has(e.onTime) ? e.onTime : t0.onTime ?? null,
        timed: t0.timed || 0, drivers: e.drivers && e.drivers.list.length ? e.drivers : t0.drivers || null };
      o.from = 'email'; o.period = e.period && e.period.ym !== ym ? e.period : null;   // said on the slide when it is not the deck's month
    } else if (CM && !o.tickets) notes.push(`${B.name}: not in the complaints email${tickets ? '' : ' and no tickets export'}: its complaints show –.`);
    return o;
  });
  const other = [...new Set(brands.filter(b => b.period).map(b => b.period.label))];
  if (other.length) notes.push(`The complaints email is for ${other.join(' and ')}, not ${mLong(ym)}: the slides say so beside its numbers.`);
  const pv = brandVoice(input.hist, 'postpaid', ref);
  const pt = tickets ? E.sliceTickets(tickets, 'postpaid') : null;
  const postpaid = { ...POSTPAID, v: pv, reasons: reasonsOf('postpaid'), tickets: pt ? topBy(pt, r => r[E.TCOL.sub], 5) : null };
  // the outages of the month and the two before, up to the presentation's day
  const from = prevMonth(prevMonth(ym)), lo = from + '-01';
  const out = (Array.isArray(input.outages) ? input.outages : []).filter(x => x && isDay(x.date) && x.date >= lo && x.date <= date)
    .slice().sort((a, c) => (a.date < c.date ? -1 : a.date > c.date ? 1 : 0));
  const hit = new Set(); out.forEach(x => (Array.isArray(x.brands) ? x.brands : []).forEach(k => hit.add(k)));
  return {
    date, ref, ym, month: mLong(ym), prev: mApos(prevMonth(ym)), onTimeH, brands, postpaid, notes,
    outages: { list: out, brands: hit.size, from, span: `${MON[+from.slice(5, 7) - 1]}–${mLong(ym)}` },
  };
}

// ---------------------------------------------------------------- the slides (the team's template: places, sizes and colours as in its decks)
const BRAND_NAME = { virgin: 'Virgin', friendi: 'FRiENDi', fpay: 'FRiENDi Pay' };
/** text in a box as the template has it: PowerPoint's margins (0.1 in, 0.05 in), in the middle of the box */
const tt = (s, x, y, w, h, c, o = {}) => s.text(x, y, w, h, c, { insetX: 0.1, insetY: 0.05, valign: 'middle', ...o });
/** a picture fitted in a box, its proportions kept; a wide one may run wider, up to maxW */
function pic(s, L, x, y, w, h, o = {}) {
  if (!L || !L.png || !(L.w > 0) || !(L.h > 0)) return false;
  let pw = w, ph = w * L.h / L.w;
  if (ph > h) { ph = h; pw = h * L.w / L.h; }
  if (o.maxW && L.w / L.h > w / h) { ph = h; pw = Math.min(o.maxW, h * L.w / L.h); ph = pw * L.h / L.w; }
  s.image(x + (o.center ? (w - pw) / 2 : 0), y + (o.middle ? (h - ph) / 2 : 0), pw, ph, L.png, { descr: o.descr || 'Logo', name: o.name || 'Logo' });
  return true;
}
/** the brands' logos: the official ones built in (assets/brand), else the ones taken from one of the team's decks */
const logos = o => { const G = { ...(o.logos || {}) }; for (const k of ['virgin', 'friendi', 'fpay']) if (K.logo(k)) G[k] = K.logo(k); if (G.virgin) G.postpaid = G.virgin; return G; };
/** Beyond One's logo at the top left, as the template has it */
function logoTop(s) { K.img(s, K.logo('stackedBlackAnim') || K.logo('stackedBlack'), 0.40, 0.30, 0.42, 0.64, { descr: 'Beyond One', name: 'Logo' }); }
function head(s, o, m, title, sub) {
  K.top(s, `${o.kicker || 'Weekly Commercial Presentation'}  ·  ${deckDate(m.date)}`);
  K.title(s, 0.45, 1.04, 8.10, title, sub);
}
function foot(s, o, n) { K.foot(s, n); }
/** the big number at the top right: the month's service level, in a flat box of the brand's colour (the template's "15%") */
function callout(s, x, y, w, h, color, big, small) { K.stat(s, x, y, w, h, color, big, small); }
function tile(s, x, y, big, lab, color) { K.figure(s, x, y, 1.37, 0.92, big, lab, color); }
/** a chart's heading and a table's, in Poppins */
function label(s, x, y, w, t, size = 12.5) { K.heading(s, x, y, w, t, size - 1.5); }
/** the rows of a table of the top lines: label, count and share (or label and share), each label cut to its column ("–" when none) */
const topRows = (top, withCount, w0) => (top && top.list && top.list.length ? top.list : [{ label: DASH, count: null, pct: null }])
  .map(r => (withCount ? [fit(r.label, w0 * 1.1), int(r.count), pct(r.pct)] : [fit(r.label, w0 * 1.1), pct(r.pct)]));
/** a table of the top lines, in the house table style */
function topTable(s, x, y, w, head0, top, withCount, o = {}) {
  const cols = withCount ? [w - 1.40, 0.75, 0.65] : [w - 0.75, 0.75];
  const rows = [withCount ? [head0, { t: 'Vol.', align: 'center' }, { t: '%', align: 'center' }] : [head0, { t: '%', align: 'center' }]];
  s.table(x, y, rows.concat(topRows(top, withCount, cols[0])), K.table({ cols, rowH: o.rowH || 0.27, size: 9 }));
}
/** the complaints email's month beside its numbers, when it is not the deck's */
const atOf = B => (B.period ? ` · ${B.period.label}` : '');
/** a brand's three figures: complaints logged, closed tickets resolved on time and tickets still open (FRiENDi Pay: complaints
    logged, still open and last month's service level) */
function tilesOf(B, m) {
  const v = B.v, t = B.tickets, at = atOf(B);
  return B.k === 'fpay'
    ? [[int(t && t.total), `Complaints logged${at}`], [int(t && t.open), `Tickets still open${at}`], [pct(v.prev && v.prev.sl), `Service level — ${m.prev}`]]
    : [[int(t && t.total), `Complaints logged${at}`], [pct(t && t.onTime), at ? `Resolved on time${at}` : 'Closed tickets resolved on time'], [int(t && t.open), `Tickets still open${at}`]];
}
/** columns of calls presented and handled, and the service level as a line on its own axis (0–120%), framed */
function trendChart(s, x, y, w, h, cats, rows, color, o = {}) {
  s.chart(x, y, w, h, {
    ...K.frame(), cats, gap: 219, overlap: 0, catRot: cats.length > 12 ? -45 : undefined, catSize: cats.length > 12 ? 800 : 900,
    bars: [{ name: 'Calls Presented', values: rows.map(r => (r ? r.presented : null)), color: BAR }, { name: 'Calls Handled', values: rows.map(r => (r ? r.handled : null)), color }],
    line: { name: 'Service Level', values: rows.map(r => (r ? r.sl : null)), color: SLINE, w: 2.25, fmt: '0%', max: null, min: null, labelSize: 900, labelBold: true, labelColor: INK },
  }, { name: o.name || 'Chart' });
}
function brandSlide(D, m, B, n, o) {
  const s = D.slide({ bg: 'FFFFFF' }), v = B.v, t = B.tickets;
  head(s, o, m, 'Performance Insights', `${B.name} — Contact Centre Voice Channel`);
  foot(s, o, n);   // under the charts, as in the template
  if (!pic(s, logos(o)[B.k], 8.82, 0.98, 1.80, 1.06, { center: true, middle: true, descr: B.name, name: 'Brand' })) tt(s, 8.82, 0.98, 1.80, 1.06, B.name, { size: 11, bold: true, font: HEAD, color: B.color, align: 'center', name: 'Brand' });
  callout(s, 10.85, 0.95, 2.03, 1.12, B.color, pct(v.mtd && v.mtd.sl), `Service Level · ${m.month}`);
  label(s, 0.45, 2.10, 7.85, `Daily Trend — ${m.month}`);
  trendChart(s, 0.43, 2.42, 7.35, 2.27, v.daily.map(r => dShort(r.date)), v.daily, B.bar, { name: 'Daily trend' });
  label(s, 0.45, 4.66, 7.85, o.monthlyLabel || `Monthly Trend — ${(v.trend[0] || { m: m.ym }).m.slice(0, 4)} to Date`);
  trendChart(s, 0.43, 4.91, 7.35, 2.15, v.trend.map(x => x.label), v.trend.map(x => x.v), B.bar, { name: 'Monthly trend' });   // ends above the foot (7.10)
  const at = atOf(B);   // the complaints email's month, when it is not the deck's
  tilesOf(B, m).forEach(([big, lab], i) => tile(s, [8.62, 10.07, 11.53][i], 2.10, big, lab, B.color));
  label(s, 8.62, 3.27, 4.28, 'Top Call Reasons', 11.5);
  topTable(s, 8.62, 3.55, 4.28, 'Reason', B.reasons, true, { rowH: 0.25 });
  label(s, 8.62, 5.22, 4.28, `Top Complaint Drivers${at}`, 11.5);
  topTable(s, 8.62, 5.50, 4.28, 'Complaint Type', t && t.drivers, false, { rowH: 0.25 });   // six rows end at 7.00, above the foot
}
function postpaidSlide(D, m, n, o) {
  const s = D.slide({ bg: 'FFFFFF' }), B = m.postpaid, v = B.v;
  head(s, o, m, 'Postpaid Insights', `${B.name} — Contact Centre Voice Channel`);
  foot(s, o, n);
  pic(s, logos(o).postpaid, 8.82, 0.98, 1.80, 1.06, { center: true, middle: true, descr: 'Virgin Mobile', name: 'Brand' });
  callout(s, 10.85, 0.95, 2.03, 1.12, B.color, pct(v.mtd && v.mtd.sl), `Service Level · ${m.month}`);
  if (o.ppLabel === false) trendChart(s, 0.45, 2.18, 12.40, 3.26, v.daily.map(r => dShort(r.date)), v.daily, B.bar, { name: 'Daily trend' });   // the review's: the chart without its heading
  else { label(s, 0.45, 1.93, 12.43, `Daily Trend — ${m.month}`); trendChart(s, 0.45, 2.21, 12.40, 3.18, v.daily.map(r => dShort(r.date)), v.daily, B.bar, { name: 'Daily trend' }); }
  label(s, 0.45, 5.44, 6.05, 'Top 5 Call Reasons', 11.5);
  topTable(s, 0.45, 5.72, 6.05, 'Reason', B.reasons, true, { rowH: 0.225 });
  label(s, 6.83, 5.44, 6.05, 'Top 5 Tickets', 11.5);
  topTable(s, 6.83, 5.72, 6.05, 'Top 5 TKT', B.tickets, true, { rowH: 0.225 });
}
const OUT_ROWS = 17;
function outageSlides(D, m, n0, o) {
  const O = m.outages, L = O.list, pages = Math.max(1, Math.ceil(L.length / OUT_ROWS));
  for (let p = 0; p < pages; p++) {
    const s = D.slide({ bg: 'FFFFFF' });
    K.top(s, `${o.kicker || 'Weekly Commercial Presentation'}  ·  ${deckDate(m.date)}`);
    K.title(s, 0.45, 1.04, 8.10, p ? 'Outages Insights (continued)' : 'Outages Insights', `Service Incidents Logged — Last 3 Months (${O.span})`);
    callout(s, 10.85, 0.95, 2.03, 1.12, NAVY, String(L.length), `Incidents logged, ${O.brands === 1 ? '1 brand' : O.brands + ' brands'}`);
    const part = L.slice(p * OUT_ROWS, (p + 1) * OUT_ROWS);
    if (!part.length) tt(s, 0.45, 2.6, 12.3, 0.4, `No outages logged in ${O.span}.`, { size: 12, color: MUTED, italic: true });
    else {
      const rows = [['Date', 'Outage and Issue', 'Affected Brand', 'Description']]
        .concat(part.map(x => [dShort(x.date), fit(x.title, 2.7), fit((Array.isArray(x.brands) ? x.brands : []).map(k => BRAND_NAME[k] || k).join(', '), 1.95), fit(x.desc, 6.8)]));
      s.table(0.45, 2.35, rows, K.table({ cols: [0.9, 2.7, 1.95, 6.85], rowH: 0.25, size: 8.5, align: ['center', 'center', 'center', 'center'] }));
    }
    foot(s, o, n0 + p);
  }
  return pages;
}
function cover(D, m, o) {
  const s = D.slide({ bg: 'FFFFFF' });
  K.cover(s, { title: 'Member Care Performance Review', sub: o.coverSub || 'Virgin Mobile  ·  FRiENDi Mobile  ·  FRiENDi Pay  —  Weekly Commercial Presentation', date: deckDate(m.date),
    who: [o.presenter, [o.title, o.org].filter(Boolean).join(' — ')].filter(Boolean) });
}
function thanks(D, o) {
  const s = D.slide({ bg: K.C.ink });
  K.closing(s, { title: 'Thank You', sub: o.thanksSub || 'Member Care Performance Review  —  Weekly Commercial Presentation', who: [o.presenter, o.title, o.org].filter(Boolean).join('  ·  ') });
}
// ---------------------------------------------------------------- the team's template (Beyond One Member Care Review)
// The weekly deck as the team's own template has it (14 December 2026): the title in navy Cambria with the brand and channel in grey
// italics under it, the presentation and its date at the top right under the brand's logo, the month's service level in a rounded
// box of the brand's colour, the figures on pale tiles in the brand's colour, navy-headed tables with banded rows, framed charts
// (grey columns of calls presented, the brand's of calls handled, the service level as a navy line with its values), "Beyond One |
// Member Care" and the slide's number at the foot; the cover and the last slide navy with the pixel squares. The Performance
// Review deck (prdeck.js) keeps the house look above.
const TL = { navy: '1E2761', grey: '6B7280', foot: '9AA3B2', soft: 'F4F6FB', edge: 'E2E6EF', body: '2B2F42', ice: 'CADCFC', mist: '9FB3DE', rule: '5470A8',
  head: 'Cambria', present: 'D9D9D9', line: '002060', label: '404040', frame: 'BFBFBF', grid: 'D9D9D9', axis: '595959', outHead: '002060' };
/** each brand as the template colours it: the service level's box and the figures (tile), the columns of calls handled (bar);
    FRiENDi Pay's monthly trend has a green line and its calls handled labelled, Postpaid's line values are not bold */
const TB = {
  virgin: { tile: 'D0021B', bar: 'C00000' }, friendi: { tile: '119DA4', bar: '009999' },
  fpay: { tile: 'C8860D', bar: '0F9ED5', monthLine: '196B24', monthLabels: true }, postpaid: { tile: '3A5A8C', bar: '0070C0', dayBold: false } };
/** the pixel squares of the cover and the last slide: their colours and sizes (55% opaque) */
const TPIX = ['0976BC', '047B94', 'F5ACCC', '8C3A50', 'AD8A2E', '3E7A4E'];
const pixelsT = (s, L) => L.forEach(([x, y, w, i]) => s.rect(x, y, w, w, { fill: TPIX[i], alpha: 0.55, name: 'Pixel' }));
/** the template's own logos (tpllogos.js: the brands' logos on white and the Beyond One mark, built in at the analyst's request on
    14 December 2026), else the official ones */
const logoT = k => (TG && TG[k]) || (k === 'mark' ? K.logo('mark') : null);
/** the top of a slide: Beyond One's logo at the top left; at the top right the brand's logo and under it the presentation and its
    date (the outages slide: the date alone, higher) */
function topT(s, o, m, B, dateOnly) {
  K.img(s, K.logo('stackedBlackAnim') || K.logo('stackedBlack'), 0.45, 0.36, 0.30, 0.46, { descr: 'Beyond One', name: 'Logo' });
  const L = B && (logoT(B.k) || logos(o)[B.k]);
  if (L && L.png && L.w > 0 && L.h > 0) { const w = Math.min(1.0, 0.40 * L.w / L.h), h = w * L.h / L.w; s.image(12.85 - w, 0.30 + (0.40 - h) / 2, w, h, L.png, { descr: B.name, name: 'Brand' }); }
  if (dateOnly) tt(s, 8.30, 0.36, 4.55, 0.24, deckDate(m.date), { size: 9.5, color: TL.grey, align: 'right', name: 'Date' });
  else tt(s, 8.30, 0.74, 4.55, 0.22, `${o.kicker || 'Weekly Commercial Presentation'}  · ${deckDate(m.date)}`, { size: 9.5, color: TL.grey, align: 'right', name: 'Presentation' });
}
/** the title and the line under it */
function titleT(s, t, sub, o = {}) {
  const y = o.y ?? 1.02, w = o.w || 8.10;
  tt(s, 0.45, y, w, 0.55, t, { size: o.size || 30, bold: true, font: TL.head, color: TL.navy, name: 'Title' });
  if (sub) tt(s, 0.45, y + (o.subDy || 0.54), w, o.subH || 0.32, sub, { size: o.subSize || 13.5, italic: true, color: TL.grey, name: 'Subtitle' });
}
/** the foot: "Beyond One | Member Care" at the left, the slide's number at the right */
function footT(s, n) {
  tt(s, 0.45, 7.14, 4.00, 0.28, 'Beyond One  |  Member Care', { size: 8.5, color: TL.foot, name: 'Footer' });
  tt(s, 12.43, 7.14, 0.45, 0.28, String(n), { size: 8.5, color: TL.foot, align: 'right', name: 'Slide number' });
}
/** the key number in a rounded box of colour, with a soft shadow (the outages' count: navy, no shadow) */
function statT(s, x, y, w, h, fill, big, small, o = {}) {
  s.rect(x, y, w, h, { fill, radius: o.radius || 0.08, shadow: o.shadow !== false, name: 'Callout' });
  tt(s, x, y + 0.03, w, h - 0.06, [[{ t: big, size: o.bigSize || 30, bold: true, color: 'FFFFFF' }], [{ t: small, size: o.smallSize || 10, color: o.smallColor || 'FFFFFF' }]], { align: 'center', name: 'Callout text' });
}
/** a figure on a pale rounded tile: the number in Cambria in the brand's colour, what it is under it */
function tileT(s, x, y, big, lab, color) {
  s.rect(x, y, 1.37, 0.92, { fill: TL.soft, radius: 0.065, name: 'Figure' });
  s.rect(x, y, 0.06, 0.92, { fill: 'FFFFFF', radius: 0.1667, name: 'Figure edge' });
  tt(s, x, y + 0.08, 1.37, 0.51, big, { size: 19, bold: true, font: TL.head, color, align: 'center', name: 'Figure value' });
  tt(s, x + 0.05, y + 0.55, 1.27, 0.35, lab, { size: 8.5, color: TL.grey, align: 'center', valign: 'top', insetX: 0.03, name: 'Figure label' });   // narrow margins: "Service level — Sep '26" on one line
}
/** a heading over a chart (12.5 pt) or a table (11.5 pt) */
const headT = (s, x, y, w, t, size = 12.5) => tt(s, x, y, w, size > 12 ? 0.28 : 0.25, t, { size, bold: true, color: TL.navy, name: 'Heading' });
/** a table: a navy heading (the first column left, the others centred), banded rows, pale lines */
function tableT(s, x, y, cols, head0, rows, rowH, name) {
  s.table(x, y, [head0.map((t, i) => ({ t, align: i ? 'center' : 'left' })), ...rows], { cols, rowH, size: 9, head: { fill: TL.navy, color: 'FFFFFF' }, border: TL.edge, ink: TL.body, font: 'Calibri', zebra: TL.soft, name });
}
/** columns of calls presented (grey) and handled (the brand's), the service level as a line with its values on an axis from 0
    (0-120% for the days, 0-100% for the months, as the template shows them), in a frame; the days' labels turn when they would not fit */
function chartT(s, x, y, w, h, cats, rows, C, o = {}) {
  const turn = (w - 1.0) / Math.max(1, cats.length) < 0.36;
  s.chart(x, y, w, h, {
    cats, gap: 219, overlap: 0, catRot: turn ? -45 : undefined, catSize: turn ? 800 : 900, axisSize: 900, axisColor: TL.axis, gridColor: TL.grid, legendSize: 900, border: TL.frame, fill: 'FFFFFF',
    bars: [{ name: 'Calls Presented', values: rows.map(r => (r ? r.presented : null)), color: TL.present },
      { name: 'Calls Handled', values: rows.map(r => (r ? r.handled : null)), color: C.bar, labels: !!o.barLabels, labelSize: 900, labelColor: TL.label }],
    line: { name: 'Service Level', values: rows.map(r => (r ? r.sl : null)), color: o.line || TL.line, w: 2.25, fmt: '0%', min: 0, max: o.max || 1.2, labelSize: 900, labelBold: o.bold !== false, labelColor: TL.label },
  }, { name: o.name || 'Chart' });
}
function brandSlideT(D, m, B, n, o) {
  const s = D.slide({ bg: 'FFFFFF' }), v = B.v, t = B.tickets, C = TB[B.k] || TB.virgin, at = atOf(B);
  topT(s, o, m, B);
  titleT(s, 'Performance Insights', `${B.name} — Contact Centre Voice Channel`);
  statT(s, 10.85, 0.95, 2.03, 1.12, C.tile, pct(v.mtd && v.mtd.sl), `Service Level · ${m.month}`);
  headT(s, 0.45, 2.10, 7.85, `Daily Trend — ${m.month}`);
  headT(s, 0.45, 4.66, 7.85, `Monthly Trend — ${(v.trend[0] || { m: m.ym }).m.slice(0, 4)} to Date`);
  tilesOf(B, m).forEach(([big, lab], i) => tileT(s, [8.62, 10.07, 11.53][i], 2.10, big, lab, C.tile));
  headT(s, 8.62, 3.27, 4.28, 'Top Call Reasons', 11.5);
  tableT(s, 8.62, 3.55, [2.88, 0.75, 0.65], ['Reason', 'Vol.', '%'], topRows(B.reasons, true, 2.88), 0.27, 'Top call reasons');
  headT(s, 8.62, 5.37, 4.28, `Top Complaint Drivers${at}`, 11.5);
  tableT(s, 8.62, 5.65, [3.48, 0.80], ['Complaint Type', '%'], topRows(t && t.drivers, false, 3.48), 0.237, 'Top complaint drivers');
  footT(s, n);   // the monthly trend runs over its left part, as in the template
  chartT(s, 0.43, 2.38, 7.35, 2.28, v.daily.map(r => dShort(r.date)), v.daily, C, { name: 'Daily trend' });
  chartT(s, 0.43, 4.94, 7.35, 2.48, v.trend.map(x => x.label), v.trend.map(x => x.v), C, { name: 'Monthly trend', max: 1, bold: false, line: C.monthLine, barLabels: C.monthLabels });
}
function postpaidSlideT(D, m, n, o) {
  const s = D.slide({ bg: 'FFFFFF' }), B = m.postpaid, v = B.v, C = TB.postpaid;
  topT(s, o, m, null);
  titleT(s, 'Postpaid Insights', `${B.name} — Contact Centre Voice Channel`);
  statT(s, 10.85, 0.95, 2.03, 1.12, C.tile, pct(v.mtd && v.mtd.sl), `Service Level · ${m.month}`);
  headT(s, 0.45, 2.23, 12.43, `Daily Trend — ${m.month}`);
  headT(s, 0.45, 5.44, 6.05, 'Top 5 Call Reasons', 11.5);
  tableT(s, 0.45, 5.72, [4.55, 0.80, 0.70], ['Reason', 'Vol.', '%'], topRows(B.reasons, true, 4.55), 0.225, 'Top call reasons');
  headT(s, 6.83, 5.44, 6.05, 'Top 5 Tickets', 11.5);
  tableT(s, 6.83, 5.72, [4.55, 0.80, 0.70], ['Ticket Type', 'Vol.', '%'], topRows(B.tickets, true, 4.55), 0.225, 'Top tickets');
  footT(s, n);
  chartT(s, 0.45, 2.51, 12.40, 2.82, v.daily.map(r => dShort(r.date)), v.daily, C, { name: 'Daily trend', bold: C.dayBold });
}
function outageSlidesT(D, m, n0, o) {
  const O = m.outages, L = O.list, pages = Math.max(1, Math.ceil(L.length / OUT_ROWS));
  for (let p = 0; p < pages; p++) {
    const s = D.slide({ bg: 'FFFFFF' });
    topT(s, o, m, null, true);
    titleT(s, p ? 'Outages Insights (continued)' : 'Outages Insights', `Service Incidents Logged — Last 3 Months (${O.span})`, { y: 0.92, w: 8.00, size: 28, subDy: 0.52, subH: 0.30, subSize: 13 });
    statT(s, 10.10, 0.90, 2.78, 0.92, TL.navy, String(L.length), `Incidents logged, ${O.brands === 1 ? '1 brand' : O.brands + ' brands'}`, { radius: 0.098, shadow: false, bigSize: 26, smallSize: 9.5, smallColor: TL.ice });
    const part = L.slice(p * OUT_ROWS, (p + 1) * OUT_ROWS), cols = [1.60, 2.31, 1.35, 5.96];
    if (!part.length) tt(s, 1.06, 3.14, 11.22, 0.40, `No outages logged in ${O.span}.`, { size: 12, color: TL.grey, italic: true, align: 'center' });
    else {
      const head0 = ['Date', 'Outage and Issue', 'Affected Brand', 'Description'].map(t => ({ t, size: 11 }));
      const rows = part.map(x => [dShort(x.date), fit(x.title, cols[1]), fit((Array.isArray(x.brands) ? x.brands : []).map(k => BRAND_NAME[k] || k).join(', '), cols[2]), fit(x.desc, cols[3])]);
      s.table(1.06, 3.14, [head0, ...rows], { cols, rowH: 0.20, size: 8, head: { fill: TL.outHead, color: 'FFFFFF' }, border: TL.edge, ink: '000000', font: 'Calibri', align: ['center', 'center', 'center', 'center'], name: 'Outages' });
    }
    footT(s, n0 + p);
  }
  return pages;
}
function coverT(D, m, o) {
  const s = D.slide({ bg: TL.navy });
  pixelsT(s, [[11.30, 5.60, 0.80, 0], [12.08, 5.55, 0.55, 1], [11.92, 6.28, 0.62, 2], [10.75, 6.10, 0.42, 3], [12.58, 6.02, 0.40, 4], [11.45, 4.92, 0.36, 5]]);
  K.img(s, logoT('mark'), 0.55, 0.50, 0.48, 0.48, { descr: 'Beyond One', name: 'Logo' });
  tt(s, 1.13, 0.63, 3.00, 0.40, 'BEYOND ONE', { size: 17, bold: true, font: TL.head, color: 'FFFFFF', spc: 2, name: 'Company' });
  tt(s, 0.55, 2.65, 11.50, 0.90, 'Member Care Performance Review', { size: 40, bold: true, font: TL.head, color: 'FFFFFF', name: 'Title' });
  tt(s, 0.55, 3.55, 10.50, 0.45, o.coverSub || 'Virgin Mobile  ·  FRiENDi Mobile  ·  FRiENDi Pay  —  Weekly Commercial Presentation', { size: 16, color: TL.ice, name: 'Subtitle' });
  s.line(0.58, 4.25, 2.78, 4.25, { color: TL.rule, w: 1, name: 'Rule' });
  tt(s, 0.55, 4.42, 4.00, 0.35, deckDate(m.date), { size: 13, color: TL.mist, name: 'Date' });
  const job = [o.title, o.org].filter(Boolean).join(' — '), who = [o.presenter ? [{ t: o.presenter, size: 12.5, bold: true, color: 'FFFFFF' }] : null, job ? [{ t: job, size: 11.5, color: TL.mist }] : null].filter(Boolean);
  if (who.length) tt(s, 0.55, 6.55, 6.00, 0.60, who, { name: 'Presenter' });
}
function thanksT(D, o) {
  const s = D.slide({ bg: TL.navy });
  // the squares at the top left run off the slide, as in the template
  pixelsT(s, [[-0.60, -0.60, 0.80, 0], [0.18, -0.65, 0.55, 1], [0.02, 0.08, 0.62, 2], [-1.15, -0.10, 0.42, 3], [0.68, -0.18, 0.40, 4], [-0.45, -1.28, 0.36, 5],
    [11.50, 5.90, 0.68, 0], [12.16, 5.86, 0.47, 1], [12.03, 6.48, 0.53, 2], [11.03, 6.33, 0.36, 3], [12.59, 6.26, 0.34, 4], [11.63, 5.32, 0.31, 5]]);
  K.img(s, logoT('mark'), 6.39, 2.15, 0.56, 0.56, { descr: 'Beyond One', name: 'Logo' });
  tt(s, 0, 3.05, 13.333, 1.00, 'Thank You', { size: 44, bold: true, font: TL.head, color: 'FFFFFF', align: 'center', name: 'Title' });
  tt(s, 0, 3.95, 13.333, 0.40, o.thanksSub || 'Member Care Performance Review  —  Weekly Commercial Presentation', { size: 14, color: TL.ice, align: 'center', name: 'Subtitle' });
  const who = [o.presenter, o.title, o.org].filter(Boolean).join('  ·  ');
  if (who) tt(s, 0, 6.85, 13.333, 0.35, who, { size: 11, color: TL.mist, align: 'center', name: 'Presenter' });
}
/** the PowerPoint, on the team's template (Beyond One Member Care Review): o = { presenter, title (their job title), org (the
    company), logos (pictures taken from one of the team's decks; the template's logos built in come first, then the official ones) } */
function deck(m, o = {}) {
  const D = P.create({ headFont: TL.head, bodyFont: 'Calibri' });
  coverT(D, m, o);
  m.brands.forEach((B, i) => brandSlideT(D, m, B, i + 2, o));
  postpaidSlideT(D, m, 5, o);
  outageSlidesT(D, m, 6, o);
  thanksT(D, o);
  return D;
}
const fileName = date => `Beyond_One_Member_Care_Review - ${longDate(date)}.pptx`;
return { model, deck, fileName, brandVoice, ticketBrand, complaintsOf, longDate, dShort, BRANDS, POSTPAID,
  parts: { cover, thanks, brandSlide, postpaidSlide, logoTop, pic, tt, foot, callout, label, fit, int, pct, deckDate, logos, NAVY, MUTED, INK, HEAD, FRAME, MON, K } };   // for the Performance Review deck (prdeck.js)
})(typeof Pptx !== 'undefined' ? Pptx : require('./pptx.js'), typeof BoDeck !== 'undefined' ? BoDeck : require('./bodeck.js'),
  typeof TplLogos !== 'undefined' ? TplLogos : typeof require !== 'undefined' ? require('./tpllogos.js') : null);
if (typeof module !== 'undefined') module.exports = WcDeck;
