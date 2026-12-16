// The top bar for every role from 768 to 1920 px with a month loaded: the squeeze level glassBar() picks (tight, compact, mini), the
// tools' width, and whether the pages still overflow at the last level; then the same with two copies of Refresh data put before it
// (a measurement only, as the brief's mock-up: nothing is kept). Below 768 px (a phone): whether the page or the bar overflows,
// and whether the account button is still on the screen. Writes ux-baseline/inventory/bar.tsv and bar-summary.md.
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const page0 = path.resolve(process.argv[2] || 'out/mc.html'), dir = path.resolve(process.argv[3] || (process.env.UX_DIR || 'ux-baseline') + '/inventory'); fs.mkdirSync(dir, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, '../../test/fixture.js'), 'utf8');
const USERS = {
  admin: { id: 'u0', name: 'Sara K.', username: 'sara.k', role: 'admin' }, user: { id: 'u1', name: 'Yousef T.', username: 'yousef.t', role: 'user' },
  wfm: { id: 'u2', name: 'Noura B.', username: 'noura.b', role: 'wfm' }, senior: { id: 'u3', name: 'Faisal M.', username: 'faisal.m', role: 'senior' },
  spv: { id: 'u4', name: '', username: 'spv.one', role: 'spv', pid: 'p0' }, quality: { id: 'u5', name: 'Huda R.', username: 'huda.r', role: 'quality' },
  agent: { id: 'a1', name: 'Lina A.', username: 'lina.a', role: 'agent', pid: 'p20' },
};
const WIDTHS = []; for (let w = 768; w <= 1920; w += 16) WIDTHS.push(w); [1024, 1280, 1440].forEach(w => { if (!WIDTHS.includes(w)) WIDTHS.push(w); }); WIDTHS.sort((a, b) => a - b);
const read = p => p.evaluate(() => {
  const side = document.getElementById('sidebar'), seg = document.getElementById('wsSeg'), tools = document.querySelector('.appbar .tools');
  const lv = ['tight', 'compact', 'mini'].filter(c => side && side.classList.contains(c)).join(' ') || 'full';
  const acct = document.getElementById('acctBtn'), r = acct && acct.getBoundingClientRect();
  const segOver = seg ? seg.scrollWidth > seg.clientWidth + 1 : false, cur = seg && seg.querySelector('button[aria-current="page"]:not([hidden])');
  const visiblePages = seg ? [...seg.querySelectorAll('button:not([hidden])')].filter(bn => { const a = bn.getBoundingClientRect(), s = seg.getBoundingClientRect(); return a.right <= s.right + 1 && a.left >= s.left - 1; }).length : 0;
  const pages = seg ? seg.querySelectorAll('button:not([hidden])').length : 0, curPart = cur ? (() => { const a = cur.getBoundingClientRect(), s = seg.getBoundingClientRect(); return Math.max(0, Math.min(a.right, s.right) - Math.max(a.left, s.left)) / a.width; })() : 1;
  return { lv, tools: tools ? Math.round(tools.getBoundingClientRect().width) : 0, segOver, pages, visiblePages, curPart: Math.round(curPart * 100), pageOver: document.documentElement.scrollWidth - innerWidth, acctOn: !!(r && r.right <= innerWidth + 0.5 && r.width > 0), period: !!(document.getElementById('periodBtn') && document.getElementById('periodBtn').offsetWidth) };
});
const addTwo = p => p.evaluate(() => { const rb = document.getElementById('refreshBtn'); if (!rb || document.getElementById('mockUndo')) return; for (const id of ['mockUndo', 'mockRedo']) { const c = rb.cloneNode(true); c.id = id; rb.before(c); } });
const dropTwo = p => p.evaluate(() => { ['mockUndo', 'mockRedo'].forEach(id => { const e = document.getElementById(id); if (e) e.remove(); }); });
(async () => {
  const b = await chromium.launch(), rows = [];
  for (const [role, u] of Object.entries(USERS)) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', colorScheme: 'light' }), p = await ctx.newPage();
    await p.addInitScript(([fx, user]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = user; }, [fixture, u]);
    await p.goto('file://' + page0);
    await p.waitForFunction(() => window.__mc && window.__mc.state && window.__mc.state.rosterReady, null, { timeout: 20000 }).catch(() => {});
    await p.evaluate(() => { const M = window.__mc, F = window.__FIX__; M.state.history = F.history; M.state.finals = F.finals; M.state.histVer++; M.state.finVer++; M.state.wsMonth = '2026-09'; M.renderWs && M.renderWs(); });
    await p.waitForTimeout(500);
    for (const w of WIDTHS.concat([360, 390, 430, 600, 700])) {
      await p.setViewportSize({ width: w, height: 900 }); await p.waitForTimeout(140);
      const a = await read(p); await addTwo(p); await p.waitForTimeout(140); const z = await read(p); await dropTwo(p); await p.waitForTimeout(60);
      rows.push([role, w, a.lv, a.tools, a.segOver, a.visiblePages + '/' + a.pages, a.curPart, a.pageOver, a.acctOn, a.period, z.lv, z.tools, z.segOver, z.visiblePages + '/' + z.pages, z.curPart, z.pageOver, z.acctOn]);
    }
    await ctx.close();
  }
  const H = ['role', 'width', 'level', 'toolsW', 'pagesOverflow', 'pagesVisible', 'currentPageShown%', 'pageWiderBy', 'accountOnScreen', 'monthButton', '+2 level', '+2 toolsW', '+2 pagesOverflow', '+2 pagesVisible', '+2 currentPageShown%', '+2 pageWiderBy', '+2 accountOnScreen'];
  fs.writeFileSync(path.join(dir, 'bar.tsv'), [H, ...rows].map(r => r.join('\t')).join('\n') + '\n');
  console.log(rows.length + ' measurements');
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
