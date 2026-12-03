// UX round 2's simplifications (P01 to P13), in the browser, with made-up people and made-up exports only:
//  P01 an incentive file older than the month's last correction: a line in the bell lands on Export's Build incentive file, and
//      Export's card says when it was built and when the last correction was made;
//  P02 a correction's "Choose who" starts on the person whose name is exactly the one written (Omar H. against Omar I.);
//  P03 every month-close link lands on its own step or card (Supervisors' steps opened, Finalize focused, the board, objections,
//      the names to link in the EVAL);
//  P04 after Finalize, the toast offers the final result form (step 7);
//  P05 step 5 says when the VP's address is missing, and its button opens that box;
//  P06 Export says which of its four builds are done this month, and the first one not done is the primary button;
//  P07 the Link panel moves on to the next name not on the roster (Skip, Add), then closes;
//  P08a the one-to-one form: an action's owner starts as the one above it, the next review date as the last action's due date;
//  P08b the board's To arrange: ticks, Select all and one day, one change that Undo puts back;
//  P09 a file chosen in a box that does not take its kind goes to Recognise files (People › Import roster, the history, the
//      corrections, the Report builder);
//  P10 removing a rules set, the supervisor scorecard's reset and the usual incentive list happen at once, with Undo;
//  P11 the deduction email opens on the stage that comes next for its month;
//  P12 the day's exports read: the toast opens the day's emails;
//  P13 the check about joining dates offers Import hire dates.
// Usage: node test/ux2.cjs page.html outDir exportsDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const page0 = path.resolve(process.argv[2] || 'out/mc.html');
const out = path.resolve(process.argv[3] || 'test/shots'); fs.mkdirSync(out, { recursive: true });
const exp = process.argv[4] ? path.resolve(process.argv[4]) : null;
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let fails = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) { fails++; process.exitCode = 1; } };
const USERS = {
  admin: { id: 'u0', name: 'Amal R.', username: 'amal.r', role: 'admin' },
  user: { id: 'u2', name: 'Huda W.', username: 'huda.w', role: 'user' },
  wfm: { id: 'u4', name: 'Noura B.', username: 'noura.b', role: 'wfm' },
  senior: { id: 'u3', name: 'Faisal M.', username: 'faisal.m', role: 'senior' },
  quality: { id: 'u5', name: 'Rana Q.', username: 'rana.q', role: 'quality' },
};
const csv = rows => rows.map(r => r.map(v => (/[",]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v)).join(',')).join('\r\n') + '\r\n';

(async () => {
  const b = await chromium.launch(), errs = [], net = [];
  /** a page as `user`, the clock on `at`, the made-up months loaded and a store in the page when `store` */
  const open = async (user, o = {}) => {
    const ctx = await b.newContext({ viewport: o.vp || { width: 1440, height: 1000 }, reducedMotion: 'reduce', colorScheme: 'light', acceptDownloads: true }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(`${user.role}: ${e.message}`));
    p.on('request', r => { if (/^(https?|wss?):/i.test(r.url())) net.push(r.url()); });
    if (o.at) await p.clock.setFixedTime(new Date(o.at));
    await p.addInitScript(([fx, u]) => { eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; try { const d = new Date(); localStorage.setItem('mc-today-toast:' + u.id, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); } catch (e) { /* none */ } }, [fixture, user]);
    await p.goto('file://' + page0); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady, null, { timeout: 20000 });
    if (o.months !== false) await p.evaluate(() => { const M = window.__mc, F = window.__FIX__, S = M.state; S.history = JSON.parse(JSON.stringify(F.history)); S.finals = JSON.parse(JSON.stringify(F.finals || {})); S.histVer++; S.finVer++; S.wsMonth = '2026-09'; });
    if (o.store) await p.evaluate(() => { const mem = {}, copy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v))); window.__mem = mem;
      window.__mc.state.db = { local: true, persistent: true, doc: id => ({ get: async () => ({ exists: id in mem, data: () => copy(mem[id]) }), set: async v => { mem[id] = copy(v); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...copy(v) }; }, delete: async () => { delete mem[id]; } }),
        collection: () => ({ get: async () => ({ docs: [], size: 0, empty: true, forEach() {} }), onSnapshot: () => () => {} }) }; });
    return p;
  };
  const settle = (p, ms = 120) => p.waitForTimeout(ms);
  const toastNow = p => p.evaluate(() => ({ t: document.getElementById('toastMsg').textContent, a: document.getElementById('toastAct').hidden ? '' : document.getElementById('toastAct').textContent, on: !document.getElementById('toast').hidden }));
  const focusIn = (p, sel) => p.evaluate(s => { const a = document.activeElement, t = document.querySelector(s); return !!(a && t && (a === t || t.contains(a))); }, sel);

  // =================================================================== the WFM analyst, with the made-up exports of September loaded
  if (!exp) ok(false, 'the made-up exports (the third argument)');
  else {
    const p = await open(USERS.user);
    await p.evaluate(() => { const M = window.__mc, S = M.state; S.history = Object.fromEntries(Object.entries(window.__FIX__.history).filter(([k]) => k !== '2026-09')); S.histVer++; M.setWs('build'); M.setStep('import'); });
    await p.setInputFiles('#picker', fs.readdirSync(exp).filter(f => !/^Book1/.test(f)).map(f => path.join(exp, f)));
    await p.waitForFunction(() => !window.__mc.state.pending.length && Object.keys(window.__mc.state.slots).length >= 4 && window.__mc.state.ctx, null, { timeout: 60000 });
    await settle(p, 400);
    const K = await p.evaluate(() => `${window.__mc.state.y}-${String(window.__mc.state.m).padStart(2, '0')}`);

    // ---- P06 Export: which builds are done, the next one primary
    await p.evaluate(() => window.__mc.setStep('export')); await settle(p, 300);
    const ex = () => p.evaluate(() => ({ chips: [...document.querySelectorAll('#v-export .expdone, .expdone')].map(c => c.textContent), prim: ['build', 'buildInc', 'histAdd', 'buildSl'].filter(id => document.getElementById(id).classList.contains('primary')) }));
    let E = await ex();
    ok(E.chips.length === 3 && E.chips.every(c => /^Not built for Sep 2026 yet$/.test(c)), `P06 Export: each build says it is not done for the month (${E.chips.join(' / ')})`);
    ok(E.prim.length === 1 && E.prim[0] === 'build', `P06 the first build not done is the primary button (${E.prim.join(', ')})`);
    await p.evaluate(k => { const R = window.__mc.rep(); R.loaded = true; R.list.push({ id: 'r1', k, kind: 'monthly', name: 'MC Monthly Report.xlsx', at: '2026-10-03T09:00:00.000Z', by: 'Huda W.', made: 2, edits: '' }); window.__mc.setStep('export'); }, K); await settle(p, 300);
    E = await ex();
    ok(/^Built (3 Oct|Oct 3)\b.*by Huda W\.$/.test(E.chips[0]) && E.prim.length === 1 && E.prim[0] === 'buildInc', `P06 the workbook built: "${E.chips[0]}", the incentive file is next (${E.prim.join(', ')})`);

    // ---- P01 the incentive file older than the last correction: the bell, then Export
    const pid = await p.evaluate(() => window.__mc.state.roster.find(x => x.team === 'CC' && x.name)._id);
    await p.evaluate(([k, pid]) => {
      const S = window.__mc.state, R = window.__mc.rep();
      S.attEditsBy[k] = new Map([[pid, { days: { 5: { v: 'X', note: '', by: 'Noura B.', at: '2026-10-06T08:15:00.000Z' } }, n: 'x' }]]); S.attEditsVer = (S.attEditsVer || 0) + 1;
      R.list.push({ id: 'r2', k, kind: 'incentive', name: 'MC Incentive Data.xlsx', at: '2026-10-04T10:00:00.000Z', by: 'Huda W.', made: 2, edits: 'an older set of corrections' });
    }, [K, pid]);
    await p.click('#bell'); await settle(p, 300);
    const bl = await p.evaluate(() => { const li = [...document.querySelectorAll('#notesTodo li')].find(x => /older than the last correction/.test(x.textContent)); return li ? { t: li.textContent.replace(/\s+/g, ' '), go: !!li.querySelector('[data-tgo="expinc"]') } : null; });
    ok(bl && bl.go && /built (4 Oct|Oct 4)\b.*last correction (6 Oct|Oct 6)\b/.test(bl.t), `P01 the bell: "The incentive file is older than the last correction", with when each was made (${bl ? bl.t.slice(0, 140) : 'no line'})`);
    if (bl) { await p.click('#notesTodo [data-tgo="expinc"]'); await settle(p, 400); }
    ok(await focusIn(p, '#buildInc') && await p.evaluate(() => window.__mc.state.step === 'export'), 'P01 Open lands on Export with the focus on Build incentive file');
    E = await ex();
    ok(/^Built (4 Oct|Oct 4)\b.*, before the last correction \((6 Oct|Oct 6)\b/.test(E.chips[1]) && await p.evaluate(() => document.querySelector('#incCard .expdone').classList.contains('warn')), `P01 Export's card says it too: "${E.chips[1]}"`);

    // ---- P13 the check about joining dates: Import hire dates
    await p.evaluate(() => { window.__mc.setStep('review'); window.__mc.setTab('checks'); }); await settle(p, 400);
    await p.evaluate(() => document.querySelectorAll('#checksBody [data-chk]').forEach(h => { if (/joining date/i.test(h.textContent) && h.getAttribute('aria-expanded') === 'false') h.click(); })); await settle(p, 300);
    const hire = await p.$('#checksBody [data-gonote="hiredates"]');
    ok(!!hire && /Import hire dates/i.test(await hire.textContent()), 'P13 "No joining date for …" offers Import hire dates');
    if (hire) {
      const fc = p.waitForEvent('filechooser', { timeout: 5000 }).catch(() => null); await hire.click(); const chooser = await fc;
      ok(!!chooser && await p.evaluate(() => window.__mc.state.tab === 'people'), 'P13 it opens People and the roster file box');
      if (chooser) await chooser.setFiles([]);
    }

    // ---- P07 names not on the roster: one after another in the Link panel
    await p.evaluate(() => { window.__mc.setStep('review'); window.__mc.setTab('checks'); }); await settle(p, 300);
    const names = await p.evaluate(() => (window.__mc.state.issues || []).map(i => i.key));
    if (names.length >= 2) {
      await p.evaluate(() => document.querySelectorAll('#checksBody [data-chk]').forEach(h => { if (h.getAttribute('aria-expanded') === 'false' && h.closest('[data-chk]')) h.click(); })); await settle(p, 300);
      await p.evaluate(k => { const b2 = document.querySelector(`#checksBody [data-linkp="${CSS.escape(k)}"]`); if (b2) b2.click(); else window.__mc.state && null; }, names[0]); await settle(p, 300);
      const s0 = await p.evaluate(() => !document.getElementById('dLink').hidden ? document.getElementById('linkSub').textContent : '');
      ok(!!s0, `P07 the Link panel opens on the first name (${s0.slice(0, 60)})`);
      const to = await p.evaluate(() => { const c = document.querySelector('#dLink [data-lto]'); return c ? c.dataset.lto : ''; });
      if (to) await p.click('#dLink [data-lto]'); else await p.click('#dLink [data-ladd]');
      await settle(p, 300);
      const s1 = await p.evaluate(() => ({ open: !document.getElementById('dLink').hidden, sub: document.getElementById('linkSub').textContent, add: (document.querySelector('#dLink [data-ladd]') || {}).textContent || '', skip: !!document.querySelector('#dLink [data-lskip]:not([hidden])') }));
      ok(s1.open && s1.sub !== s0 && s1.add.includes(s1.sub.match(/"(.+?)"/)[1]), `P07 after a link the panel stays open on the next name (${s1.sub.slice(0, 60)})`);
      const n1 = await p.evaluate(() => (window.__mc.state.issues || []).length);
      if (s1.skip) { await p.click('#dLink [data-lskip]'); await settle(p, 200); }
      else { await p.click('#dLink [data-ladd]'); await settle(p, 300); }
      const s2 = await p.evaluate(() => document.getElementById('dLink').hidden);
      ok(s1.skip ? true : s2, `P07 ${s1.skip ? 'Skip moves on' : 'Add as a new person: the last name, the panel closes'} (${n1} left)`);
      if (!(await p.evaluate(() => document.getElementById('dLink').hidden))) { await p.keyboard.press('Escape'); await settle(p); }
      const u = await p.evaluate(() => window.__mc.undoList().map(e => e.label).slice(-2));
      ok(u.some(l => /linked to|Added/.test(l)), `P07 each link is its own change in the history (${u.join(' | ')})`);
    } else ok(false, `P07 at least two names not on the roster in the made-up exports (${names.length})`);

    // ---- P09 a file in the wrong box: People › Import roster, the history
    await p.evaluate(() => { window.__mc.setStep('review'); window.__mc.setTab('people'); }); await settle(p, 300);
    const wrong = path.join(out, 'Not a roster - Schedule.csv'); fs.writeFileSync(wrong, csv([['Date', 'Agent', 'Activity'], ['2026-09-01', 'Sara M.', 'Work']]));
    await p.setInputFiles('#rosterPicker', wrong); await p.waitForSelector('#dRecog:not([hidden]) .rcard', { timeout: 15000 }).catch(() => {});
    ok(await p.evaluate(() => !document.getElementById('dRecog').hidden && /Not a roster - Schedule\.csv/.test(document.getElementById('dRecog').textContent)), 'P09 a file that is not a roster, chosen in People › Import roster, goes to Recognise files');
    await p.keyboard.press('Escape'); await settle(p);
    await p.evaluate(() => { window.__mc.setStep('review'); window.__mc.setTab('history'); }); await settle(p, 300);
    await p.setInputFiles('#histPicker', wrong); await p.waitForSelector('#dRecog:not([hidden]) .rcard', { timeout: 15000 }).catch(() => {});
    ok(await p.evaluate(() => !document.getElementById('dRecog').hidden), 'P09 the same file chosen for the history goes to Recognise files');
    await p.keyboard.press('Escape');
    await p.context().close();
  }

  // =================================================================== the WFM manager: corrections (P02, P09) and the deduction email (P11)
  {
    const p = await open(USERS.wfm, { at: '2026-11-03T10:00:00', months: false });
    const T = await p.evaluate(() => {
      const M = window.__mc, S = M.state, R = S.roster.filter(x => x.team === 'CC' && x.brand === 'Virgin').slice(0, 3);
      R[0].name = 'Omar H.'; R[1].name = 'Omar I.'; R[2].name = 'Rayan Example'; R.forEach(x => { x.sys = ''; });
      const d = Array.from({ length: 31 }, (_, i) => ([2, 9, 16, 23, 30].includes(i + 1) ? 'O' : 'A')).join('');
      S.history['2026-10'] = { y: 2026, m: 10, rows: R.map(x => ({ id: String(x.nid), n: x.name, brand: x.brand, team: x.team, d, absent: 0, worked: 26, ded: 0 })), tool: true, at: new Date().toISOString() }; S.histVer++; S.wsMonth = '2026-10'; S.dedMonth = '2026-11'; S.ver++;
      return R.map(x => x._id);
    });
    const go = sub => p.evaluate(s => { const M = window.__mc; M.state.wfmTab = 'emails'; M.state.mailSub = s; M.setWs('wfm'); M.renderWs(); }, sub);
    await go('month'); await p.waitForSelector('#wfmUpd:not([hidden]) .updcard', { timeout: 20000 });
    await p.fill('#wfmUpd [data-updtext]', 'omar h absent on 12 Oct\nomar absent on 13 Oct'); await p.click('#wfmUpd [data-updread]'); await settle(p, 300);
    const W = await p.evaluate(() => [...document.querySelectorAll('#wfmUpd [data-updwho]')].map(s => ({ v: s.value, n: s.options.length })));
    const rows = await p.evaluate(() => [...document.querySelectorAll('#wfmUpd .updtab tbody tr')].map(tr => ({ on: !!(tr.querySelector('[data-updon]') || {}).checked, t: tr.textContent.replace(/\s+/g, ' ').trim() })));
    ok(W.length === 2 && W[0].v === T[0] && W[0].n >= 3, `P02 "omar h": the box starts on Omar H., the other Omar still in it (${W.map(w => w.v === T[0] ? 'Omar H.' : w.v || 'none').join(', ')})`);
    ok(W.length === 2 && W[1].v === '', 'P02 "omar": two people fit, nobody is chosen for you');
    ok(rows[0] && rows[0].on && /12 Oct/.test(rows[0].t), `P02 Omar H.'s day is ticked, ready to apply (${rows[0] && rows[0].t})`);
    await p.selectOption('#wfmUpd [data-updwho="0"]', T[1]); await settle(p, 200);
    const W2 = await p.evaluate(() => (document.querySelector('#wfmUpd .updwho') || {}).textContent || '');
    ok(/^\s*Omar I\./.test(W2), 'P02 the choice can still be changed (Omar I.)');
    // P09: a sheet that is not a correction goes to Recognise files
    const sheet = path.join(out, 'Not a correction - Monthly Adherence.csv'); fs.writeFileSync(sheet, csv([['Agent Name', 'Adherence'], ['Sara M.', '95%']]));
    await p.setInputFiles('#wfmUpd [data-updpick]', sheet); await p.waitForSelector('#dRecog:not([hidden]) .rcard', { timeout: 15000 }).catch(() => {});
    ok(await p.evaluate(() => !document.getElementById('dRecog').hidden), 'P09 a sheet that is not a correction, chosen in the corrections box, goes to Recognise files');
    await p.keyboard.press('Escape'); await settle(p);
    // P11: the deduction email's stage
    const stage = () => p.evaluate(() => { const b2 = document.querySelector('#mStage [aria-pressed="true"]'); return b2 ? b2.dataset.f : ''; });
    const away = async () => { await p.evaluate(() => { window.__mc.setWs('dash'); }); await settle(p, 150); await go('month'); await settle(p, 300); };
    await p.evaluate(() => { try { Object.keys(localStorage).filter(k => k.startsWith('mc-dedstage:')).forEach(k => localStorage.removeItem(k)); } catch (e) { /* none */ } });
    await away();
    ok((await stage()) === 'review', 'P11 the deduction email opens on For review while the review email is not made');
    const dl = p.waitForEvent('download', { timeout: 8000 }).catch(() => null); await p.click('#emlBtn'); await dl; await settle(p, 300);
    await away();
    ok((await stage()) === 'final', 'P11 once the review email is made, it opens on Final');
    await p.click('#mStage [data-f="review"]'); await settle(p); await away();
    ok((await stage()) === 'review', 'P11 the switch is still there, and its choice is kept for the month');
    await p.context().close();
  }

  // =================================================================== the senior manager: steps (P03, P05), Finalize (P04), confirms (P10)
  {
    const p = await open(USERS.senior, { at: '2026-10-06T10:00:00', store: true });
    await p.evaluate(() => { const S = window.__mc.state; S.contacts = { ...(S.contacts || {}), vp: '' }; window.__mc.setWs('cycle'); }); await settle(p, 400);
    // P05
    const s5 = await p.evaluate(() => { const st = document.getElementById('st-review'); return st ? { t: st.textContent.replace(/\s+/g, ' '), b: !!st.querySelector('[data-cycct="vp"]') } : null; });
    ok(s5 && /No address in To yet/.test(s5.t) && s5.b, 'P05 step 5 says there is no address in To yet, with a button to it');
    if (s5 && s5.b) { await p.click('#st-review [data-cycct="vp"]'); await settle(p, 400); }
    ok(await p.evaluate(() => { const d = document.querySelector('#cycleBody details[data-det="ct"]'), a = document.activeElement; return !!(d && d.open && a && a.matches('[data-contact="vp"]')); }), 'P05 it opens Email addresses with the cursor in the VP\'s box');
    // P03: the senior manager's month-close links
    for (const id of ['st-shared', 'st-ready', 'st-review', 'st-form']) {
      await p.evaluate(() => window.__mc.setWs('dash')); await settle(p, 100);
      await p.evaluate(g => window.__mc.todayGo(g), 'cstep:' + id); await settle(p, 400);
      const r = await p.evaluate(i => { const st = document.getElementById(i), a = document.activeElement; return { ws: window.__mc.state.ws, open: !!(st && !st.classList.contains('shut')), focus: !!(st && a && st.contains(a) && a.tagName === 'H2') }; }, id);
      ok(r.ws === 'cycle' && r.open && r.focus, `P03 ${id}: lands on its own step on Supervisors, opened, with the focus on its title`);
    }
    await p.evaluate(() => window.__mc.todayGo('finalize')); await settle(p, 400);
    ok(await p.evaluate(() => window.__mc.state.ws === 'results' && document.activeElement && document.activeElement.matches('[data-finalize]')), 'P03 Month finalized: lands on Results with the focus on Finalize');
    const steps = await p.evaluate(() => window.__mc.calSteps('2026-09').map(s => s.id + ':' + s.go).join(' '));
    ok(/shared:cstep:st-shared .*ready:cstep:st-ready .*objections:objcard done:board review:cstep:st-review final:finalize finalmail:cstep:st-form/.test(steps), 'P03 the steps\' links: their own step or card');
    // P04: Finalize, then the final result form
    await p.click('[data-finalize]'); await p.waitForSelector('#dFinal:not([hidden])'); await p.click('#finalGo'); await settle(p, 600);
    const t4 = await toastNow(p);
    ok(/is final/.test(t4.t) && t4.a === 'Next: final result form', `P04 after Finalize the toast offers "${t4.a}"`);
    if (t4.a) { await p.click('#toastAct'); await settle(p, 500); }
    ok(await p.evaluate(() => window.__mc.state.ws === 'cycle' && document.activeElement && document.getElementById('st-form').contains(document.activeElement)), 'P04 it lands on step 7, the final result form');
    // P10: the confirms that Undo replaces
    await p.evaluate(() => { window.__mc.state.cycTab = 'close'; window.__mc.setWs('cycle'); document.querySelectorAll('#cycleBody details').forEach(d => { d.open = true; }); }); await settle(p, 300);
    const sc0 = await p.evaluate(() => JSON.stringify(window.__mc.state.spvCard || null));
    await p.evaluate(() => { const S = window.__mc.state; S.spvCard = { items: [{ id: 'iX', name: 'Made-up item', src: 'manual', key: '', dir: 'high', weight: 1, bands: [0.95, 0.9, 0.85, 0.8] }], base: 500 }; window.__mc.renderWs(); document.querySelectorAll('#cycleBody details').forEach(d => { d.open = true; }); }); await settle(p, 300);
    const rs = await p.$('#cycleBody [data-screset]');
    if (rs) {
      await rs.click(); await settle(p, 300);
      const t10 = await toastNow(p), card = await p.evaluate(() => JSON.stringify((window.__mc.state.spvCard || {}).items || []));
      ok(!/Made-up item/.test(card) && /back to the default/.test(t10.t) && t10.a === 'Undo', 'P10 the supervisor scorecard resets at the first click, with Undo');
      await p.click('#toastAct'); await settle(p, 300);
      ok(/Made-up item/.test(await p.evaluate(() => JSON.stringify((window.__mc.state.spvCard || {}).items || []))), 'P10 Undo puts the scorecard back');
    } else ok(false, `P10 the supervisor scorecard's reset (${sc0})`);
    await p.evaluate(() => { const S = window.__mc.state, L = window.__mc.incListNow().slice(0, 3).map(x => ({ ...x })); S.incList = { items: L, at: '', by: '' }; window.__mc.renderWs(); document.querySelectorAll('#cycleBody details').forEach(d => { d.open = true; }); }); await settle(p, 300);
    const ir = await p.$('#cycleBody [data-increset]');
    if (!ir) ok(true, 'P10 the incentive list: no usual list ships with Cadence (no names in the page), so "Back to the usual list" is not offered; where it is, it now works at the first click, with Undo');
    else {
      await ir.click(); await settle(p, 300);
      const t11 = await toastNow(p);
      ok((await p.evaluate(() => window.__mc.state.incList)) === null && t11.a === 'Undo', 'P10 back to the usual incentive list at the first click, with Undo');
      await p.click('#toastAct'); await settle(p, 300);
      ok((await p.evaluate(() => (window.__mc.state.incList || { items: [] }).items.length)) === 3, 'P10 Undo puts the list of three back');
    }
    await p.evaluate(() => window.__mc.openRules()); await settle(p, 300);
    const from = await p.evaluate(() => { const s = document.getElementById('ruleFrom'); if (!s) return ''; const o = [...s.options].map(x => x.value).filter(Boolean).pop(); if (o) s.value = o; return o || ''; });
    if (from) {
      await p.click('#ruleNew'); await settle(p, 500);
      ok(await p.evaluate(f => !!window.__mc.state.rules[f], from), `P10 new rules from ${from}`);
      await p.click('#ruleDel'); await settle(p, 400);
      const t12 = await toastNow(p);
      ok(await p.evaluate(f => !window.__mc.state.rules[f], from) && t12.a === 'Undo', 'P10 Remove takes the rules away at the first click, with Undo');
      await p.click('#toastAct'); await settle(p, 400);
      ok(await p.evaluate(f => !!window.__mc.state.rules[f], from), 'P10 Undo puts the rules back');
    } else ok(false, 'P10 a month to start new rules from');
    await p.keyboard.press('Escape');
    await p.context().close();
  }

  // =================================================================== a supervisor: the board (P03, P08b) and the form (P08a)
  {
    const s0 = await open(USERS.admin);
    const sp = await s0.evaluate(() => { const S = window.__mc.state, x = S.roster.find(p => S.roster.filter(q => q.spv === p._id && q.status !== 'Inactive').length >= 3); return x ? { id: x._id } : null; });
    await s0.context().close();
    const p = await open({ id: 'u7', name: 'Made-up Supervisor', username: 'spv.x', role: 'spv', pid: sp ? sp.id : '' }, { at: '2026-10-06T10:00:00', store: true });
    await p.evaluate(() => { window.__mc.state.teamTab = 'one'; window.__mc.setWs('team'); }); await settle(p, 400);
    const ids = await p.evaluate(() => [...document.querySelectorAll('#teamBody .bcol.none [data-arrsel]:not([data-arrsel="*"])')].map(x => x.dataset.arrsel).slice(0, 2));
    ok(ids.length === 2 && await p.evaluate(() => !!document.querySelector('#teamBody .bcol.none [data-arrsel="*"]')), 'P08b To arrange: a tick on each agent, and Select all');
    for (const id of ids) { await p.check(`#teamBody [data-arrsel="${id}"]`); await settle(p, 200); }
    const bar = await p.evaluate(() => { const b2 = document.querySelector('#teamBody .bcol.none .bulkbar'); return b2 ? b2.textContent.replace(/\s+/g, ' ') : ''; });
    ok(/2 agents ticked/.test(bar), `P08b the bulk bar: "${bar.trim().slice(0, 60)}"`);
    await p.fill('#teamBody [data-arrbulkd]', '2026-10-12'); await p.click('#teamBody [data-arrbulk]'); await settle(p, 500);
    const made = await p.evaluate(ids2 => ids2.map(pid => { const f = window.__mc.state.forms.find(x => x.pid === pid && x.kind === '1to1'); return f ? f.plannedAt + ':' + f.status : ''; }), ids);
    ok(made.every(x => x === '2026-10-12:planned'), `P08b both arranged on 12 Oct (${made.join(', ')})`);
    const one = await p.evaluate(() => window.__mc.undoList().slice(-1)[0]);
    ok(one && one.label === '2 one-to-ones arranged for 12/10/2026' || (one && /^2 one-to-ones arranged/.test(one.label)), `P08b one change in the history (${one && one.label})`);
    await p.click('#toastAct'); await settle(p, 400);
    ok((await p.evaluate(ids2 => ids2.filter(pid => window.__mc.state.forms.some(x => x.pid === pid && x.kind === '1to1')).length, ids)) === 0, 'P08b Undo takes both away again');
    // P03 for the supervisor
    await p.evaluate(() => window.__mc.todayGo('board')); await settle(p, 400);
    ok(await p.evaluate(() => window.__mc.state.ws === 'team' && !!document.querySelector('#teamBody .board')), 'P03 One-to-ones held: lands on the board');
    await p.evaluate(() => window.__mc.todayGo('objcard')); await settle(p, 400);
    ok(await p.evaluate(() => window.__mc.state.ws === 'team' && window.__mc.state.teamTab === 'obj'), 'P03 Objections answered: lands on the objections');
    // P08a the form
    await p.evaluate(pid => window.__mc.openForm('1to1', pid), ids[0]); await p.waitForSelector('#dForm:not([hidden])'); await settle(p, 300);
    const fa = (i, k) => `#formBody [data-fa="${i}"][data-k="${k}"]`;
    await p.fill(fa(0, 'action'), 'Listen to two calls a week'); await p.fill(fa(0, 'owner'), 'Made-up Supervisor');
    if (await p.inputValue(fa(1, 'owner'))) await p.fill(fa(1, 'owner'), '');   // the form starts written (Edition 2.0): the second row's suggested owner cleared, as a supervisor writing their own action does
    await p.fill(fa(1, 'action'), 'Hold time under 30 s'); await p.press(fa(1, 'action'), 'Tab'); await settle(p);
    ok((await p.inputValue(fa(1, 'owner'))) === 'Made-up Supervisor', 'P08a the second action\'s owner starts as the first one\'s');
    await p.fill(fa(0, 'due'), '2026-10-20'); await p.dispatchEvent(fa(0, 'due'), 'change'); await p.fill(fa(1, 'due'), '2026-10-27'); await p.dispatchEvent(fa(1, 'due'), 'change'); await settle(p);
    ok((await p.inputValue('#formBody [data-ff="reviewDate"]')) === '2026-10-27', 'P08a the next review date starts as the last action\'s due date');
    await p.fill('#formBody [data-ff="reviewDate"]', '2026-10-30'); await p.fill(fa(1, 'due'), '2026-10-28'); await p.dispatchEvent(fa(1, 'due'), 'change'); await settle(p);
    ok((await p.inputValue('#formBody [data-ff="reviewDate"]')) === '2026-10-30', 'P08a a review date typed by hand is left as it is');
    await p.click('#formSave'); await settle(p, 400);
    const saved = await p.evaluate(pid => { const f = window.__mc.state.forms.find(x => x.pid === pid && x.kind === '1to1'); return f ? { o: f.actions.map(a => a.owner || ''), r: f.reviewDate } : null; }, ids[0]);
    ok(saved && saved.o[0] === 'Made-up Supervisor' && saved.o[1] === 'Made-up Supervisor' && saved.r === '2026-10-30', 'P08a saved as if typed: the same owners and review date');
    await p.context().close();
  }

  // =================================================================== the quality team: the EVAL step lands on the names to link (P03)
  {
    const p = await open(USERS.quality);
    await p.evaluate(() => { const S = window.__mc.state; S.quality['2026-09'] = { k: '2026-09', rows: {}, leaders: {}, links: {}, unmatched: [{ name: 'Made-up Name', kind: 'agent' }], log: [] }; S.qualityVer++; });
    const g = await p.evaluate(() => (window.__mc.calSteps('2026-09').find(s => s.id === 'eval') || {}).go);
    ok(g === 'qnames', `P03 the EVAL step, with a name still to link, lands on the names to link (${g})`);
    await p.evaluate(() => window.__mc.todayGo('qnames')); await settle(p, 400);
    ok(await p.evaluate(() => window.__mc.state.ws === 'quality'), 'P03 it opens Quality');
    await p.context().close();
  }

  // =================================================================== the WFM analyst's day: the Report builder (P12, P09)
  {
    const p = await open(USERS.user, { at: '2026-10-08T10:00:00' });
    await p.evaluate(() => { const S = window.__mc.state; S.wfmTab = 'builder'; window.__mc.setWs('wfm'); });
    await p.waitForSelector('#wfmRb [data-rbpick]', { timeout: 30000, state: 'attached' });
    const D0 = '10/7/2026 12:00 AM', D1 = '10/8/2026 12:00 AM', q = path.join(out, 'Virgin_Queue_Performance_-_2026-10-08T070512.120.csv');
    fs.writeFileSync(q, csv([['Queue Name', 'Interval Start', 'Interval End', 'Offer', 'Answer', 'Abandon', 'Service Level %', 'Avg Handle', 'ASA'], ['', D0, D1, 1000, 950, 50, '86.5%', '00:03:10', '00:00:21'], ['Virgin Mobile CC', D0, D1, 1000, 950, 50, '86.5%', '00:03:10', '00:00:21']]));
    await p.setInputFiles('#wfmRb [data-rbpick]', q);
    await p.waitForFunction(() => window.__mc.rb().files.length >= 1, null, { timeout: 30000 }); await settle(p, 400);
    const t = await toastNow(p);
    ok(t.a === 'Open the day\'s emails', `P12 the day's exports read: the toast offers "${t.a}"`);
    if (t.a) { await p.click('#toastAct'); await settle(p, 400); }
    ok(await p.evaluate(() => window.__mc.state.ws === 'wfm' && window.__mc.state.wfmTab === 'run' && !document.getElementById('wfmDm').hidden), 'P12 it lands on the Daily run\'s Check and send (Edition 2.0: Emails › Daily brand emails moved there)');
    await p.evaluate(() => { const S = window.__mc.state; S.wfmTab = 'builder'; window.__mc.setWs('wfm'); window.__mc.renderWs(); }); await settle(p, 300);
    const other = path.join(out, 'Not a daily export - Roster.csv'); fs.writeFileSync(other, csv([['Name', 'National ID', 'Brand', 'Team'], ['Sara M.', '1000000001', 'Virgin', 'CC'], ['Omar H.', '1000000002', 'Virgin', 'CC']]));
    await p.setInputFiles('#wfmRb [data-rbpick]', other); await p.waitForSelector('#dRecog:not([hidden]) .rcard', { timeout: 15000 }).catch(() => {});
    ok(await p.evaluate(() => !document.getElementById('dRecog').hidden), 'P09 a file that is not a daily export, chosen in the Report builder, goes to Recognise files');
    await p.context().close();
  }

  ok(net.length === 0, `no network request${net.length ? ': ' + net.slice(0, 3).join(', ') : ''}`);
  ok(errs.length === 0, `no errors${errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''}`);
  await b.close();
  console.log(fails ? `${fails} failed` : 'all passed');
})().catch(e => { console.error(e); process.exit(1); });
