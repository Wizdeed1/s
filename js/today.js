// ================================================================ MY WORK: what each person has to do now, at the top of their first page
// Built from what the tool already knows: the month-close steps that are theirs (late ones first), the one-to-ones still to
// hold, objections to answer or fix, agents waiting for approval, forms waiting for a signature, last month's actions to check,
// stale daily data, names to link, accounts waiting, and every hand-off (Edition 2.0, Master Document 3.4): when one person's
// step is done, the next owner's list says so by itself (the incentive file built, the month built, a file rebuilt after the
// review, a supervisor's team finished, someone waiting for access). Nothing new is stored: every line is worked out from records
// the tool keeps. The same list is on the first page (My work) and in the bell; a line leaves it when the tool sees its work done.
function todayHome() { const L = wsOfNow(); return L[0] || ''; }
/** a part of a page that must never stop the page: on an error it is left out (and the error is noted in the console) */
function safeHtml(fn, ...a) { try { return fn(...a) || ''; } catch (e) { try { console.error('[MC] ' + (fn.name || 'part') + ':', e); } catch (x) { /* none */ } return ''; } }
function todayHidden() { const u = Auth.user(); return !!u && lsGet('mc-today-hide:' + u.id) === todayIso(); }
/** the saved workbooks' list (small: name, month, kind, when, who), for the hand-offs of people who are not builders: read again
    at most once a minute; the list is drawn again when it changes */
const MWREP = { list: null, at: 0, busy: false, sig: '' };
function mwRep() {
  if (REP.loaded) return REP.list;
  if (state.db && !MWREP.busy && Date.now() - MWREP.at > 60000) {
    MWREP.busy = true; MWREP.at = Date.now();
    upListNow('rep').then(L => { const sig = L.map(m => m.id + m.at).join(); MWREP.list = L; if (sig !== MWREP.sig) { MWREP.sig = sig; renderToday(); } }).catch(() => { MWREP.list = MWREP.list || []; }).finally(() => { MWREP.busy = false; });
  }
  return MWREP.list || [];
}
const mwIncOf = k => mwRep().filter(m => m && m.k === k && m.kind === 'incentive').sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))[0] || null;
const mwBy = x => (x && x.by ? ` by ${x.by}` : '');
/** [{cls: late|soon|todo|info|done, t, s, go, btn, mark, due, days, hand}] for the person signed in: hand is a hand-off (someone's
    step done that is now this person's), counted in the bell like a deadline */
function todayItems() {
  const r = roleNow(), u = Auth.user() || {}, out = [], k = closeMonthNow(), haveK = !!(state.history[k] || state.finals[k]);
  const add = (cls, t, s, go, btn, mark, o = {}) => out.push({ cls, t, s: s || '', go: go || '', btn: btn || '', mark: mark || '', due: o.due || '', days: o.days, hand: !!o.hand, ...(o.bell ? { bell: true } : {}) });
  if (r === 'agent') { todayAgent(add); return mwSort(out); }
  // the month close: my steps that are late or due in the next two days; my steps done today
  if (wsMonths().length && r !== 'spv') for (const s of calSteps(k)) {
    if (!s.roles.includes(r)) continue;
    if (!s.done && (s.st === 'late' || s.st === 'soon')) add(s.st, `${s.label} · ${ymLabel(k)}`, `${s.st === 'late' ? `${plural(-s.days, 'day')} late` : s.days === 0 ? 'due today' : s.days === 1 ? 'due tomorrow' : `due ${fmtDue(s.due)}`}${s.note ? ' · ' + s.note : ''}`, calCanGo(s.go, true) ? s.go + '@' + k : '', '', s.can && (calMine(s) || canCycle()) && s.id !== 'objections' ? s.id : '', { due: s.due, days: s.days });   // a step done outside the tool: Mark done
    else if (s.done && s.done.at && String(s.done.at).slice(0, 10) === todayIso()) add('done', `${s.label} · ${ymLabel(k)}`, `Done ${fmtWhen(s.done.at)}${s.done.by ? ' by ' + s.done.by : ''}`);
  }
  if (r === 'spv' && u.pid) {
    const team = teamOf(u.pid).filter(p => p.status !== 'Inactive');
    if (haveK && team.length) {
      const st = team.map(p => ({ p, os: oneStatus(p._id, k) })), none = st.filter(x => x.os.st === 'none'), planned = st.filter(x => x.os.st === 'planned');
      const todayL = planned.filter(x => x.os.o && x.os.o.plannedAt === todayIso());
      if (todayL.length) add('todo', `${plural(todayL.length, 'one-to-one')} arranged for today`, todayL.map(x => gname(effP(x.p._id) || x.p) || x.p.name).slice(0, 6).join(', '), 'board@' + k, 'Open', '', { due: todayIso(), days: 0 });
      const due = calDue(k, 'done'), dd = dayDiff(due, todayIso()), fin = !!state.spvDone[`${k}_${u.pid}`], cls = fin ? 'info' : dd < 0 ? 'late' : dd <= 2 ? 'soon' : 'todo';
      const opened = ((state.cycles[k] || {}).sent || {}).ready;   // the senior manager's "One-to-ones are ready": the hand-off that starts them
      if (none.length || planned.length) add(cls, `${plural(none.length + planned.length, 'one-to-one')} to hold for ${ymLabel(k)}`, `${opened ? `Opened ${fmtWhen(opened.at)}${mwBy(opened)} · ` : ''}${none.length} not arranged · ${planned.length} arranged · ${st.length - none.length - planned.length} held · due ${fmtDue(due)}${dd < 0 ? ` (${plural(-dd, 'day')} late)` : ''}`, 'board@' + k, none.length ? 'Arrange' : 'Open', '', { due, days: dd, hand: !!opened && cls === 'todo' });
      const nm = x => gname(effP(x.p._id) || x.p) || x.p.name, acct = x => agentHasAccount(x.p._id);
      // the agents' parts: to review and send back with the final; finals to send; finals waiting for the signature
      const rv = st.filter(x => (x.os.o && replyNew(x.os.o)) || (x.os.fin && replyNew(x.os.fin)));
      if (rv.length) add('todo', `${plural(rv.length, 'agent')} sent their part: review it and send the final`, rv.map(nm).slice(0, 5).join(', '), 'board@' + k, 'Review', '', { hand: true });
      const nofin = st.filter(x => x.os.o && x.os.st === 'held' && acct(x) && !x.os.o.verdict && !replyNew(x.os.o));
      if (nofin.length) add('todo', `${plural(nofin.length, 'one-to-one')} without your final`, `${nofin.map(nm).slice(0, 5).join(', ')} · they sign after you send it`, 'board@' + k, 'Open');
      const unsigned = st.filter(x => x.os.o && x.os.o.verdict && x.os.st !== 'closed' && acct(x) && sigState(x.os.o) !== 'signed');
      if (unsigned.length) add('info', `${plural(unsigned.length, 'final')} waiting for the agent's signature`, unsigned.map(nm).slice(0, 5).join(', '), 'board@' + k, 'See');
      const F = fuStats(u.pid, k); if (F.todo) add('todo', `${plural(F.todo, 'agent')} with last month's actions to check`, 'In each one-to-one: did they do what was agreed?', 'board@' + k, 'Open');
      const rd = teamReady(u.pid, k);
      if (rd.n && !rd.left.length && !state.spvDone[`${k}_${u.pid}`] && !monthLocked(k)) add('todo', 'Every one-to-one is done: finish your team', 'The senior manager is told straight away.', 'finish@' + k, 'Finish');
    }
    const ob = objList({ st: ['open'] }).filter(objIsMine), fx = objList({ st: ['accepted'], fix: 'spv' }).filter(o => objCanFix(o) && objIsMine(o));   // a manager's to-dos: the agents they lead themselves
    const odue = calDue(k, 'objections'), od = dayDiff(odue, todayIso());
    if (ob.length) add(od < 0 ? 'late' : od <= 2 ? 'soon' : 'todo', `${plural(ob.length, 'objection')} to answer`, ob.slice(0, 4).map(o => `${o.name} · ${objLabel(o)}`).join(' | '), ob.length === 1 ? 'obj:' + ob[0].id : 'objcard@' + ob[0].k, 'Answer', '', { due: odue, days: od, hand: true });
    if (fx.length) add('todo', `${plural(fx.length, 'accepted objection')} to correct`, fx.slice(0, 4).map(o => `${o.name} · ${objLabel(o)}`).join(' | '), fx.length === 1 ? 'obj:' + fx[0].id : 'objcard@' + fx[0].k, 'Fix', '', { hand: true });
    const w = waitingList(u.pid); if (w.length) add('todo', `${plural(w.length, 'agent')} waiting for your approval`, w.map(a => a.name).slice(0, 5).join(', '), 'approvals', 'Approve', '', { hand: true });
  }
  if (['senior', 'admin'].includes(r)) {
    const ex = objList({ st: ['escalated'] }), fx = objList({ st: ['accepted'], fix: 'senior' }).filter(objCanFix);
    if (ex.length) add('todo', `${plural(ex.length, 'objection')} sent to you`, ex.slice(0, 4).map(o => `${o.name} · ${objLabel(o)}`).join(' | '), ex.length === 1 ? 'obj:' + ex[0].id : 'ws:cycle@' + ex[0].k, 'Decide', '', { hand: true });
    if (fx.length) add('todo', `${plural(fx.length, 'accepted objection')} on the incentive to correct`, 'Change it on Results, then mark it fixed.', fx.length === 1 ? 'obj:' + fx[0].id : 'ws:cycle@' + fx[0].k, 'Fix', '', { hand: true });
    if (haveK && r === 'senior') {
      const R = spvList(), left = R.filter(s => !state.spvDone[`${k}_${s.pid}`]), dl = (state.cycles[k] || {}).deadline;
      if (left.length && dl && todayIso() > dl) add('late', `${plural(left.length, 'supervisor')} past the one-to-one deadline`, left.map(s => s.name).slice(0, 6).join(', '), 'ws:cycle@' + k, 'Remind', '', { due: dl, days: dayDiff(dl, todayIso()) });
      const fresh = unseenDone(); if (fresh.length) add('info', `${plural(fresh.length, 'supervisor')} finished the team`, fresh.map(d => d.name).slice(0, 5).join(', '), 'ws:cycle@' + k, 'See', '', { hand: true });
      if (!monthLocked(k)) { const ne = liveRows(k).filter(x => x._el && !x._el.ok && !(x._adj && x._adj.elig != null)).length; if (ne) add('info', `${plural(ne, 'agent')} not eligible by the rules · ${ymLabel(k)}`, 'Decide on Results if any should be.', 'ws:results@' + k, 'Results'); }
    }
    // the incentive file the WFM analysts built: the review email is the senior manager's next step; a file built again after the
    // review email is said, so the final carries it (Master Document 3.4, 4.4)
    if (canCycle() && !monthLocked(k)) {
      const inc = mwIncOf(k), sent = (state.cycles[k] || {}).sent || {};
      if (inc && !sent.incReview) add('todo', `Send the incentive data for review · ${ymLabel(k)}`, `The incentive file was built ${fmtWhen(inc.at)}${mwBy(inc)}. Make the review email to the champions; it attaches the file without National IDs.`, 'incmail:review@' + k, 'Make the email', '', { hand: true });
      else if (inc && sent.incReview && !sent.incFinal && String(inc.at || '') > String(sent.incReview.at || '')) add('info', `Incentive file rebuilt after the review email · ${ymLabel(k)}`, `Built again ${fmtWhen(inc.at)}${mwBy(inc)}, after the review email of ${fmtWhen(sent.incReview.at)}. The final incentive data attaches the newest file.`, 'incmail:final@' + k, 'Open', '', { hand: true });
    }
  }
  if (['wfm', 'user', 'admin'].includes(r)) {
    const fx = objList({ st: ['accepted'], fix: 'wfm' }).filter(objCanFix);
    if (fx.length) add('todo', `${plural(fx.length, 'objection')} to fix`, fx.slice(0, 4).map(o => `${o.name} · ${objLabel(o)}`).join(' | '), fx.length === 1 ? 'obj:' + fx[0].id : 'wfm:analytics@' + fx[0].k, 'Fix', '', { hand: true });
    const D = state.fresh.dayagents, age = D ? (Date.now() - new Date(D.at).getTime()) / 86400000 : null;
    if (canDailyTool() && D && age > 1.5) add('todo', 'Build yesterday\'s WFM Daily Review', `The last agents' day kept: ${D.what || ''} (${ago(D.at)}). Building the WFM Daily Review in the Daily run keeps it, and the agents' "this month so far".`, 'wfm:run', 'Daily run');
    if (canDailyMail()) for (const o of dmUnsent().slice(0, 2)) add(dayDiff(todayIso(), o.x.end) <= 1 ? 'todo' : 'info', `${plural(o.left.length, 'daily email')} to send · ${rbDayLabel(o.x)}`, `${o.left.map(rbName).join(', ')} · made by ${o.x.by || 'the WFM analyst'} ${ago(o.x.at)}`, 'dmail:' + o.x.k, 'Daily emails', '', { hand: true });
    const I = state.fresh.inter, ia = I ? (Date.now() - new Date(I.at).getTime()) / 86400000 : null;
    if (canInter() && (!I || ia > 8)) add('info', 'Interactions export', I ? `Last one ${ago(I.at)}: drop this week's on WFM team › Interactions.` : 'None yet: drop the interactions export on WFM team › Interactions.', 'wfm:inter', 'Interactions');
  }
  // the WFM manager: the month built is the deduction email's start (the final email is the close step above, when it is near)
  if (hasRole('wfm') && haveK) {
    const H = state.history[k], ded = (calSteps(k).find(x => x.id === 'deduction') || {});
    const revMade = lsGet('mc-dedstage:' + dedNextKey(k)) === 'final';   // the review email was made (the email opens on Final next)
    // Edition 2.0: once the review email is made, its deadline (the final's own day: after it, the close step above says the final is due)
    if (H && !H.daily && !ded.done && revMade && todayIso() <= ded.due) add('info', `Deduction email: the review deadline is ${fmtDue(ded.due)} · ${ymLabel(k)}`, 'Corrections that come back before it go in stage 2 (Apply and rebuild); the final opens after it.', 'dedrev@' + k, 'Open');
    if (H && !H.daily && !ded.done && !revMade && ded.st === 'open') add('todo', `Deduction email for review ready · ${ymLabel(k)}`, `The month was built ${fmtWhen(H.at)}${mwBy(H)}. Check the period's first days, then make the review email to the champions; the final follows after the review.`, 'dedrev@' + k, 'Open the email', '', { hand: true });
  }
  // vacation cover: what this person has while a colleague is away
  if (['wfm', 'user'].includes(r)) { const cov = coverRoleFor(r); if (cov) { const A = (state.cover && state.cover.away) || {}, who = Object.values(A).filter(x => x && x.role === cov).map(x => x.name || x.byName || '').filter(Boolean); add('info', `${who.length ? who.join(', ') : 'A colleague'} away: you have their pages`, COVER_GETS[cov] ? `${COVER_GETS[cov]}, until they are back.` : 'Until they are back.', 'wfm:cover', 'See'); } }
  if (r === 'admin') {
    const P = waitingRole();
    // Edition 2.0 (4.1, 4.8): each request arrives with the role its "I am …" asked for: one click and a confirm, or Give all
    const G = P.filter(a => giveRoleOf(a));
    for (const a of P.slice(0, 6)) {
      const role = giveRoleOf(a), said = (Auth.KINDS.find(x => x[0] === a.kind) || [, ''])[1];
      if (role) add('todo', `${a.name} asks for access as ${ROLE_NAME[role]}`, `"${said}", when they made their account${role === 'spv' ? (giveSpvPid(a) ? '; their name is a supervisor\'s in the roster' : '; choose who they are in the roster after') : ''}. Another role is in Manage accounts.`, 'give:' + a.id, `Give ${ROLE_NAME[role]}`, '', { hand: true });
      else add('todo', `${a.name}: account waiting for a role`, `${said ? `"${said}": ` : ''}choose their role in Manage accounts.`, 'accounts', 'Choose a role', '', { hand: true });
    }
    if (P.length > 6) add('todo', `${plural(P.length - 6, 'more account')} waiting for a role`, P.slice(6, 11).map(a => a.name).join(', '), 'accounts', 'Accounts', '', { hand: true });
    if (G.length > 1) add('todo', `Give all: ${plural(G.length, 'request')}, each with the role it asked for`, G.slice(0, 5).map(a => `${a.name} (${ROLE_NAME[giveRoleOf(a)]})`).join(', '), 'giveall', 'Review and give all');
    const bad = state.db && typeof state.db.problems === 'function' ? state.db.problems() : [];
    if (bad.length) add('todo', `${plural(bad.length, 'record')} could not be opened`, `${bad.some(b => b.code === 'timeout') ? 'Some files did not answer: if MC Data is in OneDrive or SharePoint, choose Always keep on this device. ' : ''}${bad.some(b => b.code === 'locked') ? 'Some are locked with a key this account does not have. ' : ''}Then press Refresh data.`, 'refresh', 'Refresh data');
    if (state.db && !state.db.local && state.settingsKept === false) add('todo', 'Set up the shared data', 'Settings first (the adherence target and floor, the deduction scope and period, the teams with no Genesys data), then Manage accounts › Team copy for the common folder.', 'settings', 'Settings');
  }
  if (hasRole('admin', 'user')) {
    const kk = monthKey(), I = incKept(kk), Q = state.quality[kk];
    if (I.old) add('todo', 'The incentive file is older than the last correction', `${ymLabel(kk)}: built ${fmtWhen(I.kept.at)}${I.last ? `, last correction ${fmtWhen(I.last)}` : ''}. Build it again before it is sent.`, 'expinc', 'Open');   // caught wherever the analyst is
    else if (I.kept && Q && Q.at && !(Q.unmatched || []).length && String(Q.at) > String(I.kept.at || '')) add('todo', 'The incentive file is older than the quality scores', `${ymLabel(kk)}: built ${fmtWhen(I.kept.at)}; the EVAL was linked or changed ${fmtWhen(Q.at)}${mwBy(Q)}. Build it again so the quality KPIs count.`, 'expinc', 'Build again', '', { hand: true });
  }
  // KPI values missing (agreed on 14 December 2026: the WFM analyst is told, to chase them or type them): the values that come by email
  // for someone (the rules' list) first, then every other KPI with no value, each with who; both count in the bell until typed (bell:
  // a to-do the bell counts like a hand-off, though no one handed it over)
  if (hasRole('admin', 'user')) {
    let G = null; try { G = kpiGapsNow(); } catch (e) { G = null; }
    if (G && G.k && G.mail.length) add('todo', `Values that come by email, not typed yet · ${ymLabel(G.k)}`, G.mail.slice(0, 6).map(([n, L]) => `${n}: ${L.join(', ')}`).join(' | ') + (G.mail.length > 6 ? ` | and ${plural(G.mail.length - 6, 'more person', 'more people')}` : ''), 'kpi@' + G.k, 'Type them', '', { bell: true });
    if (G && G.k && G.miss.size) { const who = new Set([...G.miss.values()].flat());
      add('todo', `KPI values missing for ${plural(who.size, 'person', 'people')} · ${ymLabel(G.k)}`, [...G.miss].map(([kp, L]) => `${kp}: ${L.slice(0, 4).join(', ')}${L.length > 4 ? ` and ${L.length - 4} more` : ''}`).join(' | '), 'kpi@' + G.k, 'KPI results', '', { bell: true }); }
  }
  if (hasRole('admin', 'user') && state.ctx && (state.issues || []).length) add('info', `${plural(state.issues.length, 'name')} to check in this month's exports`, 'Link each unknown name to a person, or add them.', 'step:issues', 'Review');
  if (isBuilder() && state.ctx) {   // the month's decisions, before the build: the checks, and the sure fixes the roster scan found
    let dec = 0, sure = 0; try { ({ dec, sure } = rsvCounts()); } catch (e) { dec = 0; sure = 0; }   // Edition 2.0: one queue, Import › Resolve
    if (sure) add('todo', `${plural(sure, 'sure fix', 'sure fixes')} ready in Resolve`, 'Rows that are not people, duplicates the tool is sure of, IDs found by the Genesys name: Apply sure fixes applies them all, one Undo takes them back.', 'step:import', 'Resolve');
    if (dec) add('todo', `${plural(dec, 'decision')} waiting in Import › Resolve`, 'Each card shows its evidence and its choices: J and K move, 1 to 4 choose, S is Not now.', 'step:import', 'Resolve');
    const H = state.history[monthKey()];
    if (!(H && !H.daily)) { let miss = []; try { miss = mwAttMissing(); } catch (e) { miss = []; }
      if (miss.length) add('todo', `Attendance not in yet: ${plural(miss.length, 'team')}`, `${miss.slice(0, 6).map(g => g.dep + (g.spv ? ` (${g.spv})` : '')).join(', ')}${miss.length > 6 ? '…' : ''}. Make their templates on Import, or drop the filled ones as they come back.`, 'step:import', 'Import'); }
  }
  if (r === 'quality') {
    const qk = haveK ? k : qMonthNow(), Q = state.quality[qk];
    if (!Q && new Date().getDate() <= 5) add('todo', `The EVAL template for ${ymLabel(qk)}`, 'Every agent with their National ID, so each row links by its ID. The Final EVAL is due on the 3rd.', 'qtpl@' + qk, 'Get the template');
    if (Q && (Q.unmatched || []).length) add('todo', `${plural(Q.unmatched.length, 'name')} in the ${ymLabel(qk)} EVAL to link`, 'The tool linked the rest; choose who these are.', 'qnames@' + qk, 'Link');
    if (Q && (Q.check || []).length) add('info', `${plural(Q.check.length, 'link')} to glance at`, 'Linked by the tool; say if one is wrong.', 'qnames@' + qk, 'Check');
    const fx = objList({ st: ['accepted'], fix: 'quality' }).filter(objCanFix);
    if (fx.length) add('todo', `${plural(fx.length, 'objection')} on quality to fix`, fx.slice(0, 4).map(o => `${o.name} · ${objLabel(o)}`).join(' | '), fx.length === 1 ? 'obj:' + fx[0].id : 'ws:quality@' + fx[0].k, 'Fix', '', { hand: true });
  }
  return mwSort(out);
}
/** late first (the latest first), then due soon, then the rest by their day, the hand-offs before plain notes, done last */
function mwSort(L) {
  const rank = { late: 0, soon: 1, todo: 2, info: 3, done: 4 }, dd = x => (x.days == null ? 999 : x.days);
  return L.map((x, i) => ({ x, i })).sort((a, b) => rank[a.x.cls] - rank[b.x.cls] || dd(a.x) - dd(b.x) || (b.x.hand ? 1 : 0) - (a.x.hand ? 1 : 0) || a.i - b.i).map(o => o.x);
}
/** the template teams whose attendance is not in yet for the month being built: none of their people has a day from a sheet */
function mwAttMissing() {
  const G = typeof tplGroups === 'function' ? tplGroups() : [], A = state.attRes && state.attRes.byPerson;
  if (!G.length || !state.ctx) return [];
  const has = p => { const a = A && A.get(p._id); return !!(a && a.filled && (a.srcs || []).some(x => x && !/genesys/i.test(String(x.name || x.file || x)))); };
  return G.filter(g => !g.people.some(has));
}
function todayAgent(add) {
  const M = state.me; if (!M || M.err || !M.months) return;
  const months = Object.keys(M.months).sort(), u = Auth.user() || {};
  if (meFormsReady()) for (const [id, f0] of Object.entries(M.forms || {})) {
    const f = { ...f0, id }, w = meFormWhere(f), sg = meSigState(f), what = `${T(FORM_TITLE[f.kind] || 'Form')} · ${ymLabelT(fkey(f))}`;
    if (sg === 'signed' || w === 'sent') continue;
    if (w === 'sign' || sg === 'changed') add('todo', T('Sign your one-to-one'), `${what} · ${T('Your supervisor sent the final; read it and sign it on screen.')}`, 'sign:' + id, T('Read and sign'), '', { hand: true });
    else add('todo', T('Fill in your one-to-one'), `${what} · ${T('Fill in your part and send it to your supervisor.')}`, 'sign:' + id, T('Fill in'), '', { hand: true });
  }
  const seen = lsGet('mc-objseen:' + u.id) || '';
  const ans = Object.values(M.objs || {}).map(o => ({ o, e: (o.log || []).filter(x => x.role !== 'agent').pop() })).filter(x => x.e && x.e.at > seen);
  ans.sort((a, b) => String(b.e.at).localeCompare(String(a.e.at)));
  if (ans.length === 1) add('info', T('Your objection was answered'), `${objLabelT(ans[0].o)} · ${ans[0].e.by || ''}`, 'meobj@' + ans[0].o.k, T('Open my objections'), '', { hand: true });
  else if (ans.length) add('info', T('{n} of your objections were answered', { n: ans.length }), ans.map(x => objLabelT(x.o)).slice(0, 3).join(' | '), 'meobj@' + ans[0].o.k, T('Open my objections'), '', { hand: true });
  for (const k of months) {
    const w = objWindow(M.months[k], k); if (!w.open || !w.until) continue;
    const d = dayDiff(w.until, todayIso()); if (d >= 0 && d <= 2) add('soon', T('Objections for {m} close {when}', { m: ymLabelT(k), when: d === 0 ? T('today') : d === 1 ? T('tomorrow') : T('in {n} days', { n: d }) }), T('Check your numbers and object if something is not right.'), 'meobj@' + k, T('Open'), '', { due: w.until, days: d });
  }
  const k = months[months.length - 1], rec = k ? M.months[k] : null;
  if (rec && rec.mtd && rec.mtd.fin != null && rec.status !== 'final') add('info', T('This month so far: final {f}', { f: pct1(rec.mtd.fin) }), rec.mtd.weak ? T('weakest: {k}', { k: `${rec.mtd.weak.name} ${rec.mtd.weak.value}` }) : '', 'mtd@' + k, T('Open'));
}
// ---------------------------------------------------------------- the welcome line at the top: the person's name, the date and the time, live
function renderWelcome() {
  const el = $('welcome'); if (!el) return;
  const u = Auth.user(); el.hidden = !u || roleNow() === 'pending';
  if (el.hidden) return;
  const first = firstName(u.name || u.username || '');
  $('welName').textContent = first ? T('Welcome, {first}', { first }) : T('Welcome');
  tickWelcome();
}
function tickWelcome() {
  const el = $('welTime'), w = $('welcome'); if (!el || !w || w.hidden) return;
  const d = new Date(), ar = langNow() === 'ar', wd = Core.weekday(d.getFullYear(), d.getMonth() + 1, d.getDate());
  const date = ar ? `${AR_DAY[wd] || ''} ${d.getDate()} ${AR_MON[d.getMonth()]} ${d.getFullYear()}` : `${{ Sun: 'Sunday', Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday' }[wd] || wd} ${d.getDate()} ${MONTH_LONG[d.getMonth()]} ${d.getFullYear()}`;
  let time = ''; try { time = d.toLocaleTimeString(ar ? 'ar-u-nu-latn' : [], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); } catch (e) { time = d.toTimeString().slice(0, 8); }
  el.textContent = `${date} · ${time}`; el.dateTime = d.toISOString();
}
setInterval(() => { if (!document.hidden) tickWelcome(); }, 1000);
function renderToday() { try { renderTodayNow(); } catch (e) { try { console.error('[MC] Today:', e); } catch (x) { /* none */ } } }
/** what is mine to do, and when (late, soon, to do, for information): the bell's list, never a card on the page */
function todoNow() { try { return todayItems(); } catch (e) { return []; } }
/** the KPI values missing in the month being worked on: the month being built (Review › KPI results), else the month being closed,
    from its rows scored again with today's inputs -> { k, mail: [[name, [KPI names]]] (they come by email), miss: Map(KPI name ->
    [names]) }. A KPI not applicable this month (NA) is not missing */
function kpiGapsNow() {
  const out = { k: '', mail: [], miss: new Map() }, put = (kp, nm) => { if (!out.miss.has(kp)) out.miss.set(kp, []); out.miss.get(kp).push(nm); };
  if (state.ctx && state.kpi && state.kpi.size) {
    out.k = monthKey();
    for (const K of state.kpi.values()) {
      const mail = [];
      for (const x of K.res.rows) { if (x.r != null || x.na) continue; if (x.em) mail.push(x.k.name); else put(x.k.name, K.m.exp); }
      if (mail.length) out.mail.push([K.m.exp, mail]);
    }
    return out;
  }
  const k = closeMonthNow(); if (!k || !state.history[k] || monthLocked(k)) return out;
  out.k = k;
  for (const [pid, r] of rowsByPid(k)) {
    if (!r || !Array.isArray(r.kpi)) continue;
    const p = state.roster.find(x => x._id === pid), nm = p ? gname(effP(pid) || p) || p.name : r.n, mail = [];
    for (const t of r.kpi) { const name = t[0], rk = t[4], band = String(t[5] || ''); if (rk != null || /^N\/A/.test(band)) continue; if (/by email/.test(band)) mail.push(name); else put(name, nm); }
    if (mail.length) out.mail.push([nm, mail]);
  }
  return out;
}
const todoOn = () => { const u = Auth.user(), r = roleNow(); return !!u && r !== 'pending' && (r === 'agent' ? !!(state.me && state.me.months) : state.rosterReady); };
/** the accounts waiting for the admin to give them a role (agents wait for their supervisor instead) */
const waitingRole = () => (state.people || []).filter(a => a.role === 'pending' && !a.disabled && a.kind !== 'agent');
/** the bell: shown to everyone signed in; its number is what is late or due soon and every hand-off (someone's step done that is
    now this person's, including for the admin the accounts waiting for a role: R19), plus the checks waiting for a builder */
function bellSync() {
  const bell = $('bell'), u = Auth.user(); if (!bell) return [];
  bell.hidden = !u || roleNow() === 'pending';
  if (!todoOn()) return [];
  const L = todoNow(), due = L.filter(x => x.cls === 'late' || x.cls === 'soon' || ((x.hand || x.bell) && x.cls !== 'done')).length;   // a hand-off counts like a deadline (Edition 2.0), and so do the KPI values missing
  let checks = 0; if (isBuilder()) try { checks = checkNotes().filter(n => n.sev === 'decide' || n.sev === 'warn').length; } catch (e) { checks = 0; }
  const n = due + checks, b = $('bellN'); if (b) { b.textContent = n; b.hidden = !n; }   // the accounts waiting for a role are a hand-off line (R19)
  const ar = roleNow() === 'agent' && langNow() === 'ar';
  bell.setAttribute('aria-label', ar ? (n ? `الإشعارات: ${n}` : 'الإشعارات') : n ? `Notifications: ${plural(n, 'thing')} to look at` : 'Notifications');
  bell.classList.toggle('late', L.some(x => x.cls === 'late'));
  return L;
}
function renderTodayNow() {
  const el = $('today'); if (el) { el.hidden = true; el.innerHTML = ''; }   // the old Today strip: My work is on the first page now
  const L = bellSync(), u = Auth.user();
  renderMyWork(L);
  if (!$('dNotes').hidden && openId === 'dNotes') renderBellTodo(L);
  // once a day: a reminder of what is late
  const late = L.filter(x => x.cls === 'late');
  if (late.length && u && lsGet('mc-today-toast:' + u.id) !== todayIso()) { lsSet('mc-today-toast:' + u.id, todayIso()); const f = late[0]; setTimeout(() => toast(`${plural(late.length, 'thing')} late: ${f.t}`, f.go ? { label: 'Open', fn: () => todayGo(f.go) } : { label: 'See all', fn: openBell }), 600); }
}
/** the chip on a line: Late (red), Today and the next two days (amber), a later day (blue), Done (green), a hand-off New */
function mwChip(x) {
  if (x.cls === 'late') return ['late', T('Late')];
  if (x.cls === 'soon') return ['soon', x.days === 0 ? T('Today') : x.days === 1 ? T('Tomorrow') : x.days > 1 ? T('In {n} days', { n: x.days }) : T('Soon')];
  if (x.cls === 'done') return ['done', T('Done')];
  if (x.due && x.days != null && x.days > 2) return ['due', fmtDueT(x.due)];
  if (x.hand) return ['new', T('New')];
  return x.cls === 'info' ? ['info', T('For you')] : ['todo', T('To do')];
}
const mwChipHtml = x => { const [c, t] = mwChip(x); return `<span class="mwchip ${c}">${esc(t)}</span>`; };
const mwActs = x => (x.mark || x.go ? `<span class="tacts">${x.mark ? `<button class="btn sm ghost" data-calmark="${esc(x.mark)}" data-on="1" title="Done outside the tool">${esc(T('Mark done'))}</button>` : ''}${x.go ? `<button class="btn sm${x.cls === 'late' || x.hand ? ' primary' : ''}" data-tgo="${esc(x.go)}">${esc(T(x.btn || 'Open'))}</button>` : ''}</span>` : '');
const mwSum = L => { const late = L.filter(x => x.cls === 'late').length, soon = L.filter(x => x.cls === 'soon').length, n = L.filter(x => x.cls !== 'done').length;
  return [n === 1 ? T('1 thing') : T('{n} things', { n }), late ? T('{n} late', { n: late }) : '', soon ? T('{n} due soon', { n: soon }) : ''].filter(Boolean).join(' · '); };
/** My work: the same list as the bell, as the first thing on the person's first page (Edition 2.0, Master Document 4.0) */
function mwEl() {
  let el = $('myWork');
  if (!el) { el = document.createElement('section'); el.className = 'card mywork'; el.id = 'myWork'; el.setAttribute('aria-labelledby', 'h-mywork'); el.hidden = true; }
  return el;
}
function renderMyWork(L) {
  const el = mwEl(), home = todayHome(), u = Auth.user(), v = $('v-' + home);
  if (!u || !home || state.ws !== home || !v || !todoOn() || roleNow() === 'pending') { el.hidden = true; return; }
  // the place: before the Dashboard's body; elsewhere right under the page's title
  if (home === 'dash') { const b = $('dashBody'); if (el.parentNode !== v || el.nextElementSibling !== b) v.insertBefore(el, b); }
  else { const h = v.querySelector(':scope > .viewhead'); if (h) { if (h.nextElementSibling !== el) h.after(el); } else if (v.firstElementChild !== el) v.prepend(el); }
  const ar = roleNow() === 'agent' && langNow() === 'ar'; el.dir = ar ? 'rtl' : 'ltr'; el.lang = ar ? 'ar' : 'en';
  const open = L.filter(x => x.cls !== 'done'), SHOW = 6, all = !!state.mwAll, cut = all ? L : L.slice(0, SHOW), more = L.length - cut.length;
  el.hidden = false;
  el.innerHTML = `<div class="cardhead"><div><h2 id="h-mywork">${esc(T('My work'))}</h2><p class="cap">${esc(open.length ? mwSum(L) : T('Nothing waiting for you.'))}</p></div></div>
    ${L.length ? `<ul class="mwlist">${cut.map(x => `<li class="mw-${x.cls}${x.hand ? ' hand' : ''}">${mwChipHtml(x)}<span class="tli"><b dir="auto">${esc(x.t)}</b>${x.s ? `<small dir="auto">${esc(x.s)}</small>` : ''}</span>${mwActs(x)}</li>`).join('')}</ul>` : ''}
    ${more > 0 || (all && L.length > SHOW) ? `<button type="button" class="linkbtn mwmore" data-mwall aria-expanded="${all}">${esc(all ? T('Show fewer') : T('Show all {n}', { n: L.length }))}</button>` : ''}`;
}
/** the bell's drawer: "To do" first (everyone), then the builders' checks */
function renderBellTodo(L0) {
  const box = $('notesTodo'); if (!box) return;
  const L = L0 || todoNow(), r = roleNow(), ar = r === 'agent' && langNow() === 'ar', b = isBuilder();
  const d = new Date(), dt = ar ? `${AR_DAY[Core.weekday(d.getFullYear(), d.getMonth() + 1, d.getDate())] || ''} ${d.getDate()} ${AR_MON[d.getMonth()]}` : `${Core.weekday(d.getFullYear(), d.getMonth() + 1, d.getDate())} ${d.getDate()} ${MONTH_LONG[d.getMonth()]}`;
  const late = L.filter(x => x.cls === 'late').length, soon = L.filter(x => x.cls === 'soon').length;
  $('dNotes').dir = ar ? 'rtl' : 'ltr'; $('dNotes').lang = ar ? 'ar' : 'en';
  $('h-notes').textContent = ar ? 'الإشعارات' : b ? 'Notifications and checks' : 'Notifications';
  $('notesBody').hidden = !b;
  const sum = !L.length ? (ar ? 'لا شيء مطلوب منك اليوم.' : T('Nothing for you today.')) : [`${L.length === 1 ? T('1 thing') : T('{n} things', { n: L.length })}`, late ? (ar ? `${late} متأخر` : `${late} late`) : '', soon ? (ar ? `${soon} قريب` : `${soon} due soon`) : ''].filter(Boolean).join(' · ');
  if (!b) $('notesSub').textContent = sum;
  box.innerHTML = `<section class="sec todosec" aria-labelledby="h-todo"><h3 id="h-todo">${esc(ar ? 'المطلوب منك' : 'To do')} <span class="tdate">· ${esc(dt)}</span>${L.length ? ` <span class="badge${late || soon ? ' n' : ''}">${L.length}</span>` : ''}</h3>
    ${L.length ? `<ul class="tlist">${L.slice(0, 30).map(x => `<li class="${x.cls}"><span class="tdot" aria-hidden="true"></span><span class="tli"><b dir="auto">${mwChipHtml(x)} ${esc(x.t)}</b>${x.s ? `<small dir="auto">${esc(x.s)}</small>` : ''}</span>${mwActs(x)}</li>`).join('')}</ul>` : `<p class="subtle">${esc(sum)}</p>`}</section>`;
}
function openBell() { openNotes(); renderBellTodo(); }
const scrollTo_ = sel => setTimeout(() => { const el = document.querySelector(sel); if (el) { el.scrollIntoView({ behavior: RM() ? 'auto' : 'smooth', block: 'start' }); if (el.animate && !RM()) el.animate([{ boxShadow: '0 0 0 3px var(--focus)' }, { boxShadow: '0 0 0 0 transparent' }], { duration: 1400 }); } }, 120);
/** the month a line is about, chosen on the page before going there; true when it changed */
function todayMonth(k) {
  if (!k) return false;
  if (roleNow() === 'agent') { const M = state.me; if (!M || !M.months || !M.months[k] || state.meMonth === k) return false; state.meMonth = k; return true; }
  let ch = false;
  if (wsMonths().includes(k) && state.wsMonth !== k) { state.wsMonth = k; ch = true; }
  if (typeof qMonths === 'function' && qMonths().includes(k) && state.qMonth !== k) { state.qMonth = k; ch = true; }
  return ch;
}
function todayGo(go) {
  let g = String(go || ''); const at = g.indexOf('@'), mk = at < 0 ? '' : g.slice(at + 1); if (at >= 0) g = g.slice(0, at);
  const i = g.indexOf(':'), kind = i < 0 ? g : g.slice(0, i), x = i < 0 ? '' : g.slice(i + 1);
  const ch = todayMonth(mk), here = w => { if (state.ws !== w && wsOfNow().includes(w)) setWs(w); else if (ch) renderWs(); };
  if (kind === 'ws') { if (state.ws !== x) setWs(x); else renderWs(); return; }
  if (kind === 'step') { setWs('build'); setStep(x); return; }
  if (kind === 'dmail') { state.wfmTab = 'dmail'; state.dmSel = x; setWs('wfm'); renderWs(); return; }
  if (kind === 'wfm' && x === 'cover') { setWs('wfm'); renderWs(); scrollTo_('#coverNote'); return; }   // who is away, on the WFM team page
  if (kind === 'wfm') { state.wfmTab = x; if (x === 'mail' && mk) { state.mailKind = 'ded'; state.mailStage = 'final'; state.mailStageHold = true; } setWs('wfm'); renderWs(); return; }   // the final deduction email's step: Final
  if (kind === 'obj') { openObj(x); return; }
  if (kind === 'expinc') { setWs('build'); setStep('export'); setTimeout(() => { const b = $('buildInc'); if (b) { b.scrollIntoView({ block: 'center' }); b.focus(); } }, 60); return; }   // Export's Build incentive file
  if (kind === 'cstep') { state.cycTab = 'close'; here('cycle'); if (state.ws === 'cycle') renderWs(); setTimeout(() => uxStepGo(x), 60); return; }   // one step of the month close, opened
  if (kind === 'finalize') { here('results'); setTimeout(() => { const b = document.querySelector('#v-results [data-finalize], [data-finalize]'); if (b) { b.scrollIntoView({ block: 'center' }); b.focus(); } }, 60); return; }
  if (kind === 'objcard') { state.teamTab = 'obj'; here('team'); renderWs(); scrollTo_('#objCard'); return; }
  if (kind === 'board') { state.teamTab = 'one'; here('team'); renderWs(); scrollTo_('#teamBody .board'); return; }
  if (kind === 'approvals') { state.teamTab = 'wait'; here('team'); renderWs(); scrollTo_('#teamBody .approvals'); return; }
  if (kind === 'finish') { here('team'); setTimeout(() => { const b = document.querySelector('#teamBar [data-spvdone]'); if (b) { b.focus(); b.scrollIntoView({ block: 'center' }); } }, 60); return; }
  if (kind === 'cal') { state.calDaysOpen = true; here('cycle'); if (state.ws === 'cycle') renderWs(); scrollTo_('#cycleBody .caldays'); return; }   // the month close's due days
  if (kind === 'qnames') { here('quality'); scrollTo_('#qualityBody .qnames'); return; }
  if (kind === 'accounts') { Auth.openAccounts(); return; }
  if (kind === 'kpi') { setWs('build'); setStep('review'); setTab('kpi', false); return; }   // Review › KPI results: values typed by hand, the month's figures
  if (kind === 'give') { giveAsk([x]); return; }   // one request, its role chosen (Edition 2.0)
  if (kind === 'giveall') { giveAsk(waitingRole().filter(a => giveRoleOf(a)).map(a => a.id)); return; }
  if (kind === 'sign') { openSign(x); return; }
  if (kind === 'meobj') { const u = Auth.user(); if (u) lsSet('mc-objseen:' + u.id, new Date().toISOString()); if (ch) renderWs(); else renderToday(); scrollTo_('#meObj'); return; }
  if (kind === 'mtd') { if (ch) renderWs(); scrollTo_('#meMtd'); return; }
  if (kind === 'incmail') { if (ch && state.ws === 'cycle') renderWs(); openIncMail(x || 'review'); return; }   // the incentive email, on its stage
  if (kind === 'dedrev') { state.wfmTab = 'mail'; state.mailKind = 'ded'; state.mailStage = 'review'; state.mailStageHold = true; setWs('wfm'); renderWs(); return; }   // the deduction email for review
  if (kind === 'rosterfix') { openRosterFix(); return; }
  if (kind === 'settings') { openDrawer('dSettings'); return; }
  if (kind === 'refresh') { refreshData(); return; }
  if (kind === 'qtpl') { here('quality'); setTimeout(() => uxStepGo('qs-tpl'), 60); return; }   // the EVAL template, step 1
}
document.addEventListener('click', e => {
  const t = e.target; if (!t.closest) return;
  const g = t.closest('[data-tgo]'); if (g) { if (g.closest('#dNotes')) closeDrawer(); todayGo(g.dataset.tgo); return; }
  if (t.closest('[data-mwall]')) { state.mwAll = !state.mwAll; renderToday(); const m = $('myWork'), b2 = m && m.querySelector('[data-mwall]'); if (b2) b2.focus(); return; }
  const h = t.closest('[data-today]'); if (h) { const u = Auth.user(); if (u) lsSet('mc-today-hide:' + u.id, h.dataset.today === 'hide' ? todayIso() : ''); renderToday(); }
});
$('bell').addEventListener('click', () => setTimeout(() => renderBellTodo(), 0));   // openNotes (ui3.js) opens the drawer; the list goes in once it is open

// ---------------------------------------------------------------- Edition 2.0 (4.1, 4.8): access requests routed by "I am …"
// The "I am …" a new person chose when they made their account (Auth.KINDS, kept on the account as before) is the role their
// request asks for: the admin gives it from My work with one confirm, or reviews the list and gives them all. In the WFM team means
// a WFM analyst; the WFM manager, and anyone who chose "someone else", are chosen in Manage accounts. A supervisor whose name is a
// supervisor's in the roster is linked to it. Each role is given by Auth.setAccess, as Manage accounts gives it: the same accounts,
// keys and grants, in the same records.
const GIVE_ROLE = { spv: 'spv', quality: 'quality', wfm: 'user', senior: 'senior' };
const giveRoleOf = a => (a && GIVE_ROLE[a.kind]) || '';
function giveSpvPid(a) { const n = normName((a && a.name) || ''); const x = n ? spvList().find(s => normName(s.name) === n) : null; return x ? x.pid : ''; }
let giveIds = [];
function giveAsk(ids) {
  if (!hasRole('admin')) { toast('Only an admin gives roles.'); return; }
  const L = ids.map(id => (state.people || []).find(a => a.id === id)).filter(a => a && a.role === 'pending' && giveRoleOf(a));
  if (!L.length) { Auth.openAccounts(); return; }
  giveIds = L.map(a => a.id);
  $('h-give').textContent = L.length === 1 ? `Give ${L[0].name} access as ${ROLE_NAME[giveRoleOf(L[0])]}?` : `Give ${plural(L.length, 'person', 'people')} the role each asked for?`;
  $('giveBody').innerHTML = `<ul class="bawhat">${L.map(a => `<li><b dir="auto">${esc(a.name)}</b> · ${esc(ROLE_NAME[giveRoleOf(a)])}${giveRoleOf(a) === 'spv' ? (giveSpvPid(a) ? ', linked to their name in the roster' : ', then choose who they are in the roster') : ''}</li>`).join('')}</ul>
    <p class="hint">Each one sees their pages after signing in once more. Another role, or someone to leave waiting, is in Manage accounts.</p>`;
  $('giveGo').textContent = L.length === 1 ? `Give ${ROLE_NAME[giveRoleOf(L[0])]}` : `Give all ${L.length}`;
  openDlg('dGive');
}
$('giveCancel').addEventListener('click', () => closeDlg());
$('giveGo').addEventListener('click', async () => {
  closeDlg(false); const done = [], left = [];
  for (const id of giveIds) {
    const a = (state.people || []).find(x => x.id === id), role = giveRoleOf(a); if (!a || !role) continue;
    let ok = false; try { ok = await Auth.setAccess(id, role, role === 'spv' ? giveSpvPid(a) : ''); } catch (e) { ok = false; }
    (ok ? done : left).push(`${a.name} (${ROLE_NAME[role]})`);
  }
  giveIds = [];
  try { await Auth.people(); } catch (e) { /* the list is read again on its own */ }
  toast(`${done.length ? `Given: ${done.join(', ')}.` : ''}${left.length ? ` Not given: ${left.join(', ')}: open Manage accounts.` : ''}`.trim() || 'Nothing to give.', left.length ? { label: 'Manage accounts', fn: () => Auth.openAccounts() } : null, 9000);
  if (typeof loadPeople === 'function') loadPeople();
  renderToday();
});
