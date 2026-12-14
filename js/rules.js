// ================================================================ INCENTIVE RULES: sets of rules in force from a month, changed only by the senior manager or an admin
// The KPI scorecards (KPIs, weights, bands), the incentive bases and the eligibility barriers make one set of rules. A new set
// starts from a month; every month is scored with the set in force for it, so next month's changes never touch a month that
// is closed. Each change is logged with who and when. Everyone else sees the rules read-only.
Object.assign(state, { rules: {}, rulesVer: 0, ruleEdit: null });
const ELIG0 = { minFinal: 0.8, minDays: 5, minMonths: 6 };   // minMonths: months in the job before the incentive (from the joining date on the roster; 0 = no rule)
const canRules = () => ['senior', 'admin'].includes(roleNow());
/** a set's 'who earns it' section, with the months in the job always a whole number from 0 to 60 (it comes from the shared data) */
const eligOf = e => { const x = { ...ELIG0, ...(e || {}) }, n = Math.round(+x.minMonths); return { ...x, minMonths: Number.isFinite(n) ? Math.max(0, Math.min(60, n)) : ELIG0.minMonths }; };
/** the sets of rules, oldest first: [{ from: 'YYYY-MM', cards: {base, bases, teams, people}, elig, count, at, by, log }]. cards.people = a
    person's own base for the months of the set ({pid: {base, src, at, by}}); count = how days, rankings and the incentive are counted */
function ruleVersions() { return Object.values(state.rules || {}).filter(v => v && /^\d{4}-\d{2}$/.test(v.from || '') && v.cards && v.cards.teams).sort((a, b) => a.from.localeCompare(b.from)); }
/** the rules a month is scored with: the newest set that starts on or before it; before the first set, the first rules */
function rulesFor(k) {
  let v = null; for (const x of ruleVersions()) if (!k || x.from <= k) v = x;
  if (v) return { from: v.from, cards: v.cards, elig: eligOf(v.elig), count: countOf(v.count), v };
  return { from: '', cards: state.cards, elig: eligOf(state.cards && state.cards.elig), count: countOf(state.cards && state.cards.count), v: null };
}
/** a set's 'count' section, made whole once per saved object (an edit always puts a new object in its place) */
const countMemo = new WeakMap(), COUNT_DEF = Object.freeze(Kpi.normCount(null)), KDR0 = Kpi.dayRulesKey(COUNT_DEF);
function countOf(c) {
  if (!c || typeof c !== 'object') return COUNT_DEF;
  let n = countMemo.get(c); if (!n) { n = Kpi.normCount(c); countMemo.set(c, n); }
  return n;
}
/** how a month is counted (Kpi.normCount: the defaults when the set changes nothing) */
function countFor(k) { return rulesFor(k === undefined ? rulesK() : k).count; }
/** the month the page is looking at (its rules are the ones shown) */
function rulesK() {
  const w = state.ws;
  if (!w || w === 'build' || w === 'wait') return monthKey();
  if (w === 'quality') return qMonthNow();
  if (w === 'me') return state.meMonth || monthKey();
  return wsMonthNow() || monthKey();
}
const curCards = k => rulesFor(k === undefined ? rulesK() : k).cards;
/** every team card of every set, the newest first (a KPI or a card title from any month) */
function allTeamCards() { const out = []; for (const C of [...ruleVersions().reverse().map(v => v.cards), state.cards]) for (const c of Object.values((C && C.teams) || {})) out.push(c); return out; }
/** the set being looked at in the scorecards drawer: its start month, or '' for the first rules */
function ruleEditKey() {
  const L = ruleVersions();
  if (state.ruleEdit === '' || (state.ruleEdit && L.some(v => v.from === state.ruleEdit))) return state.ruleEdit;
  return rulesFor(rulesK()).from;
}
function ruleCards() { const k = ruleEditKey(); return k && state.rules[k] ? state.rules[k].cards : state.cards; }
function ruleElig() { const k = ruleEditKey(); return eligOf(k && state.rules[k] ? state.rules[k].elig : state.cards.elig); }
/** the set being looked at (its doc, or the first rules) and its 'count' section */
function ruleSet() { const k = ruleEditKey(); return k && state.rules[k] ? state.rules[k] : state.cards; }
function ruleCount() { return countOf(ruleSet().count); }
/** the months a set is in force for, as words */
function ruleRange(from) {
  const L = ruleVersions(), next = L.find(v => v.from > (from || ''));
  if (!from) return next ? `before ${ymLabel(next.from)}` : 'every month';
  if (!next) return `from ${ymLabel(from)} on`;
  const [y, m] = next.from.split('-').map(Number), last = m === 1 ? ymKey(y - 1, 12) : ymKey(y, m - 1);
  return last === from ? `${ymLabel(from)} only` : `${ymLabel(from)} to ${ymLabel(last)}`;
}
/** months a new set may start from: open months in the history, this month and the next three */
function ruleStartMonths() {
  const t = new Date(), S = new Set(wsMonths().filter(k => !monthLocked(k)));
  for (let i = -1; i <= 3; i++) { const d = new Date(t.getFullYear(), t.getMonth() + i, 1); S.add(ymKey(d.getFullYear(), d.getMonth() + 1)); }
  return [...S].filter(k => !state.rules[k] && !monthLocked(k)).sort();
}

// ---------------------------------------------------------------- saving: the first rules stay in config/scorecards, each set in rules/<month>
function saveRules(what) {
  if (!canRules()) { toast('Only the senior manager or an admin changes the incentive rules.'); return false; }
  const k = ruleEditKey(), at = new Date().toISOString(), by = whoNow(), entry = what ? [{ at, by, what }] : [];
  state.incModelCache = null; state.rulesVer++;
  if (!k) { state.cards.log = [...(state.cards.log || []), ...entry].slice(-300); persistCards(); return true; }
  const v = state.rules[k]; if (!v) return false;
  v.log = [...(v.log || []), ...entry].slice(-300); v.at = at; v.by = by;
  const body = JSON.parse(JSON.stringify(v));
  if (state.db) queueWrite('rules/' + k, () => state.db.doc('rules/' + k).set(body)).catch(e => toast(`The rules were not saved (${(e && e.code) || 'error'}).`));
  return true;
}
async function startRules(from) {
  if (!canRules() || !/^\d{4}-\d{2}$/.test(from || '')) return;
  if (state.rules[from]) { state.ruleEdit = from; renderScore(); return; }
  if (monthLocked(from)) { toast(`${ymLabel(from)} is final: start the new rules from a later month.`); return; }
  const base = rulesFor(from), at = new Date().toISOString(), by = whoNow();
  const v = { from, cards: JSON.parse(JSON.stringify({ base: base.cards.base ?? 1000, bases: base.cards.bases || {}, teams: base.cards.teams, ...(base.cards.people ? { people: base.cards.people } : {}), ...(base.cards.tperf ? { tperf: base.cards.tperf } : {}), ...(base.cards.email ? { email: base.cards.email } : {}) })), elig: { ...base.elig },
    ...((base.v ? base.v.count : state.cards.count) ? { count: JSON.parse(JSON.stringify(base.v ? base.v.count : state.cards.count)) } : {}), at, by,
    log: [{ at, by, what: `New rules from ${ymLabel(from)}, copied from ${base.from ? `the rules from ${ymLabel(base.from)}` : 'the first rules'}` }] };
  state.rules[from] = v; state.ruleEdit = from; state.rulesVer++; state.incModelCache = null;
  if (state.db) { try { await queueWrite('rules/' + from, () => state.db.doc('rules/' + from).set(JSON.parse(JSON.stringify(v)))); } catch (e) { toast(`Not saved (${(e && e.code) || 'error'}).`); } }
  toast(`New rules from ${ymLabel(from)}. Change them here; earlier months keep theirs.`);
  renderScore(); refresh(); if (state.ws !== 'build') renderWs();
  const v0 = JSON.parse(JSON.stringify(v));   // Undo removes the new set (as Remove does, without a second entry); Redo puts it back as it was made
  uhRecord({ label: `New rules from ${ymLabel(from)}`, keys: ['rules/' + from], can: () => canRules(), undo: () => dropRules(from, true),
    redo: () => {
      if (state.rules[from]) throw uhNo(`rules from ${ymLabel(from)} are there again`);
      state.rules[from] = JSON.parse(JSON.stringify(v0)); state.ruleEdit = from; state.rulesVer++; state.incModelCache = null;
      if (state.db) queueWrite('rules/' + from, () => state.db.doc('rules/' + from).set(JSON.parse(JSON.stringify(v0))));
      renderScore(); refresh(); if (state.ws !== 'build') renderWs();
    } });
}
async function dropRules(from, again) {   // again: the Redo of a removal (no new entry in the history)
  if (!canRules() || !state.rules[from]) { if (again) throw uhNo('those rules are not there any more'); return; }
  const old = state.rules[from], oldC = JSON.parse(JSON.stringify(old)); delete state.rules[from]; state.ruleEdit = null; state.rulesVer++; state.incModelCache = null;
  const prev = rulesFor(from), at = new Date().toISOString(), what = `Removed the rules from ${ymLabel(from)}: those months use ${prev.from ? `the rules from ${ymLabel(prev.from)}` : 'the first rules'} again`;
  if (prev.v) { prev.v.log = [...(prev.v.log || []), { at, by: whoNow(), what }]; const body = JSON.parse(JSON.stringify(prev.v)); if (state.db) queueWrite('rules/' + prev.from, () => state.db.doc('rules/' + prev.from).set(body)).catch(() => {}); }
  else { state.cards.log = [...(state.cards.log || []), { at, by: whoNow(), what }]; persistCards(); }
  if (state.db) queueWrite('rules/' + from, () => state.db.doc('rules/' + from).delete()).catch(() => {});
  if (!again) undoable(what, { undo: () => { if (state.rules[from]) throw uhNo(`rules from ${ymLabel(from)} are there again`); state.rules[from] = JSON.parse(JSON.stringify(oldC)); state.rulesVer++; if (state.db) queueWrite('rules/' + from, () => state.db.doc('rules/' + from).set(JSON.parse(JSON.stringify(oldC)))); renderScore(); refresh(); },
    redo: () => dropRules(from, true), keys: ['rules/' + from, uhRulesKey(prev.from)], can: () => canRules() });
  renderScore(); refresh(); if (state.ws !== 'build') renderWs();
}
/** the rules collection, live */
function rulesLoaded(sn) {
  const o = {}; sn.docs.forEach(d => { const x = d.data(); if (x && x.cards && x.cards.teams) { if (x.cards.teams) migrateCards(x.cards.teams); o[d.id] = { ...x, from: x.from || d.id, ...(x.count ? { count: Kpi.fromSaved(x.count) } : {}) }; } });
  state.rules = o; state.rulesVer++; state.incModelCache = null;
  if (state.ctx) state.kpi = computeKpi();
  if (!$('dScore').hidden) renderScore();
}
/** a line under a scorecard: which rules a month uses */
function rulesLine(k) {
  const R = rulesFor(k), n = ruleVersions().length;
  if (!n) return '';
  return `<span class="hint">Incentive rules ${R.from ? `from ${esc(ymLabel(R.from))}` : 'from before the first change'}${canRules() ? ' · <button class="linkbtn" data-rulesopen>change</button>' : ''}</span>`;
}
function openRules(k) { state.ruleEdit = k === undefined ? null : k; renderScore(); openDrawer('dScore'); }

// ---------------------------------------------------------------- the scorecards drawer: the rules being looked at, read-only unless allowed
function rulesBarHtml() {
  const can = canRules(), V = ruleVersions(), ek = ruleEditKey(), starts = ruleStartMonths();
  const opts = [['', V.length ? `First rules (${ruleRange('')})` : 'The rules (every month)'], ...V.map(v => [v.from, ruleRange(v.from).replace(/^from/, 'From')])];
  const R = ek ? state.rules[ek] : null, log = ((R ? R.log : state.cards.log) || []).slice().reverse();
  const finals = wsMonths().filter(x => monthLocked(x) && rulesFor(x).from === ek);
  return `<div class="rulesbar">
    <label class="wsfield"><span>Rules</span><select class="cell" id="ruleSel" aria-label="Which rules">${opts.map(([v, l]) => `<option value="${v}"${v === ek ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
    ${can && starts.length ? `<label class="wsfield"><span>Start new rules from</span><span class="rowin"><select class="cell" id="ruleFrom" aria-label="Start new rules from">${starts.map(x => `<option value="${x}"${x === monthKey() ? ' selected' : ''}>${esc(ymLabel(x))}</option>`).join('')}</select><button class="btn sm" id="ruleNew">Start</button></span></label>` : ''}
    ${can && ek ? '<button class="btn sm ghost" id="ruleDel" title="Remove this set: its months use the set before it again">Remove this set</button>' : ''}</div>
    <p class="hint">${esc(ek ? `In force ${ruleRange(ek)}.` : V.length ? `In force ${ruleRange('')}.` : 'In force for every month until the senior manager starts new rules from a month.')} Each month is scored with the rules of its own period${finals.length ? `; ${plural(finals.length, 'final month')} (${esc(finals.map(ymLabel).join(', '))}) keep their numbers whatever changes here` : ''}.</p>
    ${can ? '' : '<div class="banner info">Only the senior manager or an admin changes the incentive rules. You see them as they are.</div>'}
    ${log.length ? `<details class="rulelog"><summary>Changes to these rules · ${log.length}</summary><ul class="ilist">${log.slice(0, 120).map(e => `<li><span class="nm">${esc(e.what)}</span><span class="sg">${esc(e.by || '')} · ${esc(fmtWhen(e.at))}</span></li>`).join('')}</ul></details>` : ''}`;
}
function eligEditHtml() {
  const E = ruleElig(), c = ruleCount(), dw = c.eligDays === 'counted' ? 'counted days' : 'days attended';
  const n = E.minMonths, long = k => `${MONTH_LONG[+k.slice(5) - 1]} ${k.slice(0, 4)}`, ex1 = n > 0 ? long(eligFrom({ joined: '2026-01-01' }, n)) : '', ex18 = n > 0 ? long(eligFrom({ joined: '2026-01-18' }, n)) : '', miss = n > 0 ? rosterRows().filter(p => p.status !== 'Inactive' && !p.joined && (ruleCards().teams || {})[normSpace(p.team)]).length : 0;
  return `<div class="field"><span class="lbl">Who earns the incentive</span><div class="basegrid"><label><span>Lowest final %</span><input type="number" min="0" max="100" step="1" data-eligf="minFinal" value="${+(E.minFinal * 100).toFixed(1)}" aria-label="Lowest final %"></label><label><span>Fewest ${dw}</span><input type="number" min="0" max="31" step="1" data-eligf="minDays" value="${E.minDays}" aria-label="Fewest ${dw}"></label><label><span>Months in the job</span><input type="number" min="0" max="60" step="1" data-eligf="minMonths" value="${n}" aria-label="Months in the job before the incentive"></label></div><small>Nobody earns the incentive with a final under ${+(E.minFinal * 100).toFixed(1)}%, ${c.attitude ? 'an attitude critical error from the quality team, ' : ''}${n > 0 ? `fewer than ${E.minDays} ${dw} or under ${n} months in the job` : `or fewer than ${E.minDays} ${dw}`}, unless the senior manager decides otherwise on Results.</small>${n > 0 ? `<small>Months in the job: the incentive starts with the ${n === 1 ? 'first' : `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`} full month in the job; the month they joined counts only when they joined on the 1st (joined 1 January 2026: from ${esc(ex1)}; joined 18 January 2026: from ${esc(ex18)}). It needs the joining date on the roster${miss ? `: ${plural(miss, 'active person', 'active people')} ${miss === 1 ? 'has' : 'have'} none yet and ${miss === 1 ? 'is' : 'are'} not checked` : ''}. 0 = no rule.</small>` : '<small>Months in the job: 0, so time in the job does not count.</small>'}</div>`;
}

// ---------------------------------------------------------------- how it is counted: the 'count' section of the set being looked at
// Every setting starts at the default. Only the senior manager or an admin changes them (canRules); each change is one
// line in the rules' log (who and when), with Undo, and final months keep their frozen numbers.
Object.assign(state, { cntOpen: false });
const CNT_MISSING = { scale: 'left out; the other KPIs count as 100%', rank1: 'counts as ranking 1', none: 'no final % until every KPI has a value' };
const CNT_EDGE = { in: 'gets that ranking', out: 'gets the ranking below' }, CNT_MONEY = { round: 'rounded', floor: 'rounded down', ceil: 'rounded up' };
const CNT_LBL = { sched: 'Scheduled days', lateOver: 'Late days', pen: 'Absence penalty', eligDays: 'Fewest days for the incentive', missing: 'A KPI with no value', edge: 'A value exactly on a band',
  valDp: 'Percent KPIs before ranking', secDp: 'Seconds KPIs before ranking', na: 'A KPI marked N/A', rankDp: 'Final ranking', pct: 'Final %', pctDp: 'Final % rounding', daysPct: 'Days %', money: 'Whole SR', attitude: 'Critical errors that stop the incentive' };
const cntGroup = f => (['absentExtra', 'absentPer', 'absentFlat', 'countedMin'].includes(f) ? 'pen' : ['pctOf', 'pctTable'].includes(f) ? 'pct' : f);
const pctDpText = dp => (dp < 0 ? 'not rounded' : dp === 2 ? 'rounded to a whole %' : dp > 2 ? `rounded to ${plural(dp - 2, 'decimal')}` : `rounded to steps of ${Math.pow(10, 2 - dp)}%`);
/** the absence penalty in words ('4 more days off per absent day, never below 1 counted day') */
function penText(c) {
  if (!c.absentExtra && !c.absentFlat) return 'none';
  const bits = [];
  if (c.absentExtra) bits.push(`${plural(c.absentExtra, 'more day')} off per ${c.absentPer === 'run' ? 'run of absent days' : 'absent day'}`);
  if (c.absentFlat) bits.push(`${plural(c.absentFlat, 'day')} off once when there is any absence`);
  if (c.countedMin) bits.push(`never below ${plural(c.countedMin, 'counted day')}`);
  return bits.join(', ');
}
/** one setting of a 'count' section in words */
function cntText(g, c) {
  if (g === 'sched') return ['Attend', 'late days', ...c.sched].join(', ');
  if (g === 'lateOver') return c.lateOver > 0 ? `late by more than ${c.lateOver} min counts as absent` : 'a late day is a worked day';
  if (g === 'pen') return penText(c);
  if (g === 'eligDays') return c.eligDays === 'counted' ? 'counted days' : 'days attended';
  if (g === 'missing') return CNT_MISSING[c.missing];
  if (g === 'edge') return CNT_EDGE[c.edge];
  if (g === 'valDp') return c.valDp < 0 ? 'not rounded' : c.valDp === 0 ? 'rounded to a whole %' : `rounded to ${plural(c.valDp, 'decimal')}`;
  if (g === 'secDp') return c.secDp < 0 ? 'not rounded' : c.secDp === 0 ? 'rounded to whole seconds' : `rounded to ${plural(c.secDp, 'decimal')}`;
  if (g === 'na') return c.na === 'scale' ? 'left out; the other KPIs count as 100%' : 'counts as ranking 5';
  if (g === 'rankDp') return c.rankDp < 0 ? 'not rounded' : `rounded to ${plural(c.rankDp, 'decimal')}`;
  if (g === 'pct') return c.pctOf === 'table' && c.pctTable.length ? `from the table (${c.pctTable.map(x => `${x.min} or more: ${pct1(x.pct)}`).join(', ')})` : 'ranking ÷ 5';
  if (g === 'pctDp') return pctDpText(c.pctDp);
  if (g === 'daysPct') return c.daysPct === 'full' ? '100% whenever there are scheduled days' : 'days counted ÷ days scheduled';
  if (g === 'money') return CNT_MONEY[c.money];
  if (g === 'attitude') return c.attitude ? c.attitude.split('|').map(s => s.trim()).filter(Boolean).join(', ') : 'none';
  return '';
}
/** the example under the settings: the same person counted with these rules (and with the defaults) */
function cntExample(c) {
  const k = (id, w) => ({ id, name: id, src: 'file', unit: 'pct', dir: 'high', weight: w, bands: [0.95, 0.9, 0.85, 0.8] }), card = { kpis: [k('a', 0.55), k('b', 0.45)] };
  const base = { ...BASES0, ...(ruleCards().bases || {}) }.Virgin, vals = { file: { a: 0.97, b: 0.91 } }, att = { sched: 23, attended: 20, absent: 2, runs: 2 };
  const r = Kpi.score(card, vals, att, base, c), d = Kpi.score(card, vals, att, base);
  return `Example (base ${base} SR): 23 days scheduled, 20 attended, absent on 2 separate days, final ranking ${d.finalRank.toFixed(2)}. ${r.actual === 20 ? '20 days count' : `${plural(r.actual, 'day')} count after the absence penalty`} (${pct1(r.daysPct)}), final ${pct1(r.finalPct)}, earned ${r.earned} SR${r.earned !== d.earned ? `; ${d.earned} SR with the defaults` : ''}.`;
}
const cntSeg = (f, v, L, label) => `<div class="seg sm wrap" role="group" aria-label="${esc(label)}">${L.map(([x, l]) => `<button type="button" data-cntv="${f}|${x}" aria-pressed="${String(v) === String(x)}">${esc(l)}</button>`).join('')}</div>`;
const cntSel = (f, v, L, label) => `<select class="cell" data-cnt="${f}" aria-label="${esc(label)}">${L.map(([x, l]) => `<option value="${x}"${String(v) === String(x) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const cntNum = (f, v, label, max = 31) => `<input type="number" class="cntin" min="0" max="${max}" step="1" data-cnt="${f}" value="${v}" aria-label="${esc(label)}">`;
/** the 'How it is counted' section of the rules drawer (inside its fieldset, so read-only unless canRules) */
function countEditHtml() {
  const c = ruleCount(), diff = Object.keys(Kpi.countDiff(c)), row = (l, ctl, hint) => `<div class="cntrow"><span class="lbl">${esc(l)}</span><div class="cntctl">${ctl}${hint ? `<small>${hint}</small>` : ''}</div></div>`;
  const chips = `<div class="chips" role="group" aria-label="Codes that count as a scheduled day"><label class="chip"><input type="checkbox" checked disabled>Attend and late days</label>${Kpi.CODES.map(x => `<label class="chip"><input type="checkbox" data-cnt="sched" data-code="${esc(x)}"${c.sched.includes(x) ? ' checked' : ''}>${esc(x)}</label>`).join('')}</div>`;
  const table = c.pctOf === 'table' ? `<div class="cnttab">${c.pctTable.map((x, i) => `<div class="rowin"><label>From ranking <input type="number" class="cntin" min="0" max="5" step="0.01" data-cnt="tmin" data-i="${i}" value="${x.min}" aria-label="Row ${i + 1}: from ranking"></label><label>final % <input type="number" class="cntin" min="0" max="200" step="0.1" data-cnt="tpct" data-i="${i}" value="${+(x.pct * 100).toFixed(2)}" aria-label="Row ${i + 1}: final %"></label><button type="button" class="rowbtn danger" data-cntrow="del|${i}" aria-label="Remove row ${i + 1}">Remove</button></div>`).join('')}<button type="button" class="btn sm" data-cntrow="add">Add a row</button><small>A final ranking gets the final % of the first row it reaches; below every row, 0%.</small></div>` : '';
  return `<details class="field cntrules" data-det="cnt"${state.cntOpen ? ' open' : ''}><summary><span class="lbl">How it is counted</span><span class="pill${diff.length ? ' warn' : ''}">${diff.length ? `${plural(diff.length, 'setting')} changed` : 'the defaults'}</span></summary>
    <div class="cntgrid">
    ${row('Scheduled days', chips, 'A scheduled day is a day attended (Attend or a late day) or a day with one of the ticked codes. Days attended ÷ days scheduled is the days %.')}
    ${row('Late days', `<label class="rowin">Late by more than ${cntNum('lateOver', c.lateOver, 'Minutes late that count as absent', 1440)} min counts as absent</label>`, '0 = a late day is a day attended. Its minutes count as tardiness either way.')}
    ${row('Absence penalty', `<div class="rowin">${cntNum('absentExtra', c.absentExtra, 'More days off per absence')} more days off per ${cntSel('absentPer', c.absentPer, [['day', 'absent day'], ['run', 'run of absent days']], 'Per absent day or per run')}</div><div class="rowin">plus ${cntNum('absentFlat', c.absentFlat, 'Days off once when there is any absence')} days off once when there is any absence; counted days never below ${cntNum('countedMin', c.countedMin, 'Fewest counted days')}</div>`, 'Taken off the days attended (the actual days) for the incentive only. Only Absent days count, never SL, AL or another leave. With 3 per absent day: 22 scheduled, 1 absent = 21 attended, 18 counted (4 days fewer than scheduled). A run is absent days in a row; days off between them do not break it.')}
    ${row('Fewest days for the incentive use', cntSeg('eligDays', c.eligDays, [['attended', 'days attended'], ['counted', 'counted days']], 'Fewest days for the incentive use'))}
    ${row('A KPI with no value', cntSeg('missing', c.missing, [['scale', 'is left out'], ['rank1', 'counts as ranking 1'], ['none', 'no final % yet']], 'A KPI with no value'), esc(cntText('missing', c)[0].toUpperCase() + cntText('missing', c).slice(1)) + '.')}
    ${row('A value exactly on a band', cntSeg('edge', c.edge, [['in', 'gets that ranking'], ['out', 'gets the ranking below']], 'A value exactly on a band'))}
    ${row('Percent KPIs before ranking', cntSel('valDp', c.valDp, [[0, 'whole % (94.99% → 95%)'], [1, '1 decimal'], [2, '2 decimals'], [-1, 'not rounded']], 'Percent KPIs before ranking'), 'Rounded as Excel shows them, half up: 94.5% → 95%, 94.49% → 94%. The ranking and the band use the rounded value.')}
    ${row('Seconds KPIs before ranking', cntSel('secDp', c.secDp, [[0, 'whole seconds (159.97 → 160)'], [1, '1 decimal'], [-1, 'not rounded']], 'Seconds KPIs before ranking'), 'AHT and other KPIs in seconds, as the incentive file shows them: 150.29 s ranks as 150, 159.97 s as 160.')}
    ${row('A KPI marked N/A', cntSeg('na', c.na, [['rank5', 'counts as ranking 5'], ['scale', 'is left out']], 'A KPI marked N/A'), 'N/A, typed by hand for a KPI that does not apply to someone that month. The September 2026 file ranks it 5.')}
    ${row('Final ranking', cntSel('rankDp', c.rankDp, [[2, '2 decimals'], [1, '1 decimal'], [0, 'whole number'], [3, '3 decimals'], [-1, 'not rounded']], 'Final ranking decimals'))}
    ${row('Final %', cntSeg('pctOf', c.pctOf, [['rank5', 'ranking ÷ 5'], ['table', 'from a table']], 'Final %') + table)}
    ${row('Final % rounding', cntSel('pctDp', c.pctDp, [[2, 'whole %'], [3, '1 decimal'], [4, '2 decimals'], [-1, 'not rounded']], 'Final % rounding'), 'For example 95.6% (when a KPI is left out) counts as 96%.')}
    ${row('Days %', cntSeg('daysPct', c.daysPct, [['ratio', 'counted ÷ scheduled'], ['full', '100% when scheduled']], 'Days %'), 'Never rounded: 20 ÷ 23 counts as 86.96…%, as in the old incentive files.')}
    ${row('Whole SR', cntSeg('money', c.money, [['round', 'rounded'], ['floor', 'rounded down'], ['ceil', 'rounded up']], 'Whole SR'), 'For the incentive target and the earned SR.')}
    ${row('Critical errors that stop the incentive', `<input class="cell" data-cnt="attitude" value="${esc(c.attitude)}" placeholder="none" aria-label="Critical error types that stop the incentive" spellcheck="false">`, 'Words in the quality team\'s critical error type, separated by |. Empty = none stops it.')}
    <p class="hint cntex" aria-live="polite">${esc(cntExample(c))}</p>
    ${diff.length ? '<div><button type="button" class="btn sm ghost" data-cntreset>Back to the default</button></div>' : ''}
    </div></details>`;
}
const cntWhat = (g, a, b) => {
  if (g === 'sched') { const add = b.sched.filter(x => !a.sched.includes(x)), del = a.sched.filter(x => !b.sched.includes(x)); return `Scheduled days: ${[add.length ? `${add.join(', ')} now ${add.length > 1 ? 'count' : 'counts'}` : '', del.length ? `${del.join(', ')} no longer ${del.length > 1 ? 'count' : 'counts'}` : ''].filter(Boolean).join('; ')}`; }
  return `${CNT_LBL[g]}: ${cntText(g, a)} → ${cntText(g, b)}`;
};
/** draft months of the set being edited, and each person's earned SR in them (to say how many change) */
function cntEarned() {
  const ek = ruleEditKey(), out = new Map();
  for (const k of wsMonths()) { if (monthLocked(k) || rulesFor(k).from !== ek) continue; for (const r of liveRows(k)) out.set(k + '|' + rowKey(r), r.earned); }
  return out;
}
/** one change to how the set being edited counts: saved and logged in words, with Undo */
function countSet(patch, reset) {
  if (!canRules()) { toast('Only the senior manager or an admin changes the incentive rules.'); renderScore(); return; }
  const ek = ruleEditKey(), tgt = ek ? state.rules[ek] : state.cards; if (!tgt) return;
  const old = tgt.count, a = countOf(old), b = reset ? COUNT_DEF : Kpi.normCount({ ...a, ...patch }), g = reset ? '' : cntGroup(Object.keys(patch)[0]);
  if (JSON.stringify(a) === JSON.stringify(b)) { renderScore(); return; }
  const what = reset ? `How it is counted: back to the default (${Object.keys(Kpi.countDiff(a)).map(f => CNT_LBL[cntGroup(f)]).filter((x, i, L) => L.indexOf(x) === i).join(', ').toLowerCase()})` : `How it is counted: ${cntWhat(g, a, b)}`;
  const before = cntEarned();
  if (Object.keys(Kpi.countDiff(b)).length) tgt.count = JSON.parse(JSON.stringify(b)); else delete tgt.count;
  state.cntOpen = true;
  scoreChanged(what);
  const after = cntEarned(); let n = 0; for (const [x, e] of after) if (before.has(x) && before.get(x) !== e) n++;
  const oldC = old === undefined ? undefined : JSON.parse(JSON.stringify(old)), bC = JSON.parse(JSON.stringify(b));
  const put = (c, w) => { const T = ek ? state.rules[ek] : state.cards; if (!T) throw uhNo('those rules are no longer there'); if (c === undefined || !Object.keys(Kpi.countDiff(c)).length) delete T.count; else T.count = JSON.parse(JSON.stringify(c)); const k2 = state.ruleEdit; state.ruleEdit = ek; scoreChanged(w); state.ruleEdit = k2; };
  undoable(`${what.replace(/^How it is counted: /, '')}.${n ? ` ${plural(n, 'earned SR')} change in the open months.` : ''}`, { undo: () => put(oldC, `How it is counted: undone (${what.replace(/^How it is counted: /, '')})`), redo: () => put(bC, what), keys: [uhRulesKey(ek)], can: () => canRules() });
}
/** a change in the section: a code ticked, a number or a choice */
function countChange(el) {
  const f = el.dataset.cnt, c = ruleCount();
  if (f === 'sched') { const s = new Set(c.sched); if (el.checked) s.add(el.dataset.code); else s.delete(el.dataset.code); countSet({ sched: [...s] }); return; }
  if (['lateOver', 'absentExtra', 'absentFlat', 'countedMin'].includes(f)) { const v = el.value.trim() === '' ? 0 : Number(el.value); if (!(Number.isFinite(v) && v >= 0)) { renderScore(); return; } countSet({ [f]: Math.round(v) }); return; }
  if (f === 'absentPer') { countSet({ absentPer: el.value }); return; }
  if (['valDp', 'secDp', 'rankDp', 'pctDp'].includes(f)) { countSet({ [f]: Number(el.value) }); return; }
  if (f === 'attitude') { const v = normSpace(el.value).replace(/\s*\|\s*/g, '|').replace(/^\||\|$/g, ''); try { new RegExp(v, 'i'); } catch (e) { toast('That is not a list of words separated by |.'); renderScore(); return; } countSet({ attitude: v }); return; }
  if (f === 'tmin' || f === 'tpct') {
    const i = +el.dataset.i, v = Number(el.value), t = c.pctTable.map(x => ({ ...x })); if (!t[i] || !(Number.isFinite(v) && v >= 0)) { renderScore(); return; }
    if (f === 'tmin') t[i].min = Math.min(5, v); else t[i].pct = Math.min(2, v / 100);
    countSet({ pctTable: t });
  }
}
/** a click in the section: a choice, the final % table's rows, back to the default */
function countClick(e) {
  const v = e.target.closest('[data-cntv]'), rw = e.target.closest('[data-cntrow]'), c = ruleCount();
  if (e.target.closest('[data-cntreset]')) { countSet(null, true); return true; }
  if (v) {
    const [f, x] = v.dataset.cntv.split('|');
    if (f === 'pctOf' && x === 'table' && !c.pctTable.length) countSet({ pctOf: 'table', pctTable: [5, 4, 3, 2, 1].map(m => ({ min: m, pct: m / 5 })) });   // start from whole rankings ÷ 5
    else countSet({ [f]: x });
    return true;
  }
  if (rw) {
    const [act, i] = rw.dataset.cntrow.split('|'), t = c.pctTable.map(y => ({ ...y }));
    if (act === 'add') t.push({ min: t.length ? Math.max(0, +(t[t.length - 1].min - 0.5).toFixed(2)) : 4, pct: t.length ? t[t.length - 1].pct : 0.8 }); else t.splice(+i, 1);
    countSet({ pctTable: t });
    return true;
  }
  return false;
}
$('scoreBody').addEventListener('toggle', e => { if (e.target.matches && e.target.matches('[data-det="cnt"]')) state.cntOpen = e.target.open; }, true);

// ---------------------------------------------------------------- a person's own base for the months of a set (cards.people)
/** the first rules' fields as config/scorecards keeps them (the loader keeps every field a set has, so nothing is lost on reload) */
function cardsFromDoc(d) {
  return { base: typeof d.base === 'number' ? d.base : 1000, bases: d.bases && typeof d.bases === 'object' ? d.bases : undefined, teams: d.teams, ...(d.elig && typeof d.elig === 'object' ? { elig: d.elig } : {}),
    ...(d.count && typeof d.count === 'object' ? { count: Kpi.fromSaved(d.count) } : {}), ...(d.people && typeof d.people === 'object' ? { people: d.people } : {}), ...(d.tperf && typeof d.tperf === 'object' ? { tperf: d.tperf } : {}),
    ...(d.email && typeof d.email === 'object' ? { email: d.email } : {}), ...(Array.isArray(d.log) ? { log: d.log } : {}) };
}
/** gives a person their own incentive base for the months of the set in force for month k (base null takes it away); logged */
function setMonthBase(pid, base, src, k) { return setSetBase(rulesFor(k === undefined ? rulesK() : k).from, pid, base, src); }
/** the same for the set that starts in month ek ('' = the first rules) */
function setSetBase(ek, pid, base, src) {
  if (!canRules()) { toast('Only the senior manager or an admin changes the incentive rules.'); return false; }
  const prev = state.ruleEdit; state.ruleEdit = ek;
  const C = ruleCards(), old = C.people && C.people[pid], p = state.roster.find(x => x._id === pid), nm = p ? gname(effP(pid) || p) || p.name : pid;
  const ppl = { ...(C.people || {}) };
  if (base > 0) ppl[pid] = { base: Math.round(base * 100) / 100, ...(src ? { src } : {}), at: new Date().toISOString(), by: whoNow() }; else delete ppl[pid];
  if (Object.keys(ppl).length) C.people = ppl; else delete C.people;
  const ok = saveRules(base > 0 ? `Own base for ${nm}: ${old ? old.base + ' → ' : ''}${ppl[pid].base} SR${src ? ` (${src})` : ''}` : `Own base for ${nm} taken away (was ${old ? old.base : '–'} SR)`);
  state.ruleEdit = prev; refresh(); if (state.ws !== 'build') renderWs(); if (!$('dScore').hidden) renderScore();
  return ok;
}
/** the people with their own base in the set being looked at */
function peopleBasesHtml() {
  const C = ruleCards(), L = Object.entries(C.people || {}).map(([pid, x]) => ({ pid, x, p: state.roster.find(y => y._id === pid) })).sort((a, b) => String(a.p ? a.p.name : a.pid).localeCompare(String(b.p ? b.p.name : b.pid)));
  const can = canRules(), nm = o => (o.p ? gname(effP(o.pid) || o.p) || o.p.name : 'Not in the roster');
  const R = rosterRows().filter(p => p.status !== 'Inactive' && !(C.people || {})[p._id]).sort((a, b) => gname(a).localeCompare(gname(b)));
  return `<div class="field"><span class="lbl">Own bases for these months</span>${L.length ? `<ul class="ilist pbases">${L.map(o => `<li><span class="nm" dir="auto">${esc(nm(o))}</span><span class="sg">${esc(o.x.base)} SR${o.x.src ? ' · ' + esc(o.x.src) : ''}${o.x.by ? ' · ' + esc(o.x.by) : ''}</span>${can ? `<span class="sp"></span><button type="button" class="rowbtn danger" data-pbdel="${esc(o.pid)}" aria-label="Take away the own base of ${esc(nm(o))}">Remove</button>` : ''}</li>`).join('')}</ul>` : ''}
    ${can && R.length ? `<div class="rowin pbadd"><select class="cell" id="pbWho" aria-label="Person"><option value="">Choose a person…</option>${R.map(p => `<option value="${esc(p._id)}">${esc(gname(p) || p.name)}</option>`).join('')}</select><input type="number" class="cntin" id="pbBase" min="1" step="1" placeholder="SR" aria-label="Own base (SR)"><button type="button" class="btn sm" id="pbAdd">Add</button></div>` : ''}
    <small>${L.length ? '' : 'Nobody has an own base in these rules. '}A person's own base here wins over the roster's and the brand's, for the months of these rules only (a raise or a new role from a month).</small></div>`;
}
function peopleBasesClick(e) {
  const d = e.target.closest('[data-pbdel]'), ek = ruleEditKey();
  if (d) { const pid = d.dataset.pbdel, old = (ruleCards().people || {})[pid]; if (old && setSetBase(ek, pid, null, '')) undoable('Own base taken away', { undo: () => setSetBase(ek, pid, old.base, old.src || ''), redo: () => setSetBase(ek, pid, null, ''), keys: [uhRulesKey(ek)], can: () => canRules() }); return true; }
  if (e.target.closest('#pbAdd')) { const pid = $('pbWho').value, b = Number($('pbBase').value); if (!pid || !(b > 0)) { toast('Choose a person and type the base in SR.'); return true; } setSetBase(ek, pid, b, 'set by hand'); return true; }
  return false;
}

// ---------------------------------------------------------------- people's own sources (14 December 2026): agreed with the senior manager
// Two lists in a set of rules, for its months, as an own base is: cards.tperf = { pid: { units: ['Virgin · CC', …], at, by } }, a
// leader whose Team Performance is the average final % of whole departments (a call center) instead of the people under them on the
// roster; cards.email = { pid: { kpis: [kpiId, …], at, by } }, KPIs whose value for that person comes by email: only the value typed
// by hand (Review › KPI results, or the corrections file) counts, and until it is typed the KPI has none (the WFM analyst's My work
// lists it). Changed by the senior manager or an admin, with Undo.
/** the departments (brand · team) a leader's Team Performance averages in month k, or null: the people under them */
function tperfUnits(pid, k) { const x = ((rulesFor(k).cards || {}).tperf || {})[pid]; return x && Array.isArray(x.units) && x.units.length ? x.units : null; }
/** the KPI ids that come by email for a person in month k */
function emailKpis(pid, k) { const x = ((rulesFor(k).cards || {}).email || {})[pid]; return x && Array.isArray(x.kpis) ? x.kpis : []; }
const PSRC = { tperf: { f: 'units', what: 'Team Performance from' }, email: { f: 'kpis', what: 'By email' } };
/** one person's entry in one of the lists of the set that starts in month ek: list (an array) puts it, null takes it away; logged */
function setSetSrc(ek, part, pid, list) {
  if (!canRules()) { toast('Only the senior manager or an admin changes the incentive rules.'); return false; }
  const prev = state.ruleEdit; state.ruleEdit = ek;
  const C = ruleCards(), m = { ...(C[part] || {}) }, p = state.roster.find(x => x._id === pid), nm = p ? gname(effP(pid) || p) || p.name : pid, D = PSRC[part];
  if (list && list.length) m[pid] = { [D.f]: list.slice(), at: new Date().toISOString(), by: whoNow() }; else delete m[pid];
  if (Object.keys(m).length) C[part] = m; else delete C[part];
  const ok = saveRules(list && list.length ? `${D.what} for ${nm}: ${pplSrcWords(part, pid, list)}` : `${D.what} for ${nm} taken away`);
  state.ruleEdit = prev; state.incModelCache = null; if (state.ctx) state.kpi = computeKpi(); refresh(); if (state.ws !== 'build') renderWs(); if (!$('dScore').hidden) renderScore();
  return ok;
}
/** an entry in words: the departments, or the KPIs' names on the person's card */
function pplSrcWords(part, pid, list) {
  if (part === 'tperf') return list.join(' and ');
  const p = state.roster.find(x => x._id === pid), card = p ? cardOf(p, ruleEditKey() || rulesK()) : null;
  return list.map(id => ((card && card.kpis.find(k => k.id === id)) || { name: id }).name).join(', ');
}
/** the section of the scorecards drawer: both lists, each with a way to add one */
function pplSrcHtml() {
  const C = ruleCards(), can = canRules(), k = ruleEditKey() || rulesK(), S = state.psrc = state.psrc || { tp: '', em: '', units: [], kpis: [] };
  const nm = pid => { const p = state.roster.find(x => x._id === pid); return p ? gname(effP(pid) || p) || p.name : 'Not in the roster'; };
  const R = rosterRows().filter(p => p.status !== 'Inactive').sort((a, b) => (gname(a) || a.name).localeCompare(gname(b) || b.name));
  const lead = R.filter(p => { const c = cardOf(p, k); return c && c.kpis.some(x => x.src === 'team'); });
  const units = [...new Set(rosterRows().map(unitOf))].sort(sortUnits), emP = S.em ? state.roster.find(x => x._id === S.em) : null, emCard = emP ? cardOf(emP, k) : null;
  const list = (part, L) => (L.length ? `<ul class="ilist psrclist">${L.map(([pid, x]) => `<li><span class="nm" dir="auto">${esc(nm(pid))}</span><span class="sg">${esc(pplSrcWords(part, pid, x[PSRC[part].f] || []))}${x.by ? ' · ' + esc(x.by) : ''}</span>${can ? `<button class="rowbtn danger" data-psrcdel="${part}|${esc(pid)}" aria-label="Take away ${esc(PSRC[part].what)} for ${esc(nm(pid))}">Remove</button>` : ''}</li>`).join('')}</ul>` : '');
  const TP = Object.entries(C.tperf || {}), EM = Object.entries(C.email || {});
  return `<div class="field psrc" id="pplSrc"><span class="lbl">People's own sources for these months</span>
    <div class="psrcpart"><b>Team Performance from whole departments</b>${list('tperf', TP)}
      ${can ? `<div class="rowin psrcadd"><select class="cell" data-psrcwho="tp" aria-label="Leader"><option value="">Choose a leader…</option>${lead.map(p => `<option value="${esc(p._id)}"${p._id === S.tp ? ' selected' : ''}>${esc(gname(p) || p.name)}</option>`).join('')}</select>
        <span class="psrcchk">${units.map(u => `<label class="chip"><input type="checkbox" data-psrcunit="${esc(u)}"${S.units.includes(u) ? ' checked' : ''}> ${esc(u)}</label>`).join('')}</span>
        <button class="btn sm" data-psrcadd="tperf">Add</button></div>` : ''}
      <small>${TP.length ? '' : 'Nobody yet: everyone\'s Team Performance is the people under them on the roster. '}A leader here takes the average final % of everyone in the departments ticked (FRiENDi's call center: Friendi · CC and Friendi Pay · CC).</small></div>
    <div class="psrcpart"><b>Values that come by email</b>${list('email', EM)}
      ${can ? `<div class="rowin psrcadd"><select class="cell" data-psrcwho="em" aria-label="Person"><option value="">Choose a person…</option>${R.filter(p => cardOf(p, k)).map(p => `<option value="${esc(p._id)}"${p._id === S.em ? ' selected' : ''}>${esc(gname(p) || p.name)}</option>`).join('')}</select>
        <span class="psrcchk">${emCard ? emCard.kpis.filter(x => x.src !== 'team').map(x => `<label class="chip"><input type="checkbox" data-psrckpi="${esc(x.id)}"${S.kpis.includes(x.id) ? ' checked' : ''}> ${esc(x.name)}</label>`).join('') : '<span class="subtle">their scorecard\'s KPIs show here</span>'}</span>
        <button class="btn sm" data-psrcadd="email">Add</button></div>` : ''}
      <small>${EM.length ? '' : 'Nobody yet. '}Only the value typed from the email counts (Review › KPI results, or the corrections file), never a system's; until it is typed the KPI has no value, and the WFM analyst's My work says so.</small></div></div>`;
}
/** the section's clicks (true when it was one of them) */
function pplSrcClick(e) {
  const d = e.target.closest('[data-psrcdel]'), a = e.target.closest('[data-psrcadd]'); if (!d && !a) return false;
  const ek = ruleEditKey();
  if (d) {
    const [part, pid] = d.dataset.psrcdel.split('|'), old = ((ruleCards()[part] || {})[pid] || {})[PSRC[part].f];
    if (old && setSetSrc(ek, part, pid, null)) undoable(`${PSRC[part].what} taken away`, { undo: () => setSetSrc(ek, part, pid, old), redo: () => setSetSrc(ek, part, pid, null), keys: [uhRulesKey(ek)], can: () => canRules() });
    return true;
  }
  const part = a.dataset.psrcadd, S = state.psrc, pid = part === 'tperf' ? S.tp : S.em, list = part === 'tperf' ? S.units.slice() : S.kpis.slice();
  if (!pid || !list.length) { toast(part === 'tperf' ? 'Choose a leader and tick their departments.' : 'Choose a person and tick the KPIs that come by email.'); return true; }
  const old = ((ruleCards()[part] || {})[pid] || {})[PSRC[part].f] || null;
  if (setSetSrc(ek, part, pid, list)) {
    if (part === 'tperf') { S.tp = ''; S.units = []; } else { S.em = ''; S.kpis = []; }
    undoable(`${PSRC[part].what} for ${(state.roster.find(x => x._id === pid) || {}).name || 'them'}: ${pplSrcWords(part, pid, list)}`, { undo: () => setSetSrc(ek, part, pid, old), redo: () => setSetSrc(ek, part, pid, list), keys: [uhRulesKey(ek)], can: () => canRules() });
    renderScore();
  }
  return true;
}
/** the section's choices: who, and the departments or KPIs ticked (kept while the drawer is drawn again) */
function pplSrcChange(el) {
  const S = state.psrc = state.psrc || { tp: '', em: '', units: [], kpis: [] };
  if (el.dataset.psrcwho === 'tp') { S.tp = el.value; const cur = (ruleCards().tperf || {})[el.value]; S.units = cur ? cur.units.slice() : []; renderScore(); return true; }
  if (el.dataset.psrcwho === 'em') { S.em = el.value; const cur = (ruleCards().email || {})[el.value]; S.kpis = cur ? cur.kpis.slice() : []; renderScore(); return true; }
  if (el.dataset.psrcunit != null) { const u = el.dataset.psrcunit; S.units = el.checked ? [...new Set([...S.units, u])] : S.units.filter(x => x !== u); return true; }
  if (el.dataset.psrckpi != null) { const id = el.dataset.psrckpi; S.kpis = el.checked ? [...new Set([...S.kpis, id])] : S.kpis.filter(x => x !== id); return true; }
  return false;
}

// ---------------------------------------------------------------- how this was counted: one person's month, step by step
/** where a KPI's value came from, when not from its own source */
const HOW_FROM = { hand: '(typed by hand)', fig: "(month's figure)", team: "(team's average final %)", book: '(the final incentive workbook)', fp: '(the fingerprint report)' };
/** a Build-month KPI result (state.kpi) as a month row, for the explanation */
function kpiRowOfK(K) {
  const res = K.res;
  return { n: K.m.exp, kc: K.card.title, kpi: kpiTuples(res), kv: kvOf(res), kx: howLite(res), fr: res.finalRank, fin: res.finalPct, ks: res.sched, kat: res.attended, ka: res.actual, kt: res.target,
    earned: res.earned, earnedCalc: res.earnedCalc, base: res.how ? res.how.b : null, absent: res.absent, _el: res.elig, ...(K.fp ? { afp: 1 } : {}) };
}
const f2 = v => (v == null || !Number.isFinite(+v) ? '–' : (+v).toFixed(2));
const andList = L => (L.length < 2 ? L.join('') : `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}`);
/** the days of a month in words: 'Attend 18 · late 2 · SL 1 · Absent 2' (and the days not counted as scheduled) */
function howDaysText(cd, cfg) {
  if (!cd) return '';
  const bits = []; if (cd.attend) bits.push(`Attend ${cd.attend}`); if (cd.late) bits.push(`late ${cd.late}`);
  for (const [code, n] of Object.entries(cd.byCode || {})) if (n) bits.push(`${code} ${n}${code === 'Absent' && cd.lateAbs ? ` (${cd.lateAbs} late by more than ${cfg.lateOver} min)` : ''}`);
  const other = Object.entries(cd.other || {}).map(([v, n]) => `${v} ${n}`);
  return bits.join(' · ') + (other.length ? `; not scheduled: ${other.join(' · ')}` : '');
}
/** what was rounded before ranking, in one sentence: ' Percent KPIs are rounded to a whole % and seconds to whole seconds before ranking.' */
function howRoundText(x, T, kOf) {
  if (!x) return '';
  const pct = x.vd >= 0 && T.some((t, i) => { const q = kOf(t[0], i); return !q || q.unit === 'pct'; }) ? `to ${x.vd ? plural(x.vd, 'decimal') : 'a whole %'}` : '';
  const sec = x.vr && T.some((t, i) => { const q = kOf(t[0], i); return q && q.unit === 'sec' && x.vr[q.id] !== undefined; }) ? `to ${x.sd ? plural(x.sd, 'decimal') : 'whole seconds'}` : '';
  return pct && sec ? ` Percent KPIs are rounded ${pct} and seconds ${sec} before ranking.` : pct ? ` Percent KPIs are rounded ${pct} before ranking.` : sec ? ` Seconds are rounded ${sec} before ranking.` : '';
}
/**
 * "How this was counted" for one person's month: each KPI's value, band, ranking and points, the final ranking and final %, the days
 * (scheduled, attended, the absence penalty, counted), the base, target and earned SR, the eligibility checks, the senior manager's
 * changes and the rules used. r: a row of the month (or kpiRowOfK for the Build month). o: { p, cd (the month's day count), sr }.
 */
function howHtml(r, k, o = {}) {
  if (!r || !(r.kpi && r.kpi.length) && r.fr == null && r.fin == null) return '<p class="subtle">No KPI results this month.</p>';
  const sr = o.sr !== undefined ? o.sr : !srHidden(), x = r.kx || null, R = rulesFor(k), cfg = R.count, p = o.p || null, T = r.kpi || [], fin = monthLocked(k), out = [];
  const step = (t, body) => out.push(`<li><b>${esc(t)}</b>${body}</li>`);
  if (!x) out.push(`<li class="hownote">Rebuilt from the saved numbers: this month was ${fin ? 'finalized' : 'saved'} before the steps were kept.</li>`);
  // 1. each KPI: value, band, ranking, weight and points
  const mm = x ? x.mm : 'scale', miss = T.filter(t => t[4] == null).map(t => t[0]);
  if (T.length) {
    const card = cardOfRow(r), kOf = (name, i) => (card ? (card.kpis[i] && card.kpis[i].name === name ? card.kpis[i] : card.kpis.find(q => q.name === name)) : null);
    const rows = T.map(([name, w, , val, rk, band], i) => {
      // a KPI rounded before it was ranked reads 'what it was → what it counted as' (x.vr and r.kv are kept by KPI id)
      const kk = kOf(name, i), vr = x && x.vr && kk ? x.vr[kk.id] : undefined, raw = vr != null && r.kv ? r.kv[kk.id] : undefined;
      const pts = rk != null ? f2(rk * w / 100) : mm === 'rank1' && val !== 'N/A' ? f2(w / 100) : '–', from = (kk && x && x.vs && HOW_FROM[x.vs[kk.id]]) || (kk && kk.src === 'team' ? (p && tperfUnits(p._id, k) ? `(the average final % of ${tperfUnits(p._id, k).join(' and ')})` : HOW_FROM.team) : '') || (kk && kk.src === 'adhUnder' && r.afp ? HOW_FROM.fp : '');
      return `<tr><td>${esc(name)}${from ? ` <small class="subtle">${esc(from)}</small>` : ''}</td><td class="r num">${vr != null ? `${esc(raw != null ? Kpi.fmtVal(kk, raw) : val)} <small>→ ${esc(Kpi.fmtVal(kk, vr))}</small>` : esc(val)}</td><td>${rk == null ? `<span class="subtle">${val === 'N/A' ? 'N/A, left out' : 'no value'}</span>` : esc(band || '–')}</td><td class="r">${rankChip(rk)}</td><td class="r num">${esc(w)}%</td><td class="r num">${pts}</td></tr>`; }).join('');
    step('Each KPI', `<div class="tablewrap howtab"><table><thead><tr><th>KPI</th><th class="r">Result</th><th>Band reached</th><th class="r">Ranking</th><th class="r">Weight</th><th class="r">Points</th></tr></thead><tbody>${rows}</tbody></table></div>
      <p>Points = ranking × weight.${howRoundText(x, T, kOf)}${x && x.na ? ` N/A ${x.na === 'scale' ? 'is left out' : 'counts as ranking 5'}.` : ''}${x && x.ed === 'out' ? ' A value on a band edge gets the ranking below.' : ''}</p>
      ${miss.length ? `<p class="hownote">No value for ${esc(andList(miss))}: ${mm === 'rank1' ? 'counted as ranking 1.' : mm === 'none' ? 'no final % until every KPI has one.' : `left out; the other weights (${esc(pct1(x ? x.ws : T.filter(t => t[4] != null).reduce((a, t) => a + t[1] / 100, 0)))}) count as 100%.`}</p>` : ''}`);
  }
  // 2. final ranking and final %
  const fr = r.fr != null ? r.fr : x ? x.fr : null;
  if (fr != null) {
    // a value shows 'before → after' only when the rounding changed it
    const div = x ? (mm === 'rank1' ? x.wt : x.ws) : null, sum = x && x.rr != null && div ? x.rr * div : null, d3 = v => String(Math.round(v * 1000) / 1000);
    const frs = x && x.rd < 0 ? d3(fr) : f2(fr), moved = x && x.rr != null && x.rd >= 0 && Math.abs(x.rr - fr) > 1e-9;
    const lead = sum == null ? '' : Math.abs(div - 1) < 1e-9 ? 'Points add up to ' : `${f2(sum)} points ÷ ${esc(pct1(div))} (weights counted) = `;
    // 'before' has two more decimals than 'after', so it never seems to round the wrong way (4.1149 → 4.11, not 4.115 → 4.11)
    step('Final ranking', `<p>${lead}${moved ? `${esc(String(+x.rr.toFixed(x.rd + 2)))} → ` : ''}<b class="num">${esc(frs)}</b>${moved ? ` (rounded to ${plural(x.rd, 'decimal')})` : ''}${lead || moved ? '.' : ''}</p>`);
    // a final % set by hand is in r.fin: a month without its steps then shows the calculated value, and the hand value after it
    const fp = x ? x.fp : r._adj && r._adj.fin != null ? fr / 5 : r.fin, tab = x && x.po === 'table', raw = tab ? (x.tr ? x.tr.pct : 0) : fr / 5, moved2 = fp != null && Math.abs(raw - fp) >= 5e-5;
    const lead2 = !tab ? `${esc(frs)} ÷ 5 = ` : x.tr ? `${esc(frs)} reaches the row "${esc(String(x.tr.min))} or more" of the final % table: ` : `${esc(frs)} is below every row of the final % table: `;
    step('Final %', `<p>${lead2}${moved2 ? `${esc(`${+(raw * 100).toFixed(2)}%`)} → ` : ''}<b class="num">${esc(pct1(fp))}</b>${moved2 && x && x.pd >= 0 ? ` (${esc(pctDpText(x.pd))})` : ''}.${r._adj && r._adj.fin != null ? ` The senior manager set it to <b>${esc(pct1(r._adj.fin))}</b>.` : ''}</p>`);
  } else if (mm === 'none' && miss.length) step('Final %', '<p>None yet: every KPI needs a value.</p>');
  // 3. days
  const s = x ? x.s : r.ks, a = x ? x.a : (r.kat ?? r.ka), c = x ? x.c : r.ka, dp = x ? x.dp : (s ? c / s : null);
  if (s == null) step('Days', '<p>No attendance this month: no days % and no incentive.</p>');
  else {
    let cd = o.cd || null;
    if (!cd && (r.d || r.dx)) { const t = Kpi.countDays(daysOfRow(r, Core.daysIn(+k.slice(0, 4), +k.slice(5))), cfg); if (t.sched === s && t.attended === a) cd = t; }
    const bd = howDaysText(cd, cfg), P = x && x.pen;
    const pen = x && x.ex ? `<p>Absence penalty: ${P.per === 'run' ? `${plural(x.ru, 'run')} of absence` : `${plural(x.ab, 'absent day')}`} × ${P.k}${P.flat ? ` + ${P.flat} once` : ''} = ${plural(x.ex, 'day')} off → <b class="num">${c}</b> counted${P.min ? ` (never below ${P.min})` : ''}.</p>` : '';
    step('Days', `<p>Scheduled <b class="num">${s}</b>${bd ? ` <span class="subtle">(${esc(bd)})</span>` : ''}; attended <b class="num">${a ?? '–'}</b>.</p>${pen}
      <p>Days % = ${x && x.df === 'full' ? '<b class="num">100%</b> (days count in full)' : `${c ?? '–'} ÷ ${s} = <b class="num">${esc(pct1(dp))}</b>`}.</p>`);
  }
  // 4. base, target and earned (not for the roles that do not see SR)
  if (sr && s != null) {
    const b = x ? x.b : r.base, why = p ? baseWhy(p, r, k).text : '', e = x ? x.e : r.earnedCalc ?? r.earned, t = x ? x.t : r.kt, mo = x ? x.mo : 'round', fpx = x ? x.fp : r.fin;
    const raw = b != null && dp != null && fpx != null ? b * dp * fpx : null, moved = raw != null && e != null && Math.abs(raw - e) >= 0.005;
    step('Incentive', `<p>Base <b class="num">${b ?? '–'} SR</b>${why ? ` <span class="subtle">(${esc(why)})</span>` : ''}.</p>
      <p>Target = ${b ?? '–'} × ${esc(pct1(dp))} = <b class="num">${t ?? '–'} SR</b>.</p>
      <p>Earned = ${b ?? '–'} × ${esc(pct1(dp))} × ${esc(pct1(fpx))} = ${moved ? `${raw.toFixed(2)} → ` : ''}<b class="num">${e ?? '–'} SR</b>${moved ? ` (${esc(CNT_MONEY[mo] || 'rounded')})` : ''}.</p>`);
  }
  // 5. who earns it
  const el = r._el;
  if (el) {
    const E = R.elig, why = el.why || [], bad = re => why.some(w => re.test(w)), dw = cfg.eligDays === 'counted' ? 'counted days' : 'days attended', dv = cfg.eligDays === 'counted' ? c : a;
    const chk = (okv, t) => `<li class="${okv ? 'good' : 'bad'}"><span aria-hidden="true">${okv ? '✓' : '✗'}</span> ${t}</li>`;
    const L = [chk(!bad(/^final /), `final ${esc(pct1(r.fin))} (needs ${esc(pct1(E.minFinal))})`)];
    if (cfg.attitude || bad(/^attitude/)) L.push(chk(!bad(/^attitude/), bad(/^attitude/) ? 'attitude critical error (quality team)' : 'no attitude critical error'));
    if (s != null) L.push(chk(!bad(/days (attended|counted)$/), `${dv ?? '–'} ${dw} (needs ${E.minDays})`));
    if (E.minMonths > 0 && p) { const fr = eligFrom(p, E.minMonths); L.push(fr ? chk(!bad(/^joined /), `joined ${esc(Forms.fmtDate(p.joined))}: earns from ${esc(ymLabel(fr))} (${E.minMonths} months in the job)`) : '<li class="subtle"><span aria-hidden="true">–</span> no joining date on the roster: months in the job not checked</li>'); }
    const paid = !el.ok && sr && r.earnedCalc != null ? ` 0 SR paid (${r.earnedCalc} SR calculated).` : '';
    step('Who earns it', `<ul class="howchk">${L.join('')}</ul><p>${el.ok ? 'Eligible' : 'Not eligible'}${el.forced ? ': decided by the senior manager.' : paid ? ':' : '.'}${esc(paid)}${fin ? ' Locked when the month was finalized.' : ''}</p>`);
  }
  // 6. changes by hand
  const A = r._adj;
  if (A) step('Changed by hand', `<p>${esc([A.elig === true ? 'eligible (decided)' : A.elig === false ? 'not eligible (decided)' : '', A.fin != null ? `final % set to ${pct1(A.fin)}` : '', A.earned != null && sr ? `earned set to ${srWhole(A.earned)} SR` : '', A.note ? `note: ${A.note}` : ''].filter(Boolean).join(' · ') || 'changed')}${A.by ? ` · ${esc(A.by)}` : ''}${A.at ? ` · ${esc(fmtWhen(A.at))}` : ''}.</p>`);
  // 7. the rules
  const diff = [...new Set(Object.keys(Kpi.countDiff(cfg)).map(f => CNT_LBL[cntGroup(f)]).filter(Boolean))];
  out.push(`<li class="howrules">Counted with ${esc(R.from ? `the rules from ${ymLabel(R.from)}` : 'the first rules')}.${diff.length ? ` Changed from the default: ${esc(andList(diff.map(l => l[0].toLowerCase() + l.slice(1))))}.` : ''} <button type="button" class="linkbtn" data-rulesopen data-rulesset="${esc(R.from)}">See the rules</button></li>`);
  return `<ol class="howsteps">${out.join('')}</ol>`;
}
/** the 'How' link next to a person's final % (Results, WFM team › Review › KPI results) */
const howLink = (pid, name, k) => `<button type="button" class="linkbtn howlink" data-how="${esc(pid)}" data-howk="${esc(k || '')}" aria-label="How the final % of ${esc(name)} was counted">How</button>`;
/** the explanation folded under a KPI table (the person page, the Build person panel) */
const howDetailsHtml = (r, k, p, o = {}) => (r && (r.kpi || r.kx) ? `<details class="howdet"><summary>How this was counted</summary>${howHtml(r, k, { p, ...o })}</details>` : '');
/** the drawer: k = a month, or 'build' for the month being built */
function openHow(pid, k) {
  const build = k === 'build' || !k, K = build ? state.kpi.get(pid) : null, kk = build ? monthKey() : k, p = state.roster.find(x => x._id === pid) || (K && K.m.p) || null;
  const r = build ? (K ? kpiRowOfK(K) : null) : rowOf(pid, kk), md = build && state.ctx ? incModel() : null, ar = md ? md.att.find(a => a.pid === pid) : null;
  $('howSub').textContent = [p ? gname(effP(pid) || p) || p.name : r && r.n, ymLabel(kk), r && r.kc].filter(Boolean).join(' · ');
  $('howBody').innerHTML = howHtml(r, kk, { p, cd: ar ? ar.cd : null });
  openDrawer('dHow');
}
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-how]'); if (b) { e.preventDefault(); openHow(b.dataset.how, b.dataset.howk); } });

document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-rulesopen]'); if (b) openRules(b.dataset.rulesset !== undefined && (b.dataset.rulesset === '' || state.rules[b.dataset.rulesset]) ? b.dataset.rulesset : undefined); });

// ---------------------------------------------------------------- the KPIs file: every role's scorecard settled at once (Settings › Scorecards)
// The senior manager (or an admin) drops the KPIs file once (KPIs_2026.xlsx: each role's KPIs, weights, bands and base): each block is
// lined up with its scorecard and every difference is listed, ticked unless it needs a look. The ticked ones go into the rules shown in
// the drawer (all months, or the set from a month), with one entry in their history and Undo. Nothing changes before Apply.
state.kdefs = null;   // { name, defs, pick: { changeId: true | false } }
const kdPicker = Object.assign(document.createElement('input'), { type: 'file', accept: '.xlsx,.xlsm,.xlsb,.xls,.csv', hidden: true, id: 'kdPicker' }); document.body.appendChild(kdPicker);
kdPicker.addEventListener('change', () => { const f = kdPicker.files[0]; kdPicker.value = ''; if (f) kdefsFile(f); });
/** a KPIs file read and shown in the scorecards drawer, its changes listed (nothing applied yet) */
async function kdefsFile(f) {
  let sheets; try { sheets = await parseRaw(f.name, await f.arrayBuffer()); } catch (e) { toast(`${f.name}: it could not be read.`); return false; }
  const defs = Kpi.readDefs(sheets);
  if (!defs.cards.length) { toast(`${f.name}: no scorecard in it (a title, then a row with KPI, Target, Weight (%) and the rankings 5 4 3 2 1).`); return false; }
  state.kdefs = { name: f.name, defs, pick: {} };
  renderScore(); openDrawer('dScore');
  setTimeout(() => { const el = $('kdCard'); if (el) el.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' }); }, 80);
  return true;
}
/** the Virgin base of the rules shown (for a card on the brands' bases) */
const kdVirgin = () => ({ ...BASES0, ...(ruleCards().bases || {}) }).Virgin;
const kdPlan = () => Kpi.defPlan(ruleCards().teams, state.kdefs.defs, { virgin: kdVirgin() });
const kdOn = x => (x.unread ? false : state.kdefs.pick[x.id] ?? x.tick);
/** a change's two sides in words */
function kdSide(card, x, v) {
  if (x.kind === 'weight') return `${+(v * 100).toFixed(2)}%`;
  if (x.kind === 'base') return `${v} SR${typeof card.pay === 'object' || card.pay == null ? ' (Virgin)' : ''}`;
  if (x.kind === 'add') return v ? `weight ${+(v.weight * 100).toFixed(2)}% · ${Kpi.bandText({ ...v, bands: v.bands })}` : '–';
  if (x.kind === 'remove') return v === null ? 'on the scorecard' : '–';
  const kk = card.kpis.find(q => q.id === x.kpi); return kk ? Kpi.bandText({ ...kk, bands: v }) : '–';
}
function kdefsHtml() {
  const D = state.kdefs; if (!D) return '';
  const can = canRules(), P = kdPlan(), C = ruleCards(), ek = ruleEditKey(), all = P.cards.flatMap(c => c.changes.map(x => ({ c, x }))), on = all.filter(({ x }) => kdOn(x)).length;
  const same = P.cards.filter(c => !c.changes.length).map(c => c.key), lbl = { weight: 'Weight', bands: 'Bands', base: 'Base', add: 'New KPI', remove: 'Not in the file' };
  const rows = all.map(({ c, x }) => `<tr><td>${x.unread ? '' : `<input type="checkbox" data-kdc="${esc(x.id)}"${kdOn(x) ? ' checked' : ''}${can ? '' : ' disabled'} aria-label="${esc(`${c.key} ${x.name}: ${lbl[x.kind]}`)}">`}</td>
    <td><b>${esc(c.key)}</b><br><small class="subtle">${esc(c.title)}</small></td><td>${esc(x.name)}<br><small class="subtle">${esc(lbl[x.kind])}</small></td>
    <td><small>${esc(kdSide(C.teams[c.key], x, x.kind === 'remove' ? null : x.old))}</small></td><td><small>${esc(x.kind === 'remove' ? 'taken off' : kdSide(C.teams[c.key], x, x.now))}</small></td><td>${x.note ? `<small class="${x.tick ? 'subtle' : 'warnline'}">${esc(x.note)}</small>` : ''}</td></tr>`).join('');
  return `<section class="card kdcard" id="kdCard"><div class="cardhead"><div><h3>From ${esc(D.name)}</h3>
    <p class="cap">${plural(D.defs.cards.length, 'scorecard')} read. The ticked changes go into the rules ${esc(ruleRange(ek))}${ek ? '' : ' (choose a set above, or start new rules from a month, to keep the months before it as they are)'}; untick what should stay as it is.</p></div></div>
    ${all.length ? `<div class="tablewrap formtab"><table><thead><tr><th></th><th>Scorecard</th><th>KPI</th><th>Now</th><th>In the file</th><th>Look at</th></tr></thead><tbody>${rows}</tbody></table></div>` : '<p data-kdsame><b>Every scorecard already matches the file:</b> nothing to change.</p>'}
    ${same.length && all.length ? `<p class="hint">Already the same as the file: ${esc(same.join(', '))}.</p>` : ''}
    ${P.unmatched.length ? `<p class="hint warnline">Not used: no scorecard has the name ${esc(P.unmatched.map(t => `"${t}"`).join(', '))}. Rename the scorecard (or the block) to match, then drop the file again.</p>` : ''}
    ${P.notIn.length ? `<p class="hint">Not in the file, so they stay as they are: ${esc(P.notIn.join(', '))}.</p>` : ''}
    ${can ? '' : '<p class="hint">Only the senior manager or an admin applies it.</p>'}
    <div class="formbtns">${can && all.length ? `<button class="btn sm primary" id="kdApply"${on ? '' : ' disabled'}>Apply ${plural(on, 'change')}</button>` : ''}<button class="btn sm ghost" id="kdClose">Close</button></div></section>`;
}
/** the ticked changes into the rules shown, as one change with its history line and Undo */
function kdApply() {
  if (!canRules() || !state.kdefs) return;
  const D = state.kdefs, ek = ruleEditKey(), C = ruleCards(), P = kdPlan(), picked = new Set(P.cards.flatMap(c => c.changes).filter(kdOn).map(x => x.id));
  if (!picked.size) { toast('Nothing is ticked.'); return; }
  const old = clone(C.teams), n = Kpi.defApply(C.teams, P, picked, { virgin: kdVirgin() }), now = clone(C.teams);
  const keys = [...new Set(P.cards.filter(c => c.changes.some(x => picked.has(x.id))).map(c => c.key))], what = `Scorecards from ${D.name}: ${plural(n, 'change')} (${keys.join(', ')})`;
  state.kdefs = null; scoreChanged(what);
  undoable(what, { undo: () => scoreRun(ek, C2 => { C2.teams = clone(old); }, `Undone: ${what}`), redo: () => scoreRun(ek, C2 => { C2.teams = clone(now); }, what), keys: [uhRulesKey(ek)], can: () => canRules() });
}
/** the drawer's clicks and ticks for the KPIs file (true when it was one of them) */
function kdClick(e) {
  if (e.target.closest('#kdPick')) { kdPicker.click(); return true; }
  if (e.target.closest('#kdClose')) { state.kdefs = null; renderScore(); return true; }
  if (e.target.closest('#kdApply')) { kdApply(); return true; }
  return false;
}
function kdTick(el) {
  if (!state.kdefs || !canRules()) { renderScore(); return; }
  state.kdefs.pick[el.dataset.kdc] = el.checked; const n = kdPlan().cards.flatMap(c => c.changes).filter(kdOn).length, b = $('kdApply');
  if (b) { b.disabled = !n; b.textContent = `Apply ${plural(n, 'change')}`; }
}
