// ================================================================ UNDO AND REDO: one history for the person in this tab
// A change a person makes that can be put back exactly is kept here (the last 50), with its own words, how to put it back and
// how to make it again, the records it touches and its month. Undo and Redo sit in the top bar before Refresh data (in the
// account menu on a phone, or when the pages need the room), on Ctrl Z and Ctrl Y (⌘ Z and ⌘ Shift Z), and on the toast after a
// change. Before an Undo or a Redo: the person may still make that change, the month is not final, its save went through, and
// nobody else changed its records since (they are read again first: only those records). The history writes nothing itself:
// the change's own code puts it back or makes it again. It lives in memory only: gone after a reload or a sign-out.
const UNDO_MAX = 50;
const UH = { list: [], redo: [], last: new Map(), user: '', busy: false, seq: 0, outAt: 0, focusVal: null, focusEl: null };

// ---------------------------------------------------------------- what this tab last wrote to each record (the fingerprint)
const uhCanon = v => JSON.stringify(v, (k, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, n) => { o[n] = x[n]; return o; }, {}) : x));
const uhCopy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
function uhWrote(key, kind, v, opt) { UH.last.set(key, { kind: kind === 'set' && opt && opt.merge ? 'update' : kind, v: kind === 'delete' ? null : uhCopy(v) }); }
function uhDoc(ref, key) {
  if (!ref || typeof ref !== 'object') return ref;
  return new Proxy(ref, {
    get(t, prop) {
      const v = Reflect.get(t, prop, t);
      if ((prop === 'set' || prop === 'update' || prop === 'delete') && typeof v === 'function') {
        return (...a) => { const r = v.apply(t, a); Promise.resolve(r).then(() => uhWrote(key, prop, a[0], a[1]), () => {}); return r; };
      }
      return typeof v === 'function' ? v.bind(t) : v;
    },
  });
}
/** the store itself is kept (the start-up compares it by identity): only its doc() is wrapped, in place */
function uhWrap(db) {
  if (!db || typeof db !== 'object' || db.__uh || typeof db.doc !== 'function') return db;
  const doc0 = db.doc;
  try {
    Object.defineProperty(db, 'doc', { configurable: true, writable: true, enumerable: true, value: function (key) { return uhDoc(doc0.call(db, key), key); } });
    Object.defineProperty(db, '__uh', { configurable: true, value: true });
  } catch (e) { /* a store that cannot be changed: its writes are not fingerprinted, and Undo asks nothing */ }
  return db;
}
(() => {   // every store the page connects (the shared folder, this browser, an agent's own) is watched the same way
  let raw = uhWrap(state.db);
  Object.defineProperty(state, 'db', { configurable: true, enumerable: true, get: () => raw, set: v => { raw = uhWrap(v); } });
})();

// ---------------------------------------------------------------- who has it, and the labels
const uhRoles = () => !['agent', 'pending'].includes(roleNow());
const uhOn = () => !!(Auth.user() || window.__NOLOCK__) && uhRoles();
const uhMac = () => /Mac|iPhone|iPad/.test(navigator.platform || '');
const uhKeyU = () => (uhMac() ? '⌘ Z' : 'Ctrl Z'), uhKeyR = () => (uhMac() ? '⌘ Shift Z' : 'Ctrl Y');
function uhUserNow() { const u = Auth.user && Auth.user(); return u ? String(u.id || u.username || '') : (window.__mcUser ? String(window.__mcUser.id || '') : ''); }
function uhCheckUser() { const u = uhUserNow(); if (u !== UH.user) { UH.user = u; UH.list = []; UH.redo = []; } }
function uhLabels() {
  uhCheckUser();
  if (viewing()) return { undo: 'Nothing to undo in a preview', redo: 'Nothing to redo in a preview', canUndo: false, canRedo: false };
  const u = UH.list[UH.list.length - 1], r = UH.redo[UH.redo.length - 1];
  return { undo: u ? `Undo: ${u.label} (${uhKeyU()})` : 'Nothing to undo', redo: r ? `Redo: ${r.label} (${uhKeyR()})` : 'Nothing to redo', canUndo: !!u, canRedo: !!r };
}
function uhSync() {
  const L = uhLabels(), on = uhOn();
  const hu = $('helpUndo'); if (hu) hu.hidden = !on;   // How to use says it only to those who have it
  for (const [id, lab, can] of [['undoBtn', L.undo, L.canUndo], ['redoBtn', L.redo, L.canRedo], ['acctUndo', L.undo, L.canUndo], ['acctRedo', L.redo, L.canRedo]]) {
    const b = $(id); if (!b) continue;
    b.hidden = !on; b.setAttribute('aria-disabled', String(!can)); b.title = lab;
    if (b.classList.contains('uxundo')) { const s = b.querySelector('span'); if (s) s.textContent = lab; } else b.setAttribute('aria-label', lab);
  }
  uhBarFit();
}

// ---------------------------------------------------------------- the way in: a change kept, with a toast or without one
/** o: { undo, redo, keys: [record paths] (or a function that returns them), month: 'YYYY-MM' (when the change belongs to a month), finalOk (it works on final
    months), can (may this person still make it), label (the change's own words; the toast's text otherwise) } */
function uhRecord(o) {
  uhCheckUser();
  if (!o || typeof o.undo !== 'function' || typeof o.redo !== 'function' || viewing() || !uhOn()) return null;
  const e = { id: ++UH.seq, label: String(o.label || '').trim().replace(/(?<!\b[A-Z])\.$/, ''), undo: o.undo, redo: o.redo, month: o.month || '', finalOk: !!o.finalOk, can: o.can || null, role: roleNow(), at: Date.now() };
  if (typeof o.keys === 'function') Object.defineProperty(e, 'keys', { enumerable: true, get: () => [...new Set(o.keys() || [])] }); else e.keys = [...new Set(o.keys || [])];
  UH.list.push(e); if (UH.list.length > UNDO_MAX) UH.list.shift();
  UH.redo = [];
  uhSync(); return e;
}
/** several changes made as one (Fix the roster's sure fixes): the entries they keep become one; Undo puts them all back (the last
    first), Redo makes them again (in order). Returns the entry, or null when nothing was kept */
function uhGroup(label, fn) {
  uhCheckUser(); const s0 = UH.seq;
  fn();
  const inner = UH.list.filter(e => e.id > s0); if (!inner.length) return null;
  UH.list = UH.list.filter(e => e.id <= s0);
  const keys = [...new Set(inner.flatMap(e => e.keys))], months = [...new Set(inner.map(e => e.month).filter(Boolean))];
  return uhRecord({ label, keys, month: months.length === 1 ? months[0] : '', finalOk: inner.every(e => e.finalOk), can: () => inner.every(e => !e.can || e.can()),
    undo: async () => { for (const e of inner.slice().reverse()) await e.undo(); }, redo: async () => { for (const e of inner) await e.redo(); } });
}
/** a change that says what it did in a toast, with Undo: the same Undo as the bar's */
function undoable(msg, o) {
  const e = uhRecord({ ...o, label: o.label || msg });
  toast(msg, e ? { label: 'Undo', fn: () => uhUndo(e) } : o && typeof o.undo === 'function' ? { label: 'Undo', fn: o.undo } : null, o && o.ms);
  return e;
}

/** run a change that keeps itself in the history, then say it in a toast whose Undo is that change's (none when nothing changed) */
function uhSaid(fn, msg) { const s0 = UH.seq; fn(); const e = UH.seq !== s0 ? UH.list[UH.list.length - 1] : null; toast(msg, e ? { label: 'Undo', fn: () => uhUndo(e) } : null); return e; }

// ---------------------------------------------------------------- helpers: the target looked up when it runs, by id or key
/** an Undo or a Redo that cannot run: it leaves the list, with its reason */
const uhNo = m => Object.assign(new Error(m), { uhRefuse: true });
function uhPerson(id) { const p = state.roster.find(q => q._id === id); if (!p) throw uhNo('the person is no longer on the roster'); return p; }
/** a change to one person's fields: their values before and after */
const uhPatch = (id, before, after) => ({ undo: () => { uhPerson(id); updatePerson(id, before); }, redo: () => { uhPerson(id); updatePerson(id, after); }, keys: ['roster/' + id], can: () => isBuilder() });
/** a change to several people's fields: [{ id, before, after }] (quiet updates, then one redraw) */
function uhPatches(L, after) {
  const run = w => { const here = L.filter(x => state.roster.some(p => p._id === x.id)); if (!here.length) throw uhNo('they are no longer on the roster'); for (const x of here) updatePerson(x.id, x[w], { quiet: true }); refresh(); if (after) after(); };
  return { undo: () => run('before'), redo: () => run('after'), keys: L.map(x => 'roster/' + x.id), can: () => isBuilder() };
}
/** the rules record a change of the incentive rules writes (the month's set, or the default cards) */
const uhRulesKey = ek => (ek ? 'rules/' + ek : 'config/scorecards');
/** people added by a change: Undo removes them; Redo puts them back with the same ids, so later changes still find them */
function uhAdded(ids) {
  ids = [].concat(ids); let gone = [];
  return { undo: () => { const here = ids.filter(id => state.roster.some(p => p._id === id)); if (!here.length) throw uhNo('they are no longer on the roster'); gone = removePeople(here); },
    redo: () => { const back = gone.filter(p => !state.roster.some(q => q._id === p._id)); if (!back.length) throw uhNo('they are already on the roster'); restorePeople(back); },
    keys: ids.map(id => 'roster/' + id), can: () => isBuilder() };
}
/** people removed by a change (gone: the people as they were): Undo puts them back with their ids; Redo removes them again */
function uhRemoved(gone) {
  const ids = gone.map(p => p._id);
  return { undo: () => { const back = gone.filter(p => !state.roster.some(q => q._id === p._id)); if (!back.length) throw uhNo('they are already back on the roster'); restorePeople(back); },
    redo: () => { const here = ids.filter(id => state.roster.some(p => p._id === id)); if (!here.length) throw uhNo('they are no longer on the roster'); removePeople(here); },
    keys: ids.map(id => 'roster/' + id), can: () => isBuilder() };
}

/** a person's field typed in a box (no toast): one entry, with its words */
function uhField(id, f, before, after, label) { if (uhCanon(before) === uhCanon(after)) return null; return uhRecord({ ...uhPatch(id, { [f]: before }, { [f]: after }), label }); }

// ---------------------------------------------------------------- what a change touched in a record: only that is put back
const uhObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
/** the values a change touched: [{ path, before, after }] (a list is one value) */
function uhDiff(a, b, path = [], out = []) {
  if (uhCanon(a) === uhCanon(b)) return out;
  if (uhObj(a) && uhObj(b)) { for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) uhDiff(a[k], b[k], [...path, k], out); return out; }
  out.push({ path, before: uhCopy(a), after: uhCopy(b) }); return out;
}
/** those values written into a record: as they were before the change (an Undo) or after it (a Redo) */
function uhApply(obj, D, side) {
  for (const d of D) {
    if (!d.path.length) continue;
    let o = obj; for (const k of d.path.slice(0, -1)) { if (!uhObj(o[k])) o[k] = {}; o = o[k]; }
    const k = d.path[d.path.length - 1], v = d[side];
    if (v === undefined) delete o[k]; else o[k] = uhCopy(v);
  }
  return obj;
}
/** the words of a box: its label, else its name for screen readers, else its title */
function uhName(el) {
  if (!el || !el.getAttribute) return '';
  const l = el.labels && el.labels[0] ? el.labels[0] : el.closest && el.closest('label');
  const t = el.getAttribute('aria-label') || (l ? [...l.childNodes].filter(n => n.nodeType === 3 || (n.matches && !n.matches('input, select, textarea, button'))).map(n => n.textContent).join(' ') : '') || el.title || el.textContent || '';
  return normSpace(t).replace(/[:·]\s*$/, '').slice(0, 60);
}
/** a panel whose boxes save as they change (Settings, the email's settings, the weekly settings, the KPI scorecards): what one box
    or one button changed is one entry, kept when the box is left, a tick or a choice changes, or the button has run; only the
    values it changed are put back. A change that keeps itself in the history (with its own toast) is not kept twice.
    o: { ctx (what the panel shows when the box gets the focus), get(ctx), set(ctx, value, diff, undo, label), keys(ctx), label(box, diff, ctx), skip(path), month(ctx), finalOk, can } */
function uhPanel(root, o) {
  if (!root) return;
  let s = null;
  const snap = () => { try { const c = o.ctx ? o.ctx() : null; s = { c, v: uhCopy(o.get(c)), seq: UH.seq }; } catch (e) { s = null; } };
  const done = e => {
    if (!s) return;
    const { c, v, seq } = s; let now; try { now = uhCopy(o.get(c)); } catch (er) { s = null; return; }
    if (UH.seq !== seq) { snap(); return; }   // it kept itself
    const D = uhDiff(v, now).filter(d => !(o.skip && o.skip(d.path)));
    snap();
    if (!D.length) return;
    const label = o.label(e && e.target, D, c);
    const run = undo => () => { const cur = uhCopy(o.get(c)); if (cur == null) throw uhNo('it is no longer there'); uhApply(cur, D, undo ? 'before' : 'after'); return o.set(c, cur, D, undo, label); };
    uhRecord({ label, keys: o.keys(c), month: o.month ? o.month(c) : '', finalOk: !!o.finalOk, can: o.can || null, undo: run(true), redo: run(false) });
  };
  const typing = () => { const a = document.activeElement; return !!(a && root.contains(a) && uhTextBox(a)); };
  root.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('input, select, textarea')) snap(); }, true);
  root.addEventListener('pointerdown', () => { if (!typing()) snap(); }, true);   // a box left for another: its own change comes first
  root.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('button')) snap(); }, true);
  root.addEventListener('change', done);   // after the box's own handler saved it
  root.addEventListener('click', e => { if (e.target.closest && e.target.closest('button')) done(e); });
}

// ---------------------------------------------------------------- the checks before an Undo or a Redo
async function uhFresh(keys) {   // the touched records read again from the shared data (only those): someone else's change since
  const db = state.db; if (!db || !db.doc) return null;
  for (const k of keys) {
    const was = UH.last.get(k); if (!was) continue;
    let snap = null; try { snap = await db.doc(k).get(); } catch (e) { continue; }
    const ex = !!(snap && (typeof snap.exists === 'function' ? snap.exists() : snap.exists)), d = ex && snap.data ? snap.data() : null;
    let other = false;
    if (was.kind === 'delete') other = ex;
    else if (!ex) other = true;
    else if (was.kind === 'set') other = uhCanon(d) !== uhCanon(was.v);
    else other = Object.keys(was.v || {}).some(f => uhCanon(d[f]) !== uhCanon(was.v[f]));
    if (other) return { key: k, by: d && (d.byName || d.by) ? String(d.byName || d.by) : '', at: d && d.at ? String(d.at) : '' };
  }
  return null;
}
const uhWhen = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getDate()} ${MON[d.getMonth()]} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
function uhRefusal(e) {
  if (e.can && !e.can()) return 'You can no longer make this change.';
  if (e.role && roleNow() !== e.role) return 'This change was made with another role.';
  if (e.month && !e.finalOk && typeof monthLocked === 'function' && monthLocked(e.month)) return `${ymLabel(e.month)} is final${roleNow() === 'senior' || roleNow() === 'admin' ? ': reopen it on Results to change it' : ''}.`;
  return '';
}
/** an entry that leaves the list without being undone takes every earlier entry on the same records with it */
function uhDrop(list, e, why) {
  const i = list.indexOf(e); if (i < 0) return;
  list.splice(i, 1);
  const keys = new Set(e.keys); let n = 0;
  for (let j = list.length - 1; j >= 0; j--) if (j < i && list[j].keys.some(k => keys.has(k))) { list[j].keys.forEach(k => keys.add(k)); list.splice(j, 1); n++; }
  toast(`${why}${n ? ` ${plural(n, 'earlier change')} to the same records went with it.` : ''}`);
}
/** a change that stays out of the history went over these records: one sent to someone (a supervisor's final, an objection's
    correction) or the data replaced (a backup imported; no keys: every record). The changes kept for them leave the history:
    undoing or redoing one would take back what was sent, or write the old data over the new */
function uhClose(keys) {
  uhCheckUser();
  const K = keys ? new Set(keys) : null, hit = e => !K || e.keys.some(k => K.has(k)), n = UH.list.length + UH.redo.length;
  UH.list = UH.list.filter(e => !hit(e)); UH.redo = UH.redo.filter(e => !hit(e));
  if (UH.list.length + UH.redo.length !== n) uhSync();
}
let uhAskRes = null;
function uhAsk(c, what) {
  const by = c.by ? ` ${c.by} changed it${c.at ? ` on ${uhWhen(c.at)}` : ''}.` : c.at ? ` It was changed on ${uhWhen(c.at)}.` : '';
  $('uhDlgBody').textContent = `Someone else changed what "${what}" touches after you did.${by} Keep their change, or ${what.startsWith('Redo') ? 'make yours again' : 'put yours back'} over it?`;
  $('uhAnyway').textContent = what.startsWith('Redo') ? 'Redo anyway' : 'Undo anyway';
  openDlg('dUndo');
  return new Promise(res => { uhAskRes = res; });
}
function uhAnswer(v) { const r = uhAskRes; uhAskRes = null; if (dlgOpen && dlgOpen.id === 'dUndo') closeDlg(); if (r) r(v); }
try { new MutationObserver(() => { if (uhAskRes && $('dUndo').hidden) uhAnswer('keep'); }).observe($('dUndo'), { attributes: true, attributeFilter: ['hidden'] }); } catch (e) { /* no observer */ }   // closed any other way: their change is kept
$('uhKeep').addEventListener('click', () => uhAnswer('keep'));
$('uhAnyway').addEventListener('click', () => uhAnswer('anyway'));

// ---------------------------------------------------------------- Undo and Redo
const uhDrawers = { dPerson: () => renderPerson(), dSettings: () => fillSettings(), dScore: () => renderScore(), dMatch: () => matchRecompute(), dNotes: () => renderNotes(), dRecog: () => renderRecog() };
function uhAfter() { uhSync(); if (openId && uhDrawers[openId] && !$(openId).hidden) { try { uhDrawers[openId](); } catch (e) { /* the drawer draws itself next time */ } } }
async function uhRun(dir, target) {
  uhCheckUser();
  if (UH.busy) return false;
  if (viewing()) { toast(dir === 'undo' ? 'Nothing to undo in a preview.' : 'Nothing to redo in a preview.'); return false; }
  try { if (typeof commitActive === 'function') commitActive(); } catch (er) { /* nothing typed */ }   // a value being typed is saved first
  const list = dir === 'undo' ? UH.list : UH.redo, e = list[list.length - 1];
  if (!e) { toast(dir === 'undo' ? 'Nothing to undo.' : 'Nothing to redo.'); return false; }
  if (target && target !== e) return false;   // an older toast: its change is no longer the newest
  UH.busy = true;
  try {
    const why = uhRefusal(e); if (why) { uhDrop(list, e, `Cannot ${dir} "${e.label}": ${why}`); return false; }
    await Promise.all(e.keys.map(k => (typeof chains !== 'undefined' && chains.get(k)) || null));   // a save on its way finishes first
    if (e.keys.some(k => failedW.has(k))) { toast(`"${e.label}" is not saved yet: press Try again (top of the page), then ${dir} it.`); return false; }   // it stays in the list
    const c = await uhFresh(e.keys);
    if (c && (await uhAsk(c, `${dir === 'undo' ? 'Undo' : 'Redo'}: ${e.label}`)) !== 'anyway') { uhDrop(list, e, `Kept their change: "${e.label}" left the list.`); return false; }
    const now = dir === 'undo' ? UH.list : UH.redo;   // closed while it was being checked (a final sent meanwhile): it does not run
    if (!now.includes(e)) { toast(`"${e.label}" can no longer be ${dir === 'undo' ? 'undone' : 'redone'}: what it touches was sent or replaced meanwhile.`); return false; }
    await (dir === 'undo' ? e.undo() : e.redo());
    now.splice(now.indexOf(e), 1); (dir === 'undo' ? UH.redo : UH.list).push(e);
    toast(`${dir === 'undo' ? 'Undone' : 'Redone'}: ${e.label}`, { label: dir === 'undo' ? 'Redo' : 'Undo', fn: () => uhRun(dir === 'undo' ? 'redo' : 'undo', e) });
    return true;
  } catch (er) { if (er && er.uhRefuse) uhDrop(list, e, `Cannot ${dir} "${e.label}": ${er.message}.`); else toast(`Could not ${dir} "${e.label}": ${(er && er.message) || er}`); return false; }
  finally { UH.busy = false; uhAfter(); }
}
const uhUndo = target => uhRun('undo', target), uhRedo = target => uhRun('redo', target);
$('undoBtn').addEventListener('click', () => { if ($('undoBtn').getAttribute('aria-disabled') !== 'true') uhUndo(); });
$('redoBtn').addEventListener('click', () => { if ($('redoBtn').getAttribute('aria-disabled') !== 'true') uhRedo(); });
for (const [id, fn] of [['acctUndo', uhUndo], ['acctRedo', uhRedo]]) $(id).addEventListener('click', () => {
  if ($(id).getAttribute('aria-disabled') === 'true') return;
  const m = $('acctMenu'); if (m && !m.hidden) { m.hidden = true; $('acctBtn').setAttribute('aria-expanded', 'false'); }
  fn();
});

// ---------------------------------------------------------------- the keys: in a box being typed in, the browser's own undo
document.addEventListener('focusin', e => { const t = e.target; if (t && t.matches && t.matches('input, textarea, [contenteditable]')) { UH.focusEl = t; UH.focusVal = t.isContentEditable ? t.textContent : t.value; } }, true);
const uhTextBox = t => !!(t && t.matches && (t.matches('textarea, [contenteditable]:not([contenteditable="false"])') || (t.matches('input') && !/^(checkbox|radio|button|submit|reset|file|range|color|image)$/i.test(t.type || 'text'))));
function uhTyped(t) {   // a text box whose value changed since it got the focus: Ctrl Z is the browser's
  if (!uhTextBox(t)) return false;
  if (t !== UH.focusEl) return true;
  return (t.isContentEditable ? t.textContent : t.value) !== UH.focusVal;
}
document.addEventListener('keydown', e => {
  const k = (e.key || '').toLowerCase(); if ((k !== 'z' && k !== 'y') || e.altKey) return;
  const mac = uhMac(), mod = mac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey; if (!mod) return;
  const undo = k === 'z' && !e.shiftKey, redo = (k === 'z' && e.shiftKey) || (k === 'y' && !mac && !e.shiftKey);
  if (!undo && !redo) return;
  if (dlgOpen || ($('lock') && !$('lock').hidden && !window.__NOLOCK__) || ($('find') && !$('find').hidden)) return;
  if (uhTyped(e.target) || !uhOn()) return;
  e.preventDefault(); e.stopPropagation();
  if (undo) uhUndo(); else uhRedo();
}, true);

// ---------------------------------------------------------------- the bar: when the pages no longer fit at its last step, into the account menu
function uhPagesClipped(seg) {
  const s = seg.getBoundingClientRect();
  return [...seg.querySelectorAll(':scope > button:not([hidden])')].some(b => { const r = b.getBoundingClientRect(); return r.width && (r.left < s.left - 1 || r.right > s.right + 1); });
}
function uhBarFit() {
  const bar = document.querySelector('header.appbar'), side = $('sidebar'), seg = $('wsSeg'); if (!bar || !side || !seg) return;
  if (mqPhone.matches || !uhOn()) { bar.classList.remove('uxundo-out'); UH.outAt = 0; return; }
  const out = bar.classList.contains('uxundo-out');
  if (!out) { if (side.classList.contains('mini') && uhPagesClipped(seg)) { bar.classList.add('uxundo-out'); UH.outAt = innerWidth; } return; }
  if (innerWidth >= UH.outAt + 8) {   // wider than where they left: back in the bar, and out again only if the pages still do not fit
    bar.classList.remove('uxundo-out');
    requestAnimationFrame(() => requestAnimationFrame(() => { if (side.classList.contains('mini') && uhPagesClipped(seg)) { bar.classList.add('uxundo-out'); UH.outAt = innerWidth; } }));
  }
}
try { new MutationObserver(() => requestAnimationFrame(uhBarFit)).observe($('sidebar'), { attributes: true, attributeFilter: ['class'] }); } catch (e) { /* no observer */ }
window.addEventListener('resize', () => requestAnimationFrame(() => requestAnimationFrame(uhBarFit)));
// ---------------------------------------------------------------- the panels whose boxes save as they change
uhPanel($('dSettings'), { get: () => state.settings, set: (c, v) => { state.settings = v; persistSettings(); fillSettings(); refresh(); },
  keys: () => ['config/settings'], label: t => `Settings: ${uhName(t) || 'a setting'}`, skip: p => p[0] === 'noAutoLink' });
uhPanel($('v-email'), { get: () => ({ mail: state.mail, inc: state.incMail }), set: (c, v) => { state.mail = v.mail; state.incMail = v.inc; persistMail(); renderEmail(); },
  keys: () => ['config/email', 'config/email-inc'], label: t => `Email: ${uhName(t) || 'a setting'}` });
uhPanel($('wfmBody'), { get: () => ({ wc: state.wcCfg || null, out: Array.isArray(state.outages) ? state.outages : [] }),
  set: (c, v, D) => { state.wcCfg = v.wc; state.outages = v.out; if (D.some(d => d.path[0] === 'wc')) wcSaveCfg(); if (D.some(d => d.path[0] === 'out')) wcSaveOutages(true); state.wcBuilt = ''; renderWeeklyWs(); },
  keys: () => ['config/weekly', 'config/outages'], label: (t, D) => (D.some(d => d.path[0] === 'out') ? `Outages${t && t.closest && t.closest('[data-oid]') ? `: ${uhName(t) || 'a change'}` : ''}` : `Weekly settings: ${uhName(t) || 'a setting'}`) });
uhPanel($('scoreBody'), { ctx: () => ({ ek: ruleEditKey(), at: new Date().toISOString() }), get: c => (c.ek ? state.rules[c.ek] || null : state.cards),
  set: (c, v, D, undo, label) => { if (c.ek && !state.rules[c.ek]) throw uhNo('those rules are no longer there'); if (c.ek) state.rules[c.ek] = v; else state.cards = v; const keep = state.ruleEdit; state.ruleEdit = c.ek; try { scoreChanged(undo ? `Undone: ${label}` : label); } finally { state.ruleEdit = keep; } },
  keys: c => [uhRulesKey(c.ek)], skip: p => ['log', 'at', 'by'].includes(p[0]), can: () => canRules(),
  label: (t, D, c) => { const L = ((c.ek ? state.rules[c.ek] : state.cards) || {}).log || [], n = L.find(x => x && String(x.at || '') >= c.at) || L[L.length - 1]; return n ? String(n.what || 'The scorecards') : 'The scorecards'; } });   // the first line the change wrote

const syncNavUndo0 = syncNav;
syncNav = function () { syncNavUndo0(); uhSync(); };
setTimeout(uhSync, 0);
setTimeout(() => Object.assign(window.__mc, { undo: () => uhUndo(), redo: () => uhRedo(), undoLabels: () => uhLabels(), undoList: () => UH.list.map(e => ({ label: e.label, keys: e.keys.slice(), month: e.month })), redoList: () => UH.redo.map(e => ({ label: e.label, keys: e.keys.slice() })), undoRecord: o => uhRecord(o), undoClose: k => uhClose(k), undoFingerprint: k => uhCopy(UH.last.get(k)) }), 0);   // for the suites
window.__mcUndoRecord = o => uhRecord(o);   // the Report builder's own settings (its code runs beside this one)
