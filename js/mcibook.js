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
function mciWhyAll(k) { return monthData(k) ? mciBlocker(k) : incListNow().some(it => it.pid) ? '' : 'the incentive list is empty (the senior manager adds the people on the month close)'; }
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
    att.push({ id, name, team: brand, dep, days, tardy: num(r.tardy) || 0, counts: CNT.sched.map(c => cd.byCode[c] || 0), attend: cd.attended, sched: cd.sched, actual: cd.counted, extra: cd.extra });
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
  const why = mciBlocker(k); if (why) return { why };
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
  const k = monthKey(), why = mciBlocker(k), B = state.mciBuilt && state.mciBuilt.k === k ? state.mciBuilt : null;
  $('mciName').textContent = WriterMCI.fileName(state.y, state.m);
  b.disabled = !!why || !!state.mciBuilding || !!SAVESET;
  b.innerHTML = state.mciBuilding ? '<span class="spin" aria-hidden="true"></span>Building…' : '<svg width="18" height="18" aria-hidden="true"><use href="#i-down"/></svg>Build the workbook';
  const n = $('mciNote'), long = why ? [] : mciLongAht(k); n.classList.toggle('warnline', (!!why && !!monthData(k)) || long.length > 0);
  n.textContent = (why ? `Not yet: ${why}.` : B ? `Saved ${B.fn} ${fmtWhen(B.at)}.` : `The 15 sheets of the final October 2026 workbook, with ${ymLabel(k)}'s results as the final result form has them: the approval form, Virgin and FRiENDi, the seven department sheets with live formulas, and the data sheets they read by National ID.`)
    + (long.length ? ` Check first: ${long.map(x => `${x.name} has an AHT of ${hmsOf(x.sec)} (${Math.round(x.sec).toLocaleString('en-US')} seconds)`).join('; ')}, over an hour, so not a handle time; the AHT sheet shows it as it was read.` : '');   // 21 December 2026
}
$('buildMci').addEventListener('click', () => buildMci(monthKey()));
