// The screenshots before and after a round, compared pixel by pixel in the browser (no image library needed): for each one, the
// share of pixels that changed and where (the top bar, the page under it), so a change of look shows at once.
// Usage: NODE_PATH=$(npm root -g) node tools/ux/compare_shots.cjs [before=ux-baseline/shots] [after=ux-after/shots] [barHeight=64]
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const A = path.resolve(process.argv[2] || 'ux-baseline/shots'), B = path.resolve(process.argv[3] || 'ux-after/shots'), BAR = +(process.argv[4] || 64);
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext()).newPage();
  await p.setContent('<canvas id="a"></canvas><canvas id="b"></canvas>');
  const names = fs.readdirSync(A).filter(f => /\.png$/.test(f)).sort(), rows = [];
  for (const n of names) {
    if (!fs.existsSync(path.join(B, n))) { rows.push({ n, only: 'before' }); continue; }
    const da = 'data:image/png;base64,' + fs.readFileSync(path.join(A, n)).toString('base64'), db = 'data:image/png;base64,' + fs.readFileSync(path.join(B, n)).toString('base64');
    const r = await p.evaluate(async ([da, db, BAR]) => {
      const load = src => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
      const [ia, ib] = await Promise.all([load(da), load(db)]);
      if (ia.width !== ib.width || ia.height !== ib.height) return { size: `${ia.width}×${ia.height} → ${ib.width}×${ib.height}` };
      const w = ia.width, h = ia.height, px = img => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(img, 0, 0); return g.getImageData(0, 0, w, h).data; };
      const x = px(ia), y = px(ib); let bar = 0, page = 0, top = h, bottom = -1;
      for (let i = 0; i < x.length; i += 4) {
        if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) <= 24) continue;
        const row = (i / 4 / w) | 0; if (row < BAR) bar++; else { page++; if (row < top) top = row; if (row > bottom) bottom = row; }
      }
      return { bar: bar / (w * Math.min(BAR, h)), page: page / (w * Math.max(1, h - BAR)), top, bottom };
    }, [da, db, BAR]);
    rows.push({ n, ...r });
  }
  for (const n of fs.readdirSync(B).filter(f => /\.png$/.test(f) && !names.includes(f))) rows.push({ n, only: 'after' });
  const same = rows.filter(r => !r.only && !r.size && r.bar === 0 && r.page === 0), barOnly = rows.filter(r => !r.only && !r.size && r.bar > 0 && r.page === 0);
  const page = rows.filter(r => !r.only && !r.size && r.page > 0), other = rows.filter(r => r.only || r.size);
  console.log(`${rows.length} screenshots: ${same.length} the same, ${barOnly.length} different in the top bar only, ${page.length} different under the bar, ${other.length} sized differently or on one side`);
  for (const r of page) console.log(`  ${r.n}: ${(r.page * 100).toFixed(2)}% of the page (rows ${r.top}–${r.bottom})${r.bar ? `, ${(r.bar * 100).toFixed(1)}% of the bar` : ''}`);
  for (const r of other) console.log(`  ${r.n}: ${r.only ? 'only ' + r.only : r.size}`);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
