// ================================================================ LEAVES: each person's annual leave (the counter is js/leaves.js)
// The WFM team types each person's balance once (HR's figure, on a day: leaves/<person>). From that day the tool adds the days
// earned as each month goes and takes off every day of annual leave on the schedule as soon as it is there, planned days too.
// The schedule's annual leave is kept by month (leaveplan/YYYY-MM) whenever Build holds a Schedule export, so it stays when Build
// moves on; a month's attendance decides its own days (a correction made after the schedule wins). People who join after the
// first balance was typed start from 0 on their joining day. The agents see theirs on their page (the WFM team shares it).
Object.assign(state, { lvBal: {}, lvPlan: {}, lvVer: 0, lvGot: 0, lvQ: '', lvShow: 'all', lvEdit: '', lvPaste: false, lvBusy: false, lvPasteTx: '' });
/** the balances and the schedule's leave have come in from the shared data (both, at least once) */
const lvReady = () => (state.lvGot & 3) === 3;
const canLeaves = () => hasRole('admin', 'wfm', 'user', 'senior');
const canLeaveEdit = () => hasRole('admin', 'wfm', 'user') && !viewing();
const LV_RULES_TEXT = 'Virgin: 21 days a year (1.75 a month), 30 from the 5th anniversary of the joining day (2.5 a month); up to 5 days carried into a new year. FRiENDi and FRiENDi Pay: 30 days a year from the first day; up to 20 carried.';

/** the first day a balance was typed for: whoever joined from that day on starts from 0 on their joining day */
function lvStart() { let s = ''; for (const b of Object.values(state.lvBal)) if (b && Leaves.isDay(b.asOf) && (!s || b.asOf < s)) s = b.asOf; return s; }
/** a person's annual leave days: the attendance of the saved months (and the month in Build) decides its days; the schedule's
    annual leave kept by month the rest */
function lvDaysOf(p) {
  const hist = histFor(p).filter(x => x.r && typeof x.r.d === 'string').map(x => ({ k: x.key, d: x.r.d }));
  const plan = Object.keys(state.lvPlan).map(k => ({ k, days: (((state.lvPlan[k] || {}).days) || {})[p._id] || [] })).filter(x => x.days.length);
  return Leaves.leaveDays(hist, plan);
}
function lvCount(p, today) {
  const b = state.lvBal[p._id], start = lvStart(), joined = normSpace(p.joined || '');
  let open, asOf, from = 'typed';
  if (b && Leaves.isDay(b.asOf) && Number.isFinite(+b.open)) { open = +b.open; asOf = b.asOf; }
  else if (start && Leaves.isDay(joined) && joined >= start) { open = 0; asOf = joined; from = 'joined'; }
  else return null;
  const r = Leaves.balance({ open, asOf, joined, brand: p.brand, days: lvDaysOf(p), today });
  return r ? { ...r, from, by: b ? b.by || '' : '', at: b ? b.at || '' : '' } : null;
}
let lvMemo = { key: '', m: new Map() };
/** a person's annual leave today (null: no balance typed yet) */
function lvOf(p, today = todayIso()) {
  const key = `${state.lvVer}|${state.histVer}|${state.ver}|${state.roster.length}|${today}`;
  if (lvMemo.key !== key) lvMemo = { key, m: new Map() };
  if (!lvMemo.m.has(p._id)) lvMemo.m.set(p._id, lvCount(p, today));
  return lvMemo.m.get(p._id);
}
/** the people the Leaves tab lists: the roster, without the people who left */
const lvPeople = () => rosterRows().filter(p => p.status !== 'Inactive');
const lvNid = p => Core.cleanId(p.nid) || Core.cleanId((effP(p._id) || {}).nid) || '';

// ---------------------------------------------------------------- the schedule's annual leave, kept by month
let lvPlanT = 0;
/** after Build counts a month: the Schedule export's annual leave is kept in the shared data (a moment later, once) */
function lvPlanSoon() {
  if (!state.db || !isBuilder() || viewing() || !state.slots.schedule) return;
  clearTimeout(lvPlanT); lvPlanT = setTimeout(lvPlanSave, 2500);
}
const lvSortDays = o => Object.fromEntries(Object.keys(o || {}).sort().map(k => [k, [...(o[k] || [])].sort((a, b) => a - b)]));
function lvPlanSave() {
  const S = state.slots.schedule; if (!state.db || !isBuilder() || viewing() || !S || upLoading()) return;
  const segs = []; for (const d of S.dets) for (const x of (d.data && d.data.segs) || []) segs.push({ name: String(x.name || '').replace(/\s*\((inactive|deleted)\)\s*$/i, ''), code: x.code, s: x.s });
  const F = Leaves.fromSchedule(segs), byName = new Map();
  for (const [n, M] of F.names) byName.set(normName(n), M);
  const seenBy = new Map(); for (const [n, K] of F.seen) seenBy.set(normName(n), K);
  const per = new Map(), on = new Map();   // month -> { person: [days] } and the people on that month's schedule, matched to the roster as the attendance matches them
  for (const p of rosterRows()) {
    const key = normName(normSpace(p.sys) ? p.sys : p.name), M = byName.get(key);
    for (const k of seenBy.get(key) || []) { if (!on.has(k)) on.set(k, []); on.get(k).push(p._id); }
    if (M) for (const [k, days] of M) { if (!per.has(k)) per.set(k, {}); per.get(k)[p._id] = [...days].sort((a, b) => a - b); }
  }
  let n = 0;
  for (const [k, cov] of F.months) {
    const old = state.lvPlan[k], now = { from: cov.from, to: cov.to, days: per.get(k) || {}, seen: on.get(k) || [] };
    if (!old && !Object.keys(now.days).length) continue;   // nobody's annual leave in a month never kept: nothing to keep
    const M = Leaves.mergeMonth(old, now);
    if (old && old.from === M.from && old.to === M.to && JSON.stringify(lvSortDays(old.days)) === JSON.stringify(lvSortDays(M.days))) continue;
    const body = { k, from: M.from, to: M.to, days: lvSortDays(M.days), at: new Date().toISOString(), by: whoNow() };
    state.lvPlan[k] = body; n++;
    queueWrite('leaveplan/' + k, () => state.db.doc('leaveplan/' + k).set(body)).catch(() => {});
  }
  if (n) { state.lvVer++; if (state.ws === 'wfm' && state.wfmTab === 'leaves') renderWs(); }
}

// ---------------------------------------------------------------- typing balances (with Undo)
function lvPut(pid, body) {
  if (body) state.lvBal[pid] = body; else delete state.lvBal[pid];
  state.lvVer++;
  if (state.db) queueWrite('leaves/' + pid, () => (body ? state.db.doc('leaves/' + pid).set(body) : state.db.doc('leaves/' + pid).delete())).catch(() => {});
}
/** several balances at once (one Undo): set: Map(person -> body or null) */
function lvSetMany(set, what) {
  const was = new Map([...set.keys()].map(pid => [pid, state.lvBal[pid] ? { ...state.lvBal[pid] } : null]));
  const put = M => { for (const [pid, b] of M) lvPut(pid, b && { ...b }); state.lvEdit = ''; renderWs(); };
  put(set);
  undoable(what, { keys: [...set.keys()].map(pid => 'leaves/' + pid), can: canLeaveEdit, undo: () => put(was), redo: () => put(set) });
}
function lvSave(pid, open, asOf) {
  const p = state.roster.find(x => x._id === pid); if (!p) return false;
  const body = open == null ? null : { open: Leaves.r2(open), asOf, at: new Date().toISOString(), by: whoNow() };
  lvSetMany(new Map([[pid, body]]), body ? `Annual leave of ${p.name}: ${Leaves.fmt(body.open)} on ${Forms.fmtDate(asOf)}` : `Annual leave balance of ${p.name} removed`);
  lvShareOne(pid);
  return true;
}
/** a balance typed or pasted: a number from -60 to 120 days */
const lvNum = s => { const t = String(s ?? '').trim(); if (!/^-?\d+(\.\d+)?$/.test(t)) return null; const v = +t; return v >= -60 && v <= 120 ? v : null; };
/** HR's balances pasted from Excel: a National ID and a balance on each line (other columns are passed over) */
function lvParse(tx) {
  const R = lvPeople(), byId = new Map(); for (const p of R) { const id = lvNid(p); if (id) byId.set(id, p); }
  const ok = [], unknown = [], bad = [], seen = new Set();
  for (const line of String(tx || '').split(/\r?\n/)) {
    const s = line.trim(); if (!s) continue;
    const m = s.match(/(?:^|[^\d.])(\d{6,})(?![\d.])/); if (!m) { bad.push(s); continue; }
    const id = Core.cleanId(m[1]) || m[1], rest = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length);
    const nums = (rest.match(/-?\d+(?:\.\d+)?/g) || []).filter(x => !/^\d{6,}$/.test(x)), v = nums.length ? lvNum(nums[nums.length - 1]) : null;
    if (v == null) { bad.push(s); continue; }
    const p = byId.get(id); if (!p) { unknown.push(id); continue; }
    if (seen.has(p._id)) continue; seen.add(p._id);
    ok.push({ p, v });
  }
  return { ok, unknown, bad };
}
function lvPasteApply() {
  const day = ($('lvPasteDay') || {}).value || todayIso(), P = lvParse(state.lvPasteTx);
  if (!Leaves.isDay(day) || day > todayIso()) { toast('Choose the day of the balances: today or a day before.'); return; }
  if (!P.ok.length) { toast('No line has a National ID from the roster and a balance.'); return; }
  const at = new Date().toISOString(), by = whoNow();
  lvSetMany(new Map(P.ok.map(({ p, v }) => [p._id, { open: Leaves.r2(v), asOf: day, at, by }])), `Annual leave balances of ${plural(P.ok.length, 'person', 'people')} on ${Forms.fmtDate(day)}`);
  state.lvPaste = false; state.lvPasteTx = ''; renderWs();
}

// ---------------------------------------------------------------- the agents' pages
/** what an agent's page gets: the balance and its day, the joining day, the brand and their own leave days from that day on (the
    page counts the balance each day it is opened, so the days earned stay current between two shares) */
function lvAgentCopy(pid) {
  const p = state.roster.find(x => x._id === pid); if (!p) return null;
  const L = lvOf(p); if (!L) return null;
  return { open: L.open, asOf: L.asOf, joined: Leaves.isDay(p.joined) ? p.joined : '', brand: normSpace(p.brand || ''), days: [...L.taken, ...L.planned], at: new Date().toISOString() };
}
async function lvAgentPids() { try { return new Set((await Auth.people()).filter(a => a.role === 'agent' && a.pid).map(a => a.pid)); } catch (e) { return new Set(); } }
/** one person's balance changed: their page has it at once, when they have an account */
async function lvShareOne(pid) { if (!state.db || !canLeaveEdit()) return; if ((await lvAgentPids()).has(pid)) publishAgent(pid, null, { quiet: true }); }
async function lvShareAll() {
  if (!state.db || !canLeaveEdit() || state.lvBusy) return;
  if (!lvReady()) { toast('The balances are still coming in from the shared data: share in a moment.'); return; }
  state.lvBusy = true; renderWs();
  let n = 0, none = 0;
  try {
    for (const pid of await lvAgentPids()) { const p = state.roster.find(x => x._id === pid); if (!p || !lvOf(p)) { none++; continue; } if (await publishAgent(pid, null, { quiet: true })) n++; }
  } finally { state.lvBusy = false; }
  toast(n ? `Shared with ${plural(n, 'agent')}: their page shows their annual leave${none ? ` (${plural(none, 'agent')} without a balance yet)` : ''}.` : 'No agent with an account has a balance yet.');
  renderWs();
}

// ---------------------------------------------------------------- the Leaves tab
const lvDays = L => L.map(s => Forms.fmtDate(s)).join(', ');
const lvYearEndSoon = () => new Date().getMonth() >= 9;   // October to December: what would go on 31 December is told
function lvRowHtml(p, L, ed) {
  const j = Leaves.isDay(p.joined) ? Forms.fmtDate(p.joined) : '', id = esc(p._id);
  const who = `<button class="linkbtn nm" data-open="${id}" dir="auto">${esc(p.name)}</button><small class="lvsub">${esc([normBrand(p.brand), p.team].filter(x => x && x !== '–').join(' · ') || '–')}</small>`;
  if (state.lvEdit === p._id && ed) return `<tr class="lvediting"><td>${who}</td><td colspan="7">${lvFormHtml(p, L)}</td></tr>`;
  const rule = Leaves.ruleOf(p.brand), flags = [];
  if (!rule.known) flags.push(`<span class="pill warn" title="The roster's brand is not Virgin, FRiENDi or FRiENDi Pay">brand: counted as Virgin</span>`);
  if (L && L.noJoin) flags.push('<span class="pill warn" title="Virgin: 30 days from the 5th anniversary of the joining day">no joining day: 21 days</span>');
  const year = L ? `${L.year}${L.longFrom ? `<small class="lvsub">30 from ${esc(Forms.fmtDate(L.longFrom))}</small>` : ''}` : `${rule.after && Leaves.isDay(p.joined) && Leaves.anniversary(p.joined, rule.after) <= todayIso() ? rule.long : rule.year}`;
  const typed = !L ? '<span class="subtle">–</span>' : L.from === 'joined' ? `0<small class="lvsub">from joining, ${esc(Forms.fmtDate(L.asOf))}</small>` : `${esc(Leaves.fmt(L.open))}<small class="lvsub" title="${esc(L.by ? `Typed by ${L.by}${L.at ? ', ' + fmtWhen(L.at) : ''}` : '')}">on ${esc(Forms.fmtDate(L.asOf))}</small>`;
  const lapse = L && lvYearEndSoon() && L.yearEnd.lapse > 0 ? `<small class="lvsub warn" title="Above the ${L.carry} days carried into ${+L.yearEnd.day.slice(0, 4) + 1}, if no more leave is planned before 31 December">${esc(Leaves.fmt(L.yearEnd.lapse))} would go on 31 Dec</small>` : '';
  const act = ed ? `<button class="btn sm${L ? '' : ' primary'}" data-lvedit="${id}">${L ? 'Edit' : 'Type balance'}</button>` : '';
  return `<tr${L && L.balance < 0 ? ' class="lvneg"' : ''}><td>${who}${flags.length ? `<span class="lvflags">${flags.join('')}</span>` : ''}</td><td>${j ? esc(j) : '<span class="subtle">–</span>'}</td><td class="r num">${year}</td><td class="r num">${typed}</td>`
    + `<td class="r num">${L ? '+' + esc(Leaves.fmt(L.earned)) : '–'}${L && L.lapsed ? `<small class="lvsub">${esc(Leaves.fmt(L.lapsed))} went at a year end</small>` : ''}</td>`
    + `<td class="r num"${L && L.taken.length ? ` title="${esc(lvDays(L.taken))}"` : ''}>${L ? L.taken.length : '–'}</td><td class="r num"${L && L.planned.length ? ` title="${esc(lvDays(L.planned))}"` : ''}>${L ? L.planned.length : '–'}</td>`
    + `<td class="r num lvbal">${L ? `<b>${esc(Leaves.fmt(L.balance))}</b>${lapse}` : '<span class="subtle">no balance yet</span>'}</td><td class="r">${act}</td></tr>`;
}
function lvFormHtml(p, L) {
  const b = state.lvBal[p._id], t = todayIso();
  return `<form class="lvform" data-lvform="${esc(p._id)}" novalidate><label>Balance (days)<input type="number" name="open" step="0.25" min="-60" max="120" inputmode="decimal" value="${esc(b ? String(b.open) : '')}" required aria-label="Balance in days"></label>`
    + `<label>On<input type="date" name="asOf" value="${esc(t)}" max="${esc(t)}" required aria-label="The day of the balance"></label>`
    + `<span class="lvformbtns"><button class="btn sm primary" type="submit">Save</button><button class="btn sm" type="button" data-lvcancel>Cancel</button>${b ? '<button class="btn sm ghost" type="button" data-lvremove>Remove the balance</button>' : ''}</span>`
    + `<p class="lverr" role="alert" hidden></p><p class="hint">HR's balance at the start of that day, before any leave from it on. From it the tool adds the days earned and takes off the annual leave on the schedule from that day on.${L ? ` Now: ${esc(Leaves.fmt(L.balance))} days.` : ''}</p></form>`;
}
function lvPasteHtml() {
  const P = lvParse(state.lvPasteTx), t = todayIso();
  const prev = !state.lvPasteTx.trim() ? '' : `<p class="hint">${P.ok.length ? `${plural(P.ok.length, 'person', 'people')} found` : 'Nobody found yet'}${P.unknown.length ? ` · ${plural(P.unknown.length, 'National ID')} not on the roster (${esc(P.unknown.slice(0, 5).join(', '))}${P.unknown.length > 5 ? '…' : ''})` : ''}${P.bad.length ? ` · ${plural(P.bad.length, 'line')} without an ID and a balance` : ''}</p>`;
  return `<section class="card lvpaste"><h2>Paste balances</h2><p class="cap">From HR's Excel: the National ID and the balance, one person a line (other columns are passed over). Each balance replaces the one typed before.</p>
    <div class="lvform"><label>Balances on<input type="date" id="lvPasteDay" value="${esc(t)}" max="${esc(t)}" aria-label="The day of the balances"></label></div>
    <textarea class="cell lvtx" id="lvPasteTx" rows="6" spellcheck="false" placeholder="1000000001&#9;12.5&#10;1000000002&#9;7" aria-label="National IDs and balances">${esc(state.lvPasteTx)}</textarea><div id="lvPastePrev">${prev}</div>
    <div class="acts"><button class="btn" type="button" data-lvpaste>Close</button><button class="btn primary" type="button" data-lvapply${P.ok.length ? '' : ' disabled'}>Save ${P.ok.length ? plural(P.ok.length, 'balance') : 'the balances'}</button></div></section>`;
}
const LV_SHOW = [['all', 'Everyone'], ['none', 'No balance yet'], ['neg', 'Below zero'], ['planned', 'Leave planned']];
function renderLeavesWs() {
  const body = $('wfmBody'); if (!body || state.ws !== 'wfm' || state.wfmTab !== 'leaves') return;
  const ed = canLeaveEdit() && !!state.db;
  $('wfmBar').innerHTML = `<div class="wsacts">${ed ? `<button class="btn sm" data-lvpaste aria-pressed="${state.lvPaste}"><svg width="14" height="14" aria-hidden="true"><use href="#i-up"/></svg>Paste balances</button><button class="btn sm" data-lvshare${state.lvBusy ? ' disabled' : ''}>${state.lvBusy ? '<span class="spin" aria-hidden="true"></span>Sharing…' : 'Share with the agents'}</button>` : ''}</div>`;
  if (!state.db) { body.innerHTML = emptyCard('Leave balances live in the shared data', 'Open the shared data first: the balances the WFM team types and the schedule\'s annual leave are kept there, for the whole team and the agents.'); return; }
  const all = lvPeople().map(p => ({ p, L: lvOf(p) })), q = normName(state.lvQ);
  const has = all.filter(x => x.L), none = all.length - has.length, neg = has.filter(x => x.L.balance < 0).length, planned = has.reduce((s, x) => s + x.L.planned.length, 0);
  const show = LV_SHOW.some(([v]) => v === state.lvShow) ? state.lvShow : 'all';
  const L = all.filter(x => (show === 'all' || (show === 'none' ? !x.L : show === 'neg' ? x.L && x.L.balance < 0 : x.L && x.L.planned.length))
    && (!q || normName(`${x.p.name} ${x.p.sys || ''} ${lvNid(x.p)} ${x.p.team || ''} ${normBrand(x.p.brand)}`).includes(q))).sort((a, b) => String(a.p.name).localeCompare(String(b.p.name)));
  const months = Object.keys(state.lvPlan).sort(), cov = months.length ? `${ymLabel(months[0])}${months.length > 1 ? ` to ${ymLabel(months[months.length - 1])}` : ''}` : 'none yet: build a month with its Schedule export';
  const tiles = tileW(String(all.length), 'people', `${has.length} with a balance`) + tileW(String(none), 'no balance yet', none ? 'type it once, or paste HR\'s list' : 'every balance is typed', none ? 'alert' : '')
    + tileW(String(planned), 'planned days', 'on the schedule, already taken off') + tileW(String(neg), 'below zero', neg ? 'more leave than earned' : 'nobody', neg ? 'alert' : '') + tileW(String(months.length), months.length === 1 ? 'month of schedule' : 'months of schedule', cov);
  const keep = document.activeElement && document.activeElement.id === 'lvQ' ? document.activeElement.selectionStart : null;
  body.innerHTML = `<div class="tiles wstiles">${tiles}</div>${state.lvPaste && ed ? lvPasteHtml() : ''}
    <div class="card"><div class="cardhead"><div><h2>Annual leave · ${esc(Forms.fmtDate(todayIso()))}</h2><p class="cap">${esc(LV_RULES_TEXT)} The days are earned as each month goes. A day of annual leave on the schedule comes off as soon as it is there, planned days too; a saved month's attendance decides its own days. On 31 December, what is above the carry goes.${lvStart() ? ` Whoever joined from ${esc(Forms.fmtDate(lvStart()))} on starts from 0 on their joining day.` : ''}</p></div>
    <div class="toolbar"><input type="search" id="lvQ" value="${esc(state.lvQ)}" placeholder="Search name, ID or team" aria-label="Search"><div class="seg sm" role="group" aria-label="Show">${LV_SHOW.map(([v, l]) => `<button data-lvshow="${v}" aria-pressed="${show === v}">${esc(l)}</button>`).join('')}</div></div></div>
    <div class="tablewrap restab lvtab"><table><thead><tr><th>Person</th><th>Joined</th><th class="r">Days a year</th><th class="r">Balance typed</th><th class="r">Earned since</th><th class="r">Taken</th><th class="r">Planned</th><th class="r">Balance</th><th class="r"><span class="sr">Edit</span></th></tr></thead><tbody>
    ${L.map(x => lvRowHtml(x.p, x.L, ed)).join('') || '<tr><td colspan="9" class="empty">Nobody matches.</td></tr>'}
    </tbody></table></div></div>`;
  if (keep != null) { const i = $('lvQ'); if (i) { i.focus(); i.setSelectionRange(keep, keep); } }
  const f = body.querySelector('.lvediting [name="open"]'); if (f && document.activeElement === document.body) f.focus();
  reveal(body);
}
function lvFormSubmit(form) {
  const pid = form.dataset.lvform, err = form.querySelector('.lverr'), v = lvNum(form.elements.open.value), day = form.elements.asOf.value;
  const say = m => { if (err) { err.textContent = m; err.hidden = false; } };
  if (v == null) return say('Type the balance in days: a number from -60 to 120 (12.5 for twelve and a half).');
  if (!Leaves.isDay(day) || day > todayIso()) return say('Choose the day of the balance: today or a day before.');
  lvSave(pid, v, day);
}
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('[data-lvedit], [data-lvcancel], [data-lvremove], [data-lvpaste], [data-lvapply], [data-lvshare], [data-lvshow]'); if (!t) return;
  if (t.matches('[data-lvshow]')) { state.lvShow = t.dataset.lvshow; renderWs(); return; }
  if (!canLeaveEdit()) return;
  if (t.matches('[data-lvedit]')) { state.lvEdit = t.dataset.lvedit; renderWs(); const f = $('wfmBody').querySelector('.lvediting [name="open"]'); if (f) f.focus(); }
  else if (t.matches('[data-lvcancel]')) { const pid = state.lvEdit; state.lvEdit = ''; renderWs(); const b = $('wfmBody').querySelector(`[data-lvedit="${CSS.escape(pid)}"]`); if (b) b.focus(); }
  else if (t.matches('[data-lvremove]')) { const f = t.closest('[data-lvform]'); if (f) lvSave(f.dataset.lvform, null, ''); }
  else if (t.matches('[data-lvpaste]')) { state.lvPaste = !state.lvPaste; renderWs(); const x = $('lvPasteTx'); if (x) x.focus(); }
  else if (t.matches('[data-lvapply]')) lvPasteApply();
  else if (t.matches('[data-lvshare]')) lvShareAll();
});
document.addEventListener('submit', e => { const f = e.target.closest && e.target.closest('[data-lvform]'); if (!f) return; e.preventDefault(); if (canLeaveEdit()) lvFormSubmit(f); });
document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; const f = e.target.closest && e.target.closest('[data-lvform]'); if (!f) return; e.preventDefault(); e.stopPropagation(); const pid = state.lvEdit; state.lvEdit = ''; renderWs(); const b = $('wfmBody').querySelector(`[data-lvedit="${CSS.escape(pid)}"]`); if (b) b.focus(); }, true);
document.addEventListener('input', e => {
  if (e.target.id === 'lvQ') { state.lvQ = e.target.value; renderWs(); return; }
  if (e.target.id === 'lvPasteTx') {
    state.lvPasteTx = e.target.value; const P = lvParse(state.lvPasteTx), prev = $('lvPastePrev'), b = document.querySelector('[data-lvapply]');
    if (prev) prev.innerHTML = !state.lvPasteTx.trim() ? '' : `<p class="hint">${P.ok.length ? `${plural(P.ok.length, 'person', 'people')} found` : 'Nobody found yet'}${P.unknown.length ? ` · ${plural(P.unknown.length, 'National ID')} not on the roster (${esc(P.unknown.slice(0, 5).join(', '))}${P.unknown.length > 5 ? '…' : ''})` : ''}${P.bad.length ? ` · ${plural(P.bad.length, 'line')} without an ID and a balance` : ''}</p>`;
    if (b) { b.disabled = !P.ok.length; b.textContent = `Save ${P.ok.length ? plural(P.ok.length, 'balance') : 'the balances'}`; }
  }
});

// ---------------------------------------------------------------- the agent's page: their annual leave
/** runs of days next to each other: one leave each (taken, planned, or now: today inside it) */
function lvRuns(days, today) {
  const out = []; let cur = null;
  for (const s of [...days].sort()) {
    const prev = cur && cur.to, next = prev ? new Date(Date.UTC(+prev.slice(0, 4), +prev.slice(5, 7) - 1, +prev.slice(8, 10) + 1)).toISOString().slice(0, 10) : '';
    if (cur && s === next) { cur.to = s; cur.n++; } else { cur = { from: s, to: s, n: 1 }; out.push(cur); }
  }
  for (const r of out) r.when = r.to <= today ? 'taken' : r.from > today ? 'planned' : 'now';
  return out;
}
/** the card on the agent's page, counted today from what the WFM team shared (in the agent's language) */
function meLeaveHtml(S) {
  if (!S || !Leaves.isDay(S.asOf)) return '';
  const today = todayIso(), L = Leaves.balance({ open: S.open, asOf: S.asOf, joined: S.joined, brand: S.brand, days: S.days, today }); if (!L) return '';
  const f = Leaves.fmt, runs = lvRuns([...L.taken, ...L.planned], today);
  const tile = (b, l, s, cls) => `<div class="tile ${cls || ''}"><span class="tl">${esc(l)}</span><b class="num">${esc(b)}</b>${s ? `<span class="ts">${esc(s)}</span>` : ''}</div>`;
  const tiles = tile(f(L.balance), T('days left'), L.planned.length ? T('planned days already taken off') : '', L.balance < 0 ? 'alert' : '')
    + tile(String(L.year), T('days a year'), L.longFrom ? T('30 from {d}', { d: fmtDateT(L.longFrom) }) : '')
    + tile('+' + f(L.earned), T('earned since {d}', { d: fmtDateT(L.asOf) }), T('balance then: {n}', { n: f(L.open) }))
    + tile(String(L.taken.length), T('days taken'), '') + tile(String(L.planned.length), T('days planned'), '');
  const lapse = lvYearEndSoon() && L.yearEnd.lapse > 0 ? `<p class="hint warn">${esc(T('About {n} days would go on 31 December: up to {c} days carry into the new year.', { n: f(L.yearEnd.lapse), c: L.carry }))}</p>` : '';
  const when = { taken: T('Taken'), planned: T('Planned'), now: T('On leave now') };
  const li = r => `<li><span class="nm">${esc(r.from === r.to ? fmtDateT(r.from) : `${fmtDateT(r.from)} – ${fmtDateT(r.to)}`)}</span><span class="sg">${esc(r.n === 1 ? T('1 day') : T('{n} days', { n: r.n }))}</span><span class="sp"></span><span class="fst ${r.when}">${esc(when[r.when])}</span></li>`;
  // the leave to come (and the one now) in full; the leave taken folded, the newest first
  const up = runs.filter(r => r.when !== 'taken'), past = runs.filter(r => r.when === 'taken').reverse();
  const list = (up.length ? `<ul class="ilist lvruns">${up.map(li).join('')}</ul>` : `<p class="subtle">${esc(T('No planned annual leave on the schedule.'))}</p>`)
    + (past.length ? `<details class="lvpast"><summary>${esc(T('Taken since {d}: {n}', { d: fmtDateT(L.asOf), n: L.taken.length === 1 ? T('1 day') : T('{n} days', { n: L.taken.length }) }))}</summary><ul class="ilist lvruns">${past.map(li).join('')}</ul></details>` : '');
  return `<section class="card lvcard" id="meLeave"><h2>${esc(T('Annual leave'))}</h2><div class="tiles wstiles">${tiles}</div>${lapse}${list}<p class="hint">${esc(T('Up to {c} days carry into a new year. Ask for leave in Genesys as before: it shows here once it is on the schedule and the WFM team shares it.', { c: L.carry }))}</p></section>`;
}
