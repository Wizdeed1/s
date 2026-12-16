// The daily brand emails as outputs: the Report builder reads a day's exports (made-up, from the rb158 suite's run), then for
// every brand it made, Open in Outlook (.eml) and Download .html are pressed and the files kept in $UX_DIR/outputs/brand/.
// Usage: NODE_PATH=$(npm root -g) node tools/ux/brand_emails.cjs [page] [dir with the day's exports]
const { chromium } = require('playwright'); const fs = require('node:fs'), path = require('node:path');
const page0 = path.resolve(process.argv[2] || 'out/mc.html'), inDir = path.resolve(process.argv[3] || 'ux-baseline/outputs/rb158/out');
const out = path.resolve((process.env.UX_DIR || 'ux-baseline') + '/outputs/brand'); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, '../../test/fixture.js'), 'utf8');
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, acceptDownloads: true, reducedMotion: 'reduce' }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-10-08T09:00:00'));
  await p.addInitScript(([fx]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = { id: 'u1', name: 'Yousef T.', username: 'yousef.t', role: 'user' }; }, [fixture]);
  await p.goto('file://' + page0); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  await p.evaluate(() => { const S = window.__mc.state; S.wfmTab = 'builder'; window.__mc.setWs('wfm'); window.__mc.renderWs(); });
  await p.waitForSelector('#wfmRb [data-rbpick]', { state: 'attached', timeout: 30000 });
  const files = fs.readdirSync(inDir).filter(f => /\.csv$/i.test(f)).map(f => path.join(inDir, f));
  await p.setInputFiles('#wfmRb [data-rbpick]', files);
  await p.waitForFunction(n => window.__mc.rb().files.length >= n, files.length, { timeout: 30000 }); await p.waitForTimeout(1200);
  const tabs = await p.$$eval('#wfmRb [data-rbtab]', L => L.map(x => x.dataset.rbtab));
  let n = 0;
  for (const t of tabs) {
    await p.click(`#wfmRb [data-rbtab="${t}"]`); await p.waitForTimeout(500);
    for (const a of ['eml', 'html']) {
      if (!(await p.$(`#wfmRb [data-rba="${a}"]`))) continue;
      try { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 8000 }), p.click(`#wfmRb [data-rba="${a}"]`)]); await d.saveAs(path.join(out, `${t}-${d.suggestedFilename()}`)); n++; } catch (e) { console.log(`${t} ${a}: no file (${String(e.message).split('\n')[0].slice(0, 80)})`); }
    }
  }
  console.log(`${tabs.length} brands (${tabs.join(', ')}), ${n} files${errs.length ? ' · errors: ' + errs.join(' | ') : ''}`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
