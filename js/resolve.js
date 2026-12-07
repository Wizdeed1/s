// ---------------------------------------------------------------- Import › Resolve (Edition 2.0)
// Every decision the month's data needs, in one queue under Import's drop (Master Document 4.2 and 7, "The Resolve queue"): one
// line at the top with the sure fixes ready and Apply sure fixes (one change in the history), then one card per decision, the
// most blocking first: the question, its evidence, its choices as buttons, and Not now. A filter row narrows the cards by kind.
// J and K move between the cards, 1 to 4 choose, Enter takes a card's first choice, S is Not now.
// The cards are the roster scan's findings to check (Fix the roster: names nobody matches, one person under two spellings, a
// missing or odd National ID, a status the exports contradict, the IDs file's questions) and the checks that wait for a decision
// (Review › Checks). Each answer runs the same code as there, so it is kept in the same records and is in Undo, and the queue
// counts the month again after it. Not now, and a choice that opens another place (Match, KPI results, Checks), puts the question
// aside for the month, as in Fix the roster: kept in this browser for the person signed in, so another page, a reload or the next
// sign-in does not ask it again; Show again brings them back. Add as a new person asks the brand, team and National ID on the card,
// so the new person is not asked about again for a missing ID. Nothing new is kept in the shared data.
Object.assign(state, { rsvKind: 'all', rsvSkip: new Set(), rsvAdding: '' });
const RSV_KINDS = [['all', 'All'], ['names', 'Names'], ['dups', 'Duplicates'], ['ids', 'IDs'], ['status', 'Status'], ['values', 'Values'], ['other', 'Other']];
const RSV_ORDER = { names: 0, dups: 1, ids: 2, status: 3, values: 4, other: 5 };   // the most blocking first: a name nobody matches is left out of every sheet
const RSV_LABEL = { names: 'Name', dups: 'Duplicate', ids: 'National ID', status: 'Status', values: 'Value', other: 'Check' };
function rsvKindOf(id) {
  const s = String(id);
  return /^sys:/.test(s) ? 'names' : /^(dup:|np$)/.test(s) ? 'dups' : /^(id(bad|fill|len|none):|ids:)/.test(s) ? 'ids' : /^(on:|off:|stale:|left:|nojoin$|nospv$)/.test(s) ? 'status' : /^kpi:miss$/.test(s) ? 'values' : 'other';
}
/** the queue now: { sure: the roster scan's sure fixes, cards: [{ id, kind, src: rf | chk, title, who, why, acts }], info } */
function rsvQueue() {
  let F = []; try { F = rosterScan(); } catch (e) { F = []; }
  asideSync();
  const seen = new Set(F.map(f => f.id)), cards = F.filter(f => f.g === 'check').map(f => ({ ...f, kind: rsvKindOf(f.id), src: 'rf' }));
  let N = [], aside = 0;
  try { N = state.ctx ? checkNotes().filter(n => (n.sev === 'decide' || n.id === 'kpi:miss') && !seen.has(n.id)) : []; } catch (e) { N = []; }
  aside = N.filter(n => state.rsvSkip.has(n.id)).length; N = N.filter(n => !state.rsvSkip.has(n.id));
  for (const n of N) cards.push(n.id === 'kpi:miss'   // a KPI with no value: the month's figures and one person's values are typed in KPI results (6.4, 6.5)
    ? { id: n.id, kind: 'values', src: 'chk', title: n.title, who: (n.list || []).slice(0, 3).join(' · '), why: ['The month\'s figures (one per brand) and a person\'s value no file carries are typed from the senior manager\'s results email, or NA where it does not apply.'], acts: [{ l: 'Type them in KPI results', go: () => { state.wfmAt = 'build'; setStep('kpi'); } }] }
    : { id: n.id, kind: rsvKindOf(n.id), src: 'chk', title: n.title, who: '', why: n.body ? [n.body] : [], acts: [{ l: 'Decide in Checks', go: () => rsvOpenCheck(n.id) }] });
  cards.sort((a, b) => RSV_ORDER[a.kind] - RSV_ORDER[b.kind]);   // stable: the scan's own order inside a kind
  return { sure: F.filter(f => f.g === 'sure'), cards, info: F.filter(f => f.g === 'info').length, aside: aside + rfAsideN() };   // aside: put aside and still true
}
/** how many decisions wait and how many sure fixes are ready (My work, the Import tab) */
function rsvCounts() { if (!isBuilder() || !state.rosterReady) return { dec: 0, sure: 0 }; const Q = rsvQueue(); return { dec: Q.cards.length, sure: Q.sure.length }; }
function rsvOpenCheck(id) { state.chkOpen.add(id); state.chkFilter = ''; state.wfmAt = 'build'; setStep('checks'); requestAnimationFrame(() => { const h = $('checksBody').querySelector(`[data-chk="${CSS.escape(id)}"]`); if (h) h.focus(); }); }
function renderResolve() {
  const el = $('rsvCard'); if (!el) return;
  if (!isBuilder() || !state.rosterReady) { el.hidden = true; el.innerHTML = ''; return; }
  const Q = rsvQueue(), n = Q.cards.length, s = Q.sure.length, skipped = Q.aside;
  if (state.rsvAdding && !Q.cards.some(c => c.id === state.rsvAdding)) state.rsvAdding = '';   // its question is gone (answered elsewhere, Undo)
  if (!n && !s && !skipped) { el.hidden = !state.ctx && !notOursList().length; el.innerHTML = state.ctx || notOursList().length ? `<div class="rsvhead"><h2 id="h-rsv">Resolve</h2><span class="cnt good" aria-label="No decision waiting">0</span></div><p class="hint rsvnone">No open question: the month's files agree with the roster.</p>${rsvDelHtml()}` : ''; return; }
  el.hidden = false;
  const kinds = RSV_KINDS.filter(([k]) => k === 'all' || Q.cards.some(c => c.kind === k));
  if (!kinds.some(([k]) => k === state.rsvKind)) state.rsvKind = 'all';
  const K = state.rsvKind, L = K === 'all' ? Q.cards : Q.cards.filter(c => c.kind === K);
  const what = [...new Set(Q.sure.map(f => f.id === 'np' ? 'rows that are not people' : f.id.startsWith('dup:') ? 'duplicates' : f.id.startsWith('sys:') ? 'Genesys names' : f.id.startsWith('idfill:') ? 'National IDs' : f.id.startsWith('left:') ? 'people who have left' : 'other fixes'))];
  let i = 0;
  const card = c => {
    const t = `rsv-t-${++i}`, first = i === 1, add = state.rsvAdding === c.id && c.acts.find(a => a.add);
    return `<li class="rsvitem" tabindex="${first ? 0 : -1}" data-rsvid="${esc(c.id)}" aria-labelledby="${t}"><div class="rsvq"><span class="rsvkind">${esc(RSV_LABEL[c.kind])}</span><b id="${t}" dir="auto">${esc(c.title)}</b>${c.who ? `<small dir="auto">${esc(c.who)}</small>` : ''}${c.why.length ? `<ul class="rsvwhy">${c.why.map(w => `<li dir="auto">${esc(w)}</li>`).join('')}</ul>` : ''}</div>
      ${add ? `<div class="rsvform">${rfAddFormHtml(add.add, 'rsva')}</div>` : `<div class="rsvacts">${c.acts.slice(0, 4).map((a, j) => `<button type="button" class="btn sm${j === 0 ? ' primary' : a.go ? ' ghost' : ''}" data-rsvdo="${j}" aria-describedby="${t}"><kbd aria-hidden="true">${j + 1}</kbd>${esc(a.l)}</button>`).join('')}<button type="button" class="btn sm ghost" data-rsvskip aria-describedby="${t}"><kbd aria-hidden="true">S</kbd>Not now</button></div>`}</li>`;
  };
  el.innerHTML = `<div class="rsvhead"><h2 id="h-rsv">Resolve</h2><span class="cnt${n ? ' warn' : ' good'}" aria-label="${plural(n, 'decision')} waiting">${n}</span><span class="spacer"></span>${n ? '<span class="hint rsvkeys">J and K move · 1 to 4 choose · S is Not now</span>' : ''}</div>
    ${s ? `<div class="rsvsure"><p><b>${plural(s, 'sure fix', 'sure fixes')} ready</b>${what.length ? `: ${esc(what.join(', '))}` : ''}. One click, one Undo.</p><button type="button" class="btn primary sm" data-rsvall>Apply sure fixes</button></div>` : ''}
    ${n ? `${kinds.length > 2 ? `<div class="seg rsvkinds" role="group" aria-label="Show one kind of question">${kinds.map(([k, l]) => `<button type="button" data-rsvk="${k}" aria-pressed="${K === k}">${esc(l)} <span class="cnt">${k === 'all' ? n : Q.cards.filter(c => c.kind === k).length}</span></button>`).join('')}</div>` : ''}
      <ol class="rsvlist">${L.map(card).join('')}</ol>` : `<p class="hint rsvnone">No question left${s ? ' but the sure fixes above' : ''}.</p>`}
    ${skipped ? `<p class="hint">${plural(skipped, 'question')} put aside for ${esc(ymLabel(monthKey()))}. <button type="button" class="linkbtn" data-rsvunskip>Show again</button></p>` : ''}${rsvDelHtml()}`;
}
/** the names deleted as not ours (technical staff and others on the exports): folded, each with Restore */
function rsvDelHtml() {
  const L = notOursList(); if (!L.length) return '';
  const open = !!state.rsvDelOpen;
  return `<div class="rsvdel"><p class="hint">${plural(L.length, 'name')} deleted as not ours: not asked about again. <button type="button" class="linkbtn" data-rsvdel aria-expanded="${open}">${open ? 'Hide' : 'Show'} the Deleted list</button></p>
    ${open ? `<ul class="ilist">${L.slice().sort((a, b) => String(a.n).localeCompare(String(b.n))).map(x => `<li><span class="nm" dir="auto">${esc(x.n)}</span><span class="sg">${x.where ? `in the ${esc(x.where)} export · ` : ''}deleted${x.by ? ` by ${esc(x.by)}` : ''}${x.at ? `, ${esc(fmtWhen(x.at))}` : ''}</span><span class="sp"></span><span class="acts"><button type="button" class="btn sm" data-rsvrestore="${esc(x.k)}">Restore</button></span></li>`).join('')}</ul>` : ''}</div>`;
}
function rsvRefresh() { renderResolve(); try { renderRosterFixBadge(); renderWfmHead(); } catch (e) { /* drawn with the page */ } }
function rsvFocus(at) {
  const L = [...$('rsvCard').querySelectorAll('[data-rsvid]')], n = L[Math.min(at, L.length - 1)];
  if (n) { L.forEach(x => { x.tabIndex = -1; }); n.tabIndex = 0; n.focus(); return; }
  const a = $('rsvCard').querySelector('[data-rsvall], [data-rsvk], [data-rsvunskip]'); if (a) a.focus();
}
/** an answer on a card: its choice j (0 to 3), or 'skip' for Not now; the queue counts again and the next card takes the focus */
function rsvAnswer(li, what) {
  const at = [...$('rsvCard').querySelectorAll('[data-rsvid]')].indexOf(li), id = li.dataset.rsvid;
  const c = rsvQueue().cards.find(x => x.id === id); if (!c) { rsvRefresh(); rsvFocus(at); return; }
  const src = c.src === 'rf' ? 'rf' : 'chk';
  if (what === 'skip') { asidePut(src, id); rsvRefresh(); rsvFocus(at); return; }
  const a = c.acts[what]; if (!a) return;
  if (a.add) { state.rsvAdding = id; renderResolve(); const s = $('rsvCard').querySelector('[data-rfaddform] select'); if (s) s.focus(); return; }   // brand, team and ID first
  if (a.go) { asidePut(src, id); rsvRefresh(); a.go(); return; }   // answered in another place: not asked again here (Show again brings it back)
  a.run(); rsvRefresh(); rsvFocus(at);
}
$('rsvCard').addEventListener('click', e => {
  const dl = e.target.closest('[data-rsvdel]'); if (dl) { state.rsvDelOpen = !state.rsvDelOpen; renderResolve(); const b = $('rsvCard').querySelector('[data-rsvdel]'); if (b) b.focus(); return; }
  const rs = e.target.closest('[data-rsvrestore]'); if (rs) { notOursRestore(rs.dataset.rsvrestore); rsvRefresh(); const b = $('rsvCard').querySelector('[data-rsvdel]'); if (b) b.focus(); return; }
  if (e.target.closest('[data-rsvall]')) { rfFixSure(); rsvRefresh(); rsvFocus(0); return; }
  const k = e.target.closest('[data-rsvk]');
  if (k) { state.rsvKind = k.dataset.rsvk; renderResolve(); const b = $('rsvCard').querySelector(`[data-rsvk="${state.rsvKind}"]`); if (b) b.focus(); return; }
  if (e.target.closest('[data-rsvunskip]')) { asideClear(); rsvRefresh(); rsvFocus(0); return; }
  if (e.target.closest('[data-rfaddno]')) { const li0 = e.target.closest('[data-rsvid]'); rsvAddCancel(li0 && li0.dataset.rsvid); return; }
  const li = e.target.closest('[data-rsvid]'), b = e.target.closest('[data-rsvdo], [data-rsvskip]'); if (!li || !b) return;
  rsvAnswer(li, b.hasAttribute('data-rsvskip') ? 'skip' : +b.dataset.rsvdo);
});
/** the card's "Add as a new person" form: sent (Enter or Add) adds the person, Cancel or Escape goes back to the choices */
function rsvAddCancel(id) { state.rsvAdding = ''; renderResolve(); const li = id && $('rsvCard').querySelector(`[data-rsvid="${CSS.escape(id)}"]`); if (li) { const b = li.querySelector('[data-rsvdo="0"]'); (b || li).focus(); } }
$('rsvCard').addEventListener('submit', e => {
  const form = e.target.closest('[data-rfaddform]'); if (!form) return; e.preventDefault();
  const li = form.closest('[data-rsvid]'), at = [...$('rsvCard').querySelectorAll('[data-rsvid]')].indexOf(li);
  if (!rfAddSubmit(form)) return;
  state.rsvAdding = ''; rsvRefresh(); rsvFocus(Math.max(0, at));
});
$('rsvCard').addEventListener('keydown', e => {
  if (e.key === 'Escape' && e.target.closest('[data-rfaddform]')) { e.preventDefault(); e.stopPropagation(); const li = e.target.closest('[data-rsvid]'); rsvAddCancel(li && li.dataset.rsvid); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest('input, select, textarea, button[type="submit"], [data-rfaddform]')) return;
  const L = [...$('rsvCard').querySelectorAll('[data-rsvid]')]; if (!L.length) return;
  const li = e.target.closest('[data-rsvid]'), i = L.indexOf(li), k = e.key.toLowerCase();
  if (k === 'j' || k === 'k') { e.preventDefault(); rsvFocus(i < 0 ? 0 : Math.max(0, Math.min(L.length - 1, i + (k === 'j' ? 1 : -1)))); const f = document.activeElement; if (f && f.scrollIntoView) f.scrollIntoView({ block: 'nearest' }); return; }
  if (!li) return;
  if (/^[1-4]$/.test(e.key)) { const b = li.querySelector(`[data-rsvdo="${+e.key - 1}"]`); if (b) { e.preventDefault(); rsvAnswer(li, +e.key - 1); } return; }
  if (k === 's') { e.preventDefault(); rsvAnswer(li, 'skip'); return; }
  if (e.key === 'Enter' && e.target === li) { e.preventDefault(); rsvAnswer(li, 0); }
});
