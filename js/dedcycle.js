// ================================================================ THE DEDUCTION PERIOD: the 13th of the month before to the 12th of the month
// WFM team › Emails › Deduction and absences. Payroll counts a month's deduction from the 13th of the month before to the 12th of the
// month, as the WFM team asked (Settings › Deduction period: day 13 to day 12 by default, each day in one month's file; 1 to 31 is the
// calendar month). Everything the email sends follows
// it: November 2026's review and final emails, their own tables (the conformance deduction, the absenteeism) and their workbook (MC
// Monthly Deduction - Nov 2026.xlsx: the Attendance Report with the deduction brands' people, Virgin by default, every team; the
// Monthly Deduction with the deduction scope, Virgin · CC, each day's Sched., Actual and Diff) all run 13 Oct – 12 Nov.
// The month before's days come from that month in the tool, with its corrections; once that month is final, the corrections made
// after the deduction review are the deduction's own (dedfix/<month>): they count here, and the month's results stay as frozen. The
// month's own days come from, in this order: the corrections made for those days, the files dropped in the email page's box (the
// supervisors' attendance sheets; the Genesys Schedule and Agent Status Timeline for the minutes), the month in the tool. What is
// dropped is kept with the shared data (dednext/<month>), so the final email, and another computer, have it too.
// A row named after a day code or a heading ("Absent", "OFF": a sheet's legend once read as people) is never in it.
// The Attendance Report's Tardy, as the WFM team counts it: the attendance sheets' Tardy column only, for everyone (never the
// minutes on the day cells): the month's first days from the box's sheets; the month before from its total in the tool, less what
// its own deduction already counted of its first days (that month's box, said in Review Notes), so each month's Tardy column is
// counted once over the two periods it runs into.
Object.assign(state, { dedNext: {}, dedFixBy: {}, dedFixVer: 0, dnBusy: false, dnMsg: '', dnGen: { k: '', sch: [], tl: [] } });
const dedPrevKey = k => { const y = +k.slice(0, 4), m = +k.slice(5); return m === 1 ? ymKey(y - 1, 12) : ymKey(y, m - 1); };
/** Settings › Deduction period: its first day (in the month before; 1 is the month's own 1st) and its last day (in the month) */
function dedDaysSet() {
  const s = state.settings || {}, f = Math.round(+s.dedFrom), t = Math.round(+s.dedTo);
  return { F: f >= 1 && f <= 31 ? f : 13, T: t >= 1 && t <= 31 ? t : 12 };   // by default the 13th of the month before to the 12th
}
/** the period of the month the email is named after: { y, m, k, days: [{ y, m, d }], segs: [{ y, m, k, from, to, n, i0, head }], tail
    (the month before's part, or null), head (the month's part), label "13 Oct – 12 Nov", closeK (the month being closed: the first
    day's), last } */
function dedPeriod(y, m) {
  const { F, T } = dedDaysSet(), py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1, NDp = Core.daysIn(py, pm), t = Math.min(T, Core.daysIn(y, m)), segs = [];
  if (F > 1 && F <= NDp) segs.push({ y: py, m: pm, k: ymKey(py, pm), from: F, to: NDp });
  segs.push({ y, m, k: ymKey(y, m), from: 1, to: t, head: true });
  let i0 = 0; for (const s of segs) { s.n = s.to - s.from + 1; s.i0 = i0; i0 += s.n; }
  const days = segs.flatMap(s => Array.from({ length: s.n }, (_, i) => ({ y: s.y, m: s.m, d: s.from + i }))), a = days[0], z = days[days.length - 1];
  const label = a.y === z.y ? `${a.d} ${MON[a.m - 1]} – ${z.d} ${MON[z.m - 1]}` : `${a.d} ${MON[a.m - 1]} ${a.y} – ${z.d} ${MON[z.m - 1]} ${z.y}`;
  return { y, m, k: ymKey(y, m), days, segs, head: segs[segs.length - 1], tail: segs.length > 1 ? segs[0] : null, n: days.length, label,
    labelY: a.y === z.y ? `${label} ${z.y}` : label, closeK: segs[0].k, last: z };
}
const segLabel = s => `${s.from}–${s.to} ${MON[s.m - 1]}`;   // "13–31 Oct", "1–12 Nov"
const dedNextKey = k => { const y = +k.slice(0, 4), m = +k.slice(5); return m === 12 ? ymKey(y + 1, 1) : ymKey(y, m + 1); };
/** the deduction email's months: every month in the shared history, and the one after the newest (its first days come in the box),
    up to this calendar month */
function dedMonths() {
  const L = wsMonths(), t = new Date(), now = ymKey(t.getFullYear(), t.getMonth() + 1), out = new Set(L);
  if (L.length) { const nx = dedNextKey(L[L.length - 1]); if (nx <= now) out.add(nx); }
  return [...out].sort();
}
/** the deduction email's month: the one chosen on its page, else the newest whose period has ended (November's from the 13th of
    November); the other pages keep theirs (the month being closed) */
function dedMonthNow() {
  const L = dedMonths(); if (!L.length) return '';
  if (state.dedMonth && L.includes(state.dedMonth)) return state.dedMonth;
  const today = todayIso(), ended = L.filter(k => dedDayKey(dedPeriod(+k.slice(0, 4), +k.slice(5)).last) < today);
  return ended.length ? ended[ended.length - 1] : L[L.length - 1];
}
/** the deduction email's month picker: each month with its period ("Nov 2026 · 13 Oct – 12 Nov") */
const dedMonthSelHtml = k => { const L = dedMonths(); return L.length ? `<label class="wsfield"><span>Month</span><select class="cell" data-dedmonth aria-label="Month">${L.slice().reverse().map(x => `<option value="${x}"${x === k ? ' selected' : ''}>${esc(`${ymLabel(x)} · ${dedPeriod(+x.slice(0, 4), +x.slice(5)).label}`)}</option>`).join('')}</select></label>` : ''; };
/** a day of the period as the email keeps it (2026-10-12) and shows it (12-Oct) */
const dedDayKey = x => `${x.y}-${String(x.m).padStart(2, '0')}-${String(x.d).padStart(2, '0')}`;
const dedDayLabel = key => { const [, mm, dd] = String(key).split('-').map(Number); return mm ? `${dd}-${MON[mm - 1]}` : String(key); };
/** how a month's period meets the next one's, in words for Settings: each day in one file, two files, or none */
function dedJoinText() {
  const { F, T } = dedDaysSet(), o = ordinal;
  if (F === 1) return T >= 28 ? 'The calendar month: each day is in one month\'s file.' : `Days after the ${o(T)} are in no month's file.`;
  if (T >= F) return `The ${T > F ? `${o(F)} to the ${o(T)}` : o(F)} of each month ${T > F ? 'are' : 'is'} in two months' files (this one and the next), so ${T > F ? 'they are' : 'it is'} counted twice. A first day of ${T + 1} counts each day once.`;
  if (F > T + 1) return `The ${F - 1 > T + 1 ? `${o(T + 1)} to the ${o(F - 1)}` : o(T + 1)} of each month ${F - 1 > T + 1 ? 'are' : 'is'} in no month's file. A first day of ${T + 1} counts each day once.`;
  return 'Each day is in one month\'s file.';
}
const dnMinutes = s => (s == null || s === '' ? null : String(s).split(',').map(v => (v === '' ? null : +v)));
const dnFit = (a, n) => (Array.isArray(a) ? Array.from({ length: n }, (_, i) => (a[i] === undefined ? null : a[i])) : null);
const isLegend = n => !!normSpace(n) && Core.notAPerson(n);
/** the exceptions' note of a person's corrections, for some days only ("Exceptions: 22 Oct Excuse (30 min); …") */
function dnExcNote(E, pid, m, keep) {
  const ed = E && pid ? E.get(pid) : null; if (!ed || !ed.days) return '';
  const days = Object.fromEntries(Object.entries(ed.days).filter(([d]) => keep(+d)));
  const X = excOfEdits({ days }, m); return X && X.note ? X.note : '';
}
// ---------------------------------------------------------------- the deduction's own corrections, for a month that is final
/** dedfix/<month>/edits/<person>: corrections after the deduction review for the days of a month already final. They count in the
    deduction email and its workbook only; the month's results stay as they were frozen. */
function watchDedFix(k) {
  if (!k || !state.db || state.dedFixBy[k] !== undefined) return;
  state.dedFixBy[k] = new Map();
  const take = sn => { const M = new Map(); sn.docs.forEach(d => M.set(d.id, d.data())); state.dedFixBy[k] = M; state.dedFixVer++; if (state.mailKind === 'ded' && !$('v-email').hidden) renderEmail(); };
  try {
    const c = state.db.collection(`dedfix/${k}/edits`);
    if (typeof c.onSnapshot === 'function') c.onSnapshot(take, () => {}); else c.get().then(take, () => {});
  } catch (e) { /* none */ }
}
const dedFixOf = k => { watchDedFix(k); const M = state.dedFixBy[k]; return M && M.size ? M : null; };
/** a month's corrections as the deduction counts them: the deduction's own once the month is final, the month's before */
const dedEditsOf = k => (monthLocked(k) ? dedFixOf(k) : attEditsOf(k));
// ---------------------------------------------------------------- one month's part of the period, by person
/** Map key -> { pid, who, days: [n], byDay, tardyTot, sch: [n] | null, act: [n] | null, inDed } over the month's days in the period,
    from that month in the tool (the shared history, with its corrections; a final month with the deduction's own), or the month on
    this page or a dropped monthly report when the email reads them. null when nothing has the month. Key 'p:<pid>' (someone in the
    roster) or 'r:<id or name>' (a row nobody in the roster matches). */
function dedSegPeople(seg) {
  const k = seg.k, ND = Core.daysIn(seg.y, seg.m), set = state.settings, r = state.wb && state.wb.report, out = new Map(), a = seg.from - 1, n = seg.n;
  const cut = v => (Array.isArray(v) ? dnFit(v.slice(a, a + n), n) : null);
  const inDed = x => set.dedBrands.includes(normSpace(x.brand)) && set.dedTeams.includes(normSpace(x.team));
  const keyOf = (pid, id, name) => (pid ? 'p:' + pid : 'r:' + (Core.cleanId(id) || 'N:' + normName(name)));
  const pidFor = (id, name) => { const c = Core.cleanId(id), nm = normName(name); const p = rosterRows().find(q => (c && Core.cleanId((effP(q._id) || q).nid) === c) || normName(q.name) === nm || (normSpace(q.sys) && normName(q.sys) === nm)); return p ? p._id : ''; };
  const put = (key, o) => { if (!isLegend(o.who.name) && !isOutRow({ id: o.who.id, n: o.who.name })) out.set(key, o); };   // nor someone left out of every sheet
  const byDay = d => (d || []).some(v => typeof v === 'number');
  // the late minutes on the month's days and on the period's part of them (a sheet's Tardy column is the sum of its day cells: then the
  // month's Tardy splits exactly at the period's first day)
  const mins = d => (d || []).reduce((t, v) => t + (typeof v === 'number' ? v : 0), 0), tm = d => ({ tardyDays: mins(d), tardySeg: mins(cut(d)) });
  if (!mailShared() && r && r.y === seg.y && r.m === seg.m) {   // a monthly report dropped on the page
    for (const x of r.att.filter(x => x.shown && x.vals)) { const pid = pidFor(x.id, x.name), d = dnFit(x.vals, ND); put(keyOf(pid, x.id, x.name), { pid, who: { id: x.id, name: x.name, brand: normSpace(x.brand), team: normSpace(x.team) }, days: cut(d), byDay: byDay(d), ...tm(d), inDed: false }); }
    for (const x of r.ded) {
      const pid = pidFor(x.id, x.name), key = keyOf(pid, x.id, x.name), cur = out.get(key) || { pid, who: { id: x.id, name: x.name, brand: normSpace(x.brand), team: normSpace(x.team) }, days: null, byDay: false };
      put(key, { ...cur, sch: cut(x.sched), act: cut(x.act), inDed: true });
    }
  } else if (!mailShared() && state.model && state.y === seg.y && state.m === seg.m) {   // the month built on this page
    const A = state.ctx && state.ctx.attendance;
    for (const x of state.model) {
      if (!x.shown) continue;
      const pid = x.p._id, at = A ? A.get(pid) : null;
      // the month's Tardy as the month's build counts it (Att.counts: the day cells' minutes, else the sheet's Tardy column)
      put(keyOf(pid), { pid, who: { id: idText(x.p.nid), name: x.exp, brand: normSpace(x.p.brand), team: normSpace(x.p.team) }, days: at ? cut(at.days) : null, byDay: at ? byDay(at.days) : false, tardyTot: at ? Att.counts(at.days, at.tardyFile).tardyMin : null, ...(at ? tm(at.days) : {}), sch: cut(x.sch), act: cut(x.actX || x.act), inDed: !!x.inDed });
    }
  } else if (monthData(k)) {   // the shared history
    const pidOf = new Map([...rowsByPid(k)].map(([pid, x]) => [x, pid])), F = monthLocked(k) ? dedFixOf(k) : null;
    for (const x0 of liveRows(k)) {
      const pid = pidOf.get(x0) || '', fx = F && pid ? F.get(pid) : null, x = fx ? withEdits(x0, fx, ND, k) : x0, d = daysOfRow(x, ND);
      put(keyOf(pid, x.id, x.n), { pid, who: { id: idText(x.id), name: x.n, brand: normSpace(x.brand), team: normSpace(x.team) }, days: cut(d), byDay: byDay(d), tardyTot: x.tardy, ...tm(d), sch: cut(dnMinutes(x.ds)), act: cut(dnMinutes(x.da)), inDed: inDed(x) && x.ded != null });
    }
  } else return null;
  return out;
}
// ---------------------------------------------------------------- the month's own days: the box, then the corrections
/** the box's record for a month's first days: dednext/<month>, or the one the 13th-to-12th version kept under the month before */
function dnDoc(k) { const a = state.dedNext[k]; if (a && a.dm === k) return a; const b = state.dedNext[dedPrevKey(k)]; return b && !b.dm ? b : null; }
/** { att, sch, act: Map pid -> [n] (days 1 to n of the month, what wins over the month in the tool), tard: Map pid -> minutes (the
    box's sheets' Tardy for those days), dropped: Set of the people whose days were dropped here, notes, src, tail: the month before's
    days of the period from the same box (dedTailData), v: the box's version (2 since 15 December 2026; 0 with no box) } */
function dedHeadData(P) {
  const H = P.head, n = H.n, att = new Map(), sch = new Map(), act = new Map(), notes = new Map(), src = { att: false, ded: false, drop: false, corr: false };
  const D = dnDoc(H.k), E = monthLocked(H.k) ? dedFixOf(H.k) : (watchAttEdits(H.k), attEditsOf(H.k));
  const tard = new Map(Object.entries((D && D.tard) || {}).filter(([, v]) => +v > 0).map(([pid, v]) => [pid, +v]));
  const dropped = new Set(Object.entries((D && D.att) || {}).filter(([, v]) => Array.isArray(v) && v.some(x => x != null)).map(([pid]) => pid));
  if (D) {
    for (const [pid, v] of Object.entries(D.att || {})) { const w = dnFit(v, n); if (w.some(x => x != null)) { att.set(pid, w); src.att = src.drop = true; } }
    for (const [pid, v] of Object.entries(D.sch || {})) {
      const s = dnFit(v, n), a = dnFit((D.act || {})[pid], n) || Array(n).fill(null), X = E ? excOfEdits(E.get(pid), H.m) : null;   // an exception's minutes count as worked
      sch.set(pid, s); act.set(pid, s.map((x, i) => (x != null ? (X ? excAct(x, a[i], X.exc[i]) : a[i]) : null))); src.ded = src.drop = true;
    }
  }
  if (E) for (const [pid, ed] of E) {
    if (!ed || !ed.days) continue;
    const cur = att.get(pid) || Array(n).fill(null); let any = false;
    for (const [d, e] of Object.entries(ed.days)) { const i = +d - 1; if (i >= 0 && i < n && e) { cur[i] = editedDay(cur[i], e); any = true; } }
    if (any) { att.set(pid, cur); src.att = src.corr = true; }
    const note = dnExcNote(E, pid, H.m, d => d <= n); if (note) notes.set(pid, note);
  }
  return { att, sch, act, tard, dropped, notes, src, tail: dedTailData(P, D), v: D ? +D.v || 1 : 0 };
}
/** the month before's days of the period (13–30 Nov in December's) from the files dropped in the box, the corrections for those days on
    top (the deduction's own once that month is final): { att, sch, act: Map pid -> [tail.n], tard: Map pid -> the late minutes on those
    days, tcol: Map pid -> a sheet's whole-month Tardy column (its late minutes not on its day cells), dropped: Set } or null */
function dedTailData(P, D) {
  const T = P.tail, B = D && D.tail; if (!T || !B || B.k !== T.k || +B.from !== T.from) return null;
  const n = T.n, E = monthLocked(T.k) ? dedFixOf(T.k) : (watchAttEdits(T.k), attEditsOf(T.k));
  const att = new Map(), sch = new Map(), act = new Map(), dropped = new Set();
  for (const [pid, v] of Object.entries(B.att || {})) {
    const w = dnFit(v, n); if (!w || !w.some(x => x != null)) continue;
    const ed = E && E.get(pid);
    if (ed && ed.days) for (const [d, e] of Object.entries(ed.days)) { const i = +d - T.from; if (i >= 0 && i < n && e) w[i] = editedDay(w[i], e); }
    att.set(pid, w); dropped.add(pid);
  }
  for (const [pid, v] of Object.entries(B.sch || {})) {
    const s = dnFit(v, n), a = dnFit((B.act || {})[pid], n) || Array(n).fill(null), X = E ? excOfEdits(E.get(pid), T.m) : null;   // an exception's minutes count as worked
    if (!s || !s.some(x => x != null)) continue;
    sch.set(pid, s); act.set(pid, s.map((x, i) => (x != null ? (X ? excAct(x, a[i], X.exc[T.from - 1 + i]) : a[i]) : null)));
  }
  const num = o => new Map(Object.entries(o || {}).filter(([, v]) => v != null && Number.isFinite(+v)).map(([pid, v]) => [pid, +v]));
  return { att, sch, act, tard: num(B.tard), tcol: num(B.tcol), dropped };
}
// ---------------------------------------------------------------- the teams with no attendance sheet (Settings: MG and WF by default)
/** a team whose days in the deduction follow the rule: Attend Sunday to Thursday, OFF Friday and Saturday (15 December 2026, as the WFM
    team set it for MG, every month), the corrections made for its people on top */
const dedRuleTeam = w => (state.settings.dedRuleTeams || []).includes(normSpace(w && w.team));
const DED_OFF = [5, 6];   // Friday and Saturday
/** one part of the period's days by the rule, with the corrections for those days on top (the month's own, or the deduction's own
    once that month is final) */
function dedRuleDays(s, pid) {
  const E = s.head ? (monthLocked(s.k) ? dedFixOf(s.k) : attEditsOf(s.k)) : dedEditsOf(s.k), ed = E && pid ? E.get(pid) : null;
  return Array.from({ length: s.n }, (_, i) => { const d = s.from + i, v = DED_OFF.includes(new Date(Date.UTC(s.y, s.m - 1, d)).getUTCDay()) ? 'OFF' : 'Attend', e = ed && ed.days ? ed.days[d] : null; return e ? editedDay(v, e) : v; });
}
// ---------------------------------------------------------------- everyone over the period
/** [{ key, pid, who, days: [P.n], sch, act, inDed, notes: { att: [], ded: [] }, noMin: [month] }], with the period's sources */
function dedPeriodPeople(P) {
  const parts = P.segs.map(s => ({ s, M: dedSegPeople(s) })), H = dedHeadData(P), keys = new Map();
  for (const { M } of parts) if (M) for (const [key, x] of M) keys.set(key, { pid: x.pid, who: x.who });   // the latest month's brand and team
  for (const pid of new Set([...H.att.keys(), ...H.sch.keys(), ...(H.tail ? [...H.tail.att.keys(), ...H.tail.sch.keys()] : [])])) {   // someone with days only in the box (a joiner): from the roster
    const key = 'p:' + pid; if (keys.has(key)) continue;
    const p = effP(pid); if (!p || isLegend(p.name) || (state.roster.find(q => q._id === pid) || {}).out) continue;
    keys.set(key, { pid, who: { id: idText(p.nid), name: p.name, brand: normSpace(p.brand), team: normSpace(p.team) } });
  }
  const set = state.settings;   // the rule's teams: everyone of the deduction's brands in them, sheet or not
  for (const p of rosterRows()) {
    if (p.status === 'Inactive' || p.out || !dedRuleTeam(p) || !set.dedBrands.includes(normSpace(p.brand)) || isLegend(p.name)) continue;
    const key = 'p:' + p._id; if (!keys.has(key)) keys.set(key, { pid: p._id, who: { id: idText(p.nid), name: p.name, brand: normSpace(p.brand), team: normSpace(p.team) } });
  }
  const out = [];
  for (const [key, base] of keys) {
    const days = [], sch = [], act = [], notes = { att: [], ded: [] }, noMin = []; let inDed = false, tardy = 0;
    for (const { s, M } of parts) {
      const x = M ? M.get(key) : null, pid = base.pid, nul = () => Array(s.n).fill(null);
      let d = x && x.days ? x.days.slice() : nul(), sc = x && x.sch ? x.sch.slice() : nul(), ac = x && x.act ? x.act.slice() : nul();
      const BT = !s.head && pid && H.tail ? H.tail : null, inBox = s.head ? !!pid && (H.att.has(pid) || H.sch.has(pid)) : !!BT && (BT.att.has(pid) || BT.sch.has(pid));
      if (inBox) {   // the days dropped in the box win over the month in the tool (their corrections on top)
        const B = s.head ? H : BT, o = B.att.get(pid), os = B.sch.get(pid), oa = B.act.get(pid);
        if (o) d = d.map((v, i) => (o[i] != null ? o[i] : v));
        if (os) { sc = sc.map((v, i) => (os[i] != null ? os[i] : v)); ac = ac.map((v, i) => (os[i] != null ? (oa[i] != null ? oa[i] : v) : v)); inDed = true; }   // the scope is checked after; a day the dropped Timeline does not reach keeps the tool's Actual, if any
      }
      if (s.head && pid) { if (H.notes.get(pid)) notes.ded.push(H.notes.get(pid)); }
      else if (pid && (x || inBox)) { const nt = dnExcNote(dedEditsOf(s.k), pid, s.m, dd => dd >= s.from && dd <= s.to); if (nt) notes.ded.push(nt); }
      if (x && x.inDed) inDed = true;
      if (dedRuleTeam(base.who)) { d = dedRuleDays(s, pid); tardy += d.reduce((t, v) => t + (typeof v === 'number' ? v : 0), 0); }   // the rule's days (late minutes only from a correction)
      else tardy += dedSegTardy(s, x, pid, H, notes);
      const boxMin = s.head ? !!pid && H.sch.has(pid) : !!BT && BT.sch.has(pid);
      if (x && x.inDed && !boxMin && !(x.sch && x.sch.some(v => v != null))) noMin.push(MON[s.m - 1]);
      days.push(...d); sch.push(...sc); act.push(...ac);
    }
    if (dedRuleTeam(base.who)) notes.att.unshift(`${base.who.team}: no attendance sheet, so Attend Sunday to Thursday and OFF Friday and Saturday (Settings), with the corrections on top`);
    // an inactive person with nothing over the period (no day attended, no minute signed on): not in the deduction (22 December 2026)
    const rp = base.pid ? state.roster.find(q => q._id === base.pid) : null;
    if (rp && rp.status === 'Inactive' && !days.some(v => v === 'Attend' || typeof v === 'number') && !act.some(v => typeof v === 'number' && v > 0)) continue;
    out.push({ key, pid: base.pid, who: base.who, days, sch, act, inDed, notes, noMin, tardy });
  }
  return out;
}
/** a person's Tardy over one part of the period (the month before's days, or the month's first days), as the WFM team's sheets count
    it: their Tardy column, which is the sum of the late minutes typed on the days, counted over the period's days only.
    - Dropped in the box (the person's sheets for those days): the late minutes on the period's days, worked out when the sheets were
      read (dnTardyOf); a sheet with its late minutes only in its Tardy column: that column (a whole month's, for the month before:
      less what that month's own deduction counted of its first days).
    - Else the month in the tool: the late minutes on the period's days when its Tardy is the sum of its day cells (the split is
      exact); else its Tardy total (the month before's less what its own deduction counted of its first days: its box) */
function dedSegTardy(s, x, pid, H, notes) {
  const M = MON[s.m - 1];
  const lessFirst = (col, what) => {
    const B = pid ? dnDoc(s.k) : null, before = B && B.tard && +B.tard[pid] > 0 ? +B.tard[pid] : 0, add = Math.max(0, Math.round(col - before));
    if (before) notes.att.push(`${what} ${col} min, less ${before} min of its first days counted in ${M}'s deduction: ${add} min`);
    return add;
  };
  if (s.head) {
    if (pid && (H.dropped.has(pid) || H.tard.has(pid))) return H.tard.get(pid) || 0;
  } else if (pid && H.tail && H.tail.dropped.has(pid)) {
    if (H.tail.tard.has(pid)) return Math.round(H.tail.tard.get(pid));
    if (H.tail.tcol.has(pid)) return lessFirst(H.tail.tcol.get(pid), `${M}'s Tardy column`);
    return 0;
  }
  if (!x) return 0;
  const tot = +x.tardyTot || 0, byDays = Math.round(+x.tardyDays || 0);
  if (byDays > 0 && Math.abs(byDays - tot) < 1) return Math.round(+x.tardySeg || 0);   // the day cells add up to the month's Tardy: the period's days only
  if (!(tot > 0)) return 0;
  return s.head ? Math.round(tot) : lessFirst(tot, `${M}'s Tardy column`);
}
/** a person's deduction over the period, as the workbook's Total (min): each day's Sched. - Actual (0 when Actual is 0); null with no minutes */
function dedTotal(x) {
  let tot = 0, any = false;
  (x.sch || []).forEach((sv, i) => { const av = (x.act || [])[i]; if (sv == null || av == null) return; any = true; if (av !== 0) tot += Math.max(0, sv - av); });
  return any ? Math.round(tot) : null;
}
// ---------------------------------------------------------------- the workbook's data (Writer2.dedMail) and the email's tables
/** the deduction email's workbook: { y, m, days, label, att, ded, P, people } over the period */
function dedPeriodData(P0) {
  const { y, m } = mailMonth(), P = P0 || dedPeriod(y, m), cfg = countFor(P.k), set = state.settings, L = dedPeriodPeople(P);
  const brandOk = w => set.dedBrands.includes(normSpace(w.brand)), scopeOk = w => brandOk(w) && set.dedTeams.includes(normSpace(w.team));
  const att = [], ded = [];
  for (const x of L) {
    if (brandOk(x.who) && x.days.some(v => v != null)) {
      const c = Kpi.countDays(x.days, cfg);
      att.push({ ...x.who, days: x.days, tardy: x.tardy || 0, sched: c.sched, actual: c.counted, note: x.notes.att.join(' · ') });
    }
    if (scopeOk(x.who) && x.inDed) {
      const any = x.sch.some((s, i) => s != null && x.act[i] != null), notes = [...x.notes.ded];
      if (x.noMin.length) notes.push(`No minutes by day for ${x.noMin.join(' and ')}: the month was saved before each day's minutes were kept`);
      ded.push({ ...x.who, sched: any ? x.sch : null, act: any ? x.act : null, total: null, note: notes.join(' · ').replace(/ · Exceptions: /g, '; ') });
    }
  }
  const order = w => (DEP_ORDER.indexOf(w.team) + 1 || 99), byDep = (a, b) => order(a) - order(b) || a.name.localeCompare(b.name);
  return { y: P.y, m: P.m, days: P.days, label: P.label, att: att.sort(byDep), ded: ded.sort(byDep), P, people: L };
}
/** the email's own tables over the period: { P, ded: [{ id, name, total }], abs: { rows, dates: [day keys] }, noMin: [names], legend: [names] } */
function dedPeriodMail() {
  const { y, m } = mailMonth(), P = dedPeriod(y, m), D = dedPeriodData(P), keys = P.days.map(dedDayKey);
  const ded = D.ded.map(x => ({ id: idText(x.id), name: x.name, total: dedTotal({ sch: x.sched, act: x.act }) ?? 0 })).sort((a, b) => a.name.localeCompare(b.name));
  const rows = D.people.map(x => ({ id: idText(x.who.id), name: x.who.name, brand: x.who.brand, team: x.who.team, onRoster: !!x.pid, shown: true, filled: x.days.some(v => v != null),
    days: x.days.map((v, i) => (v === 'Absent' ? keys[i] : null)).filter(Boolean) })).filter(a => a.days.length && absScopeOk(a)).sort((a, b) => a.name.localeCompare(b.name));
  const legend = [...new Set(P.segs.flatMap(s => { const M = monthData(s.k); return M ? M.rows.filter(r => isLegend(r.n)).map(r => normSpace(r.n)) : []; }))];
  // nothing missing without a word: the days someone in the deduction's scope attended with no Sched. for them (no minutes, so no
  // deduction those days), and the days of the Attendance Report filled for others but not for someone
  const set = state.settings, scopeOk = w => set.dedBrands.includes(normSpace(w.brand)) && set.dedTeams.includes(normSpace(w.team)), work = v => v === 'Attend' || typeof v === 'number';
  const noSch = new Map();
  for (const x of D.people) if (scopeOk(x.who)) x.days.forEach((v, i) => { if (work(v) && (x.sch || [])[i] == null) { if (!noSch.has(keys[i])) noSch.set(keys[i], new Set()); noSch.get(keys[i]).add(x.who.name); } });
  const real = D.att.filter(a => !dedRuleTeam(a)), filledI = keys.map((_, i) => real.some(a => a.days[i] != null));   // the rule's days (MG) are no sign that a day is in
  const gaps = real.map(a => ({ name: a.name, team: a.team, miss: keys.filter((k, i) => filledI[i] && a.days[i] == null) })).filter(g => g.miss.length).sort((a, b) => b.miss.length - a.miss.length || a.name.localeCompare(b.name));
  return { P, ded, abs: { rows, dates: [...new Set(rows.flatMap(a => a.days))].sort() }, noMin: D.ded.filter(x => /No minutes by day/.test(x.note || '')).map(x => x.name), legend, filled: D.people.some(x => x.days.some(v => v != null)),
    noSched: { days: [...noSch.keys()].sort(), people: [...new Set([...noSch.values()].flatMap(z => [...z]))].sort() }, gaps };
}
/** what the email page says about the period: what is not in yet, and what was left out (M: the email's tables, dedPeriodMail) */
function dedPeriodWarns(y, m, M = dedPeriodMail()) {
  const P = dedPeriod(y, m), H = dedHeadData(P), w = [], hm = MONTH_LONG[P.head.m - 1], today = todayIso(), last = dedDayKey(P.last);
  if (P.tail) {
    const T = dedSegPeople(P.tail), tm = MONTH_LONG[P.tail.m - 1], boxA = !!H.tail && H.tail.att.size > 0, boxS = !!H.tail && H.tail.sch.size > 0;   // the box can have those days too
    if (!T && !boxA && !boxS) w.push(`The period runs ${P.label}: ${tm} ${P.tail.y} is not in the shared history, so ${segLabel(P.tail)} are empty in the email and its workbook. Drop its sheets, Schedule and Agent Status Timeline in the box below.`);
    else if (!boxA && !(T && [...T.values()].some(x => x.days && x.days.some(v => v != null)))) w.push(`No attendance in ${tm} ${P.tail.y} yet, so ${segLabel(P.tail)} are empty.`);
  }
  const hp = dedSegPeople(P.head), hAtt = H.src.att || (hp && [...hp.values()].some(x => x.days && x.days.some(v => v != null)));
  const hMin = H.src.ded || (hp && [...hp.values()].some(x => x.sch && x.sch.some(v => v != null)));
  if (!hAtt) w.push(`The period runs ${P.label}: no attendance for ${segLabel(P.head)} yet, so those days are empty. Drop the supervisors' ${hm} sheets in the box below.`);
  if (!hMin) w.push(`No deduction minutes for ${segLabel(P.head)} yet: drop ${hm}'s Schedule and Agent Status Timeline in the box below.`);
  if (today <= last) w.push(`The period ends on ${P.last.d} ${MON[P.last.m - 1]}: what is not in yet shows empty until then.`);
  if (M.noMin.length) w.push(`No minutes by day for ${plural(M.noMin.length, 'person', 'people')} in a month of the period (saved before each day's minutes were kept): their deduction counts only the days with minutes (${M.noMin.slice(0, 6).join(', ')}${M.noMin.length > 6 ? ' and more' : ''}).`);
  if (M.legend.length) w.push(`Left out, not people: ${M.legend.slice(0, 10).map(n => `"${n}"`).join(', ')} (day codes or headings from an attendance sheet). Remove them from the roster in People.`);
  const NS = M.noSched, st = state.settings, scope = `${(st.dedBrands || []).join(', ')} · ${(st.dedTeams || []).join(', ')}`;
  if (NS && NS.days.length) w.push(`No Sched. on days attended: ${dnRanges(NS.days)}, for ${plural(NS.people.length, 'person', 'people')} in ${scope} (${NS.people.slice(0, 5).join(', ')}${NS.people.length > 5 ? ` and ${NS.people.length - 5} more` : ''}), so the Monthly Deduction has no minutes those days. Drop a Schedule (Activities) and an Agent Status Timeline that cover them in the box below.`);
  if (M.gaps && M.gaps.length) w.push(`Days of ${P.label} not filled for ${plural(M.gaps.length, 'person', 'people')} though filled for others: ${M.gaps.slice(0, 5).map(g => `${g.name}${g.team ? ` (${g.team})` : ''} ${dnRanges(g.miss)}`).join('; ')}${M.gaps.length > 5 ? ` and ${M.gaps.length - 5} more` : ''}. Drop their sheets in the box below.`);
  return w;
}
// ---------------------------------------------------------------- the box on the email page: the period and the month's first days
let dnWatching = false;
function watchDedNext() {
  if (dnWatching || !state.db) return; dnWatching = true;
  const take = sn => { const o = {}; sn.docs.forEach(d => { const x = d.data(); if (x && x.k) o[x.k] = x; }); state.dedNext = o; if (dnShown()) renderEmail(); };
  try {
    const c = state.db.collection('dednext');
    if (typeof c.onSnapshot === 'function') c.onSnapshot(take, () => { dnWatching = false; });
    else c.get().then(take, () => { dnWatching = false; });
  } catch (e) { dnWatching = false; }
}
const dnShown = () => state.mailKind === 'ded' && !$('v-email').hidden;
const dnCan = () => canWfmMail() && !viewing() && !!state.db;
function renderDedNext() {
  const el = $('dnCard'); if (!el) return;
  const show = state.mailKind === 'ded'; el.hidden = !show; if (!show) return;
  watchDedNext();
  const { y, m } = mailMonth(), P = dedPeriod(y, m), H = dedHeadData(P), D = dnDoc(P.head.k), NM = MONTH_LONG[P.head.m - 1], set = state.settings;
  const hp = dedSegPeople(P.head), hpAtt = !!hp && [...hp.values()].some(x => x.days && x.days.some(v => v != null)), hpMin = !!hp && [...hp.values()].some(x => x.sch && x.sch.some(v => v != null));
  const files = D && D.files ? D.files : [], kinds = t => files.filter(f => f.kind === t).length;
  const li = (ok, b, t) => `<li class="${ok ? 'ok' : 'warn'}"><span class="dnmark" aria-hidden="true"><svg width="12" height="12"><use href="#i-${ok ? 'check' : 'dash'}"/></svg></span><b>${esc(b)}</b> <span>${esc(t)}</span></li>`;   // the space: read as two parts
  let tailLi = '';
  if (P.tail) {
    const T = dedSegPeople(P.tail), TM = MONTH_LONG[P.tail.m - 1], src = mailShared() || !(state.wb && state.wb.report && state.wb.report.m === P.tail.m) ? ' in the tool' : ` (${state.wb.name})`;
    const BT = H.tail, nA = BT ? BT.att.size : 0, nS = BT ? BT.sch.size : 0, fin = monthLocked(P.tail.k) ? `; ${TM} is final, so corrections for these days count for the deduction only` : '';
    const drop = [nA ? `${plural(nA, 'person', 'people')}'s attendance` : '', nS ? `${plural(nS, 'person', 'people')}'s minutes` : ''].filter(Boolean).join(' and ');
    const tHas = !!T && [...T.values()].some(x => (x.days && x.days.some(v => v != null)) || (x.sch && x.sch.some(v => v != null)));
    tailLi = li(!!T || !!(nA || nS), segLabel(P.tail), drop ? `From the files dropped here (${drop})${tHas ? `; ${TM}${src} for the rest` : ''}${fin}` : T ? `From ${TM}${src}${fin}` : `${TM} ${P.tail.y} is not in the shared history: drop its sheets, Schedule and Agent Status Timeline below`);
  }
  const attTxt = H.src.drop && D && Object.keys(D.att || {}).length ? `${plural(Object.keys(D.att).length, 'person', 'people')} from ${plural(kinds('attendance'), 'sheet')} dropped here${hpAtt ? `; ${NM} in the tool for the rest` : ''}`
    : hpAtt ? `From ${NM} in the tool` : H.src.corr ? 'From the corrections made for those days' : `Not in yet: drop the supervisors' ${NM} attendance sheets below`;
  const dedTxt = D && Object.keys(D.sch || {}).length ? `${plural(Object.keys(D.sch).length, 'person', 'people')} from the Schedule and Agent Status Timeline dropped here`
    : hpMin ? `From ${NM} in the tool` : `Not in yet: drop ${NM}'s Schedule and Agent Status Timeline (to the ${ordinal(P.head.n)}) below`;
  const un = D && D.unmatched && D.unmatched.length ? `<p class="hint">Not found in the roster: ${esc(D.unmatched.slice(0, 12).join(', '))}${D.unmatched.length > 12 ? ` and ${D.unmatched.length - 12} more` : ''}.</p>` : '';
  el.innerHTML = `<h2 id="dnH">The period: ${esc(P.label)}</h2>
    <p class="hint">${esc(MONTH_LONG[m - 1])}'s email and its workbook run <b>${esc(P.label)}</b> (Settings › Deduction period: from the ${esc(ordinal(dedDaysSet().F))} of the month before to the ${esc(ordinal(dedDaysSet().T))}). The workbook's Attendance Report has ${esc(set.dedBrands.join(', ') || 'no brand')}, every team; its Monthly Deduction ${esc(set.dedBrands.join(', ') || '–')} · ${esc(set.dedTeams.join(', ') || '–')}.</p>
    <ul class="dnlist">${tailLi}${li(hpAtt || H.src.att, `${segLabel(P.head)} · attendance`, attTxt)}${li(hpMin || H.src.ded, `${segLabel(P.head)} · deduction minutes`, dedTxt)}</ul>
    ${dnCan() ? `<div class="drop small" data-ddrop role="button" tabindex="0" aria-describedby="dnHelp"${state.dnBusy ? ' aria-busy="true"' : ''}>
      <strong>${state.dnBusy ? 'Reading…' : `Drop ${esc(NM)}'s sheets`}</strong><span id="dnHelp">The supervisors' attendance sheets (Excel), and for the minutes the Schedule and the Agent Status Timeline. Every day of ${esc(P.label)} they have is read.</span></div>` : ''}
    ${D && files.length ? `<p class="hint dnfiles">${esc(files.map(f => f.name).join(', '))} · ${esc(D.by || '')}${D.at ? `, ${esc(fmtWhen(D.at))}` : ''}</p>${un}${dnCan() ? '<button type="button" class="linkbtn" data-dnclear>Clear what was dropped here</button>' : ''}` : ''}
    ${D && files.length && !(+D.v >= 2) ? '<p class="hint warnline">Dropped before 15 December: drop the files again, so the month before\'s days are read from them too and Tardy counts only the period\'s days.</p>' : ''}
    ${state.dnMsg ? `<p class="hint dnmsg" role="status">${esc(state.dnMsg)}</p>` : ''}`;
}
/** a day of the period as dropped here, for the corrections boxes (Now: the WFM team's, and the supervisors' after the review): the
    dropped day with its correction; undefined when nothing was dropped for it. The month before's days dropped here count too
    (checkup of 16 December 2026): they win over the month in the tool in the deduction (dedPeriodPeople), so a box that read that
    month instead took a correction the deduction still needs for one already made, and hid it. P: the period (the email page's
    month's when not given; the supervisors' box gives its review's) */
function dnNow(pid, k, day, P0) {
  if (!pid) return undefined;
  const P = P0 || (({ y, m }) => dedPeriod(y, m))(mailMonth());
  if (k === P.head.k && day <= P.head.n) {
    const D = dnDoc(k), v = D && D.att && D.att[pid] ? D.att[pid][day - 1] : null; if (v == null) return undefined;
    const E = attEditsOf(k), e = E && E.get(pid) && E.get(pid).days ? E.get(pid).days[day] : null;
    return e ? editedDay(v, e) : v;
  }
  const T = P.tail; if (!T || k !== T.k || day < T.from || day > T.to) return undefined;
  const D = dnDoc(P.head.k), B = D && D.tail; if (!B || B.k !== T.k || +B.from !== T.from) return undefined;   // as dedTailData reads it
  const w = dnFit((B.att || {})[pid], T.n), v = w ? w[day - T.from] : null; if (v == null) return undefined;
  const E = monthLocked(k) ? dedFixOf(k) : (watchAttEdits(k), attEditsOf(k)), e = E && E.get(pid) && E.get(pid).days ? E.get(pid).days[day] : null;
  return e ? editedDay(v, e) : v;   // its correction: the month's own, or the deduction's own once that month is final
}
/** a person's Tardy from the sheets dropped in the box, for each part of the period: ah, at = the person in the attendance merge of
    the month and of the month before (Att.merge: days, dayTardy, tardyCol, srcs). A sheet's Tardy column is the sum of the late
    minutes typed on its day cells (=SUM over its days): when they add up, each part counts the late minutes on its own days of the
    period, wherever a sheet starts and ends (a sheet of the whole period is split at the month, a month's tab at the period's first
    day). A sheet with its late minutes only in its Tardy column: that column (a sheet of the whole period once, with the month's
    days; a whole month's tab of the month before as tcol, less what that month's own deduction counted of its first days)
    -> { head, tail, tcol } (null: nothing for that part) */
function dnTardyOf(ah, at, n, Tl) {
  const sum = (d, a, b) => (d || []).slice(a, b).reduce((t, v) => t + (typeof v === 'number' ? v : 0), 0), r = { head: null, tail: null, tcol: null };
  const adds = a => a.tardyCol == null || Math.abs((a.dayTardy || 0) - a.tardyCol) < 1;   // no Tardy column, or it is the day cells' sum
  if (ah && at && Tl && ah.tardyCol != null && at.tardyCol != null && (ah.srcs || []).some(x => (at.srcs || []).includes(x))) {   // one sheet over both months
    const col = Math.max(ah.tardyCol, at.tardyCol);
    if (Math.abs((ah.dayTardy || 0) + (at.dayTardy || 0) - col) < 1) { r.head = sum(ah.days, 0, n); r.tail = sum(at.days, Tl.from - 1, Tl.to); }
    else { r.head = col; r.tail = 0; }   // its late minutes only in its Tardy column: the period's, counted once
    return r;
  }
  if (ah) r.head = adds(ah) ? sum(ah.days, 0, n) : ah.tardyCol;
  if (at && Tl) { if (adds(at)) r.tail = sum(at.days, Tl.from - 1, Tl.to); else r.tcol = at.tardyCol; }
  return r;
}
/** the days (2026-11-13) an export has anything on, and its span in words (" (it runs 1 Nov – 13 Nov)") */
const dnDay = t => { const d = new Date(t); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`; };
const dnTlDays = dets => new Set(dets.flatMap(d => (d.data.segs || []).map(x => dnDay(x.s))));
function dnSpan(dets) {
  let a = Infinity, z = -Infinity; for (const d of dets) for (const x of d.data.segs || []) { if (x.s < a) a = x.s; if (x.s > z) z = x.s; }
  if (!Number.isFinite(a)) return '';
  const lab = t => { const d = new Date(t); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]}`; };
  return ` (it runs ${lab(a)} – ${lab(z)})`;
}
/** several exports of one kind dropped (a Schedule of each half of the period): as one, each day from the newest file that has it,
    so two halves join (a shift over midnight too) and a file dropped again or corrected never counts twice */
function dnMerge(list) {
  if (list.length < 2) return list;
  const newest = new Map(); list.forEach((d, i) => { for (const x of d.data.segs || []) newest.set(dnDay(x.s), i); });
  const segs = []; list.forEach((d, i) => { for (const x of d.data.segs || []) if (newest.get(dnDay(x.s)) === i) segs.push(x); });
  const z = list[list.length - 1];
  return [{ ...z, data: { ...z.data, segs, agents: [...new Set(segs.map(x => x.name))] } }];
}
/** days as runs: "15–30 Nov, 1–5 Dec" (a run over two months: "28 Nov – 3 Dec") */
function dnRanges(keys) {
  const L = [...new Set(keys)].sort(), runs = [];
  const next = k => { const d = new Date(k + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
  for (const k of L) { const r = runs[runs.length - 1]; if (r && next(r[1]) === k) r[1] = k; else runs.push([k, k]); }
  const part = k => ({ m: +k.slice(5, 7), d: +k.slice(8, 10) });
  return runs.map(([a, z]) => { const A = part(a), Z = part(z); return a === z ? `${A.d} ${MON[A.m - 1]}` : A.m === Z.m ? `${A.d}–${Z.d} ${MON[A.m - 1]}` : `${A.d} ${MON[A.m - 1]} – ${Z.d} ${MON[Z.m - 1]}`; }).join(', ');
}
/** the dropped files: the supervisors' sheets give every day of the period they have (merged as Import merges a month's sheets), the
    Schedule and the Agent Status Timeline their minutes (both are needed: Actual is what was signed on inside the schedule) */
async function dnRead(files) {
  if (!files.length || state.dnBusy || !dnCan()) return;
  const { y, m } = mailMonth(), P = dedPeriod(y, m), Hd = P.head, n = Hd.n, NM = MONTH_LONG[Hd.m - 1];
  state.dnBusy = true; state.dnMsg = ''; renderDedNext();
  try {
    const gen = state.dnGen.k === Hd.k ? state.dnGen : (state.dnGen = { k: Hd.k, sch: [], tl: [] }), att = [], took = [], bad = [];
    for (const f of files) {
      let dets = null; try { dets = await parse(f.name, await f.arrayBuffer()); } catch (e) { dets = null; }
      const of = kind => (dets || []).filter(d => d.kind === kind && d.data), a = of('attendance'), s = of('schedule'), t = of('timeline');
      if (!a.length && !s.length && !t.length) { bad.push(f.name); continue; }
      a.forEach(d => att.push({ ...d, file: f.name })); if (s.length) gen.sch = [...gen.sch, ...s]; if (t.length) gen.tl = [...gen.tl, ...t];   // several exports: each day from the newest (dnMerge)
      took.push({ name: f.name, kind: a.length ? 'attendance' : s.length ? 'schedule' : 'timeline' });
    }
    // every day of the period the files have: the month's first days and the month before's (a sheet of the whole period, each
    // month's tab, the Schedule and the Agent Status Timeline over both months); what was dropped before stays for the days not in these
    const prev = dnDoc(Hd.k) || {}, Tl = P.tail, pt = Tl && prev.tail && prev.tail.k === Tl.k && +prev.tail.from === Tl.from ? prev.tail : null;
    const out = { k: Hd.k, dm: Hd.k, v: 2, at: new Date().toISOString(), by: whoNow(), files: [...(prev.files || []).filter(f => !took.some(x => x.name === f.name)), ...took],
      att: { ...(prev.att || {}) }, tard: { ...(prev.tard || {}) }, sch: { ...(prev.sch || {}) }, act: { ...(prev.act || {}) }, unmatched: [...(prev.unmatched || [])],
      ...(Tl ? { tail: { k: Tl.k, from: Tl.from, to: Tl.to, att: { ...((pt && pt.att) || {}) }, tard: { ...((pt && pt.tard) || {}) }, tcol: { ...((pt && pt.tcol) || {}) }, sch: { ...((pt && pt.sch) || {}), }, act: { ...((pt && pt.act) || {}) } } } : {}) };
    const said = [], done = [];   // what went wrong stays on the box; what was read is said once
    const keep = (o, pid, v, len) => { const old = dnFit(o[pid], len) || Array(len).fill(null); o[pid] = v.map((x, i) => (x != null ? x : old[i])); };
    if (att.length) {
      const R = Att.merge(att, rosterRows(), { y: Hd.y, m: Hd.m, links: state.attLinks }), RT = Tl ? Att.merge(att, rosterRows(), { y: Tl.y, m: Tl.m, links: state.attLinks }) : null;
      let people = 0, tpeople = 0;
      for (const [pid, a] of R.byPerson) { const v = dnFit(a.days, n); if (!v.some(x => x != null)) continue; keep(out.att, pid, v, n); people++; }
      if (RT) for (const [pid, a] of RT.byPerson) { const v = dnFit(a.days.slice(Tl.from - 1, Tl.to), Tl.n); if (!v.some(x => x != null)) continue; keep(out.tail.att, pid, v, Tl.n); tpeople++; }
      // each part's Tardy from the sheets: the late minutes on the period's days (dnTardyOf)
      for (const pid of new Set([...R.byPerson.keys(), ...(RT ? RT.byPerson.keys() : [])])) {
        const T = dnTardyOf(R.byPerson.get(pid), RT ? RT.byPerson.get(pid) : null, n, Tl);
        if (T.head != null) out.tard[pid] = T.head;
        if (Tl && (T.tail != null || T.tcol != null)) { delete out.tail.tard[pid]; delete out.tail.tcol[pid]; if (T.tail != null) out.tail.tard[pid] = T.tail; else out.tail.tcol[pid] = T.tcol; }
      }
      const un = [...R.unmatched, ...(RT ? RT.unmatched : [])];
      out.unmatched = [...new Set([...out.unmatched, ...un.map(u => normSpace(u.name || u.idRaw)).filter(x => x && !isLegend(x))])].slice(0, 200);
      if (tpeople) done.push(`${segLabel(Tl)} for ${plural(tpeople, 'person', 'people')}`);
      if (people) done.push(`${segLabel(Hd)} for ${plural(people, 'person', 'people')}`);
      if (!people && !tpeople) said.push(`No days of ${P.label} in the sheets (${[...R.files, ...(RT ? RT.files : [])].map(f => f.reason).filter(Boolean)[0] || 'no dates'})`);
    }
    if (gen.sch.length && gen.tl.length) {
      // each day's Sched. and Actual over the period: a day the Schedule has (anyone's shift) takes what it says; the others keep
      // what was dropped before
      const SCH = dnMerge(gen.sch), TL = dnMerge(gen.tl);
      const covered = new Set(), parts = P.segs.map(sg => ({ sg, D: Core.computeDaily(SCH, TL, sg.y, sg.m) })), who = new Set(), tlDays = dnTlDays(TL);
      for (const { sg, D } of parts) for (const [, x] of D.sched) x.days.forEach((v, i) => { if (v != null && i + 1 >= sg.from && i + 1 <= sg.to) covered.add(dedDayKey({ y: sg.y, m: sg.m, d: i + 1 })); });
      for (const { sg, D } of parts) {
        // a day the Timeline does not reach has no Actual (not 0: nobody's sign-ons are in it), so no Diff that day
        const dst = sg.head ? out : out.tail, key = i => dedDayKey({ y: sg.y, m: sg.m, d: sg.from + i }), cov = Array.from({ length: sg.n }, (_, i) => covered.has(key(i))), tlc = Array.from({ length: sg.n }, (_, i) => tlDays.has(key(i)));
        for (const p of rosterRows()) {
          const ek = normName(normSpace(p.sys) ? p.sys : p.name), sd = D.sched.get(ek), t = D.actual.get(ek); if (!sd) continue;
          const sv = dnFit(sd.days.slice(sg.from - 1, sg.to), sg.n), av = t ? dnFit(t.days.slice(sg.from - 1, sg.to), sg.n) : Array(sg.n).fill(null);
          if (!sv.some(x => x != null)) continue;
          const os = dnFit(dst.sch[p._id], sg.n) || Array(sg.n).fill(null), oa = dnFit(dst.act[p._id], sg.n) || Array(sg.n).fill(null);
          dst.sch[p._id] = sv.map((x, i) => (cov[i] ? x : os[i])); dst.act[p._id] = av.map((x, i) => (cov[i] ? (tlc[i] ? x : null) : oa[i])); who.add(p._id);
        }
      }
      done.push(`the minutes of ${plural(who.size, 'person', 'people')}`);
      // the days of the period the exports do not reach, said on the box until they are dropped again
      const keys = P.days.map(dedDayKey), noS = keys.filter(k => !covered.has(k)), noT = keys.filter(k => !tlDays.has(k));
      // (the days not in them keep the minutes the month in the tool has, if any: the page's warnings say which days still have none)
      if (noS.length) said.push(`The Schedule dropped${dnSpan(SCH)} has no shifts on ${dnRanges(noS)}: those days keep what the tool has, if anything (export the Schedule, Activities, for ${P.labelY} to have them all)`);
      if (noT.length) said.push(`The Agent Status Timeline dropped${dnSpan(TL)} has nothing on ${dnRanges(noT)}: those days have no Actual (and no Diff) unless the tool has them (export it for ${P.labelY} to have them all)`);
    } else if (gen.sch.length || gen.tl.length) said.push(`The ${gen.sch.length ? 'Schedule' : 'Agent Status Timeline'} is in: drop the ${gen.sch.length ? 'Agent Status Timeline' : 'Schedule'} too for the minutes`);
    if (bad.length) said.push(`${bad.join(', ')}: not an attendance sheet, a Schedule or an Agent Status Timeline, so not read`);
    if (took.length) {
      state.dedNext = { ...state.dedNext, [Hd.k]: out };
      await queueWrite('dednext/' + Hd.k, () => state.db.doc('dednext/' + Hd.k).set(out)).catch(e => { said.push(`Not saved (${(e && e.code) || 'error'})`); });
    }
    state.dnMsg = said.length ? said.join('. ') + '.' : '';
    if (done.length) toast(`Read ${plural(took.length, 'file')}: ${done.join(', ')}.`);
  } finally { state.dnBusy = false; renderEmail(); }
}
function dnClear() {
  if (!dnCan()) return;
  const { y, m } = mailMonth(), P = dedPeriod(y, m), prev = dnDoc(P.head.k); if (!prev) return;
  const id = prev.k, o = { ...state.dedNext }; delete o[id]; state.dedNext = o; state.dnMsg = ''; state.dnGen = { k: '', sch: [], tl: [] };
  queueWrite('dednext/' + id, () => state.db.doc('dednext/' + id).delete()).catch(() => {});
  renderEmail();
  undoable(`What was dropped for ${MONTH_LONG[P.head.m - 1]}'s first days is cleared.`, { undo: () => { state.dedNext = { ...state.dedNext, [id]: prev }; queueWrite('dednext/' + id, () => state.db.doc('dednext/' + id).set(prev)).catch(() => {}); renderEmail(); },
    redo: () => { const o2 = { ...state.dedNext }; delete o2[id]; state.dedNext = o2; queueWrite('dednext/' + id, () => state.db.doc('dednext/' + id).delete()).catch(() => {}); renderEmail(); }, keys: ['dednext/' + id], finalOk: true, can: () => dnCan() });
}
(() => {
  const card = $('dnCard'), pick = $('dnPicker'); if (!card || !pick) return;
  const zone = e => e.target.closest && e.target.closest('[data-ddrop]');
  card.addEventListener('click', e => { if (zone(e)) pick.click(); else if (e.target.closest('[data-dnclear]')) dnClear(); });
  card.addEventListener('keydown', e => { if (zone(e) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick.click(); } });
  pick.addEventListener('change', () => { const f = [...pick.files]; pick.value = ''; dnRead(f); });
  ['dragenter', 'dragover'].forEach(t => card.addEventListener(t, e => { const z = zone(e); if (z) { e.preventDefault(); z.classList.add('over'); } }));
  card.addEventListener('dragleave', e => { const z = zone(e); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
  card.addEventListener('drop', e => { const z = zone(e); if (!z) return; e.preventDefault(); e.stopPropagation(); z.classList.remove('over'); dnRead([...(e.dataTransfer ? e.dataTransfer.files : [])]); });
})();

Object.assign(state, { dedStage: 1 });
// ---------------------------------------------------------------- Edition 2.0: the deduction email as one card in three stages
// WFM team › 3 Deduction email (Master Document 4.3): 1 For review, with the Period coverage line (which days of the period are
// covered and what is missing, worked out from the records already there: dedPeriodWarns); 2 Corrections (the box below, Apply and
// rebuild); 3 Final, after the review deadline (the email's own day on the month-close calendar). Each stage opens the same email
// or box as before; nothing new is stored.
function dedCorrCount(P) {
  let n = 0;
  for (const sg of P.segs) { const E = dedEditsOf(sg.k); if (!E) continue; for (const body of E.values()) for (const [d, e] of Object.entries((body && body.days) || {})) if (e && e.src === 'update' && +d >= sg.from && +d <= sg.to) n++; }
  return n;
}
function renderDedStages() {
  const el = $('dedStages'); if (!el) return;
  const on = state.ws === 'wfm' && state.wfmTab === 'emails' && state.mailKind === 'ded' && !$('v-email').hidden && $('v-email').parentNode === $('wfmMail');
  if (!on) { el.hidden = true; return; }
  const mm = mailMonth(), k = ymKey(mm.y, mm.m), P = dedPeriod(mm.y, mm.m), dl = calDue(P.closeK, 'deduction'), today = todayIso();
  const fin = (calSteps(P.closeK).find(s => s.id === 'deduction') || {}), finDone = fin.st === 'done', revDone = lsGet('mc-dedstage:' + k) === 'final' || !!state.mailDone['ded-review'] || finDone;
  let W = []; try { W = dedPeriodWarns(mm.y, mm.m); } catch (e) { W = []; }
  const nC = dedCorrCount(P), cur = state.mailStage === 'final' ? 3 : state.dedStage === 2 ? 2 : 1, after = today > dl;
  const st = (i, done) => (i === cur ? ' cur' : '') + (done ? ' done' : '');
  const chip = (done, txt) => `<span class="mwchip ${done ? 'good' : ''}">${esc(done ? 'Done' : txt)}</span>`;
  el.hidden = false;
  el.innerHTML = `<h2 id="h-dedst" class="sr">The deduction email, in three stages</h2><ol class="dedst">
    <li class="${st(1, revDone)}"><button type="button" class="dsb" data-dedst="1" aria-pressed="${cur === 1}"><span class="msl" aria-hidden="true">1</span><span><b>For review</b><small>To the champions, for ${esc(P.label)}</small></span>${chip(revDone, 'Make it')}</button>
      <p class="dscov${W.length ? ' warn' : ''}"><b>Period coverage</b> · ${W.length ? `${plural(W.length, 'thing')} to check: ${esc(W[0])}${W.length > 1 ? ` (and ${W.length - 1} more, above the email)` : ''}` : `every day of ${esc(P.label)} is covered.`}</p></li>
    <li class="${st(2, false)}"><button type="button" class="dsb" data-dedst="2" aria-pressed="${cur === 2}"><span class="msl" aria-hidden="true">2</span><span><b>Corrections</b><small>${nC ? `${plural(nC, 'day')} corrected for the period` : 'None yet: paste, drop or type them'}</small></span>${chip(false, nC ? `${nC}` : 'Open')}</button></li>
    <li class="${st(3, finDone)}"><button type="button" class="dsb" data-dedst="3" aria-pressed="${cur === 3}"><span class="msl" aria-hidden="true">3</span><span><b>Final</b><small>${finDone ? 'Made' : after ? `The review deadline (${esc(fmtDue(dl))}) has passed` : `Opens after the review deadline, ${esc(fmtDue(dl))}`}</small></span>${chip(finDone, after ? 'Make it' : 'Later')}</button></li></ol>`;
}
$('dedStages').addEventListener('click', e => {
  const b = e.target.closest('[data-dedst]'); if (!b) return;
  const i = +b.dataset.dedst, mm = mailMonth(), k = ymKey(mm.y, mm.m);
  if (i === 2) { state.dedStage = 2; renderDedStages(); const box = $('wfmUpd'); if (box && !box.hidden) { box.scrollIntoView({ block: 'start' }); const ta = box.querySelector('[data-updtext]'); if (ta) ta.focus({ preventScroll: true }); } return; }
  state.dedStage = i; state.mailStage = i === 3 ? 'final' : 'review'; lsSet('mc-dedstage:' + k, state.mailStage); lastMailHtml = ''; renderEmail(); renderSteps();
  const f = $('dedStages').querySelector(`[data-dedst="${i}"]`); if (f) f.focus();
});
