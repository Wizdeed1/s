// The baseline screenshots: every role, every page it has, Light and Dark, at desktop, laptop, tablet and phone sizes, with the
// synthetic fixture and a month loaded (as test/shots.cjs opens a page). Writes ux-baseline/shots/<role>-<page>-<theme>-<size>.png
// and _layout.txt (the page wider than the screen, or a table heading over its first row, as shots.cjs checks).
// Usage: NODE_PATH=$(npm root -g) node tools/ux/shots_matrix.cjs out/mc.html ux-baseline/shots
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const page0 = path.resolve(process.argv[2] || 'out/mc.html'), out = path.resolve(process.argv[3] || (process.env.UX_DIR || 'ux-baseline') + '/shots'); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, '../../test/fixture.js'), 'utf8');
const USERS = {
  admin: { id: 'u0', name: 'Sara K.', username: 'sara.k', role: 'admin' }, user: { id: 'u1', name: 'Yousef T.', username: 'yousef.t', role: 'user' },
  wfm: { id: 'u2', name: 'Noura B.', username: 'noura.b', role: 'wfm' }, senior: { id: 'u3', name: 'Faisal M.', username: 'faisal.m', role: 'senior' },
  spv: { id: 'u4', name: '', username: 'spv.one', role: 'spv', pid: 'p0' }, quality: { id: 'u5', name: 'Huda R.', username: 'huda.r', role: 'quality' },
  agent: { id: 'a1', name: 'Lina A.', username: 'lina.a', role: 'agent', pid: 'p20' }, pending: { id: 'u9', name: 'Omar P.', username: 'omar.p', role: 'pending' },
};
const PAGES = { admin: ['dash', 'build', 'wfm', 'quality', 'cycle', 'team', 'results', 'show'], user: ['dash', 'build', 'wfm', 'team'], wfm: ['dash', 'wfm', 'results', 'team'],
  senior: ['dash', 'cycle', 'team', 'results', 'wfm'], spv: ['team'], quality: ['quality'], agent: ['me'], pending: ['wait'] };
const SIZES = { desktop: [1440, 900], laptop: [1280, 800], tablet: [768, 1024], phone: [390, 844] };
const only = process.argv[4] ? new RegExp(process.argv[4]) : null;
(async () => {
  const b = await chromium.launch(), notes = [];
  for (const [role, pages] of Object.entries(PAGES)) for (const theme of ['light', 'dark']) for (const [size, [w, h]] of Object.entries(SIZES)) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: 'reduce', colorScheme: theme });
    const p = await ctx.newPage(), errs = [];
    if (process.env.UX_CLOCK) await p.clock.setFixedTime(new Date(process.env.UX_CLOCK));   // the same day for two sets to compare (the bell's daily toast, the month to close)
    p.on('pageerror', e => errs.push('pageerror: ' + e.message));
    await p.addInitScript(([fx, user]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = user; }, [fixture, USERS[role]]);
    await p.goto('file://' + page0);
    await p.waitForFunction(() => window.__mc && window.__mc.state && (window.__mc.state.rosterReady || window.__mc.state.ws), null, { timeout: 20000 }).catch(() => {});
    for (const ws of pages) {
      const name = `${role}-${ws}-${theme}-${size}`; if (only && !only.test(name)) continue;
      await p.evaluate(ws => { const M = window.__mc, F = window.__FIX__; if (!M || !M.state) return; M.state.history = F.history; M.state.finals = F.finals; M.state.histVer++; M.state.finVer++; if (ws !== 'wait' && M.setWs) M.setWs(ws); if (M.renderWs && ws !== 'build') M.renderWs(); window.scrollTo(0, 0); }, ws).catch(e => errs.push('setWs: ' + e.message));
      await p.waitForTimeout(600);
      await p.screenshot({ path: path.join(out, name + '.png'), fullPage: false });
      const lay = await p.evaluate(() => { const o = [], over = document.documentElement.scrollWidth - innerWidth; if (over > 1) o.push(`the page is ${over}px wider than the screen`); return o; });
      notes.push(`${name}\t${[...lay, ...errs.splice(0)].join(' · ') || 'ok'}`);
    }
    await ctx.close();
  }
  fs.writeFileSync(path.join(out, '_layout.txt'), notes.join('\n') + '\n');
  console.log(`${notes.length} screenshots, ${notes.filter(n => !n.endsWith('\tok')).length} with a note`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
