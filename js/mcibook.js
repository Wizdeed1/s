// ---------------------------------------------------------------- the incentive workbook for higher management (Master Document 6.3)
// "Member Care Monthly incentive - <Mon> <YYYY>.xlsx" (WriterMCI): the final October 2026 workbook's 15 sheets, filled from the month as
// the final result form has it (rowsByPid: a draft month scored again with today's inputs, or the final month with the senior
// manager's decisions), the quality team's EVAL and DRC-CSAT, the month's figures, the incentive list and who signs (R24). Built on
// the Build page (its own button, and Build all) and in the month close's stage E, and kept in Saved workbooks like the other builds.
// Nothing else is stored.

/** the incentive list's people in a month (the Virgin and FRiENDi sheets and the approval form): their pids, in the list's order */
const mciListPids = k => { const map = k ? rowsByPid(k) : new Map(); return incListNow().map(it => it.pid).filter(pid => pid && map.has(pid)); };
/** why the workbook cannot be built for a month ('' when it can) */
function mciBlocker(k) {
  if (!k || !monthData(k)) return `${k ? ymLabel(k) : 'The month'} is not in the history yet: build the month first`;
  if (!rowsByPid(k).size) return `nobody in ${ymLabel(k)}'s results is in the roster`;
  if (!mciListPids(k).length) return incListNow().some(it => it.pid) ? `nobody on the incentive list is in ${ymLabel(k)}'s results` : 'the incentive list is empty (the senior manager adds the people on the month close)';
  return '';
}
/** the people of a month whose AHT is over an hour: no handle time (21 December 2026: a value of many hours was once read for one agent and
    went to the AHT sheet as it was). The workbook still shows it as read; the Build page names them, to be checked before it goes out */
function mciLongAht(k) {
  const map = k && monthData(k) ? rowsByPid(k) : new Map(), out = [];
  for (const [pid, r] of map) if (typeof r.aht === 'number' && r.aht > 3600) { const p = state.roster.find(x => x._id === pid); out.push({ name: p ? gname(effP(pid) || p) || p.name : pid, sec: r.aht }); }
  return out.sort((a, b) => b.sec - a.sec);
}
/** Build all: why the workbook will not be among its files ('' when it will). Build all puts the month in the history first, so until
    the month is there only the incentive list can stop it */
function mciWhyAll(k) { return monthData(k) ? mciBlocker(k) || mciGateWhy(k) : incListNow().some(it => it.pid) ? '' : 'the incentive list is empty (the senior manager adds the people on the month close)'; }
/** the people of the workbook whose data is not complete (22 December 2026, the WFM team's decision: the workbook is not made until it
    is complete for everyone): [{ pid, id, name, team, what: [the KPIs of their scorecard with no value] }], by team then name. A KPI
    typed NA (it does not apply to them) is complete. { brand } too */
function mciMissing(k) {
  const md = k && !mciBlocker(k) ? mciModel(k) : null; if (!md) return [];
  const out = [];
  for (const q of md.people) {
    const c = md.cards[q.card]; if (!c || !Array.isArray(c.kpis)) continue;
    const what = c.kpis.filter(kk => q.vals[kk.id] == null).map(kk => kk.name);
    if (what.length) out.push({ pid: q.pid, id: q.id, name: q.name, brand: q.brand, team: q.dep || q.card, what });
  }
  return out.sort((a, b) => a.team.localeCompare(b.team) || a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
}
/** why the gate keeps the workbook back ('' when everyone is complete) */
function mciGateWhy(k) { const L = mciMissing(k); return L.length ? `the data of ${plural(L.length, 'employee')} is not complete yet (${L.slice(0, 3).map(x => `${x.name}: ${x.what.join(', ')}`).join('; ')}${L.length > 3 ? '; …' : ''})` : ''; }
/** the month as plain data for WriterMCI: everyone in the month's rows (the data sheets), those with a card with each KPI's value,
    rank and weight as Cadence scored them (the department sheets), the incentive list's people (the Virgin and FRiENDi sheets) */
function mciModel(k) {
  if (mciBlocker(k)) return null;
  const [y, m] = k.split('-').map(Number), ND = Core.daysIn(y, m), CNT = countFor(k), map = rowsByPid(k), cards = curCards(k).teams || {};
  const num = v => (typeof v === 'number' && Number.isFinite(v) ? v : null), P = pid => state.roster.find(x => x._id === pid) || null;
  const idOf = p => { const pp = effP(p._id) || p; return Core.cleanId(pp.nid) || normSpace(pp.nid) || ''; };
  const nameOf = p => gname(effP(p._id) || p) || normSpace(p.name);
  const spvOf = p => { const s = p.spv ? P(p.spv) : null; return s ? (nameOf(s).split(' ')[0] || '') : ''; };
  const all = new Map(), att = [], aht = [], adh = [];
  for (const [pid, r] of map) {
    const p = P(pid); if (!p) continue;
    const id = idOf(p), name = nameOf(p), brand = normBrand(p.brand), dep = normSpace(p.team);
    // the data sheets: everyone in the month, each day's code as the month has it (with the supervisors' corrections)
    const days = daysOfRow(r, ND), cd = Kpi.countDays(days, CNT);
    const typed = num(((state.khand[k] || {})[pid] || {}).tardy);   // Tardiness typed by hand (a correction): the attendance sheet says the same
    att.push({ id, name, team: brand, dep, days, tardy: typed ?? (num(r.tardy) || 0), counts: CNT.sched.map(c => cd.byCode[c] || 0), attend: cd.attended, sched: cd.sched, actual: cd.counted, extra: cd.extra });
    if (num(r.aht) != null) aht.push({ id, name, team: brand, sec: r.aht });
    if (num(r.adh) != null) adh.push({ id, name, team: brand, avg: r.adh });
    // a person's KPIs as their row keeps them: [name, weight %, target, result, rank, band] in the card's order, and the values
    const ck = cardKeyOf(p, k), card = ck ? cards[ck] : null, T = card && Array.isArray(r.kpi) && r.kpi.length === card.kpis.length ? r.kpi : null;
    const kx = r.kx || {}, mm = kx.mm || CNT.missing, kv = r.kv || {}, vals = {}, ranks = {}, weights = {};
    if (card) card.kpis.forEach((kk, i) => {
      const t = T ? T[i] : null, na = !!t && t[3] === Kpi.fmtVal(kk, Kpi.NA), rk = t ? num(t[4]) : null;
      vals[kk.id] = na ? 'NA' : num(kv[kk.id]);
      ranks[kk.id] = rk != null ? rk : t && !na && mm === 'rank1' ? 1 : null;   // a KPI with no value ranks 1 when the rules say so
      weights[kk.id] = t && num(t[1]) != null ? t[1] / 100 : +kk.weight || 0;
    });
    const el = r._el || (Array.isArray(r.inelig) && r.inelig.length ? { ok: false, why: r.inelig } : null), ok = !el || el.ok !== false;
    const sp = spvOf(p);
    all.set(pid, { pid, id, name, brand, dep, card: card ? ck : '', base: num(kx.b) ?? num(r.base) ?? baseOf(p, r, k), team: brand === 'Virgin' ? sp || 'Management' : dep, spv: sp,
      vals, ranks, weights, finalRank: num(r.fr), finalPct: num(r.fin), sched: num(r.ks), actual: num(r.ka),
      daysPct: num(kx.dp) ?? (num(r.ks) ? (num(r.ka) || 0) / r.ks : null), target: num(r.kt), earned: ok ? num(r.earned) : 0,
      earnedCalc: num(r.earnedCalc) ?? num(r.earned), ok, why: ok ? '' : (el.why || []).join('; ') || 'Not eligible' });
  }
  const people = [...all.values()].filter(x => x.card);
  // R24: the list's Virgin people by final %, highest first; its FRiENDi people by name
  const byName = (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
  const L = mciListPids(k).map(pid => all.get(pid)).filter(Boolean);
  const virgin = L.filter(x => x.brand === 'Virgin').sort((a, b) => (b.finalPct ?? -1) - (a.finalPct ?? -1) || byName(a, b));
  const friendi = L.filter(x => x.brand !== 'Virgin').sort(byName);
  // NPS: each agent's DRC-CSAT as it was ranked (one value for every agent until each has their own, R23)
  const nps = people.filter(x => typeof x.vals.csat === 'number').map(x => ({ id: x.id, name: x.name, final: x.vals.csat }));
  // QA results and the leaders' quality table: the quality team's EVAL for the month
  const Q = state.quality[k] || {}, qa = [], lq = [];
  for (const pid of Object.keys(Q.rows || {})) {
    const p = P(pid), q = qRow(k, pid); if (!p || !q) continue;
    const kp = q.kpi || {}, x = { calls: num(kp.qobs), cr: num(kp.fcr), tkt: num(kp.emp) }; if (x.calls == null && x.cr == null && x.tkt == null) continue;
    const dep = normSpace(p.team), brand = normBrand(p.brand);
    qa.push({ id: idOf(p), name: nameOf(p), team: ['SM', 'TS'].includes(dep) ? dep : brand === 'Virgin' ? 'Virgin' : 'FRiENDi', ...x });
  }
  for (const [pid, l] of Object.entries(Q.leaders || {})) {
    const p = P(pid); if (!p || !l) continue; const it = l.items || {};
    lq.push({ id: idOf(p), name: nameOf(p), items: [...LEADER_ITEMS.map(([id]) => num(it[id])), ...Array(7).fill(null)] });
  }
  // the month's figures (6.5), one per brand, as typed on Import › Resolve; DRC-CSAT is the quality team's one number (R23)
  const FX = state.kfig[k] || {}, fv = (id, b) => num(FX[id] && FX[id][b]);
  const brands = id => { const v = ['Virgin', 'Friendi', 'Friendi Pay'].map(b => fv(id, b)).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
  const figs = { 'qos:Virgin': fv('fqos', 'Virgin'), 'qos:Friendi': fv('fqos', 'Friendi'), qos: fv('fqos', 'all'),
    'aht:Virgin': fv('aht', 'Virgin'), 'aht:Friendi': fv('aht', 'Friendi'), aht: fv('aht', 'all'),
    'sla:Virgin': fv('sl', 'Virgin'), 'sla:Friendi': fv('sl', 'Friendi'), 'sla:Friendi Pay': fv('sl', 'Friendi Pay'), sla: fv('sl', 'all'),
    fcr: csatAll(k), 'ccadh:Virgin': fv('radh', 'Virgin'), 'ccadh:Friendi': fv('radh', 'Friendi'), ccadh: fv('radh', 'all'),
    resolution: fv('dres', 'all') ?? brands('dres'), cresp: fv('cresp', 'all') ?? brands('cresp') };
  // each card with its base for the card tables' "Monthly (… SAR)": the card's own pay (Virgin's when it has one a brand), else the base
  const B = basesNow(k), base0 = B.Virgin != null ? B.Virgin : curCards(k).base || 1000;
  const cardsOut = Object.fromEntries(Object.entries(cards).map(([ck, c]) => [ck, { ...c, base: c.pay == null ? base0 : typeof c.pay === 'object' ? Number(c.pay.Virgin) || base0 : Number(c.pay) || base0 }]));
  return { y, m, nd: ND, count: CNT, cards: cardsOut, people, virgin, friendi, att, nps, qa, aht, adh, lq, figs, signers: signersNow() };
}
/** the workbook's bytes and name for a month (null, with why, when it cannot be made) */
async function mciBytes(k) {
  const why = mciBlocker(k) || mciGateWhy(k); if (why) return { why };   // not until everyone's data is complete
  const md = mciModel(k), [y, m] = k.split('-').map(Number);
  return { fn: WriterMCI.fileName(y, m), bytes: await WriterMCI.build(md), md };
}
/** build it, save it (one more file in the zip when Build all or the month close collects them) and keep it in Saved workbooks */
async function buildMci(k, o = {}) {
  if (state.mciBuilding) return false;
  state.mciBuilding = true; state.mciErr = ''; if (!o.quiet) renderExport();
  try {
    const x = await mciBytes(k); if (!x.bytes) { state.mciErr = x.why; if (!o.quiet) toast(`The workbook for higher management was not built: ${x.why}.`); return false; }
    const u8 = x.bytes instanceof Uint8Array ? x.bytes : new Uint8Array(x.bytes);
    const ok = await save(x.fn, new Blob([u8], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const kept = isBuilder() && k === monthKey() ? await repKeep(x.fn, u8, 'mci') : '';
    if (ok || kept === 'ok') state.mciBuilt = { k, fn: x.fn, at: new Date().toISOString(), n: x.md.people.length };
    if (!ok) state.mciErr = 'not saved';
    return ok;
  } catch (e) { state.mciErr = String(e && e.message ? e.message : e); if (!o.quiet) toast('Could not build the workbook for higher management: ' + state.mciErr); return false; }
  finally { state.mciBuilding = false; if (!o.quiet) renderExport(); }
}
/** Build › the workbook for higher management: its name, what it needs, when it was built */
function renderMciCard() {
  const b = $('buildMci'); if (!b) return;
  const k = monthKey(), why = mciBlocker(k), miss = why ? [] : mciMissing(k), B = state.mciBuilt && state.mciBuilt.k === k ? state.mciBuilt : null;
  $('mciName').textContent = WriterMCI.fileName(state.y, state.m);
  b.disabled = !!why || miss.length > 0 || !!state.mciBuilding || !!SAVESET;
  b.innerHTML = state.mciBuilding ? '<span class="spin" aria-hidden="true"></span>Building…' : '<svg width="18" height="18" aria-hidden="true"><use href="#i-down"/></svg>Build the workbook';
  const n = $('mciNote'), long = why ? [] : mciLongAht(k); n.classList.toggle('warnline', (!!why && !!monthData(k)) || long.length > 0 || miss.length > 0);
  n.textContent = (why ? `Not yet: ${why}.` : miss.length ? `Not yet: the data of ${plural(miss.length, 'employee')} is not complete, so the workbook waits. Every KPI of their scorecard needs a value, or NA where it does not apply: ${monthLocked(k) ? `${ymLabel(k)} is final, so the senior manager reopens it on Results first; then ` : ''}complete it below, or in Review › KPI results.` : B ? `Saved ${B.fn} ${fmtWhen(B.at)}.` : `The 15 sheets of the final October 2026 workbook, with ${ymLabel(k)}'s results as the final result form has them: the approval form, Virgin and FRiENDi, the seven department sheets with live formulas, and the data sheets they read by National ID.`)
    + (long.length ? ` Check first: ${long.map(x => `${x.name} has an AHT of ${hmsOf(x.sec)} (${Math.round(x.sec).toLocaleString('en-US')} seconds)`).join('; ')}, over an hour, so not a handle time; the AHT sheet shows it as it was read.` : '');   // 21 December 2026
  renderMciCorr(k, why, miss);
}
// ---------------------------------------------------------------- the incentive's corrections box (22 December 2026)
// On the workbook's card: who is not complete and what each is missing, and the box for the corrections file (a sheet called Cadence
// corrections: National ID, Name, What, Value, Why; portal.js corrRead and corrApply, as Import takes it). The file comes down with what
// is missing already in it, to fill and drop back. Each line is made as its own screen makes it; one Undo takes a whole file back.
Object.assign(state, { mciCorrMsg: '' });
function renderMciCorr(k, why, miss) {
  const el = $('mciCorr'); if (!el) return;
  const can = typeof canKx === 'function' && (canKx() || canCycle());
  el.hidden = !can || !!why || !monthData(k); if (el.hidden) return;
  const N = 12, more = miss.length - N;
  el.innerHTML = `${miss.length ? `<p class="hint"><b>To complete before the workbook</b> (${plural(miss.length, 'employee')}):</p><ul class="ilist mcimiss">${miss.slice(0, N).map(x => `<li><span class="nm" dir="auto">${esc(x.name)}</span><span class="sg">${esc(x.team)} · ${esc(x.what.join(', '))}</span></li>`).join('')}${more > 0 ? `<li class="subtle">and ${more} more: every one of them is in the corrections file</li>` : ''}</ul>` : ''}
    <div class="drop small" data-mcidrop role="button" tabindex="0" aria-describedby="mciCorrHelp"><strong>Corrections for the incentive: drop the file here</strong><span id="mciCorrHelp">A workbook with a sheet called Cadence corrections: National ID, Name, What (a KPI of their scorecard, Eligible, Final % or Earned SR), Value (a number, or NA) and Why. One Undo takes the whole file back.</span></div>
    <div class="acts"><button type="button" class="btn sm" data-mcitpl><svg width="14" height="14" aria-hidden="true"><use href="#i-down"/></svg>${miss.length ? 'Download it with what is missing' : 'Download the corrections file'}</button></div>
    ${state.mciCorrMsg ? `<p class="hint mcicorrmsg" role="status">${esc(state.mciCorrMsg)}</p>` : ''}`;
}
/** the corrections file for a month, with what is missing in it: one line for each KPI an employee has no value for */
async function mciCorrFile(k) {
  const miss = mciMissing(k), S = new Writer2.Styles(), Sh = new Writer2.Sheet('Cadence corrections');
  const hd = S.get({ font: { b: true, color: 'FFFFFFFF' }, fill: 'FF1F3864', border: 'FFBFBFBF' }), tx = S.get({ border: 'FFD9D9D9' }), tt = S.get({ font: { sz: 14, b: true } }), hn = S.get({ font: { i: true, color: 'FF595959' } });
  Sh.set(1, 1, `Cadence corrections · ${ymLabel(k)}`, tt);
  Sh.set(2, 1, 'One line for each value: What is a KPI of the person\'s scorecard as it is named there, and Value its number (94.35%, 152 seconds) or NA where it does not apply; or Eligible (Yes or No), Final % or Earned SR, which the senior manager decides.', hn);
  ['National ID', 'Name', 'What', 'Value', 'Why'].forEach((h, j) => Sh.set(4, j + 1, h, hd));
  let r = 5; for (const x of miss) for (const w of x.what) { Sh.set(r, 1, x.id || '', tx); Sh.set(r, 2, x.name, tx); Sh.set(r, 3, w, tx); Sh.set(r, 4, '', tx); Sh.set(r, 5, '', tx); r++; }
  [[1, 16], [2, 30], [3, 30], [4, 12], [5, 40]].forEach(([c, w]) => Sh.width(c, w)); Sh.freeze = [4, 0];
  return { fn: `Cadence corrections - ${ymLabel(k)}.xlsx`, bytes: await Writer2.pack([Sh], S), lines: r - 5 };
}
/** files dropped in the box: each read as a corrections file and made, what was made and what was not said under the box */
async function mciCorrRead(files, k) {
  const msgs = [];
  for (const f of files) {
    let sheets; try { sheets = await parseRaw(f.name, await f.arrayBuffer()); } catch (e) { msgs.push(`${f.name} could not be read`); continue; }
    const C = corrRead(sheets); if (!C) { msgs.push(`${f.name} is not a corrections file: it needs a sheet called Cadence corrections`); continue; }
    const kk = C.month || k; if (!monthData(kk)) { msgs.push(`${f.name} is for ${ymLabel(kk)}, which is not in the history yet`); continue; }
    const res = corrApply(kk, C.rows, f.name);
    msgs.push(res.what || `${f.name}: nothing new for ${ymLabel(kk)}${res.already ? ` (${plural(res.already, 'line')} already in)` : ''}`);
    for (const t of res.skipped.slice(0, 6)) msgs.push(`not made, ${t}`);
    if (res.skipped.length > 6) msgs.push(`and ${plural(res.skipped.length - 6, 'more line')} not made`);
  }
  state.mciCorrMsg = msgs.join(' · ');
  if (typeof renderExport === 'function' && state.ws === 'build' && state.step === 'export') renderExport(); else renderMciCard();   // the card and Build all's list
}
(() => {
  const card = $('mciCard'), pick = $('mciCorrPick'); if (!card || !pick) return;
  const zone = e => e.target.closest && e.target.closest('[data-mcidrop]');
  card.addEventListener('click', async e => {
    if (zone(e)) { pick.click(); return; }
    if (e.target.closest('[data-mcitpl]')) { const x = await mciCorrFile(monthKey()); await save(x.fn, new Blob([x.bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); }
  });
  card.addEventListener('keydown', e => { if (zone(e) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick.click(); } });
  pick.addEventListener('change', () => { const f = [...pick.files]; pick.value = ''; if (f.length) mciCorrRead(f, monthKey()); });
  ['dragenter', 'dragover'].forEach(t => card.addEventListener(t, e => { const z = zone(e); if (z) { e.preventDefault(); z.classList.add('over'); } }));
  card.addEventListener('dragleave', e => { const z = zone(e); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over'); });
  card.addEventListener('drop', e => { const z = zone(e); if (!z) return; e.preventDefault(); e.stopPropagation(); z.classList.remove('over'); const f = [...(e.dataTransfer ? e.dataTransfer.files : [])]; if (f.length) mciCorrRead(f, monthKey()); });
})();
$('buildMci').addEventListener('click', () => buildMci(monthKey()));
