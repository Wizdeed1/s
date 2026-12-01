// The Phase 2 walker's frame: a page as a role with the synthetic month, a counter in the page (real clicks, keys, files chosen;
// the pages, tabs, drawers and dialogs it went through), and the walker's own notes (decisions, waits, leaving Cadence, what had to
// be remembered). Only real interactions are counted; the set-up before a job (the hooks) is not.
const { chromium } = require('playwright'); const fs = require('node:fs'), path = require('node:path');
const fixture = fs.readFileSync(path.join(__dirname, '../../test/fixture.js'), 'utf8');
const USERS = { admin: { id: 'u0', name: 'Sara K.', username: 'sara.k', role: 'admin' }, user: { id: 'u1', name: 'Yousef T.', username: 'yousef.t', role: 'user' }, wfm: { id: 'u2', name: 'Noura B.', username: 'noura.b', role: 'wfm' }, senior: { id: 'u3', name: 'Faisal M.', username: 'faisal.m', role: 'senior' }, spv: { id: 'u4', name: '', username: 'spv.one', role: 'spv', pid: 'p0' }, quality: { id: 'u5', name: 'Huda R.', username: 'huda.r', role: 'quality' }, agent: { id: 'a1', name: 'Lina A.', username: 'lina.a', role: 'agent', pid: 'p20' } };
const COUNTER = `(() => {
  const C = window.__uxc = { clicks: 0, keys: 0, files: 0, trail: [], drawers: [], dialogs: [], toasts: 0, on: false };
  const add = (a, v) => { if (C.on && v && a[a.length - 1] !== v) a.push(v); };
  document.addEventListener('click', e => { if (C.on && e.isTrusted) C.clicks++; }, true);
  document.addEventListener('keydown', e => { if (C.on && e.isTrusted && !['Shift', 'Control', 'Meta', 'Alt'].includes(e.key)) C.keys++; }, true);
  document.addEventListener('change', e => { if (C.on && e.isTrusted && e.target && e.target.type === 'file') C.files++; }, true);
  setInterval(() => {
    const M = window.__mc, S = M && M.state; if (!S || !C.on) return;
    const sub = S.ws === 'wfm' ? S.wfmTab : S.ws === 'build' ? S.step + (S.step === 'review' ? '›' + (S.tab || '') : '') : S.ws === 'cycle' ? S.cycTab : S.ws === 'team' ? S.teamTab : '';
    add(C.trail, S.ws + (sub ? '›' + sub : ''));
    document.querySelectorAll('.drawer:not([hidden])').forEach(d => { if (C.on && !C.drawers.includes(d.id)) C.drawers.push(d.id); });
    document.querySelectorAll('.dlg:not([hidden]), dialog[open]').forEach(d => { if (C.on && !C.dialogs.includes(d.id)) C.dialogs.push(d.id); });
    const t = document.getElementById('toast'); if (t && !t.hidden && t.dataset.uxSeen !== document.getElementById('toastMsg').textContent) { t.dataset.uxSeen = document.getElementById('toastMsg').textContent; C.toasts++; }
  }, 80);
})();`;
async function walk(b, def, opts = {}) {
  const ctx = await b.newContext({ viewport: { width: opts.w || 1440, height: opts.h || 900 }, acceptDownloads: true, reducedMotion: 'reduce' });
  const p = await ctx.newPage(), errs = [], downloads = [];
  if (process.env.UX_CLOCK) await p.clock.setFixedTime(new Date(process.env.UX_CLOCK));   // the same day for two walks to compare (a job's file can be "this month's")
  const keepDir = path.resolve((process.env.UX_DIR || 'ux-baseline') + '/outputs/walk/' + def.id); fs.mkdirSync(keepDir, { recursive: true });
  p.on('pageerror', e => errs.push(e.message)); p.on('download', d => { downloads.push(d.suggestedFilename()); d.saveAs(path.join(keepDir, String(downloads.length).padStart(2, '0') + '-' + d.suggestedFilename().replace(/[\\/:*?"<>|]/g, '_'))).catch(() => {}); });
  await p.addInitScript(([fx, user, counter]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = user; eval(counter); }, [fixture, USERS[def.role], COUNTER]);
  await p.goto('file://' + path.resolve(opts.page || 'out/mc.html'));
  await p.waitForFunction(() => window.__mc && window.__mc.state && window.__mc.state.rosterReady, null, { timeout: 20000 }).catch(() => {});
  if (def.setup) await def.setup(p);
  await p.waitForTimeout(400);
  const J = { decisions: [], waits: [], leave: [], remember: [], typed: 0, chars: 0, notes: [], risk: [] };
  const H = {
    p, J,
    decide: what => J.decisions.push(what),
    leave: where => J.leave.push(where),
    remember: what => J.remember.push(what),
    risk: what => J.risk.push(what),
    note: what => J.notes.push(what),
    async fill(sel, text) { await p.fill(sel, text); J.typed++; J.chars += String(text).length; },
    async waitFor(sel, label, o = {}) { const t = Date.now(); await p.waitForSelector(sel, { timeout: o.timeout || 30000, state: o.state }); const ms = Date.now() - t; if (ms > 400) J.waits.push(`${label} ${(ms / 1000).toFixed(1)} s`); },
    async dl(action, label) { const t = Date.now(); const [d] = await Promise.all([p.waitForEvent('download', { timeout: 30000 }), action()]); const ms = Date.now() - t; if (ms > 400) J.waits.push(`${label || d.suggestedFilename()} ${(ms / 1000).toFixed(1)} s`); return d; },
    async tryDl(action, label) { try { const t = Date.now(); const [d] = await Promise.all([p.waitForEvent('download', { timeout: 6000 }), action()]); const ms = Date.now() - t; if (ms > 400) J.waits.push(`${label} ${(ms / 1000).toFixed(1)} s`); return d; } catch (e) { J.notes.push(`${label}: no file in this walk (${String(e.message).split('\n')[0].slice(0, 60)})`); return null; } },
  };
  await p.evaluate(() => { window.__uxc.on = true; });
  let ok = true, err = '';
  try { await def.run(H); } catch (e) { ok = false; err = String(e.message || e).split('\n')[0].slice(0, 200); }
  await p.waitForTimeout(250);
  const C = await p.evaluate(() => { const c = window.__uxc; c.on = false; return { clicks: c.clicks, keys: c.keys, files: c.files, trail: c.trail, drawers: c.drawers, dialogs: c.dialogs, toasts: c.toasts }; });
  if (opts.shot) await p.screenshot({ path: opts.shot });
  await ctx.close();
  const places = [...new Set(C.trail)];
  return { id: def.id, role: def.role, job: def.job, freq: def.freq, ok, err, errs, places: places.length, trail: C.trail.join(' → '), drawers: C.drawers, dialogs: C.dialogs, clicks: C.clicks, keys: C.keys + J.chars, typedValues: J.typed, files: C.files, decisions: J.decisions, waits: J.waits, leave: J.leave, remember: J.remember, risk: J.risk, notes: J.notes, downloads, toasts: C.toasts, scale: def.scale || '' };
}
module.exports = { walk, USERS, chromium };
