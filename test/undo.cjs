// Undo and Redo (js/undo.js), in the browser, with made-up people only (test/fixture.js), on a store kept in the page so that
// "someone else" can change a record behind this tab's back:
//  1. the buttons: before Refresh data, "Nothing to undo" and disabled at first, their labels name the change and the key;
//  2. every kind done, undone and redone, the records compared each time (People: a row removed, a field typed, Active and
//     Inactive for a selection, a new row; Settings; the history; the KPI scorecards; the incentive list; contacts; eligibility on
//     Results; a Quality value; a supervisor's attendance day; a one-to-one saved);
//  3. one history for the toast, the bar, the keys and Search; one toast for each Undo or Redo; a new change clears Redo; the last 50;
//  4. Ctrl Z in a text box being typed in is the browser's; in a box not typed in, on a select, a tick or a button it is the history's;
//     Ctrl Z never zooms the presenter; with a drawer open, the drawer is drawn again;
//  5. refusals: the person gone, another person's change in between (Keep their change keeps it, and the earlier changes to the same
//     records leave with it; Undo anyway puts this one back), a final month, a save waiting for Try again (it stays in the list);
//  6. View as: nothing to undo in a preview, the admin's history back after; the agent has no buttons;
//  7. a phone at 360 px and a tablet at 768 px with a month loaded: nothing overflows, the buttons in the account menu work;
//  8. no network request, no error.
// Usage: node test/undo.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const page0 = path.resolve(process.argv[2] || 'out/mc.html');
const out = path.resolve(process.argv[3] || 'test/shots'); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let fails = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) { fails++; process.exitCode = 1; } };
const USERS = {
  admin: { id: 'u0', name: 'Amal R.', username: 'amal.r', role: 'admin' },
  user: { id: 'u2', name: 'Huda W.', username: 'huda.w', role: 'user' },
  senior: { id: 'u3', name: 'Faisal M.', username: 'faisal.m', role: 'senior' },
  quality: { id: 'u5', name: 'Rana Q.', username: 'rana.q', role: 'quality' },
};
const K = '2026-09';

(async () => {
  const b = await chromium.launch(), errs = [], net = [];
  /** a page signed in as `who`, with the made-up month loaded and a store kept in the page (window.__T: mem, fail, raw) */
  const open = async (who, view = { width: 1440, height: 1000 }, user) => {
    const ctx = await b.newContext({ viewport: view, reducedMotion: 'reduce', colorScheme: 'light' }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(`${who}: ${e.message}`));
    p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(`${who} console: ${m.text()}`); });
    p.on('request', r => { if (/^(https?|wss?):/i.test(r.url())) net.push(r.url()); });
    await p.addInitScript(([fx, u]) => {
      eval(fx); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u;
      try { const d = new Date(); localStorage.setItem('mc-today-toast:' + u.id, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); } catch (e) { /* none */ }
    }, [fixture, user || USERS[who]]);
    await p.goto('file://' + page0); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady, null, { timeout: 20000 });
    await p.evaluate(k => {
      const M = window.__mc, F = window.__FIX__, S = M.state;
      S.history = F.history; S.finals = JSON.parse(JSON.stringify(F.finals || {})); S.histVer++; S.finVer++; S.wsMonth = k;
      const mem = {}, fail = new Set(), copy = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
      for (const x of S.roster) { const { _id, ...d } = x; mem['roster/' + _id] = copy(d); }
      for (const [m, v] of Object.entries(S.finals)) mem['final/' + m] = copy(v);
      for (const [m, v] of Object.entries(S.history)) mem['history/' + m] = copy(v);
      const doc = id => ({ id: id.split('/').pop(), path: id,
        get: async () => ({ exists: id in mem, data: () => copy(mem[id]) }),
        set: async v => { if (fail.has(id)) throw { code: 'unavailable' }; mem[id] = copy(v); },
        update: async v => { if (fail.has(id)) throw { code: 'unavailable' }; if (!(id in mem)) throw { code: 'not-found' }; Object.assign(mem[id], copy(v)); },
        delete: async () => { if (fail.has(id)) throw { code: 'unavailable' }; delete mem[id]; } });
      const raw = { doc, local: true, persistent: true, collection: () => ({ get: async () => ({ docs: [], size: 0, empty: true, forEach() {} }), onSnapshot: () => () => {} }) };
      window.__T = { mem, fail, raw, other: { doc }, toasts: [] };   // other: someone else, writing past this tab's history
      S.db = raw;   // the page's own writes go through the history's wrapper on raw.doc; "someone else" writes through other.doc
      new MutationObserver(() => { const t = document.getElementById('toastMsg').textContent; if (t) window.__T.toasts.push(t + ' | ' + (document.getElementById('toastAct').hidden ? '' : document.getElementById('toastAct').textContent)); })
        .observe(document.getElementById('toastMsg'), { childList: true, characterData: true, subtree: true });
    }, K);
    return p;
  };
  const H = p => p.evaluate(() => ({ u: window.__mc.undoList().map(e => e.label), r: window.__mc.redoList().map(e => e.label), lab: window.__mc.undoLabels() }));
  const settle = p => p.evaluate(() => new Promise(r => setTimeout(r, 60)));
  const toasts = async (p, fn) => { await p.evaluate(() => { window.__T.toasts = []; }); await fn(); await settle(p); return p.evaluate(() => window.__T.toasts.slice()); };
  const rec = (p, k) => p.evaluate(k => { const v = window.__T.mem[k]; return v === undefined ? null : JSON.parse(JSON.stringify(v)); }, k);
  const bare = v => { if (!v) return v; const { at, by, byName, log, ...r } = v; return r; };
  const same = (a, b2) => JSON.stringify(a) === JSON.stringify(b2);
  const blur = p => p.evaluate(() => { if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); });
  const key = async (p, k) => { await p.keyboard.press(k); await settle(p); };
  const type = (p, sel, v) => p.evaluate(([s, v]) => { const el = document.querySelector(s); el.focus(); el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, v]);

  // =================================================================== 1-5 as a WFM analyst
  const p = await open('user');
  await p.evaluate(() => { window.__mc.setStep('review'); window.__mc.setTab('people'); }); await settle(p);
  await p.evaluate(() => { const s = document.querySelector('[data-pview="table"]'); if (s && s.getAttribute('aria-pressed') !== 'true') s.click(); }); await settle(p);
  // ---- 1. the buttons
  const bar = await p.evaluate(() => { const u = document.getElementById('undoBtn'), r = document.getElementById('redoBtn'), f = document.getElementById('refreshBtn');
    return { order: !!(u && r && f && (u.compareDocumentPosition(f) & 4) && (r.compareDocumentPosition(f) & 4)), shown: getComputedStyle(u).display !== 'none' && !u.hidden, du: u.getAttribute('aria-disabled'), dr: r.getAttribute('aria-disabled'), tu: u.title, tr: r.title, nu: u.getAttribute('aria-label') }; });
  ok(bar.order && bar.shown, 'Undo and Redo sit in the bar before Refresh data');
  ok(bar.du === 'true' && bar.dr === 'true' && bar.tu === 'Nothing to undo' && bar.tr === 'Nothing to redo' && bar.nu === 'Nothing to undo', 'at first: disabled, "Nothing to undo" and "Nothing to redo"');
  await key(p, 'Control+z');
  ok((await p.evaluate(() => document.getElementById('toastMsg').textContent)) === 'Nothing to undo.', 'Ctrl Z with nothing kept says so');

  // ---- 2a. People: a row removed, put back with its id, removed again
  const P = await p.evaluate(() => window.__mc.state.roster.filter(x => x.name && x.status !== 'Inactive').slice(0, 8).map(x => ({ id: x._id, name: x.name, nid: String(x.nid || '') })));
  const doc0 = await rec(p, 'roster/' + P[0].id);
  let T = await toasts(p, () => p.click(`tr[data-id="${P[0].id}"] [data-del]`));
  let h = await H(p);
  ok(h.u.length === 1 && h.u[0] === `Removed ${P[0].name}` && (await rec(p, 'roster/' + P[0].id)) === null, 'a row removed: kept as "Removed …", its record deleted');
  ok(T.length === 1 && T[0] === `Removed ${P[0].name} | Undo`, 'one toast, with Undo');
  ok(h.lab.undo === `Undo: Removed ${P[0].name} (Ctrl Z)` && h.lab.canUndo && !h.lab.canRedo, 'the label names the change and the key');
  ok(await p.evaluate(() => document.getElementById('undoBtn').getAttribute('aria-disabled') === 'false' && document.getElementById('undoBtn').title.startsWith('Undo: Removed')), 'the button says it too, enabled');
  await blur(p);
  T = await toasts(p, () => key(p, 'Control+z'));
  ok(same(await rec(p, 'roster/' + P[0].id), doc0) && await p.evaluate(id => window.__mc.state.roster.some(x => x._id === id), P[0].id), 'Ctrl Z: back with the same id, the record as it was');
  ok(T.length === 1 && T[0] === `Undone: Removed ${P[0].name} | Redo`, 'one toast: "Undone: …" with Redo');
  T = await toasts(p, () => p.click('#toastAct'));
  ok((await rec(p, 'roster/' + P[0].id)) === null && T.length === 1 && T[0] === `Redone: Removed ${P[0].name} | Undo`, 'the toast\'s Redo removes it again: "Redone: …" with Undo');
  await p.click('#undoBtn'); await settle(p);
  ok(same(await rec(p, 'roster/' + P[0].id), doc0), 'the bar\'s Undo puts it back again');

  // ---- 2b. a field typed in the People table (no toast), and Active / Inactive for a selection
  await p.evaluate(() => window.__mc.refresh()); await settle(p);
  T = await toasts(p, () => type(p, `tr[data-id="${P[1].id}"] input[data-f="nid"]`, '1999000111'));
  h = await H(p);
  ok(h.u[h.u.length - 1] === `National ID of ${P[1].name}: 1999000111` && (await rec(p, 'roster/' + P[1].id)).nid === '1999000111' && !T.some(t => /Undo/.test(t)), 'a National ID typed: kept without a toast');
  ok(h.r.length === 0, 'a new change clears Redo');
  await blur(p); await key(p, 'Control+z');
  ok((await rec(p, 'roster/' + P[1].id)).nid === P[1].nid, 'Ctrl Z: the National ID back');
  await key(p, 'Control+y');
  ok((await rec(p, 'roster/' + P[1].id)).nid === '1999000111', 'Ctrl Y: typed again');
  await key(p, 'Control+z');
  const sel = [P[2].id, P[3].id, P[4].id];
  await p.evaluate(ids => { const S = window.__mc.state; S.sel.clear(); ids.forEach(id => S.sel.add(id)); window.__mc.refresh(); }, sel); await settle(p);
  await p.click('#bulk [data-bulk="Inactive"]'); await settle(p);
  const st = () => Promise.all(sel.map(id => rec(p, 'roster/' + id).then(d => d.status || 'Active')));
  ok((await st()).every(x => x === 'Inactive') && (await H(p)).u.slice(-1)[0] === 'Set 3 people to Inactive', 'three people set to Inactive: one change');
  await key(p, 'Control+z'); ok((await st()).every(x => x === 'Active'), 'Ctrl Z: all three Active again');
  await key(p, 'Control+Shift+z'); ok((await st()).every(x => x === 'Inactive'), 'Ctrl Shift Z: Inactive again');
  await key(p, 'Control+z');

  // ---- 2c. a new row: Redo brings it back with its id, and a later change still finds it
  await p.click('#addPerson'); await settle(p);
  const nid = await p.evaluate(() => window.__mc.state.roster[0]._id);
  ok((await H(p)).u.slice(-1)[0] === 'Added a new row in People' && (await rec(p, 'roster/' + nid)) !== null, 'Add person: kept as "Added a new row in People"');
  await blur(p); await key(p, 'Control+z');
  ok((await rec(p, 'roster/' + nid)) === null, 'Ctrl Z: the new row gone');
  await key(p, 'Control+y');
  ok((await rec(p, 'roster/' + nid)) !== null && await p.evaluate(id => window.__mc.state.roster.some(x => x._id === id), nid), 'Ctrl Y: back with the same id');
  await type(p, `tr[data-id="${nid}"] input[data-f="name"]`, 'Zed Example'); await blur(p);
  await key(p, 'Control+z');
  ok((await rec(p, 'roster/' + nid)).name === '', 'a later change to it is found and undone');

  // ---- 4. Ctrl Z in a text box: the browser's while typing; the history's in a box not typed in, on a select, a tick, a button
  let before = (await H(p)).u.length;
  const nidBox = `tr[data-id="${P[5].id}"] input[data-f="nid"]`;
  await p.click(nidBox); await p.keyboard.press('End'); await p.keyboard.type('77'); await p.keyboard.press('Control+z'); await settle(p);
  ok((await H(p)).u.length === before && (await rec(p, 'roster/' + P[5].id)).nid === P[5].nid, 'typing in a box: Ctrl Z is the browser\'s (the history and the record untouched)');
  await p.evaluate(s => { const el = document.querySelector(s); el.value = el.defaultValue; el.blur(); }, nidBox); await settle(p);
  await type(p, `tr[data-id="${P[6].id}"] input[data-f="nid"]`, '1999000222'); await blur(p);
  before = (await H(p)).u.length;
  await p.focus(nidBox); await key(p, 'Control+z');
  ok((await H(p)).u.length === before - 1 && (await rec(p, 'roster/' + P[6].id)).nid === P[6].nid, 'a box not typed in: Ctrl Z is the history\'s');
  await key(p, 'Control+y');
  await p.focus(`tr[data-id="${P[6].id}"] select[data-f="brand"]`); await key(p, 'Control+z');
  ok((await rec(p, 'roster/' + P[6].id)).nid === P[6].nid, 'on a select: the history\'s');
  await key(p, 'Control+y');
  await p.focus(`tr[data-id="${P[6].id}"] input[data-sel]`); await key(p, 'Control+z');
  ok((await rec(p, 'roster/' + P[6].id)).nid === P[6].nid, 'on a tick: the history\'s');
  await key(p, 'Control+y');
  await p.focus('#addPerson'); await key(p, 'Control+z');
  ok((await rec(p, 'roster/' + P[6].id)).nid === P[6].nid, 'on a button: the history\'s');
  ok(await p.evaluate(() => !document.querySelector('.zoomed, .spotlight, [data-zoom="on"]')), 'Ctrl Z never zooms (the presenter\'s Z needs no Ctrl)');

  // ---- 5. two changes to one record undone in turn: no false conflict
  await type(p, `tr[data-id="${P[7].id}"] input[data-f="nid"]`, '1999000333'); await blur(p);
  await type(p, `tr[data-id="${P[7].id}"] input[data-f="name"]`, 'Zara Example'); await blur(p);
  await key(p, 'Control+z'); await key(p, 'Control+z');
  const d7 = await rec(p, 'roster/' + P[7].id);
  ok(d7.nid === P[7].nid && d7.name === P[7].name && await p.evaluate(() => document.getElementById('dUndo').hidden), 'two changes to one person undone in turn, no question asked');

  // ---- 5. another person's change in between: Keep their change (the earlier changes to the record leave too), or Undo anyway
  await key(p, 'Control+y'); await key(p, 'Control+y');   // both again: 1999000333, then Zara Example
  const br = await p.evaluate(id => { const el = document.querySelector(`tr[data-id="${id}"] select[data-f="brand"]`); return [...el.options].map(o => o.value).find(v => v && v !== el.value); }, P[7].id);
  await type(p, `tr[data-id="${P[7].id}"] select[data-f="brand"]`, br); await blur(p);
  await p.evaluate(id => window.__T.other.doc('roster/' + id).set({ ...window.__T.mem['roster/' + id], brand: 'Friendi Pay', byName: 'Rami T.', at: '2026-11-03T09:30:00.000Z' }), P[7].id);   // the same field: a change to another field is no conflict
  const n0 = (await H(p)).u.length;
  await blur(p); await p.keyboard.press('Control+z');
  await p.waitForSelector('#dUndo:not([hidden])', { timeout: 5000 });
  const ask = await p.evaluate(() => ({ t: document.getElementById('uhDlgBody').textContent, keep: document.getElementById('uhKeep').textContent, any: document.getElementById('uhAnyway').textContent }));
  ok(/Someone else changed/.test(ask.t) && /Rami T\. changed it on 3 Nov/.test(ask.t) && /keep/i.test(ask.keep) && /undo anyway/i.test(ask.any), 'another person\'s change: asked, with who and when, Keep their change or Undo anyway');
  await p.click('#uhKeep'); await settle(p);
  h = await H(p);
  ok((await rec(p, 'roster/' + P[7].id)).brand === 'Friendi Pay', 'Keep their change: the record as they left it');
  ok(h.u.length === n0 - 3 && !h.u.some(l => /Zara|1999000333/.test(l)), 'the earlier changes to the same person leave with it' + (process.env.DBG ? JSON.stringify([n0, h.u.slice(-5)]) : ''));
  const kt = await p.evaluate(() => document.getElementById('toastMsg').textContent);
  ok(/Kept their change/.test(kt) && /2 earlier changes to the same records went with it/.test(kt), 'and the toast says how many' + (process.env.DBG ? ' ' + kt : ''));
  await type(p, `tr[data-id="${P[7].id}"] input[data-f="nid"]`, '1999000444'); await blur(p);
  await p.evaluate(id => window.__T.other.doc('roster/' + id).set({ ...window.__T.mem['roster/' + id], nid: '1999000999', team: 'SM' }), P[7].id);
  await p.keyboard.press('Control+z'); await p.waitForSelector('#dUndo:not([hidden])'); await p.click('#uhAnyway'); await settle(p);
  ok((await rec(p, 'roster/' + P[7].id)).nid === '1999000333' && (await rec(p, 'roster/' + P[7].id)).team === 'SM', 'Undo anyway: this change put back over theirs (the value before it), their change to another field kept');
  await type(p, `tr[data-id="${P[7].id}"] input[data-f="nid"]`, '1999000888'); await blur(p);
  await p.evaluate(id => window.__T.other.doc('roster/' + id).set({ ...window.__T.mem['roster/' + id], email: 'someone@example.com' }), P[7].id);
  await key(p, 'Control+z');
  ok(await p.evaluate(() => document.getElementById('dUndo').hidden) && (await rec(p, 'roster/' + P[7].id)).nid === '1999000333' && (await rec(p, 'roster/' + P[7].id)).email === 'someone@example.com', 'a change by someone else to another field: no question, both kept');

  // ---- 5. a save waiting for Try again: said, and the change stays in the list
  await p.evaluate(id => window.__T.fail.add('roster/' + id), P[5].id);
  await type(p, `tr[data-id="${P[5].id}"] input[data-f="nid"]`, '1999000555'); await blur(p); await settle(p);
  const nf = (await H(p)).u.length;
  await key(p, 'Control+z');
  ok(/not saved yet: press Try again/.test(await p.evaluate(() => document.getElementById('toastMsg').textContent)) && (await H(p)).u.length === nf, 'a save waiting for Try again: Undo says so, and the change stays in the list');
  await p.evaluate(id => window.__T.fail.delete('roster/' + id), P[5].id);
  await p.click('[data-retry]'); await settle(p); await settle(p);
  await key(p, 'Control+z');
  ok((await rec(p, 'roster/' + P[5].id)).nid === P[5].nid, 'after Try again it undoes');

  // ---- 5. a final month refuses (a change of that month); the person gone refuses with the reason
  await p.evaluate(k => { window.__mc.undoRecord({ label: 'A change of the month', keys: ['test/x'], month: k, undo() {}, redo() {} }); window.__mc.state.finals[k] = { ...(window.__mc.state.finals[k] || {}), status: 'final' }; window.__mc.state.finVer++; }, K);
  await key(p, 'Control+z');
  const ft = await p.evaluate(() => document.getElementById('toastMsg').textContent);
  ok(/Cannot undo "A change of the month": Sep 2026 is final\./.test(ft) && !(await H(p)).u.includes('A change of the month'), 'a final month: refused with the reason, and the change leaves the list' + (process.env.DBG ? ' ' + ft : ''));
  await p.evaluate(k => { window.__mc.state.finals[k].status = 'open'; window.__mc.state.finVer++; }, K);
  await type(p, `tr[data-id="${P[4].id}"] input[data-f="nid"]`, '1999000666'); await blur(p);
  await p.evaluate(id => window.__mc.removePeople([id]), P[4].id); await settle(p);
  await key(p, 'Control+z');
  ok(/Cannot undo "National ID of .*": the person is no longer on the roster\./.test(await p.evaluate(() => document.getElementById('toastMsg').textContent)), 'the person gone: refused with the reason');

  // ---- 3. the last 50; Search's Undo and Redo are the same history
  await p.evaluate(() => { for (let i = 0; i < 55; i++) window.__mc.undoRecord({ label: 'Change ' + i, keys: [], undo() {}, redo() {} }); });
  h = await H(p);
  ok(h.u.length === 50 && h.u[0] === 'Change 5' && h.u[49] === 'Change 54', 'the last 50 changes are kept');
  await p.keyboard.press('Control+k'); await p.keyboard.type('undo'); await settle(p);
  const hit = await p.evaluate(() => [...document.querySelectorAll('#find [role="option"], #find li')].map(x => x.textContent).find(t => /Undo your last change/.test(t)) || '');
  ok(!!hit, 'Search finds "Undo your last change"');
  await p.keyboard.press('Escape'); await settle(p);

  // ---- 2d. Settings (a box that saves as it changes), with the drawer open: drawn again
  await p.evaluate(() => { document.getElementById('settingsBtn') ? document.getElementById('settingsBtn').click() : null; });
  if (await p.evaluate(() => document.getElementById('dSettings').hidden)) await p.evaluate(() => window.__mc.state && document.querySelector('[data-sb="settings"], #setBtn') && document.querySelector('[data-sb="settings"], #setBtn').click());
  const setBox = await p.evaluate(() => { const el = [...document.querySelectorAll('#dSettings input[type="number"], #dSettings input[inputmode="numeric"], #dSettings input[inputmode="decimal"]')].find(x => x.id && !x.disabled); return el ? el.id : ''; });
  if (setBox) {
    const v0 = await p.evaluate(id => document.getElementById(id).value, setBox), v1 = String(Math.max(1, Math.round(+v0 || 1)) + 1);
    await p.focus('#' + setBox); await p.fill('#' + setBox, v1); await p.evaluate(id => document.getElementById(id).dispatchEvent(new Event('change', { bubbles: true })), setBox); await settle(p);
    h = await H(p);
    ok(/^Settings: /.test(h.u[h.u.length - 1]), `a setting changed: kept as "${h.u[h.u.length - 1]}"`);
    await p.focus('#dSettings [data-close], #dSettings .drawer-close, #dSettings button'); await key(p, 'Control+z');
    ok(await p.evaluate(([id, v]) => document.getElementById(id).value === v, [setBox, v0]), 'Ctrl Z with Settings open: the box shows the value as it was');
    await key(p, 'Control+y');
    ok(await p.evaluate(([id, v]) => document.getElementById(id).value === v, [setBox, v1]), 'Ctrl Y: the new value again');
    await p.keyboard.press('Escape'); await settle(p);
  } else ok(false, 'a number box in Settings');

  // ---- 2e. the history: a month removed, put back, removed again
  await p.evaluate(() => { window.__mc.setStep('review'); window.__mc.setTab('history'); }); await settle(p);
  const hk = await p.evaluate(() => { const b2 = document.querySelector('[data-histdrop]'); return b2 ? b2.dataset.histdrop : ''; });
  if (hk) {
    const h0 = await rec(p, 'history/' + hk);
    await p.click(`[data-histdrop="${hk}"]`); await settle(p);
    ok((await rec(p, 'history/' + hk)) === null, `${hk} removed from the history`);
    await blur(p); await key(p, 'Control+z');
    ok(same(bare(await rec(p, 'history/' + hk)), bare(h0)), 'Ctrl Z: the month back as it was');
    await key(p, 'Control+y'); ok((await rec(p, 'history/' + hk)) === null, 'Ctrl Y: removed again');
    await key(p, 'Control+z');
  } else ok(false, 'a month in the history to remove');
  await p.context().close();

  // =================================================================== 2. the senior manager: scorecards, incentive list, contacts, eligibility
  const s = await open('senior');
  await s.evaluate(() => { window.__mc.openRules ? window.__mc.openRules() : null; }); await settle(s);
  if (await s.evaluate(() => document.getElementById('dScore').hidden)) await s.evaluate(() => document.getElementById('scoreBtn') && document.getElementById('scoreBtn').click());
  await settle(s);
  const wsel = '#scoreBody tr[data-ki] [data-sf="weight"]';
  if (await s.evaluate(q => !!document.querySelector(q), wsel)) {
    const key0 = await s.evaluate(() => { const L = [...document.querySelectorAll('#scoreBody [data-sf="weight"]')]; return L.length; });
    const rk = await s.evaluate(() => { const S = window.__mc.state, k = S.ruleEdit; return k && S.rules && S.rules[k] ? 'rules/' + k : 'config/scorecards'; });
    const w0 = await s.evaluate(q => document.querySelector(q).value, wsel);
    await s.focus(wsel); await s.fill(wsel, String((+w0 || 0) + 5)); await s.evaluate(q => document.querySelector(q).dispatchEvent(new Event('change', { bubbles: true })), wsel); await settle(s);
    h = await H(s);
    ok(key0 > 0 && (h.u[h.u.length - 1] || '').endsWith(`weight ${w0}% → ${(+w0 || 0) + 5}%`), `a KPI weight on the scorecards: kept as "${h.u[h.u.length - 1]}"`);
    await s.focus('#scoreBody h3, #scoreBody .cap, #scoreBody button'); await key(s, 'Control+z');
    ok(await s.evaluate(([q, v]) => document.querySelector(q).value === v, [wsel, w0]), 'Ctrl Z with the scorecards open: the weight as it was, drawn again');
    const L1 = await s.evaluate(rk => { const S = window.__mc.state, v = rk === 'config/scorecards' ? S.cards : S.rules[rk.slice(6)]; return (v.log || []).slice(-1)[0].what; }, rk);
    ok(/^Undone: /.test(L1), 'the rules\' log says "Undone: …"');
    await key(s, 'Control+y');
    ok(await s.evaluate(([q, v]) => document.querySelector(q).value !== v, [wsel, w0]), 'Ctrl Y: the new weight again');
    await key(s, 'Control+z');
    await s.keyboard.press('Escape'); await settle(s);
  } else ok(false, 'the scorecards editor');
  // the incentive list and the contacts (Supervisors page)
  await s.evaluate(() => { window.__mc.setWs('cycle'); }); await settle(s);
  await s.evaluate(() => document.querySelectorAll('#cycleBody details').forEach(d => { d.open = true; })); await settle(s);
  const inc0 = await s.evaluate(() => window.__mc.incListNow().length);
  const addOpt = await s.evaluate(() => { const el = document.querySelector('#cycleBody [data-incadd]'); const o = el && [...el.options].find(x => x.value); return o ? o.value : ''; });
  if (addOpt) {
    await s.evaluate(v => { const el = document.querySelector('#cycleBody [data-incadd]'); el.focus(); el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }, addOpt); await settle(s);
    ok((await s.evaluate(() => window.__mc.incListNow().length)) === inc0 + 1 && /incentive list/.test((await H(s)).u.slice(-1)[0] || ''), 'someone added to the incentive list: kept');
    await blur(s); await key(s, 'Control+z');
    ok((await s.evaluate(() => window.__mc.incListNow().length)) === inc0, 'Ctrl Z: the list as it was');
    await key(s, 'Control+y'); ok((await s.evaluate(() => window.__mc.incListNow().length)) === inc0 + 1, 'Ctrl Y: added again');
    await key(s, 'Control+z');
  } else ok(false, 'the incentive list\'s Add a person');
  const ct = await s.evaluate(() => { const el = document.querySelector('#cycleBody [data-contact]'); return el ? el.dataset.contact : ''; });
  if (ct) {
    const csel = `#cycleBody [data-contact="${ct}"]`, c0 = await s.evaluate(q => document.querySelector(q).value, csel);
    await type(s, csel, 'Lina Example <lina@example.com>'); await blur(s); await settle(s);
    ok((await rec(s, 'config/contacts') || {})[ct] === 'Lina Example <lina@example.com>' && /^Email addresses: /.test((await H(s)).u.slice(-1)[0] || ''), 'an address typed: saved and kept');
    await key(s, 'Control+z'); await settle(s);
    ok(((await rec(s, 'config/contacts')) || {})[ct] === c0, 'Ctrl Z: the address as it was');
  } else ok(false, 'the contacts on the Supervisors page');
  // eligibility on Results
  await s.evaluate(() => window.__mc.setWs('results')); await settle(s);
  const el0 = await s.evaluate(() => { const e = document.querySelector('#resultsBody [data-elig], [data-elig]'); return e ? { rk: e.dataset.elig, v: e.value, opts: [...e.options].map(o => o.value) } : null; });
  if (el0) {
    const to = el0.opts.find(v => v !== el0.v && v);
    await s.selectOption(`[data-elig="${el0.rk}"]`, to); await settle(s);
    const fin = async () => { const F = await rec(s, 'final/' + K); return F && F.adj && F.adj[el0.rk] ? F.adj[el0.rk].elig : undefined; };
    ok((await fin()) === (to === 'yes') && /^Eligibility for /.test((await H(s)).u.slice(-1)[0] || ''), 'eligibility decided by hand: kept');
    await blur(s); await key(s, 'Control+z');
    ok((await fin()) === undefined, 'Ctrl Z: back to the rules\' decision');
    await key(s, 'Control+y'); ok((await fin()) === (to === 'yes'), 'Ctrl Y: decided again');
  } else ok(false, 'an eligibility choice on Results');
  await s.context().close();

  // =================================================================== 2. the quality team: a value typed in the grid
  const q = await open('quality');
  await q.evaluate(k => { const S = window.__mc.state, rows = {}; S.roster.filter(x => x.team === 'CC').slice(0, 6).forEach(x => { rows[x._id] = { n: x.name, kpi: { qobs: 0.9 }, eval: { callqa: 0.9 }, crit: [], qv: 2 }; }); S.quality[k] = { k, rows, links: {}, unmatched: [], log: [] }; window.__T.mem['quality/' + k] = JSON.parse(JSON.stringify(S.quality[k])); S.qualityVer++; S.qMonth = k; window.__mc.setWs('quality'); }, K);
  await settle(q);
  const qb = await q.evaluate(() => { const e = document.querySelector('#v-quality input[data-qk]'); return e ? { p: e.dataset.qp, k: e.dataset.qk } : null; });
  if (qb) {
    const qsel = `#v-quality input[data-qk="${qb.k}"][data-qp="${qb.p}"]`, q0 = await rec(q, 'quality/' + K);
    await type(q, qsel, '77'); await blur(q); await settle(q); await settle(q);
    const q1 = await rec(q, 'quality/' + K);
    ok(!same(bare(q0), bare(q1)) && /for .*: 77/.test((await H(q)).u.slice(-1)[0] || ''), 'a Quality value typed: kept');
    await key(q, 'Control+z'); await settle(q);
    const q2 = await rec(q, 'quality/' + K);
    ok(same(bare(q2), bare(q0)) && /^Undone: /.test(q2.log.slice(-1)[0].what), 'Ctrl Z: only that value put back, and logged');
    await key(q, 'Control+y'); await settle(q);
    ok(same(bare(await rec(q, 'quality/' + K)), bare(q1)), 'Ctrl Y: typed again');
  } else ok(false, 'a Quality value box');
  await q.context().close();

  // =================================================================== 6. View as: nothing to undo in a preview; the admin's history back after
  const a = await open('admin');
  await a.evaluate(() => window.__mc.undoRecord({ label: 'An admin change', keys: [], undo() {}, redo() {} }));
  const spvId = await a.evaluate(() => { const S = window.__mc.state; const x = S.roster.find(p => S.roster.some(q => q.spv === p._id)); return x ? x._id : ''; });
  await a.evaluate(id => window.__mc.startViewAs('spv', id), spvId); await settle(a);
  const pv = await a.evaluate(() => window.__mc.undoLabels());
  ok(pv.undo === 'Nothing to undo in a preview' && !pv.canUndo, 'View as: "Nothing to undo in a preview"');
  await blur(a); await key(a, 'Control+z');
  ok((await a.evaluate(() => window.__mc.undoList().length)) === 1, 'Ctrl Z in a preview undoes nothing');
  await a.evaluate(() => window.__mc.endViewAs()); await settle(a);
  ok((await a.evaluate(() => window.__mc.undoLabels().undo)) === 'Undo: An admin change (Ctrl Z)', 'back as the admin: the history is there again');
  await a.context().close();

  // the agent has no buttons
  const g = await open('agent', undefined, { id: 'u9', name: 'Agent One', username: 'agent.one', role: 'agent', pid: (await (async () => 'x')()) });
  ok(await g.evaluate(() => document.getElementById('undoBtn').hidden && document.getElementById('redoBtn').hidden && document.getElementById('acctUndo').hidden), 'the agent: no Undo, no Redo');
  await g.context().close();

  // =================================================================== 7. a phone (360) and a tablet (768) with a month loaded
  for (const [w, hgt] of [[360, 780], [768, 1024]]) {
    const m = await open('user', { width: w, height: hgt });
    await m.evaluate(() => window.__mc.undoRecord({ label: 'A small change', keys: [], undo() { window.__undone = (window.__undone || 0) + 1; }, redo() {} }));
    await settle(m); await m.waitForTimeout(250);
    const lay = await m.evaluate(() => {
      const u = document.getElementById('undoBtn'), out2 = document.querySelector('header.appbar').classList.contains('uxundo-out');
      return { inBar: getComputedStyle(u).display !== 'none', out: out2, over: document.documentElement.scrollWidth > innerWidth + 1, acct: (() => { const r = document.getElementById('acctBtn').getBoundingClientRect(); return r.right <= innerWidth + 1 && r.width > 0; })() };
    });
    ok(!lay.over && lay.acct, `${w} px: nothing overflows, the account button on the screen`);
    if (w === 360) ok(!lay.inBar, '360 px: Undo and Redo are in the account menu');
    if (!lay.inBar) {
      await m.click('#acctBtn'); await settle(m);
      const vis = await m.evaluate(() => { const x = document.getElementById('acctUndo'); return getComputedStyle(x).display !== 'none' && x.textContent.includes('Undo: A small change'); });
      ok(vis, `${w} px: the account menu says "Undo: A small change"`);
      await m.click('#acctUndo'); await settle(m);
    } else await m.click('#undoBtn');
    await settle(m);
    ok((await m.evaluate(() => window.__undone)) === 1, `${w} px: Undo works from ${lay.inBar ? 'the bar' : 'the account menu'}`);
    await m.screenshot({ path: path.join(out, `undo-${w}.png`) });
    await m.context().close();
  }

  ok(net.length === 0, `no network request${net.length ? ': ' + net.slice(0, 3).join(', ') : ''}`);
  ok(errs.length === 0, `no errors${errs.length ? ': ' + errs.slice(0, 5).join(' | ') : ''}`);
  await b.close();
  console.log(fails ? `${fails} failed` : 'all passed');
})().catch(e => { console.error(e); process.exit(1); });
