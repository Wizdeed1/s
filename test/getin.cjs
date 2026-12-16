// Edition 2.0, phase 6: the quality stages and getting in (Master Document 4.1, 4.6, 4.8).
// 1. The quality page is the month's six steps in three stages: 1 Prepare (the EVAL template), 2 Load and link (the Final EVAL,
//    the names left to link right under it, the DRC-CSAT), 3 Check and close (the exceptions first, then the grid; the accepted
//    objections). The check opens on the exceptions: scores out of range, agents with no evaluation, critical errors.
// 2. Access requests are routed by "I am …": each waiting account arrives in the admin's My work with the role it asked for and
//    its own button; Give all when there are several; one dialog (Cancel focused) lists each with its role; "someone else" is
//    chosen in Manage accounts. A name with markup stays text. The waiting page says where the request went.
// Made-up people and a made-up EVAL. Usage: node test/getin.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const { evalBook } = require('./evalbook.cjs');
const [page0, out = path.join(__dirname, 'out-getin')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const errs = [];
async function open(b, user) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true }), p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-10-02T10:00:00'));
  await p.addInitScript(([fx, u]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; }, [fixture, user]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  return { ctx, p };
}
(async () => {
  const b = await chromium.launch();
  // ---- 1. the quality page in three stages
  {
    const { bytes } = await evalBook(), file = path.join(out, 'Final EVAL - September 2026.xlsx'); fs.writeFileSync(file, bytes);
    const { ctx, p } = await open(b, { id: 'q1', name: 'Mona Q.', username: 'mona.q', role: 'quality' });
    await p.evaluate(() => { const M = window.__mc, F = window.__FIX__, S = M.state; S.history = F.history; S.finals = {}; S.histVer++; S.finVer++; S.qMonth = '2026-09'; M.setWs('quality'); M.renderWs(); });
    await p.waitForSelector('#qualityBody .qstage');
    const st0 = await p.evaluate(() => [...document.querySelectorAll('#qualityBody .qstage')].map(x => `${x.dataset.qstage} ${x.querySelector('.qsh').textContent.replace(/\s+/g, ' ').trim()}: ${[...x.querySelectorAll('.flowstep')].length}`));
    ok(st0.length === 3 && /^1 1 ?Prepare Now: 1$/.test(st0[0]) && /^2 2 ?Load and link Later: [23]$/.test(st0[1]) && /^3 3 ?Check and close Later: 2$/.test(st0[2]), `three stages before the EVAL, Prepare now: ${st0.join(' | ')}`);
    // the EVAL dropped on the page's own drop
    await p.evaluate(() => { const S = window.__mc.state, per = S.roster.find(x => x.team === 'CC' && x.brand === 'Virgin'); if (per) per.name = per.name; });
    const [chooser] = await Promise.all([p.waitForEvent('filechooser', { timeout: 10000 }).catch(() => null), p.click('#qualityBody [data-qdrop]').catch(() => {})]);
    if (chooser) await chooser.setFiles(file); else await p.setInputFiles('#picker', [file]);
    await p.waitForFunction(() => !!window.__mc.state.quality['2026-09'], null, { timeout: 20000 }); await p.waitForTimeout(600);
    await p.evaluate(() => { const S = window.__mc.state, Q = S.quality['2026-09'], pids = Object.keys(Q.rows || {}); const a = Q.rows[pids[0]]; if (a) { a.eval = { ...(a.eval || {}), callqa: 1.25 }; a.kpi = { ...(a.kpi || {}), qobs: 1.25 }; a.qv = 2; } const c = Q.rows[pids[1]]; if (c) { c.crit = [{ type: 'Attitude', n: 1 }]; c.qv = 2; } window.__mc.renderWs(); });
    await p.waitForSelector('#qualityBody .qexc', { state: 'attached' });   // inside step 5, folded until it is the next step
    const st1 = await p.evaluate(() => [...document.querySelectorAll('#qualityBody .qstage')].map(x => `${x.dataset.qstage}:${x.className.replace(/^qstage ?/, '') || 'later'}`));
    const ex = await p.evaluate(() => [...document.querySelectorAll('#qualityBody .qexc li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()));
    const first = await p.evaluate(() => { const c = document.querySelector('#qualityBody [data-qstage="3"]'); const ex = c && c.querySelector('.qexc'), grid = c && c.querySelector('.qteam'); return !!(ex && grid && (ex.compareDocumentPosition(grid) & Node.DOCUMENT_POSITION_FOLLOWING)); });
    ok(st1[0] === '1:done' && /^2:(done|cur)$/.test(st1[1]), `with the EVAL in: Prepare done, Load and link ${st1[1]} (${st1.join(' ')})`);
    ok(ex.some(t => /^1 score out of range/.test(t) && /125%/.test(t)) && ex.some(t => /^\d+ agents? with a critical error \(an attitude one stops the incentive\)/.test(t)) && first, `the check starts with the exceptions, before the grid: ${ex.map(t => t.slice(0, 70)).join(' | ')}`);
    await p.screenshot({ path: path.join(out, 'quality-stages.png'), fullPage: true });
    await ctx.close();
  }
  // ---- 2. access requests routed by "I am …"
  {
    const { ctx, p } = await open(b, { id: 'u0', name: 'Sara K.', username: 'sara.k', role: 'admin' });
    const spvName = await p.evaluate(() => { const M = window.__mc, S = M.state, F = window.__FIX__; S.history = F.history; S.histVer++; const sp = S.roster.find(x => x._id === 'p0'); return sp ? sp.name : ''; });
    await p.evaluate(nm => { const S = window.__mc.state; S.people = [...(S.people || []),
      { id: 'w1', name: nm, username: 'spv.new', role: 'pending', kind: 'spv' },
      { id: 'w2', name: 'Hala <b>Q.</b>', username: 'hala.q', role: 'pending', kind: 'quality' },
      { id: 'w3', name: 'Nadia O.', username: 'nadia.o', role: 'pending', kind: 'other' }]; window.__mc.setWs('dash'); window.__mc.renderWs(); }, spvName);
    await p.waitForSelector('.mywork .mwlist > li'); await p.waitForTimeout(300);
    const all = await p.evaluate(() => { const b = document.querySelector('.mywork [data-mwall], .mywork .mwmore'); if (b) b.click(); return true; }); await p.waitForTimeout(200);
    const L = await p.evaluate(() => [...document.querySelectorAll('.mywork .mwlist > li')].map(li => ({ t: li.querySelector('.tli b').textContent, go: (li.querySelector('[data-tgo]') || {}).dataset ? li.querySelector('[data-tgo]').dataset.tgo : '', btn: (li.querySelector('[data-tgo]') || {}).textContent || '' })));
    const w1 = L.find(x => x.t === `${spvName} asks for access as Supervisor`), w2 = L.find(x => /^Hala <b>Q\.<\/b> asks for access as Quality team$/.test(x.t)), w3 = L.find(x => /^Nadia O\.: account waiting for a role$/.test(x.t)), ga = L.find(x => /^Give all: 2 requests, each with the role it asked for$/.test(x.t));
    ok(w1 && w1.go === 'give:w1' && /Give Supervisor/i.test(w1.btn) && w2 && w2.go === 'give:w2' && w3 && w3.go === 'accounts' && ga && ga.go === 'giveall', `each request with the role it asked for, "someone else" to Manage accounts, and Give all (${L.filter(x => /access|waiting|Give all/.test(x.t)).map(x => `${x.t} → ${x.go}`).join(' | ')})`);
    ok(await p.evaluate(() => !document.querySelector('.mywork .tli b b')), 'a name with markup stays text');
    await p.click('.mywork [data-tgo="giveall"]'); await p.waitForSelector('#dGive:not([hidden])'); await p.waitForTimeout(200);
    const dg = await p.evaluate(() => ({ f: document.activeElement && document.activeElement.id, h: document.getElementById('h-give').textContent, body: document.getElementById('giveBody').textContent.replace(/\s+/g, ' '), go: document.getElementById('giveGo').textContent }));
    ok(dg.f === 'giveCancel' && /^Give 2 people the role each asked for\?$/.test(dg.h) && /Supervisor, linked to their name in the roster/.test(dg.body) && /Quality team/.test(dg.body) && /^Give all 2$/i.test(dg.go), `Give all: one dialog, Cancel focused: "${dg.h}" ${dg.body.slice(0, 120)}…`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(250);
    await p.click('.mywork [data-tgo="give:w2"]'); await p.waitForSelector('#dGive:not([hidden])');
    ok(/^Give Hala <b>Q\.<\/b> access as Quality team\?$/.test(await p.textContent('#h-give')), `one request: "${await p.textContent('#h-give')}"`);
    await p.click('#giveGo'); await p.waitForTimeout(800);
    const t = await p.evaluate(() => document.getElementById('toastMsg').textContent);
    ok(/Given: Hala <b>Q\.<\/b> \(Quality team\)\.|Not given: Hala <b>Q\.<\/b> \(Quality team\): open Manage accounts\./.test(t), `the role is given as Manage accounts gives it (here, with no accounts file, it says so): "${t}"`);
    await ctx.close();
  }
  // ---- the waiting page says where the request went
  {
    const { ctx, p } = await open(b, { id: 'w9', name: 'Rami T.', username: 'rami.t', role: 'pending', kind: 'quality' });
    await p.waitForTimeout(600);
    const w = await p.evaluate(() => (document.getElementById('waitSub') || {}).textContent || '');
    ok(/request, as one of the quality team .* is with the admins/.test(w), `the waiting page: "${w}"`);
    await ctx.close();
  }
  ok(!errs.length, errs.length ? `page errors: ${errs.join(' | ')}` : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
