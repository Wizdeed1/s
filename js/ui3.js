(() => {
'use strict';
const $ = id => document.getElementById(id);
const SRC = (() => {   // the page's own source, for the team copy
  try {
    const me = document.currentScript && document.currentScript.textContent.includes('const Auth = (() =>') ? document.currentScript : [...document.scripts].find(x => x.textContent.includes('const Auth = (() =>'));
    const style = [...document.querySelectorAll('style')].find(x => x.textContent.includes('.lockcard'));
    const head = [document.querySelector('title'), document.getElementById('cspBoot'), document.getElementById('themeBoot'), ...document.querySelectorAll('link[href*="fonts.googleapis"], link[href*="fonts.gstatic"]'), style].filter(Boolean).map(e => e.outerHTML).join('\n');
    const body = [...document.querySelectorAll('svg, #lock, a#skipLink, nav#sidebar, header.appbar, main#main, footer.sitefoot, nav#tabBar, #moreSheet, #scrim, div.dlg, div#find, aside.drawer, #toast, #tt, #pop, script#rb-data, script#rb-code, script#brand-assets')]
      .filter(e => (e.tagName.toLowerCase() !== 'svg' || e.querySelector('symbol#i-up')) && !(e.parentElement && e.parentElement.closest('#lock, nav#sidebar, header.appbar, main#main, aside.drawer, div.dlg, #moreSheet')))
      .map(e => e.outerHTML).join('\n');
    const eng = document.getElementById('engine-src'), wg = [...document.scripts].find(x => x.textContent.includes('const Writer2'));
    const scripts = [eng, wg, me].map(x => (x ? x.textContent : '')), vm = document.getElementById('vendor-motion');
    return { head, body, scripts, vendor: vm ? vm.textContent : '', ok: !!style && scripts.every(Boolean) && body.includes('id="lock"') && body.includes('id="dAccounts"') };
  } catch (e) { return { ok: false }; }
})();
function teamCopyHtml(team) {
  const E = '<' + '/script>', json = JSON.stringify(team).replace(/</g, '\\u003c');
  return '<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n' + SRC.head + '\n</head>\n<body>\n' + SRC.body +
    '\n<script type="application/json" id="team-config">' + json + E + '\n<script id="engine-src">' + SRC.scripts[0] + E + '\n<script>' + SRC.scripts[1] + E + (SRC.vendor ? '\n<script id="vendor-motion">' + SRC.vendor + E : '') + '\n<script>' + SRC.scripts[2] + E + '\n</body>\n</html>\n';
}
document.querySelectorAll('link[media="print"][href*="fonts.googleapis"]').forEach(l => { l.media = 'all'; });   // fonts load without blocking the page
const BRAND = (() => { try { const b = JSON.parse(document.getElementById('brand-assets').textContent); return b && b.light ? b : null; } catch (e) { return null; } })();   // the company logo, built in
const BUILTIN_LOGO = BRAND ? { dataUrl: BRAND.light, w: BRAND.w, h: BRAND.h, builtin: true } : null;
// the brands' logos (assets/brand, as BoLogos) for the styles: the daily email boxes show them
try { if (typeof BoLogos !== 'undefined') for (const k of ['virgin', 'friendi', 'fpay', 'mark']) document.documentElement.style.setProperty(`--logo-${k}`, `url(${BoLogos[k].dataUrl})`); } catch (e) { /* the names alone */ }
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { normSpace, normName, MON, DEP_ORDER, DEP_NAMES } = Core;
const MONTH_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const BRANDS = ['Virgin', 'Friendi', 'Friendi Pay'];
const KINDS = [
  { kind: 'adhGenesys', title: 'Monthly Adherence', short: 'Adh', what: 'Daily adherence % per agent', cols: 'Agent Name, 01 | %PCT - Adherence …' },
  { kind: 'aht', title: 'Agent Performance Summary', short: 'AHT', what: 'Average handle time per agent', cols: 'Interval Start, Media Type, Agent Name, Avg Handle' },
  { kind: 'schedule', title: 'Schedule', short: 'Sch', what: 'One row per activity segment', cols: 'Agent Name, Activity Code Name, Start, End, Length In Minutes' },
  { kind: 'timeline', title: 'Agent Status Timeline', short: 'TL', what: 'One row per status change', cols: 'Agent Name, Start Time, Primary Status, Duration' },
];
// optional inputs: not needed for the workbook, they add to Preview and the history
const XKINDS = [
  { kind: 'perf', title: 'Agent Performance (all columns)', short: 'Perf', optional: true, what: 'Optional. The same Genesys view with every column, for the employee performance in Preview', cols: 'Interval Start, Agent Name, Answered, Handle, Avg Handle, Avg Talk, Avg Hold, Avg ACW, Held, Transferred' },
];
const KIND_BY = Object.fromEntries([...KINDS, ...XKINDS].map(k => [k.kind, k]));
const ROLE_NAME = { admin: 'Admin', user: 'WFM analyst', wfm: 'WFM manager', senior: 'Senior manager', spv: 'Supervisor', quality: 'Quality team', agent: 'Agent', pending: 'Waiting for access' };
const STEPS = ['import', 'review', 'export', 'email'];
const REVIEW_TABS = ['checks', 'issues', 'people', 'kpi', 'preview', 'history'];   // what to decide first, then the names, the people, the KPI results, the workbook, the past months
const DEFAULTS = { target: 0.95, floor: 0.5, inactiveMin: 6, dedBrands: ['Virgin'], dedTeams: ['CC'], dedRuleTeams: ['MG', 'WF'], dedFrom: 13, dedTo: 12, incFullAdhTeams: ['CT'], attTplTeams: ['TS', 'MG', 'CT', 'QA', 'DE', 'WF'], hideNoSched: true, manager: '', managerTitle: 'Member Care Senior Manager' };
const prevMonth = (() => { const t = new Date(); return t.getMonth() === 0 ? { y: t.getFullYear() - 1, m: 12 } : { y: t.getFullYear(), m: t.getMonth() }; })();
const state = {
  step: 'import', tab: 'checks',
  slots: {}, others: [], pending: [],
  roster: [], rosterReady: false, rosterMsg: 'Loading the roster…', db: null,
  y: prevMonth.y, m: prevMonth.m, monthManual: false,
  settings: clone(DEFAULTS),
  rq: '', rf: 'all', sel: new Set(), ignored: new Set(),
  ctx: null, model: null, byId: new Map(), issues: [], ver: 0, built: null, building: false,
  wb: null, wbBusy: false, mail: null, mailSubjects: {}, mailDeadline: null, mailDone: {},
  attFiles: [], attUndo: new Set(), attPicks: new Map(), attLinks: new Map(), attRes: null, fixText: new Map(), notes: [],
  incModelCache: null, incWb: null, incBuilt: null, incBuilding: false, mailKind: 'ded', mailStage: 'review', mailChanges: true, mailLogo: false,   // no logo in the emails: Outlook adds the company signature
  revWb: {}, snaps: {}, logo: BUILTIN_LOGO, forms: [], form: null,
  idsFile: null, idSync: null, idsUndo: new Set(), idsLog: [], idsAuto: false,
  history: {}, histVer: 0, histMetric: 'adh', histTeam: '', histQ: '', histSort: 'name',
  cards: Kpi.DEFAULTS(), kpiFiles: {}, kpi: new Map(), kpiTeam: '', kpiQ: '', kpiSort: 'desc', scoreTeam: 'CC',
};
function clone(o) { return JSON.parse(JSON.stringify(o)); }
const pct = (v, d = 2) => (v == null ? '–' : (v * 100).toFixed(d) + '%');
const mss = s => { if (s == null) return '–'; const t = Math.round(s); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
/** seconds as h:mm:ss (an AHT too long to be one, said as it was read) */
const hmsOf = s => { const t = Math.round(s); return `${Math.floor(t / 3600)}:${String(Math.floor((t % 3600) / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
const plural = (n, a, b) => `${n} ${n === 1 ? a : (b || a + 's')}`;
/** an amount as it is shown: whole SR (the amount itself keeps its decimals, R15) */
const srWhole = v => (v == null || !Number.isFinite(+v) ? v : Math.round(+v));
const monthLabel = () => `${MON[state.m - 1]} ${state.y}`;
const fileNameOut = () => `MC Monthly Report - ${monthLabel()}.xlsx`;
const fmtSize = b => (b >= 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
const dd = t => { const d = new Date(t); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate() }; };
const fmtDay = (t, withYear) => { const x = dd(t); return `${x.d} ${MON[x.m - 1]}${withYear ? ' ' + x.y : ''}`; };

// ---------------------------------------------------------------- engine: memoised daily Sched/Actual
let uid = 0;
const rawDaily = Core.computeDaily; let dailyMemo = null;
Core.computeDaily = (s, t, Y, M) => {
  const key = s.map(d => d._uid).join(',') + '|' + t.map(d => d._uid).join(',') + '|' + Y + '-' + M;
  if (dailyMemo && dailyMemo.key === key) return dailyMemo.val;
  const val = rawDaily(s, t, Y, M); dailyMemo = { key, val }; return val;
};

// ---------------------------------------------------------------- parsing in a Web Worker
let worker = null, wseq = 0; const waiting = new Map();
function getWorker() {
  if (worker !== null) return worker;
  try {
    const src = $('engine-src').textContent + '\nself.onmessage = async e => { const { id, name, buf, raw, op, opts } = e.data; try { const u8 = new Uint8Array(buf); const dets = op ? await Recog.run(op, name, u8, opts || {}) : raw ? await Core.readXlsx(u8) : await Core.analyzeFile(name, u8); self.postMessage({ id, dets }); } catch (err) { self.postMessage({ id, error: String((err && err.message) || err) }); } };';
    worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    worker.onmessage = e => { const w = waiting.get(e.data.id); if (!w) return; waiting.delete(e.data.id); if (e.data.error) w.reject(new Error(e.data.error)); else w.resolve(e.data.dets); };
    worker.onerror = e => { if (e && e.preventDefault) e.preventDefault(); const list = [...waiting.values()]; waiting.clear(); try { worker.terminate(); } catch (_) {} worker = false; list.forEach(w => w.fallback()); };
  } catch (e) { worker = false; }
  return worker;
}
/** op 'recog': {dets, rec} in one read (the detections and the recogniser's verdict); op 'tables': every sheet as it is */
function parse(name, buf, raw, op, opts) {
  const onMain = () => (op ? Recog.run(op, name, new Uint8Array(buf), opts || {}) : raw ? Core.readXlsx(new Uint8Array(buf)) : Core.analyzeFile(name, new Uint8Array(buf)));
  const w = getWorker();
  if (!w) return onMain();
  return new Promise((resolve, reject) => {
    const id = ++wseq;
    waiting.set(id, { resolve, reject, fallback: () => onMain().then(resolve, reject) });
    try { w.postMessage({ id, name, buf, raw: !!raw, op: op || '', opts: opts || null }); } catch (e) { waiting.delete(id); onMain().then(resolve, reject); }
  });
}
/** the sheets of a file as they are, whatever it is: a CSV or text file, an .xlsb, else an .xlsx -> [{name, rows}] */
function parseRaw(name, buf) { return parse(name, buf, true, 'tables'); }

// ---------------------------------------------------------------- storage: roster + settings (saved with the page)
const chains = new Map(); let inflight = 0, active = 0, lastErr = null; const slotsQ = [];
function limited(fn) {
  return new Promise((res, rej) => {
    const run = () => { active++; Promise.resolve().then(fn).then(res, rej).finally(() => { active--; const n = slotsQ.shift(); if (n) n(); }); };
    if (active < 6) run(); else slotsQ.push(run);
  });
}
const failedW = new Map();   // writes that failed, by record: Try again sends the latest of each once more
function queueWrite(key, fn) {
  if (viewing()) {   // the admin's View as preview: nothing is saved, nothing is kept to try again, the admin is told once in a while
    viewRefused(key); const no = Promise.reject(Object.assign(new Error('Not saved: this is a preview'), { code: 'preview' })); no.catch(() => {}); return no;
  }
  const why = lineRefusal(key);   // a supervisor's or a manager's write about someone outside their team (portal.js): never sent
  if (why) { lineRefused(why, key); const no = Promise.reject(Object.assign(new Error('Not saved: ' + why), { code: 'not_in_team' })); no.catch(() => {}); return no; }
  const p = (chains.get(key) || Promise.resolve()).then(() => limited(fn));
  chains.set(key, p.catch(() => {}));
  inflight++; lastErr = null; setSave();
  p.then(() => { inflight--; failedW.delete(key); setSave(); }, e => { inflight--; lastErr = (e && e.code) || 'error'; failedW.set(key, fn); setSave(); });
  return p;
}
function retrySaves() { const L = [...failedW.entries()]; failedW.clear(); lastErr = null; L.forEach(([k, fn]) => queueWrite(k, fn).catch(() => {})); setSave(); }
function setSave() {
  const el = $('saveState'); if (!state.db) { el.textContent = state.rosterReady ? (window.__DEMO__ ? 'Demo with made-up people: nothing is saved' : 'Test roster - changes are not saved') : ''; return; }
  if (state.db.local && state.db.persistent === false) { el.textContent = 'This browser blocks saving - changes last until you close the page'; return; }
  el.classList.toggle('bad', !!lastErr);
  if (lastErr && failedW.size) { el.innerHTML = `Not saved (${esc(lastErr)}). Check your connection. <button class="linkbtn" data-retry>Try again</button>`; return; }
  el.textContent = lastErr ? `Not saved (${lastErr}). Check your connection and try again.` : inflight ? 'Saving…' : 'All changes saved';
}
document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-retry]')) retrySaves(); });
// ---- the start: each wait has a time limit, and the start guard in the page head says what is being waited for
const bootStep = (what, folder) => { const B = window.__mcBoot; if (B) { B.step = what; if (folder != null) B.folder = folder; } };
const withTimeout = (p, ms, late) => Promise.race([Promise.resolve(p), new Promise(r => setTimeout(() => r(late), ms))]);
const errText = e => (e && ((e.name && e.name !== 'Error' ? e.name + ': ' : '') + (e.message || ''))) || String(e || 'error');
async function initStorage() {
  const inClaude = !!(window.claude && typeof window.claude.use === 'function');
  if (!inClaude && Array.isArray(window.__ROSTER__)) {   // test harness: in-memory roster
    state.roster = window.__ROSTER__.map((r, i) => ({ _id: 'p' + i, order: i, ...r })); state.rosterReady = true;
    Auth.start(window.__NOLOCK__ ? null : localDb());
    refresh(); setTimeout(upRestore, 50); return;
  }
  if (inClaude) {
    bootStep('the saved data', false);
    let db = null; try { db = await window.claude.use('db'); } catch (e) { db = null; }
    Auth.start(db);
    if (!db) { state.rosterMsg = 'The saved roster is not available in this view.'; state.rosterReady = true; refresh(); return; }
    return loadData(db);
  }
  if (FolderStore.supported() && !window.__NOFOLDER__ && storePref() !== 'local') return folderStart();
  bootStep('the data saved in this browser', false);
  startLocal();
}
// ---- where the data lives: a shared folder (the common folder's data folder), or this browser only
const PREF = 'mc-store';
const storePref = () => { try { return sessionStorage.getItem(PREF) || ''; } catch (e) { return ''; } };
function startLocal() { const db = localDb(); state.folder = null; Auth.start(db); loadData(db); }
let folderOn = null, folderNow = null, folderReady = false;
async function folderStart() {
  let h = null, chosen = null;
  bootStep('the browser to find the shared data folder', true);
  try { h = await withTimeout(FolderStore.remembered(), 4000, null); } catch (e) { h = null; }
  if (h && typeof h.queryPermission !== 'function') h = null;   // not a folder (left by something else)
  const on = folderOn = async kind => {
    if (kind === 'local') { try { sessionStorage.setItem(PREF, 'local'); } catch (e) { /* none */ } startLocal(); return; }
    if (kind === 'again') {
      // the browser's question can sit unnoticed (or as an icon in the address bar): the screen says what it waits for
      const f = folderNow || h; if (f) Auth.connect({ state: 'opening', name: f.name, on, ask: true });
      if (f && await FolderStore.permission(f, true)) openFolder(f); else Auth.connect({ state: f ? 'again' : 'new', name: f ? f.name : '', on, msg: f ? 'The browser did not allow the folder. Try again and choose Allow (or "Allow on every visit").' : '' });
      return;
    }
    if (kind === 'pick') {
      let d; try { d = await FolderStore.pick(); } catch (e) {
        // cancelled, or "edit files" not allowed: say so, or the page looks stuck on the same screen
        if (e && e.name === 'AbortError') { Auth.connect({ state: folderNow || h ? 'again' : 'new', name: (folderNow || h || {}).name || '', on, msg: 'No folder was opened. Choose the MC Data folder, then choose Edit files (or Allow) when the browser asks: the tool saves your work there.' }); return; }
        Auth.connect({ state: 'new', on, msg: e && (e.name === 'NotAllowedError' || e.name === 'SecurityError') ? 'This browser is not allowed to open folders on this computer (a company setting). Ask IT to allow it for this file, or use this computer only.' : 'This browser could not open the folder (' + errText(e) + ').' }); return;
      }
      Auth.connect({ state: 'opening', name: d.name, on });
      // a folder that does not answer, or whose data cannot be read yet, says so: it is never offered to be set up again
      const look = dir => withTimeout(FolderStore.inspect(dir).catch(e => ({ kind: 'error', e })), 20000, { kind: 'timeout' });
      const cant = (name, w) => `${w.kind === 'timeout' ? `${name} did not answer` : `Could not read ${name} (${errText(w.e)})`}. If it is in OneDrive or SharePoint, right-click it in File Explorer and choose Always keep on this device; if it is on a network drive, check that it opens in File Explorer. Then choose it again.`;
      let what = await look(d);
      if (what.kind === 'timeout' || what.kind === 'error') { Auth.connect({ state: 'new', on, msg: cant(d.name, what) }); return; }
      if (what.kind !== 'store') {
        let sub = null; try { sub = await withTimeout(d.getDirectoryHandle('MC Data'), 20000, null); } catch (e) { /* no data folder inside */ }
        const w2 = sub ? await look(sub) : null;
        if (w2 && (w2.kind === 'timeout' || w2.kind === 'error')) { Auth.connect({ state: 'new', on, msg: cant(`MC Data in ${d.name}`, w2) }); return; }
        if (w2 && w2.kind === 'store') { d = sub; what = w2; }
      }
      if (what.kind === 'store') { await withTimeout(FolderStore.remember(d), 3000); openFolder(d); return; }
      chosen = d; Auth.connect({ state: what.kind, name: d.name, on }); return;
    }
    if (kind === 'create' || kind === 'makesub') {
      if (!chosen) return;
      try {
        const dir = kind === 'makesub' ? await chosen.getDirectoryHandle('MC Data', { create: true }) : chosen;
        await FolderStore.createStore(dir, ''); await withTimeout(FolderStore.remember(dir), 3000); openFolder(dir);
      } catch (e) { Auth.connect({ state: 'new', on, msg: 'Could not set up the folder (' + ((e && e.message) || e) + '). Check that you may write to it.' }); }
    }
  };
  if (h) {
    bootStep('the browser to allow the shared data folder', true);
    if (await withTimeout(FolderStore.permission(h, false), 4000, false)) { openFolder(h); return; }
    Auth.connect({ state: 'again', name: h.name, on }); return;
  }
  Auth.connect({ state: 'new', on });
}
/** "Choose the data folder again" on the start guard: forget the remembered folder, start over */
window.__mcRepick = async () => { try { await withTimeout(FolderStore.forget(), 2500); } catch (e) { /* none */ } location.reload(); };
function openFolder(h) {
  if (state.db && state.db.folder && state.db.stop) { try { state.db.stop(); } catch (e) { /* none */ } }
  const db = FolderStore.folderDb(h);
  state.folder = { name: h.name }; state.db = db; folderNow = h;
  if (folderOn) Auth.setConnect({ state: 'again', name: h.name, on: folderOn });   // "Change the data folder" on the sign-in screen
  if (!folderReady) {
    folderReady = true;
    Auth.onReady(info => {
      const db = state.db;
      try { db.collection('accounts').onSnapshot(() => Auth.refreshMe(), () => {}); } catch (e) { /* none */ }
      if (info.staff) { loadData(db); setTimeout(() => Auth.autoGrants().catch(() => {}), 1500); }
      else if (info.role === 'agent') loadAgentData(db, info.pid || info.agentPids[0]);
      else { state.rosterReady = true; render(); }
    });
  }
  // the folder must answer before the sign-in: a folder out of reach says so (and is never taken for an empty one). Meanwhile the
  // screen says what it is waiting for, with the seconds, so a slow folder never looks like a page that is stuck
  bootStep(`the shared data folder (${h.name})`, true);
  const fail = msg => { clearInterval(tick); if (Auth.mode() === 'loading' || Auth.mode() === 'connect') Auth.connect({ state: 'again', name: h.name, on: folderOn || (() => location.reload()), msg }); };
  const away = `The data folder ${h.name} is not answering. If it is in OneDrive or SharePoint, right-click it in File Explorer and choose Always keep on this device; if it is on a network drive (or VPN), check that it opens in File Explorer. Then press Open the shared data.`;
  if (Auth.mode() === 'connect' || Auth.mode() === 'loading') Auth.connect({ state: 'opening', name: h.name, on: folderOn || (() => location.reload()) });
  const t0 = Date.now(); let step = 'Checking the folder';
  const tick = setInterval(() => {
    const w = $('connWait'), hp = $('connHelp'); if (!w) { if (Auth.mode() !== 'connect') clearInterval(tick); return; }
    const s = Math.round((Date.now() - t0) / 1000); w.textContent = `${step}… ${s} s`;
    if (hp && s >= 10 && hp.hidden) { hp.hidden = false; hp.textContent = `Still waiting for ${h.name}. If it is in OneDrive or SharePoint, the files may still be downloading to this computer: right-click the folder in File Explorer and choose Always keep on this device. On a network drive, check that it opens in File Explorer.`; }
  }, 1000);
  (async () => {
    const st = await withTimeout(FolderStore.check(h), 20000, 'timeout');
    if (state.db !== db) { clearInterval(tick); return; }   // another folder was opened meanwhile
    if (st === 'timeout') { fail(away); return; }
    if (st === 'notstore') { clearInterval(tick); FolderStore.forget().catch(() => {}); Auth.connect({ state: 'new', on: folderOn, msg: `${h.name} does not hold the tool's data. Choose the data folder (MC Data) in the common folder.` }); return; }
    if (st !== 'ok') { fail(`Could not read the data folder ${h.name} (${st.replace(/^error: /, '')}). Check that you can open it in File Explorer, then press Open the shared data.`); return; }
    step = 'Reading the accounts';
    const r = await withTimeout(Auth.start(db).then(() => 'ok', e => 'error: ' + errText(e)), 45000, 'timeout');
    clearInterval(tick);
    if (state.db !== db) return;
    if (r === 'timeout') fail(away);
    else if (r !== 'ok') fail(`Could not read the accounts in ${h.name} (${r.replace(/^error: /, '')}). Check that you can open the folder in File Explorer, then press Open the shared data.`);
  })();
}
/** the shared data: settings, roster, history, forms… (straight away outside the shared folder; after sign-in inside it) */
async function loadData(db) {
  state.db = db;
  if (db && db.guard) db.guard(lineRefusal);   // the store itself refuses a supervisor's write outside their team (portal.js)
  const poke = busyWatch(db, () => state.rosterReady);   // the "still reading" pill until the first reads are in
  try {
    const snap = await db.doc('config/settings').get(); state.settingsKept = !!snap.exists;   // My work's setup line on the first day (Edition 2.0)
    if (snap.exists) { applySettings(snap.data()); refresh(); }
  } catch (e) { /* defaults stay */ }
  try {
    const snap = await db.doc('config/email').get();
    if (snap.exists) { const d = snap.data() || {}; for (const k of Object.keys(MAIL_DEFAULTS)) if (typeof d[k] === typeof MAIL_DEFAULTS[k]) state.mail[k] = d[k]; if (state.step === 'email') renderEmail(); }
  } catch (e) { /* defaults stay */ }
  try {
    const snap = await db.doc('config/email-inc').get();
    if (snap.exists) { const d = snap.data() || {}; for (const k of Object.keys(INC_DEFAULTS)) if (typeof d[k] === typeof INC_DEFAULTS[k]) state.incMail[k] = d[k]; if (state.step === 'email') renderEmail(); }
  } catch (e) { /* defaults stay */ }
  try { const snap = await db.doc('config/logo').get(); if (snap.exists) { const d = snap.data() || {}; if (typeof d.dataUrl === 'string' && d.dataUrl.startsWith('data:image/')) { state.logo = { dataUrl: d.dataUrl, w: d.w, h: d.h }; logoPx = null; renderBrand(); render(); } } } catch (e) { /* none */ }
  try { const snap = await db.doc('config/attLinks').get(); if (snap.exists) { const d = snap.data() || {}; state.attLinks = new Map((d.links || []).filter(x => x && x.n && x.pid).map(x => [x.n, x.pid])); if (state.attFiles.length) refresh(); } } catch (e) { /* none */ }
  try { const snap = await db.doc('config/nameLinks').get(); if (snap.exists) { loadNameMemo(snap.data()); refresh(); } } catch (e) { /* none */ }
  try { const snap = await db.doc('config/smartlink').get(); if (snap.exists) { state.slList = slListOk(snap.data()); renderSlExport(); } } catch (e) { /* none */ }
  try { const snap = await db.doc('config/ids').get(); if (snap.exists) { const d = snap.data() || {}; if (Array.isArray(d.rows)) { state.idsFile = { name: d.name || 'IDs file', at: d.at || '', rows: d.rows, keep: Array.isArray(d.keep) ? d.keep : [] }; state.idsAuto = true; refresh(); } } } catch (e) { /* none */ }
  if (!state.logo && Auth.team() && Auth.team().logo) { state.logo = Auth.team().logo; render(); }
  watchShared(db);   // history, final results and accounts stay live, so every role sees the same data
  try { const snap = await db.doc('config/scorecards').get(); if (snap.exists) { const d = snap.data() || {}; if (d.teams && typeof d.teams === 'object') { migrateCards(d.teams); state.cards = { base: typeof d.base === 'number' ? d.base : 1000, bases: d.bases && typeof d.bases === 'object' ? d.bases : undefined, teams: d.teams, ...(d.elig && typeof d.elig === 'object' ? { elig: d.elig } : {}), ...(d.count && typeof d.count === 'object' ? { count: Kpi.fromSaved(d.count) } : {}), ...(d.people && typeof d.people === 'object' ? { people: d.people } : {}), ...(Array.isArray(d.log) ? { log: d.log } : {}) }; state.rulesVer++; state.incModelCache = null; refresh(); } } } catch (e) { /* defaults stay */ }
  try { const sn = await db.collection('kpi').get(); sn.docs.forEach(d => { const x = d.data(); if (x && Array.isArray(x.rows)) state.kpiFiles[d.id] = x; }); if (sn.docs.length) refresh(); } catch (e) { /* none */ }
  loadSnaps(); loadAttState();
  try { db.collection('forms').onSnapshot(sn => { state.forms = sn.docs.map(d => ({ ...d.data(), id: d.id })); if (!$('dPerson').hidden) renderPerson(); if (state.ws !== 'build') renderWs(); }, () => {}); } catch (e) { /* none */ }
  db.collection('roster').onSnapshot(snap => {
    state.roster = snap.docs.map(d => ({ _id: d.id, ...d.data() })).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.name).localeCompare(String(b.name)));
    state.rosterReady = true; state.rosterMsg = state.roster.length ? '' : 'Import a workbook that has a Roster sheet (a report made by this tool works), or add people one by one.';
    const ids = new Set(state.roster.map(p => p._id)); for (const id of [...state.sel]) if (!ids.has(id)) state.sel.delete(id);
    if (tableHasFocus()) { state.pendingRender = true; refresh({ table: false }); }
    else refresh();
    poke();
    upRestore();   // the month's saved files back in Build, once a visit
  }, e => { state.rosterMsg = 'The saved roster could not be loaded (' + ((e && e.code) || 'error') + '). Reload the page to try again.'; state.rosterReady = true; refresh(); });
}
function applySettings(d) {
  if (!d) return; const s = state.settings;
  const num = (v, lo, hi) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi ? v : null);
  if (num(d.target, 0, 1) != null) s.target = d.target;
  if (num(d.floor, 0, 1) != null) s.floor = d.floor;
  if (num(d.inactiveMin, 0, 31) != null) s.inactiveMin = Math.round(d.inactiveMin);
  if (Array.isArray(d.dedBrands)) s.dedBrands = d.dedBrands.filter(x => typeof x === 'string');
  if (Array.isArray(d.dedTeams)) s.dedTeams = d.dedTeams.filter(x => typeof x === 'string');
  if (Array.isArray(d.dedRuleTeams)) s.dedRuleTeams = d.dedRuleTeams.filter(x => typeof x === 'string');
  if (d.dedSet === true) {   // the deduction period's days, only once someone set them in Settings (not a default saved by an earlier version)
    if (num(d.dedFrom, 1, 31) != null) s.dedFrom = Math.round(d.dedFrom);
    if (num(d.dedTo, 1, 31) != null) s.dedTo = Math.round(d.dedTo);
    s.dedSet = true;
  }
  if (Array.isArray(d.incFullAdhTeams)) s.incFullAdhTeams = d.incFullAdhTeams.filter(x => typeof x === 'string');
  if (Array.isArray(d.attTplTeams)) s.attTplTeams = d.attTplTeams.filter(x => typeof x === 'string');
  if (typeof d.manager === 'string' && d.manager.trim()) s.manager = d.manager;
  if (typeof d.managerTitle === 'string' && d.managerTitle.trim()) s.managerTitle = d.managerTitle;
  if (Array.isArray(d.noAutoLink)) s.noAutoLink = d.noAutoLink.filter(x => typeof x === 'string');
  if (typeof d.hideNoSched === 'boolean') s.hideNoSched = d.hideNoSched;
}
let setTimer = null;
function persistSettings() {
  $('setSaved').textContent = state.db ? 'Saving…' : 'Not saved in this view';
  if (!state.db) return;
  clearTimeout(setTimer);
  setTimer = setTimeout(() => {
    setTimer = null;   // nothing waiting (View as waits for this before it starts)
    const body = clone(state.settings);
    state.settingsKept = true; queueWrite('config/settings', () => state.db.doc('config/settings').set(body))
      .then(() => { $('setSaved').textContent = savedWhere(); }, e => { $('setSaved').textContent = 'Not saved (' + ((e && e.code) || 'error') + ')'; });
  }, 600);
}
function updatePerson(id, patch, opts = {}) {
  if (!isBuilder()) return;
  const p = state.roster.find(x => x._id === id); if (!p) return;
  const prev = {}; for (const k of Object.keys(patch)) prev[k] = p[k];
  Object.assign(p, patch); outMemo = null;
  if (state.db) queueWrite('roster/' + id, () => state.db.doc('roster/' + id).update(patch));
  if (!opts.quiet) refresh({ table: opts.table ?? false, row: id });
  return prev;
}
function addPerson(body = {}, opts = {}) {
  const order = state.roster.reduce((a, p) => Math.min(a, p.order ?? 0), 0) - 1;
  const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const doc = { name: '', nid: '', brand: 'Virgin', team: 'CC', sys: '', status: 'Active', order, ...body };
  state.roster.unshift({ _id: id, ...doc });
  if (state.db) queueWrite('roster/' + id, () => state.db.doc('roster/' + id).set(doc));
  if (!opts.quiet) refresh();
  return id;
}
function removePeople(ids) {
  const gone = state.roster.filter(p => ids.includes(p._id));
  state.roster = state.roster.filter(p => !ids.includes(p._id));
  ids.forEach(id => state.sel.delete(id));
  if (state.db) for (const id of ids) queueWrite('roster/' + id, () => state.db.doc('roster/' + id).delete());
  refresh();
  return gone;
}
function restorePeople(list) {
  for (const p of list) {
    const { _id, ...doc } = p; state.roster.push(p);
    if (state.db) queueWrite('roster/' + _id, () => state.db.doc('roster/' + _id).set(doc));
  }
  state.roster.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.name).localeCompare(String(b.name)));
  refresh();
}
const rosterRows = () => state.roster.filter(p => normSpace(p.name));
// someone left out of every sheet (their own setting, 22 December 2026: on the roster, but no report counts them, the department's
// VP for one): not in the month's build, its workbooks, the deduction, the emails or the templates, and their rows in a month built
// before them are left out too (monthData)
const sheetRoster = () => rosterRows().filter(p => !p.out);
let outMemo = null;
/** the people left out of every sheet: { ids, names (every spelling they go by), any } */
function outKeys() {
  const sig = `${state.ver}|${state.roster.length}`;
  if (outMemo && outMemo.sig === sig && outMemo.ros === state.roster) return outMemo;   // made again on every count (refresh) and every change of a person
  const ids = new Set(), names = new Set();
  for (const p of state.roster) {
    if (!p.out) continue;
    const id = Core.cleanId((effP(p._id) || p).nid); if (id) ids.add(id);
    for (const n of [p.name, p.sys, ...akaOf(p)]) { const k = normName(n); if (k) names.add(k); }
  }
  outMemo = { sig, ros: state.roster, ids, names, any: ids.size + names.size > 0 }; return outMemo;
}
/** a month's row (or a sheet's line: { id, n }) that is someone left out of every sheet */
const isOutRow = r => { const O = outKeys(); if (!O.any || !r) return false; const id = Core.cleanId(r.id); return (!!id && O.ids.has(id)) || O.names.has(normName(r.n)) || (!!r.gn && O.names.has(normName(r.gn))); };
const savedWhere = () => (state.db && state.db.local ? 'Saved in this browser on this computer' : 'Saved with this page');

// ---------------------------------------------------------------- local storage stand-in for the page database (HTML file opened outside Claude)
function localDb() {
  const KEY = 'wf-db'; let data = {}, persistent = true, ro = null, gate = null;   // ro: the admin's View as preview refuses every write; gate: the reporting line (portal.js) refuses a supervisor's write outside their team
  try { data = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { persistent = false; }
  const listeners = new Map();
  const copy = v => JSON.parse(JSON.stringify(v));
  const save = () => { if (!persistent) return; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { throw { code: 'resource_exhausted', message: 'Browser storage is full' }; } };
  const snapDoc = (id, body) => ({ id, exists: body !== undefined, data: () => (body === undefined ? undefined : copy(body)) });
  const qsnap = c => { const docs = Object.keys(data).filter(k => k.startsWith(c + '/') && !k.slice(c.length + 1).includes('/')).map(k => snapDoc(k.slice(c.length + 1), data[k])); return { docs, size: docs.length, empty: !docs.length }; };
  const emit = path => { const s = path.split('/'), cs = new Set([s[0], s.slice(0, -1).join('/')]); for (const c of cs) (listeners.get(c) || []).forEach(f => setTimeout(() => f(qsnap(c)), 0)); };   // the record's own collection (a sub-collection too) and its top one
  const refuseOut = path => { const why = gate ? gate(path) : ''; if (why) throw { code: 'not_in_team', message: 'Not saved: ' + why }; };
  return {
    local: true, persistent,
    /** every record kept in this browser (WFM team › Data › Export): skip(c) leaves a top collection out */
    dump: async skip => ({ records: Object.entries(data).filter(([p]) => !(skip && skip(p.split('/')[0]))).map(([path, body]) => ({ path, body: copy(body) })), bad: [] }),
    doc: path => ({
      id: path.split('/').pop(), path,
      get: async () => snapDoc(path.split('/').pop(), data[path]),
      set: async body => { if (ro) { ro(path); throw { code: 'preview' }; } refuseOut(path); data[path] = copy(body); save(); emit(path); },
      update: async patch => { if (ro) { ro(path); throw { code: 'preview' }; } refuseOut(path); if (!(path in data)) throw { code: 'invalid_argument' }; Object.assign(data[path], copy(patch)); save(); emit(path); },
      delete: async () => { if (ro) { ro(path); throw { code: 'preview' }; } refuseOut(path); delete data[path]; save(); emit(path); },
    }),
    collection: c => ({
      get: async () => qsnap(c),
      onSnapshot: cb => { if (!listeners.has(c)) listeners.set(c, []); listeners.get(c).push(cb); setTimeout(() => cb(qsnap(c)), 0); return () => { listeners.set(c, (listeners.get(c) || []).filter(f => f !== cb)); }; },
    }),
    readOnly(on, onRefuse) { ro = on ? (p => { try { (onRefuse || (() => {}))(p); } catch (e) { /* none */ } }) : null; },
    /** fn(path): why a write is refused, or '' (the reporting line, set once the data is loaded) */
    guard(fn) { gate = typeof fn === 'function' ? fn : null; },
    resync() { for (const [c, L] of listeners) for (const f of L) setTimeout(() => f(qsnap(c)), 0); },
  };
}

/*@@STORE@@*/
/*@@AUTH@@*/

// ---------------------------------------------------------------- files
let fseq = 0;
/** WFM team › Import takes every file of the month in one drop. The Genesys exports, the attendance sheets and the IDs file fill
    their places as before; every other file is recognised (js/recog.js) and goes where it belongs: the Final EVAL to Quality for its
    month, the old Excel of a month to Results › Reconcile, the incentive data of an open past month to
    the history. A file that could do harm where it lands (the incentive data of a final month, the old deduction workbook as this
    month's attendance, the old final result as the IDs file) or that the tool is not sure of opens the Recognise files panel.
    opts: { recog: a verdict already made, force: the route was chosen in the panel }. */
async function addFiles(list, opts = {}) {
  const rest = [], later = [];
  for (const f of list) {
    if (/\.msg$/i.test(f.name)) { if (await msgJoiningRows(f)) recogFiles([f], 'import'); else importDistributionMsg(f); continue; }
    if (await isInterFile(f)) { importInteractions(f); continue; }
    if (!opts.force && (/^image\//.test(f.type || '') || /\.(png|jpe?g|gif|webp|json|xls)$/i.test(f.name))) { later.push(f); continue; }   // an image, a backup, an old .xls: what is it?
    rest.push(f);
  }
  list = rest;
  if (later.length) recogFiles(later, 'import');
  const items = [...list].map(f => ({ fid: ++fseq, name: f.name, size: f.size, file: f, t0: Date.now() }));
  if (!items.length) return;
  const upBefore = upSnap();   // the saved uploads Build uses before this drop, by slot and attendance sheet
  const snap0 = impSnap(); items.forEach(it => impLogAdd('wait', `Reading ${it.name} (${fmtSize(it.size)})`));
  state.pending.push(...items); renderPending(); renderSteps(); renderImpSide();
  const notes = [];
  if (!opts.force) await loadRecogLearned();
  const parsed = await Promise.all(items.map(async it => {
    let dets, rec = opts.recog || null;
    try {
      const buf = await it.file.arrayBuffer(); dets = await parse(it.name, buf);
      // a file that fills no Genesys slot is recognised too (one more read of a small file): the EVAL, the KPI file, the old Excel, a roster…
      if (!rec && !dets.some(d => KIND_BY[d.kind] && d.data)) { try { const r = await parse(it.name, buf, true, 'recog', recogOpts()); rec = (r && r.rec) || null; } catch (e) { rec = null; } }
    } catch (e) { dets = [{ kind: 'error', sheet: it.name, msg: 'Could not read this file. Save it as .csv or .xlsx and try again.' }]; }
    state.pending = state.pending.filter(p => p.fid !== it.fid); renderPending();
    return { it, dets, rec, inc: History.isIncentive(dets.map(d => d.sheet || '')) || !!(rec && rec.kind === 'incentiveData' && !opts.force) };
  }));
  const route = routeHistory(parsed);   // Genesys exports of other months go to the history, not to this month's slots
  // an export that went whole to another month's history is kept in Saved uploads under that month (the month it has most of)
  const routed = new Map();
  for (const x of parsed) {
    if (!x.routed || x.dets.length || !x.it.file) continue;
    const ds = (route.hist || []).filter(h => h.name === x.it.name), n = {};
    for (const h of ds) for (const mm of History.detMonths(h.d, h.name)) { const kk = ymKey(mm.y, mm.m); n[kk] = (n[kk] || 0) + 1; }
    const best = Object.entries(n).sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0], k1 = best ? best[0] : route.one != null ? ymKey(Math.floor(route.one / 100), route.one % 100) : '';
    if (k1) routed.set(x.it.fid, { k: k1, kinds: [...new Set(ds.map(h => h.d.kind))] });
  }
  // a fingerprint report of another month than Build's is that month's: kept in Saved uploads under its own month (counted when the
  // month is chosen on a page), never counted into Build's month. Into an empty Build it is Build's month (Core.guessMonth reads it).
  const punchK = [];
  if (Object.keys(state.slots).length || state.monthManual) for (const x of parsed) {
    if (x.inc || !x.it.file || x.it.file.__up || x.dets.some(d => KIND_BY[d.kind] && d.data)) continue;
    const pd = x.dets.filter(d => d.kind === 'punches' && d.data); if (!pd.length) continue;
    const pm = Core.punchMonth({ punches: pd.flatMap(d => d.data.punches) }), k1 = pm ? ymKey(pm.y, pm.m) : '';
    if (!k1 || k1 === monthKey()) continue;
    x.dets = x.dets.filter(d => !pd.includes(d) && d.data); x.routed = true; routed.set(x.it.fid, { k: k1, kinds: [], att: true }); punchK.push(k1);
    notes.push({ routed: x.it.name, text: `${x.it.name}: the fingerprint report of ${ymLabel(k1)} → kept with ${ymLabel(k1)}'s saved uploads, not counted into ${ymLabel(monthKey())}. Choose ${ymLabel(k1)} on Results to count it.` });
  }
  let corrN = 0;   // corrections files made: a drop of nothing else keeps their own message (with its Undo)
  const old = [], ask = [], ASK = ['toolReport', 'roster', 'joining', 'scorecard', 'distribution', 'logo', 'rbHistory', 'dailyCalls', 'dailySm', 'dailyQueue', 'tickets', 'wfmDaily', 'inter'];
  for (const x of parsed) {
    const { it } = x, R = x.rec, k = R && R.month ? ymKey(R.month.y, R.month.m) : '';
    if (x.inc) {
      // the incentive data of a final month, of a month the tool built, or of the month being built would replace it: you choose
      if (!opts.force && k && (monthLocked(k) || k === monthKey() || (state.history[k] && (state.history[k].tool || state.history[k].auto)))) { ask.push(x); continue; }
      await addHistoryFile(it, notes); continue;
    }
    if (x.routed && !x.dets.length) continue;
    if (R && !opts.force) {
      const K = Recog.KINDS[R.kind];
      if (K && K.old) { old.push(x); continue; }   // the old Excel of a month: Results › Reconcile with the old Excel
      if (R.kind === 'evalBook') { if (await tryEvalFile(it, notes, k || undefined)) continue; }
      else if (R.kind === 'kpiFile') { if (await tryKpiFile(it, notes)) continue; }
      else if (R.kind === 'corrections') { if (await tryCorrFile(it, notes, k || undefined)) { corrN++; continue; } }   // the month's data, typed in one go (js/portal.js)
      else if (R.kind === 'scorecard' && it.file && await kdefsFile(it.file)) { notes.push({ routed: it.name, text: `${it.name}: every role's scorecard → Settings › Scorecards (each change shown first, nothing applied yet)` }); continue; }
      else if (ASK.includes(R.kind) || (R.level === 'unsure' && R.kind !== 'unknown' && !x.dets.some(d => (d.kind === 'attendance' && d.data) || (d.kind === 'roster' && d.data && looksLikeIds(d))))) { ask.push(x); continue; }   // a file it does not know stays in Other files, with What is it?
    }
    if (/\.(xlsx|xlsm)$/i.test(it.name) && !x.dets.some(d => KIND_BY[d.kind] || (d.kind === 'attendance' && d.data)) && await tryEvalFile(it, notes)) continue;
    if (/\.(xlsx|xlsm|csv)$/i.test(it.name) && !x.dets.some(d => KIND_BY[d.kind] || (d.kind === 'attendance' && d.data)) && await tryKpiFile(it, notes)) continue;
    place(it, x.dets, notes, R);
    if (!state.monthManual) { const g = Core.guessMonth(allDets()); state.y = g.y; state.m = g.m; }
  }
  const canCmp = RC_ROUTE.compare.can();
  for (const x of old) notes.push({ routed: x.it.name, text: `${x.it.name}: ${x.rec.label}${x.rec.month ? ` of ${ymLabel(ymKey(x.rec.month.y, x.rec.month.m))}` : ''} → ${canCmp ? 'Results › Reconcile with the old Excel' : 'you choose where it goes'}` });
  for (const x of ask) notes.push({ routed: x.it.name, kind: 'info', text: `${x.it.name}: ${x.rec ? x.rec.label : 'not recognised'} → you choose where it goes` });
  const gh = route.hist.length ? applyGenesysHistory(route.hist, route.W) : null;
  refresh(); impLogAfter(items, snap0, notes);
  upAfterDrop(items, upBefore, routed);   // each export and attendance sheet is kept (WFM team › Import › Saved uploads)
  if (corrN && corrN === items.length) return;   // only corrections: their own message stays, with its Undo
  const bad = notes.filter(n => n.bad).length, replaced = notes.filter(n => n.replaced).map(n => n.replaced), sum = notesSummary();
  const kpiN = notes.filter(n => n.kpi).map(n => n.kpi), evN = notes.filter(n => n.evalK).map(n => n.evalK), idsN = notes.filter(n => n.ids).length, histK = [...new Set(notes.filter(n => n.hist).map(n => n.hist))].sort();
  // one line for a drop of every kind: '9 files: 4 Genesys exports, 2 attendance sheets, the Final EVAL for Sep 2026 → Quality, 2 old Excel files → Results'
  const gen = items.filter(it => Object.values(state.slots).some(v => v && v.fid === it.fid)).length, att = items.filter(it => state.attFiles.some(f => f.name === it.name)).length;
  const kinds = [gen && plural(gen, 'Genesys export'), att && plural(att, 'attendance sheet'), idsN && 'the IDs file', kpiN.length && 'the KPI file', ...evN.map(k => `the Final EVAL for ${ymLabel(k)} → Quality`), ...[...new Set(punchK)].map(k => `the fingerprint report of ${ymLabel(k)} → kept with ${ymLabel(k)}'s saved uploads (choose ${ymLabel(k)} on Results to count it)`), histK.length && `${histK.map(ymLabel).join(', ')} → the history`, old.length && `${plural(old.length, 'old Excel file')} → ${canCmp ? 'Results' : 'for you to place'}`, ask.length && `${plural(ask.length, 'file')} for you to place`].filter(Boolean);
  const head = kinds.length > 1 || old.length || ask.length || evN.length || punchK.length ? `${plural(items.length, 'file')}: ${kinds.join(', ')}${bad ? `, ${bad} not recognised` : ''}${replaced.length ? `. Replaced ${replaced.join(', ')}` : ''}${gh ? '. ' + ghistText(gh) : ''}`
    : (replaced.length ? `Replaced ${replaced.join(', ')}` : bad ? `${plural(items.length - bad, 'file')} read, ${bad} not recognised` : `${plural(items.length, 'file')} read`) + (idsN && state.idsLog.length ? `. ${plural(state.idsLog.length, 'National ID')} added to the roster from the IDs file` : '') + (histK.length ? `. Added ${histK.map(ymLabel).join(', ')} to the history (Review › History)` : '') + (gh ? '. ' + ghistText(gh) : '') + (kpiN.length ? `. KPI file for ${MONTH_LONG[state.m - 1]}: ${kpiN.join('; ')}` : '');
  toast(sum ? `${head}. Checked: ${sum}.` : `${head}.`, sum ? { label: 'Open', fn: openNotes } : old.length && canCmp ? { label: 'Open Results', fn: () => { if (state.reconGo && wsMonths().includes(state.reconGo)) state.wsMonth = state.reconGo; setWs('results'); setTimeout(() => { const el = $('reconCard'); if (el) el.scrollIntoView({ block: 'start' }); }, 80); } } : null);
  if (old.length) { if (canCmp) cmpFiles(old.map(x => x.it.file), '', { stay: true }); else recogOpen(old.map(x => ({ file: x.it.file, v: x.rec })), 'import'); }
  if (ask.length) recogOpen(ask.map(x => ({ file: x.it.file, v: x.rec || Recog.verdictOf(x.it.name, 'unknown', { level: 'unsure', confidence: 0, reasons: ['Its columns match none of the files the tool reads'] }) })), 'import');
}
function place(it, dets, notes, rec) {
  const mine = {};
  if (rec && rec.kind === 'oldDeductionBook') dets = dets.filter(d => d.kind !== 'attendance');   // never this month's attendance unless chosen in the panel
  if (placeAttendance(it, dets)) { dets = dets.filter(d => (d.kind !== 'attendance' && d.kind !== 'punches') || !d.data); state.others = state.others.filter(o => o.name !== it.name); if (!dets.length) return; }
  const idOk = !rec || ['ids', 'roster', 'unknown'].includes(rec.kind) || rec.level === 'unsure';   // the old final result is never the IDs file
  const idd = idOk ? dets.find(d => d.kind === 'roster' && d.data && looksLikeIds(d)) : null;
  if (idd && !dets.some(d => KIND_BY[d.kind])) { placeIds(it, idd); notes.push({ ids: it.name }); state.others = state.others.filter(o => o.name !== it.name); return; }
  for (const d of dets) {
    if (KIND_BY[d.kind] && d.data) {
      d._uid = ++uid;
      if (mine[d.kind]) { mine[d.kind].dets.push(d); continue; }
      const old = state.slots[d.kind];
      if (old) notes.push({ replaced: `${KIND_BY[d.kind].title} (${old.name})` });
      mine[d.kind] = state.slots[d.kind] = { fid: it.fid, name: it.name, size: it.size, dets: [d] };
    } else {
      const bad = d.kind === 'error' || d.kind === 'unknown';
      if (bad) notes.push({ bad: true });
      state.others.push({ fid: it.fid, name: it.name, kind: d.kind, sheet: d.sheet, msg: d.msg || '', det: d, file: it.file });
    }
  }
  for (const k of Object.keys(mine)) mine[k].info = slotScan(k, mine[k].dets);
  // a file that now fills a slot replaces any earlier "other" entry with the same name
  if (Object.keys(mine).length) state.others = state.others.filter(o => o.fid === it.fid || o.name !== it.name);
}
function slotScan(kind, dets) {
  const months = new Map(); let lo = Infinity, hi = -Infinity, rows = 0; const agents = new Set();
  const bump = t => { const x = dd(t); const k = x.y * 100 + x.m; months.set(k, (months.get(k) || 0) + 1); if (t < lo) lo = t; if (t > hi) hi = t; };
  let days = [], withVal = 0, withAht = 0, month = null;
  for (const d of dets) {
    const D = d.data;
    if (kind === 'schedule' || kind === 'timeline') { rows += D.segs.length; D.segs.forEach(x => { agents.add(normName(x.name)); bump(x.s); }); if (D.month) month = D.month; }
    if (kind === 'adhGenesys') { rows += D.people.length; D.people.forEach(p => { agents.add(normName(p.name)); p.days.forEach(([day, v]) => { if (Core.adhVal(v) != null) withVal++; }); }); if (D.people[0]) days = D.people[0].days.map(x => x[0]); }
    if (kind === 'aht') { rows += D.people.length; D.people.forEach(p => { agents.add(normName(p.name)); if (p.sec != null) withAht++; }); if (D.month) month = D.month; }
    if (kind === 'perf') { rows += D.rows.length; D.rows.forEach(p => agents.add(normName(p.name))); if (D.month) month = D.month; }
  }
  return { rows, agents: agents.size, months, lo, hi, days, withVal, withAht, month };
}
const allDets = () => [...KINDS, ...XKINDS].flatMap(k => (state.slots[k.kind] ? state.slots[k.kind].dets : []));
function slotView(kind) {
  const s = state.slots[kind]; if (!s) return null;
  const I = s.info, Y = state.y, M = state.m, ND = Core.daysIn(Y, M), mk = Y * 100 + M, ML = MONTH_LONG[M - 1];
  const warns = [], kv = []; let bad = false;
  kv.push([I.agents, 'agents']);
  if (kind === 'adhGenesys') {
    const D0 = s.dets[0] && s.dets[0].data;
    if (D0 && D0.multi) {   // several months in one export: the selected month is used
      const key = Y + '-' + M, ms = D0.months || [];
      I.days = D0.people.length ? (D0.people[0].byMonth[key] || []).map(x => x[0]) : [];
      I.withVal = D0.people.reduce((t, p) => t + (p.byMonth[key] || []).filter(([, v]) => Core.adhVal(v) != null).length, 0);
      if (ms.length > 1) warns.push(`Covers ${MON[ms[0].m - 1]} ${ms[0].y} – ${MON[ms[ms.length - 1].m - 1]} ${ms[ms.length - 1].y}; only ${ML} is used here. The other full months go to the history.`);
      if (!ms.some(x => x.y === Y && x.m === M)) { warns.push(`No ${ML} ${Y} in this export.`); bad = true; }
    }
    const mx = I.days.length ? Math.max(...I.days) : 0, mn = I.days.length ? Math.min(...I.days) : 0;
    kv.push([I.rows, 'rows'], [I.days.length ? `${mn}–${mx}` : '–', 'days']);
    if (mx > ND) warns.push(`Has ${mx} day columns but ${ML} has ${ND} days. Days after ${ND} are not used.`);
    else if (mx && mx < ND) warns.push(`Has ${mx} day columns but ${ML} has ${ND} days. The other days show as NA.`);
    if (!I.withVal) { warns.push('No adherence values found.'); bad = true; }
  } else if (kind === 'aht') {
    kv.push([I.rows, 'rows'], [I.month ? `${MON[I.month.m - 1]} ${I.month.y}` : '–', 'month']);
    if (I.month && (I.month.y !== Y || I.month.m !== M)) warns.push(`The report is for ${MONTH_LONG[I.month.m - 1]} ${I.month.y}, but the selected month is ${ML} ${Y}.`);
    if (!I.withAht) { warns.push('No Avg Handle values found.'); bad = true; }
  } else if (kind === 'perf') {
    const D0 = s.dets[0].data, mm = (D0.months || []).find(x => x.y === Y && x.m === M), rows = mm ? Core.perfMonth(D0, Y, M) : [];
    const on = new Set(rosterRows().map(p => normName(normSpace(p.sys) ? p.sys : p.name))), matched = rows.filter(r => on.has(normName(r.name))).length;
    kv.length = 0; kv.push([rows.length, 'agents'], [matched, 'matched'], [I.month ? `${MON[I.month.m - 1]} ${I.month.y}` : '–', 'month']);
    if (!mm) { warns.push(`No ${ML} ${Y} in this export${I.month ? ` (it is for ${MONTH_LONG[I.month.m - 1]} ${I.month.y})` : ''}. Other months go to the history.`); bad = true; }
    else if (!mm.full) warns.push(`Covers only part of ${ML}. The numbers are for the days in the export.`);
    if (D0.months.length > 1) warns.push(`Has ${plural(D0.months.length, 'month')}; only ${ML} is used here. The other full months go to the history.`);
    if (D0.skipped) warns.push(`${plural(D0.skipped, 'row')} cover more than one month and cannot be split, so they are left out.`);
  } else {
    const inMonth = I.months.get(mk) || 0, yr = dd(I.lo).y !== dd(I.hi).y;
    kv.push([I.rows.toLocaleString('en-US'), 'rows'], [I.rows ? `${fmtDay(I.lo, yr)} – ${fmtDay(I.hi, yr)}` : '–', 'dates']);
    if (!inMonth) { warns.push(`No rows in ${ML} ${Y}. Check the month in Settings.`); bad = true; }
    else if (I.months.size > 1) warns.push(`Covers ${fmtDay(I.lo, yr)} – ${fmtDay(I.hi, yr)}; only ${ML} is used (${inMonth.toLocaleString('en-US')} rows).`);
    if (kind === 'timeline' && I.month && (I.month.y !== Y || I.month.m !== M)) warns.push(`The report interval starts in ${MONTH_LONG[I.month.m - 1]} ${I.month.y}, but the selected month is ${ML} ${Y}.`);
  }
  return { s, warns, kv, bad };
}

// ---------------------------------------------------------------- derived data
function refresh(o = {}) {
  outMemo = null; const dets = allDets(), ad = attDets(), ros = sheetRoster(), OUT = outKeys();
  loadAttState();
  state.ctx = dets.length || ad.length ? Glue.makeContext(dets, ros, state.settings, state.y, state.m, OUT.names) : null;   // the people left out of every sheet: not counted, their export rows set aside
  state.attRes = null; state.incModelCache = null; state.ctxEditsSig = null;
  if (state.ctx) {   // the supervisors' sheets and templates for the people they list, Genesys for everyone else (CC and SM), with the supervisors' corrections
    watchAttEdits(monthKey()); state.ctxEditsSig = attEditsSig(monthKey());   // the corrections this count has: new ones count the month again
    const A = autoAttendance(state.ctx);
    if (ad.length) {
      const nm = list => new Map(list.map(x => [normName(x.name), x.days]));
      const R = Att.merge(ad, ros, { y: state.y, m: state.m, undo: state.attUndo, picks: state.attPicks, links: state.attLinks, adh: nm(state.ctx.rawAdh), sched: nm(state.ctx.rawSched), floor: state.settings.floor });
      if (OUT.any) R.unmatched = R.unmatched.filter(u => !isOutRow({ n: u.name, id: u.idRaw }));   // a sheet's line for someone left out of every sheet: set aside, not "not on the roster"
      const fills = new Map(R.idFills.map(f => [f.pid, f.id]));
      if (fills.size) state.ctx.roster = state.ctx.roster.map(p => (fills.has(p._id) ? { ...p, nid: fills.get(p._id) } : p));
      overlayAttEdits(R.byPerson);
      state.attRes = A ? withGenesys(R, A) : R;
    } else if (A) state.attRes = A;
    if (state.attRes) state.ctx.attendance = state.attRes.byPerson;
    const EX = attEditsOf(monthKey()); state.ctx.dedExc = new Map();   // the exceptions sent after the review, for the workbook's Deduction sheet
    if (EX) for (const [pid, ed] of EX) { const X = excOfEdits(ed, state.m); if (X) state.ctx.dedExc.set(pid, X); }
  }
  state.perf = perfNow();
  state.model = state.ctx ? computeModel(state.ctx) : null;
  state.review = attachReview();
  state.byId = new Map((state.model || []).map(x => [x.p._id, x]));
  state.kpi = computeKpi();
  state.issues = computeIssues();
  if (!o.noAuto && autoLinkNames()) { refresh({ ...o, noAuto: true }); toast(`${plural(state.autoLinks.length, 'roster name')} matched to the Genesys name automatically`, { label: 'See', fn: openNotes }); return; }
  state.idSync = state.rosterReady ? idSync() : null;
  if (state.idSync && state.idsAuto && rosterRows().length) { state.idsAuto = false; if (applyIdFills(state.idSync)) { setTimeout(() => refresh(), 0); } }
  state.dups = dupGroups(); state.dupIds = new Set(state.dups.flatMap(g => g.pids));
  state.notes = computeNotes();
  state.ver++;
  render(o);
  scheduleAutoSave();
  lvPlanSoon();   // the schedule's annual leave, kept by month for the leave balances
  publishSupervisors();
  notify();
  if (!$('dNotes').hidden) renderNotes();
}
/** the Daily WFM & Performance Review's measures for each employee, added up over the month (needs Schedule and Agent Status Timeline) */
const WF_T = () => ({ ...History.REVIEW_T, adhTarget: state.settings.target });
let reviewMemo = null;
function attachReview() {
  const S = state.slots.schedule, TL = state.slots.timeline;
  if (!state.model) return null;
  for (const m of state.model) { m.wf = null; m.wfDays = null; }
  if (!S || !TL) return null;
  const key = S.dets.map(d => d._uid).join(',') + '|' + TL.dets.map(d => d._uid).join(',') + '|' + state.y + '-' + state.m;
  if (!reviewMemo || reviewMemo.key !== key) reviewMemo = { key, R: Core.computeDayReview(S.dets, TL.dets, state.y, state.m) };
  const R = reviewMemo.R, TH = WF_T(), raw = new Map(state.ctx.rawAdh.map(x => [normName(x.name), x.days]));
  let n = 0;
  for (const m of state.model) {
    const rv = R.get(m.ek); if (!rv) continue;
    const ad = raw.get(m.ek), pf = m.pf || {};
    m.wfDays = rv.days.map(o => Core.judgeDay(o, ad ? ad[o.day - 1] ?? null : null, TH));
    m.wf = Core.reviewMonth(m.wfDays, TH, { aht: m.aht, ans: pf.ans ?? null, hnd: pf.hnd ?? null, tHold: pf.tHold ?? null, rona: pf.rona ?? null });
    if (!m.wf.shifts) { m.wf = null; continue; }
    const handle = pf.pAht != null && pf.hnd ? pf.pAht * pf.hnd : null;
    m.wf.occ = handle != null && m.wf.logged > 0 ? handle / (m.wf.logged * 60) : null;
    if (m.sch && m.act) { let ded = 0, base = 0; m.sch.forEach((sv, i) => { const av = m.act[i]; if (sv == null || av == null || av === 0) return; ded += Math.max(0, sv - av); base += sv; }); m.wf.conf = base > 0 ? 1 - ded / base : null; }
    n++;
  }
  return n ? { n, T: TH } : null;
}
/** this month's performance per agent: the Performance export on Import, else what the history holds for this month */
function perfNow() {
  const s = state.slots.perf, Y = state.y, M = state.m;
  if (s) {
    const D = s.dets[0].data, mm = (D.months || []).find(x => x.y === Y && x.m === M);
    if (mm) { const rows = s.dets.flatMap(d => Core.perfMonth(d.data, Y, M)); return { src: s.name, media: D.media || '', full: mm.full, rows, byName: new Map(rows.map(r => [normName(r.name), r])), byId: new Map() }; }
  }
  const rec = state.history[ymKey(Y, M)];
  const rows = rec ? rec.rows.filter(r => r.hnd != null || r.ans != null) : [];
  if (!rows.length) return null;
  return { src: 'the history', media: rec.pmedia || '', full: true, rows, byName: new Map(rows.map(r => [normName(r.n), r])), byId: new Map(rows.filter(r => r.id).map(r => [r.id, r])) };
}
function computeModel(ctx) {
  const set = ctx.settings, ND = Core.daysIn(ctx.year, ctx.month);
  const first = list => { const m = new Map(); for (const x of list) { const k = normName(x.name); if (!m.has(k)) m.set(k, x); } return m; };
  const A = first(ctx.rawAdh), H = first(ctx.rawAht), S = first(ctx.rawSched), T = first(ctx.rawActual);
  const tl = new Set((state.slots.timeline ? state.slots.timeline.dets : []).flatMap(d => d.data.agents.map(normName)));
  const anyAdh = !!state.slots.adhGenesys, anyAht = !!state.slots.aht, anySch = !!state.slots.schedule, anyTl = !!state.slots.timeline, PF = state.perf;
  const EX = attEditsOf(ymKey(ctx.year, ctx.month));   // the exceptions sent after the review: their minutes come off the deduction
  return ctx.roster.map(p => {
    const exp = normSpace(normSpace(p.sys) ? p.sys : p.name), ek = normName(exp);
    const a = A.get(ek), h = H.get(ek), s = S.get(ek), t = T.get(ek);
    const adh = a ? a.days.map(v => (typeof v === 'number' && v >= set.floor ? v : null)) : null;
    const valid = adh ? adh.filter(v => v != null) : [];
    const avg = valid.length ? valid.reduce((x, y) => x + y, 0) / valid.length : null;
    const status = p.status === 'Inactive' ? 'Inactive' : 'Active';
    const at = ctx.attendance && ctx.attendance.get(p._id), attC = at && at.filled ? Att.counts(at.days, at.tardyFile) : null;
    const attended = attC ? attC.worked : valid.length;
    // no schedule this month: the schedule export has no day for them and no attendance was filled (left out when the setting is on)
    const noSched = anySch && !(set.incFullAdhTeams || []).includes(normSpace(p.team)) && (!s || s.days.every(v => v == null)) && !(at && at.days && at.days.some(v => v != null && v !== ''));   // a team with no Genesys data (Settings) never
    const shown = (status !== 'Inactive' || attended >= Math.max(1, set.inactiveMin)) && !(noSched && set.hideNoSched !== false);   // an inactive person with no attended day this month is never in them (22 December 2026)
    const inDed = shown && set.dedBrands.includes(normSpace(p.brand)) && set.dedTeams.includes(normSpace(p.team));
    const sch = s ? s.days : null, act = t ? t.days : null, X = EX ? excOfEdits(EX.get(p._id), ctx.month) : null;
    const actX = act && X ? act.map((av, i) => excAct(sch ? sch[i] : null, av, X.exc[i])) : act;   // the Actual with the exceptions counted as worked (act stays as Genesys has it)
    const diff = Array.from({ length: ND }, (_, i) => { const sv = sch ? sch[i] : null, av = actX ? actX[i] : null; return sv == null || av == null ? null : av === 0 ? 0 : Math.max(0, sv - av); });
    const ded = inDed ? diff.reduce((x, y) => x + (y || 0), 0) : null;
    const found = { adh: !!a, aht: !!h, sch: !!s, tl: tl.has(ek) };
    const pid = Core.cleanId(p.nid), pf = PF ? PF.byName.get(ek) || (pid && PF.byId.get(pid)) || PF.byName.get(normName(p.name)) || null : null;
    return { p, exp, ek, adh, avg, days: valid.length, status, attended, shown, noSched, inDed, sch, act, actX, exc: X, diff, ded, aht: h ? h.sec : null, found, pf,
      any: found.adh || found.aht || found.sch || found.tl, files: { adh: anyAdh, aht: anyAht, sch: anySch, tl: anyTl } };
  });
}
function suggestFor(name, where) {
  const k = normName(name), own = (state.model || []).find(m => normName(m.p.name) === k && normSpace(m.p.sys) && normName(m.p.sys) !== k);
  if (own) return { p: own.p, alias: true };   // the export name is this person's roster name: their system name points elsewhere
  let best = null, bs = 0, second = null, ss = 0;
  for (const m of state.model || []) {
    if (where.some(w => m.found[w])) continue;    // already matched in that export
    const s = Math.max(Core.nameScore(name, m.p.name), normSpace(m.p.sys) ? Core.nameScore(name, m.p.sys) : 0);
    if (s > bs) { second = best; ss = bs; bs = s; best = m.p; } else if (s > ss) { ss = s; second = m.p; }
  }
  if (bs < 0.6) return null;
  return bs - ss > 0.04 ? { p: best } : { several: [best, second].filter(Boolean) };   // two people fit (almost) as well: no one-click link
}
function computeIssues() {
  const c = state.ctx; if (!c) return [];
  const g = new Map();
  const add = (list, w) => { for (const n of list) { const k = normName(n); if (state.ignored.has(k) || isNotOurs(k)) continue; if (!g.has(k)) g.set(k, { name: n, key: k, where: [] }); if (!g.get(k).where.includes(w)) g.get(k).where.push(w); } };
  add(c.checks.adh, 'adh'); add(c.checks.aht, 'aht'); add(c.checks.sched, 'sch');
  const list = [...g.values()].sort((a, b) => a.name.localeCompare(b.name));
  list.forEach(x => { const g = suggestFor(x.name, x.where); x.sugg = g && g.p ? g.p : null; x.alias = !!(g && g.alias); x.several = g && g.several ? g.several : null; });
  return list;
}

// ---------------------------------------------------------------- render
const tableHasFocus = () => !!(document.activeElement && $('roster').contains(document.activeElement));
function render(o = {}) {
  if (state.ws !== 'build') { renderWs(); if (!$('dPerson').hidden && state.personId) renderPerson(); return; }
  renderHeader(); renderSteps();
  if (state.step === 'import') renderImport();
  if (state.step === 'review') {
    renderBadges();
    if (state.tab === 'people') {
      if (state.rf === 'dup') renderDupPanel();
      else if (state.pview === 'cards') renderPeopleCards();
      else if (o.table === false && o.row) renderRow(o.row); else if (o.table !== false && !tableHasFocus()) renderRoster(); else if (o.table !== false) state.pendingRender = true;
      renderPeopleFilters(); renderPeopleMeta();
    }
    if (state.tab === 'checks') renderChecks();
    if (state.tab === 'issues') renderIssues();
    if (state.tab === 'preview') renderPreview();
    if (state.tab === 'history') renderHistory();
    if (state.tab === 'kpi') renderKpiTab();
  }
  if (state.step === 'export') renderExport();
  if (state.step === 'email') renderEmail();
  if (!$('dPerson').hidden && state.personId) renderPerson();
  setSave(); renderToday(); renderCsat();
  requestAnimationFrame(() => { if (state.ws === 'build') introPlay($('v-' + state.step)); });
}
function renderHeader() {
  $('monthBtn').textContent = monthLabel();
  $('monthBtn').setAttribute('aria-label', `Month: ${MONTH_LONG[state.m - 1]} ${state.y}. Open settings to change it.`);
  const ready = canBuild();
  $('buildTop').disabled = !ready || state.building;
  $('buildTop').title = ready ? `Build ${fileNameOut()}` : buildBlocker();
}
const nSlots = () => KINDS.filter(k => state.slots[k.kind]).length;
const freshBuild = () => state.built && state.built.ver === state.ver;
function renderSteps() {
  const n = nSlots(), iss = state.issues.length;
  $('sub-import').textContent = state.pending.length ? `Reading ${plural(state.pending.length, 'file')}…` : state.attFiles.length ? `${n}/4 exports · ${state.attFiles.length} attendance` : `${n} of 4 exports`;
  $('sub-review').textContent = !state.ctx ? `${plural(rosterRows().length, 'person', 'people')}` : iss ? `${plural(iss, 'name issue')}` : 'Names match';
  $('sub-export').textContent = state.built ? (freshBuild() ? 'Downloaded' : 'Changed since build') : canBuild() ? 'Ready to build' : 'Needs files';
  const md = state.mailDone[`${state.mailKind}-${state.mailStage}`];   // the tool never sends: the step says what was done, and when
  $('sub-email').textContent = md ? `${md.how || 'Copied'} ${md.at || ''} · ${state.mailKind === 'inc' ? 'incentive' : 'deduction'} ${state.mailStage === 'final' ? 'final' : 'review'}`.replace(/\s+·/, ' ·') : `${state.mailKind === 'inc' ? 'Incentive' : 'Deduction'} ${state.mailStage === 'final' ? 'final' : 'review'}`;
  document.querySelectorAll('.step').forEach(b => {
    const s = b.dataset.step;
    const done = s === 'import' ? n === 4 : s === 'review' ? !!state.ctx && !iss : s === 'export' ? !!freshBuild() : !!state.mailDone[`${state.mailKind}-${state.mailStage}`];
    b.classList.toggle('done', done);
    b.querySelector('.n').innerHTML = done ? '<svg aria-hidden="true"><use href="#i-check"/></svg><span class="sr">done</span>' : String(STEPS.indexOf(s) + 1);
    if (s === state.step) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  renderRing();
  moveThumb(document.querySelector('.steps'), '.step[aria-current="page"]');
  renderWfmHead();   // the WFM team page's tabs: the step now, and what each needs
}
function renderBadges() {
  const ck = checkNotes().filter(n => n.sev === 'decide' || n.sev === 'warn').length, bc = $('bChecks'); bc.textContent = ck; bc.classList.toggle('n', ck > 0); bc.setAttribute('aria-label', plural(ck, 'check') + ' to look at');
  $('bPeople').textContent = rosterRows().length; $('bHist').textContent = Object.keys(state.history).length; $('bKpi').textContent = state.kpi.size;
  const b = $('bIssues'); b.textContent = state.issues.length; b.classList.toggle('n', state.issues.length > 0);
  b.setAttribute('aria-label', plural(state.issues.length, 'issue'));
}

// ---- import
function renderImport() { renderPending(); renderResolve(); renderSlots(); renderAttCard(); renderIdsCard(); renderKpiCard(); renderOthers(); renderImportNote(); renderImpSide(); renderUploads(); impGroups(); $('drop').classList.toggle('slim', KINDS.some(k => state.slots[k.kind])); }
/** the Import page in the order the month is put together: 1 the exports, 2 the attendance, 3 the IDs and KPI inputs (a heading
    only when one of them is on the page) */
function impGroups() { const g = $('impG3'); if (g) g.hidden = ['idsCard', 'kpiCardImp', 'csatImp'].every(id => $(id).hidden); }
function renderPending() {
  Busy.set('parse', state.pending.length ? `Reading ${plural(state.pending.length, 'file')}…` : '');
  $('pending').innerHTML = state.pending.map(p => `<li><div class="row"><b>${esc(p.name)}</b><span>${fmtSize(p.size)}</span></div><div class="progress" role="progressbar" aria-label="Reading ${esc(p.name)}"><i></i></div><div class="hint">Reading and recognising the columns…</div></li>`).join('');
}
function renderSlots() {
  $('slots').innerHTML = [...KINDS, ...XKINDS].map(k => {
    const v = slotView(k.kind);
    if (!v) return `<article class="slot${k.optional ? ' opt' : ''}" aria-label="${esc(k.title)}: ${k.optional ? 'optional' : 'waiting'}">
      <div class="top"><div class="ttl"><span class="ico"><svg><use href="#i-file"/></svg></span><h3>${esc(k.title)}</h3></div><span class="pill">${k.optional ? 'Optional' : 'Waiting'}</span></div>
      <div class="uxhelp slothelp"><div class="hint">${esc(k.what)}. Expected columns:</div><div class="cols">${esc(k.cols)}</div></div>
      <div class="acts"><button class="btn sm" data-pick>Choose file</button></div></article>`;
    const pill = v.bad ? '<span class="pill bad">Check</span>' : v.warns.length ? `<span class="pill warn">${plural(v.warns.length, 'note')}</span>` : '<span class="pill good">Ready</span>';
    const sheets = v.s.dets.map(d => d.sheet).filter(s => s && s !== v.s.name);
    return `<article class="slot ${v.bad ? 'error' : 'ready'}${v.bad || v.warns.length ? '' : ' slim'}" aria-label="${esc(k.title)}: ${v.bad ? 'needs a check' : 'ready'}">
      <div class="top"><div class="ttl"><span class="ico"><svg><use href="#${v.bad ? 'i-alert' : 'i-check'}"/></svg></span><h3>${esc(k.title)}</h3></div>${pill}</div>
      <div><div class="fname">${esc(v.s.name)}</div><div class="meta">${fmtSize(v.s.size)}${sheets.length ? ' · sheet ' + esc(sheets.join(', ')) : ''}</div></div>
      <div class="kv">${v.kv.map(([b, s]) => `<div><b>${esc(b)}</b><span>${esc(s)}</span></div>`).join('')}</div>
      ${v.warns.length ? `<ul class="warns">${v.warns.map(w => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
      <div class="acts"><button class="btn sm" data-pick>Replace</button><button class="btn sm ghost" data-unslot="${k.kind}">Remove</button></div></article>`;
  }).join('');
}
const OTHER = { roster: 'Roster sheet', attendance: 'Attendance grid', adhGrid: 'Adherence grid', ignored: 'Not used', unknown: 'Not recognised', error: 'Could not read' };
function renderOthers() {
  $('othersWrap').hidden = !state.others.length;
  $('others').innerHTML = state.others.map((o, i) => {
    const cls = o.kind === 'error' || o.kind === 'unknown' ? 'bad' : o.kind === 'roster' ? 'info' : 'warn';
    const msg = o.kind === 'roster' ? 'Has a Roster sheet. Load it into the roster instead of an export.'
      : o.kind === 'attendance' ? 'Looks like attendance, but no day columns with dates were found.'
      : o.kind === 'adhGrid' ? 'Looks like a finished adherence sheet. Drop the Genesys Monthly Adherence export instead.'
      : o.kind === 'unknown' ? 'The columns do not match any of the four Genesys exports.' : o.msg;
    return `<li><b>${esc(o.name)}</b><span class="pill ${cls}">${esc(OTHER[o.kind] || o.kind)}</span><span class="subtle">${esc(msg)}</span><span class="spacer"></span>
      ${o.kind === 'roster' ? `<button class="btn sm" data-roster-other="${i}">Import as roster</button>` : ''}${o.file && o.kind !== 'roster' ? `<button class="btn sm" data-recog-other="${i}">What is it?</button>` : ''}<button class="btn sm ghost" data-unother="${i}">Remove</button></li>`;
  }).join('');
}
function renderImportNote() {
  const miss = KINDS.filter(k => !state.slots[k.kind]).map(k => k.title);
  $('importNote').textContent = !miss.length ? `All four exports are in. Month: ${MONTH_LONG[state.m - 1]} ${state.y}.`
    : miss.length === 4 ? 'Nothing dropped yet. You can still review the roster.'
    : `Missing: ${miss.join(', ')}. You can continue; ${miss.length === 1 ? 'its sheet' : 'their sheets'} will be empty.`;
}

// ---- people
const opts = (vals, cur, titles) => vals.map(v => `<option value="${esc(v)}"${v === cur ? ' selected' : ''}${titles ? ` title="${esc(titles[v] || '')}"` : ''}>${esc(v)}</option>`).join('') + (cur && !vals.includes(cur) ? `<option selected>${esc(cur)}</option>` : '');
function statusCell(p) {
  const m = state.byId.get(p._id), on = p.status !== 'Inactive', nm = normSpace(p.name) || 'new person';
  const hid = m && !m.shown ? `<span class="pill warn ico" role="img" title="${m.noSched ? 'Hidden: no day in the Schedule export and no attendance, so left out of the reports (Settings › Leave out people with no schedule)' : `Hidden: inactive with ${m.attended} attended days (limit ${state.settings.inactiveMin}), so left out of the reports`}" aria-label="Hidden from the reports"><svg aria-hidden="true"><use href="#i-eyeoff"/></svg></span>` : '';
  const out = p.out ? '<span class="pill ico" role="img" title="Left out of every sheet (their setting): no report, workbook, deduction, email or template counts them" aria-label="Left out of every sheet"><svg aria-hidden="true"><use href="#i-eyeoff"/></svg></span>' : '';
  return `<span class="stcell"><button class="sw" role="switch" aria-checked="${on}" data-sw aria-label="Status of ${esc(nm)}"><i></i>${on ? 'Active' : 'Inactive'}</button>${out || hid}</span>`;
}
function badgesCell(p) {
  const m = state.byId.get(p._id);
  return `<span class="mb">${KINDS.map(k => { const w = { adhGenesys: 'adh', aht: 'aht', schedule: 'sch', timeline: 'tl' }[k.kind]; const on = m && m.found[w]; return `<span class="${on ? 'on' : ''}" title="${on ? 'Found in' : 'Not found in'} ${esc(k.title)}">${k.short}</span>`; }).join('')}</span>`;
}
const rowCls = p => [p.status === 'Inactive' ? 'inactive' : '', state.dupIds && state.dupIds.has(p._id) ? 'dup' : ''].filter(Boolean).join(' ');
function rowHtml(p) {
  const nm = normSpace(p.name) || 'new person';
  return `<tr data-id="${esc(p._id)}" class="${rowCls(p)}">
    <td class="chk"><input type="checkbox" data-sel ${state.sel.has(p._id) ? 'checked' : ''} aria-label="Select ${esc(nm)}"></td>
    <td><input class="cell" data-f="name" value="${esc(p.name)}" dir="auto" placeholder="Full name" aria-label="Name"${akaOf(p).length ? ` title="Also written: ${esc(akaOf(p).join(', '))}"` : ''}></td>
    <td><input class="cell w-id" data-f="nid" value="${esc(p.nid)}" placeholder="10 digits or NA" aria-label="National ID of ${esc(nm)}"></td>
    <td><select class="cell" data-f="brand" aria-label="Brand of ${esc(nm)}">${opts(BRANDS, p.brand)}</select></td>
    <td><select class="cell" data-f="team" aria-label="Team of ${esc(nm)}" title="${esc(DEP_NAMES[p.team] || '')}">${opts(DEP_ORDER, p.team, DEP_NAMES)}</select></td>
    <td><input class="cell" data-f="sys" value="${esc(p.sys)}" dir="auto" list="sysNames" autocomplete="off" placeholder="Same as name" aria-label="System name of ${esc(nm)}"></td>
    <td><input class="cell w-sup" data-f="spvName" list="supNames" value="${esc(supName(p.spv))}" dir="auto" placeholder="–" aria-label="Supervisor of ${esc(nm)}"></td>
    <td data-c="status">${statusCell(p)}</td>
    <td data-c="badges">${badgesCell(p)}${dupMark(p)}</td>
    <td class="acts"><button class="rowbtn icon" data-open data-agent="${esc(p._id)}" aria-label="Details of ${esc(nm)}" title="Details"><svg aria-hidden="true"><use href="#i-user"/></svg></button><button class="rowbtn icon danger" data-del aria-label="Remove ${esc(nm)}" title="Remove"><svg aria-hidden="true"><use href="#i-x"/></svg></button></td></tr>`;
}
const ROWH = 48, VTHRESH = 150;   // the rows are var(--row) tall
function renderRoster() {
  state.pendingRender = false;
  const tb = $('roster');
  if (!state.rosterReady) { tb.innerHTML = `<tr><td colspan="10" class="empty">${esc(state.rosterMsg)}</td></tr>`; state.vrows = null; return; }
  const rows = filtered(); state.vrows = rows; state.vrange = null;
  const dl = $('supNames'), names = [...new Set(rosterRows().map(p => gname(effP(p._id) || p) || p.name))].sort(), sig = names.join('|');
  if (dl && dl.dataset.sig !== sig) { dl.innerHTML = names.map(n => `<option value="${esc(n)}">`).join(''); dl.dataset.sig = sig; }
  if (!rows.length) {
    tb.innerHTML = `<tr><td colspan="10" class="empty">${state.roster.length ? (state.rf === 'nomatch' && !state.ctx ? '<b>No exports yet</b>Drop the exports on Import to see who is not found.' : '<b>Nobody matches</b>Try another search or filter.')
      : `<b>The roster is empty</b>${esc(state.rosterMsg || 'Add people one by one, or import a workbook that has a Roster sheet.')}`}</td></tr>`;
  } else if (rows.length <= VTHRESH) tb.innerHTML = rows.map(rowHtml).join('');
  else renderWindow(true);
  syncSel();
}
function renderWindow(force) {
  const rows = state.vrows; if (!rows || rows.length <= VTHRESH) return;
  const wrap = $('rwrap'), top = Math.max(0, wrap.scrollTop - 34), h = wrap.clientHeight || 600;
  const s = Math.max(0, Math.floor(top / ROWH) - 12), e = Math.min(rows.length, Math.ceil((top + h) / ROWH) + 12);
  if (!force && state.vrange && state.vrange[0] === s && state.vrange[1] === e) return;
  state.vrange = [s, e];
  $('roster').innerHTML = (s ? `<tr class="vspace" style="height:${s * ROWH}px" aria-hidden="true"><td colspan="10"></td></tr>` : '') + rows.slice(s, e).map(rowHtml).join('') +
    (e < rows.length ? `<tr class="vspace" style="height:${(rows.length - e) * ROWH}px" aria-hidden="true"><td colspan="10"></td></tr>` : '');
}
function renderRow(id) {
  const tr = $('roster').querySelector(`tr[data-id="${CSS.escape(id)}"]`); const p = state.roster.find(x => x._id === id);
  if (!tr || !p) return;
  tr.className = rowCls(p);
  const hadFocus = tr.querySelector('[data-c="status"]').contains(document.activeElement);
  tr.querySelector('[data-c="status"]').innerHTML = statusCell(p);
  tr.querySelector('[data-c="badges"]').innerHTML = badgesCell(p) + dupMark(p);
  const t = tr.querySelector('select[data-f="team"]'); if (t) t.title = DEP_NAMES[p.team] || '';
  if (hadFocus) tr.querySelector('[data-sw]').focus();
}
function renderPeopleMeta() {
  const R = rosterRows(), inact = R.filter(p => p.status === 'Inactive').length, sys = R.filter(p => normSpace(p.sys)).length;
  const hidden = (state.model || []).filter(m => !m.shown).length;
  $('rosterState').textContent = state.rosterReady && state.roster.length
    ? `${plural(R.length, 'person', 'people')} · ${inact} inactive${state.ctx ? ` (${hidden} hidden from the reports)` : ''} · ${sys} with a system name. ${state.db ? savedWhere() + ', so changes carry over to next month.' : ''}`
    : '';
  const b = $('bulk'); b.hidden = !state.sel.size || state.pview === 'cards' || state.rf === 'dup'; $('bulkN').textContent = `${state.sel.size} selected`;
  renderMatchBadge(); renderRosterFixBadge(); if (openId === 'dRoster') renderRosterFix();
  if (state.step === 'import' && state.ws === 'build') renderResolve();   // Import › Resolve counts again after a change to the roster
}
function syncSel() {
  const vis = (state.vrows || []).map(p => p._id), n = vis.filter(id => state.sel.has(id)).length;
  const a = $('selAll'); a.checked = !!vis.length && n === vis.length; a.indeterminate = n > 0 && n < vis.length;
  renderPeopleMeta();
}
/** what was typed in a Supervisor box -> { spv } (a roster person), or null when nobody has that name */
function supPatch(v) {
  const t = normName(v); if (!t) return { spv: '' };
  const hit = rosterRows().find(p => normName(gname(effP(p._id) || p) || p.name) === t || normName(p.name) === t || normName(p.sys || '') === t) || rosterRows().find(p => akaOf(p).some(a => normName(a) === t));
  return hit ? { spv: hit._id } : null;
}
function commitSup(id, v, el) {
  const pa = supPatch(v); const p = state.roster.find(x => x._id === id);
  if (!pa) { toast(`Nobody called "${v}" in the roster. Pick a name from the list.`); if (el && p) el.value = supName(p.spv); return; }
  if (pa.spv === id) { toast('A person cannot be their own supervisor.'); if (el && p) el.value = supName(p.spv); return; }
  if (p && (p.spv || '') !== pa.spv) { const was = p.spv || ''; updatePerson(id, pa, { quiet: true }); uhRecord({ ...uhPatch(id, { spv: was }, { spv: pa.spv }), label: `Supervisor of ${p.name}: ${pa.spv ? supName(pa.spv) || 'someone' : 'none'}` }); }
}
function commitActive() {
  const el = document.activeElement; if (!el || !$('roster').contains(el)) return;
  const f = el.getAttribute('data-f'), tr = el.closest('tr[data-id]'); if (!f || !tr) return;
  const p = state.roster.find(x => x._id === tr.dataset.id); if (!p) return;
  const v = f === 'brand' || f === 'team' ? el.value : normSpace(el.value);
  if (f === 'spvName') { commitSup(p._id, v, el); el.blur(); return; }
  if ((p[f] ?? '') !== v) { const was = p[f] ?? ''; updatePerson(p._id, { [f]: v }, { quiet: true }); uhField(p._id, f, was, v, pfWords(p, f, was, v)); }
  el.blur();
}

// ---- issues
const WHERE = { adh: 'Adherence', aht: 'AHT', sch: 'Schedule' };
function renderIssues() {
  const el = $('issues');
  if (!state.ctx) { el.innerHTML = emptyCard('No exports yet', 'Drop the exports on Import. Names in them that are not on the roster show up here, with a suggested match.'); return; }
  const list = state.issues, R = rosterRows().slice().sort((a, b) => a.name.localeCompare(b.name));
  const free = R.filter(p => { const m = state.byId.get(p._id); return !m || !m.any; }), taken = R.filter(p => { const m = state.byId.get(p._id); return m && m.any; });
  const optList = L => L.map(p => `<option value="${esc(p._id)}">${esc(p.name)}</option>`).join('');
  const linkSel = (x) => `<select class="cell" data-linkto="${esc(x.key)}" aria-label="Link ${esc(x.name)} to a person"><option value="">Link to another person…</option>${free.length ? `<optgroup label="Not found in any export">${optList(free)}</optgroup>` : ''}<optgroup label="Already matched (their own name would become unmatched)">${optList(taken)}</optgroup></select>`;
  const unmatched = `<div class="card issue"><h3><span class="badge ${list.length ? 'n' : ''}">${list.length}</span>Names in the exports that are not on the roster${list.length && isBuilder() ? '<span class="spacer"></span><button class="btn sm" data-matchall>Match all…</button>' : ''}</h3>
    <p>People are matched by their system name, or their name when it is empty. Unmatched names are left out of the reports.</p>
    ${list.length ? `<ul class="ilist">${list.map(x => `<li data-key="${esc(x.key)}">
      <span class="nm" dir="auto">${esc(x.name)}</span>
      <span class="mb">${['adh', 'aht', 'sch'].map(w => `<span class="${x.where.includes(w) ? 'on' : ''}" title="${x.where.includes(w) ? 'In' : 'Not in'} the ${WHERE[w]} export">${w === 'adh' ? 'Adh' : w === 'aht' ? 'AHT' : 'Sch'}</span>`).join('')}</span>
      ${x.sugg ? `<span class="sg">${x.alias ? 'The roster name of' : 'Looks like'} <b dir="auto">${esc(x.sugg.name)}</b>${x.alias ? ', whose system name is another name' : ''}</span>` : x.several ? `<span class="sg">Several people fit: ${x.several.map(p => `<b dir="auto">${esc(p.name)}</b>`).join(', ')}</span>` : '<span class="sg">No close match on the roster</span>'}
      <span class="sp"></span>
      <span class="acts">${x.sugg ? `<button class="btn sm primary" data-link="${esc(x.sugg._id)}">Link as system name</button>` : ''}${linkSel(x)}
      <button class="btn sm" data-addnew>Add as new person</button><button class="btn sm ghost" data-ignore title="Hide this name until the page is reloaded">Not needed</button></span></li>`).join('')}</ul>`
      : '<p class="subtle" style="margin:0">Every name in the exports matches someone on the roster.</p>'}</div>`;
  const nt = state.ctx.checks.noTimeline;
  const note = state.slots.schedule && state.slots.timeline ? `<div class="card issue"><h3><span class="badge">${nt.length}</span>Scheduled agents with no status timeline</h3>
    <p>Their Actual is 0, so their Diff is 0 every day. Check that the timeline export covers all agents.</p>
    ${nt.length ? `<ul class="ilist">${nt.map(n => `<li><span class="nm" dir="auto">${esc(n)}</span></li>`).join('')}</ul>` : '<p class="subtle" style="margin:0">Every scheduled agent has timeline data.</p>'}</div>` : '';
  const ign = state.ignored.size ? `<p class="hint">${plural(state.ignored.size, 'name')} marked as not needed. <button class="linkbtn" id="unignore">Show again</button></p>` : '';
  el.innerHTML = unmatched + note + ign;
}
function emptyCard(t, s) { return `<div class="card empty"><b>${esc(t)}</b>${esc(s)}</div>`; }

// ---- preview
function teamRows(shown) {
  const groups = [...DEP_ORDER, ...new Set(shown.map(m => m.p.team).filter(t => !DEP_ORDER.includes(t)))];
  const row = (label, title, L) => {
    const avgs = L.map(m => m.avg).filter(v => v != null), ahts = L.map(m => m.aht).filter(v => v != null), deds = L.filter(m => m.inDed);
    const a = avgs.length ? avgs.reduce((x, y) => x + y, 0) / avgs.length : null, below = avgs.filter(v => v < state.settings.target).length;
    return `<tr><td title="${esc(title)}">${esc(label)}</td><td class="r num">${L.length}</td><td class="r num ${a != null && a < state.settings.target ? 'bad' : ''}">${pct(a)}</td><td class="r num ${below ? 'bad' : ''}">${below}</td><td class="r num">${mss(ahts.length ? ahts.reduce((x, y) => x + y, 0) / ahts.length : null)}</td><td class="r num">${deds.length ? deds.reduce((x, m) => x + m.ded, 0).toLocaleString('en-US') : '–'}</td></tr>`;
  };
  return groups.map(g => [g, shown.filter(m => m.p.team === g)]).filter(([, L]) => L.length).map(([g, L]) => row(g, DEP_NAMES[g] || g, L)).join('') + row('All', 'Everyone in the reports', shown);
}
const BINS = [[0, 0.9, 'Under 90%'], [0.9, 0.95, '90–95%'], [0.95, 0.97, '95–97%'], [0.97, 0.99, '97–99%'], [0.99, 9, '99% and up']];
function renderPreview() {
  const el = $('preview');
  if (!state.ctx) { el.innerHTML = emptyCard('Nothing to preview yet', 'Drop the exports on Import to see adherence, AHT and deduction minutes here before you build.'); return; }
  const M = state.model, shown = M.filter(m => m.shown), hidden = M.filter(m => !m.shown), set = state.settings;
  const avgs = shown.map(m => m.avg).filter(v => v != null), mean = avgs.length ? avgs.reduce((x, y) => x + y, 0) / avgs.length : null;
  const below = avgs.filter(v => v < set.target).length, dedP = shown.filter(m => m.inDed), dedSum = dedP.reduce((x, m) => x + m.ded, 0);
  const hasDed = !!(state.slots.schedule && state.slots.timeline);
  const scope = `${set.dedBrands.join(', ') || 'no brand'} · ${set.dedTeams.join(', ') || 'no team'}`;
  const tiles = [
    [shown.length, 'people in the reports', `of ${rosterRows().length} on the roster`, false],
    [pct(mean), 'average adherence', `target ${pct(set.target, 0)}`, mean != null && mean < set.target],
    [below, 'below target', 'people with Avr. under target', below > 0],
    [hasDed ? dedSum.toLocaleString('en-US') : '–', 'deduction minutes', hasDed ? `${plural(dedP.length, 'person', 'people')} in ${scope}` : 'needs Schedule and Timeline', false],
    [hidden.length, 'hidden inactive', `Inactive under ${set.inactiveMin} days`, false],
  ];
  const counts = BINS.map(([lo, hi]) => avgs.filter(v => v >= lo && v < hi).length), mx = Math.max(1, ...counts);
  const hist = `<div class="hist" role="img" aria-label="Adherence distribution: ${BINS.map(([, , l], i) => `${l}: ${counts[i]}`).join(', ')}">${BINS.map(([lo, hi, l], i) =>
    `<div class="hcol" data-tt="${esc(l)}: ${plural(counts[i], 'person', 'people')}"><div class="hbar" style="height:${counts[i] ? Math.max(2, counts[i] / mx * 100) : 0}%"><em>${counts[i]}</em></div></div>`).join('')}</div>
    <div class="hlab">${BINS.map(([lo, hi, l]) => `<span class="${hi <= set.target + 1e-9 ? 'under' : ''}">${esc(l)}</span>`).join('')}</div>`;
  const top = dedP.filter(m => m.ded > 0).sort((a, b) => b.ded - a.ded).slice(0, 10), tmx = Math.max(1, ...top.map(m => m.ded));
  const topHtml = !hasDed ? '<p class="subtle">Add the Schedule and Agent Status Timeline exports to see deductions.</p>'
    : !top.length ? `<p class="subtle">No deduction minutes for ${esc(scope)} this month.</p>`
    : `<div class="hbars">${top.map(m => `<button class="hb" data-open="${esc(m.p._id)}" data-agent="${esc(m.p._id)}"><span class="nm" dir="auto">${esc(m.exp)}</span><span class="track"><span class="fill" style="display:block;width:${m.ded / tmx * 100}%"></span></span><span class="v">${m.ded}</span></button>`).join('')}</div>`;
  el.innerHTML = `
    <div class="tiles">${tiles.map(([b, l, s, alert]) => `<div class="tile ${alert ? 'alert' : ''}"><span class="tl">${esc(l)}</span><b>${esc(b)}</b><span class="ts">${esc(s)}</span></div>`).join('')}</div>
    <div class="banner info">${state.attRes ? `Attendance from ${plural(state.attFiles.length, 'file')} is in: attended days come from it, and it fills the Attendance sheet and the incentive file.` : 'No attendance files yet, so attended days come from adherence. Drop the supervisors\' attendance files on Import to fill the Attendance sheet.'}</div>
    <div class="grid2">
      <div class="card"><h2>By team</h2><p class="cap">People in the reports. Same totals as the Overview sheet.</p>
        <div style="overflow-x:auto"><table class="teamtab"><thead><tr><th>Team</th><th class="r">People</th><th class="r">Avg adherence</th><th class="r">Below target</th><th class="r">Avg AHT</th><th class="r">Deduction (min)</th></tr></thead><tbody>${teamRows(shown)}</tbody></table></div></div>
      <div class="card"><div class="sechead"><h2>Adherence distribution</h2><span class="spacer"></span>${avgs.length ? '<button class="btn sm" data-adhall><svg width="14" height="14" aria-hidden="true"><use href="#i-down"/></svg>Daily adherence, everyone</button>' : ''}</div><p class="cap">Monthly Avr. per person. Red labels are under the ${pct(set.target, 0)} target.</p>${avgs.length ? hist : '<p class="subtle">Add the Monthly Adherence export to see this.</p>'}</div>
    </div>
    <div class="grid2 top">
      <div class="card"><h2>Most deduction minutes</h2><p class="cap">Top ${top.length || 10} in ${esc(scope)}. Select a name for the day-by-day view.</p>${topHtml}</div>
      <div class="card"><h2>Hidden from the reports</h2><p class="cap">Inactive with fewer than ${set.inactiveMin} attended days (they stay in the Roster sheet), and the people with no schedule this month (left out of every sheet; Settings › Leave out people with no schedule).</p>
        ${hidden.length ? `<ul class="ilist">${hidden.map(m => `<li><button class="linkbtn nm" data-open="${esc(m.p._id)}" data-agent="${esc(m.p._id)}" dir="auto">${esc(m.exp)}</button><span class="sg">${esc(m.p.team || '')} · ${plural(m.attended, 'day')}</span></li>`).join('')}</ul>` : '<p class="subtle">Nobody is hidden.</p>'}</div>
    </div>
    ${perfCardHtml(shown)}
    ${wfCardHtml(shown)}
    ${employeesHtml()}`;
  reveal(el);
}

// ---- person drawer
function renderPerson() {
  const p = state.roster.find(x => x._id === state.personId);
  if (!p) { closeDrawer(); return; }
  if (state.ws !== 'build' || !isBuilder()) { renderPersonWs(p); return; }
  const m = state.byId.get(p._id), set = state.settings, Y = state.y, Mo = state.m, ND = Core.daysIn(Y, Mo);
  const pp = effP(p._id) || p, exp = gname(pp) || 'New person';
  $('h-person').textContent = exp;
  $('personSub').textContent = [`National ID ${Core.cleanId(pp.nid) || 'missing'}`, p.brand, p.team ? `${p.team} (${DEP_NAMES[p.team] || p.team})` : ''].filter(Boolean).join(' · ');
  // keep the focus where it was across the re-render
  const ae = document.activeElement, keep = ae && $('personBody').contains(ae) ? ['pf', 'phm', 'psw'].map(k => (ae.dataset && ae.dataset[k] != null ? `[data-${k}${k === 'psw' ? '' : `="${ae.dataset[k]}"`}]` : null)).find(Boolean) : null;
  const put = html => { $('personBody').innerHTML = html; if (keep) { const el = $('personBody').querySelector(keep); if (el) el.focus({ preventScroll: true }); } };
  let h = profileHtml(p);
  if (p.out) { put(h + '<div class="banner info">Left out of every sheet: the month\'s build, its workbooks, the deduction, the emails and the templates do not have them (Edit › Leave out of every sheet).</div>'); return; }
  if (!m) { put(h + `<div class="banner info">${state.ctx ? (normSpace(p.name) ? 'Not found in this month\'s exports. Check the Genesys name above.' : 'Type a name first, so this person can be matched.') : 'Drop the exports on Import to see this month\'s numbers.'}</div>` + (normSpace(p.name) ? agentHistoryHtml(p) + formsListHtml(p._id) : '')); return; }
  h += `<div class="pexp">${badgesCell(p)}<span class="hint">Found in these exports</span></div>`;
  if (!m.shown) h += m.noSched ? `<div class="banner">Left out of the reports: no day in the Schedule export and no attendance this month. If they are in the Schedule export under another spelling, link the name; to keep everyone, turn off Settings › Leave out people with no schedule.</div>`
    : `<div class="banner">Left out of the reports: Inactive with ${plural(m.attended, 'attended day')} (limit ${set.inactiveMin}). Attendance typed in Excel can bring them back.</div>`;
  const FPA = fpAdh(p, Y, Mo), fpd = FPA ? FPA.days.filter(v => v != null && v >= set.floor) : null;   // Tele Sales, Digital Experience: the fingerprint report's days
  h += `<div class="minis"><div><b>${FPA ? (fpd.length ? pct(fpd.reduce((a, v) => a + v, 0) / fpd.length) : '–') : pct(m.avg)}</b><span>Adherence Avr.${FPA ? ' (fingerprint)' : ''}</span></div><div><b>${FPA ? FPA.counted : m.adh ? m.days : '–'}</b><span>Days counted</span></div><div><b>${mss(m.aht)}</b><span>AHT (m:ss)</span></div><div><b>${m.inDed ? m.ded : '–'}</b><span>${m.inDed ? 'Deduction (min)' : 'Not in deduction scope'}</span></div></div>`;
  h += kpiCardHtml(p._id) + perfSectionHtml(m) + wfSectionHtml(m) + agentHistoryHtml(p) + formsListHtml(p._id);
  const wd = d => Core.weekday(Y, Mo, d);
  const rawRow = m.adh ? (state.ctx.rawAdh.find(x => normName(x.name) === m.ek) || { days: [] }).days : [];
  h += `<section class="sec"><div class="sechead"><h3>Daily adherence</h3><span class="spacer"></span>${m.adh || m.sch || m.wfDays ? '<button class="btn sm" data-adhexport><svg width="14" height="14" aria-hidden="true"><use href="#i-down"/></svg>Export day by day</button>' : ''}</div>${FPA ? fpStripHtml(FPA, Y, Mo, wd) : m.adh ? `<div class="strip">${Array.from({ length: ND }, (_, i) => { const v = m.adh[i]; const raw = rawRow[i];
      return `<div class="${v == null ? 'na' : v < set.target ? 'low' : 'ok'}" title="${wd(i + 1)} ${i + 1} ${MON[Mo - 1]}: ${v == null ? (raw == null ? 'blank' : pct(raw) + ' (under the NA cut-off)') + ', NA' : pct(v)}"><small>${i + 1}</small><b>${v == null ? 'NA' : v >= 0.99995 ? '100' : (v * 100).toFixed(2)}</b></div>`; }).join('')}</div>`
    : `<p class="subtle">${m.files.adh ? 'Not found in the Monthly Adherence export. Check the Genesys name above.' : 'Add the Monthly Adherence export to see this.'}</p>`}</section>`;
  const dedNote = !m.files.sch || !m.files.tl ? `Add the Schedule and Agent Status Timeline exports to see this. ${GX.schedule} ${GX.timeline}`
    : !m.found.sch ? `Not found in the Schedule export. ${schedCover()} ${GX.schedule}` : '';
  h += `<section class="sec"><h3>Sched. / Actual / Diff (min)</h3>${!m.inDed ? `<p class="subtle" style="margin:0 0 8px">${m.shown ? `Not in the deduction scope (${esc(set.dedBrands.join(', ') || 'no brand')} · ${esc(set.dedTeams.join(', ') || 'no team')}), so not in the Deduction sheet.` : 'Hidden, so not in the Deduction sheet.'}</p>` : ''}${dedNote ? `<p class="subtle">${esc(dedNote)}</p>` : `<div class="dedtab"><table><thead><tr><th></th>${Array.from({ length: ND }, (_, i) => `<th title="${wd(i + 1)}">${i + 1}<br><span class="subtle" style="font-weight:400">${wd(i + 1).slice(0, 2)}</span></th>`).join('')}<th>Total</th></tr></thead><tbody>
      <tr><td>Sched.</td>${Array.from({ length: ND }, (_, i) => `<td class="num">${m.sch && m.sch[i] != null ? m.sch[i] : ''}</td>`).join('')}<td></td></tr>
      <tr><td>Actual</td>${Array.from({ length: ND }, (_, i) => { const A = m.actX || m.act, x = m.exc && m.exc.exc[i] != null; return `<td class="num${x ? ' exc' : ''}"${x ? ` title="${esc(`Exception: ${m.exc.exc[i] === 'day' ? 'the day' : m.exc.exc[i] + ' min'} counted as worked`)}"` : ''}>${A && A[i] != null ? A[i] : ''}</td>`; }).join('')}<td></td></tr>
      <tr><td><b>Diff</b></td>${m.diff.map(v => `<td class="num ${v > 0 ? 'hot' : ''}">${v == null ? '' : v}</td>`).join('')}<td class="num"><b>${m.diff.reduce((x, y) => x + (y || 0), 0)}</b></td></tr></tbody></table></div>`}</section>`;
  h += attStripHtml(p._id);
  put(h);
}

// ---- export
function canBuild() { return state.rosterReady && rosterRows().length > 0 && (allDets().length > 0 || state.attFiles.length > 0) && !state.pending.length; }
function buildBlocker() { return !state.rosterReady ? 'Waiting for the roster' : !rosterRows().length ? 'The roster is empty' : state.pending.length ? 'Still reading files' : 'Drop at least one export first'; }
function sheetList() {
  const has = k => !!state.slots[k], M = state.model || [], shown = M.filter(m => m.shown);
  return [
    ['Monthly Summary', 'Adherence, AHT, attendance totals and deduction per person', true, shown.length],
    ['Overview', 'Totals per team, hidden people and data checks', true, null],
    ['Attendance', state.attRes ? 'Month grid filled from the attendance files, with tardy minutes' : 'Empty month grid with the roster names, for you to fill in Excel', true, rosterRows().length],
    ['Adherence Detail', 'Daily adherence with Status, NA under the cut-off, and Avr.', has('adhGenesys'), shown.filter(m => m.adh).length],
    ['Average Adherence', 'Name, Dep and monthly adherence, red under target', has('adhGenesys'), shown.filter(m => m.adh).length],
    ['AHT', 'Average handle time per agent (m:ss)', has('aht'), shown.filter(m => m.aht != null).length],
    ['Deduction', 'Book22 layout: Sched. / Actual / Diff per day, Total, Review Notes', has('schedule') && has('timeline'), shown.filter(m => m.inDed).length],
    ['Roster', 'Same layout as before. Change a Status here and the tables follow', true, rosterRows().length],
    ['Settings and raw data', 'Settings, Raw Adherence, Raw AHT, Raw Schedule, Raw Actual', true, null],
  ];
}
const sheetsHtml = withCounts => sheetList().map(([n, d, on, c]) => `<div class="sheet ${on ? '' : 'off'}"><b>${esc(n)}${withCounts && on && c != null ? ` <span class="pill">${plural(c, 'row')}</span>` : ''}</b><span>${esc(on ? d : 'Empty: needs its export')}</span></div>`).join('');
function renderExport() {
  const R = rosterRows(), n = nSlots(), miss = KINDS.filter(k => !state.slots[k.kind]).map(k => k.title), iss = state.issues.length;
  const warnSlots = KINDS.filter(k => { const v = slotView(k.kind); return v && (v.bad || v.warns.length); });
  const item = (cls, mark, html) => `<li><span class="ck ${cls}" aria-hidden="true">${mark}</span><span>${html}</span></li>`;
  const ok = (h) => item('ok', '<svg width="12" height="12"><use href="#i-check"/></svg>', h), wa = (h) => item('wa', '<svg width="12" height="12"><use href="#i-bang"/></svg>', h), no = (h) => item('no', '<svg width="12" height="12"><use href="#i-dash"/></svg>', h);
  $('checklist').innerHTML = [
    !state.rosterReady ? no('Loading the roster…') : R.length ? ok(`<b>${plural(R.length, 'person', 'people')}</b> on the roster`) : wa('The roster is empty. <button class="linkbtn" data-go="review">Add people</button>'),
    n === 4 ? ok('All <b>4 exports</b> loaded') : n ? wa(`<b>${n} of 4</b> exports loaded. Missing: ${esc(miss.join(', '))}. <button class="linkbtn" data-go="import">Add files</button>`) : no('No exports yet. <button class="linkbtn" data-go="import">Go to Import</button>'),
    !state.ctx ? no('Names are checked after the exports are loaded') : iss ? wa(`<b>${plural(iss, 'name')}</b> in the exports ${iss === 1 ? 'is' : 'are'} not on the roster and will be left out. <button class="linkbtn" data-go="issues">Review</button>`) : ok('Every export name matches the roster'),
    warnSlots.length ? wa(`Notes on ${esc(warnSlots.map(k => k.title).join(', '))}. <button class="linkbtn" data-go="import">See Import</button>`) : n ? ok('No warnings on the files') : '',
    ok(`Month: <b>${MONTH_LONG[state.m - 1]} ${state.y}</b> ${state.monthManual ? '(set by you)' : n ? '(from the exports)' : ''} <button class="linkbtn" data-go="settings">Change</button>`),
  ].join('');
  $('fileName').textContent = fileNameOut();
  const ready = canBuild();
  $('build').disabled = !ready || state.building;
  $('buildNote').textContent = ready ? 'The file is saved to your computer after you confirm.' : buildBlocker() + '.';
  $('sheets').innerHTML = sheetsHtml(!!state.ctx);
  renderIncExport(); renderMciCard(); renderSlExport(); renderRepCard(); renderExpDone(); renderBuildAll();
  $('sheets').closest('.card').hidden = !!freshBuild();
  const sc = $('success');
  sc.classList.remove('success', 'building', 'failed', 'sweep');
  if (state.building) {   // honest progress: no percentage the tool cannot measure; the words say what is happening
    sc.hidden = false; sc.classList.add('building');
    sc.innerHTML = `<div class="bstate"><h2>Building ${esc(fileNameOut())}…</h2><p class="hint">Writing the nine sheets and their formulas on this computer. Nothing is sent or uploaded.</p></div><div class="progress ind" role="progressbar" aria-label="Building the workbook" aria-busy="true"><i></i></div>`;
  } else if (state.buildErr && !state.built) {
    sc.hidden = false; sc.classList.add('failed');
    sc.innerHTML = `<div class="bstate"><h2><svg class="sti" aria-hidden="true"><use href="#i-alert"/></svg>Not saved</h2><p class="hint">${esc(state.buildErr)} Nothing was sent or uploaded.</p></div><button class="btn" id="buildAgain">Try again</button>`;
  } else if (state.built) {
    const b = state.built, stale = b.ver !== state.ver;
    sc.hidden = false; sc.classList.toggle('success', !stale); if (state.builtNew && !stale) { sc.classList.add('sweep'); state.builtNew = false; }
    sc.innerHTML = `<div class="bsrow"><div class="bstate">${stale ? '<h2><svg class="sti" aria-hidden="true"><use href="#i-alert"/></svg>Changed since build</h2>' : '<h2><svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>Workbook saved</h2>'}<p class="hint">${stale ? `${esc(b.filename)} was saved at ${esc(b.at)}, before your latest changes. Build again to include them.` : `${b.down === false ? `${esc(b.filename)} was not downloaded.` : `Saved ${esc(b.filename)} at ${esc(b.at)}.`}${b.locked === 'ok' ? ' Kept in <b>Saved workbooks</b> below.' : ''}${b.kept === 'ok' ? ` A plain copy is in <b>${esc(reportsWhere())}</b>.` : ''} Nothing was sent or uploaded.`}</p></div><div class="bsact"><button class="btn ${stale ? 'primary' : ''}" id="buildAgain">Build again</button><small>Makes a new file with the page as it is now.</small></div></div>
      ${stale ? '' : `<div class="sheets" style="margin-top:12px">${b.sheets}</div><p class="hint" style="margin-top:10px">Next: open it in Excel and paste the attendance into the Attendance sheet. The steps are below.${(() => { const n = state.settings.hideNoSched !== false ? (state.model || []).filter(m => m.noSched).length : 0; return n ? ` ${plural(n, 'person', 'people')} with no schedule this month ${n === 1 ? 'has' : 'have'} no row in it (Review › Checks names them; Settings › Leave out people with no schedule).` : ''; })()}</p>`}`;
  } else sc.hidden = true;
}

/** the month's four builds, each said done or not from what Cadence keeps (Saved workbooks, the history), and the first one not
    done is the primary button: nothing is forgotten (the workbook, the incentive file, the month in the history, Smart-Link) */
function renderExpDone() {
  const k = monthKey(), kept = kind => (REP.loaded ? REP.list.filter(x => x && x.k === k && x.kind === kind).sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))[0] || null : null);
  const H = state.history[k], I = incKept(k), when = m => `${fmtWhen(m.at)}${m.by ? ` by ${m.by}` : ''}`;
  const L = [
    { id: 'build', m: kept('monthly') || (state.built && state.built.ver === state.ver ? { at: '' } : null), chip: true },
    { id: 'buildInc', m: I.kept || (state.incBuilt && state.incBuilt.ver === state.ver ? { at: '' } : null), chip: true, old: I.old },
    { id: 'histAdd', m: H && (H.tool || H.page) ? { at: H.at || '' } : null },   // its button says Add or Update
    { id: 'buildSl', m: kept('smartlink'), chip: true },
  ];
  let first = '';
  for (const x of L) {
    const b = $(x.id); if (!b) continue;
    if (!x.m && !b.disabled && !first) first = x.id;
    if (!x.chip) continue;
    const h = b.closest('.card') && b.closest('.card').querySelector('h2'); if (!h) continue;
    let c = h.querySelector('.expdone'); if (!c) { c = document.createElement('span'); c.className = 'pill expdone'; h.append(' ', c); }
    c.className = `pill expdone${x.old ? ' warn' : x.m ? ' good' : ''}`;
    c.textContent = x.old ? `Built ${when(x.m)}, before the last correction (${fmtWhen(I.last)})` : x.m ? (x.m.at ? `Built ${when(x.m)}` : 'Built') : `Not built for ${ymLabel(k)} yet`;
  }
  if (first) for (const x of L) { const b = $(x.id); if (b) b.classList.toggle('primary', x.id === first); }   // the next build to do
  else { $('build').classList.add('primary'); $('buildInc').classList.add('primary'); $('histAdd').classList.remove('primary'); $('buildSl').classList.remove('primary'); }   // all done: as it was
}

// ---------------------------------------------------------------- build + save
/** every build is kept locked with the shared data (Build › Saved workbooks, uploads.js). A plain copy can also go to the data
    folder, MC Data › MC Reports, to open in Excel without the tool: off unless chosen in the build dialog, because anyone who can
    open the shared folder (agents too) could open it, while the rest of the folder stays locked. */
const REPORTS_DIR = 'MC Reports';   // a space: never the name of one of the tool's own folders
const keepReports = () => !!(state.db && state.db.folder && folderNow) && lsGet('mc-keep-reports') === '1';
async function saveToReports(name, bytes) {
  if (!keepReports()) return '';
  try {
    if (!(await FolderStore.permission(folderNow, false))) return 'error: the browser no longer lets the tool write in the data folder';
    const d = await folderNow.getDirectoryHandle(REPORTS_DIR, { create: true }), fh = await d.getFileHandle(name, { create: true }), w = await fh.createWritable();
    await w.write(bytes); await w.close(); return 'ok';
  } catch (e) { return 'error: ' + errText(e); }
}
const reportsWhere = () => `${state.db && state.db.name ? state.db.name : 'the data folder'} › ${REPORTS_DIR}`;
async function build() {
  if (!canBuild() || state.building) return;
  state.building = true; state.buildErr = ''; renderHeader(); if (state.step !== 'export') setStep('export'); else renderExport();
  const btns = [$('build'), $('buildTop')]; const labels = btns.map(b => b.innerHTML);
  btns.forEach(b => { b.innerHTML = '<span class="spin" aria-hidden="true"></span>Building…'; });
  try {
    await new Promise(r => setTimeout(r, 30));
    const ctx = state.ctx || Glue.makeContext(allDets(), rosterRows(), state.settings, state.y, state.m);
    ctx.logo = await xlLogo();
    const bytes = await Writer2.build(ctx);
    const filename = fileNameOut();
    const c = await saveRaw(filename, new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const locked = await repKeep(filename, bytes, 'monthly');   // kept, locked, with the shared data (Build › Saved workbooks)
    const kept = await saveToReports(filename, bytes);   // and, when chosen, a plain copy in MC Data › MC Reports
    if (c === 'ok' || kept === 'ok' || locked === 'ok') {
      state.built = { ver: state.ver, filename, at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }), sheets: sheetsHtml(true), kept, locked, down: c === 'ok' }; state.builtNew = true;
      toast(`${c === 'ok' ? `Saved ${filename}` : `${filename} was not downloaded`}${locked === 'ok' ? '; kept in Saved workbooks' : ''}${kept === 'ok' ? `, and a plain copy in ${reportsWhere()}` : kept ? `. The copy in ${REPORTS_DIR} failed (${kept.replace(/^error: /, '')})` : ''}. Nothing was sent or uploaded.`);
    } else { state.buildErr = saveMsg(c, filename) + (kept && kept !== 'ok' ? ` The copy in ${REPORTS_DIR} failed too (${kept.replace(/^error: /, '')}).` : ''); toast(state.buildErr); }
  } catch (e) { state.buildErr = 'Could not build the file: ' + (e && e.message ? e.message : e); toast(state.buildErr); }
  finally {
    state.building = false; btns.forEach((b, i) => { b.innerHTML = labels[i]; });
    if (state.step !== 'export') setStep('export'); else render();
  }
}
let downloadsP = null;
/** Build all collects its files here instead of downloading each (one zip at the end); null otherwise */
let SAVESET = null;
async function saveRaw(filename, blob) {
  if (SAVESET) { SAVESET.push({ name: filename, blob }); return 'ok'; }
  if (window.claude && typeof window.claude.use === 'function') {
    downloadsP = downloadsP || window.claude.use('downloads');
    let dl = null; try { dl = await downloadsP; } catch (e) { dl = null; }
    if (!dl) return 'unavailable';
    try { await dl.save({ filename, data: blob }); return 'ok'; } catch (e) { return (e && e.code) || 'error'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  return 'ok';
}
function saveMsg(c, filename) {
  return c === 'ok' ? `Saved ${filename}` : c === 'declined' ? 'Save cancelled.' : c === 'rate_limited' ? 'A save prompt is already open.' : c === 'unavailable' ? 'Saving files is not available in this view.' : 'The file could not be saved (' + c + ').';
}
async function save(filename, blob) { const c = await saveRaw(filename, blob); if (!SAVESET) toast(saveMsg(c, filename)); return c === 'ok'; }
/** Build all (Edition 2.0, Master Document 4.2): the deduction workbook, the incentive data workbook, the month added to the history
    and Smart-Link's attendance file, one after the other, each exactly as its own button builds it and kept in Saved workbooks as
    before, then the files in one download. A build that cannot run is said and the others still run. */
async function buildAll() {
  if (!canBuild() || state.building || state.incBuilding || state.slBuilding || SAVESET) return;
  const set = SAVESET = [], done = [], left = [];
  try {
    await build(); if (state.buildErr) left.push(`the deduction workbook (${state.buildErr})`); else done.push('the deduction workbook');
    if (state.ctx) { await buildInc(); done.push('the incentive data workbook'); } else left.push('the incentive data workbook (no exports read)');
    const was = { ...state.history }, k = await saveMonthToHistory('Build all');
    if (k) { const old = was[k], now = state.history[k]; done.push(`${ymLabel(k)} in the history`); undoable(`${ymLabel(k)} ${old ? 'updated in' : 'added to'} the history`, { undo: () => { if (old) putHistory(old); else dropHistory(k); render(); }, redo: () => { putHistory(now); render(); }, keys: ['history/' + k] }); }
    const mk = monthKey(); if (!mciBlocker(mk)) { if (await buildMci(mk, { quiet: true })) done.push('the workbook for higher management'); else left.push(`the workbook for higher management (${state.mciErr || 'not saved'})`); }
    const d = slData(monthKey()); if (d && d.rows.length) { await buildSl(); done.push('Smart-Link\'s attendance file'); }
  } catch (e) { left.push(String((e && e.message) || e)); }
  finally { SAVESET = null; }
  if (set.length) {
    const zn = `${MONTH_LONG[state.m - 1]} ${state.y} - the month built.zip`;
    const files = await Promise.all(set.map(async x => ({ name: x.name, data: new Uint8Array(await x.blob.arrayBuffer()) })));
    const c = await saveRaw(zn, new Blob([await Core.writeZip(files)], { type: 'application/zip' }));
    toast(c === 'ok' ? `Saved ${zn}: ${files.map(f => f.name).join(', ')}. Each one is also kept in Saved workbooks.${left.length ? ' Not built: ' + left.join('; ') + '.' : ''}` : saveMsg(c, zn), null, 12000);
  } else if (left.length) toast('Nothing was built: ' + left.join('; ') + '.');
  state.builtAll = { at: new Date().toISOString(), done }; renderExport();
}
/** Build › Build all: what one click makes, and when it was last done (each build can still be run on its own below) */
function renderBuildAll() {
  const b = $('buildAll'); if (!b) return;
  const ready = canBuild(), busy = state.building || state.incBuilding || state.slBuilding || !!SAVESET, k = monthKey(), sl = slData(k), B = state.builtAll;
  b.disabled = !ready || busy;
  const L = [['The deduction workbook (the monthly report)', true, ''], ['The incentive data workbook', !!state.ctx, 'it needs the exports'], [`${ymLabel(k)} in the history`, true, ''], ['The workbook for higher management', !mciWhyAll(k), mciWhyAll(k)], ["Smart-Link's attendance file", !!(sl && sl.rows.length), 'nobody on Smart-Link\'s list this month']];
  $('baWhat').innerHTML = L.map(([t, on, why]) => `<li class="${on ? '' : 'off'}">${esc(t)}${on ? '' : ` <span class="hint">(not this time: ${esc(why)})</span>`}</li>`).join('');
  $('baNote').textContent = !ready ? buildBlocker() + '.' : B ? `Built ${fmtWhen(B.at)}: ${B.done.join(', ')}.` : 'Everything the month needs, in one download, after one question.';
}
function askBuildAll(btn) {
  if (state.building || state.incBuilding || state.slBuilding || SAVESET) return;
  if (!canBuild()) { toast(buildBlocker() + '.'); return; }
  const k = monthKey(), sl = slData(k), L = [`<b>${esc(fileNameOut())}</b>, the deduction workbook`, state.ctx ? 'the incentive data workbook' : '', `${esc(ymLabel(k))} ${state.history[k] ? 'updated in' : 'added to'} the history`, mciWhyAll(k) ? '' : `<b>${esc(WriterMCI.fileName(state.y, state.m))}</b>, the workbook for higher management`, sl && sl.rows.length ? 'Smart-Link\'s attendance file' : ''].filter(Boolean);
  $('baDlgBody').innerHTML = `<p>This makes, one after the other:</p><ul class="bawhat">${L.map(x => `<li>${x}</li>`).join('')}</ul>
    <p class="hint">They are saved in one zip on this computer, and each file is kept in Saved workbooks as when it is built on its own. Nothing is sent or uploaded.</p>
    ${state.issues.length ? `<p class="warnline"><svg class="sti" aria-hidden="true"><use href="#i-alert"/></svg>${plural(state.issues.length, 'name')} in the exports ${state.issues.length === 1 ? 'is' : 'are'} not on the roster and will be left out. Resolve ${state.issues.length === 1 ? 'it' : 'them'} on Import first.</p>` : ''}`;
  openDlg('dBuildAll', btn);
}
$('buildAll').addEventListener('click', e => askBuildAll(e.currentTarget));
$('baCancel').addEventListener('click', () => closeDlg());
$('baGo').addEventListener('click', () => { closeDlg(false, false); buildAll().then(() => { const b = $('buildAll'); if (b && !b.disabled) b.focus({ preventScroll: true }); }); });

// ---------------------------------------------------------------- roster import / export
function rosterCsv() {
  const cell = v => { let s = String(v ?? ''); if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };   // text that starts like a formula stays text in Excel
  const rows = [['Name', 'National ID', 'Brand', 'Team', 'System name', 'Status', 'Supervisor', 'Email', 'Incentive base', 'Joining date', 'Scorecard'], ...rosterRows().map(p => [p.name, p.nid, p.brand, p.team, p.sys, p.status || 'Active', supName(p.spv) || '', p.email || '', p.base || '', p.joined || '', p.card || ''])];
  return '﻿' + rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
}
async function importRosterFile(file, o = {}) {
  toast(`Reading ${file.name}…`);
  if (/\.msg$/i.test(file.name)) {   // HR's email with the hire dates in a table
    let rows = []; try { rows = Core.parseJoiningText(msgBodyText(new Uint8Array(await file.arrayBuffer()))); } catch (e) { toast(`${file.name}: ${(e && e.message) || 'could not read the email'}.`); return; }
    if (rows.length) { prepareJoining(rows, file.name); return; }
    if (!o.recog) { recogFiles([file], 'roster'); return; }   // not this box's kind: Recognise files says what it is and where it goes
    toast(`${file.name}: no hire dates in this email. It needs a table with a name and a hire date (Employee Name, Hire Date).`); return;
  }
  let dets, buf;
  try { buf = await file.arrayBuffer(); dets = await parse(file.name, buf); } catch (e) { if (!o.recog) recogFiles([file], 'roster'); else toast(`Could not read ${file.name}.`); return; }
  const r = dets.find(d => d.kind === 'roster'), j = dets.find(d => d.kind === 'joining' && d.data && d.data.length);
  if (j) { prepareJoining(j.data, file.name); return; }   // HR's hire dates: only the joining dates change
  if (r && r.data.length && o.join) { prepareJoining(r.data, file.name); return; }   // chosen as joining dates in Recognise files
  if (!r || !r.data.length) { if (!o.recog) { recogFiles([file], 'roster'); return; } toast(`No roster found in ${file.name}. It needs a header row with Name and National ID, or a name with a hire date (Hire Date, Joining date) for the joining dates.`); return; }
  if (!o.recog) {   // the old final result or the incentive data has Name and ID too: importing it would add its people as staff
    let v = null; try { const x = await parse(file.name, buf, true, 'recog', recogOpts()); v = x && x.rec; } catch (e) { v = null; }
    if (v && v.level !== 'unsure' && !['roster', 'ids', 'joining', 'distribution'].includes(v.kind)) { toast(`${file.name} looks like ${v.label}, not a roster: importing it would add ${plural(r.data.length, 'person', 'people')} as Virgin · CC.`); recogOpen([{ file, v }], 'roster'); return; }
  }
  prepareMerge(r.data, file.name);
}
let mergePlan = null;
function prepareMerge(rows, src) {
  $('h-confirm').textContent = 'Import roster';
  const byId = new Map(), byName = new Map();
  for (const p of state.roster) { const id = Core.cleanId(p.nid); if (id) byId.set(id, p); for (const n of [p.name, p.sys]) if (normSpace(n) && !byName.has(normName(n))) byName.set(normName(n), p); }
  for (const p of state.roster) for (const n of akaOf(p)) if (!byName.has(normName(n))) byName.set(normName(n), p);
  const plan = { adds: [], updates: [], same: 0, src };
  const seen = new Set();
  for (const x of rows) {
    const name = normSpace(x.name); if (!name) continue;
    const inc = { name, nid: x.id || '', brand: x.team || '', team: x.dep || '', sys: normSpace(x.sys), status: x.status || '', email: x.email || '', base: x.base || null, spvName: x.spvName || '', joined: x.joined || '', card: x.card || '' };
    const cur = (inc.nid && byId.get(inc.nid)) || byName.get(normName(name)) || (inc.sys && byName.get(normName(inc.sys)));
    if (cur && seen.has(cur._id)) continue;
    if (!cur) { const { spvName, ...rest } = inc; plan.adds.push({ ...rest, ...(rest.joined ? {} : { joined: undefined }), ...(rest.card ? {} : { card: undefined }), brand: inc.brand || 'Virgin', team: inc.team || 'CC', status: inc.status || 'Active', ...(inc.base ? {} : { base: undefined }) }); if (spvName) (plan.sup = plan.sup || []).push([name, spvName]); continue; }
    seen.add(cur._id);
    const patch = {};
    for (const f of ['name', 'nid', 'brand', 'team', 'sys', 'status', 'email', 'joined', 'card']) if (inc[f] && normSpace(cur[f]) !== inc[f] && !(f === 'nid' && Core.cleanId(cur.nid) === inc.nid)) patch[f] = inc[f];
    if (inc.base && +cur.base !== inc.base) patch.base = inc.base;
    if (inc.spvName && normName(supName(cur.spv)) !== normName(inc.spvName)) (plan.sup = plan.sup || []).push([cur.name, inc.spvName]);
    if (Object.keys(patch).length) plan.updates.push({ id: cur._id, name: cur.name, patch }); else if (!(inc.spvName && normName(supName(cur.spv)) !== normName(inc.spvName))) plan.same++;
  }
  mergePlan = plan;
  const total = plan.adds.length + plan.updates.length + (plan.sup ? plan.sup.length : 0);
  const lim = (list, f) => list.slice(0, 8).map(f).join('') + (list.length > 8 ? `<li class="subtle">and ${list.length - 8} more</li>` : '');
  $('confirmBody').innerHTML = `<p style="margin:0">From <b>${esc(src)}</b>: ${plural(rows.length, 'person', 'people')}.</p>
    <div class="minis"><div><b>${plan.adds.length}</b><span>new</span></div><div><b>${plan.updates.length}</b><span>updated</span></div><div><b>${plan.same}</b><span>unchanged</span></div><div><b>${rosterRows().length}</b><span>on the roster now</span></div></div>
    ${plan.adds.length ? `<section class="sec"><h3>New</h3><ul class="ilist">${lim(plan.adds, a => `<li><span class="nm" dir="auto">${esc(a.name)}</span><span class="sg">${esc(a.brand)} · ${esc(a.team)}</span></li>`)}</ul></section>` : ''}
    ${plan.updates.length ? `<section class="sec"><h3>Updated</h3><ul class="ilist">${lim(plan.updates, u => `<li><span class="nm" dir="auto">${esc(u.name)}</span><span class="sg">${esc(Object.entries(u.patch).map(([k, v]) => `${{ nid: 'ID', sys: 'system name', joined: 'joined', card: 'scorecard' }[k] || k}: ${k === 'joined' ? Forms.fmtDate(v) : v}`).join(', '))}</span></li>`)}</ul></section>` : ''}
    <p class="hint">People on the roster who are not in the file stay as they are. Empty cells in the file do not clear anything. Tip: use Export roster first to keep a backup.</p>`;
  $('confirmOk').disabled = !total; $('confirmOk').textContent = total ? `Import ${plural(total, 'change')}` : 'Nothing to import';
  openDrawer('dConfirm');
}
function applyMerge() {
  const plan = mergePlan; if (!plan) return;
  if (plan.join) { applyJoining(plan); return; }
  if (plan.dist) {   // one Undo puts every supervisor back as it was
    const L = applyDistribution(plan.dist.plan); mergePlan = null; closeDrawer(); $('h-confirm').textContent = 'Import roster';
    const msg = `Supervisors updated for ${plural(L.length, 'person', 'people')} from ${plan.src}`;
    if (L.length) undoable(msg, { ...uhPatches(L), label: `Teams Distribution from ${plan.src}: ${plural(L.length, 'supervisor change')}` }); else toast(msg);
    return;
  }
  const pats = [], ids = [], blank = (k, v) => (v === undefined ? (k === 'aka' ? [] : k === 'base' ? null : '') : v);   // for Undo and Redo
  for (const u of plan.updates) { const prev = updatePerson(u.id, u.patch, { quiet: true }); if (prev) pats.push({ id: u.id, before: Object.fromEntries(Object.entries(prev).map(([k, v]) => [k, blank(k, v)])), after: { ...u.patch } }); }
  let order = state.roster.reduce((a, p) => Math.max(a, p.order ?? 0), 0);
  for (const a of plan.adds) { const { base, ...rest } = a; ids.push(addPerson({ ...rest, ...(base ? { base } : {}), order: ++order }, { quiet: true })); }
  if (plan.sup && plan.sup.length) { const d = planDistribution(plan.sup); for (const x of d.plan) if (x.was !== x.spv) { const prev = updatePerson(x.pid, { spv: x.spv }, { quiet: true }); if (prev) pats.push({ id: x.pid, before: { spv: blank('spv', prev.spv) }, after: { spv: x.spv } }); } }
  if (pats.length || ids.length) {   // the import as one change: Undo puts the fields back and takes the new people off; Redo brings them back with their ids
    const on = id => state.roster.some(p => p._id === id); let gone = [];
    uhRecord({ label: `Roster imported: ${plan.adds.length} new, ${plan.updates.length} updated`, keys: [...new Set([...pats.map(x => x.id), ...ids].map(id => 'roster/' + id))], can: () => isBuilder(),
      undo: () => { const P = pats.filter(x => on(x.id)), A = ids.filter(on); if (!P.length && !A.length) throw uhNo('they are no longer on the roster'); for (const x of P.slice().reverse()) updatePerson(x.id, x.before, { quiet: true }); gone = A.length ? removePeople(A) : []; refresh(); },
      redo: () => { const back = gone.filter(p => !on(p._id)); if (back.length) restorePeople(back); const P = pats.filter(x => on(x.id)); if (!P.length && !back.length) throw uhNo('they are no longer on the roster'); for (const x of P) updatePerson(x.id, x.after, { quiet: true }); refresh(); } });
  }
  state.roster.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || String(a.name).localeCompare(String(b.name)));
  if (!state.db && !state.rosterReady) state.rosterReady = true;
  state.rosterMsg = '';
  mergePlan = null; closeDrawer(); refresh();
  toast(`Roster updated: ${plan.adds.length} new, ${plan.updates.length} updated`);
}


/* HR's joining dates (People › Import roster, or Recognise files): only each person's joining date changes. A person is found by
   National ID, else by the email, else by the name as written (or the first and last name alone), else by a name spelt another way
   when one person on the roster comes clearly closest. A name that finds someone with another National ID is two people: nothing
   changes. Nobody is added or taken off, no name, ID, brand or team changes, and a row without a date clears nothing. */
function planJoining(rows) {
  const R = rosterRows(), byId = new Map(), byMail = new Map(), byName = new Map(), idOf = p => Core.cleanId(p.nid);
  for (const p of R) {
    const id = idOf(p); if (id && !byId.has(id)) byId.set(id, p);
    const m = normSpace(p.email).toLowerCase(); if (m && !byMail.has(m)) byMail.set(m, p);
    for (const n of [p.name, p.sys, ...akaOf(p)]) { const k = normName(n); if (k && !byName.has(k)) byName.set(k, p); }
  }
  const names = p => [p.name, p.sys, ...akaOf(p)].filter(x => normSpace(x));
  const close = (n, p) => Math.max(0, ...names(p).map(x => Math.max(Core.nameScore(n, x), distScore(n, x))));
  const plan = { set: [], change: [], same: [], noDate: [], other: [], twice: [], notOn: [], rows: rows.length }, seen = new Set();
  for (const r0 of rows) {
    const r = { name: normSpace(r0.name), id: Core.cleanId(r0.id), emp: Core.cleanId(r0.emp), email: normSpace(r0.email).toLowerCase(), first: normSpace(r0.first), last: normSpace(r0.last), position: normSpace(r0.position), joined: r0.joined || '' };
    if (!r.name) continue;
    if (!r.first && !r.last) { const t = r.name.split(' '); if (t.length > 2) { r.first = t[0]; r.last = t[t.length - 1]; } }   // a full name: its first and last name too
    const short = r.first && r.last ? `${r.first} ${r.last}` : '', otherId = p => !!(r.id && idOf(p) && idOf(p) !== r.id);
    let p = (r.id && byId.get(r.id)) || null, how = p ? 'id' : '';
    if (!p && r.email && byMail.has(r.email)) { p = byMail.get(r.email); how = 'email'; }
    if (!p) { p = byName.get(normName(r.name)) || (short && byName.get(normName(short))) || null; how = p ? 'name' : ''; }
    if (!p) {   // spelt another way: the one person clearly closest, who has no other National ID
      let best = null, bs = 0, sec = 0;
      for (const q of R) { if (seen.has(q._id) || otherId(q)) continue; const sc = Math.max(close(r.name, q), short ? close(short, q) : 0); if (sc > bs) { sec = bs; bs = sc; best = q; } else if (sc > sec) sec = sc; }
      if (best && bs >= 0.8 && bs - sec >= 0.1) { p = best; how = 'similar'; }
    }
    if (!p) { plan.notOn.push(r); continue; }
    if (how !== 'id' && otherId(p)) { plan.other.push({ r, p }); continue; }
    if (seen.has(p._id)) { plan.twice.push({ r, p }); continue; }
    seen.add(p._id);
    if (!r.joined) { plan.noDate.push({ r, p }); continue; }
    const was = normSpace(p.joined), x = { r, p, how, was, to: r.joined };
    (was === r.joined ? plan.same : was ? plan.change : plan.set).push(x);
  }
  // who still has no joining date: the brands of the file first (HR's file of one brand leaves the others out)
  const fb = plan.brands = [...new Set([...plan.set, ...plan.change, ...plan.same].map(x => normSpace(x.p.brand)).filter(Boolean))];
  plan.still = R.filter(p => p.status !== 'Inactive' && !normSpace(p.joined) && !seen.has(p._id)).map((p, i) => [p, i]).sort((a, b) => (fb.includes(normSpace(b[0].brand)) - fb.includes(normSpace(a[0].brand))) || a[1] - b[1]).map(x => x[0]);
  return plan;
}
function prepareJoining(rows, src) {
  const P = planJoining(rows), n = P.set.length + P.change.length;
  mergePlan = { join: P, src };
  $('h-confirm').textContent = 'Joining dates';
  const fd = d => Forms.fmtDate(d), HOW = { email: 'found by email', name: 'found by name', similar: 'similar name' };
  const lim = (list, f, max = 12) => list.slice(0, max).map(f).join('') + (list.length > max ? `<li class="subtle">and ${list.length - max} more</li>` : '');
  const by = x => (x.how !== 'id' ? ` · ${HOW[x.how]}${x.how === 'similar' || normName(x.r.name) !== normName(x.p.name) ? `: “${esc(x.r.name)}” in the file` : ''}` : '');
  const sec = (title, list, f, note) => (list.length ? `<section class="sec"><h3>${title} · ${list.length}</h3>${note ? `<p class="hint" style="margin:0 0 6px">${note}</p>` : ''}<ul class="ilist">${lim(list, f)}</ul></section>` : '');
  const li = (nm, sg) => `<li><span class="nm" dir="auto">${esc(nm)}</span><span class="sg">${sg}</span></li>`;
  P.pick = [...P.set, ...P.change];   // what Save saves; a person found by name or email can be unticked (a National ID cannot be wrong)
  const pickLi = (x, sg) => (x.how === 'id' ? li(x.p.name, sg)
    : `<li><label class="jpick" style="display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;cursor:pointer"><input type="checkbox" data-jx="${P.pick.indexOf(x)}" checked aria-label="Save the joining date of ${esc(x.p.name)}"><span class="nm" dir="auto">${esc(x.p.name)}</span><span class="sg">${sg}</span></label></li>`);
  const byName = P.pick.filter(x => x.how !== 'id').length;
  $('confirmBody').innerHTML = `<p style="margin:0">From <b>${esc(src)}</b>: ${plural(P.rows, 'person', 'people')} with ${P.rows === 1 ? 'a hire date' : 'hire dates'}. Only the joining date changes.</p>
    <div class="minis"><div><b>${P.set.length}</b><span>new dates</span></div><div><b>${P.change.length}</b><span>changed</span></div><div><b>${P.same.length}</b><span>already right</span></div><div><b>${P.notOn.length}</b><span>not on the roster</span></div></div>
    ${byName ? `<p class="hint" style="margin:10px 0 0">${byName === P.pick.length ? 'Everyone here was found by name' : `${plural(byName, 'person was', 'people were')} found by name or email`}${P.rows && !rows.some(r => Core.cleanId(r.id)) ? ' (the file has no National IDs)' : ''}: untick anyone who is not the same person, and their date is not saved.</p>` : ''}
    ${sec('Joining date added', P.set, x => pickLi(x, `${esc(fd(x.to))}${by(x)}`))}
    ${sec('Joining date changed', P.change, x => pickLi(x, `${esc(fd(x.was))} → <b>${esc(fd(x.to))}</b>${by(x)}`))}
    ${sec('Not on the roster', P.notOn, r => li(r.name, esc([r.position, r.id ? 'ID ' + r.id : r.emp ? 'Employee ID ' + r.emp : ''].filter(Boolean).join(' · ') || '–')), 'Not added: the roster stays as it is. Add a person on People first if they should be on it.')}
    ${sec('Same name, another National ID', P.other, x => li(x.r.name, `the file says ID ${esc(x.r.id)}; ${esc(x.p.name)} on the roster has ${esc(Core.cleanId(x.p.nid))}`), 'Not changed: these look like two different people.')}
    ${sec('In the file twice', P.twice, x => li(x.r.name, `${esc(x.p.name)}: the first row is used`))}
    ${sec('No date in the file', P.noDate, x => li(x.p.name, 'nothing changes'))}
    ${P.still.length ? `<section class="sec"><h3>Still without a joining date · ${P.still.length}</h3><p class="hint" style="margin:0 0 6px">Active people on the roster who are not in this file${P.brands.length === 1 ? `, ${esc(P.brands[0])} first` : ''}. Months in the job is not checked for them.</p><ul class="ilist">${lim(P.still, p => li(p.name, esc([p.brand, p.team].filter(Boolean).join(' · ') || '–')), 8)}</ul></section>` : ''}
    <p class="hint">Names, National IDs, brands and teams stay as they are, and nobody is added or taken off. The incentive's months in the job count from these dates. You can undo it right after.</p>`;
  joinBtn(P);
  openDrawer('dConfirm');
}
/** Save counts the people still ticked */
function joinBtn(P) { const n = P.pick.filter(x => !x.skip).length; $('confirmOk').disabled = !n; $('confirmOk').textContent = n ? `Save ${plural(n, 'joining date')}` : 'Nothing to change'; }
$('confirmBody').addEventListener('change', e => {
  const c = e.target.closest('[data-jx]'), P = mergePlan && mergePlan.join; if (!c || !P) return;
  const x = P.pick[+c.dataset.jx]; if (!x) return; x.skip = !c.checked; joinBtn(P);
});
function applyJoining(M) {
  const L = M.join.pick.filter(x => !x.skip), undo = [];
  for (const x of L) { const prev = updatePerson(x.p._id, { joined: x.to }, { quiet: true }); if (prev) undo.push([x.p._id, normSpace(prev.joined)]); }
  mergePlan = null; closeDrawer(); $('h-confirm').textContent = 'Import roster'; refresh();
  if (undo.length) markFresh('roster', `joining dates for ${plural(undo.length, 'person', 'people')} from ${M.src}`);
  if (!undo.length) { toast('Nothing was changed.'); return; }
  const to = new Map(L.map(x => [x.p._id, x.to]));
  undoable(`Joining dates saved for ${plural(undo.length, 'person', 'people')} from ${M.src}.`, uhPatches(undo.map(([id, was]) => ({ id, before: { joined: was }, after: { joined: to.get(id) } }))));
}

// ================================================================ STAGE 1: attendance files, notifications, incentive, final emails, logo, forms
// ---------------------------------------------------------------- attendance files (supervisors' sheets)
const attDets = () => state.attFiles.flatMap(f => f.dets).filter(d => d.kind === 'attendance');   // the sheets (a fingerprint report's punches go to the Genesys count: punchDets)
const punchDets = () => state.attFiles.flatMap(f => f.dets).filter(d => d.kind === 'punches' && d.data);
const monthKey = () => `${state.y}-${String(state.m).padStart(2, '0')}`;
let attLoadedFor = null;
async function loadAttState() {
  if (!state.db) return;
  const k = monthKey(); if (attLoadedFor === k) return; attLoadedFor = k;
  state.attUndo = new Set(); state.attPicks = new Map();
  try {
    const s = await state.db.doc('att/' + k).get();
    if (s.exists && attLoadedFor === k) {
      const d = s.data() || {};
      state.attUndo = new Set(Array.isArray(d.undo) ? d.undo.filter(x => typeof x === 'string') : []);
      state.attPicks = new Map((Array.isArray(d.picks) ? d.picks : []).filter(x => x && typeof x.k === 'string').map(x => [x.k, x.v]));
      if (state.attFiles.length) refresh();
    }
  } catch (e) { /* defaults stay */ }
}
function persistAtt() {
  if (!state.db) return;
  const k = monthKey(), body = { undo: [...state.attUndo], picks: [...state.attPicks].map(([a, b]) => ({ k: a, v: b })) };
  queueWrite('att/' + k, () => state.db.doc('att/' + k).set(body));
}
function persistLinks() {
  if (!state.db) return;
  const body = { links: [...state.attLinks].map(([n, pid]) => ({ n, pid })) };
  queueWrite('config/attLinks', () => state.db.doc('config/attLinks').set(body));
}
function placeAttendance(it, dets) {
  const list = dets.filter(d => (d.kind === 'attendance' || d.kind === 'punches') && d.data).map(d => ({ ...d, file: it.name, _uid: ++uid }));   // a fingerprint report is kept with the sheets
  if (!list.length) return false;
  state.attFiles = state.attFiles.filter(f => f.name !== it.name);
  state.attFiles.push({ fid: it.fid, name: it.name, size: it.size, dets: list });
  placeTeamKpis(it.name, list);
  return true;
}
// ---- a team's own workbook (the CT incentive file, Core.parseDayBlocks): its days are attendance, and its month's Utilization (the
// average of each day's %) is kept for the month in ksrc/<month>, where the CT scorecard reads what the KPI file has not
const UTIL_KEY = Kpi.key('Utilization');
/** the month most of a sheet's dates are in */
function datesMonth(ds) { const by = new Map(); for (const x of ds || []) if (x && x.y) { const k = ymKey(x.y, x.m); by.set(k, (by.get(k) || 0) + 1); } const t = [...by].sort((a, b) => b[1] - a[1])[0]; return t ? t[0] : ''; }
function placeTeamKpis(name, dets) {
  for (const d of dets) {
    const D = d.data; if (!D || D.layout !== 'dayBlocks') continue;
    const P = D.people.filter(x => typeof x.util === 'number' && Number.isFinite(x.util)), k = datesMonth(D.dates); if (!P.length || !k) continue;
    const rec = { name, sheet: d.sheet || '', at: new Date().toISOString(), by: whoNow(), rows: P.map(x => ({ id: x.id || '', name: x.name, cols: { [UTIL_KEY]: x.util }, days: x.utilDays })) };
    ksrcSet(k, name, rec);
  }
}
/** a file's KPI values for a month put in, replaced (rec) or taken out (null), kept with the shared data */
function ksrcSet(k, name, rec) {
  const cur = state.ksrc[k] && Array.isArray(state.ksrc[k].files) ? state.ksrc[k].files : [], files = cur.filter(f => f && f.name !== name);
  if (rec) files.push(rec);
  if (files.length) state.ksrc[k] = { files }; else delete state.ksrc[k];
  if (state.db) queueWrite(`ksrc/${k}`, () => (files.length ? state.db.doc(`ksrc/${k}`).set(JSON.parse(JSON.stringify(state.ksrc[k]))) : state.db.doc(`ksrc/${k}`).delete()));
  state.kxVer++;
}
/** the months and records a file gave KPI values for: [[month, rec]] */
const ksrcOf = name => Object.entries(state.ksrc).flatMap(([k, x]) => (x && Array.isArray(x.files) ? x.files.filter(f => f && f.name === name).map(f => [k, f]) : []));
const attOf = pid => (state.attRes && state.attRes.byPerson.get(pid)) || null;
function effRoster() { return state.ctx ? state.ctx.roster : rosterRows(); }


// ---------------------------------------------------------------- IDs file: keeps the roster's National IDs, brands and teams in line with HR's list
function idsRowsOf(det) {
  return (det.data || []).map(r => ({ id: Core.cleanId(r.id) || '', name: normSpace(r.name), brand: normSpace(r.team), team: normSpace(r.dep) })).filter(r => r.name);
}
const looksLikeIds = det => { const rows = idsRowsOf(det); return rows.length >= 3 && rows.filter(r => r.id.length >= 8).length >= rows.length * 0.6 && !(det.data || []).some(r => normSpace(r.status) || normSpace(r.sys)); };   // a full roster (with Status or system names) is imported as a roster instead
function placeIds(it, det) {
  const rows = idsRowsOf(det);
  state.idsFile = { name: it.name, at: new Date().toISOString(), rows, keep: state.idsFile && state.idsFile.name === it.name ? state.idsFile.keep || [] : [] };
  state.idsAuto = true; persistIds();
}
function persistIds() { if (!state.db) return; const F = state.idsFile; queueWrite('config/ids', () => (F ? state.db.doc('config/ids').set(F) : state.db.doc('config/ids').delete())); }
function idSync() {
  const F = state.idsFile; if (!F) return null;
  const R = rosterRows(), byId = new Map(), byName = new Map(), keep = new Set(F.keep || []);
  R.forEach(p => { const id = Core.cleanId(p.nid); if (id && !byId.has(id)) byId.set(id, p); [p.name, p.sys].forEach(n => { const k = normName(n); if (k && !byName.has(k)) byName.set(k, p); }); });
  R.forEach(p => akaOf(p).forEach(n => { const k = normName(n); if (k && !byName.has(k)) byName.set(k, p); }));   // a name the person had before still finds them
  const out = { match: 0, fills: [], fuzzy: [], clashes: [], diffs: [], notOn: [], missing: [] }, seen = new Set();
  for (const r of F.rows) {
    let p = r.id && byId.get(r.id), how = 'id';
    if (!p) { p = byName.get(normName(r.name)); how = 'name'; }
    if (!p) {
      let best = null, bs = 0, second = 0;
      for (const q of R) { if (seen.has(q._id)) continue; const sc = Math.max(Core.nameScore(r.name, q.name), q.sys ? Core.nameScore(r.name, q.sys) : 0, ...akaOf(q).map(a => Core.nameScore(r.name, a))); if (sc > bs) { second = bs; bs = sc; best = q; } else if (sc > second) second = sc; }
      if (best && bs >= 0.8 && bs - second >= 0.1 && !Core.cleanId(best.nid)) { p = best; how = 'fuzzy'; }
    }
    if (!p) { out.notOn.push(r); continue; }
    seen.add(p._id);
    const pid = Core.cleanId(p.nid);
    if (how === 'id') out.match++;
    else if (how === 'fuzzy') { if (!keep.has(`fuzzy:${p._id}:${r.id}`)) out.fuzzy.push({ p, r }); }
    else if (!pid && r.id) out.fills.push({ p, r });
    else if (r.id && pid !== r.id && !keep.has(`clash:${p._id}:${r.id}`)) out.clashes.push({ p, r, rosterId: pid });
    else out.match++;
    const fb = BRANDS.includes(r.brand) ? r.brand : '', ft = DEP_ORDER.includes(r.team) ? r.team : '';
    const db = fb && fb !== normSpace(p.brand), dt = ft && ft !== normSpace(p.team);
    if ((db || dt) && !keep.has(`diff:${p._id}:${fb}|${ft}`)) out.diffs.push({ p, r, brand: fb || p.brand, team: ft || p.team, key: `diff:${p._id}:${fb}|${ft}` });
  }
  out.missing = R.filter(p => p.status !== 'Inactive' && !seen.has(p._id));
  return out;
}
/** safe fixes, made once when the IDs file arrives: an empty National ID on the roster takes the ID from the file (same name) */
function applyIdFills(sync) {
  const keep = new Set(state.idsFile.keep || []), list = sync.fills.filter(f => !state.idsUndo.has(f.p._id) && !keep.has('nofill:' + f.p._id));
  if (!list.length) return 0;
  for (const f of list) {
    const prev = f.p.nid || '';
    updatePerson(f.p._id, { nid: f.r.id }, { quiet: true });
    state.idsLog.push({ key: 'idfill:' + f.p._id, pid: f.p._id, prev, text: `${f.p.name}: National ID ${f.r.id} added from ${state.idsFile.name}` });
  }
  return list.length;
}
function keepIds(key) { const F = state.idsFile; if (!F) return; F.keep = [...new Set([...(F.keep || []), key])]; persistIds(); }
function renderIdsCard() {
  const el = $('idsCard'), F = state.idsFile, S = state.idSync;
  el.hidden = !F; if (!F) return;
  const open = S ? S.fuzzy.length + S.clashes.length + S.diffs.length + S.notOn.length : 0;
  el.innerHTML = `<div class="top"><div class="ttl"><span class="ico"><svg><use href="#i-check"/></svg></span><h3>IDs file</h3></div>${open ? `<span class="pill warn">${plural(open, 'item')} to check</span>` : '<span class="pill good">Roster in line</span>'}</div>
    <div class="fname" dir="auto">${esc(F.name)}</div><div class="meta">${plural(F.rows.length, 'person', 'people')} · kept with the page, so it is used every month until you drop a newer one</div>
    <div class="kv"><div><b>${S ? S.match : 0}</b><span>match the roster</span></div><div><b>${state.idsLog.length}</b><span>IDs added</span></div><div><b>${open}</b><span>to check</span></div><div><b>${S ? S.missing.length : 0}</b><span>on the roster, not in the file</span></div></div>
    <div class="acts"><button class="btn sm ${open ? 'primary' : ''}" id="idsNotes">Open the checks</button><button class="btn sm ghost" id="idsRemove">Remove</button></div>`;
}

// ---------------------------------------------------------------- notifications (the bell)
function fixLabel(id) { return state.fixText.get(id) || id.replace(/^[a-z]+:/, ''); }
function computeNotes() {
  const out = [], R = state.attRes, c = state.ctx, set = state.settings, Ml = MON[state.m - 1];
  const add = n => out.push(n);
  // day codes or headings added as people (an attendance sheet's legend under its names, once read as people): one Remove for all
  const np = rosterRows().filter(p => Core.notAPerson(p.name));
  if (np.length) add({ id: 'notpeople', sev: 'warn', group: 'Roster', title: `${plural(np.length, 'entry', 'entries')} in the roster ${np.length === 1 ? 'is' : 'are'} not a person: ${np.slice(0, 8).map(p => `"${normSpace(p.name)}"`).join(', ')}${np.length > 8 ? ' and more' : ''}`,
    body: 'Day codes or headings from an attendance sheet (its legend under the names), added as people. They are left out of the deduction email and its workbook. Remove them from the roster.', rmNp: true });
  if (R) {
    for (const f of R.fixes) state.fixText.set(f.id, f.text);
    for (const cl of R.clashes) {
      const tardy = cl.kind === 'tardy';
      add({ id: 'pick:' + cl.key, sev: cl.chosen !== undefined ? 'done' : 'decide', group: 'Attendance',
        title: tardy ? `${cl.name}: which tardy total?` : `${cl.name}, ${cl.day} ${Ml}: the files disagree`,
        body: tardy ? `${cl.text}. Day cells are used until you choose.` : 'Until you choose, the value from the file where this person has the most days is used.', pick: cl });
    }
    for (const f of R.fixes) add({ id: 'fix:' + f.id, sev: 'fixed', group: f.kind === 'tabs' || f.kind === 'dates' ? 'Attendance files' : 'Attendance', title: f.text + (f.count > 1 ? ` (${f.count.toLocaleString('en-US')} cells)` : ''), undo: f.undoable ? f.id : null });
    for (const fid of state.attUndo) if (!R.fixes.some(f => f.id === fid)) add({ id: 'undone:' + fid, sev: 'info', group: 'Attendance', title: `Undone: ${fixLabel(fid)}`, redo: fid });
    R.unmatched.forEach((u, i) => add({ id: 'unm:' + normName(u.name), sev: 'warn', group: 'Attendance', title: `Not on the roster: ${u.name}`,
      body: `${u.idRaw ? 'ID ' + u.idRaw + ' · ' : ''}${u.src} · ${plural(u.filled, 'day')} filled. This attendance is left out until you add or link the person.`, unm: i }));
    for (const w of R.warns) add({ id: 'w:' + w.text, sev: 'warn', group: 'Attendance', title: w.text });
    if (R.cross.length) add({ id: 'cross', sev: 'warn', group: 'Attendance vs Genesys', title: `${plural(R.cross.length, 'day')} where the attendance and Genesys disagree`, body: 'Check these with the supervisors. Nothing was changed.', list: R.cross.map(x => x.text) });
    if (R.missing.length) add({ id: 'missing', sev: 'info', group: 'Attendance', title: `${plural(R.missing.length, 'active person', 'active people')} with no attendance in any file`, body: `They show with ⚠ in the incentive Attendance Report. ${R.genesys != null ? 'Their supervisor has not sent the attendance template yet: drop it here when it comes.' : 'CC and SM come from the Schedule and the Agent Status Timeline; the other departments from their supervisor\'s attendance template. Drop what is missing, or fill them in Excel.'}`, list: R.missing.map(p => `${p.name} (${p.team || '–'})`) });
    if (R.partial.length) add({ id: 'partial', sev: 'info', group: 'Attendance', title: `${plural(R.partial.length, 'person', 'people')} with blank days`, list: R.partial.map(p => `${p.name}: ${plural(p.blank, 'blank day')}`) });
    // the attendance templates: rows that could not be used (no date, a date in another month, a name not on the Team sheet)
    for (const f of state.attFiles) for (const d of f.dets) { const T = d.data && d.data.template; if (T && T.warns.length) add({ id: 'tpl:' + f.name, sev: 'warn', group: 'Attendance files', title: `${f.name}: ${plural(T.warns.length, 'thing')} to look at in ${T.spv ? T.spv + '\'s' : 'the'} template`, body: 'Fix them in the file and drop it again, or correct the days on the Team page.', list: T.warns }); }
    const skipped = R.files.filter(f => !f.used);
    if (skipped.length) add({ id: 'skipped', sev: 'info', group: 'Attendance files', title: `${plural(skipped.length, 'tab')} skipped because the dates are not ${MONTH_LONG[state.m - 1]} ${state.y}`, list: skipped.map(f => `${f.file} · ${f.sheet}: ${f.reason}`) });
  }
  const S = state.idSync, Fi = state.idsFile;
  if (S && Fi) {
    for (const l of state.idsLog) add({ id: 'ids:' + l.key, sev: 'fixed', group: 'IDs file', title: l.text, idsUndo: l.pid });
    for (const f of S.fuzzy) add({ id: `ids:fuzzy:${f.p._id}`, sev: 'decide', group: 'IDs file', title: `Same person? "${f.r.name}" (ID ${f.r.id}) in the IDs file looks like "${f.p.name}" on the roster`, body: 'Yes adds the ID to the roster.', idsAct: [['fuzzyyes', f.p._id, f.r.id, 'Yes, same person'], ['keep', `fuzzy:${f.p._id}:${f.r.id}`, '', 'No']] });
    for (const x of S.clashes) add({ id: `ids:clash:${x.p._id}`, sev: 'decide', group: 'IDs file', title: `${x.p.name}: two National IDs`, body: `The roster says ${x.rosterId}; ${Fi.name} says ${x.r.id}.`, idsAct: [['useid', x.p._id, x.r.id, `Use ${x.r.id} (IDs file)`], ['keep', `clash:${x.p._id}:${x.r.id}`, '', `Keep ${x.rosterId} (roster)`]] });
    for (const x of S.diffs) add({ id: `ids:${x.key}`, sev: 'decide', group: 'IDs file', title: `${x.p.name}: brand or team differs`, body: `Roster: ${x.p.brand || '–'} · ${x.p.team || '–'}. IDs file: ${x.brand} · ${x.team}.`, idsAct: [['usebt', x.p._id, `${x.brand}|${x.team}`, 'Use the IDs file'], ['keep', x.key, '', 'Keep the roster']] });
    S.notOn.forEach((r, i) => add({ id: `ids:noton:${r.id || normName(r.name)}`, sev: 'warn', group: 'IDs file', title: `In the IDs file but not on the roster: ${r.name}`, body: `ID ${r.id || '–'} · ${r.brand || '–'} · ${r.team || '–'}`, idsAct: [['addrow', String(i), '', 'Add to the roster']] }));
    if (S.missing.length) add({ id: 'ids:missing', sev: 'info', group: 'IDs file', title: `${plural(S.missing.length, 'active person', 'active people')} on the roster but not in the IDs file`, body: 'Often managers and support teams. Nothing was changed.', list: S.missing.map(p => `${p.name} (${p.team || '–'})`) });
  }
  const hk = Object.keys(state.history).sort();
  if (hk.length) {
    const noAdh = hk.filter(k => !state.history[k].rows.some(r => r.adh != null));
    add({ id: 'hist', sev: 'info', group: 'History', title: `${plural(hk.length, 'month')} in the history: ${ymLabel(hk[0])} to ${ymLabel(hk[hk.length - 1])}`, body: noAdh.length ? `The ${noAdh.map(ymLabel).join(', ')} file${noAdh.length > 1 ? 's have' : ' has'} no adherence values (the tabs are empty), so those months show attendance and AHT only.` : 'See Review › History, or a person\'s page.', go: 'history' });
  }
  if (state.ghistNotes && state.ghistNotes.length) add({ id: 'ghist', sev: 'info', group: 'History', title: 'Genesys exports added to the history', body: 'Deduction is only kept for agents whose schedule covers the whole month.', list: state.ghistNotes, go: 'history' });
  kpiNotes(add);
  dupNotes(add);   // the same person twice, two people on one Genesys name or National ID: with or without exports
  { const rf = rosterScan(), n = rf.filter(f => f.g !== 'info').length, s = rf.filter(f => f.g === 'sure').length;
    if (n) add({ id: 'rosterfix', sev: 'info', group: 'Roster', title: `Roster: ${plural(n, 'thing')} to fix${s ? ` (${s} sure)` : ''}`, body: 'Fix the roster lists them with their evidence: the sure fixes in one click, the others one by one. Each can be undone.', go: 'rosterfix' }); }
  if (c) {
    for (const a of state.autoLinks) add({ id: 'alink:' + a.pid, sev: 'fixed', group: 'Genesys', title: `${a.roster} is "${a.name}" in Genesys`, body: 'Saved as the system name, so the exports match.', unlink: a.pid });
    sysLinkNotes(add);
    if (state.issues.length) add({ id: 'gen-unm', sev: 'warn', group: 'Genesys', title: `${plural(state.issues.length, 'name')} in the Genesys exports ${state.issues.length === 1 ? 'is' : 'are'} not on the roster`, body: 'They are left out of the reports.', go: 'issues', list: state.issues.map(x => x.name + (x.sugg ? ` – looks like ${x.sugg.name}` : x.several ? ' – several people fit' : '')) });
    // people on the sheets whom Genesys has scheduled with no sign-on in the month: their sheet counts (withGenesys), said here (21 December 2026)
    const noSign = (state.attRes && state.attRes.noSign) || [];
    if (noSign.length) add({ id: 'nosign', sev: 'warn', group: 'Genesys', title: `${plural(noSign.length, 'person', 'people')} on the sheets with no Genesys sign-on this month`, body: 'They are in the Schedule but not in the Agent Status Timeline, so their late minutes cannot come from Genesys: their sheet\'s days and Tardy count. Check that the Agent Status Timeline is the whole month\'s, for every team.', list: noSign.map(pid => { const p = state.roster.find(q => q._id === pid); return p ? p.name : pid; }) });
    if (state.slots.schedule && state.slots.timeline && c.checks.noTimeline.length) add({ id: 'notl', sev: 'warn', group: 'Genesys', title: `${plural(c.checks.noTimeline.length, 'scheduled agent')} with no status timeline`, body: 'Their Actual is 0, so their deduction is 0 every day.', list: c.checks.noTimeline });
    // an AHT over an hour is no handle time (21 December 2026: a value of many hours was once read for one agent and went to the AHT sheets)
    const longAht = c.rawAht.filter(x => typeof x.sec === 'number' && x.sec > 3600);
    if (longAht.length) add({ id: 'ahtlong', sev: 'warn', group: 'Genesys', title: `${plural(longAht.length, 'agent')} with an AHT over an hour`, body: 'Not a handle time: check their row in the Agent Performance Summary before the incentive workbooks go out. The AHT sheets show it as it was read.', list: longAht.map(x => `${x.name}: ${hmsOf(x.sec)} (${Math.round(x.sec).toLocaleString('en-US')} seconds)`) });
    const multi = c.rawAht.filter(x => (x.alt || []).length > 1);
    if (multi.length) add({ id: 'ahtmulti', sev: 'info', group: 'Genesys', title: `${plural(multi.length, 'agent')} with more than one AHT row (one per media type)`, body: 'The voice AHT is used. They are marked in the incentive AHT tab.', list: multi.map(x => `${x.name}: ${x.alt.map(a => `${a.media || '?'} ${mss(a.sec)}`).join(', ')}`) });
    expDupNotes(c, add);   // one display name twice inside an export
    const inc = incModel();
    if (inc && inc.full.length) add({ id: 'incfull', sev: 'info', group: 'Incentive', title: `${plural(inc.full.length, 'person', 'people')} in the incentive Adherence tab at 100%`, body: `Team${set.incFullAdhTeams.length > 1 ? 's' : ''} ${set.incFullAdhTeams.join(', ')} ${set.incFullAdhTeams.length > 1 ? 'have' : 'has'} no Genesys adherence. Change this in Settings.`, list: inc.full.map(r => r.name) });
    const noId = inc ? inc.att.filter(r => !/^\d{6,}$/.test(r.id)).map(r => r.name) : [];
    if (noId.length) add({ id: 'noid', sev: 'warn', group: 'Roster', title: `${plural(noId.length, 'person', 'people')} in the reports without a National ID`, body: 'Add it in People. The emails and the incentive file need it.', list: noId });
  }
  return out;
}
let notesPrimed = false, lastNoteIds = new Set();
function notify() {
  const N = checkNotes(), open = N.filter(n => n.sev === 'decide' || n.sev === 'warn');   // counted as Review › Checks counts them
  const b = $('bellN'); b.textContent = open.length; b.hidden = !open.length;
  $('bell').setAttribute('aria-label', open.length ? `Notifications: ${plural(open.length, 'item')} to check` : 'Notifications');
  const fresh = open.filter(n => !lastNoteIds.has(n.id));
  lastNoteIds = new Set(N.map(n => n.id));
  if (notesPrimed && fresh.length) { $('bell').classList.remove('ping'); void $('bell').offsetWidth; $('bell').classList.add('ping'); }
  notesPrimed = true;
}
/** after files are read: one pop-up with what the checks found */
function notesSummary() {
  const N = checkNotes(), nd = N.filter(n => n.sev === 'decide').length, nw = N.filter(n => n.sev === 'warn').length;
  const nf = state.attRes ? state.attRes.fixes.reduce((t, f) => t + (f.undoable === false ? 0 : f.count), 0) : 0;
  const parts = [nf && `${nf.toLocaleString('en-US')} attendance ${nf === 1 ? 'cell' : 'cells'} fixed`, nd && `${nd} to decide`, nw && `${plural(nw, 'thing')} to check`].filter(Boolean);
  return parts.length ? parts.join(', ') : '';
}
function openNotes() { renderNotes(); openDrawer('dNotes'); }
const optLabel = (v, tardy) => (tardy ? `${v} min` : typeof v === 'number' ? `${v} min late` : String(v));
function renderNotes() {
  if ($('dNotes').hidden && openId !== 'dNotes' && !state.notesForce) { /* rendered on open */ }
  const N = state.notes, R = state.attRes;
  const groups = [['decide', 'Needs your decision'], ['warn', 'Please check'], ['fixed', 'Fixed automatically'], ['info', 'For your information'], ['done', 'Decided by you']];
  const open = checkNotes().filter(n => n.sev === 'decide' || n.sev === 'warn').length;   // counted as the bell and Review › Checks count them
  $('notesSub').textContent = N.length ? `${plural(open, 'item')} to look at · ${plural(N.filter(n => n.sev === 'fixed').length, 'automatic fix', 'automatic fixes')}` : '';
  if (!N.length) { $('notesBody').innerHTML = emptyCard('Nothing to report', state.ctx || state.attFiles.length ? 'Every check passed.' : 'Drop the exports and the attendance files on Import. Every file is checked, and anything odd shows up here.'); if (checksShown()) renderChecks(); return; }
  const item = n => noteItemHtml(n);
  $('notesBody').innerHTML = groups.map(([sev, label]) => { const L = N.filter(n => n.sev === sev); return L.length ? `<section class="sec"><h3>${esc(label)} <span class="badge ${sev === 'decide' || sev === 'warn' ? 'n' : ''}">${L.length}</span></h3><ul class="notes">${L.map(item).join('')}</ul></section>` : ''; }).join('');
  if (checksShown()) renderChecks();
}
let freeMemo = null;
/** one check, with its actions: the same in the bell's drawer and in Review › Checks */
function noteItemHtml(n, opts = {}) {
  const R = state.attRes;
  if (!freeMemo || freeMemo.v !== state.ver || freeMemo.n !== state.roster.length) freeMemo = { v: state.ver, n: state.roster.length, L: rosterRows().slice().sort((a, b) => a.name.localeCompare(b.name)) };
  const free = freeMemo.L;
  {
    let acts = '';
    if (n.pick) {
      const cl = n.pick, tardy = cl.kind === 'tardy';
      acts = `<div class="picks" role="group" aria-label="Choose the value">${cl.options.map(o => { const on = String(o.v) === String(cl.current); return `<button class="btn sm ${on ? 'primary' : ''}" aria-pressed="${on}" data-pick="${esc(cl.key)}" data-v="${esc(JSON.stringify(o.v))}"><b>${esc(optLabel(o.v, tardy))}</b><span class="subtle">${esc(o.src)}</span></button>`; }).join('')}${cl.chosen !== undefined ? `<button class="linkbtn" data-unpick="${esc(cl.key)}">Change</button>` : ''}</div>`;
    }
    if (n.undo) acts = `<button class="btn sm ghost" data-undo="${esc(n.undo)}">Undo</button>`;
    if (n.redo) acts = `<button class="btn sm ghost" data-redo="${esc(n.redo)}">Redo the fix</button>`;
    if (n.unm != null && R) {
      const u = R.unmatched[n.unm];
      acts = `<div class="acts"><button class="btn sm" data-attadd="${n.unm}">Add to the roster</button><select class="cell" data-attlink="${n.unm}" aria-label="Link ${esc(u.name)} to a person"><option value="">Same person as…</option>${free.map(p => `<option value="${esc(p._id)}">${esc(p.name)}</option>`).join('')}</select></div>`;
    }
    if (n.rmNp) acts = '<button class="btn sm" data-rmnp="1">Remove them</button>';
    if (n.go) acts = `<button class="btn sm" data-gonote="${esc(n.go)}">${n.go === 'history' ? 'Open the history' : n.go === 'kpi' ? 'Open the KPI results' : n.go === 'dups' ? 'Review duplicates' : n.go === 'hiredates' ? 'Import hire dates' : n.go === 'rosterfix' ? 'Fix the roster' : 'Review'}</button>`;
    if (n.unlink) acts = `<button class="btn sm ghost" data-unlink="${esc(n.unlink)}">Undo</button>`;
    if (n.idsUndo) acts = `<button class="btn sm ghost" data-idsundo="${esc(n.idsUndo)}">Undo</button>`;
    if (n.idsAct) acts = `<div class="acts">${n.idsAct.map(([a, x, v, l], i) => `<button class="btn sm ${i ? 'ghost' : ''}" data-ida="${a}" data-idx="${esc(x)}" data-idv="${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
    const list = n.list && n.list.length ? `<details><summary>${plural(n.list.length, 'line')}</summary><ul>${n.list.slice(0, 200).map(t => `<li dir="auto">${esc(t)}</li>`).join('')}${n.list.length > 200 ? `<li class="subtle">and ${n.list.length - 200} more</li>` : ''}</ul></details>` : '';
    if (opts.row) return checkRowHtml(n, acts, list);
    return `<li class="note ${n.sev}"><div class="nt"><span class="tag">${esc(n.group || '')}</span><b dir="auto">${esc(n.title)}</b>${n.body ? `<span class="hint">${esc(n.body)}</span>` : ''}${list}</div>${acts ? `<div class="na">${acts}</div>` : ''}</li>`;
  }
}


/** the sheets' result with Genesys filling in everyone they do not list: CC and SM come from Genesys with nothing to send, the other
    departments from their supervisors' templates. "Missing" is someone of a template department in neither: for CC and SM, no day
    in Genesys means no schedule this month (the no-schedule check names them) */
function withGenesys(R, A) {
  const byPerson = new Map(R.byPerson), gen = [], T = new Set(tplTeams());
  for (const [pid, a] of A.byPerson) if (!byPerson.has(pid)) { byPerson.set(pid, a); gen.push(pid); }
  // the late minutes come from Genesys (the first sign-on against the scheduled start, every minute, less an exception that opens the
  // shift) and for the SM team from the fingerprint report, for someone on a supervisor's sheet too (21 December 2026, the WFM team's
  // decision: before, a sheet's days and its Tardy column counted for everyone it listed, and an SM agent's punches only when the sheet
  // had no minutes typed). The sheet keeps each day's leave, OFF and Absent, and every day Genesys has nothing for; a day the sheet has
  // as attended (Attend, or minutes typed) takes Genesys's: Attend, or its late minutes. The sheet's Tardy column does not count for
  // them. The supervisors correct the days in Cadence: their corrections are on both, so they stand whichever counts
  // Someone Genesys has scheduled with no sign-on in the whole month (the Agent Status Timeline does not have them, or not that month)
  // gives no late minutes to take: their sheet stands, its Tardy column too, and Review › Checks names them (noSign)
  let fromGen = 0, fromFp = 0; const noSign = [];
  for (const [pid, a] of R.byPerson) {
    const g = A.byPerson.get(pid); if (!g || !Array.isArray(g.auto) || !g.auto.some(v => v != null)) continue;   // nothing of theirs in Genesys
    const att = v => v === 'Attend' || typeof v === 'number';
    if (!g.days.some((v, i) => g.auto[i] != null && att(v))) { noSign.push(pid); continue; }   // not one sign-on: the sheet's
    const days = a.days.slice();
    for (let i = 0; i < days.length; i++) {
      const v = days[i], gv = g.days[i]; if (g.auto[i] == null) continue;   // Genesys has nothing that day: the sheet's
      if (v == null) days[i] = gv;   // the sheet has nothing that day: Genesys's
      else if (att(v) && att(gv)) days[i] = gv;   // attended: Genesys's minutes
    }
    const fp = (g.srcs || []).includes('Fingerprint');
    byPerson.set(pid, { ...a, days, tardyFile: null, dayTardy: days.reduce((t, v) => t + (typeof v === 'number' ? v : 0), 0), srcs: [...new Set([...(a.srcs || []), ...(g.srcs || ['Genesys'])])] });
    if (fp) fromFp++; else fromGen++;
  }
  const tardy = [...byPerson.values()].reduce((t, a) => t + (a.dayTardy || a.tardyFile || 0), 0);
  return { ...R, byPerson, missing: R.missing.filter(p => !byPerson.has(p._id) && T.has(normSpace(p.team))), genesys: gen.length, last: A.last, noSign, stats: { ...R.stats, people: byPerson.size, tardy, fromGen, fromFp, noSign: noSign.length, noSched: gen.filter(pid => A.byPerson.get(pid).noSched).length } };
}
const tplBtn = () => (tplTeams().length ? '<button class="btn sm" id="attTplBtn">Attendance templates</button>' : '');
function renderAttCard() {
  const el = $('attCard'), F = state.attFiles, R = state.attRes;
  const isPunch = f => f.dets.some(d => d.kind === 'punches'), PF = F.filter(isPunch);
  const punchLi = f => { const P = punchIndex(state.y, state.m), mine = P.byFile.get(f.name) || { people: 0, matched: 0, punches: 0 };
    return `<li><div class="fname" dir="auto">${esc(f.name)}</div><div class="meta">${fmtSize(f.size)} · fingerprint report: ${plural(mine.punches, 'punch', 'punches')} of ${plural(mine.people, 'person', 'people')} in ${esc(MONTH_LONG[state.m - 1])}${mine.people > mine.matched ? ` · <span class="bad">${mine.people - mine.matched} not on the roster</span>` : ''}</div><button class="btn sm ghost" data-unatt="${esc(f.name)}">Remove</button></li>`; };
  if (F.length === PF.length && R && R.auto) {
    const ed = [...R.byPerson.values()].reduce((t, a) => t + (a.edited || 0), 0);
    el.classList.add('ready');
    el.innerHTML = `<div class="top"><div class="ttl"><span class="ico"><svg><use href="#i-check"/></svg></span><h3>Attendance</h3></div><span class="pill good">From Genesys</span></div>
      <p class="hint uxhelp">Counted from the Schedule and the Agent Status Timeline, as the CC and SM supervisors did: a scheduled day with a sign-on is Attend (or the late minutes), no sign-on is Absent, a leave in the schedule is that leave, no shift is OFF. Days after ${R.last} ${MON[state.m - 1]} stay empty until the next export. Supervisors correct their own team's days in their Team page; sick leave, which the schedule does not have, is corrected there.${tplTeams().length ? ` ${esc(tplTeams().join(', '))} send the attendance template: drop the filled files here and they are used for the people they list.` : ''}</p>
      <div class="kv"><div><b>${R.stats.people}</b><span>people counted</span></div><div><b>${ed}</b><span>days corrected by supervisors</span></div><div><b>${(R.stats.tardy || 0).toLocaleString('en-US')}</b><span>late minutes</span></div><div><b>${R.last || '–'}</b><span>last day with data</span></div></div>
      ${PF.length ? `<p class="hint">The fingerprint reports count too: a scheduled day with a punch is attended (late from the shift's punch in, the first punch from two hours before its start, in whole minutes: 14:07:36 for 14:00 is 7; a night shift's punch out the next morning is not the next shift's punch in), and a day the status timeline does not reach yet is theirs. A report of another month is kept with that month's saved uploads.${R.stats.noSched ? ` ${plural(R.stats.noSched, 'SM agent has', 'SM agents have')} no Genesys schedule: their days are the days they punched, late from the shift start nearest the punch in (06:00 or 14:00; a night shift's late start needs their schedule in the Schedule export).` : ''}</p><ul class="attfiles">${PF.map(punchLi).join('')}</ul>` : ''}
      <div class="acts">${tplBtn()}<button class="btn sm" id="attPick">Add filled templates or sheets</button></div>`;
    return;
  }
  if (!F.length) { el.innerHTML = `<div class="top"><div class="ttl"><span class="ico"><svg><use href="#i-file"/></svg></span><h3>Supervisors' attendance</h3></div><span class="pill">Optional</span></div>
    <p class="hint uxhelp">CC and SM come from Genesys once the Schedule and the Agent Status Timeline are in. ${tplTeams().length ? `${esc(tplTeams().join(', '))} send the attendance template (one row per late, absent, leave or day off): make them with Attendance templates, then drop the filled files here. ` : ''}Older attendance sheets (.xlsx or .xlsb) work too: the right month's tab is picked by its dates and names and IDs are matched to the roster. The CT team's incentive workbook (a block per day ending in Attendance) gives its agents' days and the month's Utilization.</p>
    <div class="acts">${tplBtn()}<button class="btn sm" id="attPick">Choose files</button></div>`; el.classList.remove('ready'); return; }
  el.classList.add('ready');
  const open = state.notes.filter(n => (n.sev === 'decide' || n.sev === 'warn') && /^Attendance/.test(n.group || '')).length;
  const fixes = R ? R.fixes.reduce((t, f) => t + (f.undoable === false ? 0 : f.count), 0) : 0;
  const rows = F.map(f => {
    if (isPunch(f)) return punchLi(f);   // a fingerprint report: who came, and when (the SM team's attendance)
    const info = R ? R.files.filter(x => x.file === f.name) : [], used = info.filter(x => x.used);
    const kx = ksrcOf(f.name).filter(([, rec]) => Array.isArray(rec.rows)).map(([k, rec]) => `Utilization for ${plural(rec.rows.length, 'person', 'people')}${k !== monthKey() ? ` (${ymLabel(k)})` : ''}`);   // what a team's own workbook gives the scorecards too
    return `<li><div class="fname" dir="auto">${esc(f.name)}</div><div class="meta">${fmtSize(f.size)} · ${used.length ? `used ${esc(used.map(x => `${normSpace(x.sheet)} (${x.filled} people)`).join(', '))}` : 'no tab for this month'}${info.length > used.length ? ` · ${plural(info.length - used.length, 'tab')} for other months skipped` : ''}${kx.length ? ` · ${esc(kx.join(', '))}` : ''}</div><button class="btn sm ghost" data-unatt="${esc(f.name)}">Remove</button></li>`;
  }).join('');
  el.innerHTML = `<div class="top"><div class="ttl"><span class="ico"><svg><use href="#i-check"/></svg></span><h3>Supervisors' attendance</h3></div>${open ? `<span class="pill warn">${plural(open, 'item')} to check</span>` : '<span class="pill good">Ready</span>'}</div>
    <div class="kv"><div><b>${F.length}</b><span>files</span></div><div><b>${R ? R.stats.people - (R.genesys || 0) : 0}</b><span>people in them</span></div><div><b>${R && R.genesys ? R.genesys : 0}</b><span>from Genesys</span></div><div><b>${(R ? R.stats.tardy : 0).toLocaleString('en-US')}</b><span>tardy minutes</span></div><div><b>${fixes.toLocaleString('en-US')}</b><span>cells fixed</span></div></div>
    <ul class="attfiles">${rows}</ul>
    ${R && R.stats.noSched ? `<p class="hint">${plural(R.stats.noSched, 'SM agent has', 'SM agents have')} no Genesys schedule and is on no sheet: their days are the days they punched, late from the shift start nearest the punch in (06:00 or 14:00; a night shift's late start needs their schedule in the Schedule export).</p>` : ''}
    ${R && R.stats.noSign ? `<p class="hint warnline" data-nosign>${plural(R.stats.noSign, 'person on the sheets has', 'people on the sheets have')} no sign-on in Genesys this month (in the Schedule, not in the Agent Status Timeline): their sheet's days and Tardy count. Review › Checks names them.</p>` : ''}
    ${R && (R.stats.fromGen || R.stats.fromFp) ? `<p class="hint" data-fromgen>${plural((R.stats.fromGen || 0) + (R.stats.fromFp || 0), 'person on the sheets takes', 'people on the sheets take')} their late minutes from Genesys${R.stats.fromFp ? ` (${R.stats.fromFp} of the SM team from the fingerprint report, against the scheduled shift)` : ''}, not from the sheets' Tardy: the sheets keep their leaves, absences and days off, and the days Genesys has nothing for. The supervisors correct the days in Cadence.</p>` : ''}
    ${R && R.genesys ? `<p class="hint">Everyone the files do not list (CC and SM, ${plural(R.genesys, 'person', 'people')}) is counted from the Schedule and the Agent Status Timeline.</p>` : state.ctx && !(state.slots.schedule && state.slots.timeline) ? '<p class="hint">Add the Schedule and the Agent Status Timeline to count CC and SM from Genesys.</p>' : ''}
    <div class="acts">${tplBtn()}<button class="btn sm" id="attPick">Add files</button><button class="btn sm ${open ? 'primary' : ''}" id="attNotes">Open the checks</button></div>`;
}
function renderIncExport() {
  const md = state.ctx ? incModel() : null, el = $('incCard');
  $('incName').textContent = WriterInc.fileName(state.y, state.m);
  $('buildInc').disabled = !md || state.incBuilding;
  $('buildInc').innerHTML = state.incBuilding ? '<span class="spin" aria-hidden="true"></span>Building…' : '<svg width="18" height="18" aria-hidden="true"><use href="#i-down"/></svg>Build incentive file';
  $('histAdd').disabled = !md; $('histAdd').textContent = md && state.history[ymKey(state.y, state.m)] ? `Update ${MON[state.m - 1]} ${state.y} in the history` : `Add ${MON[state.m - 1]} ${state.y} to the history`;
  // the newest incentive file kept for the senior manager, when the month's corrections changed after it was made
  const kept = md ? REP.list.filter(x => x && x.k === monthKey() && x.kind === 'incentive').sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')))[0] : null, why = kept ? attNewer(kept, monthKey()) : '';
  const built = kept ? `${fmtWhen(kept.at)}${kept.by ? ` by ${kept.by}` : ''}` : '';
  $('incNote').classList.toggle('warnline', !!why);
  $('incNote').textContent = !md ? 'Drop the exports and the attendance files first.' : why === 'changed' ? `The month's corrections changed after the senior manager's incentive file was built (${built}). Build it again so it has them.`
    : why === 'old' ? `The senior manager's incentive file (built ${built}) was made by an earlier Cadence and may not have every correction of the month. Build it again so it has them.` : state.incBuilt && state.incBuilt.ver === state.ver ? `Saved ${state.incBuilt.fn} at ${state.incBuilt.at}${state.incBuilt.locked === 'ok' ? ': the senior manager has it on Supervisors › Incentive email' : ''}.` : 'Same four tabs as the file sent to the champions. Build it for the senior manager: it is kept with the shared data and the senior manager sends it (Supervisors › Incentive email).';
  $('incSheets').innerHTML = [['Attendance Report', 'Everyone in the reports: day codes, Tardy, leave counts, Scheduled and Actual days', md ? md.att.length : null],
    ['Adherence -In Detail', 'Daily adherence, NA under the cut-off, Avr.', md ? md.det.length : null],
    ['Adherence', `Monthly average per person${state.settings.incFullAdhTeams.length ? `; ${state.settings.incFullAdhTeams.join(', ')} at 100%` : ''}`, md ? md.adh.length : null],
    ['AHT', 'AHT in seconds with a duplicate check', md ? md.aht.length : null]]
    .map(([n, d, c]) => `<div class="sheet ${md ? '' : 'off'}"><b>${esc(n)}${c != null ? ` <span class="pill">${plural(c, 'row')}</span>` : ''}</b><span>${esc(d)}</span></div>`).join('');
}


// ---------------------------------------------------------------- history: past months from the incentive files, plus months saved from this page
const ymKey = (y, m) => `${y}-${String(m).padStart(2, '0')}`;
const ymLabel = k => { const [y, m] = k.split('-').map(Number); return `${MON[m - 1]} ${y}`; };
async function addHistoryFile(it, notes) {
  try {
    const sheets = await parseRaw(it.name, await it.file.arrayBuffer());
    const rec = History.read(sheets, { name: it.name, target: state.settings.target, floor: state.settings.floor });
    if (!rec.y || !rec.m || !rec.rows.length) { notes.push({ bad: true }); state.others.push({ fid: it.fid, name: it.name, kind: 'error', msg: 'An incentive file, but its month or rows could not be read.' }); return; }
    putHistory({ ...rec, src: it.name, at: new Date().toISOString() });
    notes.push({ hist: ymKey(rec.y, rec.m) });
  } catch (e) { notes.push({ bad: true }); state.others.push({ fid: it.fid, name: it.name, kind: 'error', msg: 'Could not read this incentive file.' }); }
}
function putHistory(rec) {
  const k = ymKey(rec.y, rec.m), old = state.history[k];
  if (old && old !== rec) rec = keepGenesys(old, rec);
  state.history[k] = rec; state.histVer++;
  if (state.db) queueWrite('history/' + k, () => state.db.doc('history/' + k).set(rec));
}
// ---- Genesys exports of past months: AHT, Monthly Adherence, Schedule and Agent Status Timeline fill the history
const GEN_KINDS = ['aht', 'timeline', 'schedule', 'adhGenesys', 'perf'];
const mkey = (y, m) => y * 100 + m, keyLabel = k => ymLabel(ymKey(Math.floor(k / 100), k % 100));
const calKey = () => { const t = new Date(); return mkey(t.getFullYear(), t.getMonth() + 1); };
/** a new month's values must not wipe what Genesys exports added before (deduction, conformance, gaps filled) */
function keepGenesys(old, rec) {
  const rows = rec.rows.map(r => ({ ...r })), byId = new Map(), byName = new Map();
  rows.forEach(r => { if (r.id) byId.set(r.id, r); byName.set(normName(r.n), r); });
  let changed = false;
  for (const o of old.rows) {
    const g = String(o.g || '').split(',').filter(Boolean); if (!g.length) continue;
    let r = (o.id && byId.get(o.id)) || byName.get(normName(o.n));
    if (!r) { r = { ...o }; rows.push(r); changed = true; continue; }
    const mine = new Set(String(r.g || '').split(',').filter(Boolean));
    for (const f of g) if (r[f] == null && o[f] != null) { r[f] = o[f]; mine.add(f); changed = true; }
    if (mine.size) r.g = [...mine].join(',');
  }
  return changed ? { ...rec, rows, gsrc: old.gsrc || rec.gsrc } : rec;
}
/** roster person for a Genesys name: system name first, then the name */
function whoGenesys() {
  const idx = new Map();
  for (const p of effRoster()) { if (!normSpace(p.name)) continue; const v = { id: Core.cleanId(p.nid) || '', n: normSpace(p.name), brand: p.brand || '', team: p.team || '' }; for (const n of [p.sys, p.name]) if (normSpace(n) && !idx.has(normName(n))) idx.set(normName(n), v); }
  return n => idx.get(normName(String(n || '').replace(/\s*\((inactive|deleted)\)\s*$/i, ''))) || null;
}
/** Which dropped Genesys exports belong to another month than the one being worked on. A single-month drop is the usual import;
    a drop with several months keeps the working month in the slots and sends the others to the history. */
function routeHistory(parsed) {
  const cand = parsed.filter(x => !x.inc), months = new Set();
  cand.forEach(({ it, dets }) => dets.forEach(d => { if (d.kind === 'aht' || d.kind === 'timeline' || d.kind === 'perf' || (d.kind === 'adhGenesys' && d.data.multi)) History.detMonths(d, it.name).forEach(mm => months.add(mkey(mm.y, mm.m))); }));
  if (!months.size) return { hist: [] };
  const hasCtx = !!Object.keys(state.slots).length || state.monthManual, cur = mkey(state.y, state.m);
  let W, one = null;   // one: the single other month of the dated exports in a drop for another month than Build's
  if (months.size === 1) { const m1 = [...months][0]; if (!hasCtx || m1 >= cur) return { hist: [] }; W = cur; one = m1; }
  else W = hasCtx ? cur : (months.has(mkey(prevMonth.y, prevMonth.m)) ? mkey(prevMonth.y, prevMonth.m) : null);
  const hist = [];
  for (const x of cand) {
    const keep = [];
    for (const d of x.dets) {
      if (!GEN_KINDS.includes(d.kind)) { keep.push(d); continue; }
      let ms = History.detMonths(d, x.it.name).map(mm => mkey(mm.y, mm.m));
      // a Monthly Adherence has no dates: with no month in its name it is the month of the exports dropped with it (before, it took
      // the place of Build's own month's adherence); dropped alone, or with Build's month, the usual import
      if (d.kind === 'adhGenesys' && !ms.length) { if (one == null) { keep.push(d); continue; } ms = [one]; }
      const forW = W != null && ms.includes(W), spans = d.kind === 'schedule' || (d.kind === 'adhGenesys' && d.data.multi) || (d.kind === 'perf' && ms.length > 1);
      if (forW) keep.push(d);
      if (!forW || (spans && ms.some(k => k !== W))) hist.push({ d, name: x.it.name });
    }
    if (keep.length < x.dets.length) x.routed = true;
    x.dets = keep;
  }
  return { hist, W, one };
}
/** group the exports by month and merge each month into the history. Months still running are left out. */
function applyGenesysHistory(list, skipKey) {
  const byMonth = new Map(), single = new Set();
  list.forEach(({ d, name }) => { if (d.kind === 'aht' || d.kind === 'timeline' || (d.kind === 'perf' && d.data.months.length === 1)) History.detMonths(d, name).forEach(mm => single.add(mkey(mm.y, mm.m))); });
  const noMonth = [];
  for (const { d, name } of list) {
    let ms = History.detMonths(d, name).map(mm => mkey(mm.y, mm.m));
    if (!ms.length && d.kind === 'adhGenesys') { if (single.size === 1) ms = [...single]; else { noMonth.push(name); continue; } }
    for (const k of ms) { if (!byMonth.has(k)) byMonth.set(k, []); byMonth.get(k).push(d); }
  }
  const cur = calKey(), who = whoGenesys(), done = [], running = [], notes = [];
  for (const k of [...byMonth.keys()].sort()) {
    const dets = byMonth.get(k), y = Math.floor(k / 100), m = k % 100;
    if (k === skipKey || !dets.some(d => d.kind !== 'schedule')) continue;   // the month being worked on, or only the edge of a schedule file
    if (k >= cur) { running.push(k); continue; }
    const g = History.fromExports(dets, y, m, { target: state.settings.target, floor: state.settings.floor });
    if (g.notes.length) notes.push(`${keyLabel(k)}: ${g.notes.join('; ')}`);
    if (!g.rows.length) continue;
    const key = ymKey(y, m), r = History.mergeExports(state.history[key] || null, g, who);
    if (!r.rec.rows.length) continue;
    const kinds = [...new Set(dets.map(d => d.kind))].map(x => ({ aht: 'AHT', timeline: 'Agent Status Timeline', schedule: 'Schedule', adhGenesys: 'Monthly Adherence', perf: 'Agent Performance' }[x]));
    r.rec.gsrc = [...new Set([...(state.history[key] && state.history[key].gsrc || []), ...kinds])]; r.rec.at = new Date().toISOString();
    putHistory(r.rec);
    done.push({ k, have: g.have, added: r.added });
  }
  state.ghistNotes = notes;
  return { done, running, notes, noMonth };
}
const rangeText = ks => { if (!ks.length) return ''; const L = ks.map(keyLabel); return L.length > 2 ? `${L[0]} to ${L[L.length - 1]}` : L.join(' and '); };
function ghistText(r) {
  const out = [];
  if (r.done.length) {
    const aht = r.done.filter(x => x.have.aht).map(x => x.k), ded = r.done.filter(x => x.have.ded).map(x => x.k), adh = r.done.filter(x => x.have.adh).map(x => x.k), perf = r.done.filter(x => x.have.perf).map(x => x.k);
    out.push(`History updated from the Genesys exports: ${[aht.length && `AHT for ${rangeText(aht)}`, adh.length && `adherence for ${rangeText(adh)}`, ded.length && `deduction, conformance${r.done.some(x => x.have.wf) ? ', no sign-on, late sign-on, short of shift and exceptions' : ''} for ${rangeText(ded)}`, perf.length && `performance for ${rangeText(perf)}`].filter(Boolean).join(', ')}`);
  }
  if (r.running.length) out.push(`${rangeText(r.running)} ${r.running.length > 1 ? 'are' : 'is'} still running, so ${r.running.length > 1 ? 'they were' : 'it was'} left out`);
  if (r.noMonth.length) out.push(`no month found for ${r.noMonth.join(', ')} (put the month in the file name, like "Adherence Aug 2026")`);
  return out.join('. ') || 'Nothing new for the history in these files';
}
/** files dropped on a history drop zone: incentive files and Genesys exports of any month go to the history */
async function addHistoryFiles(list) {
  const items = [...list].map(f => ({ fid: ++fseq, name: f.name, size: f.size, file: f })); if (!items.length) return;
  toast(`Reading ${plural(items.length, 'file')} for the history…`);
  const notes = [], hist = [], other = [];
  await Promise.all(items.map(async it => {
    let dets; try { dets = await parse(it.name, await it.file.arrayBuffer()); } catch (e) { other.push(it.name); return; }
    if (History.isIncentive(dets.map(d => d.sheet || ''))) { await addHistoryFile(it, notes); return; }
    const g = dets.filter(d => GEN_KINDS.includes(d.kind));
    if (!g.length) { other.push(it.name); return; }
    g.forEach(d => hist.push({ d, name: it.name }));
  }));
  const r = hist.length ? applyGenesysHistory(hist) : null;
  refresh();
  const histK = [...new Set(notes.filter(n => n.hist).map(n => n.hist))].sort();
  const parts = [histK.length && `Added ${histK.map(ymLabel).join(', ')} from the incentive files`, r && ghistText(r), other.length && `${plural(other.length, 'file')} not used here (${other.slice(0, 3).join(', ')}${other.length > 3 ? '…' : ''}): drop this month's files on Import`].filter(Boolean);
  const otherF = items.filter(it => other.includes(it.name)).map(it => it.file);
  if (parts.length) toast(parts.join('. ') + '.', r && r.notes.length ? { label: 'Details', fn: () => toast(r.notes.join(' · ')) } : null);
  if (otherF.length) recogFiles(otherF, 'history');   // not history files: Recognise files says what they are and where they go
}
function dropHistory(k) {
  const old = state.history[k]; delete state.history[k]; state.histVer++;
  if (state.db) queueWrite('history/' + k, () => state.db.doc('history/' + k).delete());
  return old;
}
/** this month from the page (not saved yet), so it shows next to the saved months */
function pageHistRec() {
  const md = state.ctx ? incModel() : null; if (!md || !md.att.length) return null;
  const k = ymKey(md.y, md.m); if (state.history[k]) return null;
  return enrichRec({ ...History.fromModel(md, state.attRes ? state.attRes.byPerson : null), src: 'this page (not saved yet)', page: true });
}
/** deduction minutes and conformance per person from this month's Schedule and Timeline (same rules as the Deduction sheet) */
function addModelDed(rec) {
  if (!state.model || !state.slots.schedule || !state.slots.timeline || rec.y !== state.y || rec.m !== state.m) return rec;
  const byId = new Map(), byName = new Map(); rec.rows.forEach(r => { if (r.id) byId.set(r.id, r); byName.set(normName(r.n), r); });
  for (const m of state.model) {
    if (!m.found.sch || !m.act) continue;
    let ded = 0, base = 0; m.sch.forEach((sv, i) => { const av = m.act[i]; if (sv == null || av == null || av === 0) return; ded += Math.max(0, sv - av); base += sv; });
    const id = Core.cleanId((effP(m.p._id) || m.p).nid), r = (id && byId.get(id)) || byName.get(normName(m.p.name)) || byName.get(m.ek); if (!r) continue;
    r.ded = ded; if (base > 0) r.conf = Math.round((1 - ded / base) * 1e4) / 1e4;
    const day = L => L.map(v => (v == null ? '' : Math.round(v))).join(','); r.ds = day(m.sch); r.da = day(m.act);   // each day's Sched. and Actual, for the email's workbook
  }
  return rec;
}
/** this month's daily-review measures per person */
function addModelWf(rec) {
  if (!state.model || !state.review || rec.y !== state.y || rec.m !== state.m) return rec;
  const byId = new Map(), byName = new Map(); rec.rows.forEach(r => { if (r.id) byId.set(r.id, r); byName.set(normName(r.n), r); });
  for (const m of state.model) {
    if (!m.wf) continue;
    const id = Core.cleanId((effP(m.p._id) || m.p).nid), r = (id && byId.get(id)) || byName.get(normName(m.p.name)) || byName.get(m.ek); if (!r) continue;
    Object.assign(r, History.wfFields(m.wf));
  }
  return rec;
}
/** this month's performance per person from the Performance export on Import */
function addModelPerf(rec) {
  const PF = state.perf; if (!state.model || !PF || PF.src === 'the history' || rec.y !== state.y || rec.m !== state.m) return rec;
  const byId = new Map(), byName = new Map(); rec.rows.forEach(r => { if (r.id) byId.set(r.id, r); byName.set(normName(r.n), r); });
  let n = 0;
  for (const m of state.model) {
    if (!m.pf) continue;
    const id = Core.cleanId((effP(m.p._id) || m.p).nid), r = (id && byId.get(id)) || byName.get(normName(m.p.name)) || byName.get(m.ek); if (!r) continue;
    for (const k of History.PERF_F) if (m.pf[k] != null) r[k] = m.pf[k];
    n++;
  }
  if (n && PF.media) rec.pmedia = PF.media;
  return rec;
}
function histAll() {   // [{key, rec}] oldest first, saved months plus this page's month
  const out = Object.keys(state.history).sort().map(k => ({ key: k, rec: state.history[k] }));
  const pg = pageHistRec(); if (pg) out.push({ key: ymKey(pg.y, pg.m), rec: pg }); out.sort((a, b) => a.key.localeCompare(b.key));
  return out;
}
/** one identity per person across months: the National ID when any month (or the roster) has it, else the name.
    Same full name with another ID = the same person (ID typo); a name without an ID joins its closest spelling. */
function histPeople(months) {
  const nameToId = new Map(), idName = new Map();
  for (const { rec } of months) for (const r of rec.rows) if (r.id) { nameToId.set(normName(r.n), r.id); idName.set(r.id, r.n); }
  for (const q of rosterRows()) { const id = Core.cleanId(q.nid); if (!id) continue; [q.name, q.sys, ...akaOf(q)].forEach(n => { const k = normName(n); if (k && !nameToId.has(k)) nameToId.set(k, id); }); if (!idName.has(id)) idName.set(id, q.name); }
  const cands = [...nameToId.entries()], fuzzyMemo = new Map();
  const fuzzy = n => {
    if (fuzzyMemo.has(n)) return fuzzyMemo.get(n);
    let best = null, bs = 0, second = 0;
    for (const [k, id] of cands) { const sc = Core.nameScore(n, k); if (sc > bs) { if (best !== id) second = bs; bs = sc; best = id; } else if (sc > second && id !== best) second = sc; }
    const out = best && bs >= 0.8 && bs - second >= 0.08 ? best : ''; fuzzyMemo.set(n, out); return out;
  };
  const people = new Map(), noId = [];
  const noIdKey = nk => { for (const k of noId) if (Core.nameScore(nk, k) >= 0.85) return k; noId.push(nk); return nk; };
  months.forEach(({ key, rec }) => rec.rows.forEach(r => {
    const nk = normName(r.n);
    const id = nameToId.get(nk) || r.id || fuzzy(nk) || '', pk = id || 'N:' + noIdKey(nk);
    if (!people.has(pk)) people.set(pk, { pk, id, n: r.n, brand: r.brand, team: r.team, by: {} });
    const p = people.get(pk);
    if (p.by[key]) { const o = p.by[key]; p.by[key] = { ...r, ...o }; } else p.by[key] = r;   // two spellings in one file: one row
    if (r.brand) p.brand = r.brand; if (r.team) p.team = r.team; p.n = (id && idName.get(id)) || r.n || p.n;
  }));
  return [...people.values()];
}
function rosterOfHist(p) {
  const R = rosterRows();
  return (p.id && R.find(q => Core.cleanId(q.nid) === p.id)) || R.find(q => normName(q.name) === normName(p.n) || (q.sys && normName(q.sys) === normName(p.n))) || R.find(q => akaOf(q).some(a => normName(a) === normName(p.n))) || null;
}
function histFor(q) {   // roster person -> [{key, rec, r}] across months
  const { months, P } = histIndex(), id = Core.cleanId(q.nid) || Core.cleanId((effP(q._id) || {}).nid), names = new Set([normName(q.name), normName(q.sys), ...akaOf(q).map(normName)].filter(Boolean));
  const me = (id && P.find(x => x.id === id)) || P.find(x => names.has(normName(x.n))) || null;
  return months.map(({ key, rec }) => ({ key, rec, r: me ? me.by[key] || null : null }));
}
const histCell = (mt, v) => {
  if (v == null) return '<td class="num na">–</td>';
  const g = mt.good ? mt.good(v, state.settings.target) : null;
  return `<td class="num ${g === false ? 'bad' : g === true ? 'ok' : ''}">${esc(mt.fmt(v))}</td>`;
};
function personHistoryHtml(q) {
  const H = histFor(q).filter(x => x.r);
  if (!H.length) return Object.keys(state.history).length ? '<section class="sec"><h3>History</h3><p class="subtle">Not found in the saved months.</p></section>' : '';
  const M = usedMetrics(H.map(x => x.r));
  const noAdh = H.filter(x => !x.rec.rows.some(r => r.adh != null)).map(x => ymLabel(x.key));
  return `<section class="sec"><h3>History</h3><div class="tablewrap histtab"><table><thead><tr><th>Month</th>${M.map(m => `<th class="r">${esc(m.label)}</th>`).join('')}</tr></thead>
    <tbody>${H.map(x => `<tr><td title="${esc(x.rec.src || '')}">${esc(ymLabel(x.key))}${x.rec.page ? ' <span class="pill">page</span>' : ''}</td>${M.map(m => histCell(m, History.valOf(x.r, m))).join('')}</tr>`).join('')}</tbody></table></div>
    ${noAdh.length ? `<p class="hint">No adherence in the ${esc(noAdh.join(', '))} file${noAdh.length > 1 ? 's' : ''}.</p>` : ''}</section>`;
}
function renderHistory() {
  const el = $('historyBody'), months = histAll(), M = usedMetrics(months.flatMap(x => x.rec.rows)), mt = M.find(m => m.k === state.histMetric) || M[0];
  $('bHist').textContent = Object.keys(state.history).length;
  if (!months.length) { el.innerHTML = emptyCard('No history yet', 'Drop the monthly incentive files and past Genesys exports below. Each month is kept with the tool, and the month you send as final is added by itself.') + hdropHtml(false); $('histTools').hidden = true; return; }
  $('histTools').hidden = false;
  const HM = { adhUnder: 'Days under target', worked: 'Worked', ded: 'Deduction' };
  const segHtml = M.map(m => `<button data-f="${m.k}" aria-pressed="${m.k === mt.k}">${esc(HM[m.k] || m.label)}</button>`).join('');
  if ($('hMetric').dataset.keys !== M.map(m => m.k).join()) { $('hMetric').innerHTML = segHtml; $('hMetric').dataset.keys = M.map(m => m.k).join(); }
  setSeg($('hMetric'), mt.k);
  const teams = [...new Set(histPeople(months).map(p => p.team).filter(Boolean))].sort((a, b) => (DEP_ORDER.indexOf(a) + 1 || 99) - (DEP_ORDER.indexOf(b) + 1 || 99));
  const tSel = $('hTeam'); const cur = state.histTeam;
  tSel.innerHTML = `<option value="">All teams</option>${teams.map(t => `<option value="${esc(t)}"${t === cur ? ' selected' : ''}>${esc(t)}${DEP_NAMES[t] ? ' – ' + esc(DEP_NAMES[t]) : ''}</option>`).join('')}`;
  const q = normName(state.histQ || '');
  let P = histPeople(months).filter(p => (!cur || p.team === cur) && (!q || normName(`${p.n} ${p.id}`).includes(q)));
  const tot = p => { const vals = months.map(x => History.valOf(p.by[x.key], mt)).filter(v => v != null); if (!vals.length) return null; const sum = vals.reduce((a, b) => a + b, 0); return mt.total === 'avg' ? sum / vals.length : sum; };
  P.forEach(p => { p.t = tot(p); });
  const dir = state.histSort || 'name';
  P.sort((a, b) => dir === 'name' ? a.n.localeCompare(b.n) : (a.t == null) - (b.t == null) || ((dir === 'asc' ? 1 : -1) * ((a.t ?? 0) - (b.t ?? 0))) || a.n.localeCompare(b.n));
  const srcOf = rec => [rec.src, rec.gsrc && rec.gsrc.length ? 'Genesys: ' + rec.gsrc.join(', ') : ''].filter(Boolean).join(' + ');
  $('histMonths').innerHTML = months.map(({ key, rec }) => `<span class="mchip${rec.page ? ' page' : ''}${rec.gsrc && rec.gsrc.length ? ' gen' : ''}" title="${esc(srcOf(rec))}"><b>${esc(ymLabel(key))}</b><span>${plural(rec.rows.length, 'person', 'people')}${rec.page ? ' · this page' : ''}</span>${rec.page ? `<button class="linkbtn" data-histsave>Save</button>` : `<button class="x" data-histdrop="${esc(key)}" aria-label="Remove ${esc(ymLabel(key))} from the history">×</button>`}</span>`).join('');
  const head = `<tr><th><button class="linkbtn" data-hsort="name">Name</button></th><th>Team</th>${months.map(x => `<th class="r">${esc(MON[+x.key.slice(5) - 1])}${x.rec.page ? '*' : ''}</th>`).join('')}<th class="r"><button class="linkbtn" data-hsort="${dir === 'desc' ? 'asc' : 'desc'}">${mt.total === 'avg' ? 'Average' : 'Total'} ${dir === 'desc' ? '↓' : dir === 'asc' ? '↑' : ''}</button></th></tr>`;
  const body = P.map(p => { const ro = rosterOfHist(p); return `<tr><td>${ro ? `<button class="linkbtn nm" data-open="${esc(ro._id)}" data-agent="${esc(ro._id)}" dir="auto">${esc(p.n)}</button>` : `<span dir="auto">${esc(p.n)}</span> <span class="pill" title="Not on the roster now">left</span>`}</td><td>${esc(p.team || '')}</td>${months.map(x => histCell(mt, History.valOf(p.by[x.key], mt))).join('')}${histCell(mt, p.t)}</tr>`; }).join('');
  $('histCount').textContent = `${plural(P.length, 'person', 'people')} · ${plural(months.length, 'month')}${months.some(x => x.rec.page) ? ' · * this page, not saved yet' : ''}`;
  el.innerHTML = hdropHtml(true) + `<div class="tablewrap histgrid"><table><thead>${head}</thead><tbody>${body || `<tr><td colspan="${months.length + 3}" class="empty">Nobody matches.</td></tr>`}</tbody></table></div>`;
}
async function saveMonthToHistory(src) {
  let rec = null;
  if (state.incWb) { try { rec = History.read(await parse(state.incWb.name, state.incWb.bytes.slice().buffer, true), { name: state.incWb.name, target: state.settings.target, floor: state.settings.floor }); } catch (e) { rec = null; } }
  if (!rec || !rec.rows.length) { const md = state.ctx ? incModel() : null; if (!md) return null; rec = History.fromModel(md, state.attRes ? state.attRes.byPerson : null); }
  if (!rec.y || !rec.m) return null;
  if (rec.y === state.y && rec.m === state.m) for (const K of state.kpi.values()) {
    const id = Core.cleanId(K.m.p.nid), r = rec.rows.find(x => (id && x.id === id) || normName(x.n) === normName(K.m.p.name) || normName(x.n) === normName(K.m.exp));
    if (r) { if (K.res.finalPct != null) r.fin = Math.round(K.res.finalPct * 10000) / 10000; if (K.res.earned != null) r.earned = K.res.earned; }
  }
  putHistory(enrichRec({ ...rec, src, tool: true, by: whoNow(), at: new Date().toISOString() }));
  return ymKey(rec.y, rec.m);
}
async function exportHistory() {
  const months = histAll().map(x => ({ key: x.key, rec: { ...x.rec, rows: x.rec.rows.filter(r => !noSchedRow(r, x.key)) } })); if (!months.length) return;   // no one with no schedule
  const S = new Writer2.Styles(), Sh = Writer2.Sheet, P = histPeople(months), M = usedMetrics(months.flatMap(x => x.rec.rows));
  const hd = S.get({ font: { b: true, color: 'FFFFFFFF' }, fill: 'FF1F3864', border: 'FFFFFFFF', align: { h: 'center', wrap: true } });
  const tx = S.get({ font: {}, align: { h: 'left' } }), nm = S.get({ font: {}, align: { h: 'center' } }), pc = S.get({ font: {}, align: { h: 'center' }, numFmt: '0.00%' });
  const ttl = S.get({ font: { sz: 16, b: true, color: 'FF000000' } }), period = `${ymLabel(months[0].key)} to ${ymLabel(months[months.length - 1].key)}`;
  const L = new Sh('By month'); L.tab = 'FF1F3864'; L.set(1, 1, `MC History - ${period}`, ttl);
  const LH = ['Month', 'ID', 'Name', 'Brand', 'Team', ...M.map(xlLabel), 'Source'];
  LH.forEach((h, j) => { L.set(3, j + 1, h, hd); L.width(j + 1, [10, 13, 32, 11, 8, 11, 10, 10, 10, 9, 10, 9, 36][j] || 10); });
  let r = 4;
  for (const { key, rec } of months) for (const p of P) {
    const x = p.by[key]; if (!x) continue;
    L.set(r, 1, ymLabel(key), tx); L.set(r, 2, p.id || '', tx); L.set(r, 3, p.n, tx); L.set(r, 4, x.brand || p.brand || '', tx); L.set(r, 5, x.team || p.team || '', nm);
    M.forEach((m, j) => { const v = History.valOf(x, m); L.set(r, 6 + j, v == null ? null : v, PCTK.has(m.k) ? pc : nm); });
    L.set(r, 6 + M.length, rec.src || '', tx); r++;
  }
  L.freeze = [4, 4]; L.filter = `A3:${Core.colName(LH.length)}${Math.max(4, r - 1)}`; L.titleLogo();
  const wide = (m, title) => {
    const W = new Sh(title); W.tab = 'FF2F5597'; W.set(1, 1, `${m.label} - ${period}`, ttl);
    const H = ['ID', 'Name', 'Team', ...months.map(x => ymLabel(x.key)), m.total === 'avg' ? 'Average' : 'Total'];
    H.forEach((h, j) => { W.set(3, j + 1, h, hd); W.width(j + 1, j === 1 ? 32 : j === 0 ? 13 : 10); });
    P.forEach((p, i) => {
      const rr = i + 4; W.set(rr, 1, p.id || '', tx); W.set(rr, 2, p.n, tx); W.set(rr, 3, p.team || '', nm);
      months.forEach((x, j) => { const v = History.valOf(p.by[x.key], m); W.set(rr, 4 + j, v == null ? null : v, PCTK.has(m.k) ? pc : nm); });
      const a = Core.ref(rr, 4), b = Core.ref(rr, 3 + months.length), vals = months.map(x => History.valOf(p.by[x.key], m)).filter(v => v != null);
      W.set(rr, 4 + months.length, vals.length ? (m.total === 'avg' ? vals.reduce((s, v) => s + v, 0) / vals.length : vals.reduce((s, v) => s + v, 0)) : '', PCTK.has(m.k) ? pc : nm, m.total === 'avg' ? `IFERROR(AVERAGE(${a}:${b}),"")` : `IF(COUNT(${a}:${b})=0,"",SUM(${a}:${b}))`);
    });
    W.freeze = [4, 3]; W.filter = `A3:${Core.colName(H.length)}${P.length + 3}`; W.titleLogo();
    return W;
  };
  const sheets = [L, ...M.map(m => wide(m, m.label.replace(/[\\/?*[\]:]/g, '')))];
  const bytes = await Writer2.pack(sheets, S, {}, { logo: await xlLogo() });
  const k0 = months[0].key, k1 = months[months.length - 1].key;
  await save(`MC History - ${ymLabel(k0)} to ${ymLabel(k1)}.xlsx`, new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}


// ---------------------------------------------------------------- KPI scorecards: results per agent, the KPI file, exports, editor
const cardFor = (team, k) => ((curCards(k).teams || {})[normSpace(team)] || null);   // the card in force for a month (the month looked at, when none is given)
/** the key of the card a person is scored with in a month: the scorecard set on their page (p.card: a card's key or name, for the
    roles with a card of their own: SPVs, managers), else their team's ('' when there is none) */
function cardKeyOf(p, k) {
  const T = curCards(k).teams || {}, c = normSpace(p && p.card);
  if (c) { if (T[c]) return c; const n = normName(c), hit = Object.keys(T).find(x => normName(x) === n || normName(T[x].title) === n); if (hit) return hit; }
  const t = normSpace(p && p.team); return T[t] ? t : '';
}
const cardOf = (p, k) => { const key = cardKeyOf(p, k); return key ? curCards(k).teams[key] : null; };
const kpiFileNow = () => state.kpiFiles[monthKey()] || null;
const pct1 = x => (x == null ? '–' : `${+(x * 100).toFixed(1)}%`);
function kpiFileRowFor(p) {
  const F = kpiFileNow(); if (!F) return null;
  const id = Core.cleanId(p.nid), names = new Set([normName(p.name), normName(p.sys)].filter(Boolean));
  return (id && F.rows.find(r => r.id === id)) || F.rows.find(r => names.has(normName(r.name))) || null;
}
function computeKpi() {
  const out = new Map(); if (!state.model) return out;
  const md = incModel(), attByPid = md ? new Map(md.att.map(r => [r.pid, r])) : new Map(), k0 = monthKey();
  const one = (m, card, team) => {
    const a = attOf(m.p._id), cnt = a ? Att.counts(a.days, a.tardyFile) : null, fr = kpiFileRowFor(m.p), file = fileValues(card, k0, m.p, null);
    const U = adhUnderOf(m, state.y, state.m);   // Genesys's days under the target, or the fingerprint report's (Tele Sales, Digital Experience)
    const vals = { adh: m.avg, adhUnder: U.under, aht: m.aht, tardy: cnt ? cnt.tardyMin : null, team: team ?? null, file, ...kpiOver(card, k0, m.p, null) };
    const ar = attByPid.get(m.p._id);   // the days as the month's rules count them (attended: the penalty for absence is taken in Kpi.score)
    const res = Kpi.score(card, vals, ar && ar.has ? { sched: ar.sched, attended: ar.attended, absent: ar.absent, runs: ar.runs } : null, baseOf(m.p, null, k0), countFor(k0));
    res.elig = eligibility(res, qRow(k0, m.p._id), null, k0, m.p);
    if (!res.elig.ok && res.earned != null) { res.earnedCalc = res.earned; res.earned = 0; }
    out.set(m.p._id, { m, card, ck: cardKeyOf(m.p, k0), fileRow: fr, res, ...(U.fp ? { fp: U.fp } : {}) });
  };
  for (const m of state.model) { if (!m.shown) continue; const card = cardOf(m.p, k0); if (card) one(m, card); }
  // Team Performance: the supervisors' cards rank their team's average final %, so they are scored again once their team is
  const lead = [...out.values()].filter(K => hasTeamKpi(K.card));
  for (let i = 0; i < 3 && lead.length; i++) for (const K of lead) one(K.m, K.card, teamPerf(K.m.p._id, pid => { const X = out.get(pid); return X ? X.res.finalPct : null; }, monthKey()));
  return out;
}
const kpiSum = r => ({ finalRank: r.finalRank == null ? '–' : r.finalRank.toFixed(2), finalPct: pct1(r.finalPct), sched: r.sched, actual: r.actual, daysPct: pct1(r.daysPct), target: srHidden() ? '–' : srWhole(r.target), earned: srHidden() ? '–' : srWhole(r.earned), missing: r.missing.join(', ') });
const kpiRowsOut = res => res.rows.map(x => ({ name: x.k.name, weight: `${+(x.w * 100).toFixed(1)}%`, target: Kpi.target(x.k), result: Kpi.fmtVal(x.k, Kpi.rankedVal(x)), rank: x.r }));
function agentOf(p) { return { name: gname(p), id: Core.cleanId(p.nid) || normSpace(p.nid) || '', team: p.team || '', teamName: DEP_NAMES[p.team] || '', brand: p.brand || '' }; }
const rankChip = r => (r == null ? '<span class="rk na" title="No value">–</span>' : `<span class="rk r${r}">${r}</span>`);
/** a person's daily adherence from the fingerprint report (fpAdh) as the Genesys strip shows it: NA under the cut-off, each day's
    first and last punch in its title */
function fpStripHtml(fp, Y, Mo, wd) {
  const set = state.settings, hm = t => { const d = new Date(t); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
  return `<p class="hint" style="margin:0 0 6px">From the fingerprint report: each day's first punch to its last, against 8 hours (Tele Sales and Digital Experience).</p><div class="strip" data-fpstrip>${fp.days.map((v, i) => {
    const s = fp.span[i], na = v == null || v < set.floor;
    const t = v == null ? (s ? 'corrected to a leave or a day off, not counted' : 'no punch') : `${hm(s.a)}${s.b > s.a ? ` to ${hm(s.b)}` : ' (a punch alone)'}, ${pct(v)}${na ? ' (under the NA cut-off), NA' : ''}`;
    return `<div class="${na ? 'na' : v < set.target ? 'low' : 'ok'}" title="${esc(`${wd(i + 1)} ${i + 1} ${MON[Mo - 1]}: ${t}`)}"><small>${i + 1}</small><b>${na ? 'NA' : v >= 0.99995 ? '100' : (v * 100).toFixed(2)}</b></div>`; }).join('')}</div>`;
}
/** the card's line for adherence counted from the fingerprint report (fpAdh): the days counted, those under the target, and the NA ones */
function fpAdhLine(fp) {
  const set = state.settings, mo = MON[state.m - 1], na = fp.days.filter(v => v != null && v < set.floor).length;
  return `<p class="hint" data-fpadh>Adherence from the fingerprint report: ${plural(fp.counted, 'day')} counted, ${fp.under} under ${esc(pct(set.target, 0))}${fp.low.length ? ` (${esc(fp.low.map(([d, v]) => `${d} ${mo} ${pct(v, 1)}`).join(', '))})` : ''}. Each day is its first punch to its last, against 8 hours${na ? `; ${plural(na, 'day')} under ${esc(pct(set.floor, 0))} (a punch alone, or a few hours) ${na > 1 ? 'are' : 'is'} NA` : ''}. An exception on the day counts as worked.</p>`;
}
/** why a Tele Sales or Digital Experience person's days under the target are missing: no fingerprint report for the month, or no punch */
function fpMissText() {
  const L = ymLabel(monthKey()), any = punchIndex(state.y, state.m).last > 0;
  return `Tele Sales and Digital Experience count it from the fingerprint report, and ${any ? `${L}'s report has no punch for them` : `no fingerprint report for ${L} is in`}. ${any ? 'Check their name in the report (Import › Attendance), or type' : 'Drop the month\'s report on Import, or type'} the days in Review › KPI results; until then the final ranking uses the other KPIs.`;
}
function kpiCardHtml(pid) {
  const p = (state.ctx ? state.ctx.roster : rosterRows()).find(x => x._id === pid); if (!p) return '';
  const K = state.kpi.get(pid);
  if (!K) {
    if (!state.ctx) return '';
    return `<section class="sec"><h3>KPI results</h3><p class="subtle">${cardOf(p, monthKey()) ? 'Not in the reports this month.' : `No scorecard for ${esc(p.team || 'this team')} yet. Add it in Settings › Scorecards.`}</p></section>`;
  }
  const r = K.res, S = kpiSum(r);
  // the amounts keep their decimals in the counting; people read them as whole SR (481.48 shows 481, 442.96 shows 443)
  return `<section class="sec"><h3>KPI results · ${esc(K.card.title)}</h3>
    <div class="kpicard"><table><thead><tr><th>KPI</th><th class="r">Weight</th><th class="r">Target</th><th class="r">Result</th><th class="r">Ranking</th></tr></thead><tbody>
    ${r.rows.map(x => `<tr><td>${esc(x.k.name)}</td><td class="r num">${+(x.w * 100).toFixed(1)}%</td><td class="r num">${esc(Kpi.target(x.k))}</td><td class="r num"><b>${esc(Kpi.fmtVal(x.k, Kpi.rankedVal(x)))}</b></td><td class="r">${rankChip(x.r)}</td></tr>`).join('')}
    </tbody></table>
    <div class="kpisum"><div><b>${esc(S.finalRank)}</b><span>Final ranking</span></div><div><b>${esc(S.finalPct)}</b><span>Final %</span></div><div><b>${S.actual ?? '–'} / ${S.sched ?? '–'}</b><span>Actual / scheduled days (${esc(S.daysPct)})</span></div>${srHidden() ? '' : `<div><b>${srWhole(r.target) ?? '–'}</b><span>Incentive target (SR)</span></div><div class="earned"><b>${srWhole(r.earned) ?? '–'}</b><span>Earned (SR)</span></div>`}</div>${r.elig && !r.elig.ok ? `<p class="hint warnline">Not eligible for the incentive: ${esc(r.elig.why.join(', '))}.${srHidden() ? '' : ` Calculated ${srWhole(r.earnedCalc) ?? '–'} SR; the senior manager can override it.`}</p>` : ''}</div>
    ${K.fp && r.rows.some(x => x.k.src === 'adhUnder' && !x.s) ? fpAdhLine(K.fp) : ''}
    ${(L => { const fig = new Set(r.rows.filter(x => x.k.fig && !x.na && x.r == null).map(x => x.k.name)), fpm = new Set(fpAdhTeam(p) ? r.rows.filter(x => x.k.src === 'adhUnder' && !x.na && x.r == null).map(x => x.k.name) : []), rest = L.filter(n => !fig.has(n) && !fpm.has(n));
      return (fpm.size ? `<p class="hint warnline" data-fpmiss>${esc([...fpm].join(', '))}: ${esc(fpMissText())}</p>` : '')
        + (fig.size ? `<p class="hint warnline" data-figmiss>${esc([...fig].join(', '))}: the month's figure, and Cadence found none in ${esc(ymLabel(monthKey()))}'s uploads. It comes from the Daily run or the quality sheet's Month figures table (or type it in Review › KPI results › Month figures); until then the final ranking uses the other KPIs.</p>` : '')
        + (rest.length ? `<p class="hint warnline">Missing: ${esc(rest.join(', '))}. The final ranking uses the other KPIs until ${rest.length > 1 ? 'they have a value' : 'it has a value'}: from the quality EVAL, or typed in Review › KPI results (one person's value).</p>` : ''); })(r.missing)}
    <div class="formbtns" style="margin-top:8px"><button class="btn sm" data-kpipdf="${esc(pid)}">PDF card</button><button class="btn sm" data-kpicopy="${esc(pid)}">Copy for email</button><button class="btn sm" data-kpixl="${esc(pid)}">Excel</button></div></section>`;
}
function kpiNotes(add) {
  const v = Kpi.validate(curCards(monthKey()));
  v.forEach(t => add({ id: 'kpi:v:' + t, sev: 'warn', group: 'Scorecards', title: t, body: 'Fix it in Settings › Scorecards.' }));
  if (!state.model) return;
  // everyone in the month with no scorecard (no card for their team, none given on their page): no KPI results, no incentive
  const shown = state.model.filter(m => m.shown), noCard = shown.filter(m => !cardOf(m.p, monthKey())), byTeam = new Map();
  for (const m of noCard) { const t = normSpace(m.p.team) || 'no team'; if (!byTeam.has(t)) byTeam.set(t, []); byTeam.get(t).push(m.exp); }
  if (noCard.length) add({ id: 'kpi:nocard', sev: 'warn', group: 'Scorecards', title: `No scorecard for ${plural(noCard.length, 'person', 'people')}: no KPI results and no incentive`,
    body: 'Give each their role\'s scorecard on their page (Edit › Scorecard) or with the roster\'s Scorecard column (CT-SPV, QA-MGR, WF-MGR, DE-MGR…), or add a card for their team in Settings › Scorecards. Someone who earns no incentive (a manager over the floor) can stay as they are.',
    list: [...byTeam].sort((a, b) => cardOrder(a[0], b[0])).map(([t, L]) => `${t}: ${L.sort((a, b) => a.localeCompare(b)).join(', ')}`) });
  const mm = rulesFor(monthKey()).elig.minMonths, noJoin = mm > 0 ? shown.filter(m => cardOf(m.p, monthKey()) && !m.p.joined) : [];
  if (noJoin.length) add({ id: 'kpi:nojoin', sev: 'info', group: 'Scorecards', go: 'hiredates', title: `No joining date for ${plural(noJoin.length, 'person', 'people')}`, body: `The incentive starts after ${mm} months in the job, counted from the joining date on the roster. Without one the rule is not checked: ${noJoin.slice(0, 6).map(m => m.exp).join(', ')}${noJoin.length > 6 ? ` and ${noJoin.length - 6} more` : ''}. Add it on each person's page (Edit), or import HR's hire date file on People › Import roster (only the joining dates change).` });
  const G = figGaps();
  if (G.size) add({ id: 'kpi:figs', sev: 'warn', group: 'KPI results', go: 'kpi', title: `Month figures not found: ${[...G.values()].map(g => g.k.name).join(', ')}`,
    body: 'These KPIs rank one number of the whole floor for the month, per brand. Cadence works them out from the month\'s uploads (Resources Adherence and the Digital manager\'s Utilization from the Genesys adherence, AHT and Service Level from the Daily run, Floor QoS / Empowerment and the resolution times from the Month figures table of the quality sheet), and found none for these. Until there is one, the KPI is left out and the others make the final ranking: nobody is ranked on their own AHT instead. Run the Daily run for the month\'s days, drop the quality sheet with its Month figures table, or type the figure in Review › KPI results › Month figures.',
    list: figGapLines(G) });
  const miss = new Map();
  for (const K of state.kpi.values()) for (const x of K.res.rows) if (x.r == null && !(x.k.fig && !['fig', 'hand'].includes(x.s))) { if (!miss.has(x.k.name)) miss.set(x.k.name, []); miss.get(x.k.name).push(K.m.exp); }
  if (!miss.size) return;
  add({ id: 'kpi:miss', sev: state.quality[monthKey()] ? 'warn' : 'info', group: 'KPI results', title: `KPI values missing for ${plural(new Set([...miss.values()].flat()).size, 'agent')}`,
    body: 'Their final ranking uses the KPIs that have a value. The tool works the KPIs out itself: the quality ones come from the Final EVAL (DRC-CSAT from its one number on Quality), the adherence days of Tele Sales and Digital Experience from the month\'s fingerprint report, and the month\'s figures and one person\'s values are typed in Review › KPI results.',
    list: [...miss].map(([k, names]) => `${k}: ${names.length} (${names.slice(0, 12).join(', ')}${names.length > 12 ? ', …' : ''})`), go: 'kpi' });
}
async function tryKpiFile(it, notes) {
  try {
    const sheets = await parseRaw(it.name, await it.file.arrayBuffer());
    const f = Kpi.readFile(sheets, curCards(monthKey())); if (!f.rows.length) return false;
    const rec = { name: it.name, at: new Date().toISOString(), rows: f.rows.map(r => ({ id: r.id, name: r.name, cols: r.cols })), cols: [...new Set(f.sheets.flatMap(s => s.cols))] };
    // the month's final incentive workbook: read as any KPI file (the KPIs typed per person that no system has), never as the month's
    // answers; its card says so and points to Results › Reconcile, where it checks what Cadence worked out
    if (Recon.readBook(sheets)) rec.final = true;
    state.kpiFiles[monthKey()] = rec;
    if (state.db) queueWrite('kpi/' + monthKey(), () => state.db.doc('kpi/' + monthKey()).set(rec));
    markFresh('kpi', `${ymLabel(monthKey())}, ${plural(f.rows.length, 'agent')}`);
    notes.push({ kpi: `${it.name}: ${plural(f.rows.length, 'agent')}, ${f.headers.length} KPI column${f.headers.length === 1 ? '' : 's'}` });
    return true;
  } catch (e) { return false; }
}
function renderKpiCard() {
  const el = $('kpiCardImp'), F = kpiFileNow();
  el.hidden = !F; if (!F) return;
  const matched = [...state.kpi.values()].filter(K => K.fileRow).length;
  el.innerHTML = `<div class="top"><div class="ttl"><span class="ico"><svg><use href="#i-check"/></svg></span><h3>KPI file · ${esc(MONTH_LONG[state.m - 1])}</h3></div><span class="pill ${matched ? 'good' : 'warn'}">${matched} matched</span></div>
    <div class="fname" dir="auto">${esc(F.name)}</div><div class="meta">${plural(F.rows.length, 'row')} · columns: ${esc((F.cols || []).join(', '))}</div>
    ${F.final || Array.isArray(F.book) ? `<p class="hint" data-kpifinal>The month's final incentive workbook: Cadence takes from it only the KPIs typed per person that no system has (Staff Satisfaction, Quality of Work of the leaders…). AHT, adherence, attendance, tardiness, Team Performance, the month's figures and the rankings are Cadence's own. To check them against the workbook, drop it on Results › Reconcile with the old Excel.</p>` : ''}
    <div class="acts"><button class="btn sm" data-gokpi>See the KPI results</button><button class="btn sm ghost" id="kpiRemove">Remove</button></div>`;
}
// ---- KPI results tab
function renderKpiTab() {
  const el = $('kpiBody'), all = [...state.kpi.values()];
  $('bKpi').textContent = all.length;
  if (!state.ctx) { el.innerHTML = emptyCard('No data yet', 'Drop the exports and the attendance files on Import. Every agent with a scorecard gets a KPI result here, worked out in the tool.'); $('kpiTools').hidden = true; return; }
  $('kpiTools').hidden = false;
  // one choice per scorecard (a team's, or a role's such as the SPVs'), so the KPI columns always fit the people shown
  const cks = [...new Set(all.map(K => K.ck))].sort(cardOrder), CT = curCards(monthKey()).teams || {};
  if (state.kpiTeam && !cks.includes(state.kpiTeam)) state.kpiTeam = '';
  $('kTeam').innerHTML = `<option value="">All scorecards</option>${cks.map(t => `<option value="${esc(t)}"${t === state.kpiTeam ? ' selected' : ''}>${esc(t)} – ${esc((CT[t] || { title: '' }).title)}</option>`).join('')}`;
  const q = normName(state.kpiQ || '');
  let L = all.filter(K => (!state.kpiTeam || K.ck === state.kpiTeam) && (!q || normName(`${K.m.exp} ${K.m.p.name} ${K.m.p.nid}`).includes(q)));
  const dir = state.kpiSort || 'desc';
  L.sort((a, b) => (dir === 'name' ? a.m.exp.localeCompare(b.m.exp) : (a.res.finalRank == null) - (b.res.finalRank == null) || (dir === 'asc' ? 1 : -1) * ((a.res.finalRank ?? 0) - (b.res.finalRank ?? 0)) || a.m.exp.localeCompare(b.m.exp)));
  const card = state.kpiTeam ? CT[state.kpiTeam] || null : null;
  const tot = L.reduce((t, K) => t + (K.res.earned || 0), 0), full = L.filter(K => K.res.complete).length;
  const sr = !srHidden();   // the WFM analysts do not see the incentive amounts
  $('kpiCount').textContent = `${plural(L.length, 'agent')} · ${full} with every KPI${sr ? ` · earned ${Math.round(tot).toLocaleString('en-US')} SR in total` : ''}`;
  const sortBtn = `<button class="linkbtn" data-ksort="${dir === 'desc' ? 'asc' : 'desc'}">Final % ${dir === 'desc' ? '↓' : dir === 'asc' ? '↑' : ''}</button>`;
  const head = `<tr><th><button class="linkbtn" data-ksort="name">Name</button></th><th>Team</th>${card ? card.kpis.map(k => `<th class="r" title="${esc(Kpi.bandText(k))}">${esc(k.name)}<br><small>${+(k.weight * 100).toFixed(1)}%</small></th>`).join('') : ''}<th class="r">Final ranking</th><th class="r">${sortBtn}</th><th class="r">Actual days %</th>${sr ? '<th class="r">Target SR</th><th class="r">Earned SR</th>' : ''}${card ? '' : '<th>Missing</th>'}</tr>`;
  const body = L.map(K => { const r = K.res;
    return `<tr><td><button class="linkbtn nm" data-open="${esc(K.m.p._id)}" data-agent="${esc(K.m.p._id)}" dir="auto">${esc(K.m.exp)}</button></td><td>${esc(K.m.p.team)}</td>
      ${card ? r.rows.map(x => `<td class="r num">${esc(Kpi.fmtVal(x.k, Kpi.rankedVal(x)))} ${rankChip(x.r)}</td>`).join('') : ''}
      <td class="r num">${r.finalRank == null ? '–' : r.finalRank.toFixed(2)}</td><td class="r num"><b>${pct1(r.finalPct)}</b></td><td class="r num">${pct1(r.daysPct)}</td>${sr ? `<td class="r num">${srWhole(r.target) ?? '–'}</td><td class="r num"><b>${srWhole(r.earned) ?? '–'}</b></td>` : ''}${card ? '' : `<td class="subtle">${esc(r.missing.join(', '))}</td>`}</tr>`; }).join('');
  el.innerHTML = `<div class="tablewrap histgrid kpigrid"><table><thead>${head}</thead><tbody>${body || '<tr><td colspan="10" class="empty">Nobody matches.</td></tr>'}</tbody></table></div>
    ${card ? `<p class="hint">${card.kpis.map(k => `<b>${esc(k.name)}</b> (${esc(k.fig ? "the month's figure, typed in Month figures" : Kpi.SRC[k.src] || k.src)}): ${esc(Kpi.bandText(k))}`).join('<br>')}</p>` : ''}`;
  renderKpiExtra();
}
// ---- the month's figures and the values typed by hand (Review › KPI results)
const canKx = () => hasRole('admin', 'user', 'wfm', 'senior');
/** the KPIs of the cards in force that take a month figure, once each, with the cards that use them */
function figKpis(k) {
  const m = new Map();
  for (const [key, c] of Object.entries(curCards(k).teams || {})) for (const kk of c.kpis) if (kk.fig) { const x = m.get(kk.id) || { k: kk, cards: [] }; x.cards.push(key); m.set(kk.id, x); }
  return [...m.values()];
}
/** the KPIs of the month being built that rank a month's figure (AHT, Service Level, Floor QoS…) where someone has none (not typed in
    Month figures, not typed by hand for them): by KPI id, { k, none: their names }. Such a KPI is left out for them: a month's figure
    is never replaced by their own AHT or a KPI file column (Kpi.score) */
function figGaps() {
  const out = new Map();
  for (const K of state.kpi.values()) for (const x of K.res.rows) {
    if (!x.k.fig || x.na || ['fig', 'hand'].includes(x.s) || x.r != null) continue;
    const g = out.get(x.k.id) || { k: x.k, none: [] }; out.set(x.k.id, g); g.none.push(K.m.exp);
  }
  return out;
}
/** the gaps in words, one line per KPI: 'AHT: left out for 6 people (…)' */
const figGapLines = (G, max = 12) => [...G.values()].map(g => `${g.k.name}: left out for ${plural(g.none.length, 'person', 'people')} (${g.none.slice(0, max).join(', ')}${g.none.length > max ? ', …' : ''})`);
/** a stored value as it is typed: 88.5% for a percent, seconds, NA */
const kxIn = (kk, v) => (v == null ? '' : v === Kpi.NA ? 'NA' : kk.unit === 'pct' ? `${+(v * 100).toFixed(2)}%` : String(+(+v).toFixed(3)));
function kxSaved(col, k, what, undo, redo) {
  const body = (col === 'kfig' ? state.kfig : state.khand)[k] || {};
  if (state.db) queueWrite(`${col}/${k}`, () => (Object.keys(body).length ? state.db.doc(`${col}/${k}`).set(JSON.parse(JSON.stringify(body))) : state.db.doc(`${col}/${k}`).delete()));
  state.kxVer++; if (state.ctx) state.kpi = computeKpi(); renderKpiTab(); renderImpSide(); if (state.ws !== 'build') renderWs();   // Import's list says whether the month's figures are typed
  if (what) { if (undo && redo) undoable(what, { undo, redo, keys: [`${col}/${k}`] }); else toast(what, undo ? { label: 'Undo', fn: undo } : undefined); }
}
function renderKpiExtra() {
  const el = $('kpiExtra'); if (!el) return;
  if (!state.ctx) { el.innerHTML = ''; return; }
  const k = monthKey(), can = canKx(), F = state.kfig[k] || {}, H = state.khand[k] || {}, L = figKpis(k), CT = curCards(k).teams || {};
  const cols = [['Virgin', 'Virgin'], ['Friendi', 'FRiENDi'], ['Friendi Pay', 'FRiENDi Pay'], ['all', 'All brands']];
  // each figure Cadence works out from the month's uploads shows in grey (where from: on hover); a number typed over it wins
  const A = autoFigs(k), num = v => typeof v === 'number' && Number.isFinite(v);
  const cell = (kk, c, l) => {
    const T = F[kk.id] || {}, AU = A[kk.id] || {}, row = figRow(k, kk.id) || {}, B = FIG_COLS.slice(0, 3).map(b => row[b]).filter(num);
    const auto = c === 'all' && !num(AU.all) ? (B.length ? B.reduce((a, v) => a + v, 0) / B.length : null) : AU[c] ?? null, why = (AU.why || {})[c] || (c === 'all' && auto != null ? 'the average of the brands' : '');
    const typed = T[c] != null && T[c] !== '';
    return `<td><input class="cell r${auto != null && !typed ? ' figauto' : ''}" data-kfig="${esc(kk.id)}|${esc(c)}" value="${esc(kxIn(kk, typed ? T[c] : null))}" placeholder="${esc(auto != null ? kxIn(kk, Math.round(auto * (kk.unit === 'pct' ? 1e4 : 10)) / (kk.unit === 'pct' ? 1e4 : 10)) : '–')}"${why ? ` title="${esc(`Worked out by Cadence: ${why}${typed ? ' (the number typed is used instead)' : ''}`)}"` : ''} inputmode="decimal" aria-label="${esc(kk.name)}, ${esc(l)}${auto != null && !typed ? `, worked out ${esc(kxIn(kk, auto))}` : ''}"${can ? '' : ' disabled'}></td>`;
  };
  const figs = L.length ? `<div class="tablewrap formtab"><table><thead><tr><th>KPI</th>${cols.map(([, l]) => `<th class="r">${esc(l)}</th>`).join('')}<th>Used by</th></tr></thead><tbody>${L.map(({ k: kk, cards }) => `<tr><td>${esc(kk.name)}<br><small class="subtle">${esc(kk.unit === 'pct' ? '%' : kk.unit === 'sec' ? 'seconds or m:ss' : kk.unit)}</small></td>${cols.map(([c, l]) => cell(kk, c, l)).join('')}<td><small>${esc(cards.join(', '))}</small></td></tr>`).join('')}</tbody></table></div>` : '<p class="subtle">No scorecard takes a month figure.</p>';
  // typed by hand: one value for one person, for any KPI of their card
  const people = [...state.kpi.values()].sort((a, b) => cardOrder(a.ck, b.ck) || a.m.exp.localeCompare(b.m.exp));
  if (!people.some(K => K.m.p._id === state.khPid)) state.khPid = people[0] ? people[0].m.p._id : '';
  const cur = state.kpi.get(state.khPid), list = [];
  for (const [pid, o] of Object.entries(H)) { const K = state.kpi.get(pid), p = K ? K.m.p : state.roster.find(x => x._id === pid), card = K ? K.card : p ? cardOf(p, k) : null; for (const [id, v] of Object.entries(o || {})) { const kk = card && card.kpis.find(q => q.id === id); list.push({ pid, id, name: K ? K.m.exp : p ? gname(effP(pid) || p) || p.name : '(not in the roster)', kpi: kk ? kk.name : id, val: kk ? Kpi.fmtVal(kk, v) : String(v) }); } }
  list.sort((a, b) => a.name.localeCompare(b.name) || a.kpi.localeCompare(b.kpi));
  const hand = `${can && people.length ? `<div class="toolbar kxadd"><select class="cell" data-khp aria-label="Person">${people.map(K => `<option value="${esc(K.m.p._id)}"${K.m.p._id === state.khPid ? ' selected' : ''}>${esc(K.m.exp)} · ${esc(K.ck)}</option>`).join('')}</select>
      <select class="cell" data-khk aria-label="KPI">${cur ? cur.card.kpis.map(kk => `<option value="${esc(kk.id)}">${esc(kk.name)}</option>`).join('') : ''}</select>
      <input class="cell" data-khv placeholder="91% or NA" aria-label="Value" spellcheck="false"><button class="btn sm" data-khadd>Add</button></div>` : ''}
    ${list.length ? `<div class="tablewrap"><table><thead><tr><th>Name</th><th>KPI</th><th class="r">Value</th>${can ? '<th></th>' : ''}</tr></thead><tbody>${list.map(x => `<tr><td dir="auto">${esc(x.name)}</td><td>${esc(x.kpi)}</td><td class="r num">${esc(x.val)}</td>${can ? `<td><button class="rowbtn danger" data-khdel="${esc(x.pid)}|${esc(x.id)}" aria-label="Remove ${esc(x.kpi)} of ${esc(x.name)}">Remove</button></td>` : ''}</tr>`).join('')}</tbody></table></div>` : '<p class="subtle">Nothing typed by hand this month.</p>'}`;
  const G = figGaps(), gapLine = G.size ? `<p class="hint warnline" data-figgaps>Not found in the month's uploads: ${esc(figGapLines(G, 6).join(' · '))}.</p>` : '';
  el.innerHTML = `<section class="card kxcard"><div class="cardhead"><div><h2>Month figures · ${esc(ymLabel(k))}</h2><p class="cap">One number per brand for the KPIs that rank a figure of the whole floor. Cadence works them out from the month's uploads (in grey; hover for where from): Resources Adherence and the Digital manager's Utilization from the Genesys adherence, AHT and Service Level from the Daily run, Floor QoS / Empowerment and the resolution times from the Month figures table of the quality sheet. Type a number only to use another one (88.5%, seconds as 152 or 2:32). A card of the person's brand takes their brand's; the others take All brands, or the brands' average.</p></div></div>${gapLine}${figs}</section>
    <section class="card kxcard"><div class="cardhead"><div><h2>Typed by hand · ${esc(ymLabel(k))}</h2><p class="cap">A value for one person that is in no file: Staff Satisfaction, Digital projects, CST compliance, a Team Performance given by the senior manager… It wins over every other source. NA = does not apply this month (${esc(countFor(k).na === 'scale' ? 'left out' : 'counts as ranking 5')}).</p></div></div>${hand}</section>`;
}
$('kpiExtra').addEventListener('change', e => {
  const el = e.target, k = monthKey();
  if (el.matches('[data-khp]')) { state.khPid = el.value; renderKpiExtra(); return; }
  if (!el.dataset.kfig || !canKx()) return;
  const [id, col] = el.dataset.kfig.split('|'), hit = figKpis(k).find(x => x.k.id === id); if (!hit) return;
  const raw = normSpace(el.value), v = raw === '' ? null : Kpi.normValue(hit.k, raw);
  if (raw !== '' && v == null) { toast(`Type ${hit.k.unit === 'pct' ? 'a % such as 88.5%' : hit.k.unit === 'sec' ? 'seconds such as 152, or 2:32' : 'a number'}, or NA.`); renderKpiExtra(); return; }
  const F = state.kfig[k] = { ...(state.kfig[k] || {}) }, old = F[id] ? { ...F[id] } : null, row = { ...(F[id] || {}) };
  if (v == null) delete row[col]; else row[col] = v;
  if (Object.keys(row).length) F[id] = row; else delete F[id];
  const lab = col === 'all' ? 'all brands' : col;
  const now = F[id] ? { ...F[id] } : null, put = x => () => { const G = state.kfig[k] = { ...(state.kfig[k] || {}) }; if (x) G[id] = { ...x }; else delete G[id]; kxSaved('kfig', k); };
  kxSaved('kfig', k, `${hit.k.name}, ${lab}: ${v == null ? 'cleared' : Kpi.fmtVal(hit.k, v)}`, put(old), put(now));
});
$('kpiExtra').addEventListener('click', e => {
  if (!canKx()) return;
  const k = monthKey(), add = e.target.closest('[data-khadd]'), del = e.target.closest('[data-khdel]');
  if (add) {
    const box = add.closest('.kxadd'), pid = box.querySelector('[data-khp]').value, id = box.querySelector('[data-khk]').value, K = state.kpi.get(pid), kk = K && K.card.kpis.find(q => q.id === id); if (!kk) return;
    const raw = normSpace(box.querySelector('[data-khv]').value), v = Kpi.normValue(kk, raw);
    if (v == null) { toast(`Type ${kk.unit === 'pct' ? 'a % such as 91%' : kk.unit === 'sec' ? 'seconds such as 152, or 2:32' : 'a number'}, or NA.`); box.querySelector('[data-khv]').focus(); return; }
    const H = state.khand[k] = { ...(state.khand[k] || {}) }, old = H[pid] ? { ...H[pid] } : null; H[pid] = { ...(H[pid] || {}), [id]: v };
    const now = { ...H[pid] }, put = x => () => { const G = state.khand[k] = { ...(state.khand[k] || {}) }; if (x) G[pid] = { ...x }; else delete G[pid]; kxSaved('khand', k); };
    kxSaved('khand', k, `${K.m.exp}: ${kk.name} ${Kpi.fmtVal(kk, v)}`, put(old), put(now));
    return;
  }
  if (del) {
    const [pid, id] = del.dataset.khdel.split('|'), H = state.khand[k] = { ...(state.khand[k] || {}) }, old = H[pid] ? { ...H[pid] } : null; if (!old) return;
    const o = { ...old }; delete o[id]; if (Object.keys(o).length) H[pid] = o; else delete H[pid];
    const put = x => () => { const G = state.khand[k] = { ...(state.khand[k] || {}) }; if (x) G[pid] = { ...x }; else delete G[pid]; kxSaved('khand', k); };
    kxSaved('khand', k, 'Removed the value typed by hand', put(old), put(Object.keys(o).length ? o : null));
  }
});
// ---- exports
const kpiPeriod = () => `${MONTH_LONG[state.m - 1]} ${state.y}`;
function kpiList(pids) { return pids.map(id => state.kpi.get(id)).filter(Boolean); }
function visibleKpi() { const q = normName(state.kpiQ || ''); return [...state.kpi.values()].filter(K => (!state.kpiTeam || K.ck === state.kpiTeam) && (!q || normName(`${K.m.exp} ${K.m.p.name} ${K.m.p.nid}`).includes(q))); }
/** scorecards in the order of the departments, each team's role cards after it (CT, CT-SPV, CT-CCM…) */
const cardOrder = (a, b) => { const d = x => (DEP_ORDER.indexOf(String(x).split('-')[0]) + 1 || 99); return d(a) - d(b) || (Kpi.isRoleCard(a) - Kpi.isRoleCard(b)) || String(a).localeCompare(String(b)); };
async function kpiPdf(list, name) {
  if (!list.length) { toast('Nobody to export.'); return; }
  try {
    const bytes = await Forms.kpiCards(list.map(K => ({ agent: agentOf(K.m.p), scorecard: K.card.title, rows: kpiRowsOut(K.res), sum: kpiSum(K.res) })), { period: kpiPeriod(), logo: await logoPixels() });
    await save(name, new Blob([bytes], { type: 'application/pdf' }));
  } catch (e) { toast('Could not make the PDF: ' + (e && e.message ? e.message : e)); }
}
async function kpiExcel(list, name, single) {
  if (!list.length) { toast('Nobody to export.'); return; }
  const S = new Writer2.Styles(), Sh = Writer2.Sheet;
  const lab = S.get({ font: { name: 'Arial', b: true, color: 'FFFF0000' }, fill: 'FF000000', border: 'FFFFFFFF', align: { h: 'center' } });
  const labY = S.get({ font: { name: 'Arial', b: true, color: 'FFFFFF00' }, fill: 'FF000000', border: 'FFFFFFFF', align: { h: 'center' } });
  const val = S.get({ font: { name: 'Arial' }, border: 'FF000000', align: { h: 'center' } }), rk = S.get({ font: { name: 'Arial' }, fill: 'FFD9D9D9', border: 'FF000000', align: { h: 'center' } });
  const pc = S.get({ font: { name: 'Arial' }, border: 'FF000000', align: { h: 'center' }, numFmt: '0%' }), pc2 = S.get({ font: { name: 'Arial' }, border: 'FF000000', align: { h: 'center' }, numFmt: '0.00' });
  const hd = S.get({ font: { name: 'Arial', b: true, color: 'FFFFFFFF' }, fill: 'FF1F3864', border: 'FFFFFFFF', align: { h: 'center', wrap: true } });
  const txt = S.get({ font: { name: 'Arial' }, border: 'FFBFBFBF', align: { h: 'left' } }), num = S.get({ font: { name: 'Arial' }, border: 'FFBFBFBF', align: { h: 'center' } });
  const npc = S.get({ font: { name: 'Arial' }, border: 'FFBFBFBF', align: { h: 'center' }, numFmt: '0.0%' });
  const cellV = (k, v) => (v == null ? null : v);
  const ttl = S.get({ font: { name: 'Arial', sz: 16, b: true, color: 'FF000000' } });
  const sheets = [];
  if (single) {   // one agent: the card layout (labels on the left)
    const K = list[0], r = K.res, W = new Sh('KPI card'); W.width(1, 30); W.width(2, 16);
    let row = 1; const put = (l, v, st, ls = lab) => { W.set(row, 1, l, ls); W.set(row, 2, v, st); row++; };
    put('ID', Core.cleanId(K.m.p.nid) || 'NA', val); put('Name', K.m.exp, val); put('Team', normSpace(K.m.p.brand), val);
    for (const x of r.rows) { put(x.k.name, cellV(x.k, Kpi.rankedVal(x)), x.k.unit === 'pct' ? pc : val); put('Ranking', x.r ?? '–', rk); }
    put('Final ranking %', r.finalRank, pc2); put('Final %', r.finalPct, pc); put('Scheduled day', r.sched, val, labY); put('Actual days', r.actual, val, labY); put('Actual Days %', r.daysPct, pc, labY);
    put('Incentive Target', srHidden() ? null : r.target, val, labY); put('Earned SR', srHidden() ? null : r.earned, val); put('Comment', r.missing.length ? 'Missing: ' + r.missing.join(', ') : '', val);
    W.logoAt(4, 1, 52, 8, 4); sheets.push(W);
  } else {
    const byTeam = new Map(); list.forEach(K => { const t = K.ck || normSpace(K.m.p.team); if (!byTeam.has(t)) byTeam.set(t, []); byTeam.get(t).push(K); });
    for (const [t, L] of [...byTeam].sort((a, b) => cardOrder(a[0], b[0]))) {
      const card = L[0].card, W = new Sh(`${t} KPI`.slice(0, 31)); W.tab = 'FF1F3864'; W.set(1, 1, `KPI results - ${kpiPeriod()} - ${t} (${card.title})`, ttl);
      const H = ['ID', 'Name', 'Team', 'Dep', ...card.kpis.flatMap(k => [k.name, 'Ranking']), 'Final ranking', 'Final %', 'Scheduled day', 'Actual days', 'Actual Days %', 'Incentive Target', 'Earned SR', 'Comment'];
      H.forEach((h, j) => { W.set(3, j + 1, h, hd); W.width(j + 1, j === 1 ? 30 : j === 0 ? 13 : 11); }); W.heights[3] = 32;
      L.sort((a, b) => a.m.exp.localeCompare(b.m.exp)).forEach((K, i) => {
        const r = K.res, R = i + 4; let c = 1;
        W.set(R, c++, Core.cleanId(K.m.p.nid) || 'NA', txt); W.set(R, c++, K.m.exp, txt); W.set(R, c++, normSpace(K.m.p.brand), num); W.set(R, c++, normSpace(K.m.p.team) || t, num);
        for (const x of r.rows) { W.set(R, c++, cellV(x.k, Kpi.rankedVal(x)), x.k.unit === 'pct' ? npc : num); W.set(R, c++, x.r, num); }
        W.set(R, c++, r.finalRank, num); W.set(R, c++, r.finalPct, npc); W.set(R, c++, r.sched, num); W.set(R, c++, r.actual, num); W.set(R, c++, r.daysPct, npc); W.set(R, c++, srHidden() ? null : r.target, num); W.set(R, c++, srHidden() ? null : r.earned, num);
        W.set(R, c++, r.missing.length ? 'Missing: ' + r.missing.join(', ') : '', txt);
      });
      W.freeze = [4, 3]; W.filter = `A3:${Core.colName(H.length)}${L.length + 3}`; W.titleLogo(11, 380); sheets.push(W);
    }
  }
  const SC = new Sh('Scorecards'); SC.width(1, 10); SC.width(2, 34); SC.width(3, 10); SC.width(4, 12); SC.width(5, 60); SC.width(6, 34);
  SC.set(1, 1, `KPI scorecards - ${kpiPeriod()}`, ttl);
  ['Team', 'KPI', 'Weight', 'Target', 'Ranking bands', 'Source'].forEach((h, j) => SC.set(3, j + 1, h, hd));
  let sr = 4; const used = new Set(list.map(K => K.ck || normSpace(K.m.p.team)));
  const CK = curCards(monthKey());
  for (const [t, c] of Object.entries(CK.teams)) { if (!used.has(t)) continue; for (const k of c.kpis) { SC.set(sr, 1, t, num); SC.set(sr, 2, k.name, txt); SC.set(sr, 3, k.weight, npc); SC.set(sr, 4, Kpi.target(k), num); SC.set(sr, 5, Kpi.bandText(k), txt); SC.set(sr, 6, Kpi.SRC[k.src] || k.src, txt); sr++; } }
  SC.set(sr + 1, 2, `Incentive: the base (${Object.entries({ ...BASES0, ...(CK.bases || {}) }).map(([b, v]) => `${b} ${v}`).join(', ')} SR) × actual days % = target; × final % = earned (rounded).`, txt);
  SC.titleLogo(11, 380); sheets.push(SC);
  await save(name, new Blob([await Writer2.pack(sheets, S, {}, { logo: await xlLogo() })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}
function kpiEmailHtml(K) {
  const r = K.res, td = (t, o = {}) => `<td style="border:solid #BFBFBF 1.0pt;padding:2pt 6pt;${o.bg ? `background:${o.bg};` : ''}"><p class="MsoNormal" style="margin:0in;${o.c ? '' : 'text-align:center;'}font-family:Calibri,sans-serif;font-size:10.5pt;${o.color ? `color:${o.color};` : ''}">${o.b ? '<b>' : ''}${esc(t)}${o.b ? '</b>' : ''}</p></td>`;
  const lab = t => td(t, { bg: '#1F3864', color: '#FFFFFF', b: true }), rows = [];
  rows.push([lab('Name'), td(K.m.exp, { b: true })], [lab('Team'), td(`${normSpace(K.m.p.brand)} · ${K.m.p.team}`)]);
  for (const x of r.rows) { rows.push([lab(x.k.name), td(Kpi.fmtVal(x.k, Kpi.rankedVal(x)), { b: true })]); rows.push([lab('Ranking'), td(x.r == null ? '–' : String(x.r), { bg: '#D9D9D9' })]); }
  rows.push([lab('Final ranking'), td(r.finalRank == null ? '–' : r.finalRank.toFixed(2), { bg: '#D9D9D9' })], [lab('Final %'), td(pct1(r.finalPct), { b: true })], [lab('Scheduled days'), td(r.sched ?? '–')], [lab('Actual days'), td(r.actual ?? '–')], [lab('Actual days %'), td(pct1(r.daysPct))], ...(srHidden() ? [] : [[lab('Incentive target'), td(srWhole(r.target) ?? '–')], [lab('Earned SR'), td(srWhole(r.earned) ?? '–', { b: true })]]));
  const t = `<table class="MsoNormalTable" border="0" cellspacing="0" cellpadding="0" style="border-collapse:collapse">${rows.map(x => `<tr>${x.join('')}</tr>`).join('')}</table>`;
  return `<html><head><meta charset="utf-8"></head><body><p class="MsoNormal" style="font-family:Calibri,sans-serif;font-size:11pt;margin:0 0 8pt"><b>KPI results – ${esc(kpiPeriod())}</b></p>${t}${state.logo && state.mailLogo ? '<p class="MsoNormal">&nbsp;</p>' + logoTag(state.logo.dataUrl) : ''}</body></html>`;
}
const kpiEmailText = K => [`KPI results – ${kpiPeriod()}`, `Name\t${K.m.exp}`, ...K.res.rows.flatMap(x => [`${x.k.name}\t${Kpi.fmtVal(x.k, Kpi.rankedVal(x))}`, `Ranking\t${x.r ?? '–'}`]), `Final ranking\t${K.res.finalRank ?? '–'}`, `Final %\t${pct1(K.res.finalPct)}`, `Scheduled days\t${K.res.sched ?? '–'}`, `Actual days\t${K.res.actual ?? '–'}`, `Actual days %\t${pct1(K.res.daysPct)}`, ...(srHidden() ? [] : [`Incentive target\t${K.res.target ?? '–'}`, `Earned SR\t${K.res.earned ?? '–'}`])].join('\r\n');
async function kpiTemplate() {
  const S = new Writer2.Styles(), Sh = Writer2.Sheet, sheets = [];
  const hd = S.get({ font: { b: true, color: 'FFFFFFFF' }, fill: 'FF1F3864', border: 'FFFFFFFF', align: { h: 'center', wrap: true } });
  const inp = S.get({ font: { sz: 11, color: 'FF000000' }, fill: 'FFFFF2CC', border: 'FFD9D9D9', align: { h: 'center' } }), tx = S.get({ font: {}, align: { h: 'left' } });
  const ttlT = S.get({ font: { sz: 16, b: true, color: 'FF000000' } });
  const shown = (state.model || []).filter(m => m.shown);
  for (const [t, c] of Object.entries(curCards(monthKey()).teams)) {
    const fk = c.kpis.filter(k => k.src === 'file'), L = shown.filter(m => cardKeyOf(m.p, monthKey()) === t); if (!fk.length || (Kpi.isRoleCard(t) && !L.length)) continue;   // a role's card only when someone has it
    const W = new Sh(`${t}`); W.tab = 'FF1F3864';
    W.set(1, 1, `KPI input - ${t} - ${MON[state.m - 1]} ${state.y}`, ttlT);
    const H = ['ID', 'Name', 'Brand', 'Team', ...fk.map(k => k.name)];
    H.forEach((h, j) => { W.set(3, j + 1, h, hd); W.width(j + 1, j === 1 ? 32 : j < 4 ? 12 : 18); }); W.heights[3] = 30;
    L.forEach((m, i) => { const R = i + 4; W.set(R, 1, Core.cleanId(m.p.nid) || '', tx); W.set(R, 2, m.exp, tx); W.set(R, 3, normSpace(m.p.brand), tx); W.set(R, 4, normSpace(m.p.team) || t, tx); fk.forEach((k, j) => W.set(R, 5 + j, null, inp)); });
    for (let R = L.length + 4; R <= L.length + 13; R++) fk.forEach((k, j) => W.set(R, 5 + j, null, inp));
    W.freeze = [4, 3]; W.titleLogo(); sheets.push(W);
  }
  const N = new Sh('How to fill'); N.width(1, 110); N.width(2, 30); N.logoAt(2, 1, 40, 8, 4);
  ['Type each KPI as a percentage (89% or 0.89). DRC-CSAT can also be a 1–5 score.', 'Keep the ID and Name columns. Rows are matched by National ID, then by name.', 'Drop the filled file on Import. It is used for the month selected in the tool.', 'Adherence, AHT, days under target and tardiness come from Genesys and the attendance files, so they are not in this file.'].forEach((t, i) => N.set(i + 1, 1, t, tx));
  sheets.push(N);
  await save(`KPI input - ${MON[state.m - 1]} ${state.y}.xlsx`, new Blob([await Writer2.pack(sheets, S, {}, { logo: await xlLogo() })], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}
// ---- scorecard editor
// saved scorecards from before the WF card fix: Quality of Work 95% ranks 5 on the WF card. Saved before every department had a card
// (the September 2026 incentive file): the new cards are added (TS, DE, the SPVs and the managers' cards), and the QA and WF cards
// take the month's figures for the KPIs that rank a figure of the whole floor (the QA specialists their own brand's)
function migrateCards(teams) {
  if (!teams || typeof teams !== 'object') return;
  // Edition 2.0, R11: the bands read as numbers (Master Document 6.4). A card still on the old default edges takes the written ones;
  // a band someone changed by hand stays as it is
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), kpiOf = (t, id) => teams[t] && (teams[t].kpis || []).find(k => k.id === id);
  const q = kpiOf('WF', 'qow'); if (q && same(q.bands, [0.95, 0.90, 0.85, 0.80])) q.bands = [0.98, 0.95, 0.90, null];   // Quality of Work: the same bands on every card
  const a = kpiOf('CC', 'aht'); if (a && same(a.bands, [150, 159.99, 170, null])) a.bands = [150, 159, 169, null];   // 170 s is past 160–169: rank 1
  const s2 = kpiOf('SM', 'aht'); if (s2 && same(s2.bands, [180, 239.99, 359.99, 479.99])) s2.bands = [179, 239, 359, 479];   // 180 s is 180–239: rank 4
  const D = Kpi.DEFAULTS().teams;
  for (const [t, ids] of [['QA', ['fqos', 'aht']], ['WF', ['sl', 'radh']]]) {
    const c = teams[t]; if (!c || !Array.isArray(c.kpis)) continue;
    for (const k of c.kpis) if (ids.includes(k.id) && k.fig === undefined) k.fig = true;
    if (t === 'QA' && c.scope === undefined) c.scope = 'brand';
  }
  for (const t of Object.keys(D)) if (!teams[t]) teams[t] = D[t];
  // the final October 2026 workbook pays the WF, Quality and Digital experience managers on 1600 SR: their cards saved before then
  // (no base of their own) take it. A base cleared since is kept as null (the brand's), which this leaves alone
  for (const t of ['QA-MGR', 'WF-MGR', 'DE-MGR']) if (teams[t] && !('pay' in teams[t]) && D[t].pay != null) teams[t].pay = D[t].pay;
}
function persistCards() { if (!state.db) return; const body = JSON.parse(JSON.stringify(state.cards)); queueWrite('config/scorecards', () => state.db.doc('config/scorecards').set(body)); }
function renderScore() {
  const can = canRules(), C = ruleCards(), teams = Object.keys(C.teams), t = teams.includes(state.scoreTeam) ? state.scoreTeam : teams[0]; state.scoreTeam = t;
  const card = C.teams[t], issues = Kpi.validate({ teams: { [t]: card } }), wsum = card.kpis.reduce((a, k) => a + (+k.weight || 0), 0), pay = card.pay;
  const payOf = b => (pay == null ? '' : typeof pay === 'object' ? (Number(pay[b]) > 0 ? pay[b] : '') : Number(pay) > 0 ? pay : '');
  const free = DEP_ORDER.filter(x => !teams.includes(x)), B = { ...BASES0, ...(C.bases || {}) };
  const bandIn = (k, i) => { const v = k.bands[i]; const shown = v == null || v === '' ? '' : k.unit === 'pct' ? +(v * 100).toFixed(3) : v; return `<input class="cell bandin" data-sb="${i}" value="${esc(shown)}" placeholder="–" inputmode="decimal" aria-label="Rank ${5 - i} ${k.dir === 'low' ? 'up to' : 'from'}">`; };
  $('scoreBody').innerHTML = `${rulesBarHtml()}
    ${can ? `<div class="kdbar"><button class="btn sm" id="kdPick">Settle the scorecards from a KPIs file</button><small>The file with every role's KPIs, weights, bands and base (one block each, as KPIs_2026.xlsx). Each difference is shown first; nothing changes until you apply.</small></div>` : ''}${kdefsHtml()}
    <div class="field"><span class="lbl">Scorecard</span><div class="seg wrap" id="scTeams">${teams.slice().sort(cardOrder).map(x => `<button data-f="${esc(x)}" aria-pressed="${x === t}" title="${esc(C.teams[x].title)}">${esc(x)}</button>`).join('')}</div>
      <small>A team's card scores everyone in the team. A role's card (CT-SPV, QA-MGR…) scores the people given it on their page or with the roster's Scorecard column.</small>
      ${free.length && can ? `<div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap"><select class="cell" id="scAddTeam" aria-label="Team to add">${free.map(x => `<option value="${x}">${x} – ${esc(DEP_NAMES[x] || '')}</option>`).join('')}</select><button class="btn sm" id="scAdd">Add a scorecard</button></div>` : ''}</div>
    <fieldset class="formlock rulesfs"${can ? '' : ' disabled'}>
    <div class="field"><span class="lbl">Incentive base (SR)</span><div class="basegrid">${BRANDS.map(b => `<label><span>${esc(b)}</span><input type="number" min="0" step="1" data-base="${esc(b)}" value="${B[b]}" aria-label="Incentive base for ${esc(b)}"></label>`).join('')}</div><small>Incentive target = base × actual days %. Earned = target × final %. A person's own base in the roster wins, then the scorecard's base below.</small></div>
    ${eligEditHtml()}
    ${countEditHtml()}
    ${pplSrcHtml()}
    <div class="field"><label for="scTitle">Scorecard name</label><input id="scTitle" value="${esc(card.title)}"></div>
    <div class="field"><span class="lbl">Base for this scorecard (SR)</span><div class="basegrid">${BRANDS.map(b => `<label><span>${esc(b)}</span><input type="number" min="0" step="1" data-cpay="${esc(b)}" value="${esc(payOf(b))}" placeholder="${esc(B[b])}" aria-label="${esc(t)} base for ${esc(b)}"></label>`).join('')}</div><small>Empty = the brand's base above. The SPVs' card pays 1600 SR for Virgin and 1000 SR for FRiENDi, as in the September 2026 incentive file.</small></div>
    <div class="field"><span class="lbl">Month figures</span><div class="seg sm wrap" role="group" aria-label="Which month figure this card ranks"><button type="button" data-cscope="all" aria-pressed="${card.scope !== 'brand'}">All brands</button><button type="button" data-cscope="brand" aria-pressed="${card.scope === 'brand'}">The person's brand</button></div><small>For the KPIs entered as a month figure (Service Level, Floor QoS, AHT…), typed once a month on Review › KPI results. All brands = the all-brands figure, or the brands' average.</small></div>
    <div class="tablewrap formtab sctab"><table><thead><tr><th>KPI</th><th>From</th><th>Entered by</th><th class="r">Weight %</th><th>Better</th><th class="r">5</th><th class="r">4</th><th class="r">3</th><th class="r">2</th><th></th></tr></thead><tbody>
    ${card.kpis.map((k, i) => `<tr data-ki="${i}"><td><input class="cell" data-sf="name" value="${esc(k.name)}" aria-label="KPI name"></td>
      <td><select class="cell" data-sf="src" aria-label="Source">${Object.entries(Kpi.SRC).map(([v, l]) => `<option value="${v}"${k.src === v ? ' selected' : ''} title="${esc(l)}">${esc({ adh: 'Adherence %', adhUnder: 'Days under target', aht: 'AHT (sec)', tardy: 'Tardy (min)', file: 'Entered value', team: 'Team performance' }[v])}</option>`).join('')}</select></td>
      <td>${k.src === 'file' ? `<select class="cell" data-sf="owner" aria-label="Entered by"><option value="quality"${!k.fig && ownerOf(k) === 'quality' ? ' selected' : ''}>Quality team</option><option value="file"${!k.fig && ownerOf(k) === 'file' ? ' selected' : ''}>Typed per person</option><option value="fig"${k.fig ? ' selected' : ''}>Month figure</option></select>`
        : k.src === 'team' ? '<span class="subtle">Their team</span>' : k.src === 'aht' ? `<select class="cell" data-sf="owner" aria-label="Entered by"><option value="genesys"${k.fig ? '' : ' selected'}>Genesys</option><option value="fig"${k.fig ? ' selected' : ''}>Month figure</option></select>` : '<span class="subtle">Genesys</span>'}</td>
      <td><input class="cell r" data-sf="weight" value="${+(k.weight * 100).toFixed(2)}" inputmode="decimal" aria-label="Weight %"></td>
      <td><select class="cell" data-sf="dir" aria-label="Better"><option value="high"${k.dir === 'high' ? ' selected' : ''}>Higher</option><option value="low"${k.dir === 'low' ? ' selected' : ''}>Lower</option></select></td>
      ${[0, 1, 2, 3].map(j => `<td>${bandIn(k, j)}</td>`).join('')}
      <td>${can ? `<button class="rowbtn danger" data-sdel="${i}" aria-label="Remove ${esc(k.name)}">Remove</button>` : ''}</td></tr>`).join('')}
    </tbody></table></div>
    <p class="hint">Bands: the lowest value for each ranking when higher is better, or the highest value when lower is better. Percent KPIs are typed as %. Leave a ranking empty when it is not used (for example "NIL"). Below the last band is ranking 1. A month figure is typed once a month on Review › KPI results; until it is, the KPI is left out and the others make the final ranking. A value typed there for one person wins over every source.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${can ? '<button class="btn sm" id="scKpiAdd">Add a KPI</button>' : ''}<span class="pill ${Math.abs(wsum - 1) < 0.001 ? 'good' : 'bad'}">Weights ${+(wsum * 100).toFixed(1)}%</span>${issues.map(x => `<span class="pill bad">${esc(x.replace(/^[A-Z]+: /, ''))}</span>`).join('')}</div>
    ${can ? `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm ghost" id="scReset">Reset ${esc(t)} to kpi.xlsx</button>${Kpi.DEFAULTS().teams[t] ? '' : `<button class="btn sm ghost" id="scRemove">Remove the ${esc(t)} scorecard</button>`}</div>` : ''}</fieldset>`;
}
/** a change to the rules: saved with a line in their log, and every page scores again */
function scoreChanged(what) { if (!saveRules(what)) { renderScore(); return; } refresh(); renderScore(); if (state.ws !== 'build') renderWs(); }

// ---------------------------------------------------------------- incentive data
function incModel() { if (!state.ctx) return null; if (!state.incModelCache) state.incModelCache = WriterInc.model(state.ctx, { count: countFor(monthKey()) }); return state.incModelCache; }
const ukey = (id, name) => (/^\d{6,}$/.test(String(id || '')) ? String(id) : 'N:' + normName(name));
const stripMark = s => normSpace(String(s ?? '').replace(/^[⛔⚠]️?\s*/, ''));
/** incentive rows from the page (or a dropped workbook) as plain data for the email, the snapshot and the differences */
function incRowsFromModel(md) {
  return {
    y: md.y, m: md.m,
    att: md.att.map(r => ({ k: ukey(r.id, r.name), n: r.name, d: r.days.join('|'), t: r.tardy || 0 })),
    adh: md.adh.map(r => ({ k: ukey(r.id, r.name), n: r.name, v: typeof r.avg === 'number' ? r.avg : null })),
    aht: md.aht.map(r => ({ k: ukey(r.id, r.name), n: r.name, v: r.sec })),
  };
}
function readIncentive(sheets) {
  const by = re => sheets.find(s => re.test(normSpace(s.name)));
  const AR = by(/^attendance report$/i), AD = by(/^adherence$/i), AH = by(/^aht$/i);
  if ((!AR && !AD && !AH) || !History.isIncentive(sheets.map(x => x.name))) return { error: sheets.some(x => /monthly deduction/i.test(normSpace(x.name))) ? 'This is the old Monthly Deduction workbook, not the incentive data workbook.' : 'This is not an incentive data workbook. It needs the Attendance Report, Adherence and AHT tabs.' };
  const head = S => { const i = S.rows.findIndex(r => r && r.some(v => normName(v) === 'id') && r.some(v => /^(name|member care champions)$/i.test(normSpace(v)))); return i; };
  const col = (H, re) => H.findIndex(v => re.test(normSpace(v)));
  const num = v => (typeof v === 'number' ? v : (v != null && v !== '' && Number.isFinite(+v) ? +v : null));
  const out = { y: null, m: null, att: [], adh: [], aht: [] };
  if (AR) {
    const h = head(AR), H = AR.rows[h] || [];
    const dc = []; H.forEach((v, i) => { if (v instanceof Date) dc.push(i); });
    if (dc.length) { out.y = H[dc[0]].getUTCFullYear(); out.m = H[dc[0]].getUTCMonth() + 1; }
    const ni = col(H, /^name$/i), ti = col(H, /^tardy$/i);
    AR.rows.slice(h + 1).forEach(r => {
      const n = stripMark(r && r[ni]); if (!n) return;
      const days = dc.map(i => { const v = r[i]; if (v == null || v === '') return ''; if (typeof v === 'number') return 'Attend'; const x = Att.normCode(v); return typeof x.v === 'number' ? 'Attend' : x.v == null ? '' : String(x.v); });
      out.att.push({ k: ukey(idText(r[0]), n), n, d: days.join('|'), t: num(r[ti]) || 0 });
    });
  }
  const simple = (S, re, conv) => {
    if (!S) return [];
    const h = head(S), H = S.rows[h] || [], ni = col(H, /^(name|member care champions)$/i), vi = col(H, re);
    return S.rows.slice(h + 1).map(r => { const n = stripMark(r && r[ni]); return n ? { k: ukey(idText(r[0]), n), n, v: conv(r[vi]) } : null; }).filter(Boolean);
  };
  out.adh = simple(AD, /^adherence$/i, v => num(v));
  out.aht = simple(AH, /^aht$/i, v => num(v));
  return out;
}
/** pair two row lists by ID key, then by name (an ID added or fixed is the same person) */
function pairRows(L0, L1) {
  const used = new Set(), byK = new Map(), byN = new Map();
  (L0 || []).forEach((o, i) => { if (!byK.has(o.k)) byK.set(o.k, i); const n = normName(o.n); if (!byN.has(n)) byN.set(n, i); });
  const pairs = [], added = [];
  for (const r of L1 || []) {
    let i = byK.get(r.k); if (i == null || used.has(i)) i = byN.get(normName(r.n));
    if (i != null && !used.has(i)) { used.add(i); pairs.push([L0[i], r]); } else added.push(r);
  }
  return { pairs, added, removed: (L0 || []).filter((_, i) => !used.has(i)) };
}
function incDiff(a, b) {   // a: review, b: now  -> [{n, what}]
  const Ml = MON[(b.m || state.m) - 1], rows = new Map();
  const put = (n, t) => { if (!rows.has(n)) rows.set(n, []); rows.get(n).push(t); };
  const A = pairRows(a.att, b.att), has0 = !!(a.att && a.att.length), has1 = !!(b.att && b.att.length);
  for (const [o, r] of A.pairs) {
    const d0 = o.d.split('|'), d1 = r.d.split('|'), dd = [];
    d1.forEach((v, i) => { if ((d0[i] || '') !== (v || '')) dd.push(`${i + 1} ${Ml} ${d0[i] || 'blank'} → ${v || 'blank'}`); });
    if (dd.length) put(r.n, dd.length > 5 ? `${dd.slice(0, 5).join(', ')} and ${plural(dd.length - 5, 'more day')}` : dd.join(', '));
    if (Math.round((o.t || 0) * 100) !== Math.round((r.t || 0) * 100)) put(r.n, `tardy ${o.t || 0} → ${r.t || 0} min`);
  }
  if (has0) A.added.forEach(r => put(r.n, 'added to the Attendance Report'));
  if (has1) A.removed.forEach(o => put(o.n, 'removed from the Attendance Report'));
  const cmp = (L0, L1, label, f) => {
    const X = pairRows(L0, L1);
    for (const [o, r] of X.pairs) if (!(o.v === r.v || (typeof o.v === 'number' && typeof r.v === 'number' && Math.abs(o.v - r.v) < 1e-6))) put(r.n, `${label} ${f(o.v)} → ${f(r.v)}`);
    if (L0 && L0.length) X.added.forEach(r => put(r.n, `added to the ${label} tab (${f(r.v)})`));
    if (L1 && L1.length) X.removed.forEach(o => put(o.n, `removed from the ${label} tab`));
  };
  cmp(a.adh, b.adh, 'Adherence', v => (v == null ? 'NA' : pct(v)));
  cmp(a.aht, b.aht, 'AHT', v => (v == null ? '–' : `${(+v).toFixed(1)} s`));
  return [...rows].map(([n, w]) => ({ n, what: w.join('; ') })).sort((x, y) => x.n.localeCompare(y.n));
}
function dedDiff(a, b) {   // deduction snapshot vs now -> changed totals and changed absences
  const k = L => (L || []).map(r => ({ ...r, k: ukey(r.id, r.name), n: r.name }));
  const D = pairRows(k(a.ded), k(b.ded)), out = [];
  for (const [o, r] of D.pairs) if (o.total !== r.total) out.push({ id: r.id, name: r.name, before: o.total, after: r.total });
  D.added.forEach(r => { if (r.total) out.push({ id: r.id, name: r.name, before: 0, after: r.total }); });
  D.removed.forEach(o => { if (o.total) out.push({ id: o.id, name: o.name, before: o.total, after: 0 }); });
  const abs = [];
  if (a.abs && b.abs) {
    const B = pairRows(k(a.abs), k(b.abs));
    for (const [o, r] of B.pairs) if (o.days.join(',') !== r.days.join(',')) abs.push({ id: r.id, name: r.name, before: o.days.length, after: r.days.length });
    B.added.forEach(r => abs.push({ id: r.id, name: r.name, before: 0, after: r.days.length }));
    B.removed.forEach(o => abs.push({ id: o.id, name: o.name, before: o.days.length, after: 0 }));
  }
  return { ded: out.sort((x, y) => x.name.localeCompare(y.name)), abs: abs.sort((x, y) => x.name.localeCompare(y.name)) };
}

// ---------------------------------------------------------------- review snapshots (for the final emails)
const snapId = kind => `${kind}-${kind === 'inc' ? (({ y, m }) => ymKey(y, m))(incMonth()) : state.mailSrc === 'shared' ? (dedMonthNow() || monthKey()) : monthKey()}`;
async function loadSnaps() {
  if (!state.db) return;
  try { const s = await state.db.collection('snaps').get(); state.snaps = Object.fromEntries(s.docs.map(d => [d.id, d.data()])); if (state.step === 'email') renderEmail(); } catch (e) { /* none */ }
}
function saveSnap(kind, data) {
  const id = snapId(kind), u = Auth.user && Auth.user();
  const body = { at: new Date().toISOString(), by: u ? u.name || u.email || '' : '', data: JSON.stringify(data) };
  state.snaps[id] = body;
  if (state.db) queueWrite('snaps/' + id, () => state.db.doc('snaps/' + id).set(body));
}
function snapOf(kind) {
  const r = state.revWb && state.revWb[kind];
  if (r) return { at: null, src: r.name, data: r.data };
  const s = state.snaps[snapId(kind)]; if (!s) return null;
  try { return { at: s.at, by: s.by, data: JSON.parse(s.data) }; } catch (e) { return null; }
}
const fmtWhen = iso => { try { const d = new Date(iso); return d.toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };

// ---------------------------------------------------------------- logo (added by you; used on the forms and in the emails)
async function setLogoFile(file) {
  if (!file) return;
  if (!/^image\/(png|jpeg|gif|webp)$/.test(file.type)) { toast('Use a PNG or JPG image for the logo.'); return; }
  try {
    const url = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
    const img = await loadImg(url);
    const sc = Math.min(1, 600 / img.naturalWidth, 240 / img.naturalHeight), w = Math.max(1, Math.round(img.naturalWidth * sc)), h = Math.max(1, Math.round(img.naturalHeight * sc));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(img, 0, 0, w, h);
    const old = state.logo;
    state.logo = { dataUrl: cv.toDataURL('image/png'), w, h }; logoPx = null;
    if (state.db) queueWrite('config/logo', () => state.db.doc('config/logo').set(state.logo));
    renderLogo(); render(); toast('Logo saved. It is used in the app bar, on the forms, in the emails and in the Excel files.');
    const now = state.logo; uhRecord({ label: 'New logo', keys: ['config/logo'], undo: () => logoPut(old), redo: () => logoPut(now) });
  } catch (e) { toast('Could not read that image.'); }
}
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
let logoPx = null;
async function logoPixels() {
  if (!state.logo) return null; if (logoPx) return logoPx;
  try {
    const img = await loadImg(state.logo.dataUrl), w = state.logo.w, h = state.logo.h;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(img, 0, 0, w, h);
    const px = g.getImageData(0, 0, w, h).data, rgbA = new Uint8Array(w * h * 3), al = new Uint8Array(w * h); let opaque = true;
    for (let i = 0; i < w * h; i++) { rgbA[i * 3] = px[i * 4]; rgbA[i * 3 + 1] = px[i * 4 + 1]; rgbA[i * 3 + 2] = px[i * 4 + 2]; al[i] = px[i * 4 + 3]; if (al[i] < 255) opaque = false; }
    logoPx = { w, h, rgb: rgbA, alpha: opaque ? null : al }; return logoPx;
  } catch (e) { return null; }
}
function renderLogo() {
  const L = state.logo;
  $('logoState').innerHTML = L ? `<img src="${L.dataUrl}" alt="Logo" class="logoimg"><span class="hint">${L.builtin ? 'Beyond One logo (built in)' : `Your logo, ${L.w}×${L.h}px`}</span>` : '<span class="hint">No logo.</span>';
  $('logoRemove').hidden = !L || !!L.builtin || !BUILTIN_LOGO;
  renderBrand();
}
/** the logo in the app bar: the built-in one has a version for dark and for light backgrounds */
function renderBrand() {
  const L = state.logo, d = $('blDark'), l = $('blLight'); if (!d || !l) return;
  const on = !!(L || BRAND);
  d.src = L && !L.builtin ? L.dataUrl : BRAND ? BRAND.dark : ''; l.src = L && !L.builtin ? L.dataUrl : BRAND ? BRAND.light : '';
  document.querySelector('.sidebar .brand').classList.toggle('has-logo', on);
}
let xlLogoMemo = null;
/** the logo as PNG bytes for the Excel files */
async function xlLogo() {
  const L = state.logo; if (!L) return null;
  if (xlLogoMemo && xlLogoMemo.src === L.dataUrl) return xlLogoMemo.v;
  let png = null;
  try {
    if (/^data:image\/png;base64,/.test(L.dataUrl)) { const bin = atob(L.dataUrl.split(',')[1]); png = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) png[i] = bin.charCodeAt(i); }
    else { const img = await loadImg(L.dataUrl), cv = document.createElement('canvas'); cv.width = L.w; cv.height = L.h; cv.getContext('2d').drawImage(img, 0, 0, L.w, L.h); png = new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/png'))).arrayBuffer()); }
  } catch (e) { png = null; }
  const v = png ? { png, w: L.w, h: L.h, alt: L.builtin ? 'Beyond One logo' : 'Logo' } : null;
  xlLogoMemo = { src: L.dataUrl, v }; return v;
}
const logoTag = (src, maxW = 140) => { const L = state.logo; if (!L) return ''; const w = Math.min(maxW, L.w), h = Math.round(w * L.h / L.w); return `<p class="MsoNormal" style="margin:0in"><img width="${w}" height="${h}" style="width:${w}px;height:${h}px" src="${src}" alt="Logo"></p>`; };

// ---------------------------------------------------------------- the incentive email (the senior manager's text) and the final emails
const INC_DEFAULTS = {
  to: '',
  cc: '', greeting: 'Dear Champions,', sign: 'Thanks and good luck', attach: true,
};
const incLabel = (y, m) => `${MON[m - 1]} - ${y}`;
function incDeadlineText() { const [y, m, d] = mailDeadlineIso().split('-').map(Number); return d ? `${d} ${MON[m - 1]}-${y}` : ''; }
function subjectFor(kind, stage) {
  const k = `${kind}-${stage}`; if (state.mailSubjects[k] != null) return state.mailSubjects[k];
  const { y, m } = kind === 'inc' ? incMonth() : mailMonth(), M = MON[m - 1];
  if (kind === 'ded') return stage === 'final' ? `MC Monthly Deduction | ${M} ${y} Final.` : `MC Monthly Deduction | ${M} ${y} For Review.`;
  return stage === 'final' ? `${M} ${y} incentive Data – Final` : `${M} ${y} incentive Data for review`;
}
/** the incentive email's month: its workbook's, else the month chosen on the senior manager's page (state.incK), else Build's */
function incMonth() { const w = state.incWb; return w && w.rows.y ? { y: w.rows.y, m: w.rows.m } : state.incK ? { y: +state.incK.slice(0, 4), m: +state.incK.slice(5) } : { y: state.y, m: state.m }; }
/** the incentive email's data: the incentive file (the one the WFM team saved for the month, or one dropped on the page), else the
    month being built in this browser when it is the same month (an admin who builds) */
function incData() {
  if (state.incWb) return { ...state.incWb.rows, y: incMonth().y, m: incMonth().m, src: 'file' };
  if (state.incK && state.incK !== monthKey()) return null;
  const md = incModel(); return md ? { ...incRowsFromModel(md), src: 'page' } : null;
}
function incMailModel(stage) {
  const d = incData(), warns = [], { y, m } = incMonth();
  if (!d) warns.push(state.incK ? `Nothing to send yet: the WFM analysts have not built the incentive file for ${MONTH_LONG[m - 1]} ${y} (WFM team › Build › Build incentive file). It shows here by itself once they have; or drop the file here.` : 'Nothing to send yet. Drop the exports and the attendance files on Import, or drop the incentive workbook here.');
  else {
    if (state.incK && state.incWb && state.incWb.rows.y && ymKey(state.incWb.rows.y, state.incWb.rows.m) !== state.incK) warns.push(`The workbook is for ${MONTH_LONG[m - 1]} ${y}; the email is for that month.`);
    const sv = state.incWb && state.incWb.saved; if (sv && sv.k && !monthLocked(sv.k)) watchAttEdits(sv.k);   // the month's corrections, to compare
    const why = sv && sv.k ? attNewer(sv, sv.k) : '', built = sv ? `${fmtWhen(sv.at)}${sv.by ? ` by ${sv.by}` : ''}` : '', ask = 'Ask the WFM analysts to build it again (WFM team › Build › Build incentive file); the newer file shows here by itself.';
    if (why === 'changed') warns.push(`The month's corrections changed after this incentive file was built (${built}). ${ask}`);
    if (why === 'old') warns.push(`This incentive file (built ${built}) was made by an earlier Cadence and may not have every correction of the month. ${ask}`);
    if (!d.att.length) warns.push('The Attendance Report is empty. Drop the supervisors\' attendance files on Import.');
    if (d.src === 'page' && state.attRes && state.attRes.clashes.some(c => c.chosen === undefined)) warns.push(`${plural(state.attRes.clashes.filter(c => c.chosen === undefined).length, 'attendance decision')} still open. Open the notifications to choose.`);
  }
  let changes = null, snap = null;
  if (stage === 'final' && d) { snap = snapOf('inc'); if (snap) changes = incDiff(snap.data, d); else warns.push('No review version saved for this month, so the changes since the review cannot be listed. Copy or download the review email first, or drop the file that was sent for review.'); }
  const att = state.incWb ? { name: state.incWb.name, size: state.incWb.size } : { name: WriterInc.fileName(y, m), size: null };
  return { kind: 'inc', stage, y, m, d, warns, changes, snap, subject: subjectFor('inc', stage), attach: att };
}
function incMailHtmlClassic(md, logoSrc, preview) {
  const P = (inner, st = '') => `<p class="MsoNormal" style="margin:0in;font-size:11.0pt;${F};${st}">${inner}</p>`, gap = P('&nbsp;');
  const im = state.incMail, label = incLabel(md.y, md.m), lines = t => String(t || '').split(/\r?\n/).map(l => esc(l) || '&nbsp;');
  let b = lines(im.greeting).map(l => P(`<span lang="EN-GB">${l}</span>`)).join('') + gap;
  if (md.stage === 'final') {
    b += P(`<span lang="EN-GB" style="color:black">Kindly find attached the final data which will be used to calculate your </span><span lang="EN-GB">incentive for<b> ${esc(label)}</b>, after the review.</span>`) + gap;
  } else {
    b += P(`<span lang="EN-GB" style="color:black">Kindly find the attached data which will be used to calculate your </span><span lang="EN-GB">incentive for<b> ${esc(label)}</b></span>`) + gap;
    b += P(`<span lang="EN-GB">Please review it and If you have any concerns, please <b><u>refer to your direct leader, the deadline is ${esc(incDeadlineText())}.</u></b></span>`) + gap;
  }
  b += P('<span lang="EN-GB">The attached include 3 tabs:</span>') + gap;
  b += `<ul style="margin-top:0in;margin-bottom:0in" type="disc">${['Adherence data .', 'AHT.', 'Attendance data.'].map(t => `<li class="MsoListParagraph" style="margin-left:0in;font-size:11.0pt;${F}"><span lang="EN-GB">${t}</span></li>`).join('')}</ul>` + gap;
  if (md.stage !== 'final') b += P('<b><u><span lang="EN-GB" style="background:yellow;mso-highlight:yellow">Make sure to send your objection to your direct leader and CC me</span></u></b>') + gap;
  b += lines(im.sign).map(l => P(`<span lang="EN-GB">${l}</span>`)).join('');
  if (logoSrc && state.mailLogo) b += gap + logoTag(logoSrc);
  return `<html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8">${preview ? '<style>body{margin:18px 20px;}</style>' : ''}</head><body lang="EN-US" style="word-wrap:break-word;background:#ffffff"><div class="WordSection1">${b}</div></body></html>`;
}
function incMailText(md) {
  const im = state.incMail, label = incLabel(md.y, md.m), out = [im.greeting, ''];
  if (md.stage === 'final') {
    out.push(`Kindly find attached the final data which will be used to calculate your incentive for ${label}, after the review.`, '');
  } else out.push(`Kindly find the attached data which will be used to calculate your incentive for ${label}`, '', `Please review it and If you have any concerns, please refer to your direct leader, the deadline is ${incDeadlineText()}.`, '');
  out.push('The attached include 3 tabs:', '', '• Adherence data .', '• AHT.', '• Attendance data.', '');
  if (md.stage !== 'final') out.push('Make sure to send your objection to your direct leader and CC me', '');
  out.push(im.sign);
  return out.join('\r\n');
}
/** .eml with an optional inline logo and an optional attachment; opens as a new draft in Outlook */
function emlFile({ to, cc, subject, text, html, attach, logo }) {
  const rnd = () => Math.random().toString(36).slice(2), mix = 'mc_' + rnd(), rel = 'mcrel_' + rnd(), alt = 'mcalt_' + rnd();
  const H = ['X-Unsent: 1'];
  if (to.length) H.push('To: ' + to.map(hdrAddr).join(',\r\n ')); if (cc.length) H.push('Cc: ' + cc.map(hdrAddr).join(',\r\n '));
  H.push('Subject: ' + hdrWord(subject), 'MIME-Version: 1.0');
  const altPart = [`Content-Type: multipart/alternative; boundary="${alt}"`, '', `--${alt}`, 'Content-Type: text/plain; charset="utf-8"', 'Content-Transfer-Encoding: base64', '', b64(enc8.encode(text)), '',
    `--${alt}`, 'Content-Type: text/html; charset="utf-8"', 'Content-Transfer-Encoding: base64', '', b64(enc8.encode(html)), '', `--${alt}--`];
  let body = altPart;
  if (logo) {
    const bin = Uint8Array.from(atob(logo.dataUrl.split(',')[1]), c => c.charCodeAt(0));
    body = [`Content-Type: multipart/related; boundary="${rel}"; type="multipart/alternative"`, '', `--${rel}`, ...altPart, '', `--${rel}`, 'Content-Type: image/png; name="logo.png"', 'Content-ID: <logo@mc>', 'Content-Disposition: inline; filename="logo.png"', 'Content-Transfer-Encoding: base64', '', b64(bin), '', `--${rel}--`];
  }
  const files = (Array.isArray(attach) ? attach : attach ? [attach] : []).filter(f => f && f.bytes);
  if (files.length) {
    const parts = files.flatMap(f => { const fn = hdrSafe(f.name).replace(/"/g, ''); return ['', `--${mix}`, `Content-Type: ${f.type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}; name="${fn}"`, `Content-Disposition: attachment; filename="${fn}"`, 'Content-Transfer-Encoding: base64', '', b64(f.bytes)]; });
    return [...H, `Content-Type: multipart/mixed; boundary="${mix}"`, '', `--${mix}`, ...body, ...parts, '', `--${mix}--`, ''].join('\r\n');
  }
  return [...H, ...body, ''].join('\r\n');
}
/** Build incentive file: always made from the month as it is now (its corrections too), never a workbook the incentive email has
    open (the one the senior manager has, or one dropped there), which would be saved again unchanged */
async function incBytes() {
  if (!state.ctx) return null;
  return xlLogo().then(lg => { state.ctx.logo = lg; return WriterInc.build(state.ctx, { model: incModel() }); });
}
async function buildInc() {
  if (!state.ctx || state.incBuilding) return;
  state.incBuilding = true; renderExport();
  try {
    const bytes = await incBytes(); const fn = WriterInc.fileName(state.y, state.m); const ok = await save(fn, new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes), locked = await repKeep(fn, u8, 'incentive'), kept = await saveToReports(fn, u8);
    if (kept === 'ok') toast(`${fn}: kept in Saved workbooks, and a plain copy in ${reportsWhere()}`); else if (kept) toast(`The copy of ${fn} in ${REPORTS_DIR} failed (${kept.replace(/^error: /, '')})`);
    if (ok || kept === 'ok' || locked === 'ok') state.incBuilt = { ver: state.ver, fn, at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), kept, locked };
    // the incentive email takes the newer file the next time it is opened (the one it has open is now the older one)
    if (locked === 'ok' && state.incWb && state.incWb.saved && state.incWb.saved.k === monthKey()) { state.incWb = null; state.mailSubjects = {}; state.mailDeadline = null; INCS.k = ''; }
  }
  catch (e) { toast('Could not build the incentive file: ' + (e && e.message ? e.message : e)); }
  finally { state.incBuilding = false; renderExport(); }
}

// ---------------------------------------------------------------- the Smart-Link attendance: FRiENDi's agents, for Smart-Link
// Smart-Link, the third party, takes the month's attendance of FRiENDi's agents (FRiENDi and FRiENDi Pay) in its own layout
// (Writer2.smartLink). The days are the shared month's, with the supervisors' corrections, else Build's while the month is not saved.
const slBrand = b => /^friendi/i.test(normBrand(b || ''));
// Smart-Link's own list of its agents (config/smartlink: { people: [{ id, name, team, dep }], from, at, by }), set from one of its files:
// with it the file holds exactly those agents, whatever their brand in the roster (the SM agents, two on Virgin), labelled as Smart-Link
// labels them; without it, FRiENDi's brands. A record from the shared folder is checked, never trusted.
const slListOk = d => { const P = d && Array.isArray(d.people) ? d.people.filter(x => x && typeof x === 'object' && typeof x.name === 'string' && x.name.trim()).slice(0, 2000).map(x => ({ id: Core.cleanId(x.id), name: normSpace(x.name), team: normSpace(x.team || ''), dep: normSpace(x.dep || '') })) : []; return P.length ? { people: P, from: String(d.from || ''), at: String(d.at || ''), by: String(d.by || '') } : null; };
/** a Smart-Link file (or any sheet with ID and Name in a heading row): its agents become Smart-Link's list */
async function slSetList(file) {
  let sheets; try { sheets = await parseRaw(file.name, await file.arrayBuffer()); } catch (e) { sheets = null; }
  const people = [];
  for (const t of sheets || []) {
    const rows = t.rows || [], h = rows.slice(0, 10).findIndex(r => (r || []).some(v => /^name$/i.test(normSpace(v))) && (r || []).some(v => /^(id|national id)$/i.test(normSpace(v)))); if (h < 0) continue;
    const H = rows[h].map(v => normSpace(v)), col = re => H.findIndex(x => re.test(x)), ni = col(/^name$/i), ii = col(/^(id|national id)$/i), ti = col(/^(team|brand)$/i), di = col(/^(dep|dept|department)$/i);
    for (const r of rows.slice(h + 1)) { const nm = normSpace(r && r[ni]); if (!nm || /^total/i.test(nm)) continue; people.push({ id: Core.cleanId(r[ii]), name: nm, team: ti >= 0 ? normSpace(r[ti]) : '', dep: di >= 0 ? normSpace(r[di]) : '' }); }
    if (people.length) break;
  }
  if (!people.length) { toast(`${file.name} has no sheet with ID and Name headings: no list taken.`); return; }
  const old = state.slList, rec = { people, from: file.name, at: new Date().toISOString(), by: whoNow() };
  state.slList = rec; if (state.db) queueWrite('config/smartlink', () => state.db.doc('config/smartlink').set(rec));
  const put = v => () => { state.slList = v; if (state.db) queueWrite('config/smartlink', () => (v ? state.db.doc('config/smartlink').set(v) : state.db.doc('config/smartlink').delete())); renderSlExport(); };
  renderSlExport(); undoable(`Smart-Link's list: ${plural(people.length, 'agent')} from ${file.name}`, { undo: put(old), redo: put(rec), keys: ['config/smartlink'] });
}
const slPicker = Object.assign(document.createElement('input'), { type: 'file', accept: '.xlsx,.xlsm,.xlsb,.csv', hidden: true, id: 'slPicker' }); document.body.appendChild(slPicker);
slPicker.addEventListener('change', () => { const f = slPicker.files[0]; slPicker.value = ''; if (f) slSetList(f); });
function slData(k) {
  const [y, m] = k.split('-').map(Number), ND = Core.daysIn(y, m), cfg = countFor(k), rows = [], L = state.slList;
  if (L) {   // Smart-Link's own list: each of its agents, by National ID or name, with the month's days (none yet: an empty row, and the card says so)
    const src = state.history[k] ? liveRows(k).map(x => ({ id: Core.cleanId(x.id), names: [x.n], brand: x.brand, team: x.team, days: daysOfRow(x, ND), tardy: x.tardy }))
      : state.model && k === monthKey() ? state.model.filter(x => x.shown).map(x => { const a = state.ctx && state.ctx.attendance ? state.ctx.attendance.get(x.p._id) : null; return { id: Core.cleanId(x.p.nid), names: [x.exp, x.p.name, x.p.sys], brand: x.p.brand, team: x.p.team, days: a ? a.days : new Array(ND).fill(null), tardyFile: a ? a.tardyFile : null }; }) : null;
    if (!src) return null;
    const byId = new Map(src.filter(x => x.id).map(x => [x.id, x])), byName = new Map(); src.forEach(x => x.names.filter(Boolean).forEach(n => byName.set(normName(n), x)));
    const nm = new Map(rosterRows().map(p => [Core.cleanId(p.nid), p]));
    for (const e of L.people) {
      const x = (e.id && byId.get(e.id)) || byName.get(normName(e.name)) || (e.id && nm.get(e.id) && [gname(nm.get(e.id)), nm.get(e.id).name].map(n => byName.get(normName(n))).find(Boolean)) || null;
      const days = x ? x.days : new Array(ND).fill(null);
      rows.push({ id: e.id || (x && x.id) || '', name: e.name, brand: e.team || normBrand(x ? x.brand : ''), team: e.dep || normSpace(x ? x.team : ''), days, tardy: x ? x.tardy : 0, tardyFile: x ? x.tardyFile : null, none: !x || !days.some(v => v != null) });
    }
    return { y, m, list: true, rows: rows.map(a => ({ ...a, tardy: typeof a.tardy === 'number' && Number.isFinite(a.tardy) ? a.tardy : Kpi.countDays(a.days, cfg).tardy || a.tardyFile || 0 })) };   // in the list's order, as Smart-Link keeps it
  }
  if (state.history[k]) {
    for (const x of liveRows(k)) { if (!slBrand(x.brand)) continue; const days = daysOfRow(x, ND); if (days.some(v => v != null)) rows.push({ id: idText(x.id), name: x.n, brand: normBrand(x.brand), team: normSpace(x.team), days, tardy: x.tardy }); }   // tardy: the month's total, also when an attendance sheet gave it as one number
  } else if (state.model && k === monthKey()) {
    const A = state.ctx && state.ctx.attendance;
    for (const x of state.model) {
      if (!x.shown || !slBrand(x.p.brand)) continue; const a = A ? A.get(x.p._id) : null;
      if (a && a.days.some(v => v != null)) rows.push({ id: idText(x.p.nid), name: x.exp, brand: normBrand(x.p.brand), team: normSpace(x.p.team), days: a.days, tardyFile: a.tardyFile });
    }
  } else return null;
  const order = x => (DEP_ORDER.indexOf(x.team) + 1 || 99);
  return { y, m, rows: rows.map(a => ({ ...a, tardy: typeof a.tardy === 'number' && Number.isFinite(a.tardy) ? a.tardy : Kpi.countDays(a.days, cfg).tardy || a.tardyFile || 0 })).sort((a, b) => order(a) - order(b) || a.name.localeCompare(b.name)) };
}
function renderSlExport() {
  const k = monthKey(), d = slData(k), n = d ? d.rows.length : 0, by = d ? d.rows.reduce((o, a) => ((o[a.brand] = (o[a.brand] || 0) + 1), o), {}) : {}, L = state.slList;
  if (!$('slName')) return;
  $('slName').textContent = Writer2.slFileName(state.y, state.m);
  const from = state.history[k] ? 'the shared month, with the supervisors\' corrections' : 'this build', none = d && d.list ? d.rows.filter(a => a.none) : [];
  $('slNote').textContent = L ? (n ? `Smart-Link's list: ${plural(n, 'agent')} (from ${L.from}${L.by ? `, set by ${L.by}` : ''}), labelled as Smart-Link labels them, with their days from ${from}.${none.length ? ` No attendance in ${ymLabel(k)} for ${plural(none.length, 'of them', 'of them')}: ${none.slice(0, 8).map(a => a.name).join(', ')}${none.length > 8 ? '…' : ''} (their rows stay, empty).` : ''}` : `Smart-Link's list is set (${plural(L.people.length, 'agent')}), but ${ymLabel(k)} has no attendance yet.`)
    : n ? `FRiENDi's agents only: ${['Friendi', 'Friendi Pay'].filter(b => by[b]).map(b => `${by[b]} ${b}`).join(' and ')}, from ${from}. Set Smart-Link's own list to take exactly its agents (some are not on FRiENDi's brands in the roster, such as the SM agents).`
    : `No FRiENDi attendance for ${ymLabel(k)} yet: it comes with the month's exports and attendance files.`;
  $('buildSl').disabled = !n || !!state.slBuilding;
  $('slListBtn').textContent = L ? 'Change Smart-Link\'s list' : 'Set Smart-Link\'s list from its file';
}
async function buildSl() {
  const k = monthKey(), d = slData(k); if (!d || !d.rows.length || state.slBuilding) return;
  state.slBuilding = true; renderSlExport();
  try {
    const bytes = await Writer2.smartLink(d), fn = Writer2.slFileName(d.y, d.m), u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    const ok = await save(fn, new Blob([u8], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const locked = await repKeep(fn, u8, 'smartlink');
    impLogAdd('read', `Built ${fn}: ${plural(d.rows.length, 'FRiENDi agent')}`);
    if (!ok && locked === 'ok') toast(`${fn}: kept in Saved workbooks`);
  } catch (e) { toast('Could not build the Smart-Link file: ' + (e && e.message ? e.message : e)); }
  finally { state.slBuilding = false; renderSlExport(); }
}

// ---------------------------------------------------------------- forms (one-to-one and final), saved per agent
const FORM_TITLE = { '1to1': 'One-to-one form', final: 'Final form' };
const todayIso = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const lsGet = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* none */ } };
const formId = (kind, pid, key) => `${kind}_${key || monthKey()}_${pid}`;
function formDefaults(kind, pid) {
  const p = (state.ctx ? state.ctx.roster : rosterRows()).find(x => x._id === pid) || state.roster.find(x => x._id === pid) || {};
  const m = state.byId.get(pid), set = state.settings, per = `${MONTH_LONG[state.m - 1]} ${state.y}`;
  const results = [], details = [];
  const K = state.kpi.get(pid);
  if (K) {   // only the scorecard KPIs, in the card's order
    for (const x of K.res.rows) results.push({ on: true, metric: x.k.name, target: Kpi.target(x.k), result: Kpi.fmtVal(x.k, Kpi.rankedVal(x)), status: x.r == null ? 'No value' : `Ranking ${x.r} of 5` });
    results.push({ on: false, metric: 'Final % (scorecard)', target: '', result: pct1(K.res.finalPct), status: K.res.finalRank == null ? '' : `Ranking ${K.res.finalRank.toFixed(2)}` });
  } else if (m) {   // no scorecard for this team: the Genesys KPIs
    if (m.avg != null) results.push({ on: true, metric: 'Adherence', target: pct(set.target), result: pct(m.avg), status: m.avg < set.target ? 'Below target' : 'On target' });
    if (m.aht != null) results.push({ on: true, metric: 'AHT', target: '', result: mss(m.aht), status: '' });
  }
  const FPA = m ? fpAdh(m.p, state.y, state.m) : null;
  if (FPA) { if (FPA.low.length) details.push(`Days under ${pct(set.target, 0)} adherence (fingerprint report, first punch to last against 8 hours): ${FPA.low.map(([d, v]) => `${d} ${MON[state.m - 1]} (${pct(v)})`).join(', ')}.`); }
  else if (m && m.adh) {
    const under = m.adh.map((v, i) => [i + 1, v]).filter(([, v]) => v != null && v < set.target);
    if (under.length) details.push(`Days under ${pct(set.target, 0)} adherence: ${under.map(([d, v]) => `${d} ${MON[state.m - 1]} (${pct(v)})`).join(', ')}.`);
  }
  const exp = normSpace(normSpace(p.sys) ? p.sys : p.name);
  const base = {
    kind, pid, y: state.y, m: state.m, period: per, supervisor: lsGet('mc-sup'), date: todayIso(),
    agent: { name: exp, id: Core.cleanId(p.nid) || normSpace(p.nid), team: p.team || '', teamName: DEP_NAMES[p.team] || '', brand: p.brand || '' },
    ref: `${kind === 'final' ? 'FIN' : '1TO1'}-${monthKey()}-${Core.cleanId(p.nid) || String(pid).slice(-6)}`,
    topics: { kpi: true, adh: true }, results, details, discussion: '', rootCause: '', agentComments: '', actions: [{}, {}, {}], reviewDate: '',
    heldOn: '', oneRef: '', findings: '', outcome: '', actionPlan: '', consequence: 'If the expected improvement is not reached by the review date, further action may be taken in line with company policy.',
    manager: set.manager, managerTitle: set.managerTitle,
  };
  if (kind === 'final') {
    const one = state.forms.find(f => f.id === formId('1to1', pid));
    if (one) Object.assign(base, { heldOn: one.date, oneRef: one.ref, supervisor: one.supervisor || base.supervisor, results: one.results, details: one.details, agentComments: one.agentComments || '',
      actionPlan: (one.actions || []).filter(a => a && a.action).map(a => `${a.action}${a.owner ? ` (${a.owner}` : ''}${a.due ? `${a.owner ? ', ' : ' ('}by ${Forms.fmtDate(a.due)}` : ''}${a.owner || a.due ? ')' : ''}`).join('\n'), reviewDate: one.reviewDate || '' });
    base.findings = base.results.filter(r => r.on !== false && r.metric).map(r => `${r.metric}: ${r.result}${r.target ? ` (target ${r.target})` : ''}`).join('. ') + (base.results.length ? '.' : '');
  }
  return oneStartWritten(base);   // Edition 2.0: a one-to-one starts written
}
function openForm(kind, pid, key) {
  const out = lineWhy(pid); if (out) { toast(`${out} Their own supervisor, or a manager above them, sees to their forms.`); return; }   // the reporting line (portal.js)
  key = key || formMonthKey();   // a workspace month, or the month being built
  const id = formId(kind, pid, key), saved = formLookup(id);
  state.form = saved ? withReply(clone(saved)) : key === monthKey() && state.ctx && canBuild() && state.ws === 'build' ? formDefaults(kind, pid) : formDefaultsHist(kind, pid, key);
  state.form.id = id;
  renderForm(); openDrawer('dForm');
}
/** who fills in and changes forms: supervisors, the senior manager and the admin (everyone else reads them); with a person, a
    supervisor's or a manager's only for someone in their reporting line (the decision of 16 December 2026, portal.js) */
const canEditForms = pid => (['spv', 'senior', 'admin'].includes(roleNow()) || !Auth.user()) && (pid == null || inMyLine(pid));
function renderForm() {
  const f = state.form; if (!f) return;
  try { fuAttach(f); } catch (e) { console.error('[MC] fuAttach:', e); }   // last month's one-to-one: its actions and KPIs come back here
  $('h-form').textContent = `${FORM_TITLE[f.kind]} – ${f.agent.name}`;
  $('formSub').textContent = `${f.period} · ${f.agent.team}${f.agent.brand ? ' · ' + f.agent.brand : ''}`;
  const inp = (k, v, attrs = '') => `<input data-ff="${k}" value="${esc(v ?? '')}" ${attrs}>`;
  const ta = (k, v, rows = 3, ph = '') => `<textarea data-ff="${k}" rows="${rows}" placeholder="${esc(ph)}">${esc(v ?? '')}</textarea>`;
  const fld = (label, html, hint) => `<div class="field"><span class="lbl">${label}</span>${html}${hint ? `<small>${hint}</small>` : ''}</div>`;
  const resRows = f.results.map((r, i) => `<tr><td class="chk"><input type="checkbox" data-fr="${i}" data-k="on" ${r.on !== false ? 'checked' : ''} aria-label="Include ${esc(r.metric || 'row')}"></td>${['metric', 'target', 'result', 'status'].map(k => `<td><input class="cell" data-fr="${i}" data-k="${k}" value="${esc(r[k] || '')}" aria-label="${k}"></td>`).join('')}</tr>`).join('');
  const odd = [f.agent.name, f.supervisor].some(x => Forms.hasOdd(x));
  const fl = formLocked(f), ro = fl || !canEditForms(f.pid), stat = f.status || 'held';
  const sg = sigOf(f.id), ss = sg ? sigState(f) : 'none';
  // an agent with an account fills in their part on their own page; what they sent shows here, marked, and cannot be changed
  const acct = agentHasAccount(f.pid), first = esc(firstName(f.agent.name) || 'The agent'), rp = replyOf(f.id), by = new Set(f.byAgent || []);
  const tag = `<span class="fromag">from ${first}</span>`;
  const agentBox = (label, k, date) => fld(`${label} ${tag}`, `<div class="rbox ro" dir="auto">${f[k] ? (date ? esc(Forms.fmtDate(f[k])) : esc(f[k]).replace(/\n/g, '<br>')) : '<i class="subtle">–</i>'}</div>`);
  const ph = acct ? `Leave it empty: ${firstName(f.agent.name) || 'the agent'} writes it on their own page` : 'Leave empty for the agent to write by hand';
  let h = (sg ? `<div class="banner ${ss === 'signed' ? 'info' : ''}">${ss === 'signed' ? `<b>Signed by ${esc(f.agent.name)}</b> in the tool, ${esc(fmtWhen(sg.at))}.${sg.comment ? ` Their comment: “${esc(sg.comment)}”` : ''} The PDF carries the signature.` : `<b>${esc(f.agent.name)} signed an earlier version</b> on ${esc(fmtWhen(sg.at))}. After a change they are asked to sign again.`}</div>` : '');
  if (acct && ss !== 'signed') h += f.verdict && !replyNew(f) ? `<div class="banner info"><b>Final sent to ${first}</b> ${esc(fmtWhen(f.verdict.at))}: ${f.verdict.d === 'rejected' ? 'rejected' : 'accepted'}. ${first} reads it and signs it on their own page.</div>`
    : rp || f.replyAt ? `<div class="banner info"><b>${first} sent their part</b> ${esc(fmtWhen((rp && rp.at) || f.replyAt))}. Their answers are marked “from ${first}”. Accept or reject them with your final comment at the end of the form, then send the final: ${first} signs after that.</div>`
      : `<div class="banner"><b>${first} fills in their part</b> on their own page (${f.kind === 'final' ? 'their explanation' : 'what was discussed, the root cause, their comments, the actions and the next review date'}) and sends it to you. Leave those places empty for them; you send the final after reading it.</div>`;
  h += (fl ? `<div class="banner lockban"><b>Final.</b> ${esc(fl)} Only the senior manager can change it now; you can still download the PDF.</div>` : !canEditForms(f.pid) ? `<div class="banner lockban"><b>Read only.</b> ${lineWhy(f.pid) ? esc(lineWhy(f.pid)) + ' Their own supervisor fills in their forms' : 'The supervisor fills in the one-to-one'}; you can download the PDF.</div>` : '') + (ro ? '<fieldset class="formlock" disabled>' : '')
    + `<div class="grid2 tight">${fld('Status', `<div class="seg wrap" role="radiogroup" aria-label="Status">${FORM_STATUS.map(([k, l]) => `<button type="button" role="radio" aria-checked="${stat === k}" aria-pressed="${stat === k}" data-fstatus="${k}">${esc(l)}</button>`).join('')}</div>`)}${fld('Arranged for', inp('plannedAt', f.plannedAt, 'type="date"'), 'The day the one-to-one is planned')}</div>`
    + `<div class="grid2 tight">${fld('Supervisor', inp('supervisor', f.supervisor, 'placeholder="Your name" autocomplete="name"'))}${fld(f.kind === 'final' ? 'Date of this form' : 'Date of the one-to-one', inp('date', f.date, 'type="date"'))}</div>`;
  if (odd) h += '<div class="banner">A name has letters the PDF font cannot show (for example Arabic). Type it in English letters here.</div>';
  if (f.kind === 'final') h += `<div class="grid2 tight">${fld('One-to-one held on', inp('heldOn', f.heldOn, 'type="date"'))}${fld('One-to-one reference', inp('oneRef', f.oneRef))}</div>`;
  else h += fld('Topics', `<div class="chips">${Forms.TOPICS.map(([k, l]) => `<label class="chip"><input type="checkbox" data-ftopic="${k}" ${f.topics[k] ? 'checked' : ''}>${esc(l)}</label>`).join('')}</div>`);
  h += `<section class="sec"><h3>Results for ${esc(f.period)}</h3><div class="tablewrap formtab"><table><thead><tr><th class="chk"><span class="sr">Include</span></th><th>Metric</th><th>Target</th><th>Result</th><th>Status</th></tr></thead><tbody>${resRows}</tbody></table></div>
    <button class="linkbtn" data-fadd>Add a row</button> · <button class="linkbtn" data-freset title="Replace the rows with this month's scorecard KPIs">Refresh from the KPI results</button>${f.details && f.details.length ? `<p class="hint">${esc(f.details.join(' '))}</p>` : ''}</section>`;
  if (f.kind === 'final') {
    h += fld('Summary of findings', ta('findings', f.findings, 4));
    h += by.has('agentComments') ? agentBox("Agent's explanation", 'agentComments') : fld("Agent's explanation", ta('agentComments', f.agentComments, 3, ph));
    h += fld('Outcome', `<div class="seg wrap" role="radiogroup" aria-label="Outcome">${Forms.OUTCOMES.map(([k, l]) => `<button role="radio" aria-checked="${f.outcome === k}" aria-pressed="${f.outcome === k}" data-fout="${k}">${esc(l)}</button>`).join('')}</div>`, 'Chosen by the supervisor.');
    h += fld('Action plan', ta('actionPlan', f.actionPlan, 3));
    h += `<div class="grid2 tight">${fld('Review date', inp('reviewDate', f.reviewDate, `type="date"${revAutoAttr(f)}`))}<div></div></div>`;
    h += fld('Note under the outcome', ta('consequence', f.consequence, 2));
    h += `<div class="grid2 tight">${fld('Manager signing', inp('manager', f.manager, 'placeholder="Name (the title alone when empty)"'))}${fld('Manager title', inp('managerTitle', f.managerTitle))}</div>`;
  } else {
    h += safeHtml(fuFormHtml, f);
    h += by.has('discussion') ? agentBox('What was discussed', 'discussion') : fld('What was discussed', ta('discussion', f.discussion, 4, acct ? ph : ''));
    h += by.has('rootCause') ? agentBox('Root cause', 'rootCause') : fld('Root cause', ta('rootCause', f.rootCause, 2, acct ? ph : ''));
    h += by.has('agentComments') ? agentBox("Agent's comments", 'agentComments') : fld("Agent's comments", ta('agentComments', f.agentComments, 2, ph));
    const ag = new Set(f.agentRows || []);
    h += `<section class="sec"><h3>Agreed actions</h3><div class="tablewrap formtab"><table><thead><tr><th>Action</th><th>Owner</th><th>Due date</th></tr></thead><tbody>${f.actions.map((a, i) => ag.has(i)
      ? `<tr class="fromagrow"><td dir="auto">${esc(a.action || '')} ${tag}</td><td>${esc(a.owner || '')}</td><td>${esc(Forms.fmtDate(a.due) || '')}</td></tr>`
      : `<tr><td><input class="cell" data-fa="${i}" data-k="action" value="${esc(a.action || '')}" aria-label="Action ${i + 1}"></td><td><input class="cell" data-fa="${i}" data-k="owner" value="${esc(a.owner || '')}" aria-label="Owner ${i + 1}"></td><td><input class="cell" type="date" data-fa="${i}" data-k="due" value="${esc(a.due || '')}" aria-label="Due date ${i + 1}"></td></tr>`).join('')}</tbody></table></div>${acct && !ag.size ? `<p class="hint">${first} can add their own actions on their page.</p>` : ''}</section>`;
    h += `<div class="grid2 tight">${by.has('reviewDate') ? agentBox('Next review date', 'reviewDate', true) : fld('Next review date', inp('reviewDate', f.reviewDate, `type="date"${revAutoAttr(f)}`))}<div></div></div>`;
  }
  // the final: accepted or rejected, with a comment, sent back to the agent, who then signs
  if (acct) {
    if (!f.verdict && !f.vd && !normSpace(f.vc || '') && (rp || f.replyAt)) { f.vd = 'accepted'; f.vc = 'Accepted'; }   // Edition 2.0 (4.5): the final starts as Accepted, its comment editable
    const vd = f.vd || (f.verdict && f.verdict.d) || '', vc = f.vc != null ? f.vc : f.verdict ? f.verdict.comment || '' : '';
    h += `<section class="sec verdict"><h3>Your final</h3><p class="hint">${rp || f.replyAt ? `Read ${first}'s part, then accept or reject it with your final comment and send it back.` : `When ${first} sends their part, accept or reject it with your final comment and send it back (you can also send it without their part).`} ${first} signs the form after that.</p>
      ${fld('Decision', `<div class="seg wrap" role="radiogroup" aria-label="Decision">${[['accepted', 'Accepted'], ['rejected', 'Rejected']].map(([k, l]) => `<button type="button" role="radio" aria-checked="${vd === k}" aria-pressed="${vd === k}" data-fvd="${k}">${l}</button>`).join('')}</div>`)}
      ${fld('Final comment', `<textarea data-ff="vc" rows="3" placeholder="What you decided, and why">${esc(vc)}</textarea>`)}
      <div class="formbtns"><button type="button" class="btn primary" data-fsendfinal>${f.verdict ? 'Send the final again' : `Send the final to ${first}`}</button>${f.verdict ? `<span class="hint">Sent ${esc(fmtWhen(f.verdict.at))}${f.verdict.byName ? ' by ' + esc(f.verdict.byName) : ''}${replyNew(f) ? `; ${first} sent their part again since` : ''}.</span>` : ''}</div></section>`;
  }
  h += `<p class="hint">${state.logo ? 'Your logo is at the top of the PDF.' : 'Add your logo in Settings to show it at the top of the PDF.'} Saved forms are listed on the person's page${f.savedByName ? ` · last saved by ${esc(f.savedByName)}${f.savedAt ? ', ' + esc(fmtWhen(f.savedAt)) : ''}` : ''}.</p>`;
  if (ro) h += '</fieldset>';
  $('formBody').innerHTML = h;
  $('formSave').hidden = ro;
  $('formSwitch').hidden = !canEditForms(f.pid);
}
function readFormInputs() {
  const f = state.form; if (!f) return;
  $('formBody').querySelectorAll('[data-ff]').forEach(el => { f[el.dataset.ff] = el.value; });
  $('formBody').querySelectorAll('[data-fr]').forEach(el => { const r = f.results[+el.dataset.fr]; if (r) r[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value; });
  $('formBody').querySelectorAll('[data-fa]').forEach(el => { const a = f.actions[+el.dataset.fa]; if (a) a[el.dataset.k] = el.value; });
  $('formBody').querySelectorAll('[data-ftopic]').forEach(el => { f.topics[el.dataset.ftopic] = el.checked; });
  $('formBody').querySelectorAll('[data-fu]').forEach(el => { const a = f.followup && f.followup.actions[+el.dataset.fu]; if (a) a.status = el.value; });
  if (normSpace(f.supervisor)) lsSet('mc-sup', normSpace(f.supervisor));
}
function saveForm(quiet, o = {}) {
  if (!state.form) return;
  const fl = formLocked(state.form); if (fl) { if (!quiet) toast(`${fl} Only the senior manager can change it.`); return; }
  if (!canEditForms(state.form.pid)) { const out = lineWhy(state.form.pid); if (out) lineRefused(out, 'forms/' + state.form.id); return; }
  readFormInputs(); const f = clone(state.form); f.savedAt = new Date().toISOString();
  const u = Auth.user && Auth.user(); f.savedBy = u ? u.id || '' : ''; f.savedByName = whoNow(); if (!f.owner) f.owner = f.savedBy; if (!f.status) f.status = 'held';
  const prev = state.forms.find(x => x.id === f.id) || null, bare = x => { const { savedAt, savedBy, savedByName, ...r } = x || {}; return r; };
  state.forms = state.forms.filter(x => x.id !== f.id).concat(f);
  if (state.db) queueWrite('forms/' + f.id, () => state.db.doc('forms/' + f.id).set(f));
  if (!o.nohist && (!prev || uhCanon(bare(prev)) !== uhCanon(bare(f)))) {
    const was = prev ? clone(prev) : null, now = clone(f);
    uhRecord({ label: `${FORM_TITLE[f.kind]} of ${f.agent.name} saved`, keys: ['forms/' + f.id], month: fkey(f), finalOk: true, can: () => canEditForms(f.pid) && !formLocked(now), undo: () => formPut(f.id, was), redo: () => formPut(f.id, now) });
  }
  saveFinalFormCopy(f);
  if (state.db && agentHasAccount(f.pid)) publishAgent(f.pid, fkey(f), { quiet: true });
  if (!quiet) toast(state.db ? (sigOf(f.id) && sigState(f) === 'changed' ? 'Form saved. The agent had signed the earlier version: they are asked to sign again.' : agentHasAccount(f.pid) && !f.verdict ? `Form saved. ${firstName(f.agent.name)} sees it on their page; send the final (end of the form) once you have read their part.` : 'Form saved') : 'Form kept until you close the page');
  if (!$('dPerson').hidden) renderPerson();
  if (state.ws !== 'build') renderWs();
}
/** a saved form as it was (or none: it had not been saved) or as it was saved, put back by Undo and Redo; the agent's page follows */
function formPut(id, v) {
  const cur = state.forms.find(x => x.id === id) || null;
  state.forms = state.forms.filter(x => x.id !== id).concat(v ? [clone(v)] : []);
  if (state.db) queueWrite('forms/' + id, () => (v ? state.db.doc('forms/' + id).set(clone(v)) : state.db.doc('forms/' + id).delete()));
  const g = v || cur; if (g && state.db && agentHasAccount(g.pid)) publishAgent(g.pid, fkey(g), { quiet: true });
  if (v && state.form && state.form.id === id && openId === 'dForm') { state.form = withReply(clone(v)); renderForm(); }
  if (!$('dPerson').hidden) renderPerson();
  if (state.ws !== 'build') renderWs();
}
/** the supervisor's final: accepted or rejected, with a comment, back to the agent, who can sign it now */
function sendFinal(btn) {
  if (!state.form) return;
  const fl = formLocked(state.form); if (fl) { toast(`${fl} Only the senior manager can change it.`); return; }
  if (!canEditForms(state.form.pid)) { const out = lineWhy(state.form.pid); if (out) lineRefused(out, 'forms/' + state.form.id); return; }
  readFormInputs();
  const f = state.form, first = firstName(f.agent.name) || 'The agent';
  const d = f.vd || (f.verdict && f.verdict.d) || '', c = normSpace(f.vc != null ? f.vc : f.verdict ? f.verdict.comment : '');
  if (!d) { toast('Choose Accepted or Rejected first.'); const b = $('formBody').querySelector('[data-fvd]'); if (b) b.focus(); return; }
  if (c.length < 3) { toast('Write your final comment.'); const t = $('formBody').querySelector('[data-ff="vc"]'); if (t) t.focus(); return; }
  if (Forms.hasOdd(c)) { toast('Write the comment in English letters: the PDF form cannot show these.'); return; }
  if (!replyOf(f.id) && !f.replyAt && !f.verdict && btn && !btn.dataset.confirm) { btn.dataset.confirm = '1'; btn.textContent = `${first} has not sent their part: click again to send anyway`; setTimeout(() => { if (btn.isConnected) { delete btn.dataset.confirm; btn.textContent = `Send the final to ${first}`; } }, 5000); return; }
  f.verdict = { d, comment: c, at: new Date().toISOString(), by: (Auth.user() || {}).id || '', byName: whoNow() };
  if (f.status === 'planned' || !f.status) { f.status = 'held'; f.date = todayIso(); }
  saveForm(true, { nohist: true }); delete state.form.vd; delete state.form.vc;
  uhClose(['forms/' + f.id]);   // the final is the agent's now: an earlier save or arrangement undone would take it back
  // Edition 2.0 (4.5): the last final of the team offers Finish my team (the senior manager sees it on the Month page)
  const me = Auth.user() || {}, k0 = fkey(f), last = roleNow() === 'spv' && me.pid && !state.spvDone[`${k0}_${me.pid}`] && !monthLocked(k0) ? teamReady(me.pid, k0) : null;
  if (last && last.n && !last.left.length) toast(`Final sent to ${first}. Every one-to-one of your team is done: finish your team now?`, { label: 'Finish my team', fn: () => finishTeam(k0) }, 12000);
  else toast(`Final sent to ${first} (${d}). ${first} reads it and signs it on their own page.`);
  renderForm();
}
async function formPdf(f) {
  const g = sigForPdf(f);
  const data = { ...f, results: (f.results || []).filter(r => r.on !== false), logo: await logoPixels(), agentSig: g ? await sigPixels(g) : null };
  return f.kind === 'final' ? Forms.finalForm(data) : Forms.oneToOne(data);
}
const formFile = f => `${f.kind === 'final' ? 'Final form' : 'One-to-one'} - ${normSpace(f.agent.name).replace(/[\\/:*?"<>|]/g, '')} - ${MON[f.m - 1]} ${f.y}.pdf`;
async function downloadForm(f) {
  try { const bytes = await formPdf(f); await save(formFile(f), new Blob([bytes], { type: 'application/pdf' })); }
  catch (e) { toast('Could not make the PDF: ' + (e && e.message ? e.message : e)); }
}
function formsListHtml(pid) {
  const L = state.forms.filter(f => f.pid === pid).sort((a, b) => String(b.savedAt).localeCompare(String(a.savedAt))), mk = formMonthKey(), lk = monthLocked(mk) && !isSenior();
  return `<section class="sec"><h3>Forms</h3>${lk ? `<p class="hint">${esc(ymLabel(mk))} is final, so its forms are read-only.</p>` : ''}${canEditForms(pid) ? `<div class="formbtns"><button class="btn sm" data-newform="1to1">One-to-one form · ${esc(MON[+mk.slice(5) - 1])}</button><button class="btn sm" data-newform="final">Final form · ${esc(MON[+mk.slice(5) - 1])}</button></div>` : ''}
    ${L.length ? `<ul class="ilist">${L.map(f => `<li><span class="nm">${esc(FORM_TITLE[f.kind])} · ${esc(MON[f.m - 1])} ${f.y}</span><span class="sg">${formStatusChip(f)} ${sigChip(f)} ${f.kind === 'final' && f.outcome ? esc((Forms.OUTCOMES.find(o => o[0] === f.outcome) || [, ''])[1]) + ' · ' : ''}${f.savedAt ? 'saved ' + esc(fmtWhen(f.savedAt)) : f.plannedAt ? 'arranged for ' + esc(Forms.fmtDate(f.plannedAt)) : ''}${f.savedByName ? ' by ' + esc(f.savedByName) : ''}</span><span class="sp"></span><span class="acts"><button class="btn sm ghost" data-openform="${esc(f.id)}">Open</button><button class="btn sm" data-pdfform="${esc(f.id)}">PDF</button></span></li>`).join('')}</ul>` : '<p class="subtle" style="margin:6px 0 0">No forms for this person yet.</p>'}</section>`;
}
const HOLIDAY_RE = /national day|founding day|eid|holiday/i;
/** scheduled days against days attended, as the incentive counts them with the month's rules (Attend and late days, and every day
    whose code the rules count as scheduled); why = the scheduled days not attended */
function attSA(days) {
  const c = Kpi.countDays(days, countFor(monthKey())), why = Object.entries(c.byCode).filter(([, n]) => n).map(([code, n]) => `${n} ${code === 'Absent' ? 'absent' : code}`);
  return { sched: c.sched, actual: c.attended, why: why.join(' · ') };
}
function attStripHtml(pid) {
  const a = attOf(pid); if (!state.attFiles.length) return '';
  if (!a) return '<section class="sec"><h3>Attendance</h3><p class="subtle">Not found in the attendance files.</p></section>';
  const ND = Core.daysIn(state.y, state.m), cnt = Att.counts(a.days, a.tardyFile);
  const cls = v => (v == null ? 'na' : typeof v === 'number' ? 'td' : { Attend: 'at', OFF: 'off', AL: 'al', SL: 'sl', Absent: 'ab' }[v] || 'ot');
  const short = v => (v == null ? '' : typeof v === 'number' ? String(v) : { Attend: '✓', Absent: 'Abs', 'National Day': 'ND', 'Founding Day': 'FD', 'Compassionate Leave': 'CL', Unpaid: 'UPL', Paternity: 'PL', Marriage: 'MRL' }[v] || String(v).slice(0, 4));
  const sa = attSA(a.days);
  return `<section class="sec"><h3>Attendance</h3><div class="minis"><div title="As the incentive counts them: Attend and late days, and the leaves and absences the month's rules count as scheduled."><b>${sa.sched} / ${sa.actual}</b><span>Scheduled / Actual days${sa.sched > sa.actual && sa.why ? ` · ${esc(sa.why)}` : ''}</span></div><div><b>${cnt.tardyMin}</b><span>Tardy (min)${a.tardyFile ? ' – from the Tardy column' : ''}</span></div><div><b>${cnt.absent}</b><span>Absent</span></div><div><b>${cnt.al + cnt.sl}</b><span>AL + SL</span></div></div>
    <div class="astrip">${Array.from({ length: ND }, (_, i) => { const v = a.days[i]; return `<div class="${cls(v)}" title="${Core.weekday(state.y, state.m, i + 1)} ${i + 1} ${MON[state.m - 1]}: ${esc(v == null ? 'blank' : typeof v === 'number' ? v + ' min late' : v)}"><small>${i + 1}</small><b>${esc(short(v))}</b></div>`; }).join('')}</div>
    <p class="hint">From ${esc(a.srcs.join('; '))}</p></section>`;
}

// ---------------------------------------------------------------- emails: deduction and incentive, for review and final
const MAIL_DEFAULTS = {
  to: '',
  cc: '',
  greeting: 'Hello, Team.',
  intro: 'Please review the data below and notify me if there are any changes.',
  introFinal: 'Please find below the final data after the review.',
  sign: 'Best Regards,',
  absScope: 'brands', zeros: false, attach: true, classic: false,   // classic: the plain email of before instead of the card look
};
state.mail = clone(MAIL_DEFAULTS);
state.incMail = clone(INC_DEFAULTS);
const ordinal = d => d + (d % 100 >= 11 && d % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10] || 'th');
const idText = v => { if (v == null || v === '') return 'NA'; if (typeof v === 'number') return String(Math.round(v)); const id = Core.cleanId(v); return id && String(v).replace(/\D/g, '') === id ? id : (normSpace(v) || 'NA'); };
const mailShared = () => state.mailSrc === 'shared';
function mailMonth() { if (mailShared()) { const k = dedMonthNow() || monthKey(); return { y: +k.slice(0, 4), m: +k.slice(5) }; } const r = state.wb && state.wb.report; return r ? { y: r.y, m: r.m } : { y: state.y, m: state.m }; }
function mailDeadlineIso() {
  if (state.mailDeadline) return state.mailDeadline;
  if (state.mailKind !== 'inc') { const { y, m } = mailMonth(); return calDue(dedPeriod(y, m).closeK, 'deduction'); }   // the deduction email's day on the month-close calendar
  const { y, m } = incMonth(); const ny = m === 12 ? y + 1 : y, nm = m === 12 ? 1 : m + 1;
  return `${ny}-${String(nm).padStart(2, '0')}-10`;
}
const mailCfg = () => (state.mailKind === 'inc' ? state.incMail : state.mail);
const doneKey = () => `${state.mailKind}-${state.mailStage}`;
function absScopeOk(row) {
  const s = state.settings, sc = state.mail.absScope;
  if (sc === 'all') return true;
  if (!s.dedBrands.includes(row.brand)) return false;
  return sc === 'scope' ? s.dedTeams.includes(row.team) : true;
}
/* Read a workbook made by this tool (cached values, so Excel's last save counts). */
function readReport(sheets) {
  const by = n => sheets.find(s => normName(s.name) === normName(n));
  const DE = by('Deduction'), AT = by('Attendance'), CA = by('Calc'), RO = by('Roster');
  if (!DE || !AT || !CA || !RO) return { error: 'This is not a monthly report made by this tool. It needs the Deduction, Attendance and Roster sheets.' };
  const dayCols = []; (AT.rows[4] || []).forEach((v, i) => { if (v instanceof Date) dayCols.push([i, v.getUTCDate()]); });
  const d0 = (AT.rows[4] || []).find(v => v instanceof Date);
  if (!d0) return { error: 'The Attendance sheet has no dates in row 5.' };
  const y = d0.getUTCFullYear(), m = d0.getUTCMonth() + 1;
  const keyCol = (AT.rows[3] || []).findIndex(v => normName(v) === 'key');
  const calc = new Map();
  CA.rows.forEach((r, i) => { if (i < 4 || r[0] == null || r[0] === '') return; calc.set(String(r[0]).toLowerCase(), { exp: normSpace(r[1]), status: normSpace(r[7]), shown: r[8], row: i }); });
  const totCol = (DE.rows[3] || []).findIndex(v => /^total \(min\)$/i.test(normSpace(v)));
  if (totCol < 0) return { error: 'The Deduction sheet has no "Total (min)" column.' };
  const ND = Core.daysIn(y, m), dedCols = []; (DE.rows[3] || []).forEach((v, i) => { if (v instanceof Date && v.getUTCMonth() + 1 === m) dedCols.push([i, v.getUTCDate()]); });
  const mins = (r, o) => { const out = new Array(ND).fill(null); for (const [ci, d] of dedCols) { const v = r[ci + o]; if (typeof v === 'number') out[d - 1] = v; } return out; };
  const ded = [];
  DE.rows.forEach((r, i) => {
    if (i < 5) return; const nm = normSpace(r[1]); if (!nm) return;
    ded.push({ id: idText(r[0]), name: nm.replace(/^[⛔⚠]️?\s*/, ''), brand: normSpace(r[2]), team: normSpace(r[3]), total: typeof r[totCol] === 'number' ? Math.round(r[totCol]) : 0, inactive: nm.startsWith('⛔'),
      sched: dedCols.length ? mins(r, 0) : null, act: dedCols.length ? mins(r, 1) : null });
  });
  const att = [];
  AT.rows.forEach((r, i) => {
    if (i < 5 || (!normSpace(r[0]) && !normSpace(r[1]) && typeof r[0] !== 'number')) return;
    const c = keyCol >= 0 ? calc.get(String(r[keyCol] ?? '').toLowerCase()) : null, ro = c ? (RO.rows[c.row] || []) : null;
    att.push({
      id: idText(r[0]), name: c && c.exp ? c.exp : normSpace(r[1]), brand: ro ? normSpace(ro[2]) : normSpace(r[3]), team: ro ? normSpace(ro[3]) : normSpace(r[2]),
      onRoster: !!c, shown: c ? c.shown !== 0 : true,
      days: dayCols.filter(([ci]) => normName(r[ci]) === 'absent').map(([, d]) => d),
      filled: dayCols.some(([ci]) => r[ci] != null && normSpace(r[ci]) !== ''),
      vals: (() => { const out = new Array(ND).fill(null); for (const [ci, d] of dayCols) out[d - 1] = Att.normCode(r[ci]).v; return out; })(),
    });
  });
  return { y, m, ded, att, filled: att.filter(a => a.filled).length };
}
async function readDropped(file) {
  if (!/\.(xlsx|xlsm)$/i.test(file.name)) { toast('Drop an .xlsx workbook.'); return null; }
  const buf = await file.arrayBuffer(), sheets = await parse(file.name, buf, true);
  const rep = readReport(sheets);
  if (!rep.error) return { kind: 'ded', name: file.name, size: file.size, bytes: new Uint8Array(buf), report: rep };
  const inc = readIncentive(sheets);
  if (!inc.error) return { kind: 'inc', name: file.name, size: file.size, bytes: new Uint8Array(buf), rows: inc };
  toast(inc.error && /Monthly Deduction/.test(inc.error) ? `${inc.error} Compare it on Results › Reconcile with the old Excel.` : 'This is neither the monthly report nor the incentive data workbook.', { label: 'What is it?', fn: () => recogFiles([file], 'email') }); return null;
}
/** a workbook dropped for the other email: the incentive file is the senior manager's to send, the monthly report the WFM team's */
function wrongMailFile(kind) {
  if (kind === state.mailKind) return false;
  toast(kind === 'inc' ? 'This is the incentive data workbook: the senior manager sends it to the champions, on Supervisors › Incentive email.' : 'This is the monthly report: its deduction email is on WFM team › Emails › Deduction and absences.');
  return true;
}
async function loadWorkbook(file) {
  if (!file) return;
  state.wbBusy = true; renderEmail();
  try {
    const w = await readDropped(file); if (!w || wrongMailFile(w.kind)) return;
    if (w.kind === 'ded') state.wb = { name: w.name, size: w.size, bytes: w.bytes, report: w.report, at: new Date() };
    else state.incWb = { name: w.name, size: w.size, bytes: w.bytes, rows: w.rows };
    state.mailSubjects = {}; state.mailDone = {};
    toast(`Read ${file.name} (${w.kind === 'inc' ? 'incentive data' : 'monthly report'})`);
  } catch (e) { toast(`Could not read ${file.name}. Save it as .xlsx in Excel and try again.`); }
  finally { state.wbBusy = false; render(); }
}
async function loadRevFile(file) {
  if (!file) return;
  try {
    const w = await readDropped(file); if (!w || wrongMailFile(w.kind)) return;
    const data = w.kind === 'inc' ? w.rows : { ded: w.report.ded.map(x => ({ id: x.id, name: x.name, total: x.total })), abs: w.report.att.filter(a => a.shown && a.days.length).map(a => ({ id: a.id, name: a.name, days: a.days })) };
    state.revWb[w.kind] = { name: w.name, data };
    toast(`Comparing with ${file.name}`); renderEmail();
  } catch (e) { toast(`Could not read ${file.name}.`); }
}
/** absences per person from the attendance files (when there is no dropped workbook) */
function pageAbsences() {
  if (!state.attRes || !state.model) return null;
  const rows = [];
  for (const m of state.model) {
    if (!m.shown) continue; const a = attOf(m.p._id); if (!a) continue;
    const days = a.days.map((v, i) => (v === 'Absent' ? i + 1 : 0)).filter(Boolean);
    rows.push({ id: idText(m.p.nid), name: m.exp, brand: normSpace(m.p.brand), team: normSpace(m.p.team), onRoster: true, shown: true, days, filled: true });
  }
  return rows;
}
function mailModel(stage = state.mailStage) {
  const r = state.wb && state.wb.report, { y, m } = mailMonth(), warns = [];
  // the period's own tables (js/dedcycle.js): the 13th of the month before to the 12th, from the months in the tool, this page or a
  // dropped monthly report, the box's sheets and the corrections
  const PM = dedPeriodMail(), P = PM.P, ded = PM.ded, abs = mailShared() || PM.filled ? PM.abs : null;
  if (!mailShared()) {
    if (r && !r.filled) warns.push('The Attendance sheet in this workbook is empty. Fill it in Excel, save, and drop it again.');
    if (r && (r.y !== state.y || r.m !== state.m)) warns.push(`The workbook is for ${MONTH_LONG[r.m - 1]} ${r.y}; the email uses that month.`);
    if (!abs) warns.push('Absences come from the supervisors\' attendance files. Drop them on Import, or drop the filled workbook here.');
    if (!r && !state.model) warns.push('No exports yet, so there are no deduction totals. Drop them on Import first.');
  }
  const off = abs ? abs.rows.filter(a => !a.onRoster) : []; if (off.length) warns.push(`Not on the roster but absent: ${off.map(a => a.name).join(', ')}.`);
  const dedRows = ded.filter(x => state.mail.zeros || x.total > 0);
  const noId = [...dedRows, ...(abs ? abs.rows : [])].filter(x => !/^\d{10}$/.test(x.id)).map(x => x.name);
  if (noId.length) warns.push(`No 10-digit National ID for: ${[...new Set(noId)].join(', ')}. Add it in People${r ? ' (or in the workbook) and build again' : ''}.`);
  const dl = mailDeadlineIso().split('-').map(Number);
  let changes = null, snap = null;
  if (stage === 'final') {
    snap = snapOf('ded');
    if (snap) changes = dedDiff(snap.data, { ded, abs: abs ? abs.rows.map(a => ({ id: a.id, name: a.name, days: a.days })) : null });
    else warns.push('No review version saved for this month, so the changes since the review cannot be listed. Copy or download the review email first, or drop the workbook that was sent for review.');
  }
  const attach = mailShared() || r || state.ctx ? { name: `MC Monthly Deduction - ${MON[m - 1]} ${y}.xlsx`, size: null } : null;   // Attendance Report and Monthly Deduction (dedMailData)
  warns.push(...dedPeriodWarns(y, m, PM));   // what is not in yet for the period, and what was left out
  return { kind: 'ded', stage, y, m, period: P.label, periodY: P.labelY, ded: dedRows, dedFull: ded, dedAll: ded.length, abs, warns, changes, snap, attach, deadline: dl[1] ? `${MON[dl[1] - 1]} ${ordinal(dl[2])}` : '', subject: subjectFor('ded', stage) };
}
const F = 'font-family:Calibri,sans-serif';
function mailHtmlClassic(md, logoSrc, preview) {
  const P = (inner, st = '') => `<p class="MsoNormal" style="margin:0in;font-size:11.0pt;${F};${st}">${inner}</p>`;
  const gap = P('&nbsp;');
  const lines = t => String(t || '').split(/\r?\n/).map(l => esc(l) || '&nbsp;');
  const th = t => `<td style="background:#1F3864;padding:0in 5.4pt 0in 5.4pt;height:.5in"><p class="MsoNormal" align="center" style="margin:0in;text-align:center;${F}"><b><span style="font-size:10.0pt;color:white">${t}</span></b></p></td>`;
  const td = (t, o = {}) => `<td nowrap valign="bottom" style="border:solid #BFBFBF 1.0pt;${o.bg ? `background:${o.bg};` : ''}padding:0in 5.4pt 0in 5.4pt;height:.2in"><p class="MsoNormal"${o.left ? '' : ' align="center"'} style="margin:0in;${o.left ? '' : 'text-align:center;'}${F}">${o.b ? '<b>' : ''}<span style="font-size:10.0pt;color:black">${t}</span>${o.b ? '</b>' : ''}</p></td>`;
  const table = (head, rows) => `<table class="MsoNormalTable" border="0" cellspacing="0" cellpadding="0" style="border-collapse:collapse"><tr style="height:.5in">${head.map(th).join('')}</tr>${rows.map(r => `<tr style="height:.2in">${r}</tr>`).join('')}</table>`;
  const red = t => P(`<span lang="EN-GB" style="color:red">${t}</span>`);
  const M = MON[md.m - 1], fin = md.stage === 'final';
  let b = P(`<b><span lang="EN-GB">${lines(state.mail.greeting).join('<br>')}</span></b>`) + gap;
  b += lines(fin ? state.mail.introFinal : state.mail.intro).map(l => P(`<span lang="EN-GB">${l}</span>`)).join('') + gap;
  if (!fin && md.deadline) b += P(`<span lang="EN-GB">Deadline: ${esc(md.deadline)}.</span>`) + gap;
  if (md.periodY) b += P(`<span lang="EN-GB">Period: ${esc(md.periodY)}.</span>`) + gap;
  if (fin && md.changes && state.mailChanges) {
    b += red('Changes after the review :') + gap;
    const c = md.changes;
    if (!c.ded.length && !c.abs.length) b += P('No changes after the review.') + gap;
    if (c.ded.length) b += table(['ID', 'Name', 'Review (min)', 'Final (min)'], c.ded.map(x => td(esc(x.id)) + td(esc(x.name), { left: true }) + td(String(x.before)) + td(String(x.after), { b: true }))) + gap;
    if (c.abs.length) b += table(['ID', 'Name', 'Absent days (review)', 'Absent days (final)'], c.abs.map(x => td(esc(x.id)) + td(esc(x.name), { left: true }) + td(String(x.before)) + td(String(x.after), { b: true }))) + gap;
  }
  b += red('Conformance Deduction :') + gap;
  b += md.ded.length ? table(['ID', 'Name', 'Total Deduction (min)'], md.ded.map(x => td(esc(x.id)) + td(esc(x.name), { left: true }) + td(String(x.total)))) : P('No deduction minutes in this period.');
  if (md.abs) {
    b += gap + red('Absenteeism :') + gap;
    b += md.abs.rows.length ? table(['ID', 'Name', 'Total Absent', ...md.abs.dates.map(dedDayLabel)], md.abs.rows.map(a =>
      td(esc(a.id)) + td(esc(a.name), { left: true }) + td(String(a.days.length), { b: true }) + md.abs.dates.map(d => (a.days.includes(d) ? td('Absent', { b: true, bg: '#FF8B8B' }) : td('&nbsp;'))).join(''))) : P('No absences in this period.');
  }
  b += gap + lines(state.mail.sign).map(l => P(`<span lang="EN-GB" style="font-size:10.0pt;font-family:Arial,sans-serif;color:black">${l}</span>`)).join('');
  if (logoSrc && state.mailLogo) b += gap + logoTag(logoSrc);
  return `<html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8">${preview ? '<style>body{margin:18px 20px;}</style>' : ''}</head><body lang="EN-US" style="word-wrap:break-word;background:#ffffff"><div class="WordSection1">${b}</div></body></html>`;
}
function mailText(md) {
  const M = MON[md.m - 1], fin = md.stage === 'final', out = [state.mail.greeting, '', fin ? state.mail.introFinal : state.mail.intro, ''];
  if (!fin && md.deadline) out.push(`Deadline: ${md.deadline}.`, '');
  if (md.periodY) out.push(`Period: ${md.periodY}.`, '');
  if (fin && md.changes && state.mailChanges) {
    out.push('Changes after the review :', '');
    if (!md.changes.ded.length && !md.changes.abs.length) out.push('No changes after the review.', '');
    if (md.changes.ded.length) { out.push(['ID', 'Name', 'Review (min)', 'Final (min)'].join('\t')); md.changes.ded.forEach(x => out.push([x.id, x.name, x.before, x.after].join('\t'))); out.push(''); }
    if (md.changes.abs.length) { out.push(['ID', 'Name', 'Absent days (review)', 'Absent days (final)'].join('\t')); md.changes.abs.forEach(x => out.push([x.id, x.name, x.before, x.after].join('\t'))); out.push(''); }
  }
  out.push('Conformance Deduction :', '');
  if (md.ded.length) { out.push(['ID', 'Name', 'Total Deduction (min)'].join('\t')); md.ded.forEach(x => out.push([x.id, x.name, x.total].join('\t'))); } else out.push('No deduction minutes in this period.');
  if (md.abs) {
    out.push('', 'Absenteeism :', '');
    if (md.abs.rows.length) { out.push(['ID', 'Name', 'Total Absent', ...md.abs.dates.map(dedDayLabel)].join('\t')); md.abs.rows.forEach(a => out.push([a.id, a.name, a.days.length, ...md.abs.dates.map(d => (a.days.includes(d) ? 'Absent' : ''))].join('\t'))); }
    else out.push('No absences in this period.');
  }
  out.push('', state.mail.sign);
  return out.join('\r\n');
}
// ---------------------------------------------------------------- the monthly emails' card look
// After the WFM team's notification emails: a white card on a light ground, a navy band with the email's name, a status band
// (amber while it is for review, green when it is final), tables with a navy heading row and a light footer. Tables and inline
// styles only, so Outlook shows it as designed. The words are the same as before; "Classic look" in the form keeps the old layout.
const CARD = { ground: '#F1F5F9', line: '#E2E8F0', navy: '#0F172A', sky: '#38BDF8', ink: '#0F172A', text: '#475569', soft: '#334155', muted: '#64748B', faint: '#94A3B8', foot: '#FAFAFA', zebra: '#F8FAFC' };
const CF = "font-family:Aptos,'Segoe UI',Calibri,Arial,sans-serif";
const cardTone = fin => (fin ? { bg: '#F0FDF4', line: '#DCFCE7', bar: '#16A34A', label: '#15803D', value: '#166534', mark: '&#10003;' } : { bg: '#FFFBEB', line: '#FEF3C7', bar: '#D97706', label: '#B45309', value: '#92400E', mark: '!' });
const cardP = (inner, st = '') => `<p class="MsoNormal" style="margin:0 0 10pt 0;font-size:11.5pt;line-height:150%;color:${CARD.text};${CF};${st}">${inner}</p>`;
const cardH = (t, note) => `<p class="MsoNormal" style="margin:20pt 0 8pt 0;${CF}"><b><span style="font-size:12.5pt;color:${CARD.ink}">${t}</span></b>${note ? `<span style="font-size:10pt;color:${CARD.muted}">&nbsp;&nbsp;·&nbsp;&nbsp;${note}</span>` : ''}</p>`;
/** a table: head is a list of headings, rows a list of cells { t, left, b, absent }; left lists the columns read from the left */
function cardTable(head, rows, left = [1]) {
  const al = i => (left.includes(i) ? '' : 'text-align:center;');
  const th = (h, i) => `<td nowrap style="background:${CARD.navy};border:none;padding:6pt 10pt"><p class="MsoNormal" style="margin:0;${al(i)}${CF}"><b><span style="font-size:9.5pt;color:#FFFFFF">${h}</span></b></p></td>`;
  const td = (c, i, z) => `<td nowrap style="${c.absent ? 'background:#FEE2E2;' : z ? `background:${CARD.zebra};` : 'background:#FFFFFF;'}border:none;border-bottom:solid ${CARD.line} 1.0pt;padding:5pt 10pt"><p class="MsoNormal" style="margin:0;${al(i)}${CF}">${c.b || c.absent ? '<b>' : ''}<span style="font-size:10pt;color:${c.absent ? '#B91C1C' : CARD.ink}">${c.t}</span>${c.b || c.absent ? '</b>' : ''}</p></td>`;
  return `<table class="MsoNormalTable" border="0" cellspacing="0" cellpadding="0" style="border-collapse:collapse;border:solid ${CARD.line} 1.0pt"><tr>${head.map(th).join('')}</tr>${rows.map((r, j) => `<tr>${r.map((c, i) => td(c, i, j % 2 === 1)).join('')}</tr>`).join('')}</table>`;
}
/** a wide table whose every cell stays on one line (the absences by day): each column a fixed width in pt (cols: [{ w, pad, left }]),
    no wrapping (names keep their spaces as non-breaking ones), compact cells, and each cell's colour as bgcolor too, so Outlook paints
    the whole cell. -> { html, width } (the table's width in pt, for the email around it) */
function cardGrid(head, rows, cols) {
  const W = cols.reduce((a, c) => a + c.w, 0), px = pt => Math.round(pt * 4 / 3), nb = t => String(t).replace(/ /g, '&nbsp;');
  const box = (i, bg, pv) => `width="${px(cols[i].w)}" bgcolor="${bg}" nowrap style="width:${cols[i].w}pt;white-space:nowrap;background:${bg};border:none;${pv ? `border-bottom:solid ${CARD.line} 1.0pt;` : ''}padding:${pv || 5}pt ${cols[i].pad}pt"`;
  const para = i => `<p class="MsoNormal" style="margin:0;white-space:nowrap;${cols[i].left ? '' : 'text-align:center;'}${CF}">`;
  const th = (h, i) => `<td ${box(i, CARD.navy, 0)}>${para(i)}<b><span style="font-size:8.5pt;color:#FFFFFF">${nb(h)}</span></b></p></td>`;
  const td = (c, i, z) => { const bg = c.absent ? '#FEE2E2' : z ? CARD.zebra : '#FFFFFF', b = c.b || c.absent; return `<td ${box(i, bg, 4)}>${para(i)}${b ? '<b>' : ''}<span style="font-size:${c.absent ? 8.5 : 9}pt;color:${c.absent ? '#B91C1C' : CARD.ink}">${nb(c.t)}</span>${b ? '</b>' : ''}</p></td>`; };
  return { width: W, html: `<table class="MsoNormalTable" border="0" cellspacing="0" cellpadding="0" width="${px(W)}" style="width:${W}pt;table-layout:fixed;border-collapse:collapse;border:solid ${CARD.line} 1.0pt"><tr>${head.map(th).join('')}</tr>${rows.map((r, j) => `<tr>${r.map((c, i) => td(c, i, j % 2 === 1)).join('')}</tr>`).join('')}</table>` };
}
/** the status band: what stage this email is, and the one thing to know (the deadline, or that it is final) */
function cardBand(fin, label, value) {
  const t = cardTone(fin);
  return `<table class="MsoNormalTable" border="0" cellspacing="0" cellpadding="0" width="100%" style="width:100%;border-collapse:collapse;background:${t.bg};border:solid ${t.line} 1.0pt;border-left:solid ${t.bar} 4.5pt;margin:6pt 0 4pt 0"><tr><td style="border:none;padding:13pt 22pt">`
    + `<table class="MsoNormalTable" border="0" cellspacing="0" cellpadding="0" style="border-collapse:collapse"><tr><td width="36" style="width:27pt;border:none;padding:0"><p class="MsoNormal" align="center" style="margin:0;text-align:center;line-height:27pt;background:${t.bar};${CF}"><b><span style="font-size:13.5pt;color:#FFFFFF">${t.mark}</span></b></p></td>`
    + `<td style="border:none;padding:0 0 0 12pt"><p class="MsoNormal" style="margin:0;${CF}"><b><span style="font-size:9pt;color:${t.label};text-transform:uppercase;letter-spacing:.6pt">${label}</span></b></p><p class="MsoNormal" style="margin:0;${CF}"><b><span style="font-size:13.5pt;color:${t.value}">${value}</span></b></p></td></tr></table></td></tr></table>`;
}
/** the whole email: the navy band, the body, the footer, on the light ground */
function cardMail({ eyebrow, title, body, foot1, foot2, logo, preview, width = 600 }) {   // width in pt: more when a table needs it
  const head = `<tr><td style="background:${CARD.navy};border:none;padding:22pt 42pt"><table class="MsoNormalTable" border="0" cellspacing="0" cellpadding="0" width="100%" style="width:100%;border-collapse:collapse"><tr><td style="border:none;padding:0">`
    + `<p class="MsoNormal" style="margin:0;${CF}"><b><span style="font-size:8.5pt;color:${CARD.sky};text-transform:uppercase;letter-spacing:1.15pt">${eyebrow}</span></b></p>`
    + `<p class="MsoNormal" style="margin:3pt 0 0 0;${CF}"><b><span style="font-size:15pt;color:#FFFFFF;letter-spacing:-.25pt">${title}</span></b></p></td>`
    + (logo ? `<td align="right" style="border:none;padding:0 0 0 12pt;text-align:right">${logo}</td>` : '') + '</tr></table></td></tr>';
  const foot = `<tr><td style="border:none;border-top:solid #F1F5F9 1.0pt;background:${CARD.foot};padding:16pt 42pt"><p class="MsoNormal" align="center" style="margin:0 0 3pt 0;text-align:center;${CF}"><b><span style="font-size:9pt;color:${CARD.text}">${foot1}</span></b></p><p class="MsoNormal" align="center" style="margin:0;text-align:center;${CF}"><span style="font-size:8.5pt;color:${CARD.faint}">${foot2}</span></p></td></tr>`;
  return `<html><head><meta http-equiv="Content-Type" content="text/html; charset=utf-8">${preview ? '<style>body{margin:0;}</style>' : ''}</head><body lang="EN-US" style="word-wrap:break-word;margin:0;background:#FFFFFF"><div class="WordSection1">`
    + `<table class="MsoNormalTable" border="0" cellspacing="0" cellpadding="0" width="100%" style="width:100%;background:${CARD.ground};border-collapse:collapse"><tr><td style="border:none;padding:28pt 10pt"><div align="center">`
    + `<table class="MsoNormalTable" border="0" cellspacing="0" cellpadding="0" width="${Math.round(width * 4 / 3)}" style="width:${width}pt;background:#FFFFFF;border:solid ${CARD.line} 1.0pt;border-collapse:collapse">${head}<tr><td style="border:none;padding:28pt 42pt 22pt 42pt">${body}</td></tr>${foot}</table>`
    + '</div></td></tr></table></div></body></html>';
}
const cardLines = t => String(t || '').split(/\r?\n/).map(l => esc(l) || '&nbsp;');
const cardGreet = t => `<p class="MsoNormal" style="margin:0 0 12pt 0;${CF}"><b><span style="font-size:11.5pt;color:${CARD.ink}">${cardLines(t).join('<br>')}</span></b></p>`;
const cardSign = t => `<p class="MsoNormal" style="margin:20pt 0 0 0;${CF}"><span style="font-size:10.5pt;color:${CARD.soft}">${cardLines(t).join('<br>')}</span></p>`;
const cardLogo = src => { const L = state.logo; if (!src || !state.mailLogo || !L) return ''; const h = 30, w = Math.round(h * L.w / L.h); return `<img src="${src}" width="${w}" height="${h}" style="width:${w}px;height:${h}px" alt="">`; };
/** the deduction email (the classic one stays one tick away) */
function mailHtml(md, logoSrc, preview) {
  if (state.mail.classic) return mailHtmlClassic(md, logoSrc, preview);
  const M = MON[md.m - 1], fin = md.stage === 'final';
  let b = cardGreet(state.mail.greeting) + cardLines(fin ? state.mail.introFinal : state.mail.intro).map(l => cardP(l)).join('');
  b += fin ? cardBand(true, 'Final', `${MONTH_LONG[md.m - 1]} ${md.y}`) : cardBand(false, md.deadline ? 'Review deadline' : 'For review', md.deadline ? esc(md.deadline) : `${MONTH_LONG[md.m - 1]} ${md.y}`);
  if (fin && md.changes && state.mailChanges) {
    const c = md.changes;
    b += cardH('Changes after the review');
    if (!c.ded.length && !c.abs.length) b += cardP('No changes after the review.');
    if (c.ded.length) b += cardTable(['ID', 'Name', 'Review (min)', 'Final (min)'], c.ded.map(x => [{ t: esc(x.id) }, { t: esc(x.name), left: true }, { t: String(x.before) }, { t: String(x.after), b: true }]));
    if (c.abs.length) b += (c.ded.length ? '<p class="MsoNormal" style="margin:0">&nbsp;</p>' : '') + cardTable(['ID', 'Name', 'Absent days (review)', 'Absent days (final)'], c.abs.map(x => [{ t: esc(x.id) }, { t: esc(x.name), left: true }, { t: String(x.before) }, { t: String(x.after), b: true }]));
  }
  b += cardH('Conformance Deduction', [md.period, md.ded.length ? plural(md.ded.length, 'person', 'people') : ''].filter(Boolean).join(' · '));
  b += md.ded.length ? cardTable(['ID', 'Name', 'Total Deduction (min)'], md.ded.map(x => [{ t: esc(x.id) }, { t: esc(x.name), left: true }, { t: String(x.total), b: true }])) : cardP('No deduction minutes in this period.');
  let width = 600;
  if (md.abs) {
    b += cardH('Absenteeism', [md.period, md.abs.rows.length ? plural(md.abs.rows.length, 'person', 'people') : ''].filter(Boolean).join(' · '));
    if (md.abs.rows.length) {   // one line a cell: each column as wide as its longest text, a day 36pt ("Absent", "30-Oct"); the card grows to fit
      const L = md.abs.rows, longest = f => Math.max(...L.map(a => String(f(a) || '').length));
      const cols = [{ w: Math.max(56, Math.ceil(longest(a => a.id) * 5.4) + 12), pad: 6 }, { w: Math.max(110, Math.ceil(longest(a => a.name) * 5.2) + 14), pad: 7, left: true }, { w: 64, pad: 5 }, ...md.abs.dates.map(() => ({ w: 36, pad: 3 }))];
      const G = cardGrid(['ID', 'Name', 'Total Absent', ...md.abs.dates.map(dedDayLabel)], L.map(a => [{ t: esc(a.id) }, { t: esc(a.name) }, { t: String(a.days.length), b: true }, ...md.abs.dates.map(d => (a.days.includes(d) ? { t: 'Absent', absent: true } : { t: '&nbsp;' }))]), cols);
      b += G.html; width = Math.max(600, G.width + 84 + 2);
    } else b += cardP('No absences in this period.');
  }
  b += cardSign(state.mail.sign);
  return cardMail({ eyebrow: `MC Workforce · ${fin ? 'Final' : 'For review'}`, title: `Monthly Deduction · ${MONTH_LONG[md.m - 1]} ${md.y}`, body: b, foot1: 'Member Care · Workforce Management', foot2: `Conformance deduction and absenteeism · ${md.periodY || `${M} ${md.y}`}`, logo: cardLogo(logoSrc), preview, width });
}
/** the incentive email (the classic one stays one tick away) */
function incMailHtml(md, logoSrc, preview) {
  if (state.mail.classic) return incMailHtmlClassic(md, logoSrc, preview);
  const im = state.incMail, label = incLabel(md.y, md.m), fin = md.stage === 'final';
  let b = cardGreet(im.greeting);
  if (fin) {
    b += cardP(`Kindly find attached the final data which will be used to calculate your incentive for <b style="color:${CARD.ink}">${esc(label)}</b>, after the review.`);
    b += cardBand(true, 'Final data', esc(label));   // the final body as it always was: what changed since the review is the sender's to see, not in the email
  } else {
    b += cardP(`Kindly find the attached data which will be used to calculate your incentive for <b style="color:${CARD.ink}">${esc(label)}</b>`);
    b += cardP(`Please review it and If you have any concerns, please <b><u>refer to your direct leader, the deadline is ${esc(incDeadlineText())}.</u></b>`);
    b += cardBand(false, 'Review deadline', esc(incDeadlineText() || label));
  }
  b += cardH('The attached include 3 tabs');
  b += `<ul style="margin-top:0;margin-bottom:0" type="disc">${['Adherence data .', 'AHT.', 'Attendance data.'].map(t => `<li class="MsoListParagraph" style="margin:0 0 3pt 0;font-size:11pt;color:${CARD.text};${CF}">${t}</li>`).join('')}</ul>`;
  if (!fin) b += `<table class="MsoNormalTable" border="0" cellspacing="0" cellpadding="0" width="100%" style="width:100%;border-collapse:collapse;margin-top:14pt"><tr><td style="border:none;border-left:solid #D97706 3.0pt;background:#FFFBEB;padding:9pt 14pt"><p class="MsoNormal" style="margin:0;${CF}"><b><span style="font-size:11pt;color:#92400E">Make sure to send your objection to your direct leader and CC me</span></b></p></td></tr></table>`;
  b += cardSign(im.sign);
  return cardMail({ eyebrow: `MC Workforce · ${fin ? 'Final' : 'For review'}`, title: `Incentive Data · ${MONTH_LONG[md.m - 1]} ${md.y}`, body: b, foot1: 'Member Care · Workforce Management', foot2: `Incentive data · ${label}`, logo: cardLogo(logoSrc), preview });
}
const addrList = s => String(s || '').split(/[;,\n]+/).map(x => normSpace(x)).filter(Boolean);
function b64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/.{76}(?=.)/g, '$&\r\n'); }
const enc8 = new TextEncoder();
const hdrWord = s => (/^[\x20-\x7e]*$/.test(s) ? s : `=?UTF-8?B?${b64(enc8.encode(s)).replace(/\r\n/g, '')}?=`);
const hdrSafe = s => String(s ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ');   // no line break may start a header of its own in the draft
const hdrAddr = a => { a = hdrSafe(a); const m = a.match(/^(.*?)\s*<([^>]+)>$/); return m && m[1] ? `${/^[\x20-\x7e]*$/.test(m[1]) ? `"${m[1].replace(/"/g, '')}"` : hdrWord(m[1])} <${m[2]}>` : a; };
async function copyRich(html, text) {
  let fired = false;
  const onCopy = e => { e.clipboardData.setData('text/plain', text); if (html) e.clipboardData.setData('text/html', html); e.preventDefault(); fired = true; };
  try { document.addEventListener('copy', onCopy); const r = document.execCommand('copy'); if (r && fired) return true; } catch (e) { /* try the async API */ }
  finally { document.removeEventListener('copy', onCopy); }
  try {
    if (html && navigator.clipboard && window.ClipboardItem) { await navigator.clipboard.write([new ClipboardItem({ 'text/html': new Blob([html], { type: 'text/html' }), 'text/plain': new Blob([text], { type: 'text/plain' }) })]); return true; }
    if (!html && navigator.clipboard) { await navigator.clipboard.writeText(text); return true; }
  } catch (e) { /* blocked */ }
  return false;
}
let mailTimer = null, lastMailHtml = '';
function persistMail() {
  if (!state.db) return;
  clearTimeout(mailTimer);
  mailTimer = setTimeout(() => {
    const body = clone(state.mail), inc = clone(state.incMail);
    queueWrite('config/email', () => state.db.doc('config/email').set({ ...body, logo: !!state.mailLogo }));
    queueWrite('config/email-inc', () => state.db.doc('config/email-inc').set(inc));
  }, 700);
}
/** the current email as {md, html(logoSrc), text, to, cc, file name, attachment} */
function curMail() {
  const inc = state.mailKind === 'inc', stage = state.mailStage;
  const md = inc ? incMailModel(stage) : mailModel(stage), cfg = mailCfg();
  return {
    md, inc, stage, to: addrList(cfg.to), cc: addrList(cfg.cc),
    html: (src, preview) => (inc ? incMailHtml(md, src, preview) : mailHtml(md, src, preview)), text: inc ? incMailText(md) : mailText(md),
    file: `${md.subject.replace(/\s*\|\s*/g, ' - ').replace(/[\\/:*?"<>|]/g, '').replace(/\.$/, '')}.eml`,
  };
}
async function attachmentBytes(inc) {
  if (inc) return incMailBytes();
  const d = dedMailData(); return d ? Writer2.dedMail(d) : null;
}
/** the incentive email's workbook: Build's, without the National IDs (the agents' privacy); a dropped workbook with its ID columns emptied */
async function incMailBytes() {
  if (state.incWb) return Writer2.withoutIds(state.incWb.bytes);
  if (!state.ctx) return null;
  state.ctx.logo = await xlLogo();
  return WriterInc.build(state.ctx, { model: incModel(), noIds: true });
}
/** the deduction email's workbook (Writer2.dedMail): the period (the 13th of the month before to the 12th of the month), the deduction
    brands' people in the Attendance Report and the deduction scope in the Monthly Deduction (js/dedcycle.js) */
function dedMailData() { return dedPeriodData(); }
function snapNow(kind) {
  if (kind === 'ded') { const md = mailModel('review'); saveSnap('ded', { ded: md.dedFull, abs: md.abs ? md.abs.rows.map(a => ({ id: a.id, name: a.name, days: a.days })) : null }); }
  else { const d = incData(); if (d) saveSnap('inc', { att: d.att, adh: d.adh, aht: d.aht, y: d.y, m: d.m }); }
}
function markSent(how) {
  state.mailDone[doneKey()] = { how: how || 'Copied', at: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false }) }; renderSteps(); setTimeout(renderDedStages, 0);
  if (state.mailStage === 'review') snapNow(state.mailKind);
  if (state.mailStage === 'review' && state.mailKind === 'ded') { const mm = mailMonth(); lsSet('mc-dedstage:' + ymKey(mm.y, mm.m), 'final'); }   // next time this month's email opens on Final
  if (state.mailStage === 'final' && state.mailKind === 'inc' && !state.incWb && state.ctx) saveMonthToHistory('final incentive email').then(k => { if (k) setTimeout(() => toast(`${ymLabel(k)} added to the history`), 3600); });
  if (state.mailKind === 'inc' && state.incK) { const im = incMonth(); incMailSent(ymKey(im.y, im.m), state.mailStage, how); }   // Supervisors › Emails says it was prepared
  if (state.mailStage === 'final' && state.mailKind === 'ded') { const mm = mailMonth(); calAuto(dedPeriod(mm.y, mm.m).closeK, 'deduction'); }   // the month-close step: the month being closed (October's, for November's 13 Oct – 12 Nov)
}
function renderEmail() {
  if (mailShared() && state.mailKind !== 'ded') state.mailKind = 'ded';
  const eSig = `${state.mailKind}|${state.mailStage}|${state.mailSrc || ''}|${state.mailKind === 'inc' ? state.incK || monthKey() : state.mailSrc ? dedMonthNow() : monthKey()}`;   // another email: editing the old preview stops
  if (state.mailEditOn && state.mailEditSig !== eSig) { state.mailEditOn = false; state.mailEditDirty = false; $('mEdit').checked = false; $('mEditNote').hidden = true; }
  state.mailEditSig = eSig;
  const cm = curMail(), md = cm.md, inc = cm.inc, fin = cm.stage === 'final', cfg = mailCfg();
  setSeg($('mStage'), state.mailStage); setSeg($('mSrc'), mailShared() ? 'shared' : 'build');
  $('mSrc').hidden = !isBuilder() || state.mailKind === 'inc'; $('wbDrop').hidden = mailShared();
  $('h-email').textContent = `${inc ? 'Incentive' : 'Deduction'} email – ${fin ? 'final' : 'for review'}`;
  $('emailLead').textContent = inc ? (fin ? 'The final incentive data to the champions, sent after the review, with the changes since the review.' : 'The "incentive Data for review" email to the champions, with the incentive file the WFM analysts built attached (without National IDs).')
    : (fin ? 'The final deduction and absenteeism, sent after the review, with the changes since the review.' : 'The "MC Monthly Deduction | For Review" email with the conformance deduction and the absences.');
  // data card
  const r = state.wb && state.wb.report, w = state.incWb;
  $('srcState').innerHTML = mailShared() ? `<div class="row"><span class="pill good">Shared month</span><b>${esc(MONTH_LONG[md.m - 1])} ${md.y}</b></div><div class="hint">From the shared history, with the supervisors' attendance corrections. ${plural(md.dedAll, 'person', 'people')} in the deduction scope.</div>` : state.wbBusy ? '<div class="row"><span class="spin" aria-hidden="true"></span>Reading the workbook…</div>'
    : inc ? incSrcHtml(w)
    : (r ? `<div class="row"><span class="pill good">Workbook</span><b style="overflow-wrap:anywhere">${esc(state.wb.name)}</b></div><div class="hint">${MONTH_LONG[r.m - 1]} ${r.y} · ${plural(r.ded.length, 'person', 'people')} in Deduction · Attendance filled for ${plural(r.filled, 'person', 'people')}</div><div><button class="linkbtn" data-wbclear="ded">Use the numbers from this page instead</button></div>`
      : `<div class="row"><span class="pill info">This page</span>Deduction from the exports${state.attRes ? ', absences from the attendance files' : ''}</div><div class="hint">Drop the saved monthly report to use your changes in Excel.</div>`);
  $('wbDropT').textContent = inc ? 'Drop an incentive workbook' : 'Drop the monthly report';
  $('wbHelp').textContent = inc ? 'MC_all_team_incentive _data, if you edited it in Excel' : 'The report from this tool, after any changes in Excel';
  // review version (final only)
  const sn = snapOf(state.mailKind);
  $('revState').hidden = !fin;
  if (fin) $('revState').innerHTML = `<h3>Compared with the review</h3>${sn ? `<p class="hint">${sn.src ? `File ${esc(sn.src)}` : `Saved ${esc(fmtWhen(sn.at))}${sn.by ? ' by ' + esc(sn.by) : ''} when the review email was copied or downloaded`}.</p>` : '<p class="hint">No review version yet for this month.</p>'}
    <button class="btn sm" id="revPick">${sn ? 'Compare with a file instead' : 'Drop the file sent for review'}</button>${state.revWb[state.mailKind] ? ' <button class="linkbtn" data-revclear>Use the saved version</button>' : ''}
    ${inc && md.changes && md.changes.length ? `<details class="revchg"><summary>What changed for ${plural(md.changes.length, 'person', 'people')}, for you to check (the email does not list it)</summary><ul class="ilist">${md.changes.slice(0, 300).map(c => `<li><span class="nm" dir="auto">${esc(c.n)}</span><span class="sg">${esc(c.what)}</span></li>`).join('')}</ul></details>` : ''}`;
  // form
  const setv = (id, v) => { const el = $(id); if (document.activeElement !== el && el.value !== v) el.value = v; };
  setv('mTo', cfg.to); setv('mCc', cfg.cc); mToHint(); setv('mSubject', md.subject); setv('mDeadline', mailDeadlineIso());
  setv('mGreeting', cfg.greeting); setv('mSign', cfg.sign); setv('mIntro', inc ? '' : fin ? state.mail.introFinal : state.mail.intro);
  $('fIntro').hidden = inc; $('fDeadline').hidden = fin; $('fAbs').hidden = inc; $('fZeros').hidden = inc; $('fChanges').hidden = !fin || inc;
  const s = state.settings;
  if (!inc) {
    $('mAbsScope').innerHTML = [['brands', `${s.dedBrands.join(', ') || 'No brand'}, all teams`], ['scope', `Deduction scope only (${s.dedBrands.join(', ') || '–'} · ${s.dedTeams.join(', ') || '–'})`], ['all', 'Everyone in the reports']]
      .map(([v, l]) => `<option value="${v}"${state.mail.absScope === v ? ' selected' : ''}>${esc(l)}</option>`).join('');
    $('mAbsScope').disabled = !md.abs;
  }
  $('mZeros').checked = !!state.mail.zeros; $('mAttach').checked = !!cfg.attach; $('mChanges').checked = !!state.mailChanges; $('mClassic').checked = !!state.mail.classic;
  $('mAttachWrap').hidden = !md.attach; $('mAttachLbl').textContent = md.attach ? `Attach ${md.attach.name} to the .eml` : '';
  $('attBtn').hidden = !md.attach; $('attBtn').title = md.attach ? `Save ${md.attach.name}` : '';
  $('mailWarns').innerHTML = md.warns.map(x => `<li>${esc(x)}</li>`).join('');
  renderDedNext();   // the period (the 13th of the month before to the 12th) and the box for the month's first days
  const to = cm.to, cc = cm.cc;
  const rowsInfo = inc ? (md.d ? `${plural(md.d.att.length, 'person', 'people')} in the attachment${fin && md.changes ? ` · ${plural(md.changes.length, 'person', 'people')} changed since the review${md.changes.length ? ' (see Compared with the review; not listed in the email)' : ''}` : ''}` : 'No data yet')
    : `${plural(md.ded.length, 'person', 'people')} in Conformance Deduction${md.abs ? ` · ${plural(md.abs.rows.length, 'person', 'people')} absent` : ''}${fin && md.changes ? ` · ${plural(md.changes.ded.length + md.changes.abs.length, 'change')} since the review` : ''}`;
  $('mailHead').innerHTML = `<div><span>To</span><span>${esc(to.join('; ')) || '<i class="subtle">nobody yet</i>'}</span></div>${cc.length ? `<div><span>Cc</span><span>${esc(cc.join('; '))}</span></div>` : ''}
    <div><span>Subject</span><span><b>${esc(md.subject)}</b></span></div>${md.attach && cfg.attach ? `<div><span>Attached</span><span class="att"><svg width="12" height="12" aria-hidden="true"><use href="#i-file"/></svg>${esc(md.attach.name)}${md.attach.size ? ' · ' + fmtSize(md.attach.size) : ''}</span></div>` : ''}
    <div><span>Rows</span><span>${rowsInfo}</span></div>`;
  const html = cm.html(state.logo ? state.logo.dataUrl : null, true);
  if (html !== lastMailHtml && !state.mailEditOn) { lastMailHtml = html; $('mailFrame').srcdoc = html; }   // while someone edits the preview, it is theirs
  renderDedStages();   // the deduction email's three stages (Edition 2.0)
}
/** the preview: an email wider than the pane (the card look is 800 px, as in Outlook) is scaled down to fit, but never below 62%
 * so it stays readable; what is still wider (a month of absence dates) scrolls sideways inside the preview */
function mailFit() {
  try {
    const f = $('mailFrame'), d = f.contentDocument, sizer = f.parentElement, wrap = sizer && sizer.parentElement; if (!d || !d.body || !wrap) return;
    f.style.transform = ''; f.style.width = '100%'; sizer.style.width = ''; sizer.style.height = '';
    const W = wrap.clientWidth, cw = Math.max(d.documentElement.scrollWidth, d.body.scrollWidth), s = W && cw > W + 2 ? Math.max(0.62, W / cw) : 1;
    f.style.width = s < 1 ? cw + 'px' : '100%';
    f.style.height = '420px'; const h = Math.max(420, d.documentElement.scrollHeight + 4); f.style.height = h + 'px';
    f.style.transform = s < 1 ? `scale(${s.toFixed(4)})` : ''; f.style.transformOrigin = '0 0';
    sizer.style.width = s < 1 ? Math.ceil(cw * s) + 'px' : ''; sizer.style.height = Math.ceil(h * s) + 'px';
  } catch (e) { /* preview only */ }
}
$('mailFrame').addEventListener('load', mailFit);
window.addEventListener('resize', () => requestAnimationFrame(mailFit));
/** the month email, edited by hand in the preview: { html, text } of what is there now, or null when nobody edited it */
function mailEdited() {
  if (!state.mailEditOn || !state.mailEditDirty) return null;
  try { const d = $('mailFrame').contentDocument; return d && d.body ? { html: '<!doctype html>' + d.documentElement.outerHTML.replace(/ contenteditable="true"/g, '').replace(/outline: 2px dashed[^;"]*;?/g, ''), text: d.body.innerText } : null; } catch (e) { return null; }
}
function mailEditMode(on) {
  let d = null; try { d = $('mailFrame').contentDocument; } catch (e) { d = null; }
  if (on && (!d || !d.body)) { $('mEdit').checked = false; toast('Editing in the preview is not available in this view.'); return; }
  state.mailEditOn = !!on; $('mEditNote').hidden = !on;
  if (d && d.body) { d.body.contentEditable = on ? 'true' : 'false'; d.body.style.outline = on ? '2px dashed #9aa' : 'none'; if (on) { d.body.addEventListener('input', () => { state.mailEditDirty = true; requestAnimationFrame(mailFit); }); d.body.focus(); } }
  if (!on) { state.mailEditDirty = false; lastMailHtml = ''; renderEmail(); }
}
$('mEdit').addEventListener('change', e => mailEditMode(e.target.checked));

// ================================================================ UI 4: agent cards, hover profile, agent history chart, employees preview, daily tool, motion
const gname = p => normSpace(p ? (normSpace(p.sys) ? p.sys : p.name) : '');
const AV = ['#0d76bd', '#026c44', '#d3402a', '#087b96', '#0c7b6c', '#643e3a', '#705a3b', '#b8461f', '#5b4a9e'];   // brand pixel colours, all readable with white initials
const avStyle = n => { let h = 0; for (const c of normName(n)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ` style="--av:${AV[h % AV.length]}"`; };
const initials = n => { const w = normSpace(n).split(' ').filter(Boolean); if (!w.length) return '?'; return (w[0][0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase(); };
const effP = pid => (state.ctx && state.ctx.roster.find(x => x._id === pid)) || state.roster.find(x => x._id === pid) || null;
const RM = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
const lsGet2 = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
const lsSet2 = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* per-viewer convenience only */ } };
state.pview = lsGet2('mc-pview') === 'cards' ? 'cards' : 'table';   // the dense table first (176 people as cards were a 10,000 px page); the choice is remembered
state.rteam = ''; state.eSort = 'name'; state.eTeam = ''; state.pfTeam = ''; state.pfSort = 'ans'; state.pfDir = 'desc'; state.pfOpen = false; state.perf = null; state.wfTeam = ''; state.wfSort = 'score'; state.wfDir = 'desc'; state.wfOpen = false; state.wfDaysOpen = false; state.review = null; state.phMetric = 'adh'; state.autoLinks = []; state.autoTried = new Set();
function agentNums(pid) {
  const m = state.byId.get(pid), K = state.kpi.get(pid), a = attOf(pid), c = a && a.filled ? Att.counts(a.days, a.tardyFile) : null;
  const under = adhUnderOf(m, state.y, state.m).under;   // Genesys's days under the target, or the fingerprint report's (Tele Sales, Digital Experience)
  return { m, K, c, under };
}
const belowB = (v, txt) => `<b class="bad" title="Below the target"><svg class="ico-dn" aria-hidden="true"><use href="#i-dn"/></svg>${txt}<span class="sr"> (below the target)</span></b>`;

// ---- Genesys names: a roster person nobody found in the exports, whose name is clearly one export name, gets that name as the system name
function autoLinkNames() {
  if (!state.ctx || !state.model || !state.issues.length || !state.rosterReady) return 0;
  const skip = new Set(state.settings.noAutoLink || []), cand = [], NO = (state.nameMemo && state.nameMemo.no) || {};
  for (const x of state.issues) {
    if (skip.has(x.key) || state.autoTried.has(x.key)) continue;
    let best = null, bs = 0, second = 0; const no = NO[qKey(x.name)] || [];
    for (const m of state.model) {
      if (m.any || !normSpace(m.p.name) || no.includes(m.p._id)) continue;
      const s = Math.max(Core.nameScore(x.name, m.p.name), normSpace(m.p.sys) ? Core.nameScore(x.name, m.p.sys) : 0);
      if (s > bs) { second = bs; bs = s; best = m.p; } else if (s > second) second = s;
    }
    if (best && bs >= 0.86 && bs - second >= 0.1) cand.push({ x, p: best });
  }
  // the rest: the same matching as the quality EVAL (first name, family name by how it sounds, the names older files used),
  // only for people no export has found yet, and only when one person clearly fits
  const rest = state.issues.filter(x => !skip.has(x.key) && !state.autoTried.has(x.key) && !cand.some(c => c.x === x));
  if (rest.length) {
    const free = new Set(state.model.filter(m => !m.any && normSpace(m.p.name)).map(m => m.p._id));
    try {
      const res = NameLink.link(rest.map(x => ({ name: x.name, kind: 'agent' })), linkPeople().filter(q => free.has(q.id)), {}, NO);
      res.forEach((r, i) => { if (r.id && r.auto) { const p = state.roster.find(q => q._id === r.id); if (p) cand.push({ x: rest[i], p }); } });
    } catch (e) { /* the suggestions on Review stay */ }
  }
  const per = new Map(); cand.forEach(c => per.set(c.p._id, (per.get(c.p._id) || 0) + 1));
  const ok = cand.filter(c => per.get(c.p._id) === 1);
  for (const c of ok) {
    state.autoTried.add(c.x.key);
    state.autoLinks.push({ pid: c.p._id, name: c.x.name, key: c.x.key, prev: c.p.sys || '', roster: c.p.name });
    updatePerson(c.p._id, { sys: c.x.name }, { quiet: true });
  }
  return ok.length;
}
function undoAutoLink(pid) {
  const a = state.autoLinks.find(x => x.pid === pid); if (!a) { undoSysLink(pid); return; }
  state.autoLinks = state.autoLinks.filter(x => x !== a);
  state.settings.noAutoLink = [...new Set([...(state.settings.noAutoLink || []), a.key])]; persistSettings();
  updatePerson(pid, { sys: a.prev });
  toast(`${a.roster} keeps ${a.prev ? `"${a.prev}"` : 'their roster name'} as the system name`);
}

// ---- People: cards (default) or the table for bulk edits
/** a person who has left (Inactive) and is in none of the month's exports: kept under Resigned people, out of the everyday list and
    off the incentive sheet; one who left during the month is still in the exports, so their month stays where it is (HR keeps it) */
const inSheets = p => { const m = state.byId.get(p._id); return !!(m && m.any); };
const resigned = p => p.status === 'Inactive' && !inSheets(p);
const RF = {
  all: p => !resigned(p),
  inactive: p => p.status === 'Inactive' && !resigned(p),
  resigned,
  sys: p => !!normSpace(p.sys),
  noid: p => !Core.cleanId((effP(p._id) || p).nid),
  nomatch: p => { const m = state.byId.get(p._id); return !!state.ctx && !!normSpace(p.name) && (!m || !m.any); },
};
const RF_LABEL = { all: 'All', inactive: 'Left this month', resigned: 'Resigned people', sys: 'Has system name', noid: 'Missing ID', nomatch: 'Not in exports' };
function filtered() {
  const q = normName(state.rq), f = RF[state.rf] || RF.all;
  return state.roster.filter(p => (!state.rteam || (p.team || '') === state.rteam) && (!q || normName(`${p.name} ${p.nid} ${p.sys} ${(effP(p._id) || p).nid} ${akaOf(p).join(' ')}`).includes(q)) && f(p));
}
const teamOrder = list => [...new Set(list)].sort((a, b) => (DEP_ORDER.indexOf(a) + 1 || 99) - (DEP_ORDER.indexOf(b) + 1 || 99) || String(a).localeCompare(String(b)));
function renderPeopleFilters() {
  const base = state.roster.filter(p => !state.rteam || (p.team || '') === state.rteam);
  $('rseg').querySelectorAll('button').forEach(b => { const f = b.dataset.f, n = base.filter(RF[f]).length; b.innerHTML = `${esc(RF_LABEL[f])} <span class="cnt${f === 'dup' && n ? ' warn' : ''}">${n}</span>`; });
  const teams = teamOrder(state.roster.map(p => p.team || ''));
  $('rteams').innerHTML = ['', ...teams].map(t => `<button data-team="${esc(t)}" aria-pressed="${state.rteam === t}" title="${esc(t ? DEP_NAMES[t] || t : 'Every team')}">${esc(t === '' ? 'All teams' : t || 'No team')}</button>`).join('');
  setSeg($('pView'), state.pview);
  const cards = state.pview === 'cards', dup = state.rf === 'dup';
  $('pgrid').hidden = !cards || dup; $('rwrap').hidden = cards || dup; $('dupPanel').hidden = !dup;
}
function tileHtml(p) {
  const pp = effP(p._id) || p, nm = gname(pp) || 'New person', id = Core.cleanId(pp.nid), on = p.status !== 'Inactive';
  const { m, K } = agentNums(p._id), set = state.settings;
  const alt = normSpace(p.sys) && normName(p.sys) !== normName(p.name) ? `Roster: ${p.name}` : (DEP_NAMES[p.team] || '');
  const flags = [];
  if (!id) flags.push('<span class="pill warn">No National ID</span>');
  if (state.ctx && normSpace(p.name) && (!m || !m.any)) flags.push('<span class="pill warn">Not in the exports</span>');
  if (m && !m.shown) flags.push('<span class="pill">Hidden</span>');
  if (state.dupIds && state.dupIds.has(p._id)) flags.push('<span class="pill warn">Duplicate</span>');
  const adh = !m || m.avg == null ? '<b>–</b>' : m.avg < set.target ? belowB(m.avg, pct(m.avg, 1)) : `<b>${pct(m.avg, 1)}</b>`;
  const st = !m ? '' : `<span class="astats"><span>${adh}<i>Adherence</i></span><span><b>${mss(m.aht)}</b><i>AHT</i></span>${K ? `<span><b>${pct1(K.res.finalPct)}</b><i>Final</i></span>` : m.inDed ? `<span><b>${m.ded ?? '–'}</b><i>Ded. min</i></span>` : `<span><b>${m.days || '–'}</b><i>Days</i></span>`}</span>`;
  return `<button class="atile${on ? '' : ' off'}" data-open="${esc(p._id)}" data-agent="${esc(p._id)}" aria-label="${esc(nm)}, open the profile">
    <span class="atop"><span class="av" aria-hidden="true"${avStyle(nm)}>${esc(initials(nm))}</span><span class="who"><b dir="auto">${esc(nm)}</b><small dir="auto">${esc(alt)}</small></span><span class="stt${on ? ' on' : ''}">${on ? 'Active' : 'Inactive'}</span></span>
    <span class="facts"><span class="idv">${id ? esc(id) : 'No National ID'}</span><span class="chip">${esc(p.brand || '–')}</span><span class="chip">${esc(p.team || '–')}</span></span>
    ${st}${flags.length ? `<span class="flags">${flags.join('')}</span>` : ''}</button>`;
}
function renderPeopleCards() {
  const el = $('pgrid');
  if (!state.rosterReady) { el.innerHTML = emptyCard('Loading the roster', state.rosterMsg || ''); return; }
  const rows = filtered(); state.vrows = rows;
  if (!rows.length) { el.innerHTML = state.roster.length ? (state.rf === 'nomatch' && !state.ctx ? emptyCard('No exports yet', 'Drop the exports on Import to see who is not found.') : emptyCard('Nobody matches', 'Try another search, team or filter.')) : emptyCard('The roster is empty', state.rosterMsg || 'Add people one by one, or import a workbook that has a Roster sheet.'); return; }
  const groups = teamOrder(rows.map(p => p.team || '')).map(t => [t, rows.filter(p => (p.team || '') === t)]);
  el.innerHTML = groups.map(([t, L]) => `<section class="tgroup"><h3 class="grp">${esc(t || 'No team')}<small>${esc(DEP_NAMES[t] ? DEP_NAMES[t] + ' · ' : '')}${plural(L.length, 'person', 'people')}</small></h3>
    <div class="tgrid">${L.slice().sort((a, b) => (gname(a) || '~').localeCompare(gname(b) || '~')).map(tileHtml).join('')}</div></section>`).join('');
  reveal(el);
}
function renderPeople() { if (state.rf === 'dup') renderDupPanel(); else if (state.pview === 'cards') renderPeopleCards(); else renderRoster(); renderPeopleFilters(); }

// ---- the person's page: who they are, editable in place
function profileHtml(p) {
  const pp = effP(p._id) || p, nm = gname(pp) || 'New person', id = Core.cleanId(pp.nid), filled = id && !Core.cleanId(p.nid), on = p.status !== 'Inactive';
  const fld = (f, label, val, extra = '') => `<label class="pf"><span>${label}</span><input data-pf="${f}" value="${esc(val)}" ${extra}></label>`;
  const sel = (f, label, list, cur, titles) => `<label class="pf"><span>${label}</span><select data-pf="${f}">${opts(list, cur, titles)}</select></label>`;
  return `<section class="sec profile">
    <div class="phead"><span class="av lg" aria-hidden="true"${avStyle(nm)}>${esc(initials(nm))}</span><div class="pwho"><b dir="auto">${esc(nm)}</b>${spvLine(p._id)}
      <span>${normSpace(p.sys) && normName(p.sys) !== normName(p.name) ? `Roster name: <span dir="auto">${esc(p.name)}</span> · ` : ''}${esc(DEP_NAMES[p.team] || p.team || '')}</span></div>
      <button class="sw" role="switch" aria-checked="${on}" data-psw aria-label="Status"><i></i>${on ? 'Active' : 'Inactive'}</button></div>
    <div class="pfacts"><div><span>National ID</span><b class="num">${id ? esc(id) : '<span class="warnline">Missing</span>'}</b>${filled ? '<small>from the IDs file</small>' : ''}</div><div><span>Brand</span><b>${esc(p.brand || '–')}</b></div><div><span>Team</span><b>${esc(p.team || '–')}</b><small>${esc(DEP_NAMES[p.team] || '')}</small></div><div><span>Genesys name</span><b dir="auto">${esc(gname(p) || '–')}</b><small dir="auto">${normSpace(p.sys) ? 'system name' : 'same as the roster'}${akaOf(p).length ? ` · also written ${esc(akaOf(p).join(', '))}` : ''}</small></div></div>
    <details class="pedit"${state.peditOpen ? ' open' : ''}><summary>Edit name, ID, brand, team, scorecard and joining date</summary><div class="pfields">
      ${fld('name', 'Name', p.name, 'dir="auto" placeholder="Full name"')}${fld('nid', 'National ID', p.nid, 'inputmode="numeric" placeholder="10 digits or NA"')}
      ${sel('brand', 'Brand', BRANDS, p.brand)}${sel('team', 'Team', DEP_ORDER, p.team, DEP_NAMES)}${scorecardSel(p)}
      ${fld('sys', 'System name (Genesys)', p.sys, 'dir="auto" list="sysNames" autocomplete="off" placeholder="Same as the name"')}
      ${fld('spvName', 'Supervisor', supName(p.spv), 'list="supNames" dir="auto" placeholder="–"')}${fld('email', 'Work email', p.email || '', 'type="email" placeholder="name@company.com" spellcheck="false"')}
      ${fld('joined', 'Joining date', p.joined || '', `type="date" min="1990-01-01" max="2100-12-31" title="${(n => (n > 0 ? `The incentive starts the month after ${n} months in the job` : 'The rules do not count time in the job'))(rulesFor(monthKey()).elig.minMonths)}"`)}
      ${fld('base', 'Incentive base (SR)', p.base || '', `inputmode="numeric" placeholder="${(cp => (cp ? `${cp.base} (the scorecard's)` : `${basesNow()[normBrand(p.brand)] ?? 1000} (the brand's)`))(cardPay(p, null, monthKey()))}"`)}
      <label class="check pfout"><input type="checkbox" data-pf="out"${p.out ? ' checked' : ''}> Leave out of every sheet: no report, workbook, deduction, email or template counts them (someone on the roster who is not counted, the department's VP for one)</label>
      <div class="pfoot"><span class="hint">Saved as you leave each field. The Genesys name is what the exports are matched on.</span><button class="btn sm ghost danger" data-premove>Remove from the roster</button></div></div></details></section>`;
}

/** the person's scorecard: their team's, or a role's own (an SPV, a manager), for the month looked at */
function scorecardSel(p) {
  const T = curCards(monthKey()).teams || {}, ck = normSpace(p.card) ? cardKeyOf(p, monthKey()) : '', lost = normSpace(p.card) && !(ck && ck !== normSpace(p.team)) && !T[normSpace(p.card)] ? normSpace(p.card) : '';
  const own = `<option value="">${esc(T[normSpace(p.team)] ? `The team's: ${T[normSpace(p.team)].title}` : 'The team\'s (none yet)')}</option>`;
  const L = Object.keys(T).filter(x => x !== normSpace(p.team)).sort(cardOrder).map(x => `<option value="${esc(x)}"${x === ck ? ' selected' : ''}>${esc(x)} – ${esc(T[x].title)}</option>`).join('');
  return `<label class="pf"><span>Scorecard</span><select data-pf="card" title="The KPIs, weights and base the incentive is counted with. SPVs and managers have a card of their own.">${own}${L}${lost ? `<option value="${esc(lost)}" selected>${esc(lost)} (not in the rules)</option>` : ''}</select></label>`;
}
// ---- history for one agent: chart, table, export
const PH = ['adh', 'fin', 'earned', 'aht', 'ded', 'conf', 'absent', 'tardy', 'adhUnder', 'worked', 'wfExc', 'wfAbs', 'wfLate', 'wfShort', 'occ', 'ans', 'hnd', 'pAht', 'hold', 'acw', 'xferR', 'heldR'];
const PH_SHORT = { adh: 'Adherence', fin: 'Final %', earned: 'Earned', aht: 'AHT', ded: 'Deduction', conf: 'Conformance', absent: 'Absent', tardy: 'Tardy', adhUnder: 'Days under', worked: 'Worked', wfExc: 'Exceptions', wfAbs: 'No sign-on', wfLate: 'Late', wfShort: 'Short of shift', occ: 'Occupancy', ans: 'Answered', hnd: 'Handled', pAht: 'Avg handle', hold: 'Hold', acw: 'ACW', xferR: 'Transfers', heldR: 'Hold rate' };
const PCTK = new Set(['adh', 'fin', 'conf', 'heldR', 'xferR', 'occ']), TIMEK = new Set(['aht', 'pAht', 'talk', 'hold', 'acw']);
/** metrics worth a column: every metric, except performance ones that no month has */
const usedMetrics = rows => History.METRICS.filter(mt => !(mt.k === 'earned' && srHidden()) && (!(mt.perf || mt.wf) || rows.some(r => History.valOf(r, mt) != null)));
const xlLabel = m => (TIMEK.has(m.k) ? `${m.label === 'AHT' ? 'AHT' : m.label} (sec)` : m.label);
let histCache = null;
function histIndex() {
  const key = `${state.histVer}:${state.ver}:${state.roster.length}`;
  if (histCache && histCache.key === key) return histCache;
  const months = histAll(); histCache = { key, months, P: histPeople(months) }; return histCache;
}
const hdropHtml = small => `<div class="hdrop${small ? ' sm' : ''}" data-hdrop tabindex="0" role="button" aria-label="Add past months to the history"><svg aria-hidden="true"><use href="#i-up"/></svg><b>${small ? 'Add months' : 'Drop past months\' files here'}</b><span>${small ? 'Drop incentive files or past Genesys exports (AHT, Agent Performance, Monthly Adherence, Schedule, Agent Status Timeline) here, or click to choose.' : 'The monthly incentive files (MC_all_team_incentive _data) and the Genesys exports of any month: AHT, Agent Performance, Monthly Adherence, Schedule and Agent Status Timeline. Each file goes to its own month and is kept with the tool.'}</span></div>`;
function trendSvg(pts, mt) {
  const have = pts.filter(p => p.v != null); if (!have.length) return '<p class="subtle">No values for this metric.</p>';
  const W = 560, H = 184, L = 46, R = 74, T = 12, B = 26, n = pts.length, iw = W - L - R, ih = H - T - B;
  const isPct = PCTK.has(mt.k), tgt = mt.k === 'adh' ? state.settings.target : null;
  let lo = Math.min(...have.map(p => p.v)), hi = Math.max(...have.map(p => p.v));
  if (tgt != null) { lo = Math.min(lo, tgt); hi = Math.max(hi, tgt); }
  if (isPct || TIMEK.has(mt.k)) { const pad = Math.max((hi - lo) * 0.2, isPct ? 0.01 : 8); lo = Math.max(0, lo - pad); hi = isPct ? Math.min(1, hi + pad) : hi + pad; }
  else { lo = 0; const raw = Math.max(1, hi * 1.1) / 3, p10 = Math.pow(10, Math.floor(Math.log10(raw))), st = [1, 2, 2.5, 5, 10].map(x => x * p10).find(x => x >= raw); hi = st * 3; }
  if (hi - lo < 1e-9) hi = lo + 1;
  const X = i => L + (n === 1 ? iw / 2 : (i * iw) / (n - 1)), Y = v => T + ih - ((v - lo) / (hi - lo)) * ih, f1 = v => Math.round(v * 10) / 10;
  const span = hi - lo, fmt = v => (isPct ? `${(v * 100).toFixed(span < 0.06 ? 1 : 0)}%` : TIMEK.has(mt.k) ? tms(v) : Math.round(v).toLocaleString('en-US'));
  const grid = [0, 1, 2, 3].map(i => { const t = lo + (span * i) / 3; return `<line class="g" x1="${L}" x2="${W - R}" y1="${f1(Y(t))}" y2="${f1(Y(t))}"/><text class="yl" x="${L - 8}" y="${f1(Y(t) + 4)}" text-anchor="end">${esc(fmt(t))}</text>`; }).join('');
  let d = '', pen = false;
  pts.forEach((p, i) => { if (p.v == null) { pen = false; return; } d += `${pen ? 'L' : 'M'}${f1(X(i))} ${f1(Y(p.v))}`; pen = true; });
  const lab = p => `${MON[+p.key.slice(5) - 1]} ${p.key.slice(0, 4)}`;
  const xl = pts.map((p, i) => `<text class="xl" x="${f1(X(i))}" y="${H - 6}" text-anchor="middle">${esc(MON[+p.key.slice(5) - 1])}</text>`).join('');
  const last = have[have.length - 1], li = pts.indexOf(last);
  let tgtY = tgt != null ? Y(tgt) : null, lastY = Y(last.v);
  const tl = tgt != null ? `<line class="tg" x1="${L}" x2="${W - R}" y1="${f1(tgtY)}" y2="${f1(tgtY)}"/><text class="tl" x="${W - R + 8}" y="${f1((Math.abs(tgtY - lastY) < 14 ? (tgtY > lastY ? lastY + 15 : lastY - 15) : tgtY) + 4)}">Target ${esc(pct(tgt, 0))}</text>` : '';
  const dots = pts.map((p, i) => (p.v == null ? '' : `<circle class="dt" cx="${f1(X(i))}" cy="${f1(Y(p.v))}" r="4"/>`)).join('');
  const step = n > 1 ? iw / (n - 1) : iw;
  const hits = pts.map((p, i) => `<g class="hp" data-tt="${esc(lab(p))}: ${esc(p.v == null ? 'no value' : mt.fmt(p.v))}${p.page ? ' (this page)' : ''}"><rect class="hit" x="${f1(X(i) - step / 2)}" y="${T}" width="${f1(step)}" height="${ih}"/><line class="xh" x1="${f1(X(i))}" x2="${f1(X(i))}" y1="${T}" y2="${T + ih}"/>${p.v == null ? '' : `<circle class="hd" cx="${f1(X(i))}" cy="${f1(Y(p.v))}" r="6"/>`}</g>`).join('');
  const vl = `<text class="vl" x="${f1(X(li) + 10)}" y="${f1(lastY + 4)}">${esc(mt.fmt(last.v))}</text>`;
  return `<svg class="trendsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(mt.label)} by month: ${esc(pts.map(p => `${lab(p)} ${p.v == null ? 'no value' : mt.fmt(p.v)}`).join(', '))}">${grid}${tl}<path class="ln" d="${d}"/>${dots}${xl}${vl}${hits}</svg>`;
}
function agentHistoryHtml(q) {
  const { months } = histIndex(), H = histFor(q).filter(x => x.r), saved = Object.keys(state.history).sort();
  if (!H.length) {
    const msg = saved.length ? `${esc(gname(q) || 'This person')} is not in the saved months (${esc(ymLabel(saved[0]))} to ${esc(ymLabel(saved[saved.length - 1]))}). Check the name and National ID, or add the missing months.` : 'No months are saved yet, so there is no history to show.';
    return `<section class="sec" id="phist"><h3>History</h3><p class="subtle">${msg}</p>${hdropHtml(!!saved.length)}</section>`;
  }
  const M = History.METRICS.filter(mt => PH.includes(mt.k) && !(mt.k === 'earned' && srHidden()) && H.some(x => History.valOf(x.r, mt) != null)).sort((a, b) => PH.indexOf(a.k) - PH.indexOf(b.k));
  const mt = M.find(x => x.k === state.phMetric) || M[0];
  const keys = months.map(x => x.key), i0 = keys.indexOf(H[0].key), i1 = keys.indexOf(H[H.length - 1].key);
  const byKey = new Map(H.map(x => [x.key, x])), range = months.slice(Math.max(0, i0), i1 + 1);
  const pts = range.map(x => ({ key: x.key, v: byKey.has(x.key) ? History.valOf(byKey.get(x.key).r, mt) : null, page: !!x.rec.page }));
  const TM = usedMetrics(H.map(x => x.r));
  const noAdh = H.filter(x => !x.rec.rows.some(r => r.adh != null)).map(x => ymLabel(x.key));
  const table = `<details class="htable"><summary>Month by month table</summary><div class="tablewrap histtab"><table><thead><tr><th>Month</th>${TM.map(m => `<th class="r">${esc(m.label)}</th>`).join('')}</tr></thead>
    <tbody>${H.map(x => `<tr><td title="${esc(x.rec.src || '')}">${esc(ymLabel(x.key))}${x.rec.page ? ' <span class="pill">page</span>' : ''}</td>${TM.map(m => histCell(m, History.valOf(x.r, m))).join('')}</tr>`).join('')}</tbody></table></div></details>`;
  return `<section class="sec" id="phist"><div class="sechead"><h3>History <small>${plural(H.length, 'month')}</small></h3><span class="spacer"></span><button class="btn sm" data-phexport><svg width="14" height="14" aria-hidden="true"><use href="#i-down"/></svg>Export history</button></div>
    <div class="seg sm phm" role="group" aria-label="History metric">${M.map(x => `<button data-phm="${x.k}" aria-pressed="${x.k === mt.k}">${esc(PH_SHORT[x.k] || x.label)}</button>`).join('')}</div>
    <figure class="trend"><figcaption>${esc(mt.label)} by month${mt.k === 'adh' ? ` · target ${esc(pct(state.settings.target, 0))}` : ''}</figcaption>${trendSvg(pts, mt)}</figure>
    ${table}${noAdh.length ? `<p class="hint">No adherence in the ${esc(noAdh.join(', '))} file${noAdh.length > 1 ? 's' : ''} (the tabs are empty).</p>` : ''}</section>`;
}
async function exportAgentHistory(pid) {
  const q = state.roster.find(x => x._id === pid); if (!q) return;
  const H = histFor(q).filter(x => x.r); if (!H.length) { toast('No history for this agent yet. Drop the monthly incentive files first.'); return; }
  const pp = effP(pid) || q, nm = gname(pp), id = Core.cleanId(pp.nid) || '', M = usedMetrics(H.map(x => x.r));
  const S = new Writer2.Styles(), Sh = Writer2.Sheet;
  const hd = S.get({ font: { b: true, color: 'FFFFFFFF' }, fill: 'FF1F3864', border: 'FFFFFFFF', align: { h: 'center', wrap: true } });
  const lb = S.get({ font: { b: true }, fill: 'FFD9E1F2', align: { h: 'left' } }), tx = S.get({ font: {}, align: { h: 'left' } }), nmS = S.get({ font: {}, align: { h: 'center' } });
  const pc = S.get({ font: {}, align: { h: 'center' }, numFmt: '0.00%' }), tot = S.get({ font: { b: true }, fill: 'FFF2F2F2', align: { h: 'center' } }), totP = S.get({ font: { b: true }, fill: 'FFF2F2F2', align: { h: 'center' }, numFmt: '0.00%' });
  const W = new Sh('History'); W.tab = 'FF1F3864';
  [['Name (Genesys)', nm], ['Roster name', q.name], ['National ID', id], ['Brand', q.brand || ''], ['Team', `${q.team || ''}${DEP_NAMES[q.team] ? ' – ' + DEP_NAMES[q.team] : ''}`]].forEach(([k, v], i) => { W.set(i + 1, 1, k, lb); W.set(i + 1, 2, v, tx); });
  const r0 = 7, HD = ['Month', ...M.map(xlLabel), 'Source'];
  HD.forEach((h, j) => { W.set(r0, j + 1, h, hd); W.width(j + 1, j === 0 ? 16 : j === HD.length - 1 ? 40 : 12); });
  W.width(2, 30);
  H.forEach((x, i) => {
    const r = r0 + 1 + i; W.set(r, 1, ymLabel(x.key), tx);
    M.forEach((m, j) => { const v = History.valOf(x.r, m); W.set(r, 2 + j, v == null ? null : v, PCTK.has(m.k) ? pc : nmS); });
    W.set(r, 2 + M.length, x.rec.src || '', tx);
  });
  const rt = r0 + 1 + H.length, a = r0 + 1, b = rt - 1;
  W.set(rt, 1, 'Average / total', tot);
  M.forEach((m, j) => {
    const c = 2 + j, vals = H.map(x => History.valOf(x.r, m)).filter(v => v != null), ref = `${Core.colName(c)}${a}:${Core.colName(c)}${b}`;
    const v = vals.length ? (m.total === 'avg' ? vals.reduce((s, x) => s + x, 0) / vals.length : vals.reduce((s, x) => s + x, 0)) : '';
    W.set(rt, c, v, PCTK.has(m.k) ? totP : tot, m.total === 'avg' ? `IFERROR(AVERAGE(${ref}),"")` : `IF(COUNT(${ref})=0,"",SUM(${ref}))`);
  });
  W.freeze = [r0 + 1, 2]; W.logoAt(4, 1, 52, 8, 4);
  const bytes = await Writer2.pack([W], S, {}, { logo: await xlLogo() });
  await save(`History - ${nm.replace(/[\\/:*?"<>|]/g, '')} - ${ymLabel(H[0].key)} to ${ymLabel(H[H.length - 1].key)}.xlsx`, new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}

// ---- hover profile: point at any agent to see who they are and their numbers
function sparkHtml(q) {
  const H = histFor(q).filter(x => x.r); if (H.length < 2) return '';
  let mt = History.METRICS.find(x => x.k === 'adh'), V = H.map(x => ({ key: x.key, v: History.valOf(x.r, mt) })).filter(x => x.v != null);
  if (V.length < 2) { mt = History.METRICS.find(x => x.k === 'worked'); V = H.map(x => ({ key: x.key, v: History.valOf(x.r, mt) })).filter(x => x.v != null); }
  if (V.length < 2) return '';
  const W = 200, Hh = 40, P = 5, lo = Math.min(...V.map(x => x.v)), hi = Math.max(...V.map(x => x.v)), sp = hi - lo || 1;
  const X = i => P + (i * (W - 2 * P)) / (V.length - 1), Y = v => Hh - P - ((v - lo) / sp) * (Hh - 2 * P), f = v => Math.round(v * 10) / 10;
  const last = V[V.length - 1];
  return `<div class="pspark"><svg viewBox="0 0 ${W} ${Hh}" width="${W}" height="${Hh}" aria-hidden="true"><polyline points="${V.map((x, i) => `${f(X(i))},${f(Y(x.v))}`).join(' ')}"/><circle cx="${f(X(V.length - 1))}" cy="${f(Y(last.v))}" r="3.5"/></svg>
    <span><b>${esc(mt.fmt(last.v))}</b><small>${esc(mt.label)}<br>${esc(ymLabel(V[0].key))} – ${esc(ymLabel(last.key))}</small></span></div>`;
}
function popHtml(pid) {
  const p = effP(pid); if (!p) return '';
  const { m, K, c, under } = agentNums(pid), set = state.settings, nm = gname(p) || 'New person', id = Core.cleanId(p.nid), on = p.status !== 'Inactive';
  const cells = [];
  if (m) {
    cells.push(['Adherence', m.avg == null ? '<b>–</b>' : m.avg < set.target ? belowB(m.avg, pct(m.avg)) : `<b>${pct(m.avg)}</b>`]);
    if (under != null) cells.push(['Days under target', `<b>${under}</b>`]);
    cells.push(['AHT', `<b>${mss(m.aht)}</b>`]);
    if (m.inDed) cells.push(['Deduction', `<b>${m.ded ?? 0} min</b>`]);
  }
  if (c) { const at = attOf(pid), sa = at ? attSA(at.days) : null; cells.push([sa ? 'Scheduled / actual' : 'Worked days', `<b>${sa ? `${sa.sched} / ${sa.actual}` : c.worked}</b>`]); cells.push(['Absent', `<b>${c.absent}</b>`]); cells.push(['Tardy', `<b>${Math.round(c.tardyMin)} min</b>`]); }
  if (K) { cells.push(['Final %', `<b>${pct1(K.res.finalPct)}</b>`]); if (!srHidden()) cells.push(['Earned', `<b>${K.res.earned == null ? '–' : srWhole(K.res.earned) + ' SR'}</b>`]); }
  if (m && m.wf) cells.push(['Exceptions', `<b>${m.wf.exc}</b>`]);
  if (m && m.pf) { cells.push([m.pf.ans != null ? 'Answered' : 'Handled', `<b>${n0(m.pf.ans ?? m.pf.hnd)}</b>`]); cells.push(['Avg handle', `<b>${tms(m.pf.pAht)}</b>`]); }
  const q = state.roster.find(x => x._id === pid) || p;
  return `<div class="ph"><span class="av" aria-hidden="true"${avStyle(nm)}>${esc(initials(nm))}</span><div class="pwho"><b dir="auto">${esc(nm)}</b>${spvLine(pid)}<small dir="auto">${normSpace(p.sys) && normName(p.sys) !== normName(p.name) ? 'Roster: ' + esc(p.name) : esc(DEP_NAMES[p.team] || '')}</small></div><span class="stt${on ? ' on' : ''}">${on ? 'Active' : 'Inactive'}</span></div>
    <dl class="pfx"><div><dt>National ID</dt><dd class="num">${id ? esc(id) : '<span class="warnline">Missing</span>'}</dd></div><div><dt>Brand</dt><dd>${esc(p.brand || '–')}</dd></div><div><dt>Team</dt><dd>${esc(p.team || '–')}</dd></div></dl>
    ${cells.length ? `<div class="pmx">${cells.map(([l, v]) => `<div>${v}<span>${esc(l)}</span></div>`).join('')}</div>` : `<p class="subtle" style="margin:0">${state.ctx ? 'Not in this month\'s exports.' : 'No numbers yet for ' + esc(MONTH_LONG[state.m - 1]) + '.'}</p>`}
    ${sparkHtml(q)}<p class="phint">${m && !m.shown ? 'Hidden from the reports · ' : ''}Click for the full profile</p>`;
}
const pop = $('pop'); let popTimer = 0, popAnchor = null, mouseXY = [0, 0];
function showPop(a) {
  const pid = a.dataset.agent; if (!pid || openId || !a.isConnected) return;
  const html = state.ws !== 'build' ? popHtmlWs(pid) : popHtml(pid); if (!html) return;
  pop.innerHTML = html; pop.hidden = false; popAnchor = a; a.setAttribute('aria-describedby', 'pop');
  const r = a.getBoundingClientRect(), w = pop.offsetWidth, h = pop.offsetHeight, vw = innerWidth, vh = innerHeight;
  let x, y;
  if (r.width > 420) { x = Math.min(vw - w - 10, Math.max(10, mouseXY[0] + 18)); y = r.bottom + 8; if (y + h > vh - 10) y = r.top - h - 8; }
  else { x = r.right + 12; if (x + w > vw - 10) x = r.left - w - 12; if (x < 10) { x = Math.min(vw - w - 10, Math.max(10, r.left)); y = r.bottom + 8; if (y + h > vh - 10) y = r.top - h - 8; } else y = r.top; }
  pop.style.left = Math.round(x) + 'px'; pop.style.top = Math.round(Math.max(10, Math.min(vh - h - 10, y))) + 'px';
  pop.classList.remove('in'); void pop.offsetWidth; pop.classList.add('in');
}
function hidePop() { clearTimeout(popTimer); if (popAnchor) popAnchor.removeAttribute('aria-describedby'); popAnchor = null; pop.hidden = true; }

// ---- performance: the Agent Performance Summary with all its columns
const tms = s => (s == null ? '–' : s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor((Math.round(s) % 3600) / 60)).padStart(2, '0')}:${String(Math.round(s) % 60).padStart(2, '0')}` : mss(s));
const n0 = v => (v == null ? '–' : Math.round(v).toLocaleString('en-US')), pr1 = v => (v == null ? '–' : (v * 100).toFixed(1) + '%');
// key: label, format, which way is better (1 higher, -1 lower, 0 neither), how a group adds up
const PFM = {
  ans: ['Answered', n0, 1, 'sum'], hnd: ['Handled', n0, 1, 'sum'], pAht: ['Avg handle', tms, -1, 'w'], talk: ['Avg talk', tms, 0, 'w'], hold: ['Avg hold', tms, -1, 'w'],
  acw: ['Avg ACW', tms, -1, 'w'], heldR: ['Hold rate', pr1, -1, 'r'], xferR: ['Transfer rate', pr1, -1, 'r'], out: ['Outbound', n0, 0, 'sum'],
};
const PF_COLS = ['ans', 'hnd', 'pAht', 'talk', 'hold', 'acw', 'heldR', 'xferR', 'out'];
const pfVal = (r, k) => (!r ? null : k === 'heldR' ? (r.hnd ? (r.held || 0) / r.hnd : null) : k === 'xferR' ? (r.hnd ? (r.xfer || 0) / r.hnd : null) : r[k] ?? null);
/** a group's numbers: counts added up, times weighted the way Genesys works them out (handle by handled, talk by answered, hold by held, ACW by ACW count) */
function perfAgg(rows) {
  const S = k => rows.reduce((a, r) => a + (r[k] || 0), 0), has = k => rows.some(r => r[k] != null);
  const w = (k, c) => { let s = 0, n = 0; for (const r of rows) if (r[k] != null && r[c]) { s += r[k] * r[c]; n += r[c]; } return n ? s / n : null; };
  let as = 0, an = 0; for (const r of rows) if (r.tAcw != null && r.acw) { as += r.tAcw; an += r.tAcw / r.acw; }
  const hnd = S('hnd');
  return { n: rows.length, ans: has('ans') ? S('ans') : null, hnd: has('hnd') ? hnd : null, pAht: w('pAht', 'hnd'), talk: w('talk', 'ans'), hold: w('hold', 'held'), acw: an ? as / an : w('acw', 'hnd'),
    heldR: hnd ? S('held') / hnd : null, xferR: hnd ? S('xfer') / hnd : null, out: has('out') ? S('out') : null };
}
/** the team's per-person figure to compare one agent with: counts per person, times and rates for the whole team */
function perfTeam(team) {
  const L = (state.model || []).filter(m => m.shown && m.pf && (m.p.team || '') === (team || '')).map(m => m.pf);
  if (!L.length) return null;
  const a = perfAgg(L); for (const k of ['ans', 'hnd', 'out']) if (a[k] != null) a[k] = a[k] / L.length; return a;
}
/** better or worse than the team: 'good', 'bad' or '' when it is close (within 15%), neither way is better,
    or the person handled too few conversations (under PF_MIN) for a fair comparison */
const PF_MIN = 50;
function perfVs(k, v, t, row) {
  const dir = PFM[k][2]; if (!dir || v == null || t == null || !t || !row || (row.hnd || 0) < PF_MIN) return '';
  const rel = (v - t) / t; if (Math.abs(rel) < 0.15) return '';
  return rel * dir > 0 ? 'good' : 'bad';
}
const pfMedia = s => String(s || '').split(/;\s*|\s*\|\s*/).filter(Boolean).join(', ');
function perfCardHtml(shown) {
  const PF = state.perf, ML = `${MONTH_LONG[state.m - 1]} ${state.y}`;
  if (!PF) return `<div class="card perfcard"><h2>Performance</h2><p class="cap">Drop the Agent Performance Summary export with all its columns on Import to see each employee's performance for ${esc(ML)} here. Exports of past months go to the history.</p><p class="hint">${esc(GX.perf)}</p></div>`;
  const teams = teamOrder(shown.filter(m => m.pf).map(m => m.p.team || ''));
  if (state.pfTeam && !teams.includes(state.pfTeam)) state.pfTeam = '';
  const L = shown.filter(m => m.pf && (!state.pfTeam || (m.p.team || '') === state.pfTeam)), miss = shown.filter(m => !m.pf && (!state.pfTeam || (m.p.team || '') === state.pfTeam));
  const A = perfAgg(L.map(m => m.pf)), TA = new Map(teams.map(t => [t, perfTeam(t)]));
  const sk = PFM[state.pfSort] || state.pfSort === 'name' ? state.pfSort : 'ans', dir = state.pfDir === 'asc' ? 1 : -1;
  const sorted = L.slice().sort((a, b) => {
    if (sk === 'name') return dir * a.exp.localeCompare(b.exp);
    const x = pfVal(a.pf, sk), y = pfVal(b.pf, sk); return (x == null) - (y == null) || dir * ((x ?? 0) - (y ?? 0)) || a.exp.localeCompare(b.exp);
  });
  const stat = (k, sub) => `<div><b>${esc(PFM[k][1](A[k]))}</b><span>${esc(PFM[k][0])}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  const teamRowsHtml = [...teams.filter(t => !state.pfTeam || t === state.pfTeam).map(t => [t || 'No team', perfAgg(shown.filter(m => m.pf && (m.p.team || '') === t).map(m => m.pf))]), ...(state.pfTeam ? [] : [['All', perfAgg(shown.filter(m => m.pf).map(m => m.pf))]])]
    .map(([t, a]) => `<tr${t === 'All' ? ' class="tot"' : ''}><td>${esc(t)}</td><td class="r">${a.n}</td>${['ans', 'hnd', 'pAht', 'talk', 'hold', 'acw', 'heldR', 'xferR'].map(k => `<td class="r num">${esc(PFM[k][1](a[k]))}</td>`).join('')}</tr>`).join('');
  const th = (k, l) => `<th class="${k === 'name' ? '' : 'r'}"><button class="linkbtn" data-pfsort="${k}" aria-label="Sort by ${esc(l)}">${esc(l)}${sk === k ? (dir < 0 ? ' ↓' : ' ↑') : ''}</button></th>`;
  const agentRows = sorted.map(m => {
    const t = TA.get(m.p.team || '');
    return `<tr><td><button class="linkbtn nm" data-open="${esc(m.p._id)}" data-agent="${esc(m.p._id)}" dir="auto">${esc(m.exp)}</button></td><td>${esc(m.p.team || '')}</td>${PF_COLS.map(k => {
      const v = pfVal(m.pf, k), c = perfVs(k, v, t && t[k], m.pf);
      return `<td class="r num ${c}"${c ? ` title="${c === 'good' ? 'Better' : 'Worse'} than the ${esc(m.p.team || '')} average (${esc(PFM[k][1](t[k]))})"` : ''}>${esc(PFM[k][1](v))}${c ? `<span class="sr"> (${c === 'good' ? 'better' : 'worse'} than the team)</span>` : ''}</td>`;
    }).join('')}</tr>`;
  }).join('');
  const notOn = PF.rows.length - shown.filter(m => m.pf).length;
  return `<div class="card perfcard"><div class="cardhead"><div><h2>Performance</h2><p class="cap">${esc(ML)} from ${PF.src === 'the history' ? 'the history' : 'the Agent Performance Summary'}${PF.media ? ` (${esc(pfMedia(PF.media))})` : ''}${PF.full ? '' : ', part of the month'}. People in the reports only.</p></div>
      <div class="toolbar"><select class="cell" data-pfteam aria-label="Team"><option value="">All teams</option>${teams.map(t => `<option value="${esc(t)}"${t === state.pfTeam ? ' selected' : ''}>${esc(t || 'No team')}${DEP_NAMES[t] ? ' – ' + esc(DEP_NAMES[t]) : ''}</option>`).join('')}</select></div></div>
    <div class="pfstats">${stat('ans', `${plural(L.length, 'person', 'people')}`)}${stat('hnd')}${stat('pAht', 'weighted by handled')}${stat('hold', 'per held conversation')}${stat('acw')}${stat('xferR', 'transferred ÷ handled')}</div>
    <div style="overflow-x:auto"><table class="teamtab pfteam"><thead><tr><th>Team</th><th class="r">People</th>${['ans', 'hnd', 'pAht', 'talk', 'hold', 'acw', 'heldR', 'xferR'].map(k => `<th class="r">${esc(PFM[k][0])}</th>`).join('')}</tr></thead><tbody>${teamRowsHtml}</tbody></table></div>
    <details class="pfall"${state.pfOpen ? ' open' : ''}><summary>Every employee <span class="pill">${L.length}</span></summary>
      <p class="hint">Green is at least 15% better than the team, red at least 15% worse (only for people with ${PF_MIN} or more handled); select a column to sort.${miss.length ? ` Not in the export: ${esc(miss.slice(0, 6).map(m => m.exp).join(', '))}${miss.length > 6 ? ` and ${miss.length - 6} more` : ''}.` : ''}${notOn > 0 ? ` ${plural(notOn, 'agent')} in the export ${notOn === 1 ? 'is' : 'are'} not in the reports (other teams), so left out.` : ''}</p>
      <div class="tablewrap pftab"><table><thead><tr>${th('name', 'Name')}<th>Team</th>${PF_COLS.map(k => th(k, PFM[k][0])).join('')}</tr></thead><tbody>${agentRows || `<tr><td colspan="${PF_COLS.length + 2}" class="empty">Nobody in this team is in the export.</td></tr>`}</tbody></table></div></details></div>`;
}
function perfSectionHtml(m) {
  const PF = state.perf; if (!PF || !m) return '';
  const ML = `${MON[state.m - 1]} ${state.y}`;
  if (!m.pf) return `<section class="sec" id="pperf"><h3>Performance <small>${esc(ML)}</small></h3><p class="subtle">Not in the performance export for ${esc(ML)}. Check the Genesys name above, and that the export was not filtered to a queue or a division this person is not in.</p></section>`;
  const t = perfTeam(m.p.team || ''), team = m.p.team || 'team';
  const cell = k => {
    const v = pfVal(m.pf, k), tv = t ? t[k] : null, c = perfVs(k, v, tv, m.pf), rel = v != null && tv ? (v - tv) / tv : null;
    const vs = tv == null ? '' : `${team} ${['ans', 'hnd', 'out'].includes(k) ? 'avg' : ''} ${PFM[k][1](tv)}${rel != null && Math.abs(rel) >= 0.005 ? ` · ${rel > 0 ? '▲' : '▼'} ${Math.abs(rel * 100).toFixed(0)}%` : ''}`;
    return `<div class="${c}"><span>${esc(PFM[k][0])}</span><b>${esc(PFM[k][1](v))}</b><small>${esc(vs.replace(/\s+/g, ' '))}${c ? `<span class="sr">, ${c === 'good' ? 'better' : 'worse'} than the team</span>` : ''}</small></div>`;
  };
  return `<section class="sec" id="pperf"><div class="sechead"><h3>Performance <small>${esc(ML)}${PF.media ? ' · ' + esc(pfMedia(PF.media)) : ''}</small></h3></div>
    <div class="pfgrid">${PF_COLS.map(cell).join('')}</div>
    <p class="hint">Compared with the ${esc(team)} average for the month. Green is at least 15% better, red at least 15% worse${(m.pf.hnd || 0) < PF_MIN ? ` (not marked: fewer than ${PF_MIN} handled)` : ''}. Held ${n0(m.pf.held || 0)} · transferred ${n0(m.pf.xfer || 0)}.</p></section>`;
}

// ---- workforce and exceptions: the Daily WFM & Performance Review's measures for each employee, over the month
const hmin = v => { if (v == null) return '–'; const t = Math.round(v); return t >= 60 ? `${Math.floor(t / 60)}h ${String(t % 60).padStart(2, '0')}m` : `${t}m`; };
const wdName = d => String(Core.weekday(state.y, state.m, d) || '');
const clock = t => { if (t == null) return '–'; const d = new Date(t); return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`; };
/** what to follow up, in the daily review's words, for the month */
function wfReasons(w, m) {
  const T = WF_T(), out = [];
  if (w.absent) out.push(`${plural(w.absent, 'day')} with no sign-on`);
  if (w.late) out.push(`${plural(w.late, 'late sign-on')}, ${hmin(w.lateMin)} in all`);
  if (w.short) out.push(`${plural(w.short, 'day')} short of shift, ${hmin(w.shortMin)}`);
  if (w.lowAdh) out.push(`${plural(w.lowAdh, 'day')} under ${pct(T.adhTarget, 0)} adherence`);
  if (w.off) out.push(`${plural(w.off, 'day')} worked outside the published schedule`);
  if (w.highAht != null) out.push(`${mss(w.highAht)} AHT${m && m.pf && (m.pf.ans ?? m.pf.hnd) != null ? ` over ${n0(m.pf.ans ?? m.pf.hnd)} calls` : ''}`);
  if (w.highHold != null) out.push(`${mss(w.highHold)} hold per call`);
  if (w.rona != null) out.push(`${w.rona} no-answer alerts`);
  return out;
}
const WFC = {   // key: label, value, format, which way is better
  shifts: ['Shifts', w => w.shifts, String, 0], worked: ['Worked', w => w.worked, String, 0], absent: ['No sign-on', w => w.absent, String, -1],
  late: ['Late sign-ons', w => w.late, String, -1], lateMin: ['Late time', w => w.lateMin, hmin, -1], short: ['Short of shift', w => w.short, String, -1],
  shortMin: ['Short time', w => w.shortMin, hmin, -1], brk: ['Break changes', w => w.brk, String, 0], logged: ['Signed on', w => w.logged, hmin, 0],
  occ: ['Occupancy', w => w.occ, pr1, 0], lowAdh: ['Days < target', w => w.lowAdh, String, -1], exc: ['Exceptions', w => w.exc, String, -1], score: ['Follow-up score', w => w.score, v => (v == null ? '–' : v.toFixed(1)), -1],
};
const WF_COLS = ['shifts', 'worked', 'absent', 'late', 'lateMin', 'short', 'shortMin', 'brk', 'logged', 'occ', 'lowAdh', 'exc', 'score'];
function wfAgg(L) {
  const S = k => L.reduce((a, m) => a + (m.wf[k] || 0), 0);
  let h = 0, lg = 0; for (const m of L) if (m.wf.occ != null) { h += m.wf.occ * m.wf.logged; lg += m.wf.logged; }
  return { n: L.length, shifts: S('shifts'), worked: S('worked'), absent: S('absent'), late: S('late'), lateMin: S('lateMin'), short: S('short'), shortMin: S('shortMin'), brk: S('brk'), brkMin: S('brkMin'),
    logged: S('logged'), occ: lg ? h / lg : null, lowAdh: S('lowAdh'), exc: S('exc'), withAbs: L.filter(m => m.wf.absent).length, withExc: L.filter(m => m.wf.exc).length };
}
function wfCardHtml(shown) {
  if (!state.slots.schedule || !state.slots.timeline) return `<div class="card wfcard"><h2>Workforce and exceptions</h2><p class="cap">Add the Schedule and Agent Status Timeline exports to see, for every employee, the Daily WFM &amp; Performance Review's measures added up for the month: no sign-on, late sign-on, short of shift, break changes, time signed on, occupancy and the follow-up ranking.</p><p class="hint">${esc(GX.schedule)} ${esc(GX.timeline)}</p></div>`;
  const all = shown.filter(m => m.wf), teams = teamOrder(all.map(m => m.p.team || ''));
  if (state.wfTeam && !teams.includes(state.wfTeam)) state.wfTeam = '';
  const L = all.filter(m => !state.wfTeam || (m.p.team || '') === state.wfTeam), A = wfAgg(L), TH = WF_T(), ML = `${MONTH_LONG[state.m - 1]} ${state.y}`;
  if (!all.length) return `<div class="card wfcard"><h2>Workforce and exceptions</h2><p class="cap">Nobody in the reports has a schedule in ${esc(ML)}.</p></div>`;
  const tile = (b, l, sub, warn) => `<div class="${warn ? 'warn' : ''}"><b>${esc(b)}</b><span>${esc(l)}</span>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  const cov = A.shifts ? A.worked / A.shifts : null;
  const tiles = tile(String(A.shifts), 'Shifts scheduled', plural(A.n, 'person', 'people')) + tile(String(A.worked), 'Worked', cov == null ? '' : `${pr1(cov)} covered`, cov != null && cov < 0.95)
    + tile(String(A.absent), 'No sign-on', A.absent ? `${plural(A.withAbs, 'person', 'people')}` : 'none', A.absent > 0) + tile(String(A.late), 'Late sign-ons', `${hmin(A.lateMin)} in all`, A.late > 0)
    + tile(String(A.short), 'Short of shift', `${hmin(A.shortMin)} lost`, A.short > 0) + tile(String(A.brk), 'Break changes', `${hmin(A.brkMin)} moved`)
    + tile(pr1(A.occ), 'Occupancy', 'handle time over time signed on') + tile(String(A.exc), 'Exceptions', `across ${plural(A.withExc, 'person', 'people')}`, A.exc > 0);
  const teamRows = [...teams.filter(t => !state.wfTeam || t === state.wfTeam).map(t => [t || 'No team', wfAgg(all.filter(m => (m.p.team || '') === t))]), ...(state.wfTeam ? [] : [['All', wfAgg(all)]])]
    .map(([t, a]) => `<tr${t === 'All' ? ' class="tot"' : ''}><td>${esc(t)}</td><td class="r">${a.n}</td><td class="r num">${a.shifts}</td><td class="r num">${a.worked}</td><td class="r num">${a.shifts ? pr1(a.worked / a.shifts) : '–'}</td><td class="r num">${a.absent}</td><td class="r num">${a.late}</td><td class="r num">${hmin(a.lateMin)}</td><td class="r num">${a.short}</td><td class="r num">${a.brk}</td><td class="r num">${pr1(a.occ)}</td><td class="r num">${a.exc}</td></tr>`).join('');
  const top = L.filter(m => m.wf.score > 0).sort((a, b) => b.wf.score - a.wf.score).slice(0, 10);
  const follow = top.length ? `<ol class="wffollow">${top.map(m => `<li><button class="linkbtn nm" data-open="${esc(m.p._id)}" data-agent="${esc(m.p._id)}" dir="auto">${esc(m.exp)}</button><span class="chip">${esc(m.p.team || '–')}</span><span class="why">${esc(wfReasons(m.wf, m).join(' · '))}</span></li>`).join('')}</ol>` : '<p class="subtle">Nothing to follow up this month.</p>';
  const sk = WFC[state.wfSort] || state.wfSort === 'name' ? state.wfSort : 'score', dir = state.wfDir === 'asc' ? 1 : -1;
  const sorted = L.slice().sort((a, b) => sk === 'name' ? dir * a.exp.localeCompare(b.exp) : (() => { const x = WFC[sk][1](a.wf), y = WFC[sk][1](b.wf); return (x == null) - (y == null) || dir * ((x ?? 0) - (y ?? 0)) || a.exp.localeCompare(b.exp); })());
  const th = (k, l) => `<th class="${k === 'name' ? '' : 'r'}"><button class="linkbtn" data-wfsort="${k}" aria-label="Sort by ${esc(l)}">${esc(l)}${sk === k ? (dir < 0 ? ' ↓' : ' ↑') : ''}</button></th>`;
  const rows = sorted.map(m => `<tr><td><button class="linkbtn nm" data-open="${esc(m.p._id)}" data-agent="${esc(m.p._id)}" dir="auto">${esc(m.exp)}</button></td><td>${esc(m.p.team || '')}</td>${WF_COLS.map(k => { const v = WFC[k][1](m.wf), bad = WFC[k][3] < 0 && v > 0 && k !== 'score'; return `<td class="r num${bad ? ' bad' : ''}">${esc(WFC[k][2](v))}</td>`; }).join('')}</tr>`).join('');
  return `<div class="card wfcard"><div class="cardhead"><div><h2>Workforce and exceptions</h2><p class="cap">${esc(ML)}, each scheduled day judged with the Daily WFM &amp; Performance Review's rules, then added up per employee: late after ${TH.tardyAfter} min, no sign-on after ${TH.absentAfter} min, short of shift from ${TH.shortfall} min, adherence target ${pct(TH.adhTarget, 0)}, AHT ceiling ${mss(TH.ahtCeil)}, high hold ${TH.holdMax}s, at least ${TH.minCalls} calls. Leave days are left out.</p></div>
      <div class="toolbar"><select class="cell" data-wfteam aria-label="Team"><option value="">All teams</option>${teams.map(t => `<option value="${esc(t)}"${t === state.wfTeam ? ' selected' : ''}>${esc(t || 'No team')}${DEP_NAMES[t] ? ' – ' + esc(DEP_NAMES[t]) : ''}</option>`).join('')}</select></div></div>
    <div class="pfstats wfstats">${tiles}</div>
    <div style="overflow-x:auto"><table class="teamtab pfteam"><thead><tr><th>Team</th><th class="r">People</th><th class="r">Shifts</th><th class="r">Worked</th><th class="r">Covered</th><th class="r">No sign-on</th><th class="r">Late</th><th class="r">Late time</th><th class="r">Short</th><th class="r">Break chg.</th><th class="r">Occupancy</th><th class="r">Exceptions</th></tr></thead><tbody>${teamRows}</tbody></table></div>
    <div class="wfsplit"><div><h3 class="sub">Priority follow-up</h3><p class="hint">Ranked by the daily review's severity weights added up over the month; a no-sign-on day counts ${TH.absentWeight}.</p>${follow}</div></div>
    <details class="pfall wfall"${state.wfOpen ? ' open' : ''}><summary>Every employee <span class="pill">${L.length}</span></summary>
      <div class="tablewrap pftab"><table><thead><tr>${th('name', 'Name')}<th>Team</th>${WF_COLS.map(k => th(k, WFC[k][0])).join('')}</tr></thead><tbody>${rows}</tbody></table></div></details></div>`;
}
function wfSectionHtml(m) {
  if (!m || !state.slots.schedule || !state.slots.timeline) return '';
  const ML = `${MON[state.m - 1]} ${state.y}`;
  if (!m.wf) return `<section class="sec" id="pwf"><h3>Workforce and exceptions <small>${esc(ML)}</small></h3><p class="subtle">No scheduled shift in ${esc(ML)} in the Schedule export. ${esc(schedCover())}</p><p class="hint">${esc(GX.schedule)}</p></section>`;
  const w = m.wf, TH = WF_T(), peers = (state.model || []).filter(x => x.shown && x.wf && (x.p.team || '') === (m.p.team || '')).sort((a, b) => b.wf.score - a.wf.score);
  const rank = w.score > 0 ? peers.findIndex(x => x === m) + 1 : 0;
  const cell = (l, v, sub, c) => `<div class="${c || ''}"><span>${esc(l)}</span><b>${esc(v)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>`;
  const grid = cell('Shifts', String(w.shifts), w.leave ? `${plural(w.leave, 'leave day')} left out` : '') + cell('Worked', String(w.worked), w.shifts ? `${pr1(w.worked / w.shifts)} covered` : '', w.worked < w.shifts ? 'bad' : '')
    + cell('No sign-on', String(w.absent), '', w.absent ? 'bad' : '') + cell('Late sign-ons', String(w.late), w.late ? `${hmin(w.lateMin)} in all${w.excused ? ` · ${w.excused} excused` : ''}` : w.excused ? `${w.excused} excused` : '', w.late ? 'bad' : '')
    + cell('Short of shift', String(w.short), w.short ? `${hmin(w.shortMin)} lost` : '', w.short ? 'bad' : '') + cell('Break changes', String(w.brk), w.brk ? `${hmin(w.brkMin)} moved` : '')
    + cell('Signed on', hmin(w.logged), w.worked ? `${hmin(w.logged / w.worked)} per day worked` : '') + cell('Occupancy', pr1(w.occ), 'handle time over time signed on') + cell('Conformance', pr1(w.conf), 'scheduled time delivered')
    + cell(`Days under ${pct(TH.adhTarget, 0)}`, String(w.lowAdh), '', w.lowAdh ? 'bad' : '') + cell('Exceptions', String(w.exc), rank ? `#${rank} of ${peers.length} in ${m.p.team || 'the team'} for follow-up` : 'nothing to follow up', w.exc ? 'bad' : 'good');
  const reasons = wfReasons(w, m);
  const days = (m.wfDays || []).filter(r => !r.none);
  const what = r => {
    if (r.leave) return [`Leave · ${r.leave}`, ''];
    if (r.absent) return ['No sign-on', 'bad'];
    const x = [];
    if (r.late) x.push(`${r.late}m late`); if (r.excused) x.push(`${r.excused}m late, excused (${r.code})`);
    if (r.short) x.push(`${hmin(r.short)} short`); if (r.off) x.push('worked outside the schedule');
    if (r.brk) x.push(`${plural(r.brk, 'break change')}`);
    return [x.join(' · ') || (r.lowAdh != null ? 'Adherence under target' : 'On time'), r.late || r.short || r.lowAdh != null || r.off ? 'bad' : ''];
  };
  const dayRows = days.map(r => { const [t, c] = what(r); return `<tr class="${c}"><td>${esc(wdName(r.day).slice(0, 3))} ${r.day}</td><td class="num">${r.leave ? '–' : `${clock(r.start)}`}</td><td class="num">${r.leave || r.absent ? '–' : clock(r.firstOn)}</td><td class="num">${r.leave ? '–' : hmin(r.logged)}</td><td class="num${r.lowAdh != null ? ' low' : ''}">${r.leave || r.adh == null ? '–' : pct(r.adh, 1)}</td><td>${esc(t)}</td></tr>`; }).join('');
  return `<section class="sec" id="pwf"><div class="sechead"><h3>Workforce and exceptions <small>${esc(ML)} · daily review rules</small></h3></div>
    <div class="pfgrid wfgrid">${grid}</div>
    ${reasons.length ? `<p class="wfwhy"><b>To follow up:</b> ${esc(reasons.join(' · '))}</p>` : ''}
    <details class="wfdd"${state.wfDaysOpen ? ' open' : ''} data-wfdays><summary>Day by day <span class="pill">${plural(days.length, 'day')}</span></summary><div class="tablewrap histtab wfdays"><table><thead><tr><th>Day</th><th>Shift start</th><th>First sign-on</th><th>Signed on</th><th>Adherence</th><th>What happened</th></tr></thead><tbody>${dayRows}</tbody></table></div></details></section>`;
}

// ---- where each export comes from in Genesys Cloud (shown where a number is missing)
const GX = {
  schedule: 'In Genesys Cloud: Admin > Workforce Management > Schedules, open every schedule that touches the month, for every business unit, then Export > Activities. Drop all of them together; repeated rows are removed.',
  timeline: 'Analytics Workspace > Agent Status Summary view, set the month, all agents, then Export > Agent Status Timeline Details (one month per export).',
  perf: 'Analytics Workspace > Agents Performance Summary view, set the month, then Export with all columns (Answered, Handle, Avg Handle, Avg Talk, Avg Hold, Avg ACW, Total Talk, Total Hold, Total ACW, Held, Transferred, Outbound, Alert - No Answer).',
};
/** who the loaded schedule files cover, so a missing person is easy to explain */
function schedCover() {
  const S = state.slots.schedule; if (!S) return '';
  const names = new Set(S.dets.flatMap(d => d.data.segs.map(x => normName(x.name))));
  const teams = new Map();
  for (const p of rosterRows()) if (names.has(normName(normSpace(p.sys) ? p.sys : p.name))) { const k = `${p.brand || '–'} ${p.team || ''}`.trim(); teams.set(k, (teams.get(k) || 0) + 1); }
  const I = S.info, yr = I && I.lo != null && dd(I.lo).y !== dd(I.hi).y;
  return `The schedule loaded covers ${plural(names.size, 'agent')}${teams.size ? ` (${[...teams.entries()].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ')})` : ''}${I && I.lo != null ? ` from ${fmtDay(I.lo, yr)} to ${fmtDay(I.hi, yr)}` : ''}.`;
}

// ---- daily adherence, day by day, as an Excel file: one person, or everyone in the reports
async function exportDailyAdh(pid) {
  const m = state.byId.get(pid), q = state.roster.find(x => x._id === pid); if (!m || !q) return;
  const pp = effP(pid) || q, nm = gname(pp) || m.exp, Y = state.y, Mo = state.m, ND = Core.daysIn(Y, Mo), set = state.settings;
  const raw = m.adh ? (state.ctx.rawAdh.find(x => normName(x.name) === m.ek) || { days: [] }).days : [];
  const at = attOf(pid), wd = new Map((m.wfDays || []).map(r => [r.day, r]));
  const S = new Writer2.Styles(), W = new Writer2.Sheet('Daily adherence'); W.tab = 'FF1F3864';
  const hd = S.get({ font: { b: true, color: 'FFFFFFFF' }, fill: 'FF1F3864', border: 'FFFFFFFF', align: { h: 'center', wrap: true } });
  const lb = S.get({ font: { b: true }, fill: 'FFD9E1F2', align: { h: 'left' } }), tx = S.get({ font: {}, align: { h: 'left' } }), num = S.get({ font: {}, align: { h: 'center' } });
  const pc = S.get({ font: {}, align: { h: 'center' }, numFmt: '0.00%' }), pcBad = S.get({ font: { b: true, color: 'FFC00000' }, fill: 'FFFDE2E5', align: { h: 'center' }, numFmt: '0.00%' });
  const na = S.get({ font: { color: 'FF808080' }, align: { h: 'center' } }), off = S.get({ font: { color: 'FF808080' }, fill: 'FFF2F2F2', align: { h: 'left' } });
  const tot = S.get({ font: { b: true }, fill: 'FFF2F2F2', align: { h: 'center' } }), totP = S.get({ font: { b: true }, fill: 'FFF2F2F2', align: { h: 'center' }, numFmt: '0.00%' }), totL = S.get({ font: { b: true }, fill: 'FFF2F2F2', align: { h: 'left' } });
  const sa = at ? attSA(at.days) : null;
  [['Name (Genesys)', nm], ['Roster name', q.name], ['National ID', Core.cleanId(pp.nid) || ''], ['Brand', q.brand || ''], ['Team', `${q.team || ''}${DEP_NAMES[q.team] ? ' – ' + DEP_NAMES[q.team] : ''}`], ['Month', `${MONTH_LONG[Mo - 1]} ${Y}`],
    ['Scheduled / actual days', sa ? `${sa.sched} / ${sa.actual}${sa.why ? ' (' + sa.why + ')' : ''}` : m.wf ? `${m.wf.shifts} / ${m.wf.worked} (from the schedule)` : '']].forEach(([k, v], i) => { W.set(i + 1, 1, k, lb); W.set(i + 1, 2, v, tx); });
  const r0 = 9, HD = ['Date', 'Adherence', 'Counted', 'Status', 'Attendance', 'Sched. (min)', 'Actual (min)', 'Diff (min)', 'Shift start', 'First sign-on', 'Signed on (min)', 'Late (min)', 'Short (min)', 'Break changes', 'Notes'];
  HD.forEach((h, j) => { W.set(r0, j + 1, h, hd); W.width(j + 1, [16, 11, 11, 18, 13, 10, 10, 9, 10, 11, 11, 9, 9, 10, 44][j]); });
  W.width(2, 34);
  for (let d = 1; d <= ND; d++) {
    const r = r0 + d, i = d - 1, rv = raw[i] ?? null, cv = m.adh ? m.adh[i] : null, a = at ? at.days[i] : null, w = wd.get(d);
    const isOff = a === 'OFF' || (typeof a === 'string' && HOLIDAY_RE.test(a));
    W.set(r, 1, `${Core.weekday(Y, Mo, d)} ${d} ${MON[Mo - 1]}`, isOff ? off : tx);
    W.set(r, 2, rv, rv == null ? na : pc);
    if (cv != null) W.set(r, 3, cv, cv < set.target ? pcBad : pc); else W.set(r, 3, 'NA', na);
    W.set(r, 4, cv != null ? (cv < set.target ? 'Under target' : 'On target') : rv != null ? `NA: under ${pct(set.floor, 0)}` : m.adh ? 'NA: blank' : '', tx);
    W.set(r, 5, a == null ? '' : typeof a === 'number' ? `${a} min late` : a, isOff ? off : tx);
    const AX = m.actX || m.act, sv = m.sch ? m.sch[i] : null, av = AX ? AX[i] : null, df = m.diff ? m.diff[i] : null, xc = m.exc && (m.act || [])[i] !== av ? m.exc.exc[i] : null;   // the Actual with an exception's minutes (shown when it changed)
    W.set(r, 6, sv, num); W.set(r, 7, av, num); W.set(r, 8, df, num);
    if (w && !w.leave && !w.none) {
      W.set(r, 9, w.start != null ? clock(w.start) : '', num); W.set(r, 10, w.firstOn != null ? clock(w.firstOn) : '', num); W.set(r, 11, Math.round(w.logged || 0), num);
      W.set(r, 12, w.late ?? null, num); W.set(r, 13, w.short ?? null, num); W.set(r, 14, w.brk || null, num);
    }
    const notes = [!w ? '' : w.leave ? `Leave: ${w.leave}` : w.absent ? 'No sign-on' : [w.excused && `${w.excused} min late, excused (${w.code})`, w.off && 'worked outside the schedule'].filter(Boolean).join(' · '), xc != null ? `After the review: ${xc === 'day' ? 'the day' : xc + ' min'} counted as worked` : ''].filter(Boolean).join(' · ');
    W.set(r, 15, notes, tx);
  }
  const a1 = r0 + 1, b1 = r0 + ND, rt = b1 + 1, col = c => `${Core.colName(c)}${a1}:${Core.colName(c)}${b1}`;
  const vals = m.adh ? m.adh.filter(v => v != null) : [];
  W.set(rt, 1, 'Avr. / totals', totL); W.set(rt, 3, vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : '', totP, `IFERROR(AVERAGE(${col(3)}),"")`);
  W.set(rt + 1, 1, 'Days counted', totL); W.set(rt + 1, 3, vals.length, tot, `COUNT(${col(3)})`);
  W.set(rt + 2, 1, `Days under ${pct(set.target, 0)}`, totL); W.set(rt + 2, 3, vals.filter(v => v < set.target).length, tot, `COUNTIF(${col(3)},"<"&${set.target})`);
  [6, 7, 8, 11, 12, 13, 14].forEach(c => { const v = [...Array(ND).keys()].reduce((s, i) => { const x = c === 6 ? m.sch && m.sch[i] : c === 7 ? m.act && m.act[i] : c === 8 ? m.diff && m.diff[i] : (() => { const w = wd.get(i + 1); return !w || w.leave || w.none ? null : c === 11 ? Math.round(w.logged || 0) : c === 12 ? w.late : c === 13 ? w.short : w.brk || null; })(); return s + (x || 0); }, 0); W.set(rt, c, v, tot, `SUM(${col(c)})`); });
  W.freeze = [r0 + 1, 2]; W.logoAt(4, 1, 52, 8, 4);
  const bytes = await Writer2.pack([W], S, {}, { logo: await xlLogo() });
  await save(`Daily adherence - ${nm.replace(/[\\/:*?"<>|]/g, '')} - ${MON[Mo - 1]} ${Y}.xlsx`, new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}
async function exportDailyAdhAll() {
  if (!state.model) return;
  const L = state.model.filter(m => m.shown && m.adh), Y = state.y, Mo = state.m, ND = Core.daysIn(Y, Mo), set = state.settings;
  if (!L.length) { toast('No daily adherence to export yet.'); return; }
  const S = new Writer2.Styles(), W = new Writer2.Sheet('Daily adherence'); W.tab = 'FF1F3864';
  const hd = S.get({ font: { b: true, color: 'FFFFFFFF' }, fill: 'FF1F3864', border: 'FFFFFFFF', align: { h: 'center', wrap: true } }), ttl = S.get({ font: { sz: 16, b: true, color: 'FF000000' } });
  const tx = S.get({ font: {}, align: { h: 'left' } }), num = S.get({ font: {}, align: { h: 'center' } }), pc = S.get({ font: {}, align: { h: 'center' }, numFmt: '0.00%' });
  const pcBad = S.get({ font: { b: true, color: 'FFC00000' }, fill: 'FFFDE2E5', align: { h: 'center' }, numFmt: '0.00%' }), na = S.get({ font: { color: 'FF808080' }, align: { h: 'center' } });
  const totP = S.get({ font: { b: true }, fill: 'FFF2F2F2', align: { h: 'center' }, numFmt: '0.00%' }), tot = S.get({ font: { b: true }, fill: 'FFF2F2F2', align: { h: 'center' } });
  W.set(1, 1, `Daily adherence - ${MONTH_LONG[Mo - 1]} ${Y}`, ttl);
  const H = ['Name (Genesys)', 'National ID', 'Brand', 'Team', ...Array.from({ length: ND }, (_, i) => `${i + 1} ${Core.weekday(Y, Mo, i + 1).slice(0, 2)}`), 'Avr.', 'Days counted', `Days under ${pct(set.target, 0)}`, 'Sched. / actual days'];
  H.forEach((h, j) => { W.set(3, j + 1, h, hd); W.width(j + 1, j === 0 ? 30 : j === 1 ? 13 : j < 4 ? 9 : j < 4 + ND ? 7.5 : 11); });
  L.sort((a, b) => (DEP_ORDER.indexOf(a.p.team) + 1 || 99) - (DEP_ORDER.indexOf(b.p.team) + 1 || 99) || a.exp.localeCompare(b.exp));
  L.forEach((m, k) => {
    const r = 4 + k, pp = effP(m.p._id) || m.p, at = attOf(m.p._id), sa = at ? attSA(at.days) : null;
    W.set(r, 1, m.exp, tx); W.set(r, 2, Core.cleanId(pp.nid) || '', tx); W.set(r, 3, m.p.brand || '', num); W.set(r, 4, m.p.team || '', num);
    for (let i = 0; i < ND; i++) { const v = m.adh[i]; if (v == null) W.set(r, 5 + i, 'NA', na); else W.set(r, 5 + i, v, v < set.target ? pcBad : pc); }
    const a = Core.ref(r, 5), b = Core.ref(r, 4 + ND), vals = m.adh.filter(v => v != null);
    W.set(r, 5 + ND, vals.length ? vals.reduce((x, y) => x + y, 0) / vals.length : '', totP, `IFERROR(AVERAGE(${a}:${b}),"")`);
    W.set(r, 6 + ND, vals.length, tot, `COUNT(${a}:${b})`);
    W.set(r, 7 + ND, vals.filter(v => v < set.target).length, tot, `COUNTIF(${a}:${b},"<"&${set.target})`);
    W.set(r, 8 + ND, sa ? `${sa.sched} / ${sa.actual}` : m.wf ? `${m.wf.shifts} / ${m.wf.worked}` : '', num);
  });
  W.freeze = [4, 2]; W.filter = `A3:${Core.colName(H.length)}${3 + L.length}`; W.titleLogo();
  const bytes = await Writer2.pack([W], S, {}, { logo: await xlLogo() });
  await save(`Daily adherence - ${MON[Mo - 1]} ${Y}.xlsx`, new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
}

// ---- Preview: the employees, with this month's numbers
function ecardHtml(m) {
  const p = m.p, pp = effP(p._id) || p, nm = m.exp, K = state.kpi.get(p._id), id = Core.cleanId(pp.nid), below = m.avg != null && m.avg < state.settings.target;
  const w = m.wf, wfl = !state.review ? '' : !w ? '' : `<span class="wfl${w.exc ? '' : ' ok'}">${w.exc ? esc([w.absent && `${w.absent} no sign-on`, w.late && `${w.late} late`, w.short && `${w.short} short`, w.lowAdh && `${w.lowAdh} under target`, w.highAht != null && 'high AHT', w.highHold != null && 'high hold'].filter(Boolean).join(' · ')) : 'No exceptions this month'}<b>${w.exc ? plural(w.exc, 'exception') : ''}</b></span>`;
  const pfl = !state.perf ? '' : m.pf ? `<span class="astats pfl"><span><b>${n0(m.pf.ans ?? m.pf.hnd)}</b><i>${m.pf.ans != null ? 'Answered' : 'Handled'}</i></span><span><b>${tms(m.pf.pAht)}</b><i>Avg handle</i></span><span><b>${pr1(pfVal(m.pf, 'xferR'))}</b><i>Transfers</i></span></span>` : '<span class="pfl none">Not in the performance export</span>';
  return `<button class="ecard" data-open="${esc(p._id)}" data-agent="${esc(p._id)}" aria-label="${esc(nm)}, open the profile">
    <span class="atop"><span class="av" aria-hidden="true"${avStyle(nm)}>${esc(initials(nm))}</span><span class="who"><b dir="auto">${esc(nm)}</b>${spvLine(p._id)}<small>${esc(id || 'No National ID')} · ${esc(p.brand || '–')} · ${esc(p.team || '–')}</small></span></span>
    <span class="big">${m.avg == null ? '<b>–</b>' : below ? belowB(m.avg, pct(m.avg, 1)) : `<b>${pct(m.avg, 1)}</b>`}<i>Adherence</i></span>
    <span class="astats"><span><b>${K ? pct1(K.res.finalPct) : '–'}</b><i>Final</i></span>${srHidden() ? `<span><b>${K && K.res.elig ? (K.res.elig.ok ? 'Yes' : 'No') : '–'}</b><i>Eligible</i></span>` : `<span><b>${K ? srWhole(K.res.earned) ?? '–' : '–'}</b><i>Earned SR</i></span>`}<span><b>${m.inDed ? (m.ded ?? 0) : mss(m.aht)}</b><i>${m.inDed ? 'Ded. min' : 'AHT'}</i></span></span>${pfl}${wfl}</button>`;
}
function employeesHtml() {
  const L0 = state.model.filter(m => m.shown), teams = teamOrder(L0.map(m => m.p.team || ''));
  if (state.eTeam && !teams.includes(state.eTeam)) state.eTeam = '';
  const fin = m => { const K = state.kpi.get(m.p._id); return K ? K.res.finalPct : null; }, earn = m => { const K = state.kpi.get(m.p._id); return K ? K.res.earned : null; };
  const by = (f, dir) => (a, b) => { const x = f(a), y = f(b); return (x == null) - (y == null) || dir * ((x ?? 0) - (y ?? 0)) || a.exp.localeCompare(b.exp); };
  const SORTS = { name: ['Name', (a, b) => a.exp.localeCompare(b.exp)], adh: ['Lowest adherence first', by(m => m.avg, 1)], adhHi: ['Highest adherence first', by(m => m.avg, -1)], fin: ['Highest final % first', by(fin, -1)], ...(srHidden() ? {} : { earned: ['Most earned first', by(earn, -1)] }), ded: ['Most deduction first', by(m => (m.inDed ? m.ded : null), -1)],
    ...(state.review ? { exc: ['Most exceptions first', by(m => (m.wf ? m.wf.score : null), -1)] } : {}),
    ...(state.perf ? { ans: ['Most answered first', by(m => pfVal(m.pf, 'ans') ?? pfVal(m.pf, 'hnd'), -1)], pAht: ['Longest avg handle first', by(m => pfVal(m.pf, 'pAht'), -1)], xferR: ['Highest transfer rate first', by(m => pfVal(m.pf, 'xferR'), -1)] } : {}) };
  const s = SORTS[state.eSort] ? state.eSort : 'name';
  const L = L0.filter(m => !state.eTeam || (m.p.team || '') === state.eTeam).sort(SORTS[s][1]);
  return `<div class="card emps"><div class="cardhead"><div><h2>Employees</h2><p class="cap">${plural(L.length, 'person', 'people')} in the reports. Point at a card for a quick look; select it for the full profile.</p></div>
    <div class="toolbar"><select class="cell" data-eteam aria-label="Team"><option value="">All teams</option>${teams.map(t => `<option value="${esc(t)}"${t === state.eTeam ? ' selected' : ''}>${esc(t || 'No team')}${DEP_NAMES[t] ? ' – ' + esc(DEP_NAMES[t]) : ''}</option>`).join('')}</select>
    <select class="cell" data-esort aria-label="Sort">${Object.entries(SORTS).map(([k, [l]]) => `<option value="${k}"${k === s ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></div></div>
    <div class="egrid">${L.map(ecardHtml).join('') || '<p class="subtle">Nobody in this team.</p>'}</div></div>`;
}

// the report builder's own downloads (the WFM Daily Review's .eml, .html and .csv) go through the page's save, so they work here too
window.__mcSave = async (name, blob) => {
  let c = await saveRaw(name, blob);
  if (c === 'rejected_extension' || c === 'extension_not_enabled') {
    const zn = name.replace(/\.[^.]+$/, '') + '.zip';
    c = await saveRaw(zn, new Blob([await Core.writeZip([{ name, data: new Uint8Array(await blob.arrayBuffer()) }])], { type: 'application/zip' }));
    toast(c === 'ok' ? `Saved ${zn}. This view cannot save .${name.split('.').pop()} files directly, so it is inside the zip.` : saveMsg(c, zn)); return c === 'ok' ? 'zip' : c;
  }
  toast(saveMsg(c, name)); return c;   // the builder's own message may follow it (the WFM Daily Review's .eml says what to do next)
};
// ---- motion: views rise in, a thumb slides under the current tab and step, cards reveal as you scroll
function animIn(el) {
  if (!el || RM()) return;
  el.classList.remove('enter'); void el.offsetWidth; el.classList.add('enter'); introPlay(el);
  el.addEventListener('animationend', function done(e) { if (e.target === el) { el.classList.remove('enter'); el.removeEventListener('animationend', done); } });
}
function moveThumb(box, sel) {
  if (!box) return;
  let th = box.querySelector(':scope > .thumb');
  if (!th) { th = document.createElement('span'); th.className = 'thumb'; th.setAttribute('aria-hidden', 'true'); box.prepend(th); }
  const on = box.querySelector(sel);
  if (!on || on.hidden || !on.offsetWidth) { th.style.opacity = '0'; return; }
  const first = !th.dataset.on; th.dataset.on = '1';
  if (first) th.style.transition = 'none';
  th.style.opacity = '1'; th.style.width = on.offsetWidth + 'px'; th.style.height = on.offsetHeight + 'px';
  th.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
  if (first) { void th.offsetWidth; th.style.transition = ''; }
}
const thumbs = () => { moveThumb(document.querySelector('.steps'), '.step[aria-current="page"]'); moveThumb(document.querySelector('.tabs'), '.tab[aria-selected="true"]'); segThumbs(); };
/** every segmented control: a block slides from the chosen button to the next one (its last place is remembered, so it slides
    even when the control is drawn again) */
const segMem = new Map();
function segThumb(box) {
  if (!box || !box.isConnected) return;
  const on = box.querySelector(':scope > button[aria-pressed="true"]:not([hidden])'), key = box.id || box.getAttribute('aria-label') || box.className;
  let th = box.querySelector(':scope > .sthumb');
  if (!on || !on.offsetWidth) { if (th) th.style.opacity = '0'; return; }
  const g = { t: `translate(${on.offsetLeft}px, ${on.offsetTop}px)`, w: on.offsetWidth + 'px', h: on.offsetHeight + 'px' };
  if (!th) {
    th = document.createElement('span'); th.className = 'sthumb'; th.setAttribute('aria-hidden', 'true'); box.prepend(th);
    const was = segMem.get(key) || g; th.style.transition = 'none'; th.style.transform = was.t; th.style.width = was.w; th.style.height = was.h; void th.offsetWidth; th.style.transition = '';
  }
  box.classList.add('thumbed');
  th.style.opacity = '1'; th.style.transform = g.t; th.style.width = g.w; th.style.height = g.h; segMem.set(key, g);
}
function segThumbs() { if (RM()) return; document.querySelectorAll('.seg').forEach(b => { if (b.offsetParent !== null) segThumb(b); }); }
/** the app bar: a shadow once the page scrolls under it */
let barScrolled = false;
window.addEventListener('scroll', () => { const s = scrollY > 6; if (s !== barScrolled) { barScrolled = s; const a = document.querySelector('header.appbar'); if (a) a.classList.toggle('scrolled', s); } }, { passive: true });
// the bar's real height (one or two tiers, the steps in Build), for what sticks under it and for scrolling to a heading
(() => { const a = document.querySelector('header.appbar'); if (!a || !window.ResizeObserver) return; let last = 0; const set = () => { const h = Math.round(a.getBoundingClientRect().height); if (h && h !== last) { last = h; document.documentElement.style.setProperty('--appbar-h', h + 'px'); } }; new ResizeObserver(set).observe(a); set(); })();
window.addEventListener('resize', () => { clearTimeout(window.__segT); window.__segT = setTimeout(segThumbs, 120); }, { passive: true });
let rvObs = null;
function reveal(root) {
  return;   // the page is there at once; nothing rises as it scrolls
  if (!root || RM() || !('IntersectionObserver' in window)) return;
  rvObs = rvObs || new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('rv-in'); rvObs.unobserve(e.target); countUp(e.target); } }), { rootMargin: '0px 0px -30px 0px' });
  // every position is read first, then the classes are set: reading after each change made the browser lay out a big page
  // again for every card (seconds on the Team page with every agent)
  const vh = innerHeight, L = [...root.querySelectorAll('.atile, .ecard, .tgroup > .grp, .card, .slot, .tile')].filter(el => !el.dataset.rv && !(el.parentElement && el.parentElement.closest('.cvauto')));   // inside a card the browser skips while off screen: left alone
  const later = L.filter(el => el.offsetParent !== null && el.getBoundingClientRect().top >= vh - 20);   // on screen (or hidden) now: no wait
  L.forEach(el => { el.dataset.rv = '1'; });
  later.forEach(el => { el.classList.add('rv'); rvObs.observe(el); });
}

// ---------------------------------------------------------------- navigation, drawers, toast, tooltip
function setStep(step) {
  if (!isBuilder()) return;
  if (REVIEW_TABS.includes(step)) { state.tab = step; step = 'review'; }
  if (step === 'settings') { openDrawer('dSettings'); $('month').focus(); return; }   // a drawer over the page you are on
  if (step === 'email') { state.mailSub = 'month'; wfmGo('emails'); return; }   // the month's emails: WFM team › Emails
  state.wfmAt = 'build';
  leaveWs();
  commitActive();
  if (step === 'email') mountMail(false);
  const from = state.step, changed = from !== step;
  state.step = step;
  for (const s of STEPS) $('v-' + s).hidden = s !== step;
  hidePop();
  if (step === 'review') setTab(state.tab, false);
  render();
  if (changed && STEPS.includes(from)) stepMoment(from, step); else if (changed) animIn($('v-' + step));
  window.scrollTo({ top: 0 });
  const h = $('h-' + step); if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
}
function setTab(tab, focus) {
  commitActive();
  state.tab = tab;
  document.querySelectorAll('.tab').forEach(t => { const on = t.dataset.tab === tab; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
  const changed = $('p-' + tab).hidden;
  for (const t of REVIEW_TABS) $('p-' + t).hidden = t !== tab;
  hidePop();
  render({ table: true });
  moveThumb(document.querySelector('.tabs'), '.tab[aria-selected="true"]');
  if (changed) animIn($('p-' + tab));
}
let lastFocus = null, openId = null;
let closing = null;
function openDrawer(id) {
  if (closing) { clearTimeout(closing.t); closing.el.hidden = true; closing.el.classList.remove('out'); $('scrim').classList.remove('out'); closing = null; }
  if (openId && openId !== id) $(openId).hidden = true;
  if (!openId) lastFocus = document.activeElement;
  hidePop();
  openId = id; $('scrim').hidden = false; $(id).hidden = false; $('tt').hidden = true;
  if (id === 'dSettings') fillSettings();
  const f = $(id).querySelector('input, select, button:not([data-close]), [data-close]'); if (f) f.focus();
}
function closeDrawer() {
  if (!openId) return;
  const el = $(openId);
  if (RM()) { el.hidden = true; $('scrim').hidden = true; }
  else {   // slide out, then hide; nothing waits for it
    el.classList.add('out'); $('scrim').classList.add('out');
    closing = { el, t: setTimeout(() => { el.hidden = true; el.classList.remove('out'); $('scrim').hidden = true; $('scrim').classList.remove('out'); closing = null; }, 240) };
  }
  openId = null; state.personId = null; state.personK = null;
  if (lastFocus && lastFocus.isConnected) lastFocus.focus();
}
function openPerson(id) { commitActive(); state.personId = id; renderPerson(); openDrawer('dPerson'); }
let tt = null, toastFn = null;
/** msg; action: a button { label, fn }; ms: how long it stays (a longer message stays longer) */
function toast(msg, action, ms) {
  $('toastMsg').textContent = msg; const a = $('toastAct');
  toastFn = action ? action.fn : null; a.hidden = !action; if (action) a.textContent = action.label;
  $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => { $('toast').hidden = true; toastFn = null; }, ms || (action ? 7000 : 3500));
}
function setSeg(el, f) { [...el.querySelectorAll('button')].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === f))); }

// ---- settings drawer
function fillSettings() {
  const s = state.settings;
  $('month').value = `${state.y}-${String(state.m).padStart(2, '0')}`;
  $('monthHelp').textContent = state.monthManual ? 'Set by you. Files dropped later will not change it.' : 'Detected from the exports. Change it if a file covers more than one month.';
  $('target').value = +(s.target * 100).toFixed(2); $('floor').value = +(s.floor * 100).toFixed(2); $('inactiveMin').value = s.inactiveMin; $('hideNoSched').checked = s.hideNoSched !== false;
  chips($('dedBrands'), BRANDS, 'dedBrands'); chips($('dedTeams'), DEP_ORDER, 'dedTeams', DEP_NAMES); chips($('dedRuleTeams'), DEP_ORDER, 'dedRuleTeams', DEP_NAMES); dedPerFill(); chips($('incFull'), DEP_ORDER, 'incFullAdhTeams', DEP_NAMES); chips($('attTplTeams'), DEP_ORDER, 'attTplTeams', DEP_NAMES);
  $('mgrName').value = s.manager; $('mgrTitle').value = s.managerTitle; renderLogo();
  syncTheme();
  const u = Auth.user(); $('setSaved').textContent = state.db ? savedWhere() : 'Not saved in this view';
  $('setWho').textContent = u ? `Signed in as ${u.name} (${[u.username ? 'username ' + u.username : '', u.email].filter(Boolean).join(', ')}), ${u.role === 'admin' ? 'admin' : 'user'}` : 'Sign-in is off in this view.';
  $('lockMins').value = String(Auth.lockMins()); $('lockMins').disabled = $('chgPw').disabled = $('lockNow2').disabled = $('signOut2').disabled = !u;
}
function chips(el, values, key, titles) {
  el.innerHTML = values.map(v => `<label class="chip"${titles ? ` title="${esc(titles[v] || v)}"` : ''}><input type="checkbox" value="${esc(v)}"${state.settings[key].includes(v) ? ' checked' : ''}>${esc(v)}</label>`).join('');
}
// the appearance: System (the first choice, as the computer is set), Light or Dark, kept in this browser as before (mc-theme).
// The page carries the one it shows (data-theme), set before the first paint by js/theme_boot.html; System follows the computer live.
function themeNow() { const t = lsGet('mc-theme'); return t === 'light' || t === 'dark' ? t : 'system'; }
const themeMq = matchMedia('(prefers-color-scheme: dark)');
function applyTheme(t = themeNow()) {
  const dark = t === 'dark' || (t === 'system' && themeMq.matches);
  document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
  document.querySelectorAll('meta[name="theme-color"]').forEach(m => m.setAttribute('content', dark ? '#0f1829' : '#f7faff'));   // the top of the ground (--sky in ui6/00_tokens.css)
  document.dispatchEvent(new CustomEvent('mc-theme'));
}
function syncTheme() {
  const t = themeNow();
  document.querySelectorAll('[data-theme-set]').forEach(b => b.setAttribute('aria-checked', String(b.dataset.themeSet === t)));
  if ($('theme')) setSeg($('theme'), t);
}
function setTheme(t) { lsSet('mc-theme', t); applyTheme(t); syncTheme(); }
try { themeMq.addEventListener('change', () => { if (themeNow() === 'system') applyTheme('system'); }); } catch (e) { /* older browsers */ }

// ---------------------------------------------------------------- events
const drop = $('drop');
drop.addEventListener('click', () => $('picker').click());
drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('picker').click(); } });
$('picker').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) { if (state.step !== 'import') setStep('import'); addFiles(f); } });
['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', e => { const f = [...(e.dataTransfer?.files || [])]; if (f.length) addFiles(f); });
document.addEventListener('dragover', e => e.preventDefault());
document.addEventListener('drop', e => {
  if (drop.contains(e.target) || $('wbDrop').contains(e.target)) return; e.preventDefault(); const f = [...(e.dataTransfer?.files || [])]; if (!f.length) return;
  if (state.ws === 'wfm' && state.wfmTab === 'emails' && state.mailSub === 'month' && !mailShared() && !$('v-email').hidden) { loadWorkbook(f[0]); return; }   // the month's emails from this build: an edited workbook
  if (state.ws === 'cycle' && state.cycTab === 'mail' && !$('v-email').hidden) { loadWorkbook(f[0]); return; }   // the senior manager's incentive email: an edited incentive file
  if (state.ws !== 'build') { wsDrop(f); return; }
  if (state.step === 'email') { loadWorkbook(f[0]); return; }
  if (state.step !== 'import') setStep('import'); addFiles(f);
});
$('slots').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.hasAttribute('data-pick')) $('picker').click();
  const k = b.getAttribute('data-unslot');
  if (k) {
    const old = state.slots[k], title = KIND_BY[k].title, out = () => { const before = upInBuild(); delete state.slots[k]; impLogAdd('removed', `Removed ${title}: ${old.name}`); refresh(); upPrune(before); };
    out();
    undoable(`Removed ${old.name}`, { undo: () => { if (state.slots[k]) throw uhNo(`another ${title} file took its place`); state.slots[k] = old; impLogAdd('read', `Put back ${title}: ${old.name}`); refresh(); upPutBack(old.upId); },
      redo: () => { if (state.slots[k] !== old) throw uhNo('it is no longer in Build'); out(); }, keys: ['build/' + k] });
  }
});
$('others').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const rm = b.getAttribute('data-unother'), ro = b.getAttribute('data-roster-other'), rg = b.getAttribute('data-recog-other');
  if (rg != null) { const o = state.others[+rg]; if (o && o.file) recogFiles([o.file], 'others'); return; }
  if (rm != null) { const o = state.others[+rm]; state.others.splice(+rm, 1); if (o) impLogAdd('removed', `Removed ${o.name}`); renderOthers(); renderImpSide(); }
  if (ro != null) { const o = state.others[+ro]; prepareMerge(o.det.data, o.name); }
});
$('toReview').addEventListener('click', () => setStep('export'));   // Edition 2.0: Import with Resolve, then Build
$('distBtn').addEventListener('click', openDistPaste);
document.querySelectorAll('.step').forEach(b => b.addEventListener('click', () => setStep(b.dataset.step)));
$('monthBtn').addEventListener('click', () => { openDrawer('dSettings'); $('month').focus(); });
$('setBtn').addEventListener('click', () => openDrawer('dSettings'));
$('helpBtn').addEventListener('click', () => openDrawer('dHelp'));
$('siteFoot').addEventListener('click', e => { const b = e.target.closest('[data-foot]'); if (!b) return; const a = b.dataset.foot; if (a === 'find') findOpen(); else if (a === 'help') openDrawer('dHelp'); else window.scrollTo({ top: 0, behavior: RM() ? 'auto' : 'smooth' }); });
$('buildTop').addEventListener('click', e => askBuild(e.currentTarget)); $('build').addEventListener('click', e => askBuild(e.currentTarget));
$('v-export').addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) setStep(g.dataset.go); const a = e.target.closest('#buildAgain'); if (a) askBuild(a); });
for (const id of ['v-review', 'v-import']) $(id).addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g && !e.target.closest('#p-checks .note')) { if (g.dataset.go === 'kpi') { setStep('review'); setTab('kpi', false); } else setStep(g.dataset.go); } });

// tabs
const tabsEl = document.querySelector('.tabs');
tabsEl.addEventListener('click', e => { const t = e.target.closest('.tab'); if (t) setTab(t.dataset.tab, true); });
tabsEl.addEventListener('keydown', e => {
  const order = REVIEW_TABS, i = order.indexOf(state.tab);
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); setTab(order[(i + (e.key === 'ArrowRight' ? 1 : order.length - 1)) % order.length], true); }
  if (e.key === 'Home') { e.preventDefault(); setTab('checks', true); } if (e.key === 'End') { e.preventDefault(); setTab('history', true); }
});

// people
$('rq').addEventListener('input', e => { state.rq = e.target.value; $('rwrap').scrollTop = 0; renderPeople(); });
$('rseg').addEventListener('click', e => { const f = e.target.closest('button')?.dataset.f; if (!f) return; state.rf = f; setSeg($('rseg'), f); $('rwrap').scrollTop = 0; renderPeople(); });
let scrollRaf = 0;
$('rwrap').addEventListener('scroll', () => {
  if (!state.vrows || state.vrows.length <= VTHRESH || scrollRaf) return;
  scrollRaf = requestAnimationFrame(() => {
    scrollRaf = 0;
    if (tableHasFocus() && state.vrange) {   // keep the focused input alive while the rendered rows still cover the view
      const w = $('rwrap'), top = Math.max(0, w.scrollTop - 34), bottom = top + w.clientHeight;
      if (top >= state.vrange[0] * ROWH && bottom <= state.vrange[1] * ROWH) return;
      commitActive();
    }
    renderWindow(false);
  });
}, { passive: true });
$('addPerson').addEventListener('click', () => {
  state.rq = ''; $('rq').value = ''; state.rf = 'all'; setSeg($('rseg'), 'all');
  state.rteam = '';
  const id = addPerson(); $('rwrap').scrollTop = 0;
  uhRecord({ ...uhAdded(id), label: 'Added a new row in People' });
  if (state.pview === 'cards') { state.peditOpen = true; openPerson(id); const n = $('personBody').querySelector('[data-pf="name"]'); if (n) n.focus(); return; }
  renderRoster();
  const el = $('roster').querySelector(`tr[data-id="${CSS.escape(id)}"] input[data-f="name"]`); if (el) el.focus();
});
$('importRoster').addEventListener('click', () => $('rosterPicker').click());
$('rosterPicker').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) importRosterFile(f); });
$('exportRoster').addEventListener('click', () => {
  if (!rosterRows().length) { toast('The roster is empty.'); return; }
  const d = new Date(); save(`MC Roster - ${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.csv`, new Blob([rosterCsv()], { type: 'text/csv' }));
});
const tbody = $('roster');
tbody.addEventListener('change', e => {
  const tr = e.target.closest('tr[data-id]'); if (!tr) return; const id = tr.dataset.id;
  if (e.target.hasAttribute('data-sel')) { if (e.target.checked) state.sel.add(id); else state.sel.delete(id); syncSel(); return; }
  const f = e.target.getAttribute('data-f'); if (!f) return;
  const v = f === 'brand' || f === 'team' ? e.target.value : normSpace(e.target.value);
  if (f !== 'brand' && f !== 'team') e.target.value = v;
  if (f === 'spvName') { commitSup(id, v, e.target); refresh({ table: false }); return; }
  const p = state.roster.find(x => x._id === id), prev = p ? p.sys || '' : '', was = p ? p[f] ?? '' : '';
  updatePerson(id, { [f]: v });
  if (f === 'sys' && p) afterSysEdit(p, prev, v);
  else if (p) uhField(id, f, was, v, pfWords(p, f, was, v));
});
tbody.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input.cell')) { e.preventDefault(); e.target.blur(); e.target.focus(); } });
tbody.addEventListener('click', e => {
  const tr = e.target.closest('tr[data-id]'); if (!tr) return; const id = tr.dataset.id;
  if (e.target.closest('[data-sw]')) { const p = state.roster.find(x => x._id === id), to = p.status === 'Inactive' ? 'Active' : 'Inactive'; const prev = updatePerson(id, { status: to }); if (prev) uhField(id, 'status', prev.status || 'Active', to, `${p.name}: ${to}`); return prev; }
  if (e.target.closest('[data-open]')) { openPerson(id); return; }
  if (e.target.closest('[data-del]')) {
    const gone = removePeople([id]); const nm = normSpace(gone[0] && gone[0].name) || 'the new row';
    if (gone.length) undoable(`Removed ${nm}`, uhRemoved(gone)); else toast(`Removed ${nm}`);
  }
});
tbody.addEventListener('focusout', () => { setTimeout(() => { if (state.pendingRender && !tableHasFocus()) renderRoster(); }, 0); });
$('selAll').addEventListener('change', e => { for (const p of state.vrows || []) { if (e.target.checked) state.sel.add(p._id); else state.sel.delete(p._id); } renderRoster(); });
$('bulk').addEventListener('click', e => {
  const v = e.target.closest('button')?.dataset.bulk; if (!v) return;
  if (v === 'clear') { state.sel.clear(); renderRoster(); return; }
  if (v === 'match') { openMatch([...state.sel], e.target.closest('button')); return; }
  const ids = [...state.sel].filter(id => { const p = state.roster.find(x => x._id === id); return p && (p.status === 'Inactive' ? 'Inactive' : 'Active') !== v; });
  const before = ids.map(id => [id, state.roster.find(x => x._id === id).status || 'Active']);
  ids.forEach(id => updatePerson(id, { status: v }, { quiet: true }));
  state.sel.clear(); refresh({ table: true });
  if (ids.length) undoable(`Set ${plural(ids.length, 'person', 'people')} to ${v}`, uhPatches(before.map(([id, s]) => ({ id, before: { status: s }, after: { status: v } })))); else toast(`Already ${v}`);
});

// issues
$('issues').addEventListener('click', e => {
  const li = e.target.closest('li[data-key]');
  if (e.target.id === 'unignore') { state.ignored.clear(); refresh(); return; }
  if (e.target.closest('[data-matchall]')) { openMatch(null, e.target.closest('button')); return; }
  if (!li) return; const x = state.issues.find(i => i.key === li.dataset.key); if (!x) return;
  const link = e.target.closest('[data-link]');
  if (link) { const id = link.dataset.link, p = state.roster.find(q => q._id === id), prev = p.sys; updatePerson(id, { sys: x.name }); undoable(`${x.name} linked to ${p.name}`, uhPatch(id, { sys: prev || '' }, { sys: x.name })); return; }
  if (e.target.closest('[data-addnew]')) { const id = addPerson({ name: x.name }); undoable(`Added ${x.name}. Set the brand, team and ID in People.`, { ...uhAdded(id), label: `Added ${x.name}` }); return; }
  if (e.target.closest('[data-ignore]')) { state.ignored.add(x.key); refresh(); }
});
$('issues').addEventListener('change', e => {
  const s = e.target.closest('[data-linkto]'); if (!s || !s.value) return;
  const x = state.issues.find(i => i.key === s.dataset.linkto), p = state.roster.find(q => q._id === s.value); if (!x || !p) return;
  const prev = p.sys; updatePerson(p._id, { sys: x.name });
  undoable(`${x.name} linked to ${p.name}`, uhPatch(p._id, { sys: prev || '' }, { sys: x.name }));
});

// preview + person
$('preview').addEventListener('click', e => { if (e.target.closest('[data-adhall]')) { exportDailyAdhAll(); return; } const b = e.target.closest('[data-open]'); if (b) openPerson(b.dataset.open); });
$('personBody').addEventListener('click', e => { if (e.target.closest('[data-psw]')) { const p = state.roster.find(x => x._id === state.personId); if (p) updatePerson(p._id, { status: p.status === 'Inactive' ? 'Active' : 'Inactive' }); } });
document.addEventListener('mousemove', e => {
  const t = e.target.closest && e.target.closest('[data-tt]'), el = $('tt');
  if (!t) { el.hidden = true; return; }
  el.textContent = t.dataset.tt; el.hidden = false;
  const w = el.offsetWidth, x = Math.min(window.innerWidth - w - 8, e.clientX + 12); el.style.left = Math.max(8, x) + 'px'; el.style.top = (e.clientY - 34) + 'px';
});

// drawers
$('scrim').addEventListener('click', closeDrawer);
document.querySelectorAll('.drawer').forEach(d => d.addEventListener('click', e => { if (e.target.closest('[data-close]')) closeDrawer(); }));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && openId) { e.preventDefault(); closeDrawer(); return; }
  if (e.key === 'Tab' && openId) {
    const f = [...$(openId).querySelectorAll('button, input, select, [tabindex]:not([tabindex="-1"])')].filter(x => !x.disabled && x.offsetParent !== null);
    if (!f.length) return; const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});
$('confirmOk').addEventListener('click', applyMerge);
$('toastAct').addEventListener('click', () => { const fn = toastFn; toastFn = null; $('toast').hidden = true; if (fn) fn(); });

// settings
$('month').addEventListener('change', e => { const [y, m] = e.target.value.split('-').map(Number); if (y && m) { state.y = y; state.m = m; state.monthManual = true; $('monthHelp').textContent = 'Set by you. Files dropped later will not change it.'; refresh(); } });
$('hideNoSched').addEventListener('change', e => { state.settings.hideNoSched = e.target.checked; refresh(); persistSettings(); });
for (const [id, key, div, lo, hi] of [['target', 'target', 100, 0, 100], ['floor', 'floor', 100, 0, 100], ['inactiveMin', 'inactiveMin', 1, 0, 31]]) {
  $(id).addEventListener('change', e => { const v = parseFloat(e.target.value); if (!Number.isFinite(v) || v < lo || v > hi) { fillSettings(); toast(`Use a number from ${lo} to ${hi}.`); return; } state.settings[key] = key === 'inactiveMin' ? Math.round(v) : v / div; refresh(); persistSettings(); });
}
/** Settings › Deduction period: the two days, and in words what a month's file runs (November's: 13 Oct – 12 Nov) */
function dedPerFill() {
  const s = state.settings, D = dedDaysSet(), t = new Date(), P = dedPeriod(t.getFullYear(), t.getMonth() + 1);
  if (document.activeElement !== $('dedFrom')) $('dedFrom').value = D.F; if (document.activeElement !== $('dedTo')) $('dedTo').value = D.T;
  $('dedPerHelp').textContent = `${MONTH_LONG[P.m - 1]} ${P.y}'s deduction email and workbook: ${P.label} (${plural(P.n, 'day')}). ${dedJoinText()} Default 13 to 12.${s.dedFrom === 1 ? ' 1 as the first day is the month\'s own 1st.' : ''}`;
}
for (const id of ['dedFrom', 'dedTo']) $(id).addEventListener('change', e => {
  const v = Math.round(+e.target.value); if (!Number.isFinite(v) || v < 1 || v > 31) { dedPerFill(); toast('Use a day from 1 to 31.'); return; }
  state.settings[id] = v; state.settings.dedSet = true; dedPerFill(); refresh(); persistSettings(); if (state.ws === 'wfm') renderWs();
});
for (const [id, key] of [['dedBrands', 'dedBrands'], ['dedTeams', 'dedTeams'], ['dedRuleTeams', 'dedRuleTeams']]) $(id).addEventListener('change', () => { state.settings[key] = [...$(id).querySelectorAll('input:checked')].map(i => i.value); refresh(); persistSettings(); if (state.ws === 'wfm') renderWs(); });
$('theme').addEventListener('click', e => { const f = e.target.closest('button[data-f]'); if (f) setTheme(f.dataset.f); });
$('resetSet').addEventListener('click', () => { state.settings = clone(DEFAULTS); if (state.monthManual) { state.monthManual = false; const g = Core.guessMonth(allDets()); state.y = g.y; state.m = g.m; } fillSettings(); refresh(); persistSettings(); toast('Settings reset to the defaults'); });


// email
const wbDrop = $('wbDrop');
wbDrop.addEventListener('click', () => $('wbPicker').click());
wbDrop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('wbPicker').click(); } });
$('wbPicker').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; loadWorkbook(f); });
['dragenter', 'dragover'].forEach(t => wbDrop.addEventListener(t, e => { e.preventDefault(); wbDrop.classList.add('over'); }));
['dragleave', 'drop'].forEach(t => wbDrop.addEventListener(t, e => { e.preventDefault(); wbDrop.classList.remove('over'); }));
wbDrop.addEventListener('drop', e => { const f = [...(e.dataTransfer?.files || [])]; if (f.length) loadWorkbook(f[0]); });
$('v-email').addEventListener('click', e => {
  const c = e.target.closest('[data-wbclear]');
  if (c) { if (c.dataset.wbclear === 'inc') state.incWb = null; else state.wb = null; state.mailSubjects = {}; state.mailDeadline = null; render(); return; }
  if (e.target.closest('#revPick')) { $('revPicker').click(); return; }
  if (e.target.closest('[data-revclear]')) { delete state.revWb[state.mailKind]; renderEmail(); }
});
$('revPicker').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; loadRevFile(f); });
$('mSrc').addEventListener('click', e => { const f = e.target.closest('button')?.dataset.f; if (!f) return; state.mailPick = f; lastMailHtml = ''; renderWs(); const b = $('mSrc').querySelector(`[data-f="${f}"]`); if (b) b.focus(); });
$('mStage').addEventListener('click', e => { const f = e.target.closest('button')?.dataset.f; if (!f) return; state.mailStage = f; if (state.mailKind === 'ded') { const mm = mailMonth(); lsSet('mc-dedstage:' + ymKey(mm.y, mm.m), f); } lastMailHtml = ''; renderEmail(); renderSteps(); });   // the deduction email opens on it next time
let mailRaf = 0; const mailRender = () => { cancelAnimationFrame(mailRaf); mailRaf = requestAnimationFrame(renderEmail); };
for (const [id, key] of [['mTo', 'to'], ['mCc', 'cc'], ['mGreeting', 'greeting'], ['mSign', 'sign']]) $(id).addEventListener('input', e => { mailCfg()[key] = e.target.value; if (key === 'to') mToHint(); mailRender(); persistMail(); });
/** under To: nobody in it yet (the tool ships with no address) says so, and that what is typed is kept for every month */
function mToHint() {
  const el = $('mToHint'), none = !addrList(mailCfg().to).length; if (!el) return;
  el.textContent = none ? 'Nobody yet: type the addresses, separated by a semicolon. They are kept in the shared data for every month.' : 'Separate addresses with a semicolon.';
  el.classList.toggle('bad', none);
}
$('mIntro').addEventListener('input', e => { state.mail[state.mailStage === 'final' ? 'introFinal' : 'intro'] = e.target.value; mailRender(); persistMail(); });
$('mSubject').addEventListener('input', e => { state.mailSubjects[doneKey()] = e.target.value; mailRender(); });
$('mDeadline').addEventListener('change', e => { state.mailDeadline = e.target.value || null; mailRender(); });
$('mAbsScope').addEventListener('change', e => { state.mail.absScope = e.target.value; renderEmail(); persistMail(); });
$('mZeros').addEventListener('change', e => { state.mail.zeros = e.target.checked; renderEmail(); persistMail(); });
$('mAttach').addEventListener('change', e => { mailCfg().attach = e.target.checked; renderEmail(); persistMail(); });
$('mChanges').addEventListener('change', e => { state.mailChanges = e.target.checked; renderEmail(); });
$('mClassic').addEventListener('change', e => { state.mail.classic = e.target.checked; renderEmail(); persistMail(); });
$('mReset').addEventListener('click', () => {
  if (state.mailKind === 'inc') { for (const k of ['greeting', 'sign']) state.incMail[k] = INC_DEFAULTS[k]; }
  else for (const k of ['greeting', 'intro', 'introFinal', 'sign']) state.mail[k] = MAIL_DEFAULTS[k];
  delete state.mailSubjects[doneKey()]; state.mailDeadline = null; ['mGreeting', 'mIntro', 'mSign', 'mSubject', 'mDeadline'].forEach(id => { $(id).value = ''; });
  renderEmail(); persistMail(); toast('Message reset to the default');
});
document.querySelector('.mailform').addEventListener('click', async e => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const el = $(b.dataset.copy), txt = b.dataset.copy === 'mSubject' ? curMail().md.subject : addrList(el.value).join('; ');
  toast(await copyRich(null, txt) ? 'Copied' : 'Copy is blocked here. Select the text and press Ctrl+C.');
});
$('copyMail').addEventListener('click', async () => {
  const cm = curMail(), ed = mailEdited();
  if (await copyRich(ed ? ed.html : cm.html(state.logo ? state.logo.dataUrl : null, false), ed ? ed.text : cm.text)) {
    markSent('Copied');
    toast(`Copied, nothing was sent. In Outlook, start a new email and paste into the body.${cm.md.attach && mailCfg().attach ? ' Use Save attachment to get the file to attach.' : ''}`);
  } else toast('Copy is blocked in this view. Use Download .eml instead.');
});
$('attBtn').addEventListener('click', async () => {
  const cm = curMail(); if (!cm.md.attach) return;
  try { const bytes = await attachmentBytes(cm.inc); if (bytes) await save(cm.md.attach.name, new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); }
  catch (e) { toast('Could not make the attachment: ' + (e && e.message ? e.message : e)); }
});
/** the email on screen as an Outlook draft (.eml): its own button, and the Month page's stages A and E (Edition 2.0) */
async function emlNow() {
  const cm = curMail(), fn = cm.file;
  let attach = null;
  if (cm.md.attach && mailCfg().attach) { try { const bytes = await attachmentBytes(cm.inc); if (bytes) attach = { name: cm.md.attach.name, bytes }; } catch (e) { toast('Could not make the attachment: ' + (e && e.message ? e.message : e)); return false; } }
  const logo = state.logo && state.mailLogo ? state.logo : null;
  const ed = mailEdited(), bytes = enc8.encode(emlFile({ to: cm.to, cc: cm.cc, subject: cm.md.subject, text: ed ? ed.text : cm.text, html: ed ? ed.html : cm.html(logo ? 'cid:logo@mc' : null, false), attach, logo: ed ? null : logo }));
  const noTo = cm.to.length ? '' : ' Its To line is empty: type the addresses in To on this page, and every month\'s email has them.';
  let c = await saveRaw(fn, new Blob([bytes], { type: 'message/rfc822' }));
  if (c === 'rejected_extension' || c === 'extension_not_enabled') {
    const zn = fn.replace(/\.eml$/, '.zip');
    c = await saveRaw(zn, new Blob([await Core.writeZip([{ name: fn, data: bytes }])], { type: 'application/zip' }));
    if (c === 'ok') { markSent('Downloaded'); toast(`Saved ${zn}. This view cannot save .eml files directly, so it is inside the zip: open the zip, then the .eml. Nothing was sent.${noTo}`, null, noTo ? 12000 : 0); return true; }
  }
  if (c === 'ok') { markSent('Downloaded'); if (!SAVESET) toast(`Saved ${fn}. Open it to get a ready-to-send Outlook draft. Nothing was sent.${noTo}`, null, noTo ? 12000 : 0); return true; }
  toast(saveMsg(c, fn)); return false;
}
$('emlBtn').addEventListener('click', () => { emlNow(); });

// notifications: the bell's drawer and Review › Checks show the same checks, with the same actions
const noteOn = (type, fn) => ['notesBody', 'checksBody'].forEach(id => $(id).addEventListener(type, fn));
$('bell').addEventListener('click', openNotes);
noteOn('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.pick) { state.attPicks.set(b.dataset.pick, JSON.parse(b.dataset.v)); persistAtt(); refresh(); renderNotes(); return; }
  if (b.dataset.unpick) { state.attPicks.delete(b.dataset.unpick); persistAtt(); refresh(); renderNotes(); return; }
  if (b.dataset.undo) { state.attUndo.add(b.dataset.undo); persistAtt(); refresh(); renderNotes(); toast('Undone. The file\'s own value is used.', { label: 'Redo', fn: () => { state.attUndo.delete(b.dataset.undo); persistAtt(); refresh(); renderNotes(); } }); return; }
  if (b.dataset.redo) { state.attUndo.delete(b.dataset.redo); persistAtt(); refresh(); renderNotes(); return; }
  if (b.dataset.rmnp) {
    const gone = removePeople(rosterRows().filter(p => Core.notAPerson(p.name)).map(p => p._id)); renderNotes();
    const m = `Removed ${plural(gone.length, 'entry', 'entries')} that ${gone.length === 1 ? 'was' : 'were'} not a person.`; if (gone.length) undoable(m, uhRemoved(gone)); else toast(m); return;
  }
  if (b.dataset.attadd != null && state.attRes) {
    const u = state.attRes.unmatched[+b.dataset.attadd]; if (!u) return;
    if (Core.notAPerson(u.name)) { toast(`"${normSpace(u.name)}" is a day code or a heading from the sheet, not a person: it is not added.`); return; }
    const brand = BRANDS.find(x => normName(x) === normName(u.team)) || 'Virgin', team = DEP_ORDER.find(x => normName(x) === normName(u.dep)) || 'CC';
    const id = addPerson({ name: normSpace(u.name), nid: Core.cleanId(u.idRaw) || '', brand, team });
    renderNotes(); undoable(`Added ${u.name} (${brand} · ${team}). Check them in People.`, { ...uhAdded(id), label: `Added ${normSpace(u.name)}` }); return;
  }
  if (b.dataset.gonote === 'hiredates') { closeDrawer(); setStep('review'); setTab('people', false); $('rosterPicker').click(); return; }   // People › Import roster reads HR's hire dates
  if (b.dataset.gonote === 'rosterfix') { closeDrawer(); openRosterFix(); return; }
  if (b.dataset.gonote) { closeDrawer(); if (b.dataset.gonote === 'dups') openDups(); else if (b.dataset.gonote === 'history' || b.dataset.gonote === 'kpi') { setStep('review'); setTab(b.dataset.gonote, false); } else setStep(b.dataset.gonote); }
});
noteOn('change', e => {
  const s = e.target.closest('[data-attlink]'); if (!s || !s.value || !state.attRes) return;
  const u = state.attRes.unmatched[+s.dataset.attlink], p = state.roster.find(q => q._id === s.value); if (!u || !p) return;
  const n = normName(u.name), was = state.attLinks.get(n), put = pid => () => { if (pid) state.attLinks.set(n, pid); else state.attLinks.delete(n); persistLinks(); refresh(); renderNotes(); };
  put(p._id)();
  undoable(`${u.name} is now read as ${p.name}`, { undo: put(was), redo: put(p._id), keys: ['config/attLinks'] });
});

// attendance card on Import
$('attCard').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.unatt) {
    const f = state.attFiles.find(x => x.name === b.dataset.unatt), kx = f ? ksrcOf(f.name) : [];
    const out = () => { const before = upInBuild(); state.attFiles = state.attFiles.filter(x => x !== f); kx.forEach(([k]) => ksrcSet(k, f.name, null)); if (f) impLogAdd('removed', `Removed attendance sheet: ${f.name}`); refresh(); upPrune(before); };   // its Utilization goes with it
    out();
    if (f) undoable(`Removed ${f.name}`, { undo: () => { if (state.attFiles.some(x => x.name === f.name)) throw uhNo('a sheet of that name is back in Build'); state.attFiles.push(f); kx.forEach(([k, rec]) => ksrcSet(k, f.name, rec)); impLogAdd('read', `Put back attendance sheet: ${f.name}`); refresh(); upPutBack(f.upId); },
      redo: () => { if (!state.attFiles.includes(f)) throw uhNo('it is no longer in Build'); out(); }, keys: ['build/att:' + f.name, ...kx.map(([k]) => 'ksrc/' + k)] });
  }
  if (b.id === 'attNotes') openNotes();
  if (b.id === 'attPick') $('picker').click();
});

// IDs file card + note actions
$('idsCard').addEventListener('click', e => {
  if (e.target.closest('#idsNotes')) openNotes();
  if (e.target.closest('#idsRemove')) { const old = state.idsFile, put = v => () => { state.idsFile = v; persistIds(); refresh(); }; put(null)(); undoable('IDs file removed. The IDs already added to the roster stay.', { undo: put(old), redo: put(null), keys: ['config/ids'], label: 'IDs file removed' }); }
});
noteOn('click', e => {
  const u = e.target.closest('[data-idsundo]');
  if (u) { const pid = u.dataset.idsundo, l = state.idsLog.find(x => x.pid === pid); if (!l) return; state.idsUndo.add(pid); keepIds('nofill:' + pid); state.idsLog = state.idsLog.filter(x => x !== l); updatePerson(pid, { nid: l.prev }, { quiet: true }); refresh(); renderNotes(); toast('ID removed again'); return; }
  const b = e.target.closest('[data-ida]'); if (!b) return;
  idsAction(b.dataset.ida, b.dataset.idx, b.dataset.idv);
  refresh(); renderNotes();
});
/** an answer to the IDs file's question (a Checks row, or Fix the roster): keep the roster, use the file's ID, brand and team, add the person */
function idsAction(a, x, v) {
  if (a === 'keep') keepIds(x);
  if (a === 'useid' || a === 'fuzzyyes') { const p = state.roster.find(q => q._id === x); if (p) { const prev = p.nid; updatePerson(x, { nid: v }, { quiet: true }); undoable(`${p.name}: ID ${v}`, uhPatch(x, { nid: prev || '' }, { nid: v })); } }
  if (a === 'usebt') { const [brand, team] = v.split('|'); const p = state.roster.find(q => q._id === x); if (p) { const prev = { brand: p.brand, team: p.team }; updatePerson(x, { brand, team }, { quiet: true }); undoable(`${p.name}: ${brand} · ${team}`, uhPatch(x, prev, { brand, team })); } }
  if (a === 'addrow' && state.idSync) { const r = state.idSync.notOn[+x]; if (r) { const id = addPerson({ name: r.name, nid: r.id, brand: BRANDS.includes(r.brand) ? r.brand : 'Virgin', team: DEP_ORDER.includes(r.team) ? r.team : 'CC' }, { quiet: true }); undoable(`Added ${r.name}`, uhAdded(id)); } }
}

// export: incentive
$('buildInc').addEventListener('click', buildInc);
$('buildSl').addEventListener('click', buildSl);
$('slListBtn').addEventListener('click', () => slPicker.click());
$('histAdd').addEventListener('click', async () => {
  const was = { ...state.history };
  const k = await saveMonthToHistory('this page'); if (!k) return; renderExport();
  const old = was[k], now = state.history[k];
  undoable(`${ymLabel(k)} ${old ? 'updated in' : 'added to'} the history`, { undo: () => { if (old) putHistory(old); else dropHistory(k); render(); }, redo: () => { putHistory(now); render(); }, keys: ['history/' + k] });
});
// KPI results tab, person card, import card
$('kTeam').addEventListener('change', e => { state.kpiTeam = e.target.value; renderKpiTab(); });
$('kq').addEventListener('input', e => { state.kpiQ = e.target.value; renderKpiTab(); });
$('kXl').addEventListener('click', () => kpiExcel(visibleKpi(), `MC KPI Results - ${state.kpiTeam ? state.kpiTeam + ' - ' : ''}${MON[state.m - 1]} ${state.y}.xlsx`));
$('kPdf').addEventListener('click', () => kpiPdf(visibleKpi().sort((a, b) => a.m.exp.localeCompare(b.m.exp)), `KPI cards - ${state.kpiTeam ? state.kpiTeam + ' - ' : ''}${MON[state.m - 1]} ${state.y}.pdf`));
$('kTpl').addEventListener('click', kpiTemplate);
$('p-kpi').addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o) { openPerson(o.dataset.open); return; }
  const s = e.target.closest('[data-ksort]'); if (s) { state.kpiSort = s.dataset.ksort; renderKpiTab(); }
});
$('personBody').addEventListener('click', async e => {
  const a = e.target.closest('[data-kpipdf]'), b = e.target.closest('[data-kpicopy]'), c = e.target.closest('[data-kpixl]');
  const K = a || b || c ? state.kpi.get((a || b || c).dataset.kpipdf || (a || b || c).dataset.kpicopy || (a || b || c).dataset.kpixl) : null; if (!K) return;
  const nm = `${K.m.exp.replace(/[\\/:*?"<>|]/g, '')} - ${MON[state.m - 1]} ${state.y}`;
  if (a) kpiPdf([K], `KPI card - ${nm}.pdf`);
  if (c) kpiExcel([K], `KPI card - ${nm}.xlsx`, true);
  if (b) toast(await copyRich(kpiEmailHtml(K), kpiEmailText(K)) ? 'Copied. Paste it into an Outlook email.' : 'Copy is blocked in this view.');
});
$('kpiCardImp').addEventListener('click', e => {
  if (e.target.closest('[data-gokpi]')) { setStep('review'); setTab('kpi', false); }
  if (e.target.closest('#kpiRemove')) { const k = monthKey(), old = state.kpiFiles[k], put = v => () => { if (v) state.kpiFiles[k] = v; else delete state.kpiFiles[k]; if (state.db) queueWrite('kpi/' + k, () => (v ? state.db.doc('kpi/' + k).set(v) : state.db.doc('kpi/' + k).delete())); refresh(); }; put(null)(); undoable('KPI file removed', { undo: put(old), redo: put(null), keys: ['kpi/' + k] }); }
});
// scorecard editor
/** an Undo or a Redo in the scorecard editor: it runs on the set it was made in (found again by its month), then saves it */
function scoreRun(ek, fn, what) {
  if (ek && !state.rules[ek]) throw uhNo('those rules are no longer there');
  const keep = state.ruleEdit; state.ruleEdit = ek;
  try { fn(ruleCards()); scoreChanged(what); } finally { state.ruleEdit = keep; }
}
$('scoreBtn').addEventListener('click', () => { renderScore(); openDrawer('dScore'); });
$('scoreBody').addEventListener('click', e => {
  if (kdClick(e)) return;   // the KPIs file (rules.js)
  const tb = e.target.closest('#scTeams button'); if (tb) { state.scoreTeam = tb.dataset.f; renderScore(); return; }
  if (e.target.closest('#ruleNew')) { startRules($('ruleFrom').value); return; }
  const rd = e.target.closest('#ruleDel'); if (rd) { dropRules(ruleEditKey()); return; }   // at once: Undo puts the set back
  if (countClick(e)) return;   // How it is counted (rules.js)
  if (pplSrcClick(e)) return;   // people's own sources: Team Performance from whole departments, values by email (rules.js)
  if (!canRules()) return;
  const C = ruleCards(), card = C.teams[state.scoreTeam], T = state.scoreTeam;
  const sc = e.target.closest('[data-cscope]'); if (sc) { const v = sc.dataset.cscope; if ((card.scope || 'all') === v) return; if (v === 'brand') card.scope = 'brand'; else delete card.scope; scoreChanged(`${T}: month figures ${v === 'brand' ? 'of the person\'s brand' : 'of all brands'}`); return; }
  if (e.target.closest('#scAdd')) { const t = $('scAddTeam').value; C.teams[t] = { title: `${DEP_NAMES[t] || t} scorecard`, kpis: JSON.parse(JSON.stringify(C.teams.CC ? C.teams.CC.kpis : [])) }; state.scoreTeam = t; scoreChanged(`Added a ${t} scorecard, copied from CC`); toast(`Added a ${t} scorecard, copied from CC. Change the KPIs to match.`); return; }
  if (e.target.closest('#scKpiAdd')) { card.kpis.push({ id: 'k' + Date.now().toString(36), name: 'New KPI', src: 'file', unit: 'pct', dir: 'high', weight: 0, bands: [0.95, 0.9, 0.85, 0.8], aliases: [] }); scoreChanged(`${T}: added a KPI`); return; }
  const d = e.target.closest('[data-sdel]'); if (d) {
    const i = +d.dataset.sdel, old = clone(card.kpis[i]), ek = ruleEditKey(), same = q => q && (old.id ? q.id === old.id : q.name === old.name);
    card.kpis.splice(i, 1); scoreChanged(`${T}: removed ${old.name}`);
    undoable(`Removed ${old.name}`, {   // the KPI is found by its id, not by its row
      undo: () => scoreRun(ek, C2 => { const c = C2.teams[T]; if (!c) throw uhNo(`the ${T} scorecard is no longer there`); if (c.kpis.some(same)) throw uhNo(`${old.name} is there again`); c.kpis.splice(Math.min(i, c.kpis.length), 0, clone(old)); }, `${T}: put ${old.name} back`),
      redo: () => scoreRun(ek, C2 => { const c = C2.teams[T], j = c ? c.kpis.findIndex(same) : -1; if (j < 0) throw uhNo(`${old.name} is no longer on the ${T} scorecard`); c.kpis.splice(j, 1); }, `${T}: removed ${old.name}`),
      keys: [uhRulesKey(ek)], can: () => canRules() });
    return;
  }
  if (e.target.closest('#scReset')) {
    const def = Kpi.DEFAULTS().teams[T], old = JSON.parse(JSON.stringify(card)), ek = ruleEditKey(); if (!def) return; C.teams[T] = def; scoreChanged(`${T}: back to kpi.xlsx`);
    undoable(`${T} reset to kpi.xlsx`, { undo: () => scoreRun(ek, C2 => { C2.teams[T] = clone(old); }, `${T}: the reset undone`), redo: () => scoreRun(ek, C2 => { C2.teams[T] = Kpi.DEFAULTS().teams[T]; }, `${T}: back to kpi.xlsx`), keys: [uhRulesKey(ek)], can: () => canRules() });
    return;
  }
  if (e.target.closest('#scRemove')) {
    const old = clone(C.teams[T]), ek = ruleEditKey(); delete C.teams[T]; state.scoreTeam = 'CC'; scoreChanged(`Removed the ${T} scorecard`);
    undoable(`Removed the ${T} scorecard`, { undo: () => scoreRun(ek, C2 => { if (C2.teams[T]) throw uhNo(`a ${T} scorecard is there again`); C2.teams[T] = clone(old); state.scoreTeam = T; }, `Put the ${T} scorecard back`),
      redo: () => scoreRun(ek, C2 => { if (!C2.teams[T]) throw uhNo(`the ${T} scorecard is no longer there`); delete C2.teams[T]; state.scoreTeam = 'CC'; }, `Removed the ${T} scorecard`), keys: [uhRulesKey(ek)], can: () => canRules() });
  }
});
$('scoreBody').addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.kdc != null) { kdTick(el); return; }   // the KPIs file (rules.js)
  if (el.id === 'ruleSel') { state.ruleEdit = el.value; renderScore(); return; }
  if (el.id === 'ruleFrom') return;
  if (pplSrcChange(el)) return;   // people's own sources (rules.js)
  if (!canRules()) { renderScore(); return; }
  if (el.dataset.cnt) { countChange(el); return; }   // How it is counted (rules.js)
  const C = ruleCards(), card = C.teams[state.scoreTeam], T = state.scoreTeam;
  if (el.dataset.base) { const v = parseFloat(el.value), b = el.dataset.base, old = { ...BASES0, ...(C.bases || {}) }[b]; if (!(Number.isFinite(v) && v >= 0)) { renderScore(); return; } C.bases = { ...(C.bases || {}), [b]: v }; if (b === 'Virgin') C.base = v; scoreChanged(`Incentive base for ${b}: ${old} → ${v} SR`); return; }
  if (el.dataset.eligf) {
    const f = el.dataset.eligf, raw = parseFloat(el.value); if (!(Number.isFinite(raw) && raw >= 0)) { renderScore(); return; }
    const v = f === 'minFinal' ? Math.min(1, raw / 100) : f === 'minMonths' ? Math.min(60, Math.round(raw)) : Math.round(raw), ek = ruleEditKey(), tgt = ek ? state.rules[ek] : state.cards, old = { ...ELIG0, ...(tgt.elig || {}) }[f];
    tgt.elig = { ...ELIG0, ...(tgt.elig || {}), [f]: v };
    scoreChanged(f === 'minFinal' ? `Lowest final % for the incentive: ${pct1(old)} → ${pct1(v)}` : f === 'minMonths' ? `Months in the job before the incentive: ${old} → ${v}` : `Fewest days attended for the incentive: ${old} → ${v}`); return;
  }
  if (el.dataset.cpay) {
    const b = el.dataset.cpay, raw = normSpace(el.value), v = raw === '' ? null : parseFloat(raw); if (v != null && !(Number.isFinite(v) && v > 0)) { renderScore(); return; }
    const old = card.pay, o = old == null ? {} : typeof old === 'object' ? { ...old } : Object.fromEntries(BRANDS.map(x => [x, old])), was = o[b];
    if (v == null) delete o[b]; else o[b] = v;
    card.pay = Object.keys(o).length ? o : null;   // null: the brand's base, kept as said (a card saved with no base at all may take a default one)
    const what = `${T}: base for ${b} ${was ? `${was} SR` : 'the brand\'s'} → ${v ? `${v} SR` : 'the brand\'s'}`; scoreChanged(what);
    const ek = ruleEditKey(), now = card.pay === undefined ? undefined : clone(card.pay), put = (x, w) => () => scoreRun(ek, C2 => { const c = C2.teams[T]; if (!c) throw uhNo(`the ${T} scorecard is no longer there`); if (x === undefined) delete c.pay; else c.pay = clone(x); }, w);
    undoable(what, { undo: put(old, `${T}: base for ${b} back`), redo: put(now, what), keys: [uhRulesKey(ek)], can: () => canRules() }); return;
  }
  if (el.id === 'scTitle') { const old = card.title; card.title = normSpace(el.value) || card.title; scoreChanged(`${T}: scorecard name "${old}" → "${card.title}"`); return; }
  const tr = el.closest('tr[data-ki]'); if (!tr) return; const k = card.kpis[+tr.dataset.ki];
  const f = el.dataset.sf, bt = (kk, v) => (v == null || v === '' ? 'not used' : kk.unit === 'pct' ? `${+(v * 100).toFixed(2)}%` : String(v));
  let what = '';
  if (f === 'name') { const old = k.name; k.name = normSpace(el.value) || k.name; if (k.src === 'file') k.aliases = [...new Set([...(k.aliases || [])])]; what = `renamed ${old} to ${k.name}`; }
  if (f === 'src') { k.src = el.value; k.unit = { adh: 'pct', adhUnder: 'days', aht: 'sec', tardy: 'min' }[k.src] || 'pct'; k.dir = ['adh', 'file', 'team'].includes(k.src) ? 'high' : 'low'; if (!['file', 'aht'].includes(k.src)) delete k.fig; what = `${k.name} now comes from ${Kpi.SRC[k.src] || k.src}`; }
  if (f === 'weight') { const v = parseFloat(el.value); if (!Number.isFinite(v)) { renderScore(); return; } const old = k.weight; k.weight = v / 100; what = `${k.name} weight ${+(old * 100).toFixed(2)}% → ${+v.toFixed(2)}%`; }
  if (f === 'dir') { k.dir = el.value; what = `${k.name}: ${k.dir === 'low' ? 'lower' : 'higher'} is better`; }
  if (f === 'owner') {
    if (el.value === 'fig') { k.fig = true; what = `${k.name} is the month's figure`; }
    else { delete k.fig; if (el.value !== 'genesys') k.owner = el.value; what = `${k.name} is entered by ${el.value === 'genesys' ? 'Genesys' : k.owner === 'quality' ? 'the quality team' : 'a value typed per person'}`; }
  }
  if (el.dataset.sb != null) { const i = +el.dataset.sb, v = parseFloat(String(el.value).replace('%', '')), old = k.bands[i]; k.bands[i] = el.value.trim() === '' || !Number.isFinite(v) ? null : k.unit === 'pct' ? v / 100 : v; what = `${k.name} ranking ${5 - i}: ${bt(k, old)} → ${bt(k, k.bands[i])}`; }
  scoreChanged(`${T}: ${what}`);
});

// history tab
$('hMetric').addEventListener('click', e => { const f = e.target.closest('button')?.dataset.f; if (!f) return; state.histMetric = f; renderHistory(); });
$('hTeam').addEventListener('change', e => { state.histTeam = e.target.value; renderHistory(); });
$('hq').addEventListener('input', e => { state.histQ = e.target.value; renderHistory(); });
$('hExport').addEventListener('click', exportHistory);
$('p-history').addEventListener('click', async e => {
  if (e.target.closest('[data-hdrop]')) { $('histPicker').click(); return; }
  const o = e.target.closest('[data-open]'); if (o) { openPerson(o.dataset.open); return; }
  const s = e.target.closest('[data-hsort]'); if (s) { state.histSort = s.dataset.hsort; renderHistory(); return; }
  const d = e.target.closest('[data-histdrop]'); if (d) {
    const k = d.dataset.histdrop, old = dropHistory(k), m = `${ymLabel(k)} removed from the history`; renderHistory();
    if (old) undoable(m, { undo: () => { if (state.history[k]) throw uhNo(`${ymLabel(k)} is in the history again`); putHistory(old); renderHistory(); }, redo: () => { if (!state.history[k]) throw uhNo(`${ymLabel(k)} is no longer in the history`); dropHistory(k); renderHistory(); }, keys: ['history/' + k] }); else toast(m);
    return;
  }
  if (e.target.closest('[data-histsave]')) { const k = await saveMonthToHistory('this page'); if (k) { renderHistory(); toast(`${ymLabel(k)} added to the history`); } }
});

// person: forms
$('personBody').addEventListener('click', e => {
  const n = e.target.closest('[data-newform]'); if (n) { openForm(n.dataset.newform, state.personId); return; }
  const o = e.target.closest('[data-openform]'); if (o) { openSavedForm(formLookup(o.dataset.openform)); return; }
  const p = e.target.closest('[data-pdfform]'); if (p) { const f = formLookup(p.dataset.pdfform); if (f) downloadForm(f); }
});
/** a review date that is the last action's due date follows it (P08a), also when the form started written (Edition 2.0) */
const revAutoAttr = f => { const last = ((f && f.actions) || []).map(a => a && a.due).filter(Boolean).pop(); return f && f.reviewDate && f.reviewDate === last ? ` data-auto="${esc(last)}"` : ''; };
/** the one-to-one form remembers what was just typed: an action's owner starts as the owner of the action above it, and the next
    review date as the last action's due date (while nobody changed it by hand). Only the boxes' first values: nothing is saved until Save */
$('formBody').addEventListener('change', e => {
  const t = e.target; if (!t.matches || !t.matches('[data-fa]')) return;
  const B = $('formBody'), i = +t.dataset.fa;
  if (t.dataset.k === 'action' && normSpace(t.value)) {
    const own = B.querySelector(`[data-fa="${i}"][data-k="owner"]`);
    if (own && !normSpace(own.value)) { const up = [...B.querySelectorAll('[data-k="owner"]')].filter(x => +x.dataset.fa < i && normSpace(x.value)).pop(); if (up) own.value = normSpace(up.value); }
  }
  if (t.dataset.k === 'due') {
    const rv = B.querySelector('[data-ff="reviewDate"]'), last = [...B.querySelectorAll('[data-k="due"]')].map(x => x.value).filter(Boolean).pop() || '';
    if (rv && last && (!rv.value || rv.dataset.auto === rv.value)) { rv.value = last; rv.dataset.auto = last; }
  }
});
$('formBody').addEventListener('click', e => {
  if (e.target.closest('[data-fadd]')) { readFormInputs(); state.form.results.push({ on: true, metric: '', target: '', result: '', status: '' }); renderForm(); const ins = $('formBody').querySelectorAll('[data-k="metric"]'); if (ins.length) ins[ins.length - 1].focus(); return; }
  if (e.target.closest('[data-freset]')) {
    readFormInputs(); const F = state.form, id = F.id, d = formDefaults(F.kind, F.pid), old = clone({ results: F.results, details: F.details || null }), now = clone({ results: d.results, details: d.details || null });
    F.results = d.results; F.details = d.details; renderForm();
    const put = v => () => { const G = state.form; if (!G || G.id !== id || openId !== 'dForm') throw uhNo('that form is no longer open'); readFormInputs(); const x = clone(v); G.results = x.results; G.details = x.details || undefined; renderForm(); };
    undoable('Results replaced with the KPI metrics', { undo: put(old), redo: put(now), keys: ['formdraft/' + id] }); return;
  }
  const o = e.target.closest('[data-fout]'); if (o) { readFormInputs(); state.form.outcome = o.dataset.fout; renderForm(); $('formBody').querySelector(`[data-fout="${o.dataset.fout}"]`).focus(); return; }
  const st = e.target.closest('[data-fstatus]'); if (st) { readFormInputs(); state.form.status = st.dataset.fstatus; renderForm(); $('formBody').querySelector(`[data-fstatus="${st.dataset.fstatus}"]`).focus(); return; }
  const vd = e.target.closest('[data-fvd]'); if (vd) { readFormInputs(); state.form.vd = vd.dataset.fvd; renderForm(); $('formBody').querySelector(`[data-fvd="${vd.dataset.fvd}"]`).focus(); return; }
  const sf = e.target.closest('[data-fsendfinal]'); if (sf) sendFinal(sf);
});
$('formSave').addEventListener('click', () => saveForm());
$('formPdf').addEventListener('click', async () => { if (!formLocked(state.form)) saveForm(true); await downloadForm(state.form); });
$('formSwitch').addEventListener('click', () => { if (!state.form) return; if (!formLocked(state.form)) saveForm(true); const k = state.form.kind === 'final' ? '1to1' : 'final'; openForm(k, state.form.pid, ymKey(state.form.y, state.form.m)); });

// settings: logo, incentive teams, manager
$('logoPick').addEventListener('click', () => $('logoPicker').click());
$('logoPicker').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; setLogoFile(f); });
/** the logo as it is put by Undo and Redo, and by Back to the Beyond One logo: the built-in one is no record */
function logoPut(v) { state.logo = v; logoPx = null; if (state.db) queueWrite('config/logo', () => (!v || v === BUILTIN_LOGO ? state.db.doc('config/logo').delete() : state.db.doc('config/logo').set(v))); renderLogo(); render(); }
$('logoRemove').addEventListener('click', () => {
  const old = state.logo; logoPut(BUILTIN_LOGO);
  undoable('Back to the Beyond One logo', { undo: () => logoPut(old), redo: () => logoPut(BUILTIN_LOGO), keys: ['config/logo'] });
});
$('incFull').addEventListener('change', () => { state.settings.incFullAdhTeams = [...$('incFull').querySelectorAll('input:checked')].map(i => i.value); refresh(); persistSettings(); });
$('attTplTeams').addEventListener('change', () => { state.settings.attTplTeams = [...$('attTplTeams').querySelectorAll('input:checked')].map(i => i.value); refresh(); persistSettings(); });
for (const [id, key] of [['mgrName', 'manager'], ['mgrTitle', 'managerTitle']]) $(id).addEventListener('change', e => { state.settings[key] = normSpace(e.target.value) || DEFAULTS[key]; e.target.value = state.settings[key]; persistSettings(); });

// lock controls
$('lockNow2').addEventListener('click', () => Auth.lock());
$('chgPw').addEventListener('click', () => Auth.change());
$('signOut2').addEventListener('click', () => Auth.signOut());
$('lockMins').addEventListener('change', e => Auth.setLockMins(+e.target.value));

// ---------------------------------------------------------------- UI 4 events
// people: view, team chips, cards
$('pView').addEventListener('click', e => { const f = e.target.closest('button')?.dataset.f; if (!f || f === state.pview) return; commitActive(); state.pview = f; lsSet2('mc-pview', f); renderPeople(); renderPeopleMeta(); });
$('rteams').addEventListener('click', e => { const b = e.target.closest('button[data-team]'); if (!b) return; state.rteam = b.dataset.team; $('rwrap').scrollTop = 0; renderPeople(); });
$('pgrid').addEventListener('click', e => { const b = e.target.closest('[data-open]'); if (b) openPerson(b.dataset.open); });

// person page: edit in place, history, remove
$('personBody').addEventListener('change', e => {
  const f = e.target.dataset && e.target.dataset.pf; if (!f || !state.personId) return;
  if (f === 'spvName') { commitSup(state.personId, normSpace(e.target.value), e.target); refresh(); return; }
  if (f === 'out') {   // leave out of every sheet (22 December 2026)
    const p = state.roster.find(x => x._id === state.personId), v = !!e.target.checked; if (!p || !!p.out === v) return;
    updatePerson(p._id, { out: v });
    undoable(v ? `${p.name} is left out of every sheet.` : `${p.name} is counted in the sheets again.`, { ...uhPatch(p._id, { out: !v }, { out: v }), label: `${p.name}: ${v ? 'left out of every sheet' : 'in the sheets again'}` });
    renderPerson(); return;
  }
  if (f === 'base') { const n = normSpace(e.target.value) === '' ? null : Math.round(+e.target.value); if (n != null && !(n > 0)) { toast('Type the base in SR, or leave it empty for the brand\'s.'); return; } const p0 = state.roster.find(x => x._id === state.personId), was = p0 ? p0.base ?? null : null; updatePerson(state.personId, { base: n }); if (p0) uhField(p0._id, 'base', was, n, `Incentive base of ${p0.name}: ${n == null ? 'the brand\'s' : n + ' SR'}`); return; }
  if (f === 'email' && normSpace(e.target.value) && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normSpace(e.target.value))) { toast('That does not look like an email address.'); return; }
  if (f === 'joined') {
    const v = normSpace(e.target.value) === '' ? '' : Core.cleanDate(e.target.value), p = state.roster.find(x => x._id === state.personId); if (!p) return;
    if (normSpace(e.target.value) !== '' && !v) { toast('Type the joining date as a date, like 18/01/2026.'); return; }
    if ((p.joined || '') === v) return;
    const prev = p.joined || ''; updatePerson(p._id, { joined: v });
    const from = eligFrom({ joined: v }, rulesFor(monthKey()).elig.minMonths);
    undoable(v ? `Joined ${Forms.fmtDate(v)}${from ? `: earns the incentive from ${ymLabel(from)}` : ''}.` : 'Joining date cleared.', { ...uhPatch(p._id, { joined: prev }, { joined: v }), label: `Joining date of ${p.name}: ${v ? Forms.fmtDate(v) : 'cleared'}` }); return;
  }
  const v = f === 'brand' || f === 'team' ? e.target.value : normSpace(e.target.value);
  const p = state.roster.find(x => x._id === state.personId); if (!p || (p[f] ?? '') === v) return;
  const prev = p[f] ?? '';
  updatePerson(p._id, { [f]: v });
  if (f === 'sys') afterSysEdit(p, prev, v);
  else if (f === 'card') { const c = cardOf({ ...p, card: v }, monthKey()); undoable(`Scored with ${c ? c.title : 'no scorecard'}${v ? '' : ' (the team\'s)'}.`, { ...uhPatch(p._id, { card: prev }, { card: v }), label: `${p.name} scored with ${c ? c.title : 'no scorecard'}` }); }
  else if (f === 'name') undoable(`Saved. Name: ${v || '(empty)'}`, { ...uhPatch(p._id, { name: prev }, { name: v }), label: `Renamed ${prev || 'a person'} to ${v || '(empty)'}` });
  else uhField(p._id, f, prev, v, pfWords(p, f, prev, v));
});
/** the words of a person's field changed in a box, for Undo and Redo */
function pfWords(p, f, was, v) {
  const L = { name: 'Name', nid: 'National ID', email: 'Work email', brand: 'Brand', team: 'Team', sys: 'System name', spv: 'Supervisor', status: 'Status', joined: 'Joining date' };
  return f === 'name' ? `Renamed ${was || 'a person'} to ${v || '(empty)'}` : `${L[f] || f} of ${p.name || 'a person'}: ${v || '(empty)'}`;
}
$('personBody').addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('pedit')) state.peditOpen = e.target.open; }, true);
$('personBody').addEventListener('click', e => {
  const m = e.target.closest('[data-phm]'); if (m) { state.phMetric = m.dataset.phm; renderPerson(); const b = $('personBody').querySelector(`[data-phm="${m.dataset.phm}"]`); if (b) b.focus(); return; }
  if (e.target.closest('[data-phexport]')) { exportAgentHistory(state.personId); return; }
  if (e.target.closest('[data-adhexport]')) { exportDailyAdh(state.personId); return; }
  if (e.target.closest('[data-hdrop]')) { $('histPicker').click(); return; }
  if (e.target.closest('[data-premove]')) {
    const id = state.personId, gone = removePeople([id]); closeDrawer();
    const m = `Removed ${normSpace(gone[0] && gone[0].name) || 'the person'}`; if (gone.length) undoable(m, uhRemoved(gone)); else toast(m);
  }
});
$('personBody').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-hdrop]')) { e.preventDefault(); $('histPicker').click(); } });
['dragenter', 'dragover'].forEach(t => $('personBody').addEventListener(t, e => { const z = e.target.closest('[data-hdrop]'); if (z) { e.preventDefault(); z.classList.add('over'); } }));
$('personBody').addEventListener('dragleave', e => { const z = e.target.closest('[data-hdrop]'); if (z) z.classList.remove('over'); });
$('personBody').addEventListener('drop', e => {
  const z = e.target.closest('[data-hdrop]'); if (!z) return;
  e.preventDefault(); e.stopPropagation(); z.classList.remove('over');
  const f = [...(e.dataTransfer?.files || [])]; if (f.length) addHistoryFiles(f);
});
$('histPicker').addEventListener('change', e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) addHistoryFiles(f); });
// history tab drop zone
const pHist = $('p-history');
pHist.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-hdrop]')) { e.preventDefault(); $('histPicker').click(); } });
['dragenter', 'dragover'].forEach(t => pHist.addEventListener(t, e => { const z = e.target.closest('[data-hdrop]'); if (z) { e.preventDefault(); z.classList.add('over'); } }));
pHist.addEventListener('dragleave', e => { const z = e.target.closest('[data-hdrop]'); if (z) z.classList.remove('over'); });
pHist.addEventListener('drop', e => { const z = e.target.closest('[data-hdrop]'); if (!z) return; e.preventDefault(); e.stopPropagation(); z.classList.remove('over'); const f = [...(e.dataTransfer?.files || [])]; if (f.length) addHistoryFiles(f); });

// preview: employees
$('preview').addEventListener('change', e => {
  if (e.target.matches('[data-esort]')) { state.eSort = e.target.value; renderPreview(); $('preview').querySelector('[data-esort]').focus(); }
  if (e.target.matches('[data-eteam]')) { state.eTeam = e.target.value; renderPreview(); $('preview').querySelector('[data-eteam]').focus(); }
  if (e.target.matches('[data-pfteam]')) { state.pfTeam = e.target.value; renderPerfCard('[data-pfteam]'); }
  if (e.target.matches('[data-wfteam]')) { state.wfTeam = e.target.value; renderWfCard('[data-wfteam]'); }
});
// preview: performance table (only that card is drawn again, so the page keeps its place)
function renderPerfCard(focusSel) {
  const el = $('preview').querySelector('.perfcard'); if (!el || !state.model) return;
  el.outerHTML = perfCardHtml(state.model.filter(m => m.shown));
  if (focusSel) { const f = $('preview').querySelector(`.perfcard ${focusSel}`); if (f) f.focus({ preventScroll: true }); }
}
function renderWfCard(focusSel) {
  const el = $('preview').querySelector('.wfcard'); if (!el || !state.model) return;
  el.outerHTML = wfCardHtml(state.model.filter(m => m.shown));
  if (focusSel) { const f = $('preview').querySelector(`.wfcard ${focusSel}`); if (f) f.focus({ preventScroll: true }); }
}
$('preview').addEventListener('click', e => {
  const w = e.target.closest('[data-wfsort]');
  if (w) { const k = w.dataset.wfsort; if (state.wfSort === k) state.wfDir = state.wfDir === 'asc' ? 'desc' : 'asc'; else { state.wfSort = k; state.wfDir = k === 'name' ? 'asc' : 'desc'; } renderWfCard(`[data-wfsort="${k}"]`); return; }
  const b = e.target.closest('[data-pfsort]'); if (!b) return;
  const k = b.dataset.pfsort;
  if (state.pfSort === k) state.pfDir = state.pfDir === 'asc' ? 'desc' : 'asc'; else { state.pfSort = k; state.pfDir = k === 'name' ? 'asc' : 'desc'; }
  renderPerfCard(`[data-pfsort="${k}"]`);
});
$('preview').addEventListener('toggle', e => { if (!e.target.matches) return; if (e.target.matches('details.wfall')) state.wfOpen = e.target.open; else if (e.target.matches('details.pfall')) state.pfOpen = e.target.open; }, true);
$('personBody').addEventListener('toggle', e => { if (e.target.matches && e.target.matches('details[data-wfdays]')) state.wfDaysOpen = e.target.open; }, true);

// notifications: undo an automatic Genesys link
noteOn('click', e => { const b = e.target.closest('[data-unlink]'); if (b) { undoAutoLink(b.dataset.unlink); renderNotes(); } });

// hover profile
document.addEventListener('mousemove', e => { mouseXY = [e.clientX, e.clientY]; }, { passive: true });
document.addEventListener('mouseover', e => {
  const t = e.target; if (!t || !t.closest) return;
  if (t.closest('#pop')) { clearTimeout(popTimer); return; }
  const a = t.closest('[data-agent]');
  clearTimeout(popTimer);
  if (a) { if (a === popAnchor && !pop.hidden) return; popTimer = setTimeout(() => showPop(a), pop.hidden ? 280 : 80); return; }
  if (!pop.hidden) popTimer = setTimeout(hidePop, 200);
});
document.addEventListener('focusin', e => {
  const a = e.target.closest && e.target.closest('[data-agent]');
  clearTimeout(popTimer);
  if (a && a.matches(':focus-visible')) popTimer = setTimeout(() => showPop(a), 450); else if (!pop.hidden) hidePop();
});
window.addEventListener('scroll', () => { if (!pop.hidden) hidePop(); }, { passive: true, capture: true });
document.addEventListener('pointerdown', e => { if (!e.target.closest || !e.target.closest('#pop')) hidePop(); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !pop.hidden) hidePop(); });
pop.addEventListener('click', e => { if (popAnchor && popAnchor.dataset.agent) { const id = popAnchor.dataset.agent; hidePop(); openPerson(id); } });

// motion
let thumbRaf = 0;
window.addEventListener('resize', () => { cancelAnimationFrame(thumbRaf); thumbRaf = requestAnimationFrame(thumbs); });
if (document.fonts && document.fonts.ready) document.fonts.ready.then(thumbs);
document.addEventListener('scroll', () => { document.body.classList.toggle('scrolled', window.scrollY > 4); }, { passive: true });

/*@@PORTAL@@*/
applyTheme(themeNow()); syncTheme();
renderBrand();
render();
initStorage();
if (window.__mcBoot) window.__mcBoot.ran = true;   // the start guard: the page's script ran to its end
window.__mc = { state, rep: () => REP, todayGo: g => todayGo(g), renderWs, setWs, setStep, setTab, renderDash, startViewAs, endViewAs, viewing, queueWrite, showGo, impLog: () => IMP_LOG.slice(), askBuild, openPerson, spvScore, monthFromDays, interAgg, formHash, liveRows, refresh, renderHistory, histAll, renderKpiTab, kpiEmailHtml, usesWorker: () => !!worker, pwCheck: Auth.check, curMail, incMailModel, mailModel, formPdf, openForm, snapNow, emlFile, openNotes, openRules, rulesFor, migrateCards, calSteps, objList, mtdProj, todayItems, fuBuild, fuStats, rowsByPid, teamReady, incListNow, mciModel, mciBytes, buildMci, mciBlocker, incRows, srHidden, formFlow, replyNew, storeDay, rbAgentsDayOf: M => { RB.agentsModel = null; if (window.WFM) window.WFM._state.model = M; rbAgentsDay(); }, dmUnsent, qRow, eligFrom, rb: () => RB, wc: () => ({ WC, model: wcModel, deckBytes: wcDeckBytes, addFiles: wcAddFiles, paste: wcPasteRows }), upd: () => ({ ctx: updCtx, read: updRead, files: updFiles, apply: updApply, now: updNow }), spvUpd: () => ({ ctx: spvUpdCtx, read: spvUpdRead, apply: spvUpdApply, render: renderSpvUpd, tip: () => SPT, now: (pid, k, day, y, m) => spvNow(pid, k, day, dedPeriod(y, m)) }), pr: () => ({ PR, read: prRead, files: prFiles }), dedData: () => dedMailData(), applySettings,
  peopleSet: P => { state.people = P; watchSigs(); watchReplies(); watchObjs(); }, publishAgent: (pid, k) => publishAgent(pid, k), roleApply: () => applyRole(),
  leaves: () => ({ lvOf, lvAgentCopy, meLeaveHtml, lvParse, lvPlanSave, lvStart }),
  csat: () => ({ own: (k, pid) => csatOwn(k, state.roster.find(p => p._id === pid)), all: csatAll, parse: parseCsat, monthOf: csatMonthOf }),
  scan: () => rosterScan().map(f => ({ id: f.id, g: f.g, title: f.title })), punches: (y, m) => { const P = punchIndex(y, m); return { byPid: Object.fromEntries([...P.byPid].map(([k, v]) => [k, Object.fromEntries(v)])), first: P.first, last: P.last, left: P.left }; },
  fpAdh: (pid, y, m) => { const q = state.roster.find(x => x._id === pid); return q ? fpAdh(q, y, m) : null; } };   // for testing
Object.assign(window.__mc, { cmpFiles, rcRun, rcPasted });   // reconcile: for testing
Object.assign(window.__mc, { teamAll, isUnder, myTeam, editAttDay, waitingList, objCan: o => ({ answer: objCanAnswer(o), fix: objCanFix(o), mine: objIsMine(o) }), openDistPaste });   // managers: for testing
Object.assign(window.__mc, { howHtml });   // How this was counted: for testing
Object.assign(window.__mc, { mciMissing, mciCorrFile, mciCorrRead, isOutRow, sheetRoster, dedPeriodPeople, dedPeriod, tplGroups, incModel });   // the people left out, the incentive's gate and box (22 December 2026): for testing
Object.assign(window.__mc, { inMyLine, lineRefusal, localDb, FolderStore, arrangeOneToOne, publishAgent, tplShown });   // the reporting line: for testing
Object.assign(window.__mc, { watchDaily });   // the daily watch on a store (what connecting one does): for testing
Object.assign(window.__mc, { recogFiles, recogOpen, recogUse, recogForget, recog: (name, tables) => Recog.recognise(name, tables, recogOpts()) });   // recognise: for testing
Object.assign(window.__mc, { sysPropose, openMatch, applySysMatches, undoSysMatches, dupGroups, combinePlan, combineApply, dupSure, mergePeople, useSysNames, genesysNames, idRegistry, fillSysList, openDups, persistNameMemo, loadNameMemo, linkPeople, autoLinkNames, addPerson, updatePerson, removePeople, restorePeople });   // names: for testing
Object.assign(window.__mc, { ups: () => ({ UP, sig: upSig, holds: upHolds, count: monthFromUploads, stale: upStaleNote, monthKey, setPeriod, wsMonths, quality: qExportPeople }) });   // the month from its saved uploads: for testing
})();
