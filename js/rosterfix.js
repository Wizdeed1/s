// ================================================================ FIX THE ROSTER: what is wrong with the roster, found and fixed in one place
// One scan of what the page already has finds what is wrong with the roster: the roster itself, this month's exports, the incentive
// files kept in the history (a National ID next to a name and a Genesys name), the IDs file when one was dropped, the duplicate
// finder, the Match proposals, and the person's own earlier answers ("not this person", "different people"). Each finding says
// why (its evidence) and how sure it is:
//   Sure      the evidence leaves no doubt: rows that are not people, a duplicate the finder is sure of, a Genesys name Match
//             has ready, a missing National ID that an incentive file wrote next to the person's own Genesys name, in the same
//             brand and team, and nobody else has. These can be fixed one by one or together (one change in the history).
//   To check  one at a time, the person's choice: a likely match, a name nobody matches, two spellings of one person, a missing
//             or odd National ID, a status the exports contradict, a system name no export has, the IDs file's questions.
//   For information, fixed elsewhere: joining dates the incentive's rule needs, agents with no supervisor.
// Nothing changes until the person chooses. Every fix is a change in the history (Undo, Redo). "Not now", and a choice that opens
// another place (Match, a person, Duplicates), puts the question aside for the month in Build: kept in this browser for the person
// signed in, so it does not come back after another page, a reload or the next sign-in; Show again brings them all back. Nothing new
// is kept in the shared data. People › Fix the roster; Review › Checks says how many there are.
Object.assign(state, { rfSkip: new Set(), rfAdding: '', asideKey: '' });
/** where the questions put aside are kept: this browser, the person signed in, the month Build holds */
const asideKey = () => { let u = null; try { u = Auth.user(); } catch (e) { u = null; } return `mc-aside:${(u && (u.id || u.username)) || '-'}:${monthKey()}`; };
/** the questions put aside for the month Build holds (read again when the month or the person changes) */
function asideSync() {
  const key = asideKey(); if (state.asideKey === key) return;
  let o = {}; try { o = JSON.parse(lsGet(key) || '{}') || {}; } catch (e) { o = {}; }
  const ids = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && x.length < 300).slice(0, 3000) : []);
  state.asideKey = key; state.rfSkip = new Set(ids(o.rf)); state.rsvSkip = new Set(ids(o.chk));
}
function asideSave() {
  if (!state.asideKey) return; const rf = [...state.rfSkip], chk = [...(state.rsvSkip || [])];
  try { if (rf.length || chk.length) localStorage.setItem(state.asideKey, JSON.stringify({ rf, chk })); else localStorage.removeItem(state.asideKey); } catch (e) { /* kept for this visit only */ }
}
/** one question put aside: rf, a roster finding; chk, a check that waits for a decision */
function asidePut(src, id) { asideSync(); (src === 'rf' ? state.rfSkip : state.rsvSkip).add(id); asideSave(); }
function asideClear() { asideSync(); state.rfSkip = new Set(); state.rsvSkip = new Set(); asideSave(); }
const RF_GROUPS = [
  ['sure', 'Sure', 'The evidence leaves no doubt. Fix them one at a time, or all together.'],
  ['check', 'To check', 'Each one is your choice: its evidence is with it.'],
  ['info', 'For information', 'Fixed in another place: its button takes you there.'],
];
const rfWhere = pid => { const m = state.byId.get(pid); return m && m.found ? Object.entries(m.found).filter(([, v]) => v).map(([k]) => WH_LONG[k] || k) : []; };
const rfList = L => (L.length > 1 ? `${L.slice(0, -1).join(', ')} and ${L[L.length - 1]}` : L[0] || '');
const rfIdOf = p => Core.cleanId((effP(p._id) || p).nid);
/** months as words: "Aug 2026", "Jul 2026 and Aug 2026", or "Apr 2026 to Aug 2026 (5 files)" */
const rfMonths = ks => (ks.length > 2 ? `${ymLabel(ks[0])} to ${ymLabel(ks[ks.length - 1])} (${ks.length} files)` : rfList(ks.map(ymLabel)));
/** National ID -> where the history has it: from every incentive file row, by its name and its Genesys name */
let rfIdx = null;
function rfIdIndex() {
  if (rfIdx && rfIdx.h === state.history && rfIdx.v === state.histVer) return rfIdx.map;
  const map = { byName: new Map(), byGn: new Map() };
  const put = (M, n, id, k, r) => { const key = normName(n || ''); if (!key || !id) return; if (!M.has(key)) M.set(key, new Map()); const E = M.get(key); if (!E.has(id)) E.set(id, []); E.get(id).push({ k, brand: normSpace(r.brand), team: normSpace(r.team) }); };
  for (const k of Object.keys(state.history || {}).sort()) for (const r of (state.history[k] || {}).rows || []) {
    const id = Core.cleanId(r.id); if (!id) continue;
    put(map.byName, r.n, id, k, r); put(map.byGn, r.gn, id, k, r);
  }
  rfIdx = { h: state.history, v: state.histVer, map }; return map;
}
/** everything wrong with the roster now: [{ id, g: sure|check|info, title, who, why: [lines], acts: [{ l, run | go, main }] }] */
let rfMemo = null;
function rosterScan() {
  if (!isBuilder() || !state.rosterReady) return [];
  asideSync();
  const sig = [state.model, state.ctx, state.history, state.histVer, state.idSync, state.idsFile, state.dups, state.memoVer, state.roster.length, state.ver, state.rfSkip, state.rfSkip.size, state.matchAsName, state.attRes, state.notOursVer];
  if (rfMemo && rfMemo.sig.every((x, i) => x === sig[i])) return rfMemo.F;
  let aside = 0;   // the findings put aside that are still true (the count under the list)
  const F = [], R = rosterRows().filter(p => !Core.notAPerson(p.name)), add = f => { if (!state.rfSkip.has(f.id)) F.push(f); else if (f.g !== 'info') aside++; };
  const open = p => ({ l: `Open ${p.name}`, go: () => openPerson(p._id) });
  // ---- rows that are not people (day codes or headings from an attendance sheet's legend, once read as people)
  const np = rosterRows().filter(p => Core.notAPerson(p.name));
  if (np.length) add({ id: 'np', g: 'sure', title: `${plural(np.length, 'entry', 'entries')} in the roster ${np.length === 1 ? 'is' : 'are'} not a person`, who: np.slice(0, 12).map(p => `"${normSpace(p.name)}"`).join(', ') + (np.length > 12 ? ` and ${np.length - 12} more` : ''),
    why: ['Day codes or headings from an attendance sheet (its legend under the names), added as people. They are left out of the reports.'], acts: [{ l: `Remove ${np.length === 1 ? 'it' : 'them'}`, main: true, run: () => rfRemove(np.map(p => p._id)) }] });
  // ---- duplicates: the finder's sure ones combine; the others are yours to check
  for (const g of state.dups || []) {
    const key = g.kind + ':' + g.key, pl = combinePlan(g.pids, state.dupKeep.get(key)), can = !!pl && !pl.block.length, sure = can && dupSure(g, pl);
    const who = g.pids.map(id => { const p = state.roster.find(x => x._id === id); if (!p) return ''; const n = rfIdOf(p); return `${p.name} · ${unitOf(p)}${n ? ` · ID ending ${n.slice(-4)}` : ' · no National ID'}`; }).filter(Boolean);
    const acts = [];
    if (can) acts.push({ l: 'Combine into one', main: true, run: () => { const p2 = combinePlan(g.pids, state.dupKeep.get(key)); if (p2 && !p2.block.length) combineApply([p2]); } });
    if (['same', 'name', 'alias'].includes(g.kind)) acts.push({ l: 'These are different people', run: () => dupDistinctApply(g) });
    acts.push({ l: 'Open in Duplicates', go: () => openDups() });
    add({ id: 'dup:' + key, g: sure ? 'sure' : 'check', data: { g, key }, title: g.title, who: who.join(' | '),
      why: [g.body, pl ? (pl.block.length ? pl.block[0] : `Combining keeps ${pl.keep.name}'s record (it ${pl.why}), named "${pl.G}". The other spellings are kept, so files that use them still match.`) : ''].filter(Boolean), acts });
  }
  // ---- names in the exports that match nobody (Match): ready ones are sure; likely ones to check; no match: add, or find who it is
  const S = state.ctx || Object.keys(state.history || {}).length ? sysPropose(null) : null;
  if (S) {
    for (const r of S.rows) {
      const where = [...r.where].map(w => WH_LONG[w] || w), inEx = where.length ? `In the ${rfList(where)} export${where.length > 1 ? 's' : ''}.` : '';
      if (r.pid && r.tick && !r.conflict) {
        const p = state.roster.find(x => x._id === r.pid);
        add({ id: 'sys:' + r.key, g: 'sure', data: { pid: r.pid, name: r.name }, title: `"${r.name}" in the exports is ${nameOfPid(r.pid)}`, who: p ? unitOf(p) : '', why: [r.why, inEx].filter(Boolean),
          acts: [{ l: 'Save as the system name', main: true, run: () => applySysMatches([{ pid: r.pid, name: r.name }]) }, { l: 'Not this person', run: () => rfSayNo(r.name, r.pid) }] });
      } else if (r.pid) {
        add({ id: 'sys:' + r.key, g: 'check', title: `"${r.name}" in the exports: ${nameOfPid(r.pid)}?`, who: '', why: [r.why, r.cmsg, inEx].filter(Boolean),
          acts: [{ l: `Yes, ${nameOfPid(r.pid)}`, run: () => applySysMatches([{ pid: r.pid, name: r.name }]) }, { l: 'Not this person', run: () => rfSayNo(r.name, r.pid) }, { l: 'Someone else (Match)', go: () => openMatch(null) }] });
      } else {
        add({ id: 'sys:' + r.key, g: 'check', title: `"${r.name}" in the exports matches nobody on the roster`, who: '', why: [inEx, r.why || 'Nobody on the roster is close: a new joiner, or someone under another name.'].filter(Boolean),
          acts: [{ l: 'Add as a new person', add: r.name }, { l: 'Find who it is (Match)', go: () => openMatch(null) }, { l: 'Delete: not one of ours', run: () => notOursAdd(r.name, where.join(', ')) }] });   // add: the card asks the brand, team and National ID first; Delete: technical staff and others never on the roster
      }
    }
    // people who have left: Genesys marks them "(Inactive)". Their month stays theirs (HR keeps it); marked Inactive on the roster,
    // they go to Resigned people once the exports no longer have them, and stay off the incentive sheet then
    const LF = new Set((state.ctx && state.ctx.left) || []);
    if (LF.size) for (const p of R) {
      if (p.status === 'Inactive' || !LF.has(normName(normSpace(p.sys) ? p.sys : p.name))) continue;
      add({ id: 'left:' + p._id, g: 'sure', data: { pid: p._id }, title: `${p.name} has left: Genesys marks them inactive`, who: unitOf(p),
        why: ['Their data this month stays theirs (HR keeps it). Marked Inactive, they go to Resigned people once the exports no longer have them, and stay off the incentive sheet then.'],
        acts: [{ l: 'Mark as left (Inactive)', main: true, run: () => rfMarkLeft([p._id]) }] });
    }
    for (const x of S.stale) {
      if (Core.notAPerson(x.p.name) || x.p.status === 'Inactive') continue;
      add({ id: 'stale:' + x.p._id, g: 'check', title: `${x.p.name}'s system name "${normSpace(x.p.sys)}" is in no export this month`, who: unitOf(x.p),
        why: [x.best ? `The closest name in the exports is "${x.best.name}": a typo, or they changed their name in Genesys.` : 'No close name in the exports: a typo, a name changed in Genesys, or they did not work this month.'],
        acts: [...(x.best ? [{ l: `Use "${x.best.name}"`, run: () => applySysMatches([{ pid: x.p._id, name: x.best.name }]) }] : []), { l: 'Open in Match', go: () => openMatch(null) }] });
    }
  }
  // ---- National IDs. Missing: an incentive file wrote one next to the person's own Genesys name, in the same brand and team, and
  // nobody else on the roster has it: sure. Found next to the name only, or several: to check. Not an ID: to check.
  const held = new Map(); for (const p of state.roster) { const n = rfIdOf(p); if (n) held.set(n, p._id); }
  const IX = rfIdIndex(), shown = new Set((state.model || []).filter(m => m.shown).map(m => m.p._id));
  for (const p of R) {
    const raw = normSpace(p.nid), id = rfIdOf(p);
    if (id) { if (id.length !== 10 && shown.has(p._id)) add({ id: 'idlen:' + p._id, g: 'check', title: `${p.name}: the National ID ${id} has ${id.length} digits`, who: unitOf(p), why: ['A National ID has 10 digits. The emails and the incentive file carry it as it is.'], acts: [open(p)] }); continue; }
    if (raw && !/^n\/?a$/i.test(raw)) { if (shown.has(p._id)) add({ id: 'idbad:' + p._id, g: 'check', title: `${p.name}: "${raw}" is not a National ID`, who: unitOf(p), why: ['It has fewer than 6 digits, so the reports leave it out.'], acts: [open(p)] }); continue; }
    if (raw) continue;   // "NA": no ID on purpose
    const found = new Map(), mark = (M, n, how) => { for (const [nid, L] of M.get(normName(n || '')) || []) { const e = found.get(nid) || { L: [], how: new Set() }; e.L.push(...L); e.how.add(how); found.set(nid, e); } };
    mark(IX.byGn, p.sys, 'gn'); [p.name, p.sys, ...akaOf(p)].forEach(n => { mark(IX.byName, n, 'name'); mark(IX.byGn, n, 'name'); });
    const free = [...found].filter(([nid]) => !held.has(nid));
    const months = e => [...new Set(e.L.map(x => x.k))].sort();
    if (free.length === 1) {
      const [nid, e] = free[0], same = e.L.some(x => normName(x.brand) === normName(p.brand) && normName(x.team) === normName(p.team));
      const sure = e.how.has('gn') && normSpace(p.sys) && same;
      add({ id: 'idfill:' + p._id, g: sure ? 'sure' : 'check', data: { pid: p._id, nid }, title: `${p.name} has no National ID: ${nid}`, who: unitOf(p),
        why: [`The incentive file${months(e).length > 1 ? 's' : ''} of ${rfMonths(months(e))} ${months(e).length > 1 ? 'have' : 'has'} it next to ${e.how.has('gn') ? `their Genesys name "${normSpace(p.sys)}"` : 'the same name'}${same ? ', in the same brand and team' : ''}. Nobody else on the roster has it.`],
        acts: [{ l: `Fill ${nid}`, main: true, run: () => rfPatch(p._id, { nid }, `${p.name}: ID ${nid}`) }, open(p)] });
    } else if (free.length > 1) {
      add({ id: 'idfill:' + p._id, g: 'check', title: `${p.name} has no National ID: ${free.length} are possible`, who: unitOf(p),
        why: free.map(([nid, e]) => `${nid}: the incentive file${months(e).length > 1 ? 's' : ''} of ${rfMonths(months(e))}, next to the same name`),
        acts: [...free.map(([nid]) => ({ l: `Use ${nid}`, run: () => rfPatch(p._id, { nid }, `${p.name}: ID ${nid}`) })), open(p)] });
    } else if (shown.has(p._id)) {
      add({ id: 'idnone:' + p._id, g: 'check', title: `${p.name} has no National ID`, who: unitOf(p),
        why: [found.size ? 'An earlier incentive file has an ID for this name, but someone else on the roster has it: two people, or a duplicate.' : 'No earlier incentive file has it either. The emails and the incentive file need it.'], acts: [open(p)] });
    }
  }
  // ---- the status the exports contradict: Inactive but working this month; Active, in a team the exports count, in no export
  // this month nor in last month's incentive file
  if (state.ctx) {
    const uk = p => `${p.brand || ''}|${p.team || ''}`, inEx = new Set(R.filter(p => foundIn(p._id)).map(uk));
    const HK = Object.keys(state.history || {}).filter(k => k < monthKey()).sort(), prevK = HK[HK.length - 1];
    const inRows = (p, rows) => { const n = rfIdOf(p), ks = new Set([p.name, p.sys, ...akaOf(p)].map(x => normName(x || '')).filter(Boolean)); return rows.some(r => (n && Core.cleanId(r.id) === n) || ks.has(normName(r.n || '')) || ks.has(normName(r.gn || ''))); };
    const inPrev = p => !!prevK && inRows(p, state.history[prevK].rows || []);
    const lastSeen = p => HK.slice().reverse().find(k => inRows(p, state.history[k].rows || [])) || '';   // never in an incentive file: a new joiner, not someone who left
    for (const p of R) {
      if (state.dupIds && state.dupIds.has(p._id)) continue;   // a duplicate: its own finding comes first
      if (p.status === 'Inactive' && foundIn(p._id)) add({ id: 'on:' + p._id, g: 'check', title: `${p.name} is Inactive, but in this month's exports`, who: unitOf(p),
        why: [`In the ${rfList(rfWhere(p._id))} export${rfWhere(p._id).length > 1 ? 's' : ''} of ${ymLabel(monthKey())}: back at work, or set Inactive too early.`], acts: [{ l: 'Set Active', run: () => rfPatch(p._id, { status: 'Active' }, `${p.name}: Active`) }, open(p)] });
      else if (p.status !== 'Inactive' && inEx.has(uk(p)) && !foundIn(p._id) && !normSpace(p.sys) && prevK && !inPrev(p) && lastSeen(p)) add({ id: 'off:' + p._id, g: 'check', title: `${p.name} is Active, but in no export this month nor last month`, who: unitOf(p),
        why: [`Last in the incentive file of ${ymLabel(lastSeen(p))}; not in ${ymLabel(prevK)}'s nor in ${ymLabel(monthKey())}'s exports, while others of ${unitOf(p)} are: left, on long leave, or under another name (Match).`], acts: [{ l: 'Set Inactive', run: () => rfPatch(p._id, { status: 'Inactive' }, `${p.name}: Inactive`) }, { l: 'Find their Genesys name (Match)', go: () => openMatch(null) }, open(p)] });
    }
  }
  // ---- the IDs file's questions, answered here as on the check
  const IS = state.idSync, Fi = state.idsFile;
  if (IS && Fi) {
    for (const f of IS.fuzzy) add({ id: `ids:fuzzy:${f.p._id}`, g: 'check', title: `Same person? "${f.r.name}" (ID ${f.r.id}) in the IDs file looks like ${f.p.name}`, who: unitOf(f.p), why: [`Yes gives ${f.p.name} the ID ${f.r.id}.`],
      acts: [{ l: 'Yes, same person', run: () => rfIds('fuzzyyes', f.p._id, f.r.id) }, { l: 'No', run: () => rfIds('keep', `fuzzy:${f.p._id}:${f.r.id}`) }] });
    for (const x of IS.clashes) add({ id: `ids:clash:${x.p._id}`, g: 'check', title: `${x.p.name}: two National IDs`, who: unitOf(x.p), why: [`The roster says ${x.rosterId}; ${Fi.name} says ${x.r.id}.`],
      acts: [{ l: `Use ${x.r.id} (IDs file)`, run: () => rfIds('useid', x.p._id, x.r.id) }, { l: `Keep ${x.rosterId}`, run: () => rfIds('keep', `clash:${x.p._id}:${x.r.id}`) }] });
    for (const x of IS.diffs) add({ id: `ids:${x.key}`, g: 'check', title: `${x.p.name}: brand or team differs from the IDs file`, who: '', why: [`Roster: ${x.p.brand || '–'} · ${x.p.team || '–'}. IDs file: ${x.brand} · ${x.team}.`],
      acts: [{ l: 'Use the IDs file', run: () => rfIds('usebt', x.p._id, `${x.brand}|${x.team}`) }, { l: 'Keep the roster', run: () => rfIds('keep', x.key) }] });
    IS.notOn.forEach((r, i) => { add({ id: `ids:noton:${r.id || normName(r.name)}`, g: 'check', title: `In the IDs file but not on the roster: ${r.name}`, who: `${r.brand || '–'} · ${r.team || '–'}`, why: [`ID ${r.id || '–'}.`],
      acts: [{ l: 'Add to the roster', run: () => rfIds('addrow', String(i)) }] }); });
  }
  // ---- for information: joining dates the incentive's rule needs; agents in the reports with no supervisor
  const mm = rulesFor(monthKey()).elig.minMonths, noJoin = mm > 0 ? (state.model || []).filter(m => m.shown && cardOf(m.p, monthKey()) && !m.p.joined) : [];
  if (noJoin.length) add({ id: 'nojoin', g: 'info', title: `No joining date for ${plural(noJoin.length, 'person', 'people')}`, who: noJoin.slice(0, 8).map(m => m.p.name).join(', ') + (noJoin.length > 8 ? ` and ${noJoin.length - 8} more` : ''),
    why: [`The incentive starts after ${mm} months in the job, counted from the joining date. HR's hire date file fills them all at once.`], acts: [{ l: 'Import HR\'s hire dates', go: () => { setStep('review'); setTab('people', false); $('rosterPicker').click(); } }] });
  const leads = new Set(state.roster.map(p => p.spv).filter(Boolean)), noSpv = (state.model || []).filter(m => m.shown && m.p.status !== 'Inactive' && !m.p.spv && !leads.has(m.p._id) && !['MG', 'OP'].includes(m.p.team));
  if (noSpv.length) add({ id: 'nospv', g: 'info', title: `${plural(noSpv.length, 'agent')} in the reports with no supervisor`, who: noSpv.slice(0, 8).map(m => m.p.name).join(', ') + (noSpv.length > 8 ? ` and ${noSpv.length - 8} more` : ''),
    why: ['Their supervisor gets no one-to-one or attendance for them. The Teams Distribution email sets every supervisor at once.'], acts: [{ l: 'Supervisors…', go: () => { setStep('review'); setTab('people', false); $('distBtn').click(); } }] });
  const order = { sure: 0, check: 1, info: 2 };
  F.sort((a, b) => order[a.g] - order[b.g]);
  rfMemo = { sig, F, aside }; return F;
}
/** how many findings are put aside and still true */
function rfAsideN() { const F = rosterScan(); return rfMemo && rfMemo.F === F ? rfMemo.aside : 0; }
// ---- the fixes: each is one change in the history, made the way the rest of the page makes it
function rfRemove(ids) { const here = ids.filter(id => state.roster.some(p => p._id === id)); if (!here.length) return; const gone = removePeople(here); undoable(`Removed ${plural(gone.length, 'entry', 'entries')} that ${gone.length === 1 ? 'is' : 'are'} not a person`, uhRemoved(gone)); }
function rfPatch(id, patch, label) {
  const p = state.roster.find(x => x._id === id); if (!p) return;
  const before = {}; for (const k of Object.keys(patch)) before[k] = p[k] ?? '';
  updatePerson(id, patch); undoable(label, uhPatch(id, before, patch));
}
/** a new person from a name nobody matches, with the brand, team and National ID asked on the card (one change in the history) */
function rfAdd(name, more) {
  const nm = normSpace(name), o = more || {}, nid = Core.cleanId(o.nid || '');
  const body = { name: nm, ...(o.brand ? { brand: o.brand } : {}), ...(o.team ? { team: o.team } : {}), ...(nid ? { nid } : {}) };
  const id = addPerson(body), where = `${body.brand || 'Virgin'} · ${body.team || 'CC'}`;
  undoable(nid ? `Added ${nm} (${where}, ID ${nid})` : `Added ${nm} (${where}). Their National ID is still to add in People.`, { ...uhAdded(id), label: `Added ${nm}` });
}
/** the card's small form for "Add as a new person": brand, team and National ID, then Add (Enter) or Cancel (Escape) */
function rfAddFormHtml(name, tag) {
  const brands = [...new Set(['Virgin', 'Friendi', 'Friendi Pay', ...state.roster.map(p => normBrand(p.brand)).filter(b => b && b !== '–')])];
  const teams = [...new Set([...DEP_ORDER, ...state.roster.map(p => normSpace(p.team).toUpperCase()).filter(Boolean)])];
  const h = `${tag}-${normName(name).replace(/[^a-z0-9]+/g, '-').slice(0, 40)}`;
  return `<form class="rfadd" data-rfaddform data-name="${esc(name)}" aria-label="Add ${esc(name)} as a new person" novalidate>
    <label for="${h}-b"><span>Brand</span><select class="cell" id="${h}-b" name="brand">${brands.map(b => `<option${b === 'Virgin' ? ' selected' : ''}>${esc(b)}</option>`).join('')}</select></label>
    <label for="${h}-t"><span>Team</span><select class="cell" id="${h}-t" name="team">${teams.map(t => `<option value="${esc(t)}"${t === 'CC' ? ' selected' : ''}>${esc(t)}${DEP_NAMES[t] ? ` · ${esc(DEP_NAMES[t])}` : ''}</option>`).join('')}</select></label>
    <label for="${h}-n"><span>National ID</span><input class="cell" id="${h}-n" name="nid" inputmode="numeric" autocomplete="off" placeholder="10 digits" aria-describedby="${h}-e ${h}-h"></label>
    <span class="rfaddbtns"><button type="submit" class="btn sm primary">Add</button><button type="button" class="btn sm ghost" data-rfaddno>Cancel</button></span>
    <p class="rfadderr" id="${h}-e" data-rfadderr role="alert" hidden></p>
    <small class="hint" id="${h}-h">The emails and the incentive file need the National ID: type it now, or leave it empty and add it in People later.</small></form>`;
}
/** the form sent: a National ID is checked (digits, nobody else on the roster has it), then the person is added */
function rfAddSubmit(form) {
  const fd = new FormData(form), raw = normSpace(fd.get('nid') || ''), nid = Core.cleanId(raw), err = form.querySelector('[data-rfadderr]'), inp = form.querySelector('[name="nid"]');
  const say = t => { if (err) { err.textContent = t; err.hidden = !t; } if (inp) { inp.setAttribute('aria-invalid', t ? 'true' : 'false'); if (t) inp.focus(); } };
  if (raw && !nid) { say('That is not a National ID: it needs at least 6 digits (a Saudi ID or Iqama has 10).'); return false; }
  const other = nid && state.roster.find(p => rfIdOf(p) === nid);
  if (other) { say(`${other.name} has this National ID already. The same person under another name? Cancel and use Find who it is (Match).`); return false; }
  rfAdd(form.dataset.name, { brand: String(fd.get('brand') || ''), team: String(fd.get('team') || ''), nid });
  return true;
}
function rfSayNo(name, pid) {
  sayNo(name, pid); refresh({ noAuto: true });
  const run = f => () => { f(name, pid); refresh({ noAuto: true }); };
  undoable(`${nameOfPid(pid)} is never offered for "${name}" again`, { undo: run(unsayNo), redo: run(sayNo), keys: ['config/nameLinks'], can: () => isBuilder() });
}
function rfIds(a, x, v) { idsAction(a, x, v); refresh(); }
/** people Genesys marks as having left: Inactive on the roster, one change (Undo) */
function rfMarkLeft(pids) {
  const L = pids.map(id => state.roster.find(p => p._id === id)).filter(p => p && p.status !== 'Inactive').map(p => ({ id: p._id, before: { status: p.status || 'Active' }, after: { status: 'Inactive' } }));
  if (!L.length) return;
  for (const x of L) updatePerson(x.id, x.after, { quiet: true });
  refresh(); undoable(`${plural(L.length, 'person', 'people')} marked as left (Inactive)`, uhPatches(L));
}
/** every sure fix at once: one change in the history. The finder's plans, Match's names and the IDs go together, each in one go */
function rfFixSure() {
  const sure = rosterScan().filter(f => f.g === 'sure'); if (!sure.length) return;
  const n = sure.length;
  const e = uhGroup(`Fixed ${plural(n, 'thing')} in the roster`, () => {
    const np = sure.find(f => f.id === 'np'); if (np) np.acts[0].run();
    const here = id => state.roster.some(p => p._id === id);
    const plans = sure.filter(f => f.id.startsWith('dup:')).map(f => f.data.g.pids.every(here) ? combinePlan(f.data.g.pids, state.dupKeep.get(f.data.key)) : null).filter(pl => pl && !pl.block.length);
    if (plans.length) combineApply(plans);
    const sys = sure.filter(f => f.id.startsWith('sys:') && here(f.data.pid)).map(f => ({ pid: f.data.pid, name: f.data.name }));
    if (sys.length) applySysMatches(sys);
    const lf = sure.filter(f => f.id.startsWith('left:') && here(f.data.pid)).map(f => f.data.pid);
    if (lf.length) rfMarkLeft(lf);
    const ids = sure.filter(f => f.id.startsWith('idfill:') && here(f.data.pid) && !rfIdOf(state.roster.find(p => p._id === f.data.pid)) && !state.roster.some(p => rfIdOf(p) === f.data.nid));
    if (ids.length) { const L = ids.map(f => { const p = state.roster.find(q => q._id === f.data.pid); return { id: p._id, before: { nid: p.nid ?? '' }, after: { nid: f.data.nid } }; }); for (const x of L) updatePerson(x.id, x.after, { quiet: true }); refresh(); undoable(`${plural(L.length, 'National ID')} filled`, uhPatches(L)); }
  });
  toast(`Fixed ${plural(n, 'thing')} in the roster.`, e ? { label: 'Undo', fn: () => uhUndo(e) } : null);
  renderRosterFix();
}
// ---- the panel
function openRosterFix() {
  if (!isBuilder()) { toast('Only the WFM team changes the roster.'); return; }
  commitActive(); renderRosterFix(); openDrawer('dRoster');
}
function renderRosterFix() {
  const body = $('rfBody'); if (!body) return;
  const F = rosterScan(), by = g => F.filter(f => f.g === g), sure = by('sure').length, chk = by('check').length, inf = by('info').length;
  $('rfSub').textContent = F.length ? `${plural(sure + chk, 'thing')} to fix: ${sure} sure, ${chk} to check${inf ? `; ${inf} for information` : ''}. Nothing changes until you choose; each fix can be undone.` : 'Nothing to fix: the roster agrees with the exports, the incentive files and the IDs file.';
  let n = 0;   // each button names its finding to a screen reader (the same words, "Not now", are on every one)
  const card = f => { const t = `rft-${++n}`, adding = state.rfAdding === f.id && f.acts.some(a => a.add); return `<li class="rfitem" data-rfid="${esc(f.id)}"><div class="rfwhat"><b id="${t}" dir="auto">${esc(f.title)}</b>${f.who ? `<small dir="auto">${esc(f.who)}</small>` : ''}${f.why.length ? `<ul class="rfwhy">${f.why.map(w => `<li dir="auto">${esc(w)}</li>`).join('')}</ul>` : ''}</div>
    ${adding ? `<div class="rfaddwrap">${rfAddFormHtml(f.acts.find(a => a.add).add, 'rfa')}</div>` : `<div class="rfacts">${f.acts.map((a, i) => `<button type="button" class="btn sm${a.main || (i === 0 && f.g !== 'info') ? ' primary' : a.go ? ' ghost' : ''}" data-rfdo="${i}" aria-describedby="${t}">${esc(a.l)}</button>`).join('')}${f.g !== 'info' ? `<button type="button" class="btn sm ghost" data-rfskip aria-describedby="${t}">Not now</button>` : ''}</div>`}</li>`; };
  body.innerHTML = !F.length ? emptyCard('Nothing to fix', 'The roster agrees with this month\'s exports, the incentive files and the IDs file.')
    : `${sure ? `<div class="rfall"><p>${plural(sure, 'sure fix', 'sure fixes')}: ${esc(rfList([...new Set(by('sure').map(f => f.id.startsWith('np') ? 'rows that are not people' : f.id.startsWith('dup:') ? 'duplicates' : f.id.startsWith('sys:') ? 'Genesys names' : 'National IDs'))]))}. One click fixes them all, and one Undo puts them all back.</p><button type="button" class="btn primary" data-rfall>Fix the ${plural(sure, 'sure one', 'sure ones')}</button></div>` : ''}
      ${RF_GROUPS.map(([g, label, hint]) => { const L = by(g); return L.length ? `<section class="rfgrp" aria-labelledby="rf-h-${g}"><h3 id="rf-h-${g}">${esc(label)} <span class="badge">${L.length}</span></h3><p class="hint">${esc(hint)}</p><ul class="rflist">${L.map(card).join('')}</ul></section>` : ''; }).join('')}
      ${rfAsideN() ? `<p class="hint">${plural(rfAsideN(), 'finding')} put aside for ${esc(ymLabel(monthKey()))}. <button type="button" class="linkbtn" data-rfunskip>Show again</button></p>` : ''}`;
}
function renderRosterFixBadge() {
  const b = $('bRosterFix'); if (!b) return;
  const n = isBuilder() ? rosterScan().filter(f => f.g !== 'info').length : 0;
  b.hidden = !n; b.textContent = n; b.setAttribute('aria-label', `${plural(n, 'thing')} to fix`);
}
$('rosterFix').addEventListener('click', openRosterFix);
$('rfBody').addEventListener('click', e => {
  if (e.target.closest('[data-rfall]')) { rfFixSure(); return; }
  if (e.target.closest('[data-rfunskip]')) { asideClear(); renderRosterFix(); renderRosterFixBadge(); try { renderResolve(); } catch (er) { /* drawn with Import */ } return; }
  const li = e.target.closest('[data-rfid]'); if (!li) return;
  if (e.target.closest('[data-rfaddno]')) { state.rfAdding = ''; renderRosterFix(); const b0 = $('rfBody').querySelector(`[data-rfid="${CSS.escape(li.dataset.rfid)}"] [data-rfdo="0"]`); if (b0) b0.focus(); return; }
  if (e.target.closest('[data-rfaddform]')) return;   // the form's own fields and buttons
  const f = rosterScan().find(x => x.id === li.dataset.rfid); if (!f) { renderRosterFix(); return; }
  if (e.target.closest('[data-rfskip]')) { asidePut('rf', f.id); renderRosterFix(); renderRosterFixBadge(); const n = $('rfBody').querySelector('[data-rfid] button'); if (n) n.focus(); return; }
  const b = e.target.closest('[data-rfdo]'); if (!b) return;
  const a = f.acts[+b.dataset.rfdo]; if (!a) return;
  if (a.add) { state.rfAdding = f.id; renderRosterFix(); const s = $('rfBody').querySelector('[data-rfaddform] select'); if (s) s.focus(); return; }
  if (a.go) { if (f.g !== 'info') { asidePut('rf', f.id); renderRosterFixBadge(); try { renderResolve(); } catch (er) { /* drawn with Import */ } } closeDrawer(); a.go(); return; }   // answered elsewhere: it is not asked again here
  a.run(); renderRosterFix(); renderRosterFixBadge();
  const next = $('rfBody').querySelector('.rfitem .btn.primary, [data-rfall]'); if (next) next.focus();
});
// "Add as a new person": the card's form (Enter adds, Escape goes back to the choices)
$('rfBody').addEventListener('submit', e => {
  const form = e.target.closest('[data-rfaddform]'); if (!form) return; e.preventDefault();
  if (!rfAddSubmit(form)) return;
  state.rfAdding = ''; renderRosterFix(); renderRosterFixBadge(); try { renderResolve(); } catch (er) { /* drawn with Import */ }
  const next = $('rfBody').querySelector('.rfitem .btn.primary, [data-rfall]'); if (next) next.focus();
});
$('rfBody').addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !e.target.closest('[data-rfaddform]')) return;
  e.preventDefault(); e.stopPropagation(); const id = state.rfAdding; state.rfAdding = ''; renderRosterFix();
  const b0 = $('rfBody').querySelector(`[data-rfid="${CSS.escape(id)}"] [data-rfdo="0"]`); if (b0) b0.focus();
});
