// A month from its saved uploads, Resolve's answers kept, Saved uploads folded away, and the Quality results workbook by department.
// 1. October's exports dropped into an empty Build, then September's while Build holds October: Build keeps October, September's
//    history gets only the Genesys numbers (as before), and its four files are now kept in Saved uploads under September.
//    September's fingerprint report dropped while Build holds October is kept under September too, not counted into October.
// 2. Saved uploads is one folded line on Import: how many files, in how many months, and which month Build holds.
// 3. Results: September chosen in the toolbar's reporting period is counted from its saved uploads (no dropping them again): Build
//    takes September, its record in the history is the tool's count with the mark of the files (ups), and a message says so. The
//    fingerprint report counts: late in whole minutes from the first punch against the 9:00 start (9:03:42 is 3 minutes).
//    October chosen next is not counted again (its record already comes from its uploads). A record that misses some uploads
//    shows a line on Results, and Count it now counts the month.
// 4. The Quality results workbook: one sheet per department, everyone of the month whose scorecard has a quality KPI ("No
//    evaluation" while there is no EVAL), then the Final EVAL's numbers as the quality team's template has them, and the team leads.
// 5. Resolve: Not now and Find who it is (Match) put a question aside for the month, and it stays aside after the page is opened
//    again; Show again brings both back; Add as a new person asks the brand, team and National ID on the card (Escape goes back),
//    and the new person is not asked about again.
// Made-up people (test/fixture.js) and exports (test/exports.cjs, September and October 2026); the Final EVAL from test/evalbook.cjs.
// Usage: node test/monthups.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const Core = require('../js/core.js'), Writer2 = require('../js/writer2.js');
const { evalBook } = require('./evalbook.cjs');
const [page0, out = path.join(__dirname, 'out-monthups')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const near = (a, b) => (a == null || b == null ? a === b : Math.abs(a - b) < 1e-4);
/** a month's made-up exports (Book1.csv, a file the tool does not know, left out) */
const exportsOf = m => { const d = path.join(out, `exports-monthups-${m}`); execFileSync(process.execPath, [path.join(__dirname, 'exports.cjs'), d, String(m)]); return fs.readdirSync(d).filter(f => /\.csv$/i.test(f) && !/^Book1/.test(f)).map(f => path.join(d, f)); };
/** a workbook's sheets in order: [{ name, head: [titles of row 3], rows: [[cells of a data row]] }] (text and numbers) */
async function sheetsOf(buf) {
  const z = await Core.readZip(buf), wb = await z.text('xl/workbook.xml'), rels = await z.text('xl/_rels/workbook.xml.rels');
  const target = id => { const m = new RegExp(`Id="${id}"[^>]*Target="([^"]+)"`).exec(rels) || new RegExp(`Target="([^"]+)"[^>]*Id="${id}"`).exec(rels); return m ? 'xl/' + m[1].replace(/^\/?xl\//, '') : ''; };
  const out = [];
  for (const [, name, rid] of wb.matchAll(/<sheet [^>]*name="([^"]+)"[^>]*r:id="([^"]+)"/g)) {
    const x = await z.text(target(rid)), grid = new Map();
    for (const [, col, row, attrs, inner] of x.matchAll(/<c r="([A-Z]+)(\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const v = !inner ? null : /t="inlineStr"/.test(attrs) ? ((inner.match(/<t[^>]*>([^<]*)<\/t>/) || [])[1] ?? '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"') : (inner.match(/<v>([^<]*)<\/v>/) ? +inner.match(/<v>([^<]*)<\/v>/)[1] : null);
      const c = col.split('').reduce((a, ch) => a * 26 + ch.charCodeAt(0) - 64, 0) - 1;
      if (!grid.has(+row)) grid.set(+row, []); grid.get(+row)[c] = v;
    }
    const rows = [...grid.keys()].filter(r => r > 3).sort((a, b) => a - b).map(r => grid.get(r));
    out.push({ name: name.replace(/&amp;/g, '&'), head: grid.get(3) || [], rows });
  }
  return out;
}
(async () => {
  const SEP = exportsOf(9), OCT = exportsOf(10);
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', acceptDownloads: true }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-10-20T10:00:00'));   // September is the month being closed, October the running one
  const U = { id: 'u9', name: 'Amal A.', username: 'amal.a', role: 'admin' };
  await p.addInitScript(([fx, u]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true;
    // the fingerprint report's person (the 8th agent) is on the SM team: a punch judges the day only for the team whose late minutes come from the fingerprint
    // report; everyone else in the Genesys schedule is counted from their Genesys sign-on, punches or not
    const R = window.__FIX__.roster, sm = R.filter(q => q.team !== 'OP').slice(0, 40)[7].name;
    window.__ROSTER__ = R.map(q => (q.name === sm ? { ...q, team: 'SM' } : q)); window.__mcUser = u; }, [fixture, U]);
  const boot = async () => { await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady); };
  await boot();
  // the shared data, in memory (the harness has none of its own), so the month is saved to the history as the page is used
  await p.evaluate(() => {
    const S = window.__mc.state, mem = {}, subs = [];
    const snap = path => ({ docs: Object.keys(mem).filter(k => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map(k => ({ id: k.slice(path.length + 1), data: () => mem[k] })) });
    const tell = id => subs.forEach(x => { if (id.startsWith(x.path + '/')) setTimeout(() => x.cb(snap(x.path)), 0); });
    S.db = { local: true, persistent: true, problems: () => [], doc: id => ({ id: id.split('/').pop(), path: id, set: async v => { mem[id] = JSON.parse(JSON.stringify(v)); tell(id); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...v }; tell(id); }, delete: async () => { delete mem[id]; tell(id); }, get: async () => ({ exists: !!mem[id], data: () => mem[id] }) }),
      collection: path => ({ onSnapshot: cb => { subs.push({ path, cb }); setTimeout(() => cb(snap(path)), 0); return () => {}; }, get: async () => snap(path) }) };
    const F = window.__FIX__; S.history = Object.fromEntries(Object.entries(F.history).filter(([k]) => k < '2026-09')); S.finals = Object.fromEntries(Object.entries(F.finals || {}).filter(([k]) => k < '2026-09')); S.histVer++; S.finVer++;
  });
  const ev = fn => p.evaluate(fn);
  const kNow = () => ev(() => window.__mc.ups().monthKey());

  // ---- 1. October into an empty Build, then September while Build holds October
  await ev(() => { window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', OCT);
  await p.waitForFunction(() => { const M = window.__mc, S = M.state; return S.ctx && !S.pending.length && M.ups().monthKey() === '2026-10' && M.ups().UP.list.length === 4; }, null, { timeout: 60000 });
  await p.waitForFunction(() => { const H = window.__mc.state.history['2026-10']; return !!(H && H.ups); }, null, { timeout: 20000 });
  const o1 = await ev(() => { const M = window.__mc, X = M.ups(); return { ups: M.state.history['2026-10'].ups, sig: X.sig('2026-10') }; });
  ok(o1.ups === o1.sig, `October counted in Build is saved to the history with the mark of its 4 uploads (${o1.ups})`);
  await p.setInputFiles('#picker', SEP);
  await p.waitForFunction(() => { const X = window.__mc.ups(); return !window.__mc.state.pending.length && X.UP.list.filter(m => m.k === '2026-09').length === 4; }, null, { timeout: 60000 });
  await p.waitForTimeout(600);
  const s1 = await ev(() => { const M = window.__mc, H = M.state.history['2026-09'] || {}; return { k: M.ups().monthKey(), src: H.src || '', fin: (H.rows || []).filter(r => r.fin != null).length, rows: (H.rows || []).length, sep: M.ups().UP.list.filter(m => m.k === '2026-09').map(m => m.name).sort() }; });
  ok(s1.k === '2026-10' && s1.src === 'Genesys exports' && s1.rows > 0 && !s1.fin, `September's exports dropped while Build holds October: Build keeps October; September's history has only the Genesys numbers (${s1.rows} rows, no final %)`);
  ok(s1.sep.length === 4, `and September's four files are kept in Saved uploads under September (${s1.sep.join(', ')})`);
  // September's fingerprint report while Build holds October (the MCFP logs: every cell text, the dates month first, running to the
  // next month's 1st): kept under September with its files, and not counted into October
  const fx = await p.evaluate(() => window.__FIX__.roster.filter(q => q.team !== 'OP').slice(0, 40)[7]), FP = 'MCFPLogs01092026_01102026.xlsx';
  const WS = new Writer2.Styles(), FS = new Writer2.Sheet('MCFPLogs01092026_01102026');
  [['Name', 'No.', 'Date/Time', 'Location ID'], [fx.name, '901', '9/7/2026 9:07:31 AM', '3'], [fx.name, '901', '9/7/2026 5:31:10 PM', '4'], [fx.name, '901', '9/8/2026 9:03:42 AM', '3'],
    [fx.name, '901', '9/8/2026 5:30:02 PM', '4'], [fx.name, '901', '10/1/2026 8:58:00 AM', '3']].forEach((r, i) => r.forEach((v, j) => FS.set(i + 1, j + 1, v)));
  fs.writeFileSync(path.join(out, FP), Buffer.from(await Writer2.pack([FS], WS)));
  await p.setInputFiles('#picker', path.join(out, FP));
  await p.waitForFunction(fp => !window.__mc.state.pending.length && window.__mc.ups().UP.list.some(m => m.name === fp), FP, { timeout: 30000 });
  const fpk = await p.evaluate(fp => { const M = window.__mc, m = M.ups().UP.list.find(x => x.name === fp); return { k: M.ups().monthKey(), up: m.k, att: m.att, inBuild: M.state.attFiles.some(f => f.name === fp), toast: document.getElementById('toastMsg').textContent }; }, FP);
  ok(fpk.k === '2026-10' && fpk.up === '2026-09' && fpk.att && !fpk.inBuild, `September's fingerprint report dropped while Build holds October: kept under September as an attendance file, not counted into October (${JSON.stringify({ k: fpk.k, up: fpk.up, att: fpk.att, inBuild: fpk.inBuild })})`);
  ok(fpk.toast.includes("the fingerprint report of Sep 2026 → kept with Sep 2026's saved uploads (choose Sep 2026 on Results to count it)"), `the message says where it went: "${fpk.toast}"`);

  // ---- 2. Saved uploads: one folded line
  const fold = await ev(() => { const d = document.querySelector('#upCard details[data-updet]'); return d ? `${d.open ? 'open' : 'folded'} · ${d.querySelector('summary').textContent.replace(/\s+/g, ' ').trim()}` : 'none'; });
  ok(fold === 'folded · Saved uploads 9 files in 2 months · Build holds Oct 2026' && !(await p.isVisible('#upCard .uplist li')), `Saved uploads is folded away on Import: "${fold}"`);
  await p.screenshot({ path: path.join(out, 'import-folded.png') });

  // ---- 3. Results: September chosen in the reporting period
  await ev(() => window.__mc.setWs('results')); await p.waitForTimeout(400);
  await p.click('#periodBtn'); await p.waitForSelector('#periodMenu:not([hidden])');
  const menu = await ev(() => [...document.querySelectorAll('#periodMenu [data-period]')].map(x => x.dataset.period));
  ok(menu.includes('2026-09') && menu.includes('2026-10'), `the reporting period offers both months (${menu.join(', ')})`);
  await p.click('#periodMenu [data-period="2026-09"]');
  await p.waitForFunction(() => { const M = window.__mc, H = M.state.history['2026-09']; return !!(H && H.ups && H.ups === M.ups().sig('2026-09')); }, null, { timeout: 60000 });
  await p.waitForTimeout(600);
  const s2 = await ev(() => { const M = window.__mc, H = M.state.history['2026-09']; return { k: M.ups().monthKey(), wm: M.state.wsMonth, auto: !!H.auto, fin: H.rows.filter(r => r.fin != null).length, tile: [...document.querySelectorAll('#resultsBody .tile')].map(t => t.textContent.replace(/\s+/g, ' ').trim()).find(t => /final %/.test(t)) || '', line: !!document.querySelector('#resultsBody .upstale'), toast: document.getElementById('toastMsg').textContent }; });
  ok(s2.k === '2026-09' && s2.wm === '2026-09' && s2.auto && s2.fin > 0 && /\d%/.test(s2.tile) && !s2.line, `September chosen on Results is counted from its saved uploads, nothing dropped again: ${s2.fin} people with a final % ("${s2.tile}"), Build holds September`);
  ok(/^Sep 2026 counted from its 5 saved uploads/.test(s2.toast), `a message says so: "${s2.toast}"`);
  const fpd = await p.evaluate(nm => { const S = window.__mc.state, pid = S.roster.find(q => q.name === nm)._id, a = S.attRes && S.attRes.byPerson.get(pid); return a ? { d7: a.days[6], d8: a.days[7], srcs: a.srcs } : null; }, fx.name);
  ok(fpd && fpd.d7 === 7 && fpd.d8 === 3 && fpd.srcs.includes('Fingerprint'), `September counted with its fingerprint report: ${fx.name} late 7 minutes on the 7th (9:07:31) and 3 on the 8th (9:03:42: the seconds dropped) · ${JSON.stringify(fpd)}`);
  await p.screenshot({ path: path.join(out, 'results-september.png') });
  // October: its record comes from its uploads already, so nothing is counted again
  await p.click('#periodBtn'); await p.click('#periodMenu [data-period="2026-10"]'); await p.waitForTimeout(1500);
  const s3 = await ev(() => ({ k: window.__mc.ups().monthKey(), wm: window.__mc.state.wsMonth, line: !!document.querySelector('#resultsBody .upstale') }));
  ok(s3.k === '2026-09' && s3.wm === '2026-10' && !s3.line, 'October chosen next is not counted again: its record already comes from its uploads (Build keeps September)');
  // a record that misses some uploads (another file came for October): a line says so, and Count it now counts the month
  await ev(() => { window.__mc.state.history['2026-10'].ups = 'older'; window.__mc.renderWs(); });
  const ln = await ev(() => ((document.querySelector('#resultsBody .upstale') || {}).textContent || '').replace(/\s+/g, ' ').trim());
  ok(/^Oct 2026 has 4 saved uploads that these numbers do not include yet\. ?Count it now$/i.test(ln), `a month whose numbers miss some of its uploads says so: "${ln}"`);
  await p.screenshot({ path: path.join(out, 'results-line.png') });
  await p.click('#resultsBody [data-upcount]');
  await p.waitForFunction(() => { const M = window.__mc, H = M.state.history['2026-10']; return H.ups === M.ups().sig('2026-10'); }, null, { timeout: 60000 }); await p.waitForTimeout(500);
  const s4 = await ev(() => ({ k: window.__mc.ups().monthKey(), line: !!document.querySelector('#resultsBody .upstale') }));
  ok(s4.k === '2026-10' && !s4.line, 'Count it now: October counted from its uploads, and the line is gone');

  // ---- 4. the Quality results workbook, September
  await ev(() => window.__mc.setWs('quality')); await p.waitForTimeout(300);
  await p.click('#periodBtn'); await p.click('#periodMenu [data-period="2026-09"]'); await p.waitForTimeout(800);
  const who = () => ev(() => window.__mc.ups().quality('2026-09').map(o => ({ name: o.p.name, dep: o.dep })));
  const dl = async () => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.click('#qualityBar [data-x="quality"]')]); const f = path.join(out, d.suggestedFilename()); await d.saveAs(f); return { name: d.suggestedFilename(), sheets: await sheetsOf(fs.readFileSync(f)) }; };
  const W0 = await who(), q0 = await dl(), deps0 = [...new Set(W0.map(o => o.dep))];
  const body0 = q0.sheets.filter(s => s.name !== 'Team leads');
  ok(q0.name === 'Quality results - Sep 2026.xlsx' && body0.map(s => s.name).join() === deps0.sort((a, c) => ['CC', 'SM', 'CT', 'MG', 'OP', 'TS', 'QA', 'WF', 'DE'].indexOf(a) - ['CC', 'SM', 'CT', 'MG', 'OP', 'TS', 'QA', 'WF', 'DE'].indexOf(c)).join() && q0.sheets[q0.sheets.length - 1].name === 'Team leads',
    `before any Final EVAL there is a workbook: a sheet per department (${body0.map(s => `${s.name} ${s.rows.length}`).join(', ')}) and Team leads`);
  ok(body0.every(s => s.rows.length === W0.filter(o => o.dep === s.name).length) && body0.reduce((a, s) => a + s.rows.length, 0) === W0.length && W0.length > 10, `every employee of the month with a quality KPI is listed once, on their department's sheet (${W0.length})`);
  ok(body0.every(s => s.rows.every(r => r[r.length - 1] === 'No evaluation')), 'each says "No evaluation" while the month has no Final EVAL');
  // the Final EVAL dropped: its numbers fill the rows; "Annual leave" stays a note; the rest still say "No evaluation"
  const { bytes, expect } = await evalBook(), file = path.join(out, 'Final EVAL - September 2026.xlsx'); fs.writeFileSync(file, bytes);
  await p.setInputFiles('#qPicker', file);
  await p.waitForFunction(() => !!window.__mc.state.quality['2026-09'], null, { timeout: 20000 }); await p.waitForTimeout(600);
  const W1 = await who(), q1 = await dl(), body1 = q1.sheets.filter(s => s.name !== 'Team leads');
  const rowOf = n => { for (const s of body1) { const r = s.rows.find(x => x[0] === n); if (r) return { s, r }; } return null; };
  const col = (s, h) => s.head.findIndex(x => typeof x === 'string' && x.startsWith(h));
  let right = 0, wrong = [];
  for (const [n, e] of Object.entries(expect)) {
    const x = rowOf(n); if (!x) { wrong.push(`${n} missing`); continue; }
    const { s, r } = x, note = r[r.length - 1];
    if (e.status) { if (note === e.status) right++; else wrong.push(`${n}: note ${note}`); continue; }
    const c = e.qa != null && col(s, 'Evaluation score') >= 0 ? [['Evaluation score', e.qa]] : [['Call QA', e.qobs], ['Ticket QA', e.emp], ['Call Reason', e.fcr]];
    const bad1 = c.filter(([h, v]) => v != null && !near(r[col(s, h)] ?? null, v)); if (bad1.length || note) wrong.push(`${n}: ${bad1.map(([h, v]) => `${h} ${r[col(s, h)]} vs ${v}`).join(', ')} ${note}`); else right++;
  }
  ok(!wrong.length && right === Object.keys(expect).length, `the EVAL's people carry its numbers on their department's sheet (${right} right${wrong.length ? `; ${wrong.join(' | ')}` : ''})`);
  const inEval = new Set(Object.keys(expect)), rest = body1.flatMap(s => s.rows).filter(r => !inEval.has(r[0]));
  ok(body1.reduce((a, s) => a + s.rows.length, 0) === W1.length && rest.length > 0 && rest.every(r => r[r.length - 1] === 'No evaluation' || /^Team lead/.test(r[r.length - 1])), `everyone else is still listed, with "No evaluation" (${rest.length})`);
  const ct = body1.find(s => s.name === 'CT');
  ok(!ct || (col(ct, 'Evaluation score') >= 0 && col(ct, 'Call QA') < 0), 'CT\'s sheet has the Evaluation score, not Call QA (the quality team\'s CT template)');

  // ---- 5. Resolve: September in Build, two questions put aside, the page opened again
  await ev(() => { window.__mc.setWs('build'); window.__mc.setStep('import'); }); await p.waitForTimeout(300);
  await p.click('#upCard summary'); await p.click('#upCard [data-upload="2026-09"]');
  await p.waitForFunction(() => window.__mc.ups().monthKey() === '2026-09' && window.__mc.ups().holds('2026-09') && !window.__mc.state.pending.length, null, { timeout: 60000 });
  await p.waitForSelector('#rsvCard [data-rsvid="sys:nour x."]'); await p.waitForTimeout(300);
  const cards = () => ev(() => [...document.querySelectorAll('#rsvCard .rsvitem')].map(li => li.dataset.rsvid));
  const aside = () => ev(() => ((document.getElementById('rsvCard').textContent.match(/(\d+) questions? put aside for ([A-Z][a-z]{2} \d{4})/) || [])[0]) || '');
  await p.click('#rsvCard [data-rsvid="sys:nour x."] [data-rsvskip]'); await p.waitForTimeout(300);
  await p.click('#rsvCard [data-rsvid="sys:zaid q."] [data-rsvdo="1"]'); await p.waitForSelector('#dMatch:not([hidden])'); await p.waitForTimeout(300);
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  const c1 = await cards(), a1 = await aside();
  ok(!c1.includes('sys:nour x.') && !c1.includes('sys:zaid q.') && a1 === '2 questions put aside for Sep 2026', `Not now on one name and Find who it is (Match) on the other: neither is asked again ("${a1}")`);
  await boot(); await p.waitForFunction(() => Object.keys(window.__mc.state.slots).length >= 4 && !window.__mc.state.pending.length, null, { timeout: 60000 });   // the month put back in Build
  await ev(() => { window.__mc.setWs('build'); window.__mc.setStep('import'); }); await p.waitForTimeout(300);
  if (await kNow() !== '2026-09') { if (!(await p.isVisible('#upCard [data-upload="2026-09"]'))) await p.click('#upCard summary'); await p.click('#upCard [data-upload="2026-09"]'); await p.waitForFunction(() => window.__mc.ups().monthKey() === '2026-09' && !window.__mc.state.pending.length, null, { timeout: 60000 }); }   // the clock stands still: both months were kept at the same time
  await p.waitForSelector('#rsvCard:not([hidden])'); await p.waitForTimeout(400);
  const c2 = await cards(), a2 = await aside();
  ok(!c2.includes('sys:nour x.') && !c2.includes('sys:zaid q.') && a2 === '2 questions put aside for Sep 2026', `the page opened again (September back in Build): both are still aside ("${a2}")`);
  ok(await ev(() => Object.keys(localStorage).filter(k => k.startsWith('mc-aside:')).join()) === 'mc-aside:u9:2026-09', 'kept in this browser for the person and the month (nothing in the shared data)');
  await p.click('#rsvCard [data-rsvunskip]'); await p.waitForTimeout(400);
  const c3 = await cards();
  ok(c3.includes('sys:nour x.') && c3.includes('sys:zaid q.') && !(await aside()), 'Show again brings both back');
  // Add as a new person: 1 opens the card's form (the brand first), Escape goes back, Enter adds with the brand, team and ID
  await p.focus('#rsvCard [data-rsvid="sys:zaid q."]'); await p.keyboard.press('1'); await p.waitForTimeout(250);
  const f1 = await ev(() => { const f = document.querySelector('#rsvCard [data-rsvid="sys:zaid q."] [data-rfaddform]'); return f ? `${[...f.querySelectorAll('select, input')].map(x => x.name).join(',')}|${document.activeElement && document.activeElement.name}` : ''; });
  await p.keyboard.press('Escape'); await p.waitForTimeout(250);
  const f2 = await ev(() => [!!document.querySelector('#rsvCard [data-rfaddform]'), document.activeElement && document.activeElement.textContent.replace(/\s+/g, ' ').trim()]);
  ok(f1 === 'brand,team,nid|brand' && !f2[0] && /Add as a New Person/i.test(f2[1]), `1 opens the form on the card (${f1}); Escape closes it and the focus is back on its first choice ("${f2[1]}")`);
  await p.keyboard.press('Enter'); await p.waitForTimeout(250);   // the focused choice opens the form again
  await p.selectOption('#rsvCard [data-rfaddform] [name="team"]', 'SM'); await p.fill('#rsvCard [data-rfaddform] [name="nid"]', '1999000555'); await p.press('#rsvCard [data-rfaddform] [name="nid"]', 'Enter'); await p.waitForTimeout(800);
  const z = await ev(() => { const x = window.__mc.state.roster.find(y => y.name === 'Zaid Q.'); return x ? { at: `${x.brand}|${x.team}|${x.nid}`, id: x._id } : null; });
  const c4 = await cards(), undo = await ev(() => [].concat(window.__mc.undoLabels().undo).pop()), msg = await p.textContent('#toastMsg');
  ok(z && z.at === 'Virgin|SM|1999000555' && !c4.includes('sys:zaid q.') && !c4.includes(`idnone:${z.id}`) && /Added Zaid Q\./.test(undo) && /^Added Zaid Q\. \(Virgin · SM, ID 1999000555\)/.test(msg), `added as ${z && z.at} ("${msg}"), in Undo ("${undo}"), and nothing more is asked about the new person`);
  await p.screenshot({ path: path.join(out, 'resolve-after.png') });

  ok(!errs.length, errs.length ? `page errors: ${errs.join(' | ')}` : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
