// ---------------------------------------------------------------- the Month page (Edition 2.0, Master Document 3.1, 4.4)
// The month close as lanes, one per role, in the order the month is done: the WFM analysts (the month built), the quality team (the
// Final EVAL), the senior manager, the supervisors (objections, one-to-ones), the WFM manager (the deduction email). The lane of
// the person looking is open; the others are folded and read-only. Each step shows its due day, whether it is done (when, by whom)
// or late, as the month calendar has it.
// The senior manager closes the month here in five stages, each one action over steps that were done in three places:
//   A Review   the incentive data for review to the champions (the email made from the analysts' incentive file)
//   B Open     the results on the agents' pages, the one-to-ones deadline (filled from the calendar's day 9) and the "One-to-ones
//              are ready" email, in one action after one dialog
//   C Follow   the supervisors' board, the objections sent to the senior manager (decided in place), Remind the late ones
//   D Approve  the results for review to the VP, the decisions before Finalize, Finalize (its dialog says what locks)
//   E Close    the final result form, the final incentive data and the workbook for higher management, in one download
// Every action is the one Supervisors › Month close runs (the same emails, records and ticks: cycle/<month>, steps/<month>,
// final/<month>); the page only reads config/calendar, steps/<month>, cycle/<month>, spvdone and cyclelog. Nothing new is stored.
Object.assign(state, { monOpen: {} });   // lanes opened or folded by hand, this session
const MON_LANES = [   // [lane, title, the calendar's steps, the roles whose lane it is]
  ['user', 'WFM analysts', ['built'], ['user']],
  ['quality', 'Quality team', ['eval'], ['quality']],
  ['senior', 'Senior manager', ['shared', 'ready', 'review', 'final', 'finalmail'], ['senior', 'admin']],
  ['spv', 'Supervisors', ['objections', 'done'], ['spv']],
  ['wfm', 'WFM manager', ['deduction'], ['wfm']],
];
const monLaneMine = L => L[3].some(r => rolesNow().includes(r));
/** the senior manager's two steps with no calendar day: the incentive data for review and the final incentive data */
function monIncSteps(k) {
  const sent = ((state.cycles[k] || {}).sent) || {}, past = k < closeMonthNow(), I = incKept(k), none = REP.loaded && !I.kept;   // the saved workbooks are listed on the WFM team's pages only
  const st = (x, wait) => (sent[x] ? 'done' : past ? 'past' : wait ? 'wait' : 'open');
  return {
    incReview: { id: 'incReview', label: 'Incentive data for review to the champions', st: st('incReview', none), done: sent.incReview || null, note: sent.incReview ? '' : I.kept ? `the incentive file built ${fmtWhen(I.kept.at)}` : none ? 'when the WFM analysts build the incentive file' : 'as soon as the incentive file is built' },
    incFinal: { id: 'incFinal', label: 'Final incentive data to the champions', st: st('incFinal'), done: sent.incFinal || null, note: sent.incFinal ? '' : 'with the close' },
  };
}
const MON_CHIP = { done: ['good', 'Done'], late: ['bad', 'Late'], soon: ['warn', ''], open: ['info', ''], past: ['', 'Not recorded'], wait: ['', 'Waiting'] };
function monStepHtml(s) {
  const [cls, word] = MON_CHIP[s.st] || ['', ''];
  const when = s.st === 'soon' || s.st === 'open' ? (s.days === 0 ? 'Today' : s.days === 1 ? 'Tomorrow' : s.days != null ? `In ${s.days} days` : 'Open') : word;
  const by = s.done ? `${s.done.why ? s.done.why : `${s.done.how ? s.done.how + ' ' : ''}${s.done.at ? fmtWhen(s.done.at) : ''}`}${s.done.by ? ` by ${s.done.by}` : ''}` : s.note || '';
  return `<li class="monstep st-${s.st}" data-step="${esc(s.id)}"><span class="mwchip ${cls}">${esc(when)}</span><span class="tli"><b>${esc(s.label)}</b><small>${s.due ? `Due ${esc(fmtDue(s.due))}` : 'No day of its own'}${by ? ` · ${esc(by)}` : ''}</small></span></li>`;
}
/** the senior manager's stages A to E: each with its steps, where it stands, and its one action (for whoever may act) */
function monStages(k) {
  let CS = {}; try { CS = Object.fromEntries(calSteps(k).map(x => [x.id, x])); } catch (e) { CS = {}; }
  const X = monIncSteps(k), C = cycleOf(k), R = cycleRows(k), notYet = R.filter(r => !r.done), can = canCycle(), locked = monthLocked(k);
  const at = id => CS[id] || X[id];
  const dl = C.deadline || calDue(k, 'done'), inc = incRows(k), noEl = inc.filter(x => x.pid && x.el && !x.el.ok).length;
  const L = [
    { id: 'A', name: 'Review', steps: ['incReview'], acts: can ? `<button type="button" class="btn sm primary" data-mon="A"${X.incReview.st === 'wait' ? ' disabled' : ''}>Make the review email</button>` : '',
      cap: 'The incentive file the WFM analysts built, attached without National IDs, to the champions with the review deadline. Recorded when the draft is downloaded.' },
    { id: 'B', name: 'Open', steps: ['shared', 'ready'], acts: can ? `<label class="wsfield"><span>One-to-ones due</span><input type="date" class="cell" data-mondl value="${esc(dl)}" aria-label="Deadline for the one-to-ones"></label><button type="button" class="btn sm primary" data-mon="B">Open the one-to-ones</button>` : '',
      cap: 'Each agent sees their own month on their own page, the supervisors count down to the deadline (filled from the calendar), and the "One-to-ones are ready" draft is made, in one action.' },
    { id: 'C', name: 'Follow', steps: ['objections', 'done'], acts: can ? `<button type="button" class="btn sm" data-mon="C"${notYet.length ? '' : ' disabled'}>Remind the late ones</button>` : '',
      cap: `${R.filter(r => r.done).length} of ${R.length} supervisors finished their team${notYet.length ? `; not yet: ${notYet.map(r => r.name).join(', ')}` : ''}. Objections sent to you are decided here.`,
      body: `${safeHtml(spvDoneHtml, k)}${safeHtml(objSeniorHtml, k)}` },
    { id: 'D', name: 'Approve', steps: ['review', 'final'], acts: can ? `<button type="button" class="btn sm" data-mon="D1">Send for VP review</button><button type="button" class="btn sm${locked ? '' : ' primary'}" data-mon="D2"${locked || !isSenior() ? ' disabled' : ''}>Finalize</button><button type="button" class="btn sm ghost" data-mon="res">Open Results</button>` : '',
      cap: `${noEl ? `${plural(noEl, 'person', 'people')} on the incentive list ${noEl === 1 ? 'is' : 'are'} not eligible by the rules: decide otherwise on Results where needed (each change is logged), then ` : 'The decisions before Finalize are on Results (each one logged); then '}Finalize: the month locks for everyone else and the agents see the final numbers.` },
    { id: 'E', name: 'Close', steps: ['finalmail', 'incFinal'], acts: can ? `<button type="button" class="btn sm primary" data-mon="E"${locked ? '' : ' disabled'}>Make the final emails</button>` : '',
      cap: `The final result form (the approval form: everyone on the incentive list with their final % and earned SR), the final incentive data and the workbook for higher management (its 15 sheets, with the approval form), in one download.${locked ? '' : ' Finalize the month first.'}` },
  ];
  let next = '';
  for (const S of L) {
    const steps = S.steps.map(at).filter(Boolean);
    S.list = steps; S.done = steps.length && steps.every(s => s.st === 'done' || s.st === 'past'); S.late = steps.some(s => s.st === 'late');
    if (!S.done && !next) next = S.id;
  }
  for (const S of L) S.st = S.done ? 'done' : S.id === next ? 'next' : S.late ? 'late' : 'later';
  return L;
}
function monStagesHtml(k) {
  const L = monStages(k);
  return `<ol class="monstages">${L.map(S => `<li class="monstage st-${S.st}" data-stage="${S.id}"${S.st === 'next' ? ' aria-current="step"' : ''}>
    <div class="msh"><span class="msl" aria-hidden="true">${S.id}</span><div class="mst"><h3>${S.id} · ${esc(S.name)}</h3><p class="cap">${esc(S.cap)}</p></div><span class="mwchip ${S.st === 'done' ? 'good' : S.st === 'late' ? 'bad' : S.st === 'next' ? 'warn' : ''}">${S.st === 'done' ? 'Done' : S.st === 'late' ? 'Late' : S.st === 'next' ? 'Next' : 'Later'}</span></div>
    <ul class="monsteps">${S.list.map(monStepHtml).join('')}</ul>
    ${S.acts ? `<div class="msacts">${S.acts}</div>` : ''}${S.body && S.st !== 'done' ? `<div class="msbody">${S.body}</div>` : ''}</li>`).join('')}</ol>`;
}
function renderMonth() {
  const k = wsMonthNow(), bar = $('monBar'), body = $('monBody'); if (!bar || !body) return;
  bar.innerHTML = `${monthSelHtml(k, 'data-wsmonth')}${canCycle() ? '<div class="wsacts"><button class="btn sm ghost" data-mon="cal">Due days…</button></div>' : ''}`;
  if (!k && stillReading()) { body.innerHTML = emptyCard('Reading the shared data…', 'The month appears here in a moment.'); return; }
  if (!k) { body.innerHTML = emptyCard('No months yet', 'The month appears here as soon as the WFM team starts building it.'); return; }
  let CS = {}; try { CS = Object.fromEntries(calSteps(k).map(x => [x.id, x])); } catch (e) { CS = {}; }
  const X = monIncSteps(k);
  const lane = L => {
    const [id, title, ids] = L, mine = monLaneMine(L), open = state.monOpen[id] != null ? state.monOpen[id] : mine;
    const steps = [...(id === 'senior' ? [X.incReview] : []), ...ids.map(x => CS[x]).filter(Boolean), ...(id === 'senior' ? [X.incFinal] : [])];
    const n = steps.filter(s => s.st === 'done').length, late = steps.filter(s => s.st === 'late').length;
    const inner = id === 'senior' && canCycle() ? monStagesHtml(k) : `<ul class="monsteps">${steps.map(monStepHtml).join('')}</ul>`;
    return `<details class="card monlane${mine ? ' mine' : ''}" data-lane="${id}"${open ? ' open' : ''}><summary><span class="mlt">${esc(title)}${mine ? ' <span class="pill info">Your lane</span>' : ''}</span><span class="mlc">${n} of ${steps.length} done${late ? ` · <span class="bad">${late} late</span>` : ''}</span></summary><div class="mlb">${inner}${mine ? '' : '<p class="hint">Read-only: this lane is another role\'s.</p>'}</div></details>`;
  };
  const mine = MON_LANES.filter(monLaneMine), rest = MON_LANES.filter(L => !monLaneMine(L));
  body.innerHTML = `${statusBanner(k)}<div class="mongrid"><div class="monmain">${mine.map(lane).join('') || emptyCard('No lane of yours', 'Your steps are on your own page; the month\'s lanes are below.')}</div><aside class="monside" aria-label="The other roles' lanes">${rest.map(lane).join('')}</aside></div>`;
  reveal(body);
}
/** stage A and E: the incentive email made on its own page (Supervisors › Incentive email), so it can be checked there */
async function monIncDraft(k, stage) {
  state.wsMonth = k; state.mailStage = stage; state.cycTab = 'mail';
  if (state.ws !== 'cycle') setWs('cycle'); else renderWs();
  for (let i = 0; i < 150 && (INCS.busy || INCS.k !== k); i++) await new Promise(r => setTimeout(r, 100));   // the saved incentive file is read
  return emlNow();
}
/** stage E: the final result form, the final incentive data and the workbook for higher management (6.3), in one download */
async function monCloseDrafts(k) {
  if (SAVESET) return; const set = SAVESET = [];
  let mw = '';
  try { await mail4('final'); await monIncDraft(k, 'final'); mw = mciBlocker(k); if (!mw && !(await buildMci(k, { quiet: true }))) mw = state.mciErr || 'not saved'; } finally { SAVESET = null; }
  if (!set.length) return;
  const zn = `${ymLabel(k)} - the final emails.zip`, files = await Promise.all(set.map(async x => ({ name: x.name, data: new Uint8Array(await x.blob.arrayBuffer()) })));
  const c = await saveRaw(zn, new Blob([await Core.writeZip(files)], { type: 'application/zip' }));
  toast(c === 'ok' ? `Saved ${zn}: ${files.map(f => f.name).join(', ')}. Open each email for a ready-to-send Outlook draft. Nothing was sent.${mw ? ` The workbook for higher management was not built: ${mw}.` : ''}` : saveMsg(c, zn), null, 12000);
}
/** stage B, after its dialog: the deadline, the agents' pages, the "One-to-ones are ready" draft */
let monOpenK = '', monOpenDl = '';
function monAskOpen(btn) {
  const k = wsMonthNow(), inp = $('monBody').querySelector('[data-mondl]'), dl = inp && inp.value;
  if (!dl) { toast('Set the deadline for the one-to-ones first.'); if (inp) inp.focus(); return; }
  monOpenK = k; monOpenDl = dl;
  $('monOpenBody').innerHTML = `<p>For <b>${esc(ymLabel(k))}</b>, one after the other:</p><ul class="bawhat"><li>Each agent with an account sees their own month on their own page (only theirs), and can object.</li><li>The supervisors count down to <b>${esc(Forms.fmtDate(dl))}</b>.</li><li>The "One-to-ones are ready" email to every supervisor is made as an Outlook draft.</li></ul><p class="hint">Nothing is sent: you send the draft from Outlook.</p>`;
  openDlg('dMonOpen', btn);
}
$('monOpenCancel').addEventListener('click', () => closeDlg());
$('monOpenGo').addEventListener('click', async () => {
  closeDlg(false, false); const k = monOpenK, dl = monOpenDl; if (!k || !canCycle()) return;
  if ((cycleOf(k).deadline || '') !== dl) await cycleUpdate(k, c => { c.deadline = dl; }, `Set the one-to-one deadline to ${Forms.fmtDate(dl)}`, { hist: true });
  if (!cycleOf(k).deadline) { toast('The deadline could not be kept: open the shared data first.'); return; }
  const n = await publishMonthToAgents(k).catch(() => 0); if (n) logCycle(k, `Updated ${plural(n, 'agent')}'s own pages`);
  state.wsMonth = k; await mail4('ready');
  toast(`${ymLabel(k)} is open: ${n ? `${plural(n, 'agent')} see their month` : 'no agent has an account yet'}; the supervisors count down to ${Forms.fmtDate(dl)}; the ready email is a draft.`, null, 9000);
  if (state.ws === 'month') renderMonth();
});
$('monBody').addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details[data-lane]')) state.monOpen[d.dataset.lane] = d.open; }, true);
$('monBody').addEventListener('click', e => {
  const tm = e.target.closest('[data-cyc="team"]'); if (tm) { state.wsSpv = tm.dataset.spv; setWs('team'); return; }
  const b = e.target.closest('[data-mon]'); if (!b || b.disabled) return;
  const k = wsMonthNow(), a = b.dataset.mon; if (!k) return;
  if (!['res'].includes(a) && !canCycle()) { toast('The senior manager closes the month.'); return; }
  if (a === 'A') monIncDraft(k, 'review');
  else if (a === 'B') monAskOpen(b);
  else if (a === 'C') mail4('warn');
  else if (a === 'D1') mail4('review');
  else if (a === 'D2') askFinalize(k, b);
  else if (a === 'res') setWs('results');
  else if (a === 'E') monCloseDrafts(k);
});
$('monBar').addEventListener('click', e => { if (e.target.closest('[data-mon="cal"]')) { state.cycTab = 'close'; setWs('cycle'); requestAnimationFrame(() => { const c = document.querySelector('#cycleBody [data-det="caldays"]'); if (c) { c.open = true; state.calDaysOpen = true; c.scrollIntoView({ block: 'start' }); } }); } });
