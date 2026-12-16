// ================================================================ CORRECTIONS AFTER THE REVIEW, FROM THE SUPERVISORS (16 December 2026)
// Team page, for a supervisor or a manager over supervisors. Once the WFM team has made the deduction email for review (its review
// version is kept with the shared data: snaps/ded-<month>), whoever has people on it writes their corrections here, instead of
// emailing them to the WFM team. Typed lines only: no file, no sheet, nothing dropped. The WFM team's reader reads them (UpdParse)
// and each day shows now → new before anything changes. Apply makes them corrections after the review, as the WFM team's box makes
// them (marked as an update, with who made them): the month's attendance corrections (att/<k>/edits), or the deduction's own for a
// final month's days (dedfix/<k>/edits). So the final email and its list of what changed, its workbook and the WFM team's box have
// them at once. Only the days of the review's period, and only the people under them. The box closes once the final deduction
// email is made (the month close's step, ticked by the tool or by hand).
// With the mouse on the box's writing part for 1.5 seconds, or the keyboard in its text box for as long, a note says how to write
// a correction (Escape puts it away); a screen reader hears the same words with the text box.
Object.assign(state, { spvUpdText: '', spvUpdRes: null, spvUpdPick: {}, spvUpdOn: {}, spvUpdNote: '', spvUpdSame: false, spvUpdDoneOpen: false, spvUpdK: '' });
/** a supervisor or a manager linked to their name, who may apply (a preview only reads) */
const spvUpdCan = () => roleNow() === 'spv' && !!(Auth.user() || {}).pid && !viewing();
let spvSnapsOn = false;
/** the review versions, live on a supervisor's page (the other pages read them once: loadSnaps) */
function spvWatchSnaps() {
  if (spvSnapsOn || !state.db) return; spvSnapsOn = true;
  const take = sn => { const o = {}; sn.docs.forEach(d => { o[d.id] = d.data(); }); state.snaps = { ...(state.snaps || {}), ...o }; if (state.ws === 'team') renderSpvUpd(); };
  try {
    const c = state.db.collection('snaps');
    if (typeof c.onSnapshot === 'function') c.onSnapshot(take, () => { spvSnapsOn = false; }); else c.get().then(take, () => { spvSnapsOn = false; });
  } catch (e) { spvSnapsOn = false; }
}
/** the deduction month whose review is out: the newest month with a review version kept, from the one whose period ended last on
    (an older review's corrections are over) */
function spvRevK() {
  const L = dedMonths(), S = state.snaps || {}; if (!L.length) return '';
  const today = todayIso(), ended = L.filter(k => dedDayKey(dedPeriod(+k.slice(0, 4), +k.slice(5)).last) < today), cur = ended.length ? ended[ended.length - 1] : '';
  const rev = L.filter(k => k >= cur && S['ded-' + k]);
  return rev.length ? rev[rev.length - 1] : '';
}
/** the final deduction email of a period is made: its step of the month close is done */
const spvFinalDone = P => !!((((state.calMarks || {})[P.closeK] || {}).marks || {}).deduction);
let spvRevMemo = { key: '', v: null };
/** who is on a month's review: the National IDs and the names in its deduction and its absences, and when it was made */
function spvRevWho(k) {
  const s = (state.snaps || {})['ded-' + k]; if (!s) return null;
  const key = `${k}|${s.at || ''}|${String(s.data || '').length}`; if (spvRevMemo.key === key) return spvRevMemo.v;
  let d = null; try { d = typeof s.data === 'string' ? JSON.parse(s.data) : s.data; } catch (e) { d = null; }
  const ids = new Set(), names = new Set();
  for (const x of [...((d && d.ded) || []), ...((d && d.abs) || [])]) {
    if (!x) continue; const id = Core.cleanId(x.id); if (id) ids.add(id); if (normSpace(x.name)) names.add(normName(x.name));
  }
  spvRevMemo = { key, v: { ids, names, at: s.at || '' } }; return spvRevMemo.v;
}
/** the box's month and period, the people under the signed-in supervisor (mine) and those of them on the review (on); null: no box */
function spvUpdCtx() {
  if (roleNow() !== 'spv') return null;
  const u = Auth.user() || {}; if (!u.pid) return null;
  spvWatchSnaps();
  const k = spvRevK(); if (!k) return null;
  const P = dedPeriod(+k.slice(0, 4), +k.slice(5)); if (spvFinalDone(P)) return null;
  const W = spvRevWho(k), team = myTeam(); if (!W || !team.length) return null;
  const on = team.filter(p => { const id = Core.cleanId((effP(p._id) || p).nid); return (id && W.ids.has(id)) || W.names.has(normName(p.name)) || (!!normSpace(p.sys) && W.names.has(normName(p.sys))); });
  if (!on.length) return null;
  for (const s of P.segs) { if (monthLocked(s.k)) watchDedFix(s.k); else watchAttEdits(s.k); }   // what was applied, live
  watchDedNext();   // the month's first days, as the WFM team dropped them
  return { k, P, W, on, mine: new Set(team.map(p => p._id)) };
}
/** the reader's context: the month the period is named after, the supervisor's people only, a day with no month in the period */
function spvParseCtx(C) {
  const P = C.P, dayMonth = n => (n <= P.head.to || !P.tail || n < P.tail.from ? { y: P.head.y, m: P.head.m } : { y: P.tail.y, m: P.tail.m });
  return { y: P.y, m: P.m, people: updPeople(C.k).filter(x => C.mine.has(x.pid)), dayMonth };
}
const spvInP = (P, k, day) => P.segs.some(s => s.k === k && day >= s.from && day <= s.to);
/** a day of the period as the deduction counts it now (undefined: the tool has no days for the person that month) */
function spvNow(pid, k, day, P) {
  if (k === P.head.k && day <= P.head.n) {   // the month's first days, dropped on the WFM team's email page, with their correction
    const D = dnDoc(k), v = D && D.att && D.att[pid] ? D.att[pid][day - 1] : null;
    if (v != null) { const E = attEditsOf(k), e = E && E.get(pid) && E.get(pid).days ? E.get(pid).days[day] : null; return e ? editedDay(v, e) : v; }
  }
  const ND = Core.daysIn(+k.slice(0, 4), +k.slice(5)), r = monthData(k) ? rowOf(pid, k) : null; if (!r) return undefined;
  const v = daysOfRow(r, ND)[day - 1] ?? null; if (!monthLocked(k)) return v;   // a draft month's row has its corrections
  const F = dedFixOf(k), e = F && F.get(pid) && F.get(pid).days ? F.get(pid).days[day] : null; return e ? editedDay(v, e) : v;   // final: as frozen, with the deduction's own
}
/** every change with its state: on (ticked), and why one is not (not their person, not in the period, already so, OFF in a range) */
function spvRowsOf(R, C) {
  return R.groups.map((g, gi) => {
    const exact = gi in state.spvUpdPick ? '' : updExact(g), p0 = state.spvUpdPick[gi] || g.pid || exact || '', pid = p0 && C.mine.has(p0) ? p0 : '';
    return { g, gi, pid, exact: pid && pid === exact ? exact : '', rows: g.changes.map((c, ci) => {
      const k = c.date.slice(0, 7), day = +c.date.slice(8), inP = spvInP(C.P, k, day), fix = inP && monthLocked(k), now = pid ? spvNow(pid, k, day, C.P) : undefined;
      const E = pid && inP ? (fix ? dedFixOf(k) : attEditsOf(k)) : null, had = E && E.get(pid) && E.get(pid).days ? E.get(pid).days[day] : null, isX = c.exc != null;
      const same = inP && (isX ? !!(had && had.x && had.exc === c.exc) : !c.clear && now !== undefined && now === c.v), offDay = inP && (isX ? now === 'OFF' : c.wide && (now === 'OFF' || now === null));
      const key = `${gi}:${ci}`, can = !!pid && inP, def = can && !same && !offDay;
      return { c, key, k, day, now, out: !inP, fix, same, offDay, can, on: can && (key in state.spvUpdOn ? state.spvUpdOn[key] : def) };
    }) };
  });
}
// ---------------------------------------------------------------- the box
const spvDayL = x => `${x.d} ${MON[x.m - 1]}`;
/** how to write a correction, with the period's own days */
function spvUpdHowHtml(P) {
  const D = P.days, at = i => D[Math.max(0, Math.min(D.length - 1, i))], a = at(1), z = at(D.length - 3), y = at(D.length - 4), x = at(D.length - 5);
  const r0 = D.findIndex((v, i) => i >= 3 && D[i + 2] && D[i + 2].m === v.m), r = r0 >= 0 ? [D[r0], D[r0 + 2]] : [a, a];
  const ex = [[`set Nawaf as absent on ${spvDayL(a)}`, ''], [`Sara K. SL ${r[0].d}-${r[1].d} ${MON[r[1].m - 1]}`, 'a leave over days'], [`Omar late 20 min on ${spvDayL(x)}`, 'late minutes'],
    [`Nawaf PC loading 5 min on ${spvDayL(z)}`, 'an exception: its minutes come off the deduction'], [`Nawaf excuse 4:00 PM - 4:30 PM on ${spvDayL(y)}`, 'an exception for a time'], [`clear Nawaf ${spvDayL(a)}`, 'takes a correction back']];
  // the blocks apart (a space between them), so the words never run together where they are read as one text (a screen reader)
  return `<p><b>How to write a correction</b></p>
    <p>One a line: the name, what the day becomes, and the day.</p>
    <ul class="spvhow">${ex.map(([c, w]) => `<li><code>${esc(c)}</code>${w ? ` <span>${esc(w)}</span>` : ''}</li>`).join('\n')}</ul>
    <p>A day becomes Attend, Absent, OFF, AL, SL, another leave (Unpaid, Exam, Marriage, Maternity, Compassionate), late minutes, or an exception (an excuse, PC loading, a system, network or login issue, a meeting, training). An exception with no minutes or time excuses the whole day.</p>
    <p>Days from ${esc(P.label)} only, like ${esc(spvDayL(a))}, ${esc(`${r[0].d}-${r[1].d} ${MON[r[1].m - 1]}`)} or ${esc(`${r[0].d}, ${r[0].d + 1} and ${r[1].d} ${MON[r[1].m - 1]}`)}. Your own people only: a first and a family name is surest.</p>
    <p><b>Read</b> shows each day, now → new; nothing changes until you <b>Apply</b>.</p>`;
}
/** the line under the title: when the review went out, how many of their people are on it, until when, and what a final month means */
function spvUpdSayHtml(C) {
  const fin = C.P.segs.filter(s => monthLocked(s.k)), due = calDue(C.P.closeK, 'deduction');
  return `The deduction email for review went out${C.W.at ? ` on ${esc(fmtWhen(C.W.at))}` : ''} with ${C.on.length} of your people on it. Write their corrections here instead of emailing the WFM team: each one counts as soon as you apply it, until the final email (due ${esc(fmtDue(due))}).`
    + (fin.length ? ` ${esc(fin.map(s => ymLabel(s.k)).join(' and '))} ${fin.length > 1 ? 'are' : 'is'} final: corrections for ${esc(fin.map(segLabel).join(' and '))} count for the deduction only.` : '')
    + (viewing() ? ' This is a preview: nothing is applied from here.' : '');
}
/** what was read (each day now → new, the names to choose from, the lines not read) and what was applied for their people */
function spvUpdDynHtml(C) {
  const R = state.spvUpdRes; let prev = '';
  if (R) {
    const G = spvRowsOf(R, C), n = G.reduce((a, x) => a + x.rows.filter(r => r.on).length, 0), people = G.filter(x => x.rows.some(r => r.on)).length;
    const sameN = G.reduce((a, x) => a + x.rows.filter(r => r.same).length, 0), showSame = !!state.spvUpdSame;
    const grp = G.map(x => ({ ...x, rows: showSame ? x.rows : x.rows.filter(r => !r.same) })).filter(x => x.rows.length || !x.pid).map(({ g, gi, pid, exact, rows }) => {
      const p = pid ? state.roster.find(x => x._id === pid) : null, cands = (g.cands || []).filter(c => C.mine.has(c));
      const who = p && !exact ? `<b dir="auto">${esc(supName(pid) || p.name)}</b><span class="sg">${esc([p.brand, p.team].filter(Boolean).join(' · '))}</span>${g.who.name && normName(g.who.name) !== normName(p.name) ? `<span class="sg" dir="auto">from “${esc(g.who.name)}”</span>` : ''}`
        : cands.length ? `<label class="updpick"><span class="sr">Who is “${esc(g.who.name)}”?</span><select class="cell" data-spvwho="${gi}"><option value="">Choose who “${esc(g.who.name)}” is</option>${cands.map(c => { const q = state.roster.find(x => x._id === c); return q ? `<option value="${esc(c)}"${c === exact ? ' selected' : ''}>${esc(supName(c) || q.name)} · ${esc([q.brand, q.team].filter(Boolean).join(' '))}</option>` : ''; }).join('')}</select></label>`
          : `<b dir="auto">${esc(g.who.name || g.who.id || '?')}</b><span class="sg bad">${esc(g.who.name ? `nobody under you is called “${g.who.name}”` : g.why || 'no name')}</span>`;
      const tr = rows.map(r => {
        const note = r.out ? `not in ${C.P.label}` : !pid ? '' : r.same ? 'already so' : r.fix ? `for the deduction only (${ymLabel(r.k)} is final)` : r.offDay ? 'OFF that day: tick it to change' : r.now === undefined ? (r.c.exc != null ? 'no attendance that day: only the deduction' : 'no days for them that month') : '';
        const nw = r.c.clear ? 'as before the corrections' : r.c.exc != null ? `${UpdParse.excLabel(r.c)}${typeof r.now === 'number' ? ' · late excused (Attend)' : ''}` : UpdParse.label(r.c.v);
        return `<tr class="${r.on ? '' : 'off'}"><td class="chk"><input type="checkbox" data-spvon="${r.key}"${r.on ? ' checked' : ''}${r.can ? '' : ' disabled'} aria-label="${esc(`${r.day} ${MON[+r.k.slice(5) - 1]}`)}"></td><td>${r.day} ${MON[+r.k.slice(5) - 1]}</td><td>${esc(updLabelNow(r.now))}</td><td class="updarrow" aria-hidden="true">→</td><td><b>${esc(nw)}</b></td><td class="subtle">${esc(note)}</td></tr>`;
      }).join('');
      return `<div class="updgrp"><div class="updwho">${who}</div><div class="tablewrap updtab"><table><thead><tr><th class="chk"><span class="sr">Change</span></th><th>Day</th><th>Now</th><th aria-hidden="true"></th><th>New</th><th><span class="sr">Note</span></th></tr></thead><tbody>${tr}</tbody></table></div></div>`;
    }).join('');
    const bad = R.bad.length ? `<details class="updbad" open><summary>${plural(R.bad.length, 'line')} not read</summary><ul>${R.bad.slice(0, 30).map(b => `<li><span dir="auto">${esc(b.text)}</span> <span class="subtle">${esc(b.why)}</span></li>`).join('')}</ul></details>` : '';
    const none = !R.groups.length && !R.bad.length ? `<p class="hint">Nothing to change was found. Write one correction a line, like: set Nawaf as absent on ${esc(spvDayL(C.P.days[1] || C.P.days[0]))}.</p>` : '';
    const sameL = sameN ? `<p class="hint">${plural(sameN, 'day')} already so ${showSame ? 'shown' : 'hidden'}. <button type="button" class="linkbtn" data-spvsame>${showSame ? 'Hide them' : 'Show them'}</button></p>` : '';
    const go = n && spvUpdCan();
    prev = `<div class="updprev" aria-live="polite"><p class="hint">Read: ${plural(R.groups.length, 'person', 'people')}. Untick a day to leave it as it is.</p>${sameL}${grp}${bad}${none}
      <div class="acts updgo"><button type="button" class="btn primary" data-spvapply${go ? '' : ' disabled'}>${n ? `Apply ${plural(n, 'change')}${people > 1 ? ` for ${people} people` : ''}` : 'Nothing to apply'}</button><button type="button" class="btn ghost" data-spvclear>Clear</button></div></div>`;
  }
  // what was applied after the review for their people (by them, or by the WFM team): each month's days in the period
  const byP = new Map(), me = whoNow();
  for (const sg of C.P.segs) {
    const E = dedEditsOf(sg.k); if (!E) continue;
    for (const [pid, body] of E) {
      if (!C.mine.has(pid)) continue;
      const ds = Object.entries((body && body.days) || {}).filter(([d, e]) => e && e.src === 'update' && +d >= sg.from && +d <= sg.to).map(([d, e]) => ({ d: +d, ...e })).sort((a, b) => a.d - b.d);
      if (!ds.length) continue;
      const o = byP.get(pid) || { n: body.n, parts: [], last: null, mine: false }; byP.set(pid, o);
      const byV = new Map(); ds.forEach(x => { const l = x.x ? `exception${x.why ? ` (${x.why}${typeof x.exc === 'number' ? `, ${x.exc} min` : ''})` : ''}` : UpdParse.label(x.v); byV.set(l, (byV.get(l) || []).concat(x.d)); });
      o.parts.push(...[...byV].map(([l, D]) => `${D.join(', ')} ${MON[sg.m - 1]}: ${l}${monthLocked(sg.k) ? ' (deduction only)' : ''}`));
      for (const x of ds) { if (!o.last || String(x.at || '') > String(o.last.at || '')) o.last = x; if (me && x.by === me) o.mine = true; }
    }
  }
  const done = [...byP].map(([pid, o]) => { const nm = supName(pid) || o.n || pid; return `<li><span class="nm" dir="auto">${esc(nm)}</span><span class="sg">${esc(o.parts.join(' · '))} · ${esc(o.last.by || '')}${o.last.at ? `, ${esc(fmtWhen(o.last.at))}` : ''}</span>${o.mine && spvUpdCan() ? `<button type="button" class="btn sm ghost" data-spvrm="${esc(pid)}" aria-label="${esc(`Remove your corrections for ${nm}`)}">Remove</button>` : ''}</li>`; });
  const doneH = done.length ? `<details class="upddone" data-spvdone${state.spvUpdDoneOpen ? ' open' : ''}><summary>Applied after the review for your people · ${plural(done.length, 'person', 'people')}</summary><ul class="ilist">${done.join('')}</ul></details>` : '';
  return `${state.spvUpdNote ? `<p class="hint warnline">${esc(state.spvUpdNote)}</p>` : ''}${prev}${doneH}`;
}
/** the box's own part: the title, the line under it, the text box and Read. Made once for the period, so what is being typed, the
    caret and the note on how to write stay while the page is drawn again */
function spvUpdShell(host, C) {
  spvTipHide(); SPT.over = false; SPT.focus = false; SPT.away = false;   // the next move over the new box says where the mouse is
  host.innerHTML = `<section class="card updcard spvupd" aria-labelledby="spvUpdH">
    <div class="spvzone" data-spvzone>
      <div class="updhd"><h2 id="spvUpdH">Corrections after the review</h2><span class="pill info">${esc(C.P.label)}</span></div>
      <p class="hint spvsay" data-spvsay></p>
      <textarea class="cell" data-spvtext rows="3" spellcheck="false" aria-labelledby="spvUpdH" aria-describedby="spvUpdHow" placeholder="${esc(`Type one correction a line, like: set Nawaf as absent on ${spvDayL(C.P.days[1] || C.P.days[0])}`)}"></textarea>
      <div class="acts updacts"><button type="button" class="btn" data-spvread>Read</button><span class="hint">or Ctrl+Enter. Nothing changes until you apply it.</span></div>
    </div>
    <div class="spvhowsrc" id="spvUpdHow" hidden>${spvUpdHowHtml(C.P)}</div>
    <div data-spvdyn></div></section>`;
  host.dataset.k = C.k;
  const z = host.querySelector('[data-spvzone]'), ta = host.querySelector('[data-spvtext]'); ta.value = state.spvUpdText;
  z.addEventListener('pointerenter', e => { if (e.pointerType === 'touch') return; SPT.over = true; spvTipSoon(); });
  z.addEventListener('pointerleave', e => { SPT.over = false; if (SPT.el && e.relatedTarget && SPT.el.contains(e.relatedTarget)) return; spvTipLeft(); });
  ta.addEventListener('focus', () => { SPT.focus = true; spvTipSoon(); });
  ta.addEventListener('blur', () => { SPT.focus = false; spvTipLeft(); });
}
function renderSpvUpd() {
  const host = $('spvUpd'); if (!host) return;
  const C = state.ws === 'team' ? spvUpdCtx() : null;
  if (!C) { if (!host.hidden || host.firstChild) { host.hidden = true; host.replaceChildren(); delete host.dataset.k; } spvTipHide(); return; }
  if (state.spvUpdK !== C.k) Object.assign(state, { spvUpdK: C.k, spvUpdRes: null, spvUpdPick: {}, spvUpdOn: {}, spvUpdNote: '', spvUpdSame: false });
  if (host.dataset.k !== C.k || !host.querySelector('[data-spvtext]')) spvUpdShell(host, C);
  host.hidden = false;
  const say = host.querySelector('[data-spvsay]'), dyn = host.querySelector('[data-spvdyn]'), s = spvUpdSayHtml(C), h = spvUpdDynHtml(C);
  if (say.__h !== s) { say.innerHTML = s; say.__h = s; }
  if (dyn.__h === h) return;
  const f = document.activeElement && dyn.contains(document.activeElement) ? document.activeElement : null;
  const fsel = f ? ['data-spvon', 'data-spvwho', 'data-spvrm'].map(a => (f.hasAttribute(a) ? `[${a}="${CSS.escape(f.getAttribute(a))}"]` : '')).find(Boolean) : '';
  dyn.innerHTML = h; dyn.__h = h;
  if (fsel) { const g = dyn.querySelector(fsel); if (g) g.focus(); }
}
/** read what is in the box */
function spvUpdRead() {
  const C = spvUpdCtx(); if (!C) return;
  const ta = $('spvUpd').querySelector('[data-spvtext]'); if (ta) state.spvUpdText = ta.value;
  const t = String(state.spvUpdText || ''); state.spvUpdPick = {}; state.spvUpdOn = {}; state.spvUpdNote = '';
  if (!normSpace(t)) { state.spvUpdRes = null; state.spvUpdNote = `Write a correction first, like: set Nawaf as absent on ${spvDayL(C.P.days[1] || C.P.days[0])}.`; renderSpvUpd(); return; }
  state.spvUpdRes = UpdParse.parse({ text: t }, spvParseCtx(C));
  renderSpvUpd();
}
/** the ticked changes for their people and the period's days, made corrections after the review (as the WFM team's box makes them) */
function spvUpdApply() {
  const C = spvUpdCtx(); if (!C || !spvUpdCan() || !state.spvUpdRes) return false;
  const u0 = Auth.user() || {}, sel = spvRowsOf(state.spvUpdRes, C).flatMap(({ g, pid, rows }) => rows.filter(r => r.on && r.can).map(r => ({ pid, k: r.k, day: r.day, v: r.c.v, exc: r.c.exc, why: r.c.why, clear: r.c.clear, note: String(g.text || '').slice(0, 200) })));
  if (!sel.length) return false;
  const by = new Map(); for (const c of sel) { if (!C.mine.has(c.pid) || !spvInP(C.P, c.k, c.day)) continue; const key = `${c.pid}|${c.k}`; if (!by.has(key)) by.set(key, []); by.get(key).push(c); }
  const undo = [], redoL = [], at = new Date().toISOString(), who = whoNow(), ks = new Set(), names = new Set(); let n = 0;
  for (const [key, L] of by) {
    const [pid, k] = key.split('|'), fix = monthLocked(k);   // a final month's days: the deduction's own corrections
    const E = updStore(k, fix), cur = E.get(pid), prev = cur ? JSON.parse(JSON.stringify(cur)) : null, days = { ...((cur && cur.days) || {}) };
    for (const c of L) {
      if (c.clear) delete days[c.day];
      else if (c.exc != null) days[c.day] = { x: 1, exc: c.exc, why: String(c.why || '').slice(0, 80), note: c.note, by: who, at, src: 'update' };   // the day as it is, excused
      else days[c.day] = { v: c.v, note: c.note, by: who, at, src: 'update' };
      n++;
    }
    const p = state.roster.find(x => x._id === pid), body = { days, n: supName(pid) || (p && p.name) || '' };
    E.set(pid, body); undo.push({ pid, k, prev, fix }); redoL.push({ pid, k, prev: JSON.parse(JSON.stringify(body)), fix }); ks.add(k); names.add(body.n);
    const at2 = `${fix ? 'dedfix' : 'att'}/${k}/edits/${pid}`;
    if (state.db) queueWrite(at2, () => state.db.doc(at2).set(body)).catch(e => toast(`Not saved (${(e && e.code) || 'error'}).`));
    if (!fix && agentHasAccount(pid)) setTimeout(() => publishAgent(pid, k, { quiet: true }), 900);   // the agent's own page follows (a final month's stays)
  }
  if (!undo.length) return false;
  state.attEditsVer++; state.dedFixVer++;
  markFresh('attendance', `${[...names].slice(0, 2).join(', ')}${names.size > 2 ? ` and ${names.size - 2} more` : ''}: ${plural(n, 'day')}`);
  Object.assign(state, { spvUpdRes: null, spvUpdText: '', spvUpdPick: {}, spvUpdOn: {}, spvUpdNote: '' });
  const ta = $('spvUpd').querySelector('[data-spvtext]'); if (ta) ta.value = '';
  updAfter(ks);
  const same = () => { const w = Auth.user() || {}; return spvUpdCan() && w.pid === u0.pid; };
  undoable(`Applied: ${plural(n, 'day')} for ${plural(names.size, 'person', 'people')}. The final deduction email and the WFM team have them.`, { undo: () => updRestore(undo), redo: () => updRestore(redoL), keys: undo.map(x => `${x.fix ? 'dedfix' : 'att'}/${x.k}/edits/${x.pid}`), finalOk: true, can: same });
  return true;
}
/** the corrections they applied after the review for one of their people taken away (the WFM team's stay) */
function spvUpdRemove(pid) {
  const C = spvUpdCtx(); if (!C || !spvUpdCan() || !C.mine.has(pid)) return;
  const me = whoNow(), u0 = Auth.user() || {}, L = [], before = []; let n = '';
  for (const sg of C.P.segs) {
    const fix = monthLocked(sg.k), E = fix ? dedFixOf(sg.k) : attEditsOf(sg.k), cur = E && E.get(pid); if (!cur) continue;
    const keep = Object.fromEntries(Object.entries(cur.days || {}).filter(([d, e]) => !(e && e.src === 'update' && e.by === me && +d >= sg.from && +d <= sg.to)));
    if (Object.keys(keep).length === Object.keys(cur.days || {}).length) continue;
    L.push({ pid, k: sg.k, prev: { ...cur, days: keep }, fix }); before.push({ pid, k: sg.k, prev: JSON.parse(JSON.stringify(cur)), fix }); n = n || cur.n;
  }
  if (!L.length) return;
  updRestore(L);
  const same = () => { const w = Auth.user() || {}; return spvUpdCan() && w.pid === u0.pid; };
  undoable(`Removed your corrections for ${supName(pid) || n || 'them'}.`, { undo: () => updRestore(before), redo: () => updRestore(L), keys: L.map(x => `${x.fix ? 'dedfix' : 'att'}/${x.k}/edits/${x.pid}`), finalOk: true, can: same });
}
// ---------------------------------------------------------------- the note on how to write a correction
const SPT = { el: null, t: 0, h: 0, chk: 0, on: false, over: false, focus: false, overTip: false, away: false };
const SPT_MS = 1500;   // the mouse rests on the box this long first
function spvTipEl() {
  if (SPT.el && SPT.el.isConnected) return SPT.el;
  const el = document.createElement('div'); el.className = 'uxpop spvtip'; el.id = 'spvTip'; el.hidden = true;
  el.setAttribute('aria-hidden', 'true');   // a screen reader hears the same words with the text box (its description)
  el.addEventListener('pointerenter', () => { SPT.overTip = true; clearTimeout(SPT.h); });
  el.addEventListener('pointerleave', e => { SPT.overTip = false; const z = document.querySelector('#spvUpd [data-spvzone]'); if (z && e.relatedTarget && z.contains(e.relatedTarget)) return; spvTipLeft(); });
  document.body.appendChild(el); SPT.el = el; return el;
}
/** shown after 1.5 seconds, unless it was put away (Escape) while the mouse or the keyboard is still there */
function spvTipSoon() { clearTimeout(SPT.h); if (SPT.on || SPT.away || SPT.t) return; SPT.t = setTimeout(() => { SPT.t = 0; if (SPT.over || SPT.focus) spvTipShow(); }, SPT_MS); }
/** the mouse left the box (and the note) and the keyboard is elsewhere: it goes, and comes again next time */
function spvTipLeft() {
  if (SPT.over || SPT.focus || SPT.overTip) return;
  clearTimeout(SPT.t); SPT.t = 0; SPT.away = false;
  if (SPT.on) { clearTimeout(SPT.h); SPT.h = setTimeout(spvTipHide, 160); }
}
function spvTipShow() {
  const src = document.getElementById('spvUpdHow'), ta = document.querySelector('#spvUpd [data-spvtext]'); if (!src || !ta || !ta.getClientRects().length) return;
  const el = spvTipEl(); el.innerHTML = src.innerHTML; el.hidden = false; SPT.on = true; spvTipPlace();
  clearInterval(SPT.chk); SPT.chk = setInterval(() => { const t = document.querySelector('#spvUpd [data-spvtext]'); if (!t || !t.getClientRects().length) spvTipHide(); }, 400);   // the page moved on under it
}
function spvTipHide() { clearTimeout(SPT.t); clearTimeout(SPT.h); clearInterval(SPT.chk); SPT.t = 0; SPT.on = false; SPT.overTip = false; if (SPT.el) SPT.el.hidden = true; }
/** above the text box at its far end, its arrow pointing at it, so the box's title, its period and the line under it stay in sight
    (what is typed starts at the other end); under the text box when there is no room above */
function spvTipPlace() {
  const el = SPT.el, ta = document.querySelector('#spvUpd [data-spvtext]'); if (!el || el.hidden || !ta) return;
  if (!ta.isConnected || !ta.getClientRects().length) { spvTipHide(); return; }
  const r = ta.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight, m = 8, rtl = getComputedStyle(ta).direction === 'rtl';
  let top = r.top - 10 - h, below = false; if (top < m) { top = Math.min(r.bottom + 10, innerHeight - h - m); below = true; }
  const left = Math.max(m, Math.min(innerWidth - w - m, rtl ? r.left : r.right - w));
  el.classList.toggle('below', below); el.style.top = Math.round(top) + 'px'; el.style.left = Math.round(left) + 'px';
  el.style.setProperty('--ax', Math.round(Math.max(14, Math.min(w - 26, (rtl ? r.left + 28 : r.right - 42) - left))) + 'px');
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && SPT.on) { e.preventDefault(); e.stopPropagation(); spvTipHide(); SPT.away = true; } }, true);
window.addEventListener('scroll', () => { if (SPT.on) requestAnimationFrame(spvTipPlace); }, { passive: true, capture: true });
window.addEventListener('resize', () => { if (SPT.on) requestAnimationFrame(spvTipPlace); });

$('spvUpd').addEventListener('click', e => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.matches('[data-spvread]')) spvUpdRead();
  else if (t.matches('[data-spvclear]')) { Object.assign(state, { spvUpdRes: null, spvUpdText: '', spvUpdNote: '', spvUpdPick: {}, spvUpdOn: {} }); const ta = $('spvUpd').querySelector('[data-spvtext]'); if (ta) { ta.value = ''; ta.focus(); } renderSpvUpd(); }
  else if (t.matches('[data-spvapply]')) spvUpdApply();
  else if (t.matches('[data-spvrm]')) spvUpdRemove(t.dataset.spvrm);
  else if (t.matches('[data-spvsame]')) { state.spvUpdSame = !state.spvUpdSame; renderSpvUpd(); const b = $('spvUpd').querySelector('[data-spvsame]'); if (b) b.focus(); }
});
// the applied list stays folded unless opened (kept while the page is open)
$('spvUpd').addEventListener('toggle', e => { const d = e.target; if (d.matches && d.matches('details[data-spvdone]')) state.spvUpdDoneOpen = d.open; }, true);
$('spvUpd').addEventListener('change', e => {
  const t = e.target;
  if (t.matches('[data-spvon]')) { state.spvUpdOn[t.dataset.spvon] = t.checked; renderSpvUpd(); return; }
  if (t.matches('[data-spvwho]')) { state.spvUpdPick[+t.dataset.spvwho] = t.value; Object.keys(state.spvUpdOn).filter(k => k.startsWith(t.dataset.spvwho + ':')).forEach(k => delete state.spvUpdOn[k]); renderSpvUpd(); }
});
$('spvUpd').addEventListener('input', e => { if (e.target.matches('[data-spvtext]')) state.spvUpdText = e.target.value; });
$('spvUpd').addEventListener('keydown', e => { if (e.target.matches('[data-spvtext]') && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); state.spvUpdText = e.target.value; spvUpdRead(); } });
