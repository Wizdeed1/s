// Preload for the baseline: every file a suite's page downloads is also kept in $UX_CAPTURE (a number, then the file's name).
// Usage: UX_CAPTURE=dir node -r ./ux-baseline/tools/capture.cjs test/<suite>.cjs …   Nothing in the suite or the page changes.
const fs = require('node:fs'), path = require('node:path');
const dir = process.env.UX_CAPTURE; if (dir) fs.mkdirSync(dir, { recursive: true });
let seq = 0;
const keep = d => { const n = String(++seq).padStart(3, '0') + '-' + d.suggestedFilename().replace(/[\\/:*?"<>|]/g, '_'); d.saveAs(path.join(dir, n)).catch(() => {}); };
const watchPage = p => { try { p.on('download', keep); } catch (e) {} };
const watchCtx = c => { try { c.on('page', watchPage); c.pages().forEach(watchPage); } catch (e) {} return c; };
if (dir) {
  const pw = require(require.resolve('playwright', { paths: [process.env.NODE_PATH || '', process.cwd()] }));
  for (const bt of [pw.chromium]) {
    const launch = bt.launch.bind(bt), persist = bt.launchPersistentContext.bind(bt);
    bt.launch = async (...a) => {
      const b = await launch(...a), nc = b.newContext.bind(b), np = b.newPage.bind(b);
      b.newContext = async (...x) => watchCtx(await nc(...x));
      b.newPage = async (...x) => { const p = await np(...x); watchPage(p); return p; };
      return b;
    };
    bt.launchPersistentContext = async (...a) => watchCtx(await persist(...a));
  }
}
