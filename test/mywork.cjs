// Edition 2.0, phase 1: My work and the hand-offs (Master Document 3.4, 4.0, 9.1). Every role's first page opens on My work, the
// same list as the bell, late first; each line has one action that opens its place with the action ready. Every hand-off reaches
// the next owner by itself, worked out from records the tool already keeps: the incentive file built (the senior manager's review
// email), built again after the review email, the month built (the WFM manager's deduction email), the quality scores after the
// incentive file (the analyst's rebuild), a person waiting for a role (the admin, in the bell's number: R19), an agent waiting for
// approval (their supervisor), the EVAL template when the month changes (the quality team), records that could not be opened and
// the first day's setup (the admin). Text from people cannot run in it, and nothing new is stored to make it.
// Made-up people only. Usage: node test/mywork.cjs page.html outDir
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const [page0, out = path.join(__dirname, 'out-mywork')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const page = path.resolve(page0), fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const errs = [];
const U = {
  admin: { id: 'u0', name: 'Sara K.', username: 'sara.k', role: 'admin' },
  user: { id: 'u1', name: 'Yousef T.', username: 'yousef.t', role: 'user' },
  wfm: { id: 'u2', name: 'Maha W.', username: 'maha.w', role: 'wfm' },
  senior: { id: 'u3', name: 'Faisal S.', username: 'faisal.s', role: 'senior' },
  spv: { id: 'u4', name: '', username: 'spv.one', role: 'spv', pid: 'p0' },
  quality: { id: 'u5', name: 'Rana Q.', username: 'rana.q', role: 'quality' },
};
const HOME = { admin: 'dash', user: 'dash', wfm: 'dash', senior: 'dash', spv: 'team', quality: 'quality' };
/** a shared store in memory (not this browser's own): what is written is in window.__mem */
const STORE = () => {
  const S = window.__mc.state, mem = window.__mem = {}, subs = [], cp = v => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
  const snap = p => ({ docs: Object.keys(mem).filter(k => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).map(k => ({ id: k.slice(p.length + 1), data: () => cp(mem[k]) })) });
  const tell = id => subs.forEach(x => { if (id.startsWith(x.p + '/') && !id.slice(x.p.length + 1).includes('/')) setTimeout(() => x.cb(snap(x.p)), 0); });
  S.db = { local: false, persistent: true, problems: () => window.__problems || [],
    doc: id => ({ set: async v => { mem[id] = cp(v); tell(id); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...cp(v) }; tell(id); }, delete: async () => { delete mem[id]; tell(id); }, get: async () => ({ exists: id in mem, data: () => cp(mem[id]) }) }),
    collection: p => ({ onSnapshot: cb => { subs.push({ p, cb }); setTimeout(() => cb(snap(p)), 0); return () => {}; }, get: async () => snap(p) }) };
};
async function open(b, r, clock = '2026-10-06T10:00:00') {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(`${r}: ${e.message}`));
  await p.clock.setFixedTime(new Date(clock));
  await p.addInitScript(([fx, u]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; }, [fixture, U[r]]);
  await p.goto('file://' + page); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  await p.evaluate(`(${STORE})()`);
  await p.evaluate(() => { const S = window.__mc.state, F = window.__FIX__; S.history = F.history; S.finals = {}; S.histVer++; S.finVer++; });
  await home(p);
  return { ctx, p };
}
const home = async p => { await p.evaluate(() => { const M = window.__mc; M.setWs(M.state.ws); M.renderWs(); }); await p.waitForTimeout(350); };
const lines = p => p.evaluate(() => [...document.querySelectorAll('#myWork .mwlist > li')].map(li => ({ cls: li.className, chip: (li.querySelector('.mwchip') || {}).textContent, t: (li.querySelector('.tli b') || {}).textContent, go: (li.querySelector('[data-tgo]') || {}).dataset ? li.querySelector('[data-tgo]') && li.querySelector('[data-tgo]').dataset.tgo : '' })));
const bellN = p => p.evaluate(() => { const b = document.getElementById('bellN'); return b && !b.hidden ? +b.textContent : 0; });

(async () => {
  const b = await chromium.launch();
  // ---- 1. every role's first page opens on My work, in its place, late first, and the bell lists the same lines
  for (const r of Object.keys(U)) {
    const { ctx, p } = await open(b, r);
    const d = await p.evaluate(h => {
      const el = document.getElementById('myWork'), v = document.getElementById('v-' + h);
      const place = !el || !v ? false : h === 'dash' ? el.parentNode === v && el.nextElementSibling === document.getElementById('dashBody') : !!(el.previousElementSibling && el.previousElementSibling.classList.contains('viewhead'));
      return { ws: window.__mc.state.ws, shown: !!el && !el.hidden, place, title: el ? (el.querySelector('h2') || {}).textContent : '' };
    }, HOME[r]);
    const L = await lines(p), rank = c => (/mw-late/.test(c) ? 0 : /mw-soon/.test(c) ? 1 : /mw-done/.test(c) ? 4 : 2);
    const sorted = L.every((x, i) => !i || rank(L[i - 1].cls) <= rank(x.cls));
    ok(d.ws === HOME[r] && d.shown && d.place && d.title === 'My work', `${r}: the first page (${HOME[r]}) opens on My work, ${HOME[r] === 'dash' ? 'before the Dashboard' : 'right under the page title'} (${L.length} lines)`);
    ok(sorted && L.every(x => x.chip), `${r}: each line has its chip, late first: ${L.map(x => x.chip).join(', ') || 'none'}`);
    await p.click('#bell'); await p.waitForTimeout(400);
    const bt = await p.evaluate(() => [...document.querySelectorAll('#notesTodo .tlist li .tli b')].map(x => { const c = x.querySelector('.mwchip'); return x.textContent.replace(c ? c.textContent : '', '').trim(); }));
    ok(L.every(x => bt.some(t => t.includes(x.t.slice(0, 30)))), `${r}: the bell opens the same list (${bt.length} lines)`);
    await p.keyboard.press('Escape');
    if (r === 'admin') await p.screenshot({ path: path.join(out, 'mywork-admin.png') });
    await ctx.close();
  }

  // ---- 2. the hand-offs, each reaching the next owner by itself
  { // the senior manager: the incentive file built → the review email; built again after it → said, for the final
    const { ctx, p } = await open(b, 'senior');
    await p.evaluate(() => { window.__mem['repmeta/r1'] = { id: 'r1', k: '2026-09', kind: 'incentive', name: 'MC_all_team_incentive _data -2026-09.xlsx', at: '2026-10-02T08:00:00Z', by: 'Yousef T.' }; });
    // the saved workbooks' list is read again at most once a minute: the clock moves on
    await p.clock.setFixedTime(new Date('2026-10-06T10:01:30')); await p.evaluate(() => window.__mc.renderWs()); await p.waitForTimeout(500); await home(p);
    let L = await lines(p); const rv = L.find(x => /Send the incentive data for review/.test(x.t));
    ok(!!rv && rv.chip === 'New' && rv.go === 'incmail:review@2026-09', `senior: the incentive file built → "${rv ? rv.t : 'no line'}" (${rv ? rv.chip : ''})`);
    const n1 = await bellN(p);
    if (rv) { await p.click('#myWork [data-tgo="incmail:review@2026-09"]'); await p.waitForTimeout(400); }
    const at = await p.evaluate(() => { const S = window.__mc.state; return { ws: S.ws, tab: S.cycTab, stage: S.mailStage }; });
    ok(at.ws === 'cycle' && at.tab === 'mail' && at.stage === 'review', `  its button opens the incentive email on its review stage (${JSON.stringify(at)}); the bell counts it (${n1})`);
    await p.evaluate(() => { const S = window.__mc.state; S.cycles['2026-09'] = { ...(S.cycles['2026-09'] || {}), k: '2026-09', sent: { incReview: { at: '2026-10-03T08:00:00Z', by: 'Faisal S.', how: 'Downloaded' } } }; window.__mem['repmeta/r2'] = { id: 'r2', k: '2026-09', kind: 'incentive', name: 'MC_all_team_incentive _data -2026-09.xlsx', at: '2026-10-05T08:00:00Z', by: 'Yousef T.' }; });
    await p.evaluate(() => window.__mc.setWs('dash'));
    await p.clock.setFixedTime(new Date('2026-10-06T10:03:00')); await p.evaluate(() => window.__mc.renderWs()); await p.waitForTimeout(600); await p.evaluate(() => window.__mc.renderWs()); await p.waitForTimeout(300);
    L = await lines(p);
    ok(L.some(x => /Incentive file rebuilt after the review email/.test(x.t)) && !L.some(x => /Send the incentive data for review/.test(x.t)), `senior: built again after the review email → "Incentive file rebuilt after the review email"`);
    await ctx.close();
  }
  { // the WFM manager: the month built → the deduction email for review, opened on its review stage
    const { ctx, p } = await open(b, 'wfm');
    const L = await lines(p), x = L.find(y => /Deduction email for review ready/.test(y.t));
    ok(!!x && x.chip === 'New', `wfm: the month built → "${x ? x.t : 'no line'}"`);
    if (x) { await p.click(`#myWork [data-tgo="${x.go}"]`); await p.waitForTimeout(400); }
    const at = await p.evaluate(() => { const S = window.__mc.state; return { ws: S.ws, tab: S.wfmTab, kind: S.mailKind, stage: S.mailStage }; });
    ok(at.ws === 'wfm' && ['mail', 'emails'].includes(at.tab) && at.kind === 'ded' && at.stage === 'review', `  it opens the deduction email for review (${JSON.stringify(at)})`);
    await ctx.close();
  }
  { // the WFM analyst: the quality scores changed after the incentive file was built → build it again
    const { ctx, p } = await open(b, 'user');
    await p.evaluate(() => { const M = window.__mc, S = M.state, R = M.rep(), k = `${S.y}-${String(S.m).padStart(2, '0')}`; R.loaded = true; R.list = [{ id: 'r9', k, kind: 'incentive', name: 'inc.xlsx', at: '2026-10-02T08:00:00Z', by: 'Yousef T.' }]; S.quality[k] = { k, at: '2026-10-04T08:00:00Z', by: 'Rana Q.', unmatched: [], rows: [] }; });
    await home(p);
    const L = await lines(p), x = L.find(y => /older than the quality scores/.test(y.t));
    ok(!!x && x.go === 'expinc', `user: the EVAL linked after the incentive file was built → "${x ? x.t : 'no line'}"`);
    await ctx.close();
  }
  { // the admin: a person waiting for a role (in the bell's number), records that could not be opened, the first day's setup;
    // the person's own words are only text
    const { ctx, p } = await open(b, 'admin');
    const n0 = await bellN(p);
    await p.evaluate(() => { const S = window.__mc.state; S.people = [...(S.people || []), { id: 'w1', name: '<img src=x onerror="window.__xss=1">Dana <b>R.</b>', username: 'dana.r', role: 'pending', kind: 'staff' }]; window.__problems = [{ path: 'roster/p9', code: 'timeout' }]; S.settingsKept = false; });
    await home(p);
    const L = await lines(p), w = L.find(y => /account waiting for a role/.test(y.t)), pr = L.find(y => /could not be opened/.test(y.t)), su = L.find(y => /Set up the shared data/.test(y.t));
    const n1 = await bellN(p);
    ok(!!w && w.go === 'accounts' && n1 === n0 + 1, `admin: a person waiting for a role → "${w ? w.t : 'no line'}", and the bell's number goes from ${n0} to ${n1} (R19)`);
    ok(!!pr && pr.go === 'refresh' && !!su && su.go === 'settings', `admin: "${pr ? pr.t : 'no line'}" (Refresh data) and "${su ? su.t : 'no line'}" (Settings)`);
    const x = await p.evaluate(() => ({ ran: !!window.__xss, img: !!document.querySelector('#myWork img, #notesTodo img'), text: /<img src=x/.test(document.getElementById('myWork').textContent) }));
    ok(!x.ran && !x.img && x.text, `admin: a name with markup is shown as text in My work, and nothing in it runs`);
    await ctx.close();
  }
  { // a supervisor: an agent waiting for approval; the quality team: the EVAL template when the month changes
    const { ctx, p } = await open(b, 'spv');
    await p.evaluate(() => { const S = window.__mc.state; S.people = [...(S.people || []), { id: 'w2', name: 'Noura S.', username: 'noura.s', role: 'pending', kind: 'agent', wantSpv: 'p0' }]; });
    await home(p);
    const L = await lines(p), x = L.find(y => /waiting for your approval/.test(y.t));
    ok(!!x && x.chip === 'New' && x.go === 'approvals', `spv: an agent who picked this supervisor → "${x ? x.t : 'no line'}"`);
    await ctx.close();
    const q = await open(b, 'quality', '2026-10-02T09:00:00');
    await q.p.evaluate(() => { window.__mc.state.quality = {}; }); await home(q.p);
    const Q = await lines(q.p), t = Q.find(y => /The EVAL template for/.test(y.t));
    ok(!!t && /^qtpl@/.test(t.go), `quality: the month changed and no EVAL yet → "${t ? t.t : 'no line'}"`);
    if (t) { await q.p.click(`#myWork [data-tgo="${t.go}"]`); await q.p.waitForTimeout(400); }
    ok(await q.p.evaluate(() => window.__mc.state.ws === 'quality'), '  its button opens the Quality page on the EVAL template');
    await q.ctx.close();
  }
  { // nothing new is stored to make My work, and Show all shows every line
    const { ctx, p } = await open(b, 'admin');
    const before = await p.evaluate(() => Object.keys(window.__mem).sort().join());
    for (let i = 0; i < 3; i++) await home(p);
    await p.click('#bell'); await p.waitForTimeout(300); await p.keyboard.press('Escape');
    const after = await p.evaluate(() => Object.keys(window.__mem).sort().join());
    ok(before === after, `nothing is written to make My work or the bell (${after.split(',').filter(Boolean).length} records, the same before and after)`);
    await p.evaluate(() => { const S = window.__mc.state; S.people = [...(S.people || []), ...Array.from({ length: 3 }, (_, i) => ({ id: 'z' + i, name: 'Person ' + i, username: 'p' + i, role: 'pending', kind: 'staff' }))]; window.__problems = [{ path: 'x/y', code: 'locked' }]; S.settingsKept = false; });
    await home(p);
    const n = await p.evaluate(() => document.querySelectorAll('#myWork .mwlist > li').length), more = await p.$('#myWork [data-mwall]');
    if (more) { await more.click(); await p.waitForTimeout(300); }
    const all = await p.evaluate(() => ({ n: document.querySelectorAll('#myWork .mwlist > li').length, exp: (document.querySelector('#myWork [data-mwall]') || {}).getAttribute && document.querySelector('#myWork [data-mwall]').getAttribute('aria-expanded') }));
    ok(!more || (all.n > n && all.exp === 'true'), `Show all: ${n} lines first${more ? `, then all ${all.n}` : ' (all of them fit)'}`);
    await ctx.close();
  }
  await b.close();
  ok(!errs.length, `no page errors${errs.length ? ': ' + errs.join(' | ') : ''}`);
  console.log(bad ? `\n${bad} check(s) failed` : '\nall checks passed');
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
