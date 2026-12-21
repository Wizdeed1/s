// ================================================================ SHARED PIECES: supervisors, incentive rules, live scores,
// attendance from Genesys, freshness, email drafts, the Outlook .msg reader
Object.assign(state, { quality: {}, qualityVer: 0, kfig: {}, khand: {}, ksrc: {}, kxVer: 0, attEditsBy: {}, attEditsVer: 0, fresh: {}, contacts: null, spvCard: null, cycles: {}, cycleDone: {}, sigs: new Map(), sigVer: 0 });

// ---------------------------------------------------------------- supervisors: each person's Supervisor is another person in the roster
function supName(pid) { const p = state.roster.find(x => x._id === pid); return p ? gname(effP(p._id) || p) || p.name : ''; }
function supOfP(p) { return p && p.spv ? state.roster.find(x => x._id === p.spv) || null : null; }
function teamOf(spvPid) { return rosterRows().filter(p => p.spv === spvPid); }
/** everyone under a supervisor on the roster's Supervisor column: the people they lead, the people those lead, and so on. A manager
    over supervisors sees and handles the whole department under them (Team Performance averages it the same way, teamUnder); their
    own to-dos (Finish my team, the one-to-ones due, the reminders) stay with the people they lead themselves (teamOf) */
function teamAll(spvPid) { if (!spvPid) return []; const ids = new Set(teamUnder(spvPid)); return rosterRows().filter(p => ids.has(p._id)); }
/** a roster person (or their id) is under this supervisor: led by them, or by someone they lead, and so on */
function isUnder(x, spvPid) {
  const p = typeof x === 'string' ? state.roster.find(q => q._id === x) : x;
  if (!p || !spvPid || p._id === spvPid) return false;
  for (let s = p.spv, seen = new Set(); s && !seen.has(s);) { if (s === spvPid) return true; seen.add(s); const q = state.roster.find(z => z._id === s); s = q ? q.spv : ''; }
  return false;
}
/** the supervisors under a manager (people under them who lead someone themselves), with how many people are under each */
const spvsUnder = pid => (pid ? supervisors().filter(s => isUnder(s.pid, pid)) : []);
/** the people who lead someone on the roster; size: the active people under them (their supervisors' teams too) */
function supervisors() {
  const lead = new Set(); for (const p of rosterRows()) if (p.spv && p.status !== 'Inactive') lead.add(p.spv);
  return [...lead].map(pid => ({ pid, name: supName(pid), size: teamAll(pid).filter(p => p.status !== 'Inactive').length })).filter(x => x.name).sort((a, b) => a.name.localeCompare(b.name));
}
let supSig = '';
/** the supervisors' names, readable before sign-in (agents pick theirs when they make an account) */
function publishSupervisors() {
  if (!state.db || !state.rosterReady || !Auth.user() || !Auth.STAFF.has(roleNow())) return;
  const list = supervisors().map(({ pid, name }) => ({ pid, name })), sig = JSON.stringify(list);
  if (sig === supSig || !list.length) return; supSig = sig;
  const path = state.db.folder ? 'meta/supervisors' : 'config/supervisors';
  queueWrite(path, () => state.db.doc(path).set({ list, at: new Date().toISOString() })).catch(() => {});
}

// ---------------------------------------------------------------- incentive: base by brand (a person's own base wins), and who is eligible
const BASES0 = { Virgin: 1000, Friendi: 500, 'Friendi Pay': 500 };
/** the bases in force for a month (the month looked at, when none is given) */
function basesNow(k) { const C = curCards(k); return { ...BASES0, ...((C && C.bases) || {}) }; }
/** a person's base for a month: their own base for the months of the rules (cards.people), their own base in the roster, the brand's */
function monthBase(p, k) { const C = curCards(k), x = p && C && C.people ? C.people[p._id] : null, b = x && Number(x.base); return b > 0 ? { base: b, x } : null; }
/** the base a person's scorecard pays on (the SPVs' and managers' cards: one number, or one per brand), or null for the brand's */
function cardPay(p, r, k) {
  const c = p ? cardOf(p, k) : r ? cardFor(r.team, k) : null, pay = c && c.pay; if (pay == null) return null;
  const v = typeof pay === 'object' ? Number(pay[normBrand((p && p.brand) || (r && r.brand))]) : Number(pay);
  return v > 0 ? { base: v, card: c } : null;
}
function baseOf(p, r, k) {
  const mb = monthBase(p, k); if (mb) return mb.base;
  const own = p && Number(p.base); if (own > 0) return own;
  const cp = cardPay(p, r, k); if (cp) return cp.base;
  const b = normBrand((p && p.brand) || (r && r.brand)), B = basesNow(k);
  return B[b] != null ? B[b] : (curCards(k) && curCards(k).base) || 1000;
}
/** where the base comes from, in words: { kind: 'month' | 'own' | 'card' | 'brand' | 'default', text } */
function baseWhy(p, r, k) {
  const mb = monthBase(p, k), R = rulesFor(k === undefined ? rulesK() : k), set = R.from ? `the rules from ${ymLabel(R.from)}` : 'the first rules';
  if (mb) return { kind: 'month', text: `this person's own base in ${set}${mb.x.src ? ` (${mb.x.src})` : ''}` };
  if (p && Number(p.base) > 0) return { kind: 'own', text: 'this person\'s own base in the roster' };
  const cp = cardPay(p, r, k); if (cp) return { kind: 'card', text: `the base of the ${cp.card.title} scorecard` };
  const b = normBrand((p && p.brand) || (r && r.brand)), B = basesNow(k);
  return B[b] != null ? { kind: 'brand', text: `the ${b} base` } : { kind: 'default', text: 'the default base' };
}
/** the eligibility barriers of the month looked at (each month has its own, with its rules) */
const ELIG = { get minFinal() { return rulesFor(rulesK()).elig.minFinal; }, get minDays() { return rulesFor(rulesK()).elig.minDays; } };
const ATTITUDE = /attitude|abuse|hr action/i;
/** the critical error types that stop the incentive in a month (its rules; none when the list is empty) */
function attitudeRe(k) { const a = countFor(k).attitude; if (!a) return null; if (a === COUNT_DEF.attitude) return ATTITUDE; try { return new RegExp(a, 'i'); } catch (e) { return ATTITUDE; } }
/** who earns the incentive, in words, from the month's rules ('final under 80%, an attitude critical error, under 5 days attended') */
function eligText(k, form) {
  const R = rulesFor(k === undefined ? rulesK() : k), E = R.elig, att = R.count.attitude ? 'an attitude critical error' : '', dw = R.count.eligDays === 'counted' ? 'counted' : 'attended', ten = E.minMonths > 0 ? E.minMonths : 0;
  if (form === 'long') return `a final % under ${pct1(E.minFinal)}, ${att ? att + ', ' : ''}${ten ? `fewer than ${E.minDays} days ${dw} or under ${ten} months in the job` : `or fewer than ${E.minDays} days ${dw}`}`;
  if (form === 'help') return `a final under ${pct1(E.minFinal)}, ${att ? att + ' ' : ''}${ten ? `fewer than ${E.minDays} days ${dw} or under ${ten} months in the job` : `or fewer than ${E.minDays} days ${dw}`}`.replace(', or', ' or');
  if (form === 'short') return `Final under ${pct1(E.minFinal)}, ${att ? 'an attitude error ' : ''}${ten ? `too few days or under ${ten} months in the job` : 'or too few days'}`.replace(', or', ' or');
  return `final under ${pct1(E.minFinal)}, ${att ? att + ', ' : ''}under ${E.minDays} days ${dw}${ten ? `, under ${ten} months in the job` : ''}`;
}
/** the first month someone earns the incentive under the months-in-the-job rule: their n-th full month in the job. The month they
    joined is the first only when they joined on the 1st; otherwise the first is the month after. With 6: joined 1 Jan 2026, from
    Jun 2026; joined 18 Jan 2026 (six months done on 18 Jun), from Jul 2026. '' with no joining date on the roster or no rule */
function eligFrom(p, n) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((p && p.joined) || ''); n = Math.round(+n); if (!m || !(n > 0)) return '';
  const t = +m[1] * 12 + +m[2] - 1 + (+m[3] === 1 ? 0 : 1) + n - 1; return ymKey(Math.floor(t / 12), (t % 12) + 1);
}
/** the quality sheet's barriers: final under 80%, an attitude critical error, fewer than 5 days attended, and under 6 months in the
    job (the month's rules can change the numbers, the critical error types and whether the days are those attended or those counted
    after an absence penalty). p = the person (their joining date); adj.elig = the senior manager's decision */
function eligibility(res, q, adj, k, p) {
  const K = k === undefined ? rulesK() : k, why = [], R = rulesFor(K), E = R.elig, AT = attitudeRe(k), from = eligFrom(p, E.minMonths);
  if (res && res.finalPct != null && res.finalPct < E.minFinal - 1e-9) why.push(`final ${pct1(res.finalPct)} is under ${pct1(E.minFinal)}`);
  if (AT && q && (q.crit || []).some(c => AT.test(c.type || ''))) why.push('attitude critical error');
  const cnt = R.count.eligDays === 'counted', days = res ? (cnt || res.attended === undefined ? res.actual : res.attended) : null;
  if (res && days != null && res.sched != null && days < E.minDays) why.push(cnt ? `${days} days counted` : `${days} days attended`);
  if (from && K && K < from) why.push(`joined ${Forms.fmtDate(p.joined)}: earns from ${ymLabel(from)}`);
  if (adj && adj.elig === true) return { ok: true, why, forced: true };
  if (adj && adj.elig === false) return { ok: false, why: why.length ? why : ['not eligible (senior manager)'], forced: true };
  return { ok: !why.length, why };
}

// ---------------------------------------------------------------- KPI values: the quality team's numbers, then the KPI file
const QUALITY_OWNED = ['qobs', 'fcr', 'csat', 'emp', 'qa'];   // the Final EVAL's columns: Call QA, CR, Ticket QA (= Empowerment Utilization), CT's Evaluation score; DRC-CSAT is one number for everyone
function ownerOf(k) { return k.owner || (QUALITY_OWNED.includes(k.id) ? 'quality' : 'file'); }
/** Quality Observations is the EVAL's Call QA, not its Final Score; a row with no Call QA (CT scores an Evaluation score) counts its Final Score */
const qObsOf = e => (e && e.callqa != null ? e.callqa : e && e.final != null ? e.final : null);
/** a row saved when Quality Observations was the Final Score (no qv), read the way it counts now: Call QA. A Final Score typed
    by hand then stays the Final Score. A final month is never read again: it stays as it was finalized. */
function qUp(r, k) {
  if (!r || r.qv === 2 || (k && monthLocked(k))) return r;
  const { qobsHand, ...x } = r, e = { ...(r.eval || {}) }, kpi = { ...(r.kpi || {}) };
  if (qobsHand && kpi.qobs != null) e.final = kpi.qobs;
  const qo = qObsOf(e); if (!r.status && qo != null) kpi.qobs = Math.round(qo * 10000) / 10000;
  return { ...x, eval: e, kpi, qv: 2, ...(qobsHand ? { finalHand: true } : {}) };
}
function qRow(k, pid) { const Q = state.quality[k]; return Q && Q.rows ? qUp(Q.rows[pid] || null, k) : null; }
function kpiFileRowK(k, p, r) {
  const F = state.kpiFiles[k]; if (!F) return null;
  const pp = p ? effP(p._id) || p : null, id = Core.cleanId(pp ? pp.nid : r && r.id), names = new Set([pp && normName(pp.name), pp && normName(pp.sys), r && normName(r.n)].filter(Boolean));
  return (id && F.rows.find(x => x.id === id)) || F.rows.find(x => names.has(normName(x.name))) || null;
}
/** a person's row in the KPI values a team's own workbook gave for a month (ksrc/<month>: { files: [{ name, at, by, rows: [{ id,
    name, cols }] }] }: the CT incentive file's Utilization), by National ID, then by name; the newest file first */
function ksrcRowK(k, p, r) {
  const F = state.ksrc[k] && state.ksrc[k].files; if (!Array.isArray(F) || !F.length) return null;   // a record from the shared folder is checked, never trusted
  const pp = p ? effP(p._id) || p : null, id = Core.cleanId(pp ? pp.nid : r && r.id), names = new Set([pp && normName(pp.name), pp && normName(pp.sys), r && normName(r.n)].filter(Boolean));
  for (const f of F.slice().reverse()) {
    const L = f && Array.isArray(f.rows) ? f.rows.filter(y => y && typeof y === 'object' && y.cols && typeof y.cols === 'object') : [];
    const x = (id && L.find(y => y.id === id)) || L.find(y => names.has(normName(y.name))); if (x) return x;
  }
  return null;
}
/** a person's own DRC-CSAT for a month, from the CSAT results file (null when the file does not have them) */
function csatOwn(k, p) { const Q = k && p ? state.quality[k] : null, x = Q && Q.csatRows ? Q.csatRows[p._id] : null; return x && typeof x.v === 'number' && Number.isFinite(x.v) ? x.v : null; }
/** DRC-CSAT is the same for every agent: one number per month, typed once (null when nobody typed it) */
function csatAll(k) { const Q = k ? state.quality[k] : null, v = Q ? Q.csat : null; return typeof v === 'number' && Number.isFinite(v) ? v : null; }
/** the CSAT file's overall for a month: every agent's score weighted by their responses (the plain average when it has no counts) */
function csatOverall(k) {
  const Q = k ? state.quality[k] : null; if (!Q || !Q.csatSrc) return null;
  const L = [...Object.values(Q.csatRows || {}), ...(Q.csatLeft || [])].filter(x => x && typeof x.v === 'number' && Number.isFinite(x.v)); if (!L.length) return null;
  const w = L.reduce((a, x) => a + (+x.c > 0 ? +x.c : 0), 0);
  return w ? L.reduce((a, x) => a + x.v * (+x.c > 0 ? +x.c : 0), 0) / w : L.reduce((a, x) => a + x.v, 0) / L.length;
}
/** DRC-CSAT for someone the CSAT file does not have (9 December 2026). On the Champions' card it is the agent's own: with the month's
    CSAT file in, a FRiENDi or FRiENDi Pay agent is not counted yet (NA; the file has the FRiENDi agents who took Virgin's Urdu calls),
    anyone else takes the month's one score typed on Quality. On the other cards (Complaint team, the Quality and Digital people, the
    managers) it is the floor's: the one score typed on Quality, else the quality sheet's figure (the person's brand's on a card of their
    brand), else the CSAT file's overall */
function csatFor(k, card, p, r) {
  const Q = k ? state.quality[k] : null, typed = csatAll(k), brand = normBrand((p && p.brand) || (r && r.brand)), ck = p ? cardKeyOf(p, k) : normSpace(r && r.team);
  if (ck === 'CC') return Q && Q.csatSrc && /^Friendi/.test(brand) ? Kpi.NA : typed;
  if (typed != null) return typed;
  const A = autoFigs(k).csat, num = v => typeof v === 'number' && Number.isFinite(v);
  if (A) {
    if (card && card.scope === 'brand' && num(A[brand])) return A[brand];
    if (num(A.all)) return A.all;
    const L = ['Virgin', 'Friendi', 'Friendi Pay'].map(b => A[b]).filter(num); if (L.length) return L.reduce((a, v) => a + v, 0) / L.length;
  }
  return csatOverall(k);
}
function fileValues(card, k, p, r) {
  const fr = kpiFileRowK(k, p, r), q = p ? qRow(k, p._id) : null, out = {};
  for (const kk of card.kpis) if (kk.src === 'file') {
    if (kk.id === 'csat') { const own = csatOwn(k, p); if (own != null) { out.csat = own; continue; } const v = csatFor(k, card, p, r); if (v != null) { out.csat = v; continue; } }   // their own CSAT (the CSAT file), else csatFor
    const fromQ = q && q.kpi ? q.kpi[kk.id] : null, fromF = Kpi.fileValue(kk, fr && fr.cols);
    out[kk.id] = ownerOf(kk) === 'quality' ? (fromQ != null ? fromQ : fromF) : (fromF != null ? fromF : fromQ);
    if (out[kk.id] == null) { const xr = ksrcRowK(k, p, r); out[kk.id] = Kpi.fileValue(kk, xr && xr.cols); }   // what the KPI file has not: a team's own workbook (the CT file's Utilization)
  }
  return out;
}
// ---------------------------------------------------------------- the month's figures and the values typed by hand
// kfig/<month>: { kpiId: { Virgin, Friendi, 'Friendi Pay', all } } — one number per brand for the KPIs that rank a figure of the
// whole floor (Service Level, Floor QoS, AHT of the brand…), typed once a month. khand/<month>: { pid: { kpiId: value | 'NA' } } —
// a value typed for one person (Staff Satisfaction, Digital projects, Team Performance…), which wins over every other source.
const FIG_COLS = ['Virgin', 'Friendi', 'Friendi Pay', 'all'];
// ---------------------------------------------------------------- the month's figures Cadence works out itself (9 December 2026)
// The incentive workbook's brand table, from the month's uploads, so nobody has to type it: Resources Adherence = each brand's CC
// agents' average adherence (Genesys); the Digital manager's Utilization = the SM team's average adherence (Genesys); each brand's
// AHT and Service Level = the brands' history of the Daily run (the month's row, else the average of its days, as the brand emails
// count a month; AHT for Virgin and FRiENDi, as the workbook averages it); Floor QoS / Empowerment, the resolution times and any figure
// written there = the Month figures table of the quality sheet (Quality: Q.figs), which wins over the others. A figure typed in Review ›
// KPI results › Month figures wins over all of them.
const FIG_DAILY = [['virgin', 'Virgin'], ['friendi', 'Friendi'], ['fpay', 'Friendi Pay']];
let figAutoMemo = null;
/** the month's people with their adherence and scorecard: the month being built (its exports), else the month's saved rows */
function figPeople(k) {
  if (state.model && k === monthKey()) return state.model.filter(m => m.shown).map(m => ({ adh: m.avg, brand: normBrand(m.p.brand), ck: cardKeyOf(m.p, k) }));
  const D = monthData(k); if (!D || D.final) return [];
  const byId = new Map(), byName = new Map(); for (const p of rosterRows()) { const id = Core.cleanId((effP(p._id) || p).nid); if (id) byId.set(id, p); byName.set(normName(p.name), p); }
  return (D.rows || []).map(r => { const p = (r.id && byId.get(String(r.id))) || byName.get(normName(r.n)) || null; return { adh: r.adh, brand: normBrand((p && p.brand) || r.brand), ck: p ? cardKeyOf(p, k) : cardFor(r.team, k) ? normSpace(r.team) : '' }; });
}
/** the month's figures worked out from its uploads: { kpiId: { Virgin, Friendi, 'Friendi Pay', all, why: { column: where from } } } */
function autoFigs(k) {
  const sig = [k, state.ver, state.histVer, state.finVer, state.rulesVer, state.qualityVer, state.dailyVer, state.roster.length, state.model ? state.model.length : 0, typeof RB !== 'undefined' && RB.lastSaved ? +RB.lastSaved.at : 0].join('|');
  if (figAutoMemo && figAutoMemo.sig === sig && figAutoMemo.model === state.model) return figAutoMemo.out;   // new exports make a new model
  const out = {}, num = v => typeof v === 'number' && Number.isFinite(v), avg = L => L.reduce((a, v) => a + v, 0) / L.length;
  const put = (id, col, v, why) => { if (!num(v)) return; const o = out[id] = out[id] || { why: {} }; o[col] = v; o.why[col] = why; };
  // Genesys: the CC agents' adherence of each brand, the SM team's
  const P = k ? figPeople(k) : [];
  for (const b of ['Virgin', 'Friendi', 'Friendi Pay']) { const L = P.filter(x => x.ck === 'CC' && x.brand === b && num(x.adh)).map(x => x.adh); if (L.length) put('radh', b, avg(L), `the average adherence of ${plural(L.length, `${b === 'Friendi' ? 'FRiENDi' : b === 'Friendi Pay' ? 'FRiENDi Pay' : b} CC agent`)} (Genesys)`); }
  const sm = P.filter(x => x.ck === 'SM' && num(x.adh)).map(x => x.adh); if (sm.length) put('util', 'all', avg(sm), `the SM team's average adherence (${plural(sm.length, 'agent')}, Genesys)`);
  // the Daily run: each brand's month
  let H = null; try { H = typeof rbHist === 'function' ? rbHist() : state.dhist; } catch (e) { H = state.dhist; }
  for (const [key, b] of k ? FIG_DAILY : []) {
    const V = ((H || {})[key] || {}).voice || {}, mrow = (V.monthly || []).find(r => r && r.date === k + '-01'), days = (V.daily || []).filter(r => r && typeof r.date === 'string' && r.date.startsWith(k + '-'));
    const lab = b === 'Friendi' ? 'FRiENDi' : b === 'Friendi Pay' ? 'FRiENDi Pay' : b;
    for (const f of ['sl', 'aht']) {
      if (f === 'aht' && b === 'Friendi Pay') continue;
      if (mrow && num(mrow[f])) { put(f, b, mrow[f], `${lab}'s month in the brands' history (Daily run)`); continue; }
      const L = days.map(r => r[f]).filter(num); if (L.length) put(f, b, avg(L), `the average of ${plural(L.length, 'day')} of ${lab} in the Daily run`);
    }
  }
  // the quality sheet's Month figures table: written, so it wins
  const Q = k ? state.quality[k] : null, QF = Q && Q.figs && typeof Q.figs === 'object' ? Q.figs : null;
  if (QF) for (const [id, row] of Object.entries(QF)) for (const [col, v] of Object.entries(row || {})) if (FIG_COLS.includes(col)) put(id, col, v, `the quality sheet${Q.figsSrc ? ` (${Q.figsSrc})` : ''}`);
  figAutoMemo = { sig, out, model: state.model }; return out;
}
/** a figure's row for a month: each column typed in Month figures, else worked out (autoFigs) */
function figRow(k, id) {
  const T = (state.kfig[k] || {})[id] || null, A = autoFigs(k)[id] || null; if (!T && !A) return null;
  const out = {}; for (const c of FIG_COLS) { const t = T ? T[c] : undefined; if (t === Kpi.NA || (typeof t === 'number' && Number.isFinite(t))) out[c] = t; else if (A && typeof A[c] === 'number') out[c] = A[c]; }
  return Object.keys(out).length ? out : null;
}
/** the figure a KPI of a card takes for a person: their brand's (scope 'brand'), else all brands (typed, or the brands' average) */
function figValue(kk, card, k, p, r) {
  const f = figRow(k, kk.id); if (!f) return null;
  const num = v => (v === Kpi.NA || (typeof v === 'number' && Number.isFinite(v)) ? v : null);
  if (card && card.scope === 'brand') { const v = num(f[normBrand((p && p.brand) || (r && r.brand))]); if (v != null) return v; }
  if (num(f.all) != null) return f.all;
  const L = FIG_COLS.slice(0, 3).map(b => f[b]).filter(v => typeof v === 'number' && Number.isFinite(v));
  return L.length ? L.reduce((a, v) => a + v, 0) / L.length : null;
}
/** the values that win over a KPI's own source for one person: typed by hand, then the month's figure (for the KPIs that take one).
    The month's final incentive workbook is never one of them: Cadence works the month out itself (AHT, adherence, attendance and
    tardiness from the systems, Team Performance from the team, the ranks from the bands); the workbook is the check (Results ›
    Reconcile), and as a KPI file it gives only the KPIs typed per person that no system has (Staff Satisfaction…) */
function kpiOver(card, k, p, r) {
  const H = p && state.khand[k] ? state.khand[k][p._id] : null, over = {}, from = {}, EM = p ? new Set(emailKpis(p._id, k)) : null, email = [];
  for (const kk of card.kpis) {
    const h = H ? H[kk.id] : null;
    if (h === Kpi.NA || (typeof h === 'number' && Number.isFinite(h))) { over[kk.id] = h; from[kk.id] = 'hand'; continue; }
    if (EM && EM.has(kk.id)) { email.push(kk.id); continue; }   // it comes by email for them (the rules): typed by hand, or no value yet
    if (kk.fig) { const f = figValue(kk, card, k, p, r); if (f != null) { over[kk.id] = f; from[kk.id] = 'fig'; } }
  }
  return { over, from, ...(email.length ? { email } : {}) };
}
/** everyone under a person on the roster's Supervisor column: the people they supervise, the people those supervise, and so on (a
    senior manager's team is the whole department under them, as the incentive workbook averages it) */
function teamUnder(pid) {
  const kids = new Map(); for (const x of state.roster) if (x.spv && x._id !== x.spv) { if (!kids.has(x.spv)) kids.set(x.spv, []); kids.get(x.spv).push(x._id); }
  const out = [], seen = new Set([pid]), todo = [...(kids.get(pid) || [])];
  while (todo.length) { const id = todo.shift(); if (seen.has(id)) continue; seen.add(id); out.push(id); todo.push(...(kids.get(id) || [])); }
  return out;
}
/** the people whose final % make someone's Team Performance in month k: everyone in the departments the rules name for them (a leader
    of a whole call center, 14 December 2026), else everyone under them on the roster's Supervisor column (teamUnder) */
function teamPerfIds(pid, k) {
  const U = k ? tperfUnits(pid, k) : null;
  return U ? rosterRows().filter(p => p._id !== pid && U.includes(unitOf(p))).map(p => p._id) : teamUnder(pid);
}
/** Team Performance: the average final % of those people (teamPerfIds) who have one */
function teamPerf(pid, finOf, k) {
  const L = teamPerfIds(pid, k).map(id => finOf(id)).filter(v => typeof v === 'number' && Number.isFinite(v));
  return L.length ? L.reduce((a, v) => a + v, 0) / L.length : null;
}
const hasTeamKpi = card => !!(card && card.kpis.some(kk => kk.src === 'team'));
/** a saved month's row scored again with today's inputs (quality numbers, KPI file, the supervisor's attendance corrections, bases)
    and the month's rules. r.kat = days attended (r.ka on rows saved before the absence rules); the days are counted again only when
    the month's rules count other codes than the row was counted with */
function scoreLive(r, p, k, team) {
  const card = p ? cardOf(p, k) || cardFor(r.team, k) : cardFor(r.team, k); if (!card) return null;
  const fp = p ? fpAdh(p, +k.slice(0, 4), +k.slice(5)) : null;   // Tele Sales and Digital Experience: the fingerprint report's days, when it is in
  const cfg = countFor(k), vals = { adh: r.adh ?? null, adhUnder: fp ? fp.under : r.adhUnder ?? (fullAdh(p || { team: r.team }) ? 0 : null), aht: r.aht ?? null, tardy: r.tardy ?? null, team: team ?? null, file: fileValues(card, k, p, r), ...kpiOver(card, k, p, r) };
  // kat = days attended (ka on rows saved before the counting rules), kab = absences as the rules count them (when a long late
  // day counts as one), kr = runs of absent days. Kpi.score takes the absence penalty off, so it is never taken twice.
  let att = r.ks != null ? { sched: r.ks, attended: r.kat ?? r.ka, absent: r.kab ?? r.absent, runs: r.kr } : null, again = false;
  const hasDays = !!(r.d || r.dx), dk = Kpi.dayRulesKey(cfg);
  again = hasDays && dk !== (r.kdr || KDR0);
  if (again || (att && att.runs == null && hasDays && cfg.absentPer === 'run' && cfg.absentExtra > 0 && att.absent > 0)) {
    const t = Kpi.countDays(daysOfRow(r, Core.daysIn(+k.slice(0, 4), +k.slice(5))), cfg);
    if (again) att = r.ks != null || t.sched > 0 ? { sched: t.sched, attended: t.attended, absent: t.absent, runs: t.runs } : null; else att.runs = t.runs;
  }
  const res = Kpi.score(card, vals, att, baseOf(p, r, k), cfg);
  return { card, res, again, dk };
}

// ---------------------------------------------------------------- attendance: what Genesys says, plus the supervisor's corrections
const LET = { A: 'Attend', O: 'OFF', L: 'AL', S: 'SL', X: 'Absent', V: 'Other leave' };
/** a saved row's days as full values (codes, or tardy minutes) */
function daysOfRow(r, ND) {
  const d = String(r.d || ''), dx = r.dx || {};
  return Array.from({ length: ND }, (_, i) => { const x = dx[i + 1]; if (x != null) return x; const c = d[i]; return !c || c === '-' ? null : LET[c] || null; });
}
/** the totals a row should have once the corrections are in: worked, absent, tardy (as the days show them), and the scheduled and
    attended days for the incentive counted with the month's rules (Kpi.countDays: the same count as the Build month and the
    incentive workbook); kab = absences as the rules count them, runs = runs of absent days */
function attTotals(days, k) {
  const c = Kpi.countDays(days, countFor(k)); let al = 0, sl = 0, other = 0;
  for (const v of days) { if (v == null || typeof v === 'number' || v === 'Attend' || v === 'OFF' || v === 'Absent') continue; if (v === 'AL') al++; else if (v === 'SL') sl++; else other++; }
  return { attend: c.attended, sched: c.sched, absent: c.absent - c.lateAbs, tardy: c.tardy, al, sl, off: c.off, leave: other, worked: c.attended + c.lateAbs,
    runs: c.runs, kab: c.absent, counted: c.counted, extra: c.extra, byCode: c.byCode };
}
/** the fields a recounted row carries for the incentive: attended, runs of absence, and (only when they differ from the plain
    counts and the defaults) the absences as the rules count them and the day rules it was counted with */
const keptCount = (t, k) => ({ kat: t.attend, kr: t.runs, ...(t.kab !== t.absent ? { kab: t.kab } : {}), ...kdrOf(k) });
/** the day rules a row was counted with, kept on the row only when they are not the defaults */
const kdrOf = k => { const x = Kpi.dayRulesKey(countFor(k)); return x === KDR0 ? {} : { kdr: x }; };
const DAYCH = v => (v == null ? '-' : typeof v === 'number' || v === 'Attend' ? 'A' : v === 'OFF' ? 'O' : v === 'AL' ? 'L' : v === 'SL' ? 'S' : v === 'Absent' ? 'X' : 'V');
/** a day with a correction on it: the value set, or (an exception sent after the review, e.x) the day as it is, its lateness excused */
const editedDay = (cur, e) => (!e ? cur : e.x ? (typeof cur === 'number' ? 'Attend' : cur) : e.v === '' ? null : e.v);
/** a day's Actual with an exception's minutes counted as worked, as Genesys counts an exception: no more than the Sched., the whole
    Sched. for 'day'; a day with no sign-on (Actual 0) has no deduction to excuse */
function excAct(sv, av, exc) { return sv == null || av == null || av === 0 || exc == null || av >= sv ? av : exc === 'day' ? sv : Math.min(sv, av + Math.max(0, +exc || 0)); }
/** what a person's corrections take off the deduction: { [day index]: minutes | 'day' } (an exception's minutes or its day; a day
    corrected to a leave, OFF or a holiday is not a working day, so its whole deduction) and the exceptions' note for Review Notes */
function excOfEdits(ed, m) {
  const exc = {}, notes = [];
  for (const [d, e] of Object.entries((ed && ed.days) || {}).sort((a, b) => +a[0] - +b[0])) {
    if (!e) continue;
    if (e.exc != null) { exc[+d - 1] = e.exc; notes.push(`${+d} ${MON[m - 1]} ${e.why || 'exception'}${typeof e.exc === 'number' ? ` (${e.exc} min)` : ' (the day)'}`); }
    else if (typeof e.v === 'string' && e.v && e.v !== 'Attend' && e.v !== 'Absent') exc[+d - 1] = 'day';
  }
  return Object.keys(exc).length ? { exc, note: notes.length ? `Exceptions: ${notes.join('; ')}` : '' } : null;
}
/** a saved row with the supervisor's corrections applied (draft months only), counted with the month's rules */
function withEdits(r, edits, ND, k) {
  if (!edits || !edits.days || !Object.keys(edits.days).length) return r;
  const days = daysOfRow(r, ND), byDay = days.some(v => typeof v === 'number');   // a month whose late minutes were never by day (an attendance sheet's Tardy column) keeps its total
  for (const [d, e] of Object.entries(edits.days)) { const i = +d - 1; if (i >= 0 && i < ND) days[i] = editedDay(days[i], e); }
  const t = attTotals(days, k), dx = {};
  if (!byDay) t.tardy += +r.tardy || 0;   // the sheet's total, plus any late minutes the supervisor typed on a day
  days.forEach((v, i) => { if (v != null && (typeof v === 'number' || !['Attend', 'OFF', 'AL', 'SL', 'Absent'].includes(v))) dx[i + 1] = v; });
  const { kdr, kab, ...rest } = r;
  // the exceptions: their minutes off each day's deduction (Sched. - Actual), the Actual shown with them, the month's total again
  const X = excOfEdits(edits, +k.slice(5)), dd = {};
  if (X && r.ds != null && r.da != null) {
    const L = v => String(v).split(',').map(x => (x === '' ? null : +x)), S = L(r.ds), A = L(r.da).map((av, i) => excAct(S[i], av, X.exc[i]));
    let ded = 0, base = 0; S.forEach((sv, i) => { const av = A[i]; if (sv == null || av == null || av === 0) return; ded += Math.max(0, sv - av); base += sv; });
    Object.assign(dd, { ded, da: A.map(v => (v == null ? '' : Math.round(v))).join(',') }, X.note ? { dxn: X.note } : {}, base > 0 ? { conf: Math.round((1 - ded / base) * 1e4) / 1e4 } : {});
  } else if (X && X.note) dd.dxn = X.note;
  return { ...rest, d: days.map(DAYCH).join(''), dx, worked: t.worked, absent: t.absent, al: t.al, sl: t.sl, off: t.off, leave: t.leave, tardy: t.tardy, ks: t.sched, ka: t.attend, ...keptCount(t, k), ...dd, _edited: Object.keys(edits.days).length };
}
function leaveCode(c) {
  const s = String(c || '');
  if (/annual/i.test(s)) return 'AL'; if (/sick/i.test(s)) return 'SL'; if (/day\s*off/i.test(s)) return 'OFF';
  if (/marriage/i.test(s)) return 'Marriage'; if (/exam/i.test(s)) return 'Exam'; if (/unpaid/i.test(s)) return 'Unpaid'; if (/maternity/i.test(s)) return 'ML';
  if (/paternity/i.test(s)) return 'Paternity'; if (/compassion|bereave/i.test(s)) return 'Compassionate Leave'; if (/eid/i.test(s)) return 'Eid'; if (/national/i.test(s)) return 'National Day'; if (/founding/i.test(s)) return 'Founding Day';
  return normSpace(s.replace(/\bleave\b/i, '').trim()) ? normSpace(s) : 'Other leave';
}
let autoMemo = null;
/**
 * Attendance without the supervisors' sheets: each scheduled day from the Schedule and the Agent Status Timeline.
 * Signed on = Attend (or the late minutes, as the sheets had them), no sign-on = Absent, a leave activity = that leave,
 * no shift = OFF. Days after the last day in the timeline stay empty. The supervisor's corrections go on top.
 */
// ---------------------------------------------------------------- the fingerprint reports (the SM team's attendance)
let punchMemo = null;
/** the month's punches by person: { byPid: Map(pid -> Map(day -> first punch time)), spans: Map(pid -> Map(day -> { a: first punch,
    b: last punch })), times: Map(pid -> [every punch time, in order, the day before and after the month too]), byFile: Map(file ->
    { people, matched, punches }), first, last (the days of the month the reports cover), left: [names not on the roster] } */
function punchIndex(Y, M) {
  const D = punchDets(), key = D.map(d => d._uid).join(',') + '|' + Y + '-' + M + '|' + state.roster.length + '|' + state.ver + '|' + state.memoVer;
  if (punchMemo && punchMemo.key === key) return punchMemo.out;
  const byPid = new Map(), spans = new Map(), times = new Map(), byFile = new Map(), left = new Set(), who = punchWho(rosterRows()); let first = 0, last = 0;
  const t0 = Date.UTC(Y, M - 1, 1) - 864e5, t1 = Date.UTC(Y, M, 1) + 864e5;   // a night shift's punch in can be the day before the 1st
  for (const d of D) {
    const F = byFile.get(d.file) || { people: new Set(), matched: new Set(), punches: 0 }; byFile.set(d.file, F);
    for (const x of d.data.punches) {
      if (x.t >= t0 && x.t < t1) { const pid = who(x.name); if (pid) { if (!times.has(pid)) times.set(pid, []); times.get(pid).push(x.t); } }
      const t = new Date(x.t); if (t.getUTCFullYear() !== Y || t.getUTCMonth() + 1 !== M) continue;
      const day = t.getUTCDate(); F.punches++; F.people.add(x.name); if (!first || day < first) first = day; if (day > last) last = day;
      const pid = who(x.name); if (!pid) { left.add(x.name); continue; }
      F.matched.add(x.name); if (!byPid.has(pid)) byPid.set(pid, new Map());
      const m = byPid.get(pid); if (!m.has(day) || x.t < m.get(day)) m.set(day, x.t);   // the day's first punch: when they came
      if (!spans.has(pid)) spans.set(pid, new Map());
      const s = spans.get(pid), o = s.get(day); if (!o) s.set(day, { a: x.t, b: x.t }); else { if (x.t < o.a) o.a = x.t; if (x.t > o.b) o.b = x.t; }   // and the last: when they left
    }
  }
  for (const L of times.values()) L.sort((a, b) => a - b);
  const out = { byPid, spans, times, byFile: new Map([...byFile].map(([f, v]) => [f, { people: v.people.size, matched: v.matched.size, punches: v.punches }])), first, last, left: [...left] };
  punchMemo = { key, out }; return out;
}
/** a fingerprint name -> the roster person: an attendance link made before, the same name (or system name, or a name they go by),
    or one clear spelling; '' for nobody */
function punchWho(R) {
  const ex = new Map(); for (const p of R) for (const n of [p.name, p.sys, ...akaOf(p)]) { const k = normName(n); if (k) ex.set(k, ex.has(k) && ex.get(k) !== p._id ? '' : p._id); }
  const memo = new Map();
  return name => {
    const k = normName(name); if (memo.has(k)) return memo.get(k);
    let pid = (state.attLinks && state.attLinks.get(k)) || ex.get(k) || '';
    if (!pid) { let best = null, bs = 0, sec = 0; for (const p of R) { const sc = Math.max(0, ...[p.name, p.sys].filter(x => normSpace(x)).map(x => Core.nameScore(name, x))); if (sc > bs) { sec = bs; bs = sc; best = p; } else if (sc > sec) sec = sc; } if (best && bs >= 0.86 && bs - sec >= 0.08) pid = best._id; }
    memo.set(k, pid); return pid;
  };
}
// the team whose late minutes come from the fingerprint report, and its day shifts: the SM team works 06:00–14:00 and 14:00–22:00,
// and nights too, 22:00–06:00 (its schedules, in the Activities exports since 21 December 2026). A scheduled shift is late from its
// start by the shift's own punch in, in whole minutes (shiftPunch); with no schedule, from the day shift start nearest the day's punch
// in (punchIns, punchDay: a night shift's late start needs the schedule). On a day the report covers, a Genesys sign-on is never late
// for someone in the report; someone of the team the report does not have at all is counted from Genesys. The final October 2026
// workbook counts the SM team's lateness this way
const PUNCH_SHIFTS = { SM: [6 * 60, 14 * 60] };
// a scheduled shift's punch in: the first punch from two hours before its start (an exception that opens it included) to its end. Not
// the calendar day's first punch: a night shift (22:00–06:00) is punched out the next morning, and that is no punch in for the
// shift of that day; a punch after the shift's end is none either (a punch out alone: Genesys has the day)
const PUNCH_BEFORE = 2 * 3600000;
function shiftPunch(o, L, TH) {
  if (!L || o.start == null) return undefined;
  const a = (o.start0 ?? o.start) - PUNCH_BEFORE, b = Math.max(o.end ?? o.start, o.start + TH.absentAfter * 60000);
  for (const t of L) { if (t >= b) break; if (t >= a) return t; }
  return undefined;
}
// with no schedule, the days someone punched in: a punch more than 12 hours after the one that opened their last visit opens a new one,
// the punches in between are that visit's (the punch out), so the morning after a night shift is not a day of theirs
const PUNCH_VISIT = 12 * 3600000;
function punchIns(L, Y, M) {
  const out = new Map(); let v = -Infinity;
  for (const t of L || []) {
    if (t - v <= PUNCH_VISIT) continue;
    v = t; const d = new Date(t), day = d.getUTCDate();
    if (d.getUTCFullYear() === Y && d.getUTCMonth() + 1 === M && !out.has(day)) out.set(day, t);
  }
  return out;
}
// a Genesys sign-on's late minutes for the attendance count: every minute counts (rounded), less the minutes of an exception that
// opens the shift (Core.judgeDay). The 2 minutes once forgiven (10 December 2026, as the October 2026 attendance sheets seemed to
// count it) are not, since 21 December 2026: the WFM team wants each employee's actual minutes
const LATE_GRACE = 0;
const punchStarts = p => { const t = normSpace(p && p.team).toUpperCase(); return PUNCH_SHIFTS[t === 'SOCIAL MEDIA' ? 'SM' : t] || null; };
/** a day with a punch and no schedule: the late minutes, or 'Attend'. The shift is inferred, so a first punch three hours or more past
    the nearest start is not taken as a late start (it is a punch out alone, most likely): attended, as with no shifts at all */
function punchDay(day, t, starts, TH) {
  if (!starts) return 'Attend';
  const d = new Date(t), mins = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60, s = starts.reduce((a, b) => (Math.abs(b - mins) < Math.abs(a - mins) ? b : a));
  const j = Core.judgeDay({ day, sched: 480, start: Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), Math.floor(s / 60), s % 60), punch: t }, null, TH);
  return !j.absent && j.late ? j.late : 'Attend';
}
function autoAttendance(ctx) {
  const S = state.slots.schedule, TL = state.slots.timeline; if (!S || !TL || !ctx) return null;
  const Y = state.y, M = state.m, ND = Core.daysIn(Y, M);
  const key = S.dets.map(d => d._uid).join(',') + '|' + TL.dets.map(d => d._uid).join(',') + '|' + Y + '-' + M;
  if (!autoMemo || autoMemo.key !== key) {
    let last = 0;
    for (const d of TL.dets) for (const x of d.data.segs) { const t = new Date(x.s); if (t.getUTCFullYear() === Y && t.getUTCMonth() + 1 === M) last = Math.max(last, t.getUTCDate()); }
    autoMemo = { key, R: Core.computeDayReview(S.dets, TL.dets, Y, M), last };
  }
  const { R, last } = autoMemo, TH = { ...WF_T(), lateGrace: LATE_GRACE }, raw = new Map(ctx.rawAdh.map(x => [normName(x.name), x.days]));
  const byPerson = new Map(), edits = attEditsOf(ymKey(Y, M)) || new Map(), PI = punchIndex(Y, M);
  let people = 0, noSched = 0;
  for (const p of ctx.roster) {
    const exp = normSpace(normSpace(p.sys) ? p.sys : p.name), ek = normName(exp), rv = R.get(ek), ed = edits.get(p._id), pp = PI.byPid.get(p._id);
    if (!rv && !ed && !pp) continue;
    const days = new Array(ND).fill(null), auto = new Array(ND).fill(null); let noSch = false;
    if (rv) {
      // a fingerprint report, for the team whose late minutes come from it (the SM team): a scheduled day with a punch is attended
      // (late from the shift's punch in); a day the timeline does not reach yet is the report's: no punch on a scheduled day it covers
      // is Absent. Everyone else in the Genesys schedule is counted from Genesys, punches or not (the building's whole report has them
      // all: a CC agent's late minutes are their Genesys sign-on's)
      const fpTeam = !!punchStarts(p), pq = fpTeam ? pp : null, pts = pq ? PI.times.get(p._id) : null, ad = raw.get(ek), upto = pq ? Math.max(last, PI.last) : last;
      for (const o of rv.days) {
        if (o.day > upto) continue;
        const pt = pts ? shiftPunch(o, pts, TH) : undefined;
        if (o.day > last && pt == null) { auto[o.day - 1] = o.leave ? leaveCode(o.leave) : !(o.sched > 0) ? 'OFF' : o.day >= PI.first ? 'Absent' : null; continue; }
        const j = Core.judgeDay(pt != null ? { ...o, punch: pt } : o, ad ? ad[o.day - 1] ?? null : null, TH);
        // the SM team's late minutes come from the fingerprint report, against the scheduled shift: on a day the report covers, a
        // sign-on late in Genesys with no punch is not late. Someone of the team with no punch in the month (not in the report) is
        // counted from Genesys, their late sign-ons too
        const fpOnly = !!pq && pt == null && PI.first && o.day >= PI.first && o.day <= PI.last;
        auto[o.day - 1] = j.leave ? leaveCode(j.leave) : j.none ? 'OFF' : j.absent ? 'Absent' : j.late && !fpOnly ? j.late : 'Attend';
      }
      for (let i = 0; i < upto; i++) if (auto[i] == null) auto[i] = 'OFF';
    } else if (pp) {
      // no schedule for them: the days they came; with their team's shifts (SM), the days they punched in, late from the shift start
      const st = punchStarts(p); if (st) { noSched++; noSch = true; }
      for (const [day, t] of st ? punchIns(PI.times.get(p._id), Y, M) : pp) auto[day - 1] = punchDay(day, t, st, TH);
    }
    for (let i = 0; i < ND; i++) days[i] = auto[i];
    if (ed && ed.days) for (const [d, e] of Object.entries(ed.days)) { const i = +d - 1; if (i >= 0 && i < ND) days[i] = editedDay(days[i], e); }
    const t = days.reduce((a, v) => a + (typeof v === 'number' ? v : 0), 0);
    byPerson.set(p._id, { days, auto, tardyFile: null, dayTardy: t, srcs: rv ? (pp && punchStarts(p) ? ['Genesys', 'Fingerprint'] : ['Genesys']) : pp ? ['Fingerprint'] : ['Genesys'], filled: days.filter(v => v != null).length, edited: ed ? Object.keys(ed.days || {}).length : 0, ...(noSch ? { noSched: true } : {}) });
    people++;
  }
  return { byPerson, files: [], unmatched: [], clashes: [], missing: [], partial: [], cross: [], idFills: [], fixes: [], warns: [], auto: true, last,
    stats: { files: 0, people, noSched, tardy: [...byPerson.values()].reduce((s, a) => s + (a.dayTardy || 0), 0) } };
}
// ---------------------------------------------------------------- adherence from the fingerprint report (Tele Sales, Digital Experience)
// Tele Sales and the Digital Experience champions take no Genesys calls: their manager counts their adherence from the fingerprint
// report, and so does Cadence when the month's report is in. A day's adherence is the time from its first punch to its last against
// an 8-hour day, with an exception's minutes (or its whole day) counted as worked, never over 100%. As with Genesys's days, a day under
// the NA cut-off (Settings; a punch alone, when the other was forgotten) is NA and not counted, and the days under the adherence
// target make the scorecard's "Adherence (days under 95%)". A day the supervisor corrected to a leave, OFF or Absent is not a working
// day. On these teams the fingerprint report comes before Genesys; with no punch in the month, Genesys's days (if any) count.
const FP_ADH_TEAMS = ['TS', 'DE'], FP_DAY_MIN = 8 * 60;
const fpAdhTeam = p => FP_ADH_TEAMS.includes(normSpace(p && p.team).toUpperCase());
/** a person's daily adherence from the month's fingerprint report: { days: [0-1, or null: no punch, or not a working day], span:
    [{ a, b } the first and last punch, or null], counted, under, low: [[day, value]] }; null when they are not on those teams or
    punched no day */
function fpAdh(p, Y, M) {
  if (!p || !fpAdhTeam(p)) return null;
  const sp = punchIndex(Y, M).spans.get(p._id); if (!sp || !sp.size) return null;
  const set = state.settings, ND = Core.daysIn(Y, M), E = attEditsOf(ymKey(Y, M)), ed = E ? E.get(p._id) : null, X = ed ? excOfEdits(ed, M) : null;
  const days = new Array(ND).fill(null), span = new Array(ND).fill(null);
  for (const [day, s] of sp) {
    if (day < 1 || day > ND) continue;
    const v = editedDay('Attend', ed && ed.days ? ed.days[day] : null); span[day - 1] = s;
    if (v !== 'Attend' && typeof v !== 'number') continue;   // corrected to a leave, OFF or Absent: not a working day
    const exc = X ? X.exc[day - 1] : null, mins = (s.b - s.a) / 60000 + (exc != null && exc !== 'day' ? Math.max(0, +exc || 0) : 0);
    days[day - 1] = exc === 'day' ? 1 : Math.round(Math.min(1, mins / FP_DAY_MIN) * 1e4) / 1e4;
  }
  const L = days.map((v, i) => [i + 1, v]).filter(([, v]) => v != null && v >= set.floor), low = L.filter(([, v]) => v < set.target);
  return { days, span, counted: L.length, under: low.length, low };
}
/** the days under the adherence target a person's scorecard takes: the fingerprint report's on those teams, else Genesys's daily
    adherence; a team with no Genesys adherence (Settings, the CT team: 100% in the incentive file's Adherence tab) has none, as the
    October 2026 workbook has it; null for none of these */
const fullAdh = p => !!p && (state.settings.incFullAdhTeams || []).includes(normSpace(p.team));
function adhUnderOf(m, Y, M) {
  const fp = m ? fpAdh(m.p, Y, M) : null;
  return { fp, under: fp ? fp.under : m && m.adh ? m.adh.filter(v => v != null && v < state.settings.target).length : m && fullAdh(m.p) ? 0 : null };
}
/** the supervisors' corrections, kept live for each month that is looked at (once per month) */
const attEditsOf = k => state.attEditsBy[k] || null;
let attRefT = 0;
const attSeen = new Set();   // the months whose corrections have come in from the shared data at least once
function watchAttEdits(k) {
  if (!state.db || !k || state.attEditsBy[k]) return;
  state.attEditsBy[k] = new Map();
  try {
    state.db.collection(`att/${k}/edits`).onSnapshot(sn => {
      state.attEditsBy[k] = new Map(sn.docs.map(d => [d.id, d.data()])); state.attEditsVer++; attSeen.add(k);
      // the month being built is counted again whenever its corrections change (made here, on another computer, or found when the
      // page opens), whatever page is open: the incentive file, the workbook and every sheet made from the month have them
      if (attBuildStale(k)) { clearTimeout(attRefT); attRefT = setTimeout(() => { if (attBuildStale(k)) refresh(); }, 200); }
      if (state.ws !== 'build') renderWs(); else if (state.step === 'export') renderIncExport();   // its note: is the kept incentive file older?
    }, () => {});
  } catch (e) { /* none */ }
}
/** the month being built was counted with other corrections than the month has now */
const attBuildStale = k => !!state.ctx && isBuilder() && monthKey() === k && attEditsSig(k) !== state.ctxEditsSig;
/** a month's corrections as one short text: the same corrections give the same text on every computer (keys in order, empty fields
    left out as the shared data leaves them out) */
function attEditsSig(k) {
  const E = attEditsOf(k); if (!E || !E.size) return '';
  const canon = v => (Array.isArray(v) ? `[${v.map(canon).join(',')}]` : v && typeof v === 'object'
    ? `{${Object.keys(v).filter(x => v[x] !== undefined).sort().map(x => JSON.stringify(x) + ':' + canon(v[x])).join(',')}}` : JSON.stringify(v));
  const s = canon([...E.keys()].sort().map(pid => [pid, (E.get(pid) || {}).days || {}]).filter(([, d]) => Object.keys(d).length));
  let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return s === '[]' ? '' : `${(h >>> 0).toString(36)}.${s.length}`;
}
/** why a workbook kept with the shared data may not have the month's corrections: 'changed' (they changed after it was made), 'old'
    (an earlier Cadence made it, which did not note them or could save an older incentive file again, and the month has some), ''
    (it has them, or it is not known yet) */
function attNewer(meta, k) {
  if (!meta || !k || (state.db && !attSeen.has(k))) return '';   // not known until the month's corrections are in
  const now = attEditsSig(k);
  if (meta.edits != null && meta.made >= 2) return meta.edits !== now ? 'changed' : '';
  return now ? 'old' : '';
}
/** when the month's last correction was made (its newest day), or '' */
function attLastAt(k) { const E = attEditsOf(k); let t = ''; if (E) for (const v of E.values()) for (const d of Object.values((v && v.days) || {})) if (d && d.at && String(d.at) > t) t = String(d.at); return t; }
/** the newest incentive file kept for a month (Build › Saved workbooks), and whether it is older than the month's last correction */
function incKept(k) {
  const kept = REP.loaded ? REP.list.filter(x => x && x.k === k && x.kind === 'incentive').sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))[0] || null : null;
  return { kept, old: kept ? attNewer(kept, k) === 'changed' : false, last: kept ? attLastAt(k) : '' };
}
/** the corrections on top of the supervisors' sheets, when sheets are used */
function overlayAttEdits(byPerson) {
  const k = monthKey(); watchAttEdits(k);
  const E = attEditsOf(k); if (!E) return;
  const ND = Core.daysIn(state.y, state.m);
  for (const [pid, ed] of E) {
    if (!ed || !ed.days) continue;
    const cur = byPerson.get(pid) || { days: new Array(ND).fill(null), tardyFile: null, dayTardy: 0, srcs: [], filled: 0 };
    const days = cur.days.slice(); for (const [d, e] of Object.entries(ed.days)) { const i = +d - 1; if (i >= 0 && i < ND) days[i] = editedDay(days[i], e); }
    byPerson.set(pid, { ...cur, days, dayTardy: days.reduce((a, v) => a + (typeof v === 'number' ? v : 0), 0), filled: days.filter(v => v != null).length, edited: Object.keys(ed.days).length, srcs: [...(cur.srcs || []), 'supervisor'] });
  }
}
const attPubT = {};
/** a supervisor (only) changes one day for one agent */
function editAttDay(pid, k, day, v, note, put) {
  const p = state.roster.find(x => x._id === pid), u = Auth.user();
  if (!p || !state.db) return false;
  const mine = roleNow() === 'spv' && u && u.pid && isUnder(p, u.pid);
  if (!mine) { toast('Only the agent\'s supervisor, or a manager above them, can change attendance.'); return false; }
  if (monthLocked(k)) { toast(`${ymLabel(k)} is final.`); return false; }
  watchAttEdits(k); const E = attEditsOf(k), cur = E ? E.get(pid) : null, days = { ...((cur && cur.days) || {}) };
  if (put !== undefined) { if (put) days[day] = put; else delete days[day]; }   // Undo and Redo: the day exactly as it was
  else if (v == null) delete days[day]; else days[day] = { v, note: normSpace(note || ''), by: whoNow(), at: new Date().toISOString() };
  const body = { days, n: supName(pid) || p.name };
  if (E) { E.set(pid, body); state.attEditsVer++; }
  queueWrite(`att/${k}/edits/${pid}`, () => state.db.doc(`att/${k}/edits/${pid}`).set(body));
  markFresh('attendance', `${p.name}, ${day} ${MON[+k.slice(5) - 1]}`);
  clearTimeout(attPubT[pid]); if (agentHasAccount(pid)) attPubT[pid] = setTimeout(() => publishAgent(pid, k, { quiet: true }), 900);   // the agent's own page follows
  return true;
}

// ---------------------------------------------------------------- freshness: when each kind of data last came in, for every page
const FRESH_KINDS = [['month', 'Month exports'], ['quality', 'Quality EVAL'], ['daily', 'Daily data'], ['dailymail', 'Daily emails'], ['dayagents', 'Agents\' days'], ['inter', 'Interactions'], ['attendance', 'Attendance edits'], ['roster', 'Roster']];
function markFresh(kind, what) {
  if (!state.db) return;
  const body = { at: new Date().toISOString(), by: whoNow() || '', what: String(what || '') };
  state.fresh[kind] = body;
  queueWrite('fresh/' + kind, () => state.db.doc('fresh/' + kind).set(body)).catch(() => {});
  renderFresh();
}
function ago(iso) {
  if (!iso) return ''; const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 90) return 'just now'; if (s < 3600) return `${Math.round(s / 60)} min ago`; if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const d = Math.round(s / 86400); return d === 1 ? 'yesterday' : `${d} days ago`;
}
function renderFresh() {
  const el = $('freshBar'); if (!el) return;
  const r = roleNow(), show = Auth.user() && r !== 'pending' && r !== 'agent' && Object.keys(state.fresh).length;
  if (!show) { el.hidden = true; return; }
  const chips = FRESH_KINDS.filter(([k]) => state.fresh[k] && (k !== 'roster' || isBuilder()) && (k !== 'dailymail' || canDailyMail() || canDailyTool()) && (dailyShown() || !['daily', 'dailymail', 'dayagents'].includes(k))).map(([k, l]) => {
    const f = state.fresh[k], age = (Date.now() - new Date(f.at).getTime()) / 86400000, cls = age <= 1.2 ? 'ok' : age <= 7 ? '' : 'old';
    return `<span class="fc ${cls}" data-tt="${esc(`${l}: ${f.what || ''} · ${new Date(f.at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}${f.by ? ' by ' + f.by : ''}`)}"><i></i><b>${esc(l)}</b> ${esc(f.what ? f.what + ' · ' : '')}${esc(ago(f.at))}</span>`;
  });
  el.hidden = !chips.length;
  el.innerHTML = `<span class="fl">Last data</span>${chips.join('')}`;
}
setInterval(() => { if (!document.hidden) renderFresh(); }, 60000);

// ---------------------------------------------------------------- contacts for the emails (the senior manager keeps them)
// No address ships with the tool: the senior manager types them once on Supervisors › Month close › Email addresses (under Set
// once) and they are kept in the shared data (config/contacts) for everyone. Until then the drafts open with nobody in To or Cc,
// and the tool says where to fill them in.
const CONTACTS0 = { vp: '', senior: '', mgmt: '', wfm: '', form: '' };   // form: who gets the final result form
const CONTACTS_AT = 'Supervisors › Month close › Email addresses (under Set once)';
const CONTACT_NEED = ['vp', 'form', 'senior', 'mgmt'];   // the ones the emails need (the WFM copy is there only if wanted)
const CONTACT_WHO = { vp: 'the VP', form: 'the final result form', senior: 'the senior manager', mgmt: 'the management team (Cc)', wfm: 'the WFM team (Cc)' };
const contactsNow = () => ({ ...CONTACTS0, ...(state.contacts || {}) });
const splitAddr = s => String(s || '').split(/[;,\n]+/).map(normSpace).filter(Boolean);
/** what a month close email says when some of its contacts have no address yet ('' when they all have one) */
function contactGap(...fs) {
  const C = contactsNow(), L = fs.filter(f => !splitAddr(C[f]).length).map(f => CONTACT_WHO[f]); if (!L.length) return '';
  return `No address yet for ${L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}` : L[0]}: fill ${L.length > 1 ? 'them' : 'it'} in on ${CONTACTS_AT}.`;
}
/** "Name <email>" for a roster person, or '' when the roster has no email for them */
function addrOf(pid) { const p = state.roster.find(x => x._id === pid); if (!p || !normSpace(p.email)) return ''; return `${gname(effP(p._id) || p) || p.name} <${normSpace(p.email)}>`; }
/** a ready-to-send Outlook draft (.eml, opens as a new message) with any attachments; no logo and no name under the text,
 *  because Outlook adds the company signature to every new email.
 *  hint: what is missing (an address not filled in yet) and where it is filled in, said with the "Saved" message; fix: a button
 *  for the toast ({ label, fn }) that goes there. With nobody in To and no hint, the message still says the To line is empty. */
/** an Outlook draft's bytes and its file name, exactly as saveEml saves it (a draft set puts several in one download) */
function emlOf(name, { to, cc, subject, html, text, files }) {
  const logo = null, fn = name.replace(/[\\/:*?"<>|]/g, '') + '.eml';
  return { name: fn, data: enc8.encode(emlFile({ to: to || [], cc: cc || [], subject, text: text || htmlText(html), html: wrapMail(html, !!logo), attach: files || [], logo })) };
}
async function saveEml(name, { to, cc, subject, html, text, files, hint, fix }) {
  const { name: fn, data: bytes } = emlOf(name, { to, cc, subject, html, text, files });
  const note = hint || ((to || []).length ? '' : 'Its To line is empty: add the address in Outlook before sending.');
  const say = m => (note ? toast(`${m} ${note}`, fix || null, 12000) : toast(m));   // long enough to read
  let c = await saveRaw(fn, new Blob([bytes], { type: 'message/rfc822' }));
  if (c === 'rejected_extension' || c === 'extension_not_enabled') { const zn = fn.replace(/\.eml$/, '.zip'); c = await saveRaw(zn, new Blob([await Core.writeZip([{ name: fn, data: bytes }])], { type: 'application/zip' })); if (c === 'ok') { say(`Saved ${zn}: the .eml is inside the zip.`); return true; } }
  if (c === 'ok') { if (!SAVESET) say(`Saved ${fn}. Open it for a ready-to-send Outlook draft.`); } else toast(saveMsg(c, fn));   // a draft set (the Month page's final emails) says it once
  return c === 'ok';
}
const htmlText = h => String(h || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/(p|tr|li|h\d)>/gi, '\n').replace(/<\/t[dh]>/gi, '\t').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\n{3,}/g, '\n\n').trim();
/** an Outlook-friendly body: Calibri 11, tables with the navy header */
function wrapMail(inner, logo) {
  return `<html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8"></head><body lang="EN-US" style="word-wrap:break-word;background:#ffffff"><div class="WordSection1" style="font-family:Calibri,sans-serif;font-size:11pt;color:#000">${inner}${logo ? `<p style="margin:12px 0 0">${logoTag('cid:logo@mc')}</p>` : ''}</div></body></html>`;
}
const mP = t => `<p class="MsoNormal" style="margin:0 0 10px;font-family:Calibri,sans-serif;font-size:11pt">${t}</p>`;
function mTable(head, rows, widths) {
  const th = t => `<td style="background:#1F3864;padding:3pt 6pt;border:solid #1F3864 1pt"><p class="MsoNormal" style="margin:0;font-family:Calibri,sans-serif"><b><span style="font-size:10pt;color:white">${t}</span></b></p></td>`;
  const td = (t, r) => `<td style="padding:2pt 6pt;border:solid #BFBFBF 1pt${r ? ';text-align:right' : ''}"><p class="MsoNormal" style="margin:0;font-family:Calibri,sans-serif${r ? ';text-align:right' : ''}"><span style="font-size:10pt;color:black">${t}</span></p></td>`;
  return `<table class="MsoNormalTable" border="0" cellspacing="0" cellpadding="0" style="border-collapse:collapse;margin:0 0 12px">${`<tr>${head.map(th).join('')}</tr>`}${rows.map(r => `<tr>${r.map((c, i) => td(c, widths && widths[i] === 'r')).join('')}</tr>`).join('')}</table>`;
}

// ---------------------------------------------------------------- Outlook .msg: the body text (for the Teams Distribution email)
function msgBodyText(u8) {
  const dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength), u32 = o => dv.getUint32(o, true), u16 = o => dv.getUint16(o, true);
  const sig = [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1]; if (sig.some((b, i) => u8[i] !== b)) throw new Error('not an Outlook message');
  const ss = 1 << u16(30), mss = 1 << u16(32), nfat = u32(44), dir0 = u32(48), cutoff = u32(56), mf0 = u32(60), nmf = u32(64), dif0 = u32(68), ndif = u32(72);
  const sec = i => u8.subarray((i + 1) * ss, (i + 2) * ss);
  const difat = []; for (let i = 0; i < 109; i++) difat.push(u32(76 + i * 4));
  let s = dif0; for (let k = 0; k < ndif && s < 0xFFFFFFFA; k++) { const b = sec(s), v = new DataView(b.buffer, b.byteOffset, b.byteLength); for (let i = 0; i < ss / 4 - 1; i++) difat.push(v.getUint32(i * 4, true)); s = v.getUint32(ss - 4, true); }
  const fat = []; for (const x of difat.slice(0, nfat)) { if (x >= 0xFFFFFFFA) continue; const b = sec(x), v = new DataView(b.buffer, b.byteOffset, b.byteLength); for (let i = 0; i < ss / 4; i++) fat.push(v.getUint32(i * 4, true)); }
  const chain = (st, F) => { const out = [], seen = new Set(); while (st < 0xFFFFFFFA && !seen.has(st)) { seen.add(st); out.push(st); st = F[st]; } return out; };
  const cat = list => { const out = new Uint8Array(list.reduce((a, b) => a + b.length, 0)); let o = 0; for (const b of list) { out.set(b, o); o += b.length; } return out; };
  const minifat = []; if (nmf) for (const x of chain(mf0, fat)) { const b = sec(x), v = new DataView(b.buffer, b.byteOffset, b.byteLength); for (let i = 0; i < ss / 4; i++) minifat.push(v.getUint32(i * 4, true)); }
  const dir = cat(chain(dir0, fat).map(sec)), dv2 = new DataView(dir.buffer, dir.byteOffset, dir.byteLength), ents = [];
  for (let i = 0; i < dir.length / 128; i++) {
    const o = i * 128, nl = dv2.getUint16(o + 64, true), name = new TextDecoder('utf-16le').decode(dir.subarray(o, o + Math.max(0, nl - 2)));
    ents.push({ name, type: dir[o + 66], left: dv2.getUint32(o + 68, true), right: dv2.getUint32(o + 72, true), child: dv2.getUint32(o + 76, true), start: dv2.getUint32(o + 116, true), size: dv2.getUint32(o + 120, true) });
  }
  const root = ents[0], mini = root.size ? cat(chain(root.start, fat).map(sec)) : new Uint8Array(0);
  const read = e => e.size < cutoff ? cat(chain(e.start, minifat).map(x => mini.subarray(x * mss, (x + 1) * mss))).subarray(0, e.size) : cat(chain(e.start, fat).map(sec)).subarray(0, e.size);
  const top = []; const walk = i => { if (i === 0xFFFFFFFF || i >= ents.length) return; const e = ents[i]; walk(e.left); walk(e.right); top.push(e); };
  walk(root.child);
  const body = top.find(e => e.name === '__substg1.0_1000001F'); if (!body) throw new Error('no text body in this message');
  return new TextDecoder('utf-16le').decode(read(body));
}
/** "Name / Team" pairs from a pasted table, a CSV/Excel sheet (rows) or the email's text (one value per line) */
function distributionPairs(input) {
  const out = [];
  if (Array.isArray(input)) {   // rows of a sheet
    const hi = input.findIndex(r => r && r.some(v => /^(name|agent( name)?|employee)$/i.test(normSpace(v))) && r.some(v => /^(team|team lead(er)?|supervisor|leader|spv|lead)$/i.test(normSpace(v))));
    if (hi < 0) return out;
    const H = input[hi].map(v => normSpace(v).toLowerCase()), ni = H.findIndex(v => /^(name|agent( name)?|employee)$/.test(v)), ti = H.findIndex(v => /^(team|team lead(er)?|supervisor|leader|spv|lead)$/.test(v));
    for (const r of input.slice(hi + 1)) { const n = normSpace(r && r[ni]), t = normSpace(r && r[ti]); if (n && t) out.push([n, t]); }
    return out;
  }
  // a table pasted from Excel keeps its tabs (they are looked for before the spaces are tidied, which would turn them into spaces)
  const raw = String(input).split(/\r?\n/).map(l => l.replace(/[​-‍﻿]/g, ''));
  if (raw.some(l => l.includes('\t'))) { for (const l of raw) { const [a, b] = l.split('\t').map(normSpace); if (a && b && !/^(name|agent( name)?|employee)$/i.test(a)) out.push([a, b]); } return out; }
  const lines = raw.map(normSpace).filter(Boolean);
  const i0 = lines.findIndex((l, i) => /^name$/i.test(l) && /^(team|supervisor|team lead)$/i.test(lines[i + 1] || ''));
  if (i0 < 0) return out;
  for (let i = i0 + 2; i + 1 < lines.length; i += 2) {
    const a = lines[i], b = lines[i + 1];
    if (!a || !b || /^(regards|thanks|best|kind regards)/i.test(a) || a.length > 60 || b.length > 24 || b.split(' ').length > 3 || /@|www\.|http|manager|director|specialist|supervisor\b/i.test(a + ' ' + b)) break;
    out.push([a, b]);
  }
  return out;
}
/** Arabic names in Latin letters are spelt many ways (Yousef / Yousif, Qahtani / Gahtanni, Nour Aldeen / Nouraldeen, Ghanem / Ganim):
    compare their consonants, with Al / Bin joined or dropped */
const nameSkel = w => String(w || '').replace(/gh/g, 'g').replace(/q/g, 'g').replace(/ph/g, 'f').replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1');
function nameToks(s) {
  const t = normName(s).replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean), out = [];
  for (let i = 0; i < t.length; i++) { const w = t[i]; if (['bin', 'ibn', 'bint'].includes(w)) continue; if (['al', 'el'].includes(w) && t[i + 1]) { out.push(w + t[++i]); continue; } out.push(w); }
  return out;
}
/** 0.9 when the first name and the family name (the last one or two words) sound the same */
function distScore(a, b) {
  const A = nameToks(a), B = nameToks(b); if (A.length < 2 || B.length < 2) return 0;
  const sk = x => nameSkel(x), f = sk(A[0]), g = sk(B[0]);
  if (f !== g) return 0;
  const lasts = [A[A.length - 1], A.length >= 3 ? A[A.length - 2] + A[A.length - 1] : null].filter(Boolean).map(sk), rest = new Set();
  for (let i = 1; i < B.length; i++) { rest.add(sk(B[i])); if (i + 1 < B.length) rest.add(sk(B[i] + B[i + 1])); }
  return lasts.some(x => x.length >= 2 && rest.has(x)) ? 0.9 : 0;
}
/** match the pairs to the roster: the agents by name, each team lead (often a first name) to a roster person who is not one of the agents */
function planDistribution(pairs) {
  const R = rosterRows(), agentKeys = new Set(), plan = [], unmatched = [], leads = new Map();
  const sc = (n, p) => Math.max(Core.nameScore(n, p.name), normSpace(p.sys) ? Core.nameScore(n, p.sys) : 0, distScore(n, p.name), normSpace(p.sys) ? distScore(n, p.sys) : 0);
  const findP = n => { let best = null, bs = 0, sec = 0; for (const p of R) { const s = sc(n, p); if (s > bs) { sec = bs; bs = s; best = p; } else if (s > sec) sec = s; } return best && bs >= 0.78 && bs - sec >= 0.06 ? best : null; };
  for (const [n] of pairs) { const p = findP(n); if (p) agentKeys.add(p._id); }
  const leadOf = t => {
    if (leads.has(t)) return leads.get(t);
    const k = normName(t), ks = nameSkel(k), cands = R.filter(p => !agentKeys.has(p._id) && [p.name, p.sys].some(x => normName(x || '').split(' ').some(w => w === k || (k.length >= 4 && w.startsWith(k)) || (ks.length >= 3 && nameSkel(w) === ks))));
    const pref = cands.filter(p => ['MG', 'OP', 'QA', 'TS', 'WF'].includes(normSpace(p.team)));
    const pick = (pref.length === 1 ? pref[0] : cands.length === 1 ? cands[0] : null) || findP(t);
    leads.set(t, pick || null); return pick || null;
  };
  for (const [n, t] of pairs) {
    const p = findP(n), lead = leadOf(t);
    if (!p || !lead) { unmatched.push({ n, t, why: !p ? 'not in the roster' : `team lead "${t}" not found` }); continue; }
    if (p._id === lead._id) { unmatched.push({ n, t, why: 'is their own team lead' }); continue; }
    plan.push({ pid: p._id, name: gname(p) || p.name, spv: lead._id, spvName: gname(lead) || lead.name, was: p.spv || '' });
  }
  return { plan, unmatched, leads: [...leads].map(([t, p]) => ({ t, pid: p ? p._id : '', name: p ? gname(p) || p.name : '' })) };
}
/** the changes made, as { id, before, after } for one Undo (uhPatches) */
function applyDistribution(plan) {
  const L = plan.filter(x => x.was !== x.spv).map(x => ({ id: x.pid, before: { spv: x.was || '' }, after: { spv: x.spv } }));
  for (const x of L) updatePerson(x.id, x.after, { quiet: true });
  refresh(); markFresh('roster', `supervisors for ${plural(plan.length, 'person', 'people')}`); return L;
}

// ---------------------------------------------------------------- what an agent may see: copies in the agent's own (locked) place
/** write one agent's profile, month row and forms for a month: the agent's page reads only these */
async function publishAgent(pid, k, opts = {}) {
  if (!state.db || !Auth.user() || !Auth.STAFF.has(roleNow())) return false;
  const p = state.roster.find(x => x._id === pid); if (!p || !inMyLine(p)) return false;   // a supervisor shares only their own people's pages
  const pp = effP(pid) || p, sp = supOfP(p);
  const prof = { name: gname(pp) || p.name, nid: Core.cleanId(pp.nid) || '', brand: p.brand || '', team: p.team || '', teamName: DEP_NAMES[p.team] || '', email: normSpace(p.email || ''),
    spv: sp ? sp._id : '', spvName: sp ? gname(sp) || sp.name : '', spvEmail: sp ? normSpace(sp.email || '') : '', at: new Date().toISOString() };
  // their annual leave (leavesui.js), which their page counts each day; before the balances are in here, what the agent has stays
  if (lvReady()) { const lv = safeHtml(lvAgentCopy, pid); if (lv) prof.leave = lv; }
  else { try { const cur = await state.db.doc(`agent/${pid}`).get(); const L = cur.exists ? (cur.data() || {}).leave : null; if (L) prof.leave = L; } catch (e) { /* none kept */ } }
  try {
    await state.db.doc(`agent/${pid}`).set(prof);
    if (k) {
      const r = rowOf(pid, k);
      const I = interOf(k, p);
      const q = qRow(k, pid), Q = q ? { callqa: q.eval ? q.eval.callqa ?? null : null, ticketqa: q.eval ? q.eval.ticketqa ?? null : null, cr: q.eval ? q.eval.cr ?? null : null, qobs: q.kpi && q.kpi.qobs != null ? q.kpi.qobs : q.eval ? q.eval.final ?? null : null, crit: (q.crit || []).map(c => ({ type: c.type, n: c.n || 1 })), status: q.status || '' } : null;
      const mtd = mtdProj(pid, k);   // a month still running: where it is heading
      if (r) await state.db.doc(`agent/${pid}/months/${k}`).set({ k, status: monthLocked(k) ? 'final' : 'draft', row: { ...agentRowCopy(r), ...(I ? { inter: I } : {}), ...(Q ? { q: Q } : {}) }, ...(mtd ? { mtd } : {}), objUntil: calDue(k, 'objections'), at: new Date().toISOString(), by: whoNow() });
      for (const f of formsOf(pid, k)) await state.db.doc(`agent/${pid}/forms/${f.id}`).set(formLookup(f.id) || f);
    }
    return true;
  } catch (e) { if (!opts.quiet) toast(`Could not share with the agent (${(e && e.code) || 'error'}).`); return false; }
}
/** the month row an agent sees: their own numbers, without anything about other people */
function agentRowCopy(r) { const o = {}; for (const [k, v] of Object.entries(r)) if (!k.startsWith('_') || k === '_adj') o[k] = v; if (r._el) o.el = r._el; return o; }
async function publishMonthToAgents(k, pids) {
  const all = Auth.folder() ? (await Auth.people()).filter(a => a.role === 'agent' && a.pid) : (await Auth.people()).filter(a => a.role === 'agent' && a.pid);
  const want = new Set(pids || all.map(a => a.pid)); let n = 0;
  for (const a of all) if (want.has(a.pid) && await publishAgent(a.pid, k, { quiet: true })) n++;
  if (!pids && n && state.history[k] && !state.history[k].daily) calAuto(k, 'shared');   // the month-close step "results on the agents' pages"
  return n;
}

// ---------------------------------------------------------------- the Teams Distribution: who is in which supervisor's team
/** show what the distribution changes in the roster's Supervisor column, before it is applied */
function showDistribution(pairs, src) {
  if (!isBuilder()) { toast('The WFM team updates the roster.'); return; }
  const d = planDistribution(pairs), changes = d.plan.filter(x => x.was !== x.spv), same = d.plan.length - changes.length;
  mergePlan = { dist: d, src };
  $('h-confirm').textContent = 'Teams Distribution';
  const lim = (list, f, n = 10) => list.slice(0, n).map(f).join('') + (list.length > n ? `<li class="subtle">and ${list.length - n} more</li>` : '');
  $('confirmBody').innerHTML = `<p style="margin:0">From <b>${esc(src)}</b>: ${plural(pairs.length, 'agent')} in ${plural(new Set(pairs.map(p => p[1])).size, 'team')}.</p>
    <div class="minis"><div><b>${changes.length}</b><span>supervisor changes</span></div><div><b>${same}</b><span>already right</span></div><div><b>${d.unmatched.length}</b><span>not matched</span></div></div>
    <section class="sec"><h3>Team leads</h3><ul class="ilist">${d.leads.map(l => `<li><span class="nm">"${esc(l.t)}"</span><span class="sg">${l.pid ? esc(l.name) : '<span class="bad">not found in the roster</span>'}</span></li>`).join('')}</ul></section>
    ${changes.length ? `<section class="sec"><h3>Changes</h3><ul class="ilist">${lim(changes, x => `<li><span class="nm" dir="auto">${esc(x.name)}</span><span class="sg">${x.was ? `${esc(supName(x.was))} → ` : ''}<b>${esc(x.spvName)}</b></span></li>`)}</ul></section>` : ''}
    ${d.unmatched.length ? `<section class="sec"><h3>Not matched</h3><ul class="ilist">${lim(d.unmatched, u => `<li><span class="nm" dir="auto">${esc(u.n)}</span><span class="sg">${esc(u.t)} · ${esc(u.why)}</span></li>`, 20)}</ul><p class="hint">Fix these in the roster's Supervisor column by hand (start typing the supervisor's name).</p></section>` : ''}
    <p class="hint">Only the Supervisor column changes. People who are not in the distribution keep their supervisor.</p>`;
  $('confirmOk').disabled = !changes.length; $('confirmOk').textContent = changes.length ? `Apply ${plural(changes.length, 'change')}` : 'Nothing to change';
  openDrawer('dConfirm');
}
/** the hire dates in an Outlook message (HR's email with the table in its body); null when it has none */
async function msgJoiningRows(file) {
  try { const rows = Core.parseJoiningText(msgBodyText(new Uint8Array(await file.arrayBuffer()))); return rows.length ? rows : null; } catch (e) { return null; }
}
async function importDistributionMsg(file) {
  let text; try { text = msgBodyText(new Uint8Array(await file.arrayBuffer())); } catch (e) { toast(`${file.name}: ${(e && e.message) || 'could not read the email'}.`); return; }
  const pairs = distributionPairs(text);
  if (!pairs.length) { toast(`${file.name}: no "Name / Team" table in this email.`); return; }
  showDistribution(pairs, file.name);
}
function openDistPaste() {
  if (!isBuilder()) return;
  mergePlan = null; $('h-confirm').textContent = 'Teams Distribution';
  $('confirmBody').innerHTML = `<p style="margin:0">Paste the Name / Team table from the Teams Distribution email (or from Excel), or drop the email (.msg) on Import.</p>
    <textarea id="distText" rows="12" class="cell" placeholder="Name&#9;Team&#10;Lina A.&#9;Omar&#10;…" spellcheck="false"></textarea>
    <p class="hint">Each row: the agent's name, then the team lead (a first name is enough when it is clear who it is). The tool matches both to the roster and shows the changes first.</p>
    <button class="btn primary" id="distRead">Read the table</button>`;
  $('confirmOk').disabled = true; $('confirmOk').textContent = 'Apply';
  openDrawer('dConfirm'); setTimeout(() => $('distText').focus(), 50);
}
$('confirmBody').addEventListener('click', e => {
  if (!e.target.closest('#distRead')) return;
  const pairs = distributionPairs($('distText').value);
  if (!pairs.length) { toast('No Name / Team rows found. Paste the table with its header row (Name, Team).'); return; }
  showDistribution(pairs, 'the pasted table');
});
