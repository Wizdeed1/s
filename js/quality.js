// ================================================================ QUALITY: the Final EVAL and the quality KPIs
// The quality team's monthly workbook: one sheet per brand (sections CC / SM / CT / champions), each agent's Call QA, Ticket QA
// and CR with the final score, and critical errors; a Leaders sheet scores the team leads. Call QA fills Quality Observations
// (the Final Score where there is no Call QA, as on CT); the quality team can correct any quality KPI by hand until the month is final.
Object.assign(state, { qMonth: '', qQ: '' });
const LEADER_ITEMS = [['obs', 'No of Observation', 0.05], ['acc', 'Observation Accuracy', 0.10], ['work', 'My Work Accuracy', 0.05], ['deadline', 'Deadline', 0.05], ['objection', 'Objection validation', 0.05], ['esc', 'Quality Escalation Reports', 0.05]];
const qPct = v => (v == null || v === '' ? null : typeof v === 'number' && Number.isFinite(v) ? (v > 1.5 ? v / 100 : v) : (() => { const s = normSpace(v).replace(/[%\s]/g, ''); if (!s || !Number.isFinite(+s)) return null; return /%/.test(String(v)) || +s > 1.5 ? +s / 100 : +s; })());
/** sheets: [{name, rows}] -> { rows:[{name, sheet, section, callqa, ticketqa, cr, final, crit:[{type,n}], status}], leaders:[{name, items}], month } or null */
function parseEval(sheets, fileName) {
  const rows = [], leaders = [];
  for (const S of sheets) {
    const R = S.rows || [];
    if (/leader/i.test(S.name) || R.some(r => r && r.some(v => /no of observation/i.test(normSpace(v))))) { leaders.push(...parseLeaders(R)); continue; }
    let hdr = null, section = '';
    for (let i = 0; i < R.length; i++) {
      const r = Array.from(R[i] || [], v => (v === undefined ? null : v)), cells = r.map(v => normSpace(v));   // no holes
      if (cells.some(v => /^agent name$/i.test(v)) && cells.some(v => /call qa|final score|evaluation score|ticket qa/i.test(v))) {
        // the quality team's template: Agent Name, Call QA, Ticket QA / Empowerment Utilization, Call Reason & FCR Accuracy (or CR),
        // Final Score (Average of Call QA, Ticket QA & CR), Critical Error, Number of Critical Errors; CT sheets have an Evaluation score.
        // The Final Score's own title names the other three, so it is found first and never taken for one of them.
        const fi = cells.findIndex(v => /^final score/i.test(v)), at = re => cells.findIndex((v, j) => j !== fi && re.test(v));
        hdr = { name: at(/^agent name$/i), call: at(/call qa/i), ticket: at(/ticket qa|empowerment/i), cr: at(/^cr$|call reason|fcr/i), eval: at(/evaluation score/i), final: fi, crit: at(/^critical error/i), critN: at(/number of critical/i), id: at(/^(national id|id|id number|employee id|emp id|staff id|iqama|iqama no|national id \/ iqama)$/i) };
        continue;
      }
      if (!hdr) continue;
      const nm = cells[hdr.name];
      if (!nm) continue;
      const rest = cells.filter((v, j) => j !== hdr.name && v !== '');
      if (!rest.length) { if (nm.length < 40 && !/[-]/.test(nm)) section = nm.replace(/[:\s ]+$/, ''); continue; }   // a section title (SM, CT, "Tele Sales Champions :")
      const raw = j => (j >= 0 ? r[j] : null), word = j => normSpace(raw(j));
      const call = qPct(raw(hdr.call)), ticket = qPct(raw(hdr.ticket)), cr = qPct(raw(hdr.cr)), ev = qPct(raw(hdr.eval));
      let final = qPct(raw(hdr.final));
      const status = [hdr.call, hdr.eval, hdr.final].map(word).find(v => v && !Number.isFinite(+String(v).replace('%', ''))) || '';
      if (final == null && !status) { const parts = [call, ticket, cr].filter(v => v != null); if (parts.length) final = parts.reduce((a, b) => a + b, 0) / parts.length; else if (ev != null) final = ev; }
      const ct = word(hdr.crit), cn = hdr.critN >= 0 ? +raw(hdr.critN) || 0 : 0;
      const crit = ct && !/^0$/.test(ct) ? ct.split(/\s*[,;\n]\s*/).filter(Boolean).map(t => ({ type: t.replace(/^\(\d+\)\s*/, ''), n: +(/^\((\d+)\)/.exec(t) || [, cn || 1])[1] })) : [];
      rows.push({ name: nm, sheet: S.name, section, callqa: call, ticketqa: ticket, cr, eval: ev, final: status ? null : final, crit, status, ...(hdr.id >= 0 && Core.cleanId(raw(hdr.id)) ? { id: Core.cleanId(raw(hdr.id)) } : {}) });
    }
  }
  if (!rows.length && !leaders.length) return null;
  const s = String(fileName || '').toLowerCase(), MO = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  let month = null, x = s.match(/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[\s_.-]*(20\d\d)/);
  if (x) month = { y: +x[2], m: MO.indexOf(x[1]) + 1 }; else if ((x = s.match(/(20\d\d)[-_ .](0[1-9]|1[0-2])(?!\d)/))) month = { y: +x[1], m: +x[2] };
  return { rows, leaders, month };
}
function parseLeaders(R) {
  const out = []; let titles = null;
  for (let i = 0; i < R.length; i++) {
    const r = Array.from(R[i] || [], v => (typeof v === 'number' ? v : normSpace(v)));
    const txt = r.map(v => String(v));
    if (txt.some(v => /no of observation/i.test(v))) { titles = txt; continue; }
    if (!titles) continue;
    const name = normSpace(txt[1] || txt[0] || '');
    if (name && txt.some(v => /full no|= *\d+ *%/i.test(v)) && !/group|result/i.test(name)) {
      // the block for this leader: take the "Final Result" row (else the first group)
      let vals = null;
      for (let j = i + 1; j < Math.min(R.length, i + 12); j++) {
        const rr = Array.from(R[j] || [], v => (v === undefined ? null : v)), lab = normSpace(rr[1] || rr[0] || '');
        if (/final result/i.test(lab)) { vals = rr; break; }
        if (/first group/i.test(lab) && !vals) vals = rr;
        if (j > i + 1 && rr.some(v => /full no/i.test(normSpace(v)))) break;
      }
      if (!vals) continue;
      const items = {};
      for (const [id, label] of LEADER_ITEMS) { const c = titles.findIndex(t => t.toLowerCase().startsWith(label.toLowerCase())); const v = c >= 0 ? vals[c] : null; if (typeof v === 'number' && Number.isFinite(v)) items[id] = v; }
      out.push({ name, items });
    }
  }
  return out;
}
/** everyone in the roster, with every way the tool has seen their name written: the roster, Genesys, the work email, the
    months' files and the KPI files (matched by national ID) */
function linkPeople() {
  const R = rosterRows(), lead = new Set(supervisors().map(x => x.pid));
  for (const a of state.people || []) if (a.role === 'spv' && a.pid) lead.add(a.pid);
  const byId = new Map(); for (const p of R) { const id = Core.cleanId((effP(p._id) || p).nid); if (id) byId.set(id, p._id); }
  const seen = new Map(), add = (pid, n) => { if (!pid || !normSpace(n)) return; const S = seen.get(pid) || new Set(); S.add(normSpace(n)); seen.set(pid, S); };
  for (const H of Object.values(state.history || {})) for (const r of H.rows || []) { const id = Core.cleanId(r.id); if (id && byId.has(id)) add(byId.get(id), r.n); }
  for (const F of Object.values(state.kpiFiles || {})) for (const r of F.rows || []) { const id = Core.cleanId(r.id); if (id && byId.has(id)) add(byId.get(id), r.name); }
  return R.map(p => { const pp = effP(p._id) || p; return { id: p._id, nid: Core.cleanId(pp.nid) || '', name: gname(pp) || p.name, names: [p.name, p.sys, gname(pp), ...(Array.isArray(p.aka) ? p.aka : [])].filter(Boolean), seen: [...(seen.get(p._id) || [])], email: normSpace(p.email || ''), brand: p.brand || '', team: p.team || '', lead: lead.has(p._id) || p.team === 'MG', off: p.status === 'Inactive' }; });
}
/** the links made in every month so far (the newest wins), and the ones someone said were wrong */
function qSaved() {
  const links = {}, no = {};
  for (const k of Object.keys(state.quality || {}).sort()) {
    const Q = state.quality[k] || {};
    Object.assign(links, Q.links || {});
    for (const [n, L] of Object.entries(Q.no || {})) no[n] = [...new Set([...(no[n] || []), ...L])];
  }
  for (const [n, L] of Object.entries(no)) if (L.includes(links[n])) delete links[n];
  return { links, no };
}
const qKey = n => normSpace(String(n || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, ''));
/** the month's quality record holds the Final EVAL (its file, or rows typed by hand), not only the DRC-CSAT */
const qHasEval = Q => !!(Q && (Q.src || Object.keys(Q.rows || {}).length || Object.keys(Q.leaders || {}).length));
const qBrand = sheet => (/virgin/i.test(sheet || '') ? 'Virgin' : /fr[i]?endi/i.test(sheet || '') ? 'Friendi' : '');
const qTeam = sec => { const m = /^\s*(CC|SM|CT|QA|WF)\b/i.exec(sec || ''); return m ? m[1].toUpperCase() : ''; };
/** names in the EVAL -> roster people: the tool links every name it is sure of, links the likely ones for a glance,
    and keeps the rest with the likely people first. One person per name; a name linked before keeps its link. */
function matchEval(ev, saved, no) {
  const items = [...ev.rows.map(r => ({ name: r.name, id: r.id || '', brand: qBrand(r.sheet), team: qTeam(r.section), kind: 'agent', r })), ...ev.leaders.map(l => ({ name: l.name, kind: 'leader', r: l }))];
  const res = NameLink.link(items, linkPeople(), saved || {}, no || {});
  const rows = [], leaders = [], check = [], unmatched = [];
  res.forEach((x, i) => {
    const it = items[i];
    if (x.id) {
      const how = { why: x.why, score: Math.round(x.score * 100) / 100, sure: !!x.sure };
      (it.kind === 'leader' ? leaders : rows).push({ ...it.r, pid: x.id, how });
      if (!x.sure) check.push({ name: it.name, kind: it.kind, pid: x.id, why: x.why, score: how.score });
    } else unmatched.push({ ...it.r, kind: it.kind, alts: x.alts.slice(0, 3).map(a => ({ pid: a.id, score: Math.round(a.score * 100) / 100, why: a.why })) });
  });
  return { rows, leaders, check, unmatched };
}
/** an EVAL row as kept for an agent */
const Q_FROM = [['emp', 'ticketqa'], ['fcr', 'cr'], ['qa', 'eval']];   // KPI <- EVAL column: Ticket QA is Empowerment Utilization, CR is Call Reason & FCR Accuracy, the Evaluation score is QA Evaluation; Quality Observations is Call QA (qObsOf)
const qRowOf = (r, old) => {
  const { qobsHand, finalHand, ...o } = old || {}, kpi = { ...(o.kpi || {}) }, qo = qObsOf(r);   // the file's numbers replace any typed before
  for (const [id, f] of [['qobs', null], ...Q_FROM]) { const v = f ? r[f] : qo; if (v != null) kpi[id] = Math.round(v * 10000) / 10000; else if (r.status) delete kpi[id]; }
  return { ...o, n: r.name, sheet: r.sheet, section: r.section, eval: { callqa: r.callqa, ticketqa: r.ticketqa, cr: r.cr, ev: r.eval, final: r.final }, status: r.status || '', crit: r.crit || [], kpi, qv: 2, ...(r.how ? { how: r.how } : {}) };
};
/** an EVAL row kept until somebody says who it is (everything in it, so nothing is lost when it is linked by hand) */
const qLeft = u => ({ name: u.name, kind: u.kind, sheet: u.sheet || '', section: u.section || '', callqa: u.callqa ?? null, ticketqa: u.ticketqa ?? null, cr: u.cr ?? null, eval: u.eval ?? null, final: u.final ?? null, items: u.items || null, crit: u.crit || [], status: u.status || '', alts: u.alts || [] });
const rosterSig = () => `${state.roster.length}|${rosterRows().map(p => p._id + (p.sys || '') + (p.email || '')).join('').length}|${Object.keys(state.history || {}).length}`;
/** the names still waiting, tried again (new joiners added to the roster, a name linked in another month) */
const qTried = {};
async function relinkLeft(k, quiet) {
  const Q = state.quality[k]; if (!Q || !(Q.unmatched || []).length || !canQuality() || monthLocked(k)) return 0;
  qTried[k] = rosterSig();
  const { links, no } = qSaved(), used = new Set([...Object.keys(Q.rows || {}), ...Object.keys(Q.leaders || {})]);
  const ev = { rows: Q.unmatched.filter(u => u.kind !== 'leader'), leaders: Q.unmatched.filter(u => u.kind === 'leader') };
  const M = matchEval(ev, links, no), got = [...M.rows.map(x => ({ ...x, kind: 'agent' })), ...M.leaders.map(x => ({ ...x, kind: 'leader' }))].filter(x => !used.has(x.pid));
  const alts = new Map(M.unmatched.map(u => [qKey(u.name), u.alts]));
  if (!got.length) {   // nobody new: only the suggestions may have changed
    Q.unmatched = Q.unmatched.map(u => ({ ...u, alts: alts.get(qKey(u.name)) || u.alts || [] })); state.qualityVer++;
    if (!quiet) toast('Nobody in the roster fits these names yet. Add them to the roster, or link them by hand.');
    return 0;
  }
  await qEdit(k, Q2 => {   // on its own (quiet): not kept in the history
    const keep = new Set();
    for (const x of got) {
      if ((Q2.rows || {})[x.pid] || (Q2.leaders || {})[x.pid]) continue;
      keep.add(qKey(x.name)); Q2.links = { ...(Q2.links || {}), [qKey(x.name)]: x.pid };
      if (x.kind === 'leader') { Q2.leaders = Q2.leaders || {}; Q2.leaders[x.pid] = { n: x.name, items: x.items || {}, how: x.how }; }
      else { Q2.rows = Q2.rows || {}; Q2.rows[x.pid] = qRowOf(x, Q2.rows[x.pid]); }
      if (!x.how.sure) Q2.check = [...(Q2.check || []), { name: x.name, kind: x.kind, pid: x.pid, why: x.how.why, score: x.how.score }];
    }
    Q2.unmatched = (Q2.unmatched || []).filter(u => !keep.has(qKey(u.name))).map(u => ({ ...u, alts: alts.get(qKey(u.name)) || u.alts || [] }));
    Q2.rsig = rosterSig();
  }, `The tool linked ${plural(got.length, 'more name')}`, { nohist: !!quiet });
  if (!quiet) toast(`${plural(got.length, 'more name')} linked.`);
  return got.length;
}
/** a month whose results came from an incentive file: its final % is fixed (the quality numbers show, but do not re-score it) */
const qFixed = k => { const H = state.history[k]; return !!(H && !(H.tool || H.auto || H.page || H.daily)); };
/** the quality team's numbers for one person and month: a section of the person's page */
function qualityHtml(pid, k) {
  const x = k ? qRow(k, pid) : null; if (!x) return '';
  const e = x.eval || {}, crit = x.crit || [], kp = x.kpi || {}, KP = qualityKpis().filter(z => !['qobs', 'emp', 'fcr', 'qa'].includes(z.id) && kp[z.id] != null);
  const cell = (l, v, d = 1, cls = '') => `<div class="${cls}"><span>${esc(l)}</span><b>${v == null ? '–' : pct(v, d)}</b></div>`;
  const qobs = kp.qobs ?? qObsOf(e);
  return `<section class="sec qsec"><h3>Quality · ${esc(ymLabel(k))}</h3><div class="pfgrid">${cell('Quality Observations', qobs, 1, qobs != null && qobs < 0.95 ? 'bad' : '')}${cell('Call QA', e.callqa)}${cell('Ticket QA / Empowerment', kp.emp ?? e.ticketqa)}${cell('Call Reason & FCR', kp.fcr ?? e.cr, 0)}${kp.qa != null || e.ev != null ? cell('Evaluation score', kp.qa ?? e.ev) : ''}${cell('Final Score', e.final)}${KP.map(z => cell(z.name, kp[z.id])).join('')}</div>
    ${crit.length ? `<p class="hint qcrit${crit.some(c => ATTITUDE.test(c.type || '')) ? ' bad' : ''}">Critical errors: ${esc(crit.map(c => c.type + (c.n > 1 ? ' ×' + c.n : '')).join(', '))}</p>` : ''}${x.status ? `<p class="hint">${esc(x.status)}</p>` : ''}
    <p class="hint">From the quality team's Final EVAL${x.n ? `, where the name is “${esc(x.n)}”` : ''}. Quality Observations is ${e.callqa != null ? 'the Call QA' : 'the Final Score (there is no Call QA)'}.${qFixed(k) ? ` ${esc(ymLabel(k))}'s results came from the incentive file, so its final % stays as it was.` : ' It counts in the KPI scorecard above.'}</p></section>`;
}
/** the quality numbers of a month moved to another month (the EVAL counts for that month's incentive instead) */
let qMoveTo = '';
async function qMove(from, to, sure, nohist) {
  if (!to || from === to || !canQuality()) return;
  if (monthLocked(from) || monthLocked(to)) { toast('A final month cannot change.'); return; }
  const Q = await qFresh(from); if (!Q) return;
  const T = await qFresh(to);
  if (T && !sure) { qMoveTo = to; toast(`${ymLabel(to)} already has quality numbers.`, { label: 'Replace them', fn: () => qMove(from, to, true) }); renderWs(); return; }
  const at = new Date().toISOString();
  await qWrite(to, { ...Q, k: to, moved: { from, at, by: whoNow() }, log: [...(Q.log || []), { at, by: whoNow(), what: `Moved from ${ymLabel(from)} to count for ${ymLabel(to)}` }].slice(-300) });
  try { await queueWrite('quality/' + from, () => state.db.doc('quality/' + from).delete()); } catch (e) { /* the copy is there; the old one stays */ }
  delete state.quality[from]; state.qualityVer++; state.qMonth = to; qMoveTo = '';
  markFresh('quality', `${ymLabel(to)} (moved from ${ymLabel(from)})`);
  toast(`The Final EVAL now counts for ${ymLabel(to)}.`); renderWs();
  if (!nohist) uhRecord({ label: `Final EVAL moved from ${ymLabel(from)} to ${ymLabel(to)}`, keys: ['quality/' + from, 'quality/' + to], month: from, can: () => canQuality(),
    undo: async () => {   // back to its month; the month it replaced gets its own numbers back
      if (monthLocked(to)) throw uhNo(`${ymLabel(to)} is final`);
      await qWrite(from, Q);
      if (T) await qWrite(to, T); else { await queueWrite('quality/' + to, () => state.db.doc('quality/' + to).delete()); delete state.quality[to]; state.qualityVer++; }
      state.qMonth = from; renderWs();
    },
    redo: () => qMove(from, to, true, true) });
}
const canQuality = () => hasRole('quality', 'admin', 'user');
/** read a dropped workbook as the Final EVAL; true when it was one */
async function tryEvalFile(it, notes, kForce) {
  let sheets; try { sheets = await parseRaw(it.name, await it.file.arrayBuffer()); } catch (e) { return false; }
  const ev = parseEval(sheets, it.name); if (!ev) return false;
  if (!canQuality()) { notes && notes.push({ bad: true }); toast('This is the quality team\'s Final EVAL. The quality team (or an analyst) drops it.'); return true; }
  const k = (ev.month ? ymKey(ev.month.y, ev.month.m) : '') || kForce || (state.ws === 'quality' ? qMonthNow() : monthKey());   // the month in the file's name wins
  await importEval(ev, k, it.name, Kpi.readFigs(sheets));
  state.qMonth = k;
  if (notes) notes.push({ evalK: k, routed: it.name, text: `${it.name}: the Final EVAL for ${ymLabel(k)} → Quality` });
  return true;
}
async function importEval(ev, k, fileName, F) {
  if (monthLocked(k)) { toast(`${ymLabel(k)} is final; the quality numbers cannot change any more.`); return; }
  const cur = await qFresh(k), { links: saved, no } = qSaved(), M = matchEval(ev, saved, no);
  const rows = { ...((cur && cur.rows) || {}) }, links = { ...((cur && cur.links) || {}) };
  for (const r of M.rows) { rows[r.pid] = qRowOf(r, rows[r.pid]); links[qKey(r.name)] = r.pid; }
  const leaders = { ...((cur && cur.leaders) || {}) };
  for (const l of M.leaders) { leaders[l.pid] = { n: l.name, items: l.items, how: l.how }; links[qKey(l.name)] = l.pid; }
  const keep = {}; for (const f of ['csat', 'csatRows', 'csatLeft', 'csatSrc', 'csatLinks', 'figs', 'figsSrc']) if (cur && cur[f] != null) keep[f] = cur[f];   // the DRC-CSAT and the month figures stay with a newer EVAL
  if (F) { keep.figs = F.figs; keep.figsSrc = fileName; }   // the EVAL's own Month figures table wins
  const body = { k, src: fileName, at: new Date().toISOString(), by: whoNow(), rows, leaders, links, no: (cur && cur.no) || {}, check: M.check, unmatched: M.unmatched.map(qLeft), rsig: rosterSig(), log: (cur && cur.log) || [], ...keep };
  await qWrite(k, body);
  const n = M.rows.length + M.leaders.length;
  markFresh('quality', `${ymLabel(k)}, ${plural(M.rows.length, 'agent')}${M.leaders.length ? `, ${plural(M.leaders.length, 'team lead')}` : ''}`);
  toast(`Final EVAL for ${ymLabel(k)}: the tool linked ${n} of ${n + M.unmatched.length} names${M.check.length ? `, ${M.check.length} to glance at` : ''}${M.unmatched.length ? `, ${M.unmatched.length} need you` : ''}.`);
}
/** the quality record as it is in the shared data right now (another quality member may have changed it) */
async function qFresh(k) { try { const s = await state.db.doc('quality/' + k).get(); return s.exists ? s.data() : state.quality[k] || null; } catch (e) { return state.quality[k] || null; } }
async function qWrite(k, body) {
  state.quality[k] = body; state.qualityVer++; state.incModelCache = null;
  if (state.db) await queueWrite('quality/' + k, () => state.db.doc('quality/' + k).set(body));
  if (state.ctx) state.kpi = computeKpi();
  if (state.ws !== 'build') renderWs(); else render();
}
/** one change by hand: re-read, change, write (so two people editing different agents do not undo each other) */
async function qEdit(k, fn, what, o = {}) {
  if (!canQuality()) return;
  if (monthLocked(k)) { toast(`${ymLabel(k)} is final.`); return; }
  const cur = (await qFresh(k)) || { k, rows: {}, leaders: {}, links: {}, unmatched: [] };
  const next = JSON.parse(JSON.stringify(cur));
  for (const pid of Object.keys(next.rows || {})) next.rows[pid] = qUp(next.rows[pid], k);   // rows saved before Call QA counted are written the way they count now
  const base = o.nohist ? null : JSON.parse(JSON.stringify(next));
  fn(next);
  next.log = [...(next.log || []), { at: new Date().toISOString(), by: whoNow(), what }].slice(-300);
  next.at = new Date().toISOString(); next.by = whoNow();
  await qWrite(k, next);
  if (base) {   // one entry: only the values this change touched are put back
    const D = uhDiff(base, next).filter(d => !['log', 'at', 'by'].includes(d.path[0]));
    if (D.length) uhRecord({ label: what, keys: ['quality/' + k], month: k, can: () => canQuality(), undo: () => qEdit(k, Q => uhApply(Q, D, 'before'), `Undone: ${what}`, { nohist: true }), redo: () => qEdit(k, Q => uhApply(Q, D, 'after'), what, { nohist: true }) });
  }
}
function qMonths() { const s = new Set([...wsMonths(), ...Object.keys(state.quality), monthKey()]); return [...s].filter(Boolean).sort(); }
function qMonthNow() { const L = qMonths(); if (!L.includes(state.qMonth)) { const w = wsMonthNow(); state.qMonth = w && L.includes(w) ? w : L[L.length - 1] || monthKey(); } return state.qMonth; }
/** the KPIs the quality team owns somewhere in the scorecards: [{id, name}] */
function qualityKpis() { const m = new Map(); for (const c of [...Object.values(curCards().teams), ...allTeamCards()]) for (const k of c.kpis) if (k.src === 'file' && ownerOf(k) === 'quality' && !m.has(k.id)) m.set(k.id, k.name); return [...m].map(([id, name]) => ({ id, name })); }
// ---------------------------------------------------------------- DRC-CSAT by agent: the CSAT results workbook
// The DRC's "CSAT" sheet (#, Name, Count Of Response, CSAT): each agent's own DRC-CSAT for the month, dropped with the Final EVAL
// (one drop takes both) or alone. An agent's own CSAT counts for them; the month's score typed in the box counts for everyone the
// file does not have. Names are linked as the EVAL's are (a name linked before keeps its link); the others are chosen by hand.
const CSAT_V = /^(drc[\s-]*)?c[\s-]*sat(\s*%|\s*score)?$/i, CSAT_N = /count\s*of\s*respon|^responses?$|^surveys?$/i;
/** the CSAT sheet's rows -> [{ name, v (0 to 1), c (responses) }], or null when the sheet is not that layout */
function parseCsat(rows) {
  const R = rows || [], t = v => normSpace(String(v ?? ''));
  const h = R.findIndex(r => r && r.some(v => /^name$/i.test(t(v))) && r.some(v => CSAT_V.test(t(v))) && r.some(v => CSAT_N.test(t(v))));
  if (h < 0) return null;
  const H = R[h].map(t), cN = H.findIndex(v => /^name$/i.test(v)), cV = H.findIndex(v => CSAT_V.test(v)), cC = H.findIndex(v => CSAT_N.test(v)), out = [];
  for (const r of R.slice(h + 1)) {
    const name = t(r && r[cN]); if (!name || /^(total|grand total|overall|average)$/i.test(name)) continue;
    const raw = r[cV]; let v = typeof raw === 'number' ? raw : parseFloat(String(raw ?? '').replace('%', ''));
    if (!Number.isFinite(v)) continue;
    if (typeof raw === 'string' && /%/.test(raw)) v /= 100; else if (v > 1.0001 && v <= 100) v /= 100;   // 91.3 or "91.3%" is 0.913
    if (v < 0 || v > 1.0001) continue;
    const c = cC >= 0 ? Number(r[cC]) : NaN;
    out.push({ name, v: Math.round(Math.min(1, v) * 10000) / 10000, c: Number.isFinite(c) ? c : null });
  }
  return out.length ? out : null;
}
/** the month a CSAT file's name says ("CSAT Results - November": the latest November up to now), or '' */
function csatMonthOf(fileName) {
  const s = String(fileName || '').toLowerCase(), F = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
  const m = s.match(/(?:^|[^a-z])(january|february|march|april|may|june|july|august|september|october|november|december|jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)(?![a-z])/); if (!m) return '';   // "CSAT_Results___November": underscores part the words too
  const mi = F.findIndex(x => x.startsWith(m[1].slice(0, 3))) + 1, y0 = s.match(/(?:^|\D)(20\d\d)(?!\d)/), now = new Date();
  return ymKey(y0 ? +y0[1] : mi <= now.getMonth() + 1 ? now.getFullYear() : now.getFullYear() - 1, mi);
}
/** a CSAT name -> the roster person: a link made before (the EVAL's or a CSAT name chosen by hand), the same name or system name,
    or one clear spelling (nobody else almost as close); '' when it is to be chosen by hand */
function csatWho(name, Q) {
  const key = qKey(name), pid = ((Q && Q.links) || {})[key] || ((Q && Q.csatLinks) || {})[key] || qSaved().links[key];
  if (pid && state.roster.some(p => p._id === pid)) return pid;
  const R = rosterRows(), n = normName(name), ex = R.filter(p => [p.name, p.sys, ...akaOf(p)].some(x => x && normName(x) === n));
  if (ex.length === 1) return ex[0]._id;
  let best = null, bs = 0, sec = 0;
  for (const p of R) { const sc = Math.max(0, ...[p.name, p.sys].filter(x => normSpace(x)).map(x => Core.nameScore(name, x))); if (sc > bs) { sec = bs; bs = sc; best = p; } else if (sc > sec) sec = sc; }
  return best && bs >= 0.86 && bs - sec >= 0.08 ? best._id : '';
}
/** a file whose only part the tool reads is a Month figures table (Floor QoS / Empowerment, the resolution times…): kept with the
    month's quality record (Q.figs), so the month's figures need no typing */
async function tryFigsFile(it, kForce) {
  let sheets; try { sheets = await parseRaw(it.name, await it.file.arrayBuffer()); } catch (e) { return false; }
  const F = Kpi.readFigs(sheets); if (!F) return false;
  if (!canQuality()) { toast('These are the month\'s figures. The quality team (or an analyst) drops them on the Quality page.'); return true; }
  const k = csatMonthOf(it.name) || kForce || qMonthNow();
  await qEdit(k, Q => { Q.figs = F.figs; Q.figsSrc = it.name; }, `Month figures from ${it.name}: ${qFigsText(F.figs)}`);
  toast(`Month figures for ${ymLabel(k)}: ${qFigsText(F.figs)}.`); state.qMonth = k; renderWs();
  return true;
}
/** the month figures read from a quality sheet, in words: 'Floor QoS: Virgin 93.1%, FRiENDi 91%; Complaints Resolution Time 89%' */
function qFigsText(F) {
  const NM = { fqos: 'Floor QoS / Empowerment', aht: 'AHT', sl: 'Service Level', radh: 'Resources Adherence', util: 'Utilization', cresp: 'Complaints Resolution Time', dres: 'Digital Team Resolution Time', csat: 'DRC-CSAT' };
  const BL = { Virgin: 'Virgin', Friendi: 'FRiENDi', 'Friendi Pay': 'FRiENDi Pay', all: 'all brands' }, UN = { aht: 'sec', dres: 'sec' };
  return Object.entries(F || {}).map(([id, row]) => `${NM[id] || id}: ${Object.entries(row || {}).map(([b, v]) => `${BL[b] || b} ${UN[id] ? mss(v) : pct(v, 1)}`).join(', ')}`).join('; ');
}
async function tryCsatFile(it, kForce) {
  let sheets; try { sheets = await parseRaw(it.name, await it.file.arrayBuffer()); } catch (e) { return false; }
  let L = null; for (const S of sheets || []) { const x = parseCsat(S.rows); if (x && (!L || x.length > L.length)) L = x; }
  if (!L) return false;
  if (!canQuality()) { toast('This is the DRC-CSAT results. The quality team (or an analyst) drops it on the Quality page.'); return true; }
  const k = csatMonthOf(it.name) || kForce || qMonthNow();
  await importCsat(L, k, it.name); state.qMonth = k; renderWs();
  return true;
}
async function importCsat(L, k, fileName) {
  if (monthLocked(k)) { toast(`${ymLabel(k)} is final; its DRC-CSAT cannot change any more.`); return; }
  const cur = await qFresh(k), rows = {}, left = [], used = new Set();
  for (const r of L) {
    const pid = csatWho(r.name, cur), x = { n: r.name, v: r.v, ...(r.c != null ? { c: r.c } : {}) };
    if (pid && !used.has(pid)) { used.add(pid); rows[pid] = x; } else left.push(x);
  }
  const src = { file: fileName, at: new Date().toISOString(), by: whoNow(), n: L.length }, n = Object.keys(rows).length;
  await qEdit(k, Q => { Q.csatRows = rows; Q.csatLeft = left; Q.csatSrc = src; }, `DRC-CSAT by agent from ${fileName}: ${plural(n, 'agent')}${left.length ? `, ${left.length} to choose` : ''}`);
  toast(`DRC-CSAT for ${ymLabel(k)}: ${plural(n, 'agent')} linked${left.length ? `, ${left.length} to choose by hand` : ''}. Each agent's own CSAT counts for them.`);
}
/** a CSAT name chosen by hand: its value goes to that person, and the link is kept for the next months */
function csatPick(k, i, pid) {
  const Q = state.quality[k], x = Q && (Q.csatLeft || [])[i]; if (!x || !pid) return;
  const p = state.roster.find(q => q._id === pid); if (!p) return;
  qEdit(k, Q2 => { const left = Q2.csatLeft || [], j = left.findIndex(y => y.n === x.n); if (j < 0) return; const [y] = left.splice(j, 1); Q2.csatRows = { ...(Q2.csatRows || {}), [pid]: y }; Q2.csatLinks = { ...(Q2.csatLinks || {}), [qKey(y.n)]: pid }; },
    `DRC-CSAT: "${x.n}" is ${gname(effP(pid) || p) || p.name}`);
}
/** the CSAT file's part of the DRC-CSAT step: where it came from, the response-weighted overall, the names to choose */
function csatFileHtml(k) {
  const Q = state.quality[k], S = Q && Q.csatSrc; if (!S) return '';
  const R = Object.values(Q.csatRows || {}), left = Q.csatLeft || [], can = canQuality() && !monthLocked(k);
  const all = [...R, ...left], w = all.reduce((a, x) => a + (x.c || 0), 0), ov = w ? all.reduce((a, x) => a + x.v * (x.c || 0), 0) / w : null;
  const opts = rosterRows().filter(p => p.status !== 'Inactive').sort((a, b) => (gname(a) || a.name).localeCompare(gname(b) || b.name)).map(p => `<option value="${esc(p._id)}">${esc(gname(effP(p._id) || p) || p.name)} · ${esc(unitOf(p))}</option>`).join('');
  return `<div class="csatfile"><p class="hint"><b>${esc(S.file)}</b>: ${plural(R.length, 'agent')} with their own DRC-CSAT${left.length ? `, <span class="bad">${left.length} to choose</span>` : ''}${ov != null ? ` · overall ${pct(ov, 1)} over ${w.toLocaleString('en-US')} responses` : ''} · ${esc(S.by || '')} ${esc(S.at ? fmtWhen(S.at) : '')}</p>
    ${left.length ? `<ul class="ilist csatleft">${left.map((x, i) => `<li><span class="nm" dir="auto">${esc(x.n)}</span><span class="sg">${pct(x.v, 1)}${x.c != null ? ` · ${plural(x.c, 'response')}` : ''}</span><span class="sp"></span>${can ? `<span class="acts"><select class="cell" data-csatpick="${i}" aria-label="Who ${esc(x.n)} is"><option value="">Choose who it is…</option>${opts}</select></span>` : ''}</li>`).join('')}</ul>` : ''}</div>`;
}

// ---------------------------------------------------------------- DRC-CSAT: one score for every agent, typed once a month
/** the scorecards of a month that have DRC-CSAT ('CC, CT, QA') */
function csatTeams(k) { const C = curCards(k); return Object.entries((C && C.teams) || {}).filter(([, c]) => (c.kpis || []).some(x => x.id === 'csat')).map(([t]) => t); }
function csatBoxHtml(k, ctx) {
  const T = k ? csatTeams(k) : []; if (!T.length) return '';
  const v = csatAll(k), can = canQuality() && !monthLocked(k), id = 'csat-' + ctx, Qf = state.quality[k], hasF = !!(Qf && Qf.csatSrc);
  return `<div class="csatbox${v == null ? ' empty' : ''}"><label for="${id}"><b>DRC-CSAT</b><span>${esc(ymLabel(k))} · ${hasF ? 'everyone the CSAT file does not have' : 'every agent'}</span></label>
    ${can ? `<span class="csatin"><input id="${id}" class="cell" data-csat="${esc(k)}" value="${v == null ? '' : +(v * 100).toFixed(2)}" inputmode="decimal" placeholder="–" aria-describedby="${id}-h"><span aria-hidden="true">%</span></span>` : `<b class="num">${v == null ? '–' : esc(pct(v, 1))}</b>`}
    <small id="${id}-h" class="uxhelp">${hasF ? (v == null ? `Each agent in the CSAT file has their own. One score typed here counts for everyone in ${esc(T.join(', '))} the file does not have. Empty: they have no DRC-CSAT this month.` : `Counts for everyone in ${esc(T.join(', '))} the CSAT file does not have; each agent in it has their own.`) : v == null ? `One score for the month: type it once and it counts for every agent in ${esc(T.join(', '))}. Empty: DRC-CSAT has no value this month. Or drop the CSAT results file: each agent gets their own.` : `Counts for every agent in ${esc(T.join(', '))}.`}</small></div>`;
}
/** the box on WFM team › Import and Review › KPI results, for the month being built; never redrawn under the cursor */
function renderCsat() {
  const k = monthKey();
  for (const [el, ctx] of [[$('csatImp'), 'imp'], [$('csatKpi'), 'kpi']]) {
    if (!el || el.contains(document.activeElement)) continue;
    const h = csatBoxHtml(k, ctx); if (el.dataset.h !== h) { el.innerHTML = h; el.dataset.h = h; } el.hidden = !h;
  }
  impGroups();   // the Import page's third group shows when the box does
}
document.addEventListener('change', e => {
  const t = e.target; if (!t.matches || !t.matches('[data-csat]')) return;
  const k = t.dataset.csat, raw = normSpace(t.value), v = raw === '' ? null : qPct(raw), prev = csatAll(k);
  if (raw !== '' && (v == null || v < 0 || v > 1.0001)) { toast('Type the DRC-CSAT as a percentage, like 87 or 87%.'); t.value = prev == null ? '' : +(prev * 100).toFixed(2); return; }
  const nv = v == null ? null : Math.round(v * 10000) / 10000; if (nv === prev) return;
  qEdit(k, Q => { if (nv == null) delete Q.csat; else Q.csat = nv; }, `DRC-CSAT for every agent: ${nv == null ? 'empty (each agent\'s own value)' : pct(nv, 1)}`, { nohist: true }).then(() => {
    undoable(nv == null ? 'DRC-CSAT cleared: each agent\'s own value counts again.' : `DRC-CSAT ${pct(nv, 1)} counts for every agent in ${ymLabel(k)}.`,
      { undo: () => qEdit(k, Q => { if (prev == null) delete Q.csat; else Q.csat = prev; }, `DRC-CSAT back to ${prev == null ? 'empty' : pct(prev, 1)}`, { nohist: true }),
        redo: () => qEdit(k, Q => { if (nv == null) delete Q.csat; else Q.csat = nv; }, `DRC-CSAT for every agent: ${nv == null ? 'empty (each agent\'s own value)' : pct(nv, 1)}`, { nohist: true }), keys: ['quality/' + k], month: k });
  });
});
/** the quality team's table, as in their Final EVAL: one table per team; CT has the Evaluation score instead of Call QA, Ticket QA
    and CR. Every number can be corrected by hand; the Final Score is the average of Call QA, Ticket QA and CR until someone types
    it. Call QA is Quality Observations (CT: the Final Score). DRC-CSAT is not a column: it is one score for everyone (the box above). */
const Q_TPL = { main: [['callqa', 'Call QA'], ['emp', 'Ticket QA / Empowerment Utilization'], ['fcr', 'Call Reason & FCR Accuracy'], ['final', 'Final Score (Average of Call QA, Ticket QA & CR)']], ct: [['qa', 'Evaluation score'], ['final', 'Final Score']] };
const qVal = (x, f) => { const e = x.eval || {}, kp = x.kpi || {}; return f === 'callqa' ? e.callqa ?? null : f === 'final' ? e.final ?? null : f === 'emp' ? kp.emp ?? e.ticketqa ?? null : f === 'fcr' ? kp.fcr ?? e.cr ?? null : f === 'qobs' ? kp.qobs ?? qObsOf(e) : f === 'qa' ? kp.qa ?? e.ev ?? null : kp[f] ?? null; };
const qTplOf = (p, k) => { const c = cardOf(p, k), ids = new Set(((c && c.kpis) || []).map(x => x.id)); return ids.has('qa') && !ids.has('emp') ? 'ct' : 'main'; };
const qPctTxt = v => (v == null ? '–' : `${+(v * 100).toFixed(2)}%`);
function qTablesHtml(people, k, can, fixed, map) {
  const extra = qualityKpis().filter(x => !['qobs', 'emp', 'fcr', 'qa', 'csat'].includes(x.id));
  const scoreCell = pid => { const r = map.get(pid); if (!r) return '<span class="subtle">not in the month</span>'; if (fixed || !r.kpi) return `${pct1(r.fin)} <small class="subtle">fixed</small>`; const e = r.kpi.find(z => /quality observ/i.test(z[0])); return `<b>${pct1(r.fin)}</b>${e ? ` <small class="subtle">QO rank ${e[4] ?? '–'}</small>` : ''}`; };
  const inp = (pid, f, v, label) => (can ? `<input class="cell qv" data-qk="${esc(f)}" data-qp="${esc(pid)}" value="${v == null ? '' : +(v * 100).toFixed(2)}" inputmode="decimal" aria-label="${esc(label)}" placeholder="–">` : `<span class="num">${esc(qPctTxt(v))}</span>`);
  const critTxt = c => (c || []).map(x => `${x.type}${x.n > 1 ? ' ×' + x.n : ''}`).join('; ');
  const crit = (pid, c, nm) => (can ? `<input class="cell qc" data-qcrit="${esc(pid)}" value="${esc(critTxt(c))}" placeholder="None" aria-label="Critical error of ${esc(nm)}">` : esc(critTxt(c) || '–'));
  const groups = new Map(); for (const o of people) { const u = unitOf(o.p); if (!groups.has(u)) groups.set(u, []); groups.get(u).push(o); }
  const units = [...groups.keys()].sort(sortUnits), cur = state.qQ || units.length < 2 ? '*' : units.includes(state.qUnit) || state.qUnit === '*' ? state.qUnit : units[0];
  const tabs = units.length > 1 ? `<div class="seg sm wrap qunits" role="group" aria-label="Team">${units.map(u => `<button type="button" data-qunit="${esc(u)}" aria-pressed="${cur === u}">${esc(u)} <small>${groups.get(u).length}</small></button>`).join('')}<button type="button" data-qunit="*" aria-pressed="${cur === '*'}">All <small>${people.length}</small></button></div>` : '';
  const tables = units.map(u => {
    const L = groups.get(u), tpl = Q_TPL[qTplOf(L[0].p, k)], cols = [...tpl, ...extra.map(x => [x.id, x.name])], span = cols.length + 2;
    const head = `<tr><th>Agent Name</th>${cols.map(([, l]) => `<th class="r">${esc(l)}</th>`).join('')}<th>Critical Error</th><th class="r">Number of Critical Errors</th><th class="r" title="The agent's KPI scorecard for the month, with these numbers in it">In the scorecard</th></tr>`;
    const rows = L.map(({ pid, x, p }) => {
      const nm = gname(effP(pid) || p) || x.n, bad = (x.crit || []).some(c => ATTITUDE.test(c.type || '')), n = (x.crit || []).reduce((a, c) => a + (+c.n || 1), 0);
      const vals = x.status ? `<td colspan="${span}" class="qstatus"><span class="pill">${esc(x.status)}</span></td>` : `${cols.map(([f, l]) => `<td class="r">${inp(pid, f, qVal(x, f), `${l} of ${nm}`)}</td>`).join('')}<td>${crit(pid, x.crit, nm)}</td><td class="r num">${n || ''}</td>`;
      return `<tr${bad ? ' class="bad"' : ''}><td><button class="linkbtn nm" data-open="${esc(pid)}" data-agent="${esc(pid)}" dir="auto">${esc(nm)}</button></td>${vals}<td class="r num">${scoreCell(pid)}</td></tr>`;
    }).join('');
    return `<section class="qteam" data-unit="${esc(u)}" aria-label="${esc(u)}"${cur === '*' || cur === u ? '' : ' hidden'}><h3 class="sub">${esc(u)} <small class="subtle">${L.length}</small></h3><div class="tablewrap restab qtab"><table><thead>${head}</thead><tbody>${rows}</tbody></table></div></section>`;
  }).join('');
  return `<div class="card"><div class="cardhead"><div><h2>Agents · ${people.length}</h2><p class="cap">The quality team's template, one table per team. Call QA is Quality Observations, Ticket QA is Empowerment Utilization and CR is Call Reason &amp; FCR Accuracy in the scorecards (CT: the Final Score is Quality Observations and the Evaluation score is QA Evaluation). Type a corrected value (as %) in any cell; an "Attitude" critical error stops the incentive.</p></div>
    <div class="toolbar"><input type="search" data-qq value="${esc(state.qQ)}" placeholder="Search a name" aria-label="Search"></div></div>
    ${tabs}${tables || '<p class="empty">Nobody matches.</p>'}${can ? '<div class="formbtns"><button class="btn sm" data-qadd>Add an agent by hand</button></div>' : ''}</div>`;
}
function renderQuality() {
  const k = qMonthNow(), Q = state.quality[k] || null, locked = monthLocked(k), can = canQuality() && !locked, KP = qualityKpis();
  $('qualityBar').innerHTML = `<label class="wsfield"><span>Month</span><select class="cell" data-qmonth aria-label="Month">${qMonths().slice().reverse().map(x => `<option value="${x}"${x === k ? ' selected' : ''}>${esc(ymLabel(x))}${monthLocked(x) ? ' · final' : ''}</option>`).join('')}</select></label>
    <div class="wsacts"><button class="btn sm" data-x="quality"${Q || (monthData(k) || { rows: [] }).rows.length ? '' : ' disabled'} title="Quality results: a sheet per department, everyone with a quality KPI"><svg width="14" height="14" aria-hidden="true"><use href="#i-down"/></svg>Excel</button></div>`;
  const body = $('qualityBody');
  const head = qHasEval(Q) ? `<div class="wsstatus ${locked ? 'final' : 'draft'}"><span class="dot"></span><div><b>${locked ? 'Final' : 'Open'}</b> · Final EVAL <b>${esc(Q.src || 'typed by hand')}</b>, ${esc(Q.by || '')} ${esc(Q.at ? fmtWhen(Q.at) : '')}.${locked ? ` ${esc(ymLabel(k))} was ${esc(finalBy(k))}; nothing here can change.` : ' Changes count straight away in every scorecard.'}</div></div>`
    + (qFixed(k) ? `<div class="banner info">${esc(ymLabel(k))}'s results came from the incentive file, so its scorecards are fixed: these numbers show on each agent's page but do not change the final %.${can ? ` If this EVAL is for another month, choose it: <select class="cell" data-qmove aria-label="Count it for">${qMonths().filter(x => x !== k && !monthLocked(x)).reverse().map(x => `<option value="${x}"${x === qMoveTo ? ' selected' : ''}>${esc(ymLabel(x))}${qFixed(x) ? '' : ' · built by the tool'}</option>`).join('')}</select> <button class="btn sm" data-qmovego>Count it for that month</button>` : ''}</div>` : '')
    : '';
  // the month's quality work, in the order it is done: the template, the Final EVAL, the names, the DRC-CSAT, the check, the objections
  const qSteps = o => {
    const ofx = safeHtml(objFixHtml, 'quality'), csatF = !!(Q && Q.csatSrc), csat = csatAll(k) != null || (csatF && !(Q.csatLeft || []).length), U0 = Q ? (Q.unmatched || []) : [];
    const EV = qHasEval(Q);   // a record that holds only the DRC-CSAT is not an EVAL yet
    const L = [
      { id: 'qs-tpl', short: 'EVAL template', title: 'Get the EVAL template', done: EV, cap: 'An EVAL workbook with every agent\'s national ID: filled in and dropped back, every row links by its ID.',
        acts: canQuality() ? '<button class="btn sm" data-qtpl><svg width="14" height="14" aria-hidden="true"><use href="#i-down"/></svg>EVAL template with IDs</button>' : '' },
      { id: 'qs-drop', short: 'Final EVAL', title: 'Drop the Final EVAL and the DRC-CSAT', done: EV, note: EV ? `${Q.src || 'typed by hand'} · ${Q.by || ''} ${Q.at ? fmtWhen(Q.at) : ''}${csatF ? ` · CSAT: ${Q.csatSrc.file}` : ''}` : csatF ? `CSAT: ${Q.csatSrc.file}; the Final EVAL still to come` : '',
        cap: 'The month\'s Final EVAL workbook (Virgin, FRiENDi and Leaders sheets) and the DRC\'s CSAT results (each agent\'s CSAT): drop both at once, or one at a time. Names are matched to the roster; anything left over is linked in the next steps.',
        acts: can ? `<button class="btn sm${EV ? '' : ' primary'}" data-qdrop><svg width="14" height="14" aria-hidden="true"><use href="#i-up"/></svg>${EV ? 'Drop newer files' : 'Drop the files'}</button>` : '',
        body: (Q && Q.figs ? `<p class="hint" data-qfigs>Month figures from ${esc(Q.figsSrc || 'the quality sheet')}: ${esc(qFigsText(Q.figs))}.</p>` : '') + (EV ? '' : can ? '<div class="card qdrop" data-qdropzone><svg width="22" height="22" aria-hidden="true"><use href="#i-up"/></svg><b>Drop the Final EVAL and the CSAT results here</b><span>both at once, or one at a time · or use the button above</span></div>' : `<div class="card empty"><b>No quality results for ${esc(ymLabel(k))} yet</b>The quality team has not added them yet.</div>`) },
      { id: 'qs-names', short: 'Names', title: 'Link every name', done: !!Q && !U0.length, note: Q ? (U0.length ? `${plural(U0.length, 'name')} need you` : 'every name linked') : '',
        cap: Q ? '' : 'The names the tool could not match to the roster show here, to link by hand.', body: o.unm || '' },
      { id: 'qs-csat', short: 'DRC-CSAT', title: csatF ? 'The month\'s DRC-CSAT' : 'Type the month\'s DRC-CSAT', done: csat, note: csatF ? `${plural(Object.keys(Q.csatRows || {}).length, 'agent')} from the CSAT file${(Q.csatLeft || []).length ? `, ${(Q.csatLeft || []).length} to choose` : ''}` : '',
        acts: can ? `<button class="btn sm" data-qdrop><svg width="14" height="14" aria-hidden="true"><use href="#i-up"/></svg>${csatF ? 'Drop a newer CSAT file' : 'Drop the CSAT file'}</button>` : '',
        body: (csatBoxHtml(k, 'q') ? `${safeHtml(csatFileHtml, k)}${csatBoxHtml(k, 'q')}` : '') },   // only when a scorecard has DRC-CSAT
      { id: 'qs-check', short: 'Check and correct', title: 'Check and correct the quality KPIs', done: locked, note: locked ? 'the month is final' : '',
        cap: 'Each team\'s table and the team leads\' items. A change counts straight away in every scorecard, until the senior manager finalizes the month.', body: `${o.tab || ''}${o.lead || ''}` },
      { id: 'qs-obj', short: 'Objections', title: 'Fix the accepted objections', done: !ofx, note: ofx ? '' : 'none to fix', cap: 'Objections on a quality KPI the supervisors accepted: correct the value, then mark it fixed.', body: ofx },
    ].filter(x => x.id !== 'qs-csat' || x.body);
    const sts = stepStates(L.map(x => x.done));
    // Edition 2.0 (4.6): the six steps in three stages: 1 Prepare, 2 Load and link, 3 Check and close
    const ST = [['Prepare', ['qs-tpl']], ['Load and link', ['qs-drop', 'qs-names', 'qs-csat']], ['Check and close', ['qs-check', 'qs-obj']]];
    return ST.map(([name, ids], si) => {
      const it = L.map((x, i) => ({ x, i })).filter(o => ids.includes(o.x.id)); if (!it.length) return '';
      const done = it.every(o => sts[o.i] === 'done'), now = it.some(o => sts[o.i] === 'next');
      return `<section class="qstage${done ? ' done' : now ? ' cur' : ''}" data-qstage="${si + 1}" aria-labelledby="qst-${si + 1}"><h2 class="qsh" id="qst-${si + 1}"><span class="msl" aria-hidden="true">${si + 1}</span>${esc(name)} <span class="mwchip ${done ? 'good' : now ? 'warn' : ''}">${done ? 'Done' : now ? 'Now' : 'Later'}</span></h2><div class="flow">${it.map(o => stepHtml(o.i + 1, { ...o.x, st: sts[o.i] })).join('')}</div></section>`;
    }).join('');
  };
  if (!Q) { body.innerHTML = head + qSteps({}); return; }
  const R = rosterRows(), U = Q.unmatched || [], linked = new Set([...Object.keys(Q.rows || {}), ...Object.keys(Q.leaders || {})]);
  const C = (Q.check || []).map((c, i) => ({ ...c, i })).filter(c => linked.has(c.pid));
  const nmOf = pid => { const p = R.find(x => x._id === pid); return p ? gname(effP(pid) || p) || p.name : ''; };
  const whereOf = pid => { const p = R.find(x => x._id === pid); return p ? unitOf(p) : ''; };
  if (can && U.length && qTried[k] !== rosterSig() && Q.rsig !== rosterSig()) setTimeout(() => relinkLeft(k, true), 0);   // the roster changed: look again
  const total = linked.size + U.length;
  const others = R.filter(p => !linked.has(p._id)).sort((a, b) => String(gname(a) || a.name).localeCompare(String(gname(b) || b.name)));
  const pickList = (u, i) => {
    const alts = (u.alts || []).filter(a => !linked.has(a.pid) && R.some(p => p._id === a.pid));
    return `${alts.length ? `<span class="qalts">${alts.map(a => `<button class="btn sm${a === alts[0] ? ' primary' : ''}" data-qpick="${i}|${esc(a.pid)}" title="${esc(a.why)}">${esc(nmOf(a.pid))} <small>${esc(whereOf(a.pid))}</small></button>`).join('')}</span>` : '<span class="sg">Nobody in the roster fits</span>'}
      <select class="cell" data-qlink="${i}" aria-label="Who ${esc(u.name)} is"><option value="">Someone else…</option>${others.map(p => `<option value="${esc(p._id)}">${esc(gname(effP(p._id) || p) || p.name)} · ${esc(p.brand || '')} ${esc(p.team || '')}</option>`).join('')}</select>
      <button class="btn sm ghost" data-qskip="${i}" title="This person is not in our roster (left, or not ours)">Not ours</button>`;
  };
  const unm = `<div class="card qnames"><div class="cardhead"><div><h2>Names in the EVAL · ${total}</h2>
    <p class="cap">Linked by the tool from the roster, Genesys and email names and the names in past months' files, even when spelt differently (Saleh / Salih, Al-Qahtani / alQhatani). Only when one person clearly fits; one person per name; remembered next month.</p></div>
    ${can && U.length ? '<button class="btn sm" data-qrelink>Look again</button>' : ''}</div>
    <div class="qcount"><span class="ok"><b>${linked.size}</b> linked</span>${C.length ? `<span class="warn"><b>${C.length}</b> to glance at</span>` : ''}${U.length ? `<span class="bad"><b>${U.length}</b> need you</span>` : ''}${!C.length && !U.length ? '<span class="ok">Every name is linked and checked.</span>' : ''}</div>
    ${C.length ? `<div class="sechead"><h3 class="sub">Linked by the tool · glance at these</h3><span class="spacer"></span>${can ? '<button class="btn sm" data-qokall>All right</button>' : ''}</div><ul class="ilist qcheck">${C.map(c => `<li><span class="nm" dir="auto">${esc(c.name)}</span><span class="arrow" aria-hidden="true">→</span><button class="linkbtn nm" data-open="${esc(c.pid)}" dir="auto">${esc(nmOf(c.pid))}</button><span class="sg">${esc(whereOf(c.pid))} · ${esc(c.why || '')}</span><span class="sp"></span>${can ? `<span class="acts"><button class="btn sm" data-qok="${c.i}">Right</button><button class="btn sm ghost" data-qnot="${c.i}">Not this person</button></span>` : ''}</li>`).join('')}</ul>` : ''}
    ${U.length ? `<h3 class="sub">Need you · choose who each one is</h3><ul class="ilist qlink">${U.map((u, i) => `<li><span class="nm" dir="auto">${esc(u.name)}</span><span class="sg">${esc(u.kind === 'leader' ? 'team lead' : [u.sheet, u.section].filter(Boolean).join(' · '))}${u.status ? ' · ' + esc(u.status) : qObsOf(u) != null ? ' · ' + pct(qObsOf(u), 1) : ''}</span><span class="sp"></span>${can ? `<span class="acts">${pickList(u, i)}</span>` : ''}</li>`).join('')}</ul>` : ''}</div>`;
  const q = normName(state.qQ || '');
  const people = Object.entries(Q.rows || {}).map(([pid, x]) => ({ pid, x: qUp(x, k), p: R.find(p => p._id === pid) })).filter(o => o.p && (!q || normName(`${o.x.n} ${o.p.name}`).includes(q)))
    .sort((a, b) => unitRank(unitOf(a.p)) - unitRank(unitOf(b.p)) || String(a.x.n).localeCompare(String(b.x.n)));
  const fixed = qFixed(k), map = rowsByPid(k);
  const tab = qExceptionsHtml(k, Q, R) + qTablesHtml(people, k, can, fixed, map);   // Edition 2.0: the exceptions first, then the grid
  const L = Object.entries(Q.leaders || {}).map(([pid, x]) => ({ pid, x, p: R.find(p => p._id === pid) })).filter(o => o.p);
  const lead = L.length || can ? `<div class="card"><h2>Team leads · quality items</h2><p class="cap">From the Leaders sheet: each item is the part of its weight the lead earned (5% of 5% is full marks). They count in the supervisors' scorecards.</p>
    <div class="tablewrap restab"><table><thead><tr><th>Team lead</th>${LEADER_ITEMS.map(([, l, w]) => `<th class="r">${esc(l)} <small>${pct(w, 0)}</small></th>`).join('')}<th class="r">Total</th></tr></thead><tbody>
    ${L.map(({ pid, x, p }) => `<tr><td>${esc(gname(effP(pid) || p) || x.n)}</td>${LEADER_ITEMS.map(([id]) => `<td class="r">${can ? `<input class="cell qv" data-qlead="${esc(pid)}" data-qi="${id}" value="${x.items[id] == null ? '' : +(x.items[id] * 100).toFixed(2)}" inputmode="decimal" placeholder="–" aria-label="${esc(id)}">` : pct(x.items[id], 2)}</td>`).join('')}<td class="r num"><b>${pct(sum(Object.values(x.items || {})), 1)}</b></td></tr>`).join('') || `<tr><td colspan="${LEADER_ITEMS.length + 2}" class="empty">No team leads in this EVAL.</td></tr>`}
    </tbody></table></div></div>` : '';
  const log = (Q.log || []).length ? `<details class="card wslog"><summary>Changes by hand · ${Q.log.length}</summary><ul class="ilist">${Q.log.slice().reverse().map(e => `<li><span class="nm">${esc(e.what)}</span><span class="sg">${esc(e.by || '')} · ${esc(fmtWhen(e.at))}</span></li>`).join('')}</ul></details>` : '';
  const keep = document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-qq]') ? document.activeElement.selectionStart : null;
  body.innerHTML = head + qSteps({ unm, tab, lead }) + (log ? phaseHtml('To look things up') + log : '');
  if (keep != null) { const i = body.querySelector('[data-qq]'); if (i) { i.focus(); i.setSelectionRange(keep, keep); } }
  reveal(body);
}
/** Edition 2.0 (4.6): the check starts with the exceptions: scores out of range, agents of the EVAL's teams with no evaluation, and
    critical errors (an attitude one stops the incentive), each with the agent to open; then the full grid */
function qExceptionsHtml(k, Q, R) {
  const rows = Object.entries(Q.rows || {}).map(([pid, x]) => ({ pid, x: qUp(x, k), p: R.find(p => p._id === pid) })).filter(o => o.p);
  const nm = o => gname(effP(o.pid) || o.p) || o.x.n || o.p.name, out = [], crit = [];
  for (const o of rows) {
    if (o.x.status) continue;
    for (const [f, l] of Q_TPL[qTplOf(o.p, k)] || []) { const v = qVal(o.x, f); if (v != null && Number.isFinite(+v) && (+v < 0 || +v > 1)) out.push({ o, l, v }); }
    if ((o.x.crit || []).length) crit.push({ o, att: (o.x.crit || []).some(c => ATTITUDE.test(c.type || '')), t: (o.x.crit || []).map(c => c.type).join('; ') });
  }
  const units = new Set(rows.map(o => unitOf(o.p))), has = new Set(rows.map(o => o.pid)), inMonth = rowsByPid(k);   // the month's own agents only
  const none = R.filter(p => p.status !== 'Inactive' && inMonth.has(p._id) && units.has(unitOf(p)) && !has.has(p._id) && !spvList().some(s => s.pid === p._id));
  const who = (pid, n) => `<button class="linkbtn nm" data-open="${esc(pid)}" data-agent="${esc(pid)}" dir="auto">${esc(n)}</button>`;
  const L = [
    out.length ? `<li class="warn"><b>${plural(out.length, 'score')} out of range</b> (under 0% or over 100%): ${out.slice(0, 8).map(e => `${who(e.o.pid, nm(e.o))} · ${esc(e.l)} ${esc(qPctTxt(e.v))}`).join(', ')}${out.length > 8 ? '…' : ''}</li>` : '',
    none.length ? `<li class="warn"><b>${plural(none.length, 'agent')} with no evaluation</b> in the EVAL's teams: ${none.slice(0, 8).map(p => who(p._id, gname(effP(p._id) || p) || p.name)).join(', ')}${none.length > 8 ? '…' : ''}</li>` : '',
    crit.length ? `<li class="${crit.some(c => c.att) ? 'bad' : 'warn'}"><b>${plural(crit.length, 'agent')} with a critical error</b>${crit.some(c => c.att) ? ' (an attitude one stops the incentive)' : ''}: ${crit.slice(0, 8).map(c => `${who(c.o.pid, nm(c.o))} · ${esc(c.t)}`).join(', ')}${crit.length > 8 ? '…' : ''}</li>` : '',
  ].filter(Boolean);
  return `<div class="card qexc"><h2>Check these first</h2>${L.length ? `<ul class="ilist">${L.join('')}</ul>` : '<p class="hint">Nothing out of the ordinary: every score is between 0% and 100%, every agent of these teams has an evaluation, and nobody has a critical error.</p>'}</div>`;
}
/** the Final EVAL as a workbook to fill in, with every agent's national ID (Virgin and FRiENDi sheets, a section per team, the
    columns the tool reads). Filled in and dropped back, each row links by its ID: no names to guess. */
async function evalTemplate(k) {
  const leads = new Set(supervisors().map(x => x.pid)), order = t => DEP_ORDER.indexOf(t) + 1 || 99;
  const map = k && monthHasAtt(k) ? rowsByPid(k) : null;   // a month built already: only the people with a schedule in it
  const R = rosterRows().filter(p => p.status !== 'Inactive' && !p.out && !leads.has(p._id) && !['MG', 'OP'].includes(normSpace(p.team)) && (!map || !hideNoSched() || (map.get(p._id) && !noSchedRow(map.get(p._id), k))));
  const nm = p => gname(effP(p._id) || p) || p.name, sheets = [], idCol = { h: 'National ID', t: 'text', w: 14 }, nmCol = { h: 'Agent Name', t: 'text', w: 34 };
  const ce = [{ h: 'Critical Error', t: 'text', w: 28 }, { h: 'Number of Critical Errors', t: 'int', w: 14 }];
  // the quality team's own template; CT scores one Evaluation score
  const MAIN = [idCol, nmCol, { h: 'Call QA', t: 'pct', w: 11 }, { h: 'Ticket QA / Empowerment Utilization', t: 'pct', w: 20 }, { h: 'Call Reason & FCR Accuracy', t: 'pct', w: 18 }, { h: 'Final Score (Average of Call QA, Ticket QA & CR)', t: 'pct', w: 24 }, ...ce];
  const CTC = [idCol, nmCol, { h: 'Evaluation score', t: 'pct', w: 14 }, { h: 'Final Score', t: 'pct', w: 12 }, ...ce];
  const isCt = p => qTplOf(p, k) === 'ct';
  const sheetOf = (name, L, cols, sub) => {
    if (!L.length) return; const rows = [], blank = cols.slice(2).map(c => (c.t === 'text' ? '' : null));
    for (const t of [...new Set(L.map(p => `${p.brand || '–'} · ${normSpace(p.team) || '–'}`))].sort(sortUnits)) {
      rows.push(['', `${t}${DEP_NAMES[t.split(' · ')[1]] ? ' · ' + DEP_NAMES[t.split(' · ')[1]] : ''}`.replace(/-/g, ' '), ...blank]);   // a section title (no dash: the reader skips titles with one)
      for (const p of L.filter(x => `${x.brand || '–'} · ${normSpace(x.team) || '–'}` === t).sort((a, b) => nm(a).localeCompare(nm(b)))) rows.push([Core.cleanId((effP(p._id) || p).nid) || '', nm(p), ...blank]);
    }
    sheets.push({ name, title: `Final EVAL - ${name} - ${ymLabel(k)}`, sub, cols, rows, freezeCol: 2 });
  };
  const subM = 'Type the scores (95 or 95%). Keep the National ID column: the tool links each row by it. A blank Final Score is the average of Call QA, Ticket QA and CR. Call QA is Quality Observations; Ticket QA is Empowerment Utilization. Write "Annual leave" in Call QA for someone away.';
  for (const sh of ['Virgin', 'FRiENDi']) sheetOf(sh, R.filter(p => !isCt(p) && (normBrand(p.brand) === 'Virgin' ? 'Virgin' : 'FRiENDi') === sh), MAIN, subM);
  sheetOf('CT', R.filter(isCt), CTC, 'Type the Evaluation score (95 or 95%). Keep the National ID column. A blank Final Score is the Evaluation score.');
  if (!sheets.length) { toast('Nobody in the roster yet.'); return; }
  // the month's figures of the whole floor that only the quality team has (Kpi.readFigs reads them back; the rest Cadence works out)
  sheets.push({ name: 'Month figures', title: `Month figures - ${ymLabel(k)}`, freezeCol: 1,
    sub: 'The figures of the whole floor for the month (85 or 85%). Cadence works the others out itself: Resources Adherence and the Digital manager\'s Utilization from the Genesys adherence, each brand\'s AHT and Service Level from the Daily run, DRC-CSAT from the CSAT file. A figure left empty is not used.',
    cols: [{ h: 'Figure', t: 'text', w: 44 }, ...['Virgin', 'FRiENDi', 'FRiENDi Pay', 'All brands'].map(h => ({ h, t: 'text', w: 13 }))],
    rows: [['Floor Quality of Service / Empowerment (%)', '', '', '', ''], ['DRC-CSAT of the floor (%), when not the CSAT file\'s overall', '', '', '', ''], ['Complaints Resolution Time (%)', '', '', '', ''], ['Digital Team Resolution Time (minutes)', '', '', '', '']] });
  const [y, m] = k.split('-').map(Number);
  await xlBook(`Final EVAL - ${MONTH_LONG[m - 1]} ${y} - with IDs.xlsx`, sheets);
}
/** who the Quality results workbook lists for a month: everyone of the month whose scorecard has a KPI the quality team owns
    (Quality Observations, Empowerment Utilization, Call Reason & FCR Accuracy, QA Evaluation, DRC-CSAT), and everyone in the Final
    EVAL, each with their department (the roster's team) */
function qExportPeople(k) {
  const Q = state.quality[k] || {}, R = rosterRows(), by = new Map(R.map(p => [p._id, p]));
  const hasQ = p => { const c = cardOf(p, k); return !!(c && (c.kpis || []).some(x => x.src === 'file' && ownerOf(x) === 'quality')); };   // a KPI the quality team owns on that card
  const month = k ? rowsByPid(k) : new Map(), pids = new Set();
  for (const pid of month.keys()) { const p = by.get(pid); if (p && !Core.notAPerson(p.name) && hasQ(p)) pids.add(pid); }
  for (const pid of Object.keys(Q.rows || {})) if (by.has(pid)) pids.add(pid);
  return [...pids].map(pid => { const p = by.get(pid); return { pid, p, dep: normSpace(p.team).toUpperCase() || '–', x: (Q.rows || {})[pid] ? qUp(Q.rows[pid], k) : null, q: hasQ(p) }; });
}
/** The Quality results workbook (Quality › Excel): one sheet per department, in the departments' usual order, listing every
    employee of the month whose scorecard has a quality KPI and everyone the Final EVAL has. Each row: the EVAL's scores as the
    quality team's template has them and every quality KPI on that department's scorecards as it counts; someone the EVAL does not
    have is listed too, with "No evaluation", so a missing evaluation shows. The team leads' quality items keep their own sheet. */
async function exportQuality() {
  const k = qMonthNow(), Q = state.quality[k] || {}; if (!k) return;
  const P = qExportPeople(k); if (!P.length && !Object.keys(Q.leaders || {}).length) { toast(`Nobody in ${ymLabel(k)} has a quality KPI yet.`); return; }
  const KP = qualityKpis(), leads = new Set(supervisors().map(s => s.pid));
  const nm = o => gname(effP(o.pid) || o.p) || (o.x && o.x.n) || o.p.name;
  const kpiIds = L => new Set(L.flatMap(o => ((cardOf(o.p, k) || {}).kpis || []).map(x => x.id)));
  const brandRank = b => ['Virgin', 'Friendi', 'Friendi Pay'].indexOf(normBrand(b)) + 1 || 9;
  const deps = [...new Set(P.map(o => o.dep))].sort((a, b) => (DEP_ORDER.indexOf(a) + 1 || 99) - (DEP_ORDER.indexOf(b) + 1 || 99) || a.localeCompare(b));
  const used = new Set(['Team leads']), sheetName = d => { let s = d.replace(/[\\/?*[\]:]/g, ' ').slice(0, 28) || 'Other', n = s, i = 2; while (used.has(n)) n = `${s} ${i++}`; used.add(n); return n; };
  const sheets = deps.map(d => {
    const L = P.filter(o => o.dep === d).sort((a, b) => brandRank(a.p.brand) - brandRank(b.p.brand) || nm(a).localeCompare(nm(b)));
    const ids = kpiIds(L), ct = L.some(o => qTplOf(o.p, k) === 'ct'), main = L.some(o => qTplOf(o.p, k) !== 'ct');
    // the quality team's template, as on the page (CT scores an Evaluation score), with the values as corrected by hand; then any
    // other quality KPI the department's scorecards have, and DRC-CSAT (one score for the month) when they have it
    const C = [...(main ? Q_TPL.main.filter(([f]) => f !== 'final') : []), ...(ct ? Q_TPL.ct.filter(([f]) => f !== 'final') : []), ['final', ct && !main ? 'Final Score' : 'Final Score (Average of Call QA, Ticket QA & CR)'],
      ...KP.filter(x => !['qobs', 'emp', 'fcr', 'qa', 'csat'].includes(x.id) && ids.has(x.id)).map(x => [x.id, x.name]), ...(ids.has('csat') ? [['csat', 'DRC-CSAT']] : [])];
    const cols = [{ h: 'Employee', t: 'text', w: 30 }, { h: 'National ID', t: 'text', w: 13 }, { h: 'Brand', t: 'text', w: 11 }, { h: 'Team', t: 'text', w: 8 }, { h: 'Supervisor', t: 'text', w: 22 },
      ...C.map(([, l]) => ({ h: l, t: 'pct', w: Math.min(24, Math.max(11, Math.round(l.length * 0.6))) })), { h: 'Critical errors', t: 'text', w: 30 }, { h: 'Number of critical errors', t: 'int', w: 12 }, { h: 'Note', t: 'text', w: 24 }];
    const rows = L.map(o => {
      const x = o.x, mine = new Set(((cardOf(o.p, k) || {}).kpis || []).map(z => z.id)), tpl = qTplOf(o.p, k);
      const own = f => (f === 'callqa' || f === 'emp' || f === 'fcr' ? tpl !== 'ct' : f === 'qa' ? tpl === 'ct' : f === 'final' ? true : mine.has(f));   // a column that is not this person's stays empty
      const val = f => { if (!own(f) || (x && x.status)) return null; const v = x ? qVal(x, f) : null; return v != null ? v : f === 'csat' && mine.has('csat') ? csatOwn(k, o.p) ?? (c => (c === Kpi.NA ? null : c))(csatFor(k, cardOf(o.p, k), o.p, null)) : null; };   // their own CSAT (the CSAT file), else as it counts for them (csatFor; N/A empty)
      const note = x && x.status ? x.status : x ? '' : leads.has(o.pid) ? 'Team lead: items on the Team leads sheet' : [...mine].some(id => ['qobs', 'emp', 'fcr', 'qa'].includes(id)) ? 'No evaluation' : '';
      const n = ((x && x.crit) || []).reduce((a, c) => a + (+c.n || 1), 0);
      return [nm(o), Core.cleanId((effP(o.pid) || o.p).nid) || '', o.p.brand || '', o.p.team || '', spvOf(o.pid).map(a => a.name).join(', '),
        ...C.map(([f]) => val(f)), ((x && x.crit) || []).map(c => c.type).join('; '), n || null, note];
    });
    return { name: sheetName(d), title: `Quality results - ${d}${DEP_NAMES[d] ? ` · ${DEP_NAMES[d]}` : ''} - ${ymLabel(k)}`, sub: `${Q.src ? `${Q.src} · ` : ''}${plural(L.length, 'employee')} · ${stamp(k)}`, cols, rows };
  });
  sheets.push({ name: 'Team leads', title: `Team leads - ${ymLabel(k)}`, sub: stamp(k), cols: [{ h: 'Team lead', t: 'text', w: 30 }, ...LEADER_ITEMS.map(([, l]) => ({ h: l, t: 'pct' })), { h: 'Total', t: 'pct' }],
    rows: Object.entries(Q.leaders || {}).map(([pid, x]) => [supName(pid) || x.n, ...LEADER_ITEMS.map(([id]) => x.items[id] ?? null), sum(Object.values(x.items || {}))]) });
  await xlBook(`Quality results - ${ymLabel(k)}.xlsx`, sheets);
}
// events
$('qualityBar').addEventListener('change', e => { if (e.target.matches('[data-qmonth]')) { state.qMonth = e.target.value; renderWs(); } });
$('qualityBody').addEventListener('change', e => { if (e.target.matches('[data-qmove]')) qMoveTo = e.target.value; if (e.target.matches('[data-csatpick]') && e.target.value) csatPick(qMonthNow(), +e.target.dataset.csatpick, e.target.value); });
$('qualityBody').addEventListener('click', e => { if (e.target.closest('[data-qmovego]')) { const s = $('qualityBody').querySelector('[data-qmove]'); qMove(qMonthNow(), (s && s.value) || qMoveTo); } });
const qPicker = Object.assign(document.createElement('input'), { type: 'file', accept: '.xlsx,.xlsm,.xlsb', multiple: true, hidden: true, id: 'qPicker' }); document.body.appendChild(qPicker);
/** files for the Quality page, one drop or one choice: each is the Final EVAL or the DRC-CSAT results; anything else is said */
async function qFiles(list) {
  const no = [];
  for (const f of [...list]) {
    const it = { name: f.name, file: f };
    if (await tryEvalFile(it, null, qMonthNow())) continue;
    if (await tryCsatFile(it, qMonthNow())) continue;
    if (await tryFigsFile(it, qMonthNow())) continue;
    no.push(f.name);
  }
  if (no.length) toast(`${no.join(', ')}: not the Final EVAL (no "Agent Name" with Call QA or Final Score), not the CSAT results (no Name, Count Of Response and CSAT) and no Month figures table.`);
}
qPicker.addEventListener('change', async () => { const L = [...qPicker.files]; qPicker.value = ''; if (L.length) await qFiles(L); });
$('v-quality').addEventListener('click', e => {
  if (e.target.closest('[data-qdrop], [data-qdropzone]')) { qPicker.click(); return; }
  if (e.target.closest('[data-x="quality"]')) { exportQuality(); return; }
  if (e.target.closest('[data-qtpl]')) { evalTemplate(qMonthNow()); return; }
  if (e.target.closest('[data-qadd]')) {
    const k = qMonthNow(), Q = state.quality[k] || { rows: {} }, R = rosterRows().filter(p => !(Q.rows || {})[p._id]);
    const nm = prompt('Who? Type the name as it is in the roster.'); if (!nm) return;
    const p = R.find(x => normName(gname(x) || x.name) === normName(nm) || normName(x.name) === normName(nm)); if (!p) { toast('Nobody with that name who is not already in the list.'); return; }
    qEdit(k, Q2 => { Q2.rows = Q2.rows || {}; Q2.rows[p._id] = { n: gname(p) || p.name, kpi: {}, crit: [], qv: 2 }; }, `Added ${p.name}`); return;
  }
  if (e.target.closest('[data-qrelink]')) { relinkLeft(qMonthNow()); return; }
  if (e.target.closest('[data-qokall]')) { const k = qMonthNow(), n = (state.quality[k].check || []).length; qEdit(k, Q => { for (const c of Q.check || []) { const r = (Q.rows || {})[c.pid] || (Q.leaders || {})[c.pid]; if (r && r.how) r.how.sure = true; } Q.check = []; }, `Checked all ${plural(n, 'link')} the tool made`); return; }
  const ok = e.target.closest('[data-qok]');
  if (ok) { const k = qMonthNow(), c = (state.quality[k].check || [])[+ok.dataset.qok]; if (!c) return; qEdit(k, Q => { Q.check = (Q.check || []).filter(x => !(x.pid === c.pid && x.name === c.name)); const r = (Q.rows || {})[c.pid] || (Q.leaders || {})[c.pid]; if (r && r.how) r.how.sure = true; }, `Checked: "${c.name}" is ${supName(c.pid)}`); return; }
  const not = e.target.closest('[data-qnot]');
  if (not) { qUnlink(qMonthNow(), +not.dataset.qnot); return; }
  const pick = e.target.closest('[data-qpick]');
  if (pick) { const [i, pid] = pick.dataset.qpick.split('|'); qLinkLeft(qMonthNow(), +i, pid); return; }
  const skip = e.target.closest('[data-qskip]');
  if (skip) { qLinkLeft(qMonthNow(), +skip.dataset.qskip, '-'); return; }
  const op = e.target.closest('[data-open]'); if (op) { state.personK = qMonthNow(); openPerson(op.dataset.open); }
});
/** a name left in the EVAL, linked by hand (or set aside: "-") */
function qLinkLeft(k, i, pid) {
  const Q0 = state.quality[k], u0 = Q0 && (Q0.unmatched || [])[i]; if (!u0) return;
  if (pid !== '-' && ((Q0.rows || {})[pid] || (Q0.leaders || {})[pid])) { toast(`${supName(pid)} is already linked to another name. Use "Not this person" on that one first.`); return; }
  qEdit(k, Q => {
    const at = (Q.unmatched || []).findIndex(u => qKey(u.name) === qKey(u0.name)); if (at < 0) return;
    const u = Q.unmatched[at]; Q.unmatched.splice(at, 1);
    if (pid === '-') { Q.skipped = [...(Q.skipped || []), u.name]; return; }
    Q.links = { ...(Q.links || {}), [qKey(u.name)]: pid };
    if (Q.no && Q.no[qKey(u.name)]) Q.no[qKey(u.name)] = Q.no[qKey(u.name)].filter(x => x !== pid);
    if (u.kind === 'leader') { Q.leaders = Q.leaders || {}; Q.leaders[pid] = { n: u.name, items: u.items || {}, how: { why: 'linked by hand', score: 1, sure: true } }; }
    else { Q.rows = Q.rows || {}; Q.rows[pid] = qRowOf({ ...u, how: { why: 'linked by hand', score: 1, sure: true } }, Q.rows[pid]); }
  }, pid === '-' ? `"${u0.name}" is not in our roster` : `Linked "${u0.name}" to ${supName(pid)}`);
}
/** a link the tool made that is wrong: the name goes back to the list, and the tool never links that pair again */
async function qUnlink(k, ci) {
  const Q0 = state.quality[k], c = Q0 && (Q0.check || [])[ci]; if (!c) return;
  const { links, no } = qSaved(), key = qKey(c.name);
  no[key] = [...new Set([...(no[key] || []), c.pid])]; delete links[key];
  await qEdit(k, Q => {
    const isLead = c.kind === 'leader', src = isLead ? (Q.leaders || {})[c.pid] : (Q.rows || {})[c.pid];
    if (!src) return;
    if (isLead) delete Q.leaders[c.pid]; else delete Q.rows[c.pid];
    if (Q.links) delete Q.links[key];
    Q.no = { ...(Q.no || {}), [key]: [...new Set([...((Q.no || {})[key] || []), c.pid])] };
    Q.check = (Q.check || []).filter(x => !(x.pid === c.pid && x.name === c.name));
    const left = isLead ? { name: c.name, kind: 'leader', items: src.items || {} } : { name: c.name, kind: 'agent', sheet: src.sheet || '', section: src.section || '', callqa: src.eval ? src.eval.callqa : null, ticketqa: src.eval ? src.eval.ticketqa : null, cr: src.eval ? src.eval.cr : null, eval: src.eval ? src.eval.ev : null, final: src.eval ? src.eval.final : null, crit: src.crit || [], status: src.status || '' };
    const M = matchEval(isLead ? { rows: [], leaders: [left] } : { rows: [left], leaders: [] }, links, Q.no);
    const alts = ((M.unmatched[0] || {}).alts || []).filter(a => a.pid !== c.pid);
    Q.unmatched = [...(Q.unmatched || []), qLeft({ ...left, alts })];
  }, `"${c.name}" is not ${supName(c.pid)}: unlinked`);
}
$('v-quality').addEventListener('input', e => { if (e.target.matches('[data-qq]')) { state.qQ = e.target.value; renderWs(); } });
/** one quality value typed for one person (v: 0..1 or null), as the table and the paste of a column both change it */
function qSetVal(Q, pid, id, v) {
  const r = Q.rows[pid] = Q.rows[pid] || { n: supName(pid), kpi: {}, qv: 2 }; r.kpi = r.kpi || {};
  if (id === 'callqa' || id === 'final') r.eval = { ...(r.eval || {}), [id]: v }; else if (v == null) delete r.kpi[id]; else r.kpi[id] = v;
  if (id === 'final') r.finalHand = v != null;   // a typed Final Score stays as typed
  if (['callqa', 'emp', 'fcr', 'qa'].includes(id) && !r.finalHand) {   // else it is the average of Call QA, Ticket QA and CR, as in the template (CT: the Evaluation score)
    const parts = ['callqa', 'emp', 'fcr'].map(f => qVal(r, f)).filter(x => x != null), f = parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : qVal(r, 'qa');
    r.eval = { ...(r.eval || {}), final: f == null ? null : Math.round(f * 10000) / 10000 };
  }
  if (['callqa', 'emp', 'fcr', 'qa', 'final'].includes(id)) { const qo = qObsOf(r.eval); if (qo == null) delete r.kpi.qobs; else r.kpi.qobs = Math.round(qo * 10000) / 10000; }   // Quality Observations follows Call QA
}
const qLabel = id => (id === 'callqa' ? 'Call QA' : id === 'emp' ? 'Ticket QA / Empowerment Utilization' : id === 'fcr' ? 'Call Reason & FCR Accuracy' : id === 'final' ? 'Final Score' : id === 'qa' ? 'Evaluation score' : (qualityKpis().find(x => x.id === id) || { name: id }).name);
// the team tabs above the table: one team at a time, or All
$('v-quality').addEventListener('click', e => { const b = e.target.closest('[data-qunit]'); if (!b) return; state.qUnit = b.dataset.qunit; renderWs(); const n = $('qualityBody').querySelector(`[data-qunit="${CSS.escape(b.dataset.qunit)}"]`); if (n) n.focus(); });
// a column pasted from Excel (or the EVAL) into a box: that box and the ones under it in the same column, in one change (logged once)
$('v-quality').addEventListener('paste', e => {
  const t = e.target; if (!t.matches || !t.matches('input[data-qk]')) return;
  const lines = String((e.clipboardData || window.clipboardData).getData('text') || '').replace(/\r/g, '').split('\n'); while (lines.length && !normSpace(lines[lines.length - 1])) lines.pop();
  if (lines.length < 2) return;   // one value: the box takes it as usual
  e.preventDefault();
  const id = t.dataset.qk, boxes = [...t.closest('tbody').querySelectorAll(`input[data-qk="${CSS.escape(id)}"]`)], i0 = boxes.indexOf(t);
  const pairs = lines.slice(0, boxes.length - i0).map((l, j) => { const raw = normSpace(l.split('\t')[0]); return { pid: boxes[i0 + j].dataset.qp, raw, v: raw === '' ? null : qPct(raw) }; });
  const bad = pairs.filter(x => x.raw !== '' && (x.v == null || x.v < 0 || x.v > 1.0001));
  if (bad.length) { toast(`Not pasted: "${bad[0].raw}" is not a percentage (row ${pairs.indexOf(bad[0]) + 1}).`); return; }
  const k = qMonthNow(), left = lines.length - pairs.length;
  qEdit(k, Q => { for (const x of pairs) qSetVal(Q, x.pid, id, x.v); }, `${qLabel(id)} pasted for ${plural(pairs.length, 'person', 'people')}`)
    .then(() => toast(`Pasted ${plural(pairs.length, 'value')} of ${qLabel(id)}${left > 0 ? `; ${left} more than the rows under it, left out` : ''}.`));
});
$('v-quality').addEventListener('change', e => {
  const t = e.target, k = qMonthNow();
  if (t.matches('[data-qk]')) {
    const pid = t.dataset.qp, id = t.dataset.qk, v = normSpace(t.value) === '' ? null : qPct(t.value);
    if (normSpace(t.value) !== '' && (v == null || v < 0 || v > 1.0001)) { toast('Type a percentage, like 94 or 94%.'); return; }
    const label = qLabel(id);
    qEdit(k, Q => qSetVal(Q, pid, id, v), `${label} for ${supName(pid)}: ${v == null ? 'empty' : pct(v, 1)}`);
  }
  if (t.matches('[data-qcrit]')) {
    const pid = t.dataset.qcrit, list = normSpace(t.value) ? t.value.split(';').map(normSpace).filter(Boolean).map(s => { const m = /^(.*?)\s*×\s*(\d+)$/.exec(s); return m ? { type: m[1], n: +m[2] } : { type: s, n: 1 }; }) : [];
    qEdit(k, Q => { const r = Q.rows[pid] = Q.rows[pid] || { n: supName(pid), kpi: {} }; r.crit = list; }, `Critical errors for ${supName(pid)}: ${list.map(c => c.type).join('; ') || 'none'}`);
  }
  if (t.matches('[data-qlead]')) {
    const pid = t.dataset.qlead, id = t.dataset.qi, v = normSpace(t.value) === '' ? null : qPct(t.value);
    qEdit(k, Q => { const r = Q.leaders[pid] = Q.leaders[pid] || { n: supName(pid), items: {} }; if (v == null) delete r.items[id]; else r.items[id] = v; }, `${(LEADER_ITEMS.find(x => x[0] === id) || [, id])[1]} for ${supName(pid)}: ${v == null ? 'empty' : pct(v, 2)}`);
  }
  if (t.matches('[data-qlink]')) { const pid = t.value; if (pid) qLinkLeft(k, +t.dataset.qlink, pid); }
});
