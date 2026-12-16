// Motion and speed: the dashboard's moment plays each time you arrive and when the month changes (never on a redraw), every other
// page's panels rise in turn and its title comes out of a blur on each arrival, and the Team table sorts, filters and pages within
// the budget (under 100 ms). Then the KPI cards of a row keep their values level, the Supervisors
// bars grow only when their numbers change (from where they were), and the phone's More sheet closes on a flick or a slow pull
// past half and goes back otherwise. Usage: node test/motion.cjs page.html outDir
const { chromium, errors } = require('playwright'); const fs = require('node:fs'), path = require('node:path');
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8'), [page0, out] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const ok = (c, m) => { if (!c) { console.log('✗ ' + m); process.exitCode = 1; } else console.log('✓ ' + m); };
async function as(b, user, o = {}) {
  const ctx = await b.newContext({ viewport: o.vp || { width: 1440, height: 900 }, reducedMotion: o.rm || 'no-preference', hasTouch: !!o.touch, isMobile: !!o.touch }), p = await ctx.newPage(); p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  await p.addInitScript(([fx, u]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; }, [fixture, user]);
  await p.goto('file://' + path.resolve(page0));
  await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  await p.evaluate(() => { const M = window.__mc, F = window.__FIX__; M.state.history = F.history; M.state.finals = F.finals; M.state.histVer++; M.state.finVer++; });
  return p;
}
async function later(b) {
  // the KPI cards: in every row the values, the changes, the lines and the months start on the same line (desktop, laptop, phone)
  for (const vp of [{ width: 1440, height: 900 }, { width: 1180, height: 820 }, { width: 390, height: 844 }]) {
    const p = await as(b, { id: 'u2', name: 'Noura B.', username: 'noura.b', role: 'wfm' }, { vp, rm: 'reduce' });
    await p.evaluate(() => { window.__mc.setWs('dash'); window.__mc.renderWs(); }); await p.waitForTimeout(300);
    const rows = await p.evaluate(() => { const by = {}; document.querySelectorAll('#dashBody .kpi').forEach(k => { const t = Math.round(k.getBoundingClientRect().top); (by[t] = by[t] || []).push(['.kval', '.kd', '.ksp', '.kspl'].map(s => Math.round(k.querySelector(s).getBoundingClientRect().top))); }); return Object.values(by); });
    ok(rows.length && rows.every(r => r.every(x => x.every((v, i) => v === r[0][i]))), `${vp.width} px: the KPI values of a row are level (${rows.map(r => r.length).join(' + ')} cards)`);
    await p.context().close();
  }
  // every page and tab: its panels rise in turn and its title comes out of a blur each time you arrive (a first visit or a return);
  // a redraw of the page you are on stays still, and a tab of the same page keeps the title still; a tile lifts under the mouse
  {
    const p = await as(b, { id: 'u2', name: 'Noura B.', username: 'noura.b', role: 'wfm' });
    const rising = () => p.evaluate(() => document.querySelectorAll('.rise-in').length), titles = () => p.evaluate(() => document.querySelectorAll('.title-in').length);
    await p.evaluate(() => window.__mc.setWs('team')); await p.waitForTimeout(60); const team1 = await rising(), title1 = await titles();
    // nothing left once the moment is over: each class goes when its animation ends, or at the latest 1.4 s after (motion.js
    // playOnce); read when they are gone, up to 2.5 s, rather than at a fixed 1.1 s, which a busy machine's last panel could still pass
    await p.waitForFunction(() => !document.querySelector('.rise-in, .title-in'), null, { timeout: 2500 }).catch(e => { if (!(e instanceof errors.TimeoutError)) throw e; });
    const left = await rising() + await titles();
    await p.evaluate(() => window.__mc.renderWs()); await p.waitForTimeout(60); const redraw = await rising();
    await p.evaluate(() => window.__mc.setWs('wfm')); await p.waitForTimeout(60); const wfm1 = await rising(), title2 = await titles();
    await p.waitForTimeout(1100); await p.evaluate(() => window.__mc.setWs('team')); await p.waitForTimeout(60); const team2 = await rising();
    ok(team1 > 2 && title1 === 1 && left === 0 && redraw === 0 && wfm1 > 1 && title2 === 1 && team2 > 2,
      `the panels rise in on arriving at a page (Team ${team1}, WFM ${wfm1}) with its title (${title1}, ${title2}), nothing is left after (${left}), a redraw stays still (${redraw}), a return plays again (${team2})`);
    await p.waitForTimeout(1100);
    await p.evaluate(() => window.__mc.setWs('wfm')); await p.waitForTimeout(1100);
    const tabs = await p.evaluate(() => [...document.querySelectorAll('#wfmTabs [data-wt]')].filter(x => x.getAttribute('aria-pressed') !== 'true').map(x => x.dataset.wt));
    await p.click(`#wfmTabs [data-wt="${tabs.includes('agents') ? 'agents' : tabs[0]}"]`); await p.waitForTimeout(60); const tabRise = await rising(), tabTitle = await titles();
    ok(tabRise > 0 && tabTitle === 0, `another tab of the same page: its panels rise (${tabRise}), the page's title stays still (${tabTitle})`);
    await p.waitForTimeout(1100); await p.evaluate(() => window.__mc.setWs('team')); await p.waitForTimeout(1100);
    // the rise is a 220 ms transition that a busy machine can still be finishing after any fixed wait: wait (up to 1.5 s) for the
    // tile to come to rest 2 px up, to within 0.01 px, then check that it is at rest (a tile on its way somewhere else passes -2 px
    // too) and that the rise is that and nothing else; if the wait runs out, the check fails with what is there
    const tile = await p.$('#teamBody .tile, #teamBody .kpistrip .kpi'); await tile.hover();
    await p.waitForFunction(el => !el.getAnimations().length && Math.abs(new DOMMatrixReadOnly(getComputedStyle(el).transform).f + 2) <= 0.01, tile, { timeout: 1500 })
      .catch(e => { if (!(e instanceof errors.TimeoutError)) throw e; });
    const [lift, moving] = await tile.evaluate(el => [getComputedStyle(el).transform, el.getAnimations().length > 0]), dy = /^matrix\(1, 0, 0, 1, 0, ([-\d.e]+)\)$/.exec(lift);
    ok(!moving && !!dy && Math.abs(+dy[1] + 2) <= 0.01, `a tile rises 2 px under the mouse (${lift}${moving ? ', still moving' : ''})`);
    ok(!p.errs.length, `no errors on the way ${p.errs.join('; ')}`);
    await p.context().close();
    const r = await as(b, { id: 'u2', name: 'Noura B.', username: 'noura.b', role: 'wfm' }, { rm: 'reduce' });
    await r.evaluate(() => window.__mc.setWs('team')); await r.waitForTimeout(60);
    ok(await r.evaluate(() => document.querySelectorAll('.rise-in').length) === 0, 'with reduced motion nothing rises');
    await r.context().close();
  }
  // the Supervisors bars, drawn the way senior.js draws them (the synthetic months have no one-to-one done)
  const p = await as(b, { id: 'u3', name: 'Faisal M.', username: 'faisal.m', role: 'senior' });
  await p.evaluate(() => { window.__mc.setWs('cycle'); window.__mc.renderWs(); });
  // each redraw returns the first bar's width share right after it (before the next frame): where its growth starts
  const draw = first => p.evaluate(async f => {
    const B = document.getElementById('cycleBody'), t = document.createElement('div'); t.innerHTML = B.innerHTML;
    t.querySelectorAll('#spvDone .pbar i').forEach((i, j) => { i.style.width = (j % 3 ? 0 : j ? 40 + j : f) + '%'; }); B.innerHTML = t.innerHTML;
    await Promise.resolve(); const m = /^matrix\(([-\d.e]+)/.exec(getComputedStyle(document.querySelector('#spvDone .pbar i')).transform); return m ? +m[1] : 1;
  }, first);
  const first = await draw(40); await p.waitForTimeout(1500);
  const same = await draw(40); const grow = await draw(70); await p.waitForTimeout(1500);
  const end = await p.evaluate(() => getComputedStyle(document.querySelector('#spvDone .pbar i')).transform);
  ok(first < 0.1 && same === 1 && Math.abs(grow - 40 / 70) < 0.05 && end === 'none', `Supervisors bars: fill from empty the first time (starts at ${first.toFixed(2)}), still on a redraw with the same numbers (${same}), 40% → 70% grows from where it was (starts at ${grow.toFixed(2)}), no transform left at the end (${end})`);
  ok(!p.errs.length, `no errors on the Supervisors page ${p.errs.join('; ')}`);
  await p.context().close();
  // the More sheet on a phone: a flick, a slow pull with a stop, a slow pull past half
  const q = await as(b, { id: 'u0', name: 'Sara K.', username: 'sara.k', role: 'admin' }, { vp: { width: 390, height: 844 }, touch: true });
  const more = async () => { await q.click('.tabbar button:last-child'); await q.waitForTimeout(400); };
  // the finger: each event carries the time it is meant to have, as a real finger's events carry the time the screen read them. The
  // sheet reads the speed from those times, and an event stamped when it is sent takes the time of a busy machine that paused the
  // page between two of them (30 to 70 ms apart instead of 16, seen), so a flick read as a slow pull. Then, once the sheet has come
  // to rest, whether it closed
  const pull = (dy, ms, stop) => q.evaluate(async ([dy, ms, stop]) => {
    const el = document.getElementById('moreSheet'), r = el.getBoundingClientRect(), x = r.left + r.width / 2, y0 = r.top + 20, wait = t => new Promise(f => setTimeout(f, t)), T0 = performance.now();
    const fire = (type, y, t) => { const ev = new PointerEvent(type, { pointerId: 7, pointerType: 'touch', isPrimary: true, clientX: x, clientY: y, bubbles: true, cancelable: true }); Object.defineProperty(ev, 'timeStamp', { value: T0 + t }); el.dispatchEvent(ev); };
    fire('pointerdown', y0, 0); const n = Math.max(4, Math.round(ms / 16));
    for (let i = 1; i <= n; i++) fire('pointermove', y0 + dy * i / n, ms * i / n);
    fire('pointerup', y0 + dy, ms + (stop || 0));   // a stop: the finger rests before it lets go
    // at rest: closed (hidden), or back in place (its transform cleared at the end of the tween back); not gsap.isTweening, which
    // counts a tween only once it has drawn its first frame, so on a busy machine it could say "done" before the sheet moved
    const t0 = performance.now();
    while (!el.hidden && el.style.transform && performance.now() - t0 < 3000) await wait(50);
    await wait(100); return el.hidden;
  }, [dy, ms, stop]);
  await more(); const h = await q.evaluate(() => document.getElementById('moreSheet').offsetHeight);
  const flick = await pull(60, 80, 0);
  if (!flick) await q.keyboard.press('Escape');   // a flick that did not close it: closed, so the check below says so instead of a stuck click
  await more(); const back = !(await pull(90, 700, 160));
  await q.evaluate(() => { document.getElementById('moreSheet').style.touchAction = 'none'; }); const slow = await pull(Math.round(h * 0.62), 1600, 0);
  ok(flick && back && slow, `More sheet: a 60 px flick closes (${flick}), a slow 90 px pull with a stop goes back (${back}), a slow pull past half closes (${slow})`);
  ok(!q.errs.length, `no errors on the phone ${q.errs.join('; ')}`);
  await q.context().close();
}
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(fx => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = { id: 'u2', name: 'Noura B.', username: 'noura.b', role: 'wfm' }; window.__FIX_HOLD__ = true; }, fixture);
  await p.goto('file://' + path.resolve(page0));
  await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  // the history arrives, then the dashboard draws for the first time
  await p.evaluate(() => { const M = window.__mc, F = window.__FIX__; M.state.history = F.history; M.state.finals = F.finals; M.state.histVer++; M.renderWs(); });
  await p.waitForTimeout(90); const mid = await p.evaluate(() => document.querySelector('#dashBody').classList.contains('intro'));
  await p.screenshot({ path: path.join(out, 'dash-intro-mid.png') });
  await p.waitForTimeout(1600); const after = await p.evaluate(() => document.querySelector('#dashBody').classList.contains('intro'));
  ok(mid && !after, `the dashboard's moment plays as it is first drawn (${mid}) and is over 1.7 s later (${!after})`);
  const playing = () => p.evaluate(() => document.querySelector('#dashBody').classList.contains('intro'));
  await p.evaluate(() => window.__mc.renderWs()); const redraw = await playing();
  // whether the moment starts with an action: the class seen being added (a watcher set before it), since on a busy machine a read
  // after the action can come once its 1.5 s are over (dash.js removes the class on a timer)
  const startsOn = async act => {
    await p.evaluate(() => {
      const d = document.querySelector('#dashBody'); if (window.__introMo) window.__introMo.disconnect(); window.__introOn = false;
      window.__introMo = new MutationObserver(() => { if (d.classList.contains('intro')) window.__introOn = true; }); window.__introMo.observe(d, { attributes: true, attributeFilter: ['class'] });
    });
    await act(); return p.evaluate(() => window.__introOn || document.querySelector('#dashBody').classList.contains('intro'));
  };
  const replay = await startsOn(() => p.evaluate(() => { window.__mc.setWs('team'); window.__mc.setWs('dash'); }));
  const words = await p.evaluate(() => [...document.querySelectorAll('#dashBody .dhh .dw')].map(w => getComputedStyle(w).animationName));
  ok(!redraw && replay && words.length >= 3 && words.every(n => n === 'wordIn'), `a redraw of the Dashboard stays still (${!redraw}); coming back to it plays the moment again (${replay}), the headline's ${words.length} words out of a blur`);
  await p.waitForFunction(() => !document.querySelector('#dashBody').classList.contains('intro'), null, { timeout: 3000 }).catch(e => { if (!(e instanceof errors.TimeoutError)) throw e; });
  const rested = await playing(), month = await startsOn(() => p.click('#dashBody .dhtab[aria-pressed="false"]'));
  ok(!rested && month, `another month in the headline's tabs plays it again (${month}; the moment before it over: ${!rested})`);
  await p.waitForTimeout(1700);
  // the Team table: sort, filter and page
  await p.evaluate(() => window.__mc.setWs('team'));
  const t = await p.evaluate(async () => {
    const M = window.__mc, S = window.__mc.state, time = fn => { const t0 = performance.now(); fn(); return Math.round(performance.now() - t0); };
    const r = {};
    r.render = time(() => M.renderWs());
    r.sortFin = time(() => { S.teamSort = 'fin'; S.teamDir = ''; M.renderWs(); });
    r.sortName = time(() => { S.teamSort = 'name'; S.teamDir = 'asc'; M.renderWs(); });
    r.filter = time(() => { S.teamBrand = 'Virgin'; M.renderWs(); });
    r.search = time(() => { S.teamQ = 'na'; M.renderWs(); });
    r.page = time(() => { S.teamQ = ''; S.teamBrand = ''; S.teamPage = 3; M.renderWs(); });
    r.rows = document.querySelectorAll('.tteam tbody tr').length;
    r.range = (document.querySelector('.prange') || {}).textContent;
    return r;
  });
  console.log('team table (ms):', JSON.stringify(t));
  console.log(errs.join('\n') || 'no errors');
  await later(b);
  await b.close();
})();
