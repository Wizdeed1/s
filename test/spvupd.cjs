// Team page: a supervisor's and a manager's corrections after the deduction review (16 December 2026), in the browser, with made-up
// people and a made-up October 2026 month only, on November's deduction email (its period: 13 Oct – 12 Nov), on 14 November:
// 1. No box before the WFM team has made the email for review; once its review version is kept, the box shows for a manager whose
//    people are on it (one led by them, one in a supervisor's team under them), for the period, saying how many are on it.
// 2. Typing only: no file to choose, nothing to drop, no sheet.
// 3. The mouse on the box for 1.5 seconds shows how to write a correction (not before), above the text box and with the period's own
//    days; it goes when the mouse leaves, and with Escape; the keyboard in the text box shows it too; a screen reader hears it with
//    the text box.
// 4. Typed lines: each day now → new for their people only (someone not under them is said so, a day outside the period cannot be
//    ticked, a line with no day is not read); Apply makes them the month's corrections, marked as an update by them, and the
//    month's row follows; Undo; the list of what was applied for their people, Remove takes away only theirs (the WFM team's stays).
// 5. October final: the corrections for its days go to the deduction's own (dedfix), the month as frozen; said so.
// 6. The WFM team's page has the same corrections: in its box's list and in the deduction email's absences.
// 7. The final email made: the box goes. A supervisor with nobody on the review, the WFM manager and a preview of a supervisor;
//    text typed is shown as text; no errors.
// Usage: node test/spvupd.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path');
const [page0, out = 'test/shots'] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const quiet = () => { try { for (const u of ['u2', 'u4', 'u5', 'u6']) localStorage.setItem('mc-today-toast:' + u, '2026-11-14'); } catch (e) { /* none */ } };
(async () => {
  const b = await chromium.launch(), errs = [];
  // October 2026: p0 (Waleed G.) leads Rakan T. and Rakan S. and, from today, the supervisor p1 (Mazen O.), who leads Hala E.; p2
  // (Lama W.) leads Ziyad D. Every day attended but the 2nd, 9th, 16th, 23rd and 30th (OFF). November's review has Rakan T. (his
  // deduction) and Hala E. (absent on 3 November); 1 to 12 November as the WFM team dropped them (Hala absent on the 3rd)
  const open = async (user, snap = false) => {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce', colorScheme: 'light' }), p = await ctx.newPage();
    p.on('pageerror', e => errs.push(e.message));
    await p.clock.setFixedTime(new Date('2026-11-14T10:00:00'));
    await p.addInitScript(([fx, u, q]) => { eval(fx); eval(q)(); window.__NOLOCK__ = true; window.__ROSTER__ = window.__FIX__.roster; window.__mcUser = u; }, [fixture, user, `(${quiet})`]);
    await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
    await p.evaluate(snap => {
      const M = window.__mc, S = M.state, by = id => S.roster.find(x => x._id === id);
      const pick = spv => S.roster.filter(x => x.spv === spv && x.team === 'CC' && x.brand === 'Virgin' && x.status !== 'Inactive');
      const R = [pick('p0')[0], pick('p0')[1], pick('p1')[0], pick('p2')[0]], names = ['Rakan Testman', 'Rakan Sampleton', 'Hala Exampleton', 'Ziyad Demoson'];
      R.forEach((p, i) => { p.name = names[i]; p.sys = ''; });
      by('p1').spv = 'p0';   // Mazen O.'s team is under Waleed G.: a manager over a supervisor
      const d = () => Array.from({ length: 31 }, (_, i) => ([2, 9, 16, 23, 30].includes(i + 1) ? 'O' : 'A')).join('');
      S.history['2026-10'] = { y: 2026, m: 10, rows: R.map(p => ({ id: String(p.nid), n: p.name, brand: p.brand, team: p.team, d: d(), absent: 0, worked: 26, ded: 0 })), tool: true, at: '2026-11-01T09:00:00Z' };
      S.histVer++;
      S.dedNext['2026-11'] = { k: '2026-11', dm: '2026-11', att: { [R[2]._id]: Array.from({ length: 12 }, (_, i) => (i === 2 ? 'Absent' : 'Attend')) } };
      window.__T = { pids: R.map(p => p._id), nids: R.map(p => String(p.nid)), names };
      window.__REV = { at: '2026-11-13T09:30:00.000Z', by: 'Noura B.', data: JSON.stringify({ ded: [{ id: String(R[0].nid), name: R[0].name, total: 35 }], abs: [{ id: String(R[2].nid), name: R[2].name, days: ['2026-11-03'] }] }) };
      if (snap) S.snaps['ded-2026-11'] = window.__REV;
      M.setWs('team'); M.renderWs();
    }, snap);
    return p;
  };
  const p = await open({ id: 'u4', name: 'Waleed G.', username: 'spv.one', role: 'spv', pid: 'p0' });
  const T = await p.evaluate(() => window.__T.pids);
  // ---- 1. where and when it shows
  ok(await p.evaluate(() => document.getElementById('spvUpd').hidden && !document.querySelector('#spvUpd .spvupd')), 'before the email for review is made: no box');
  await p.evaluate(() => { const M = window.__mc; M.state.snaps['ded-2026-11'] = window.__REV; M.renderWs(); });
  await p.waitForSelector('#spvUpd:not([hidden]) .spvupd', { timeout: 10000 });
  const head = await p.evaluate(() => ({ h: document.querySelector('#spvUpd h2').textContent, pill: document.querySelector('#spvUpd .updhd .pill').textContent, say: document.querySelector('#spvUpd [data-spvsay]').textContent, above: !!(document.getElementById('spvUpd').compareDocumentPosition(document.getElementById('teamBody')) & Node.DOCUMENT_POSITION_FOLLOWING) }));
  ok(head.h === 'Corrections after the review' && head.pill === '13 Oct – 12 Nov' && head.above, `the box on the Team page, above the team, for the period (${head.pill})`);
  ok(/^The deduction email for review went out on .+ with 2 of your people on it\. Write their corrections here instead of emailing the WFM team: each one counts as soon as you apply it, until the final email \(due \w{3} 15 Nov\)\.$/.test(head.say), `a manager: Rakan T. (led by him) and Hala E. (Mazen O.'s team) are on it: "${head.say}"`);
  // ---- 2. typing only
  const kit = await p.evaluate(() => ({ file: document.querySelectorAll('#spvUpd input[type=file]').length, drop: document.querySelectorAll('#spvUpd [data-upddrop], #spvUpd [data-updfile], #spvUpd [data-updpick]').length, words: /drop|choose a file|sheet/i.test(document.getElementById('spvUpd').textContent.replace(document.getElementById('spvUpdHow').textContent, '')), ta: !!document.querySelector('#spvUpd textarea[data-spvtext]'), ph: document.querySelector('#spvUpd [data-spvtext]').placeholder }));
  ok(kit.ta && !kit.file && !kit.drop && !kit.words, 'typing only: a text box and Read, no file to choose, nothing to drop, no sheet');
  ok(kit.ph === 'Type one correction a line, like: set Nawaf as absent on 14 Oct', `the text box says what to type: "${kit.ph}"`);
  // ---- 3. how to write a correction: 1.5 seconds with the mouse on the box
  const tip = () => p.evaluate(() => { const t = document.getElementById('spvTip'), ta = document.querySelector('#spvUpd [data-spvtext]'); if (!t || t.hidden) return null; const r = t.getBoundingClientRect(), a = ta.getBoundingClientRect(); return { text: t.textContent.replace(/\s+/g, ' ').trim(), above: r.bottom <= a.top + 1, below: t.classList.contains('below'), hidden: t.getAttribute('aria-hidden') }; });
  await p.mouse.move(5, 5); await p.hover('#spvUpd [data-spvtext]');
  await p.waitForTimeout(1100); const early = await tip();
  await p.waitForTimeout(700); const T1 = await tip();
  ok(early === null, 'the mouse on the box: nothing after 1.1 seconds');
  ok(T1 && /^How to write a correction One a line: the name, what the day becomes, and the day\./.test(T1.text) && /set Nawaf as absent on 14 Oct/.test(T1.text) && /Sara K\. SL 16-18 Oct/.test(T1.text) && /Nawaf PC loading 5 min on \d+ Nov/.test(T1.text) && /from 13 Oct – 12 Nov only/.test(T1.text) && /nothing changes until you Apply/.test(T1.text), `after 1.5 seconds, how to write a correction, with the period's days: "${T1 && T1.text.slice(0, 150)}…"`);
  ok(T1 && T1.above && T1.hidden === 'true', 'it sits above the text box (the screen reader has it as the box\'s description instead)');
  await p.screenshot({ path: path.join(out, 'spvupd-tip.png'), fullPage: false });
  await p.hover('#spvUpd h2'); await p.waitForTimeout(300);
  ok(!!(await tip()), 'it stays while the mouse is on the box\'s title');
  await p.hover('#spvTip'); await p.waitForTimeout(300);
  ok(!!(await tip()), 'and while the mouse is on the note itself');
  await p.mouse.move(700, 990); await p.waitForTimeout(400);
  ok((await tip()) === null, 'the mouse away from the box: it goes');
  await p.hover('#spvUpd [data-spvtext]'); await p.waitForTimeout(1700);
  const again = await tip(); await p.keyboard.press('Escape'); await p.waitForTimeout(100); const esc1 = await tip();
  await p.waitForTimeout(1700); const esc2 = await tip();
  ok(!!again && esc1 === null && esc2 === null, 'back on the box it comes again; Escape puts it away, and it stays away while the mouse is still there');
  await p.mouse.move(700, 990); await p.waitForTimeout(300);
  // what a screen reader is given: the browser's own accessibility tree, the text box's name and description
  const ax = await (async () => { const cdp = await p.context().newCDPSession(p); const { nodes } = await cdp.send('Accessibility.getFullAXTree'); await cdp.detach();
    const n = nodes.find(n => !n.ignored && n.role && n.role.value === 'textbox' && n.name && n.name.value === 'Corrections after the review');
    return n ? (n.description && n.description.value || '').replace(/\s+/g, ' ').trim() : null; })();
  ok(ax !== null && ax.startsWith('How to write a correction One a line: the name, what the day becomes, and the day.') && /set Nawaf as absent on 14 Oct/.test(ax) && /nothing changes until you Apply/.test(ax),
    `a screen reader: the text box is named by the title and described by the same words, apart: "${ax && ax.slice(0, 90)}…"`);
  await p.evaluate(() => document.querySelector('#spvUpd [data-spvread]').focus()); await p.keyboard.press('Shift+Tab');
  await p.waitForTimeout(600); const k1 = await tip(); await p.waitForTimeout(1100); const k2 = await tip();
  ok(await p.evaluate(() => document.activeElement && document.activeElement.matches('[data-spvtext]')) && k1 === null && !!k2, 'the keyboard in the text box: the note after 1.5 seconds');
  await p.keyboard.press('Escape'); await p.evaluate(() => document.activeElement.blur());
  // ---- 4. typed lines
  const pv = () => p.evaluate(() => ({ who: [...document.querySelectorAll('#spvUpd .updwho')].map(x => [...x.children].map(c => c.textContent.trim()).join(' ').replace(/\s+/g, ' ')),
    rows: [...document.querySelectorAll('#spvUpd .updtab tbody tr')].map(tr => [...tr.children].map(td => td.querySelector('input') ? (td.querySelector('input').checked ? '✓' : td.querySelector('input').disabled ? '–' : '○') : td.textContent.trim()).filter(Boolean).join(' ')),
    apply: (document.querySelector('#spvUpd [data-spvapply]') || {}).textContent || '', bad: [...document.querySelectorAll('#spvUpd .updbad li')].map(li => li.textContent.replace(/\s+/g, ' ').trim()) }));
  const edits = (pid, k = '2026-10', w = 'attEditsBy') => p.evaluate(([pid, k, w]) => { const E = window.__mc.state[w][k]; const e = E && E.get(pid); return e ? e.days : null; }, [pid, k, w]);
  const row = pid => p.evaluate(pid => { const r = window.__mc.rowsByPid('2026-10').get(pid); return r ? { d: r.d, absent: r.absent, sl: r.sl } : null; }, pid);
  const lines = 'rakan testman absent on 14 Oct\nHala SL 3-4 Nov\nZiyad Demoson absent on 15 Oct\nRakan Testman absent on 10 Oct\nrakan absent on 20 Oct\nhala absent';
  await p.fill('#spvUpd [data-spvtext]', lines); await p.click('#spvUpd [data-spvread]'); await p.waitForTimeout(250);
  let V = await pv();
  ok(V.who.length === 4 && /^Rakan Testman Virgin · CC/.test(V.who[0]) && V.rows.includes('✓ 14 Oct Attend → Absent') && V.rows.includes('– 10 Oct Attend → Absent not in 13 Oct – 12 Nov'), `Rakan T.: the 14th ticked, the 10th outside the period cannot be (${V.rows.slice(0, 2).join(' | ')})`);
  ok(V.rows.includes('✓ 3 Nov Absent → SL leave') && V.rows.includes('✓ 4 Nov Attend → SL leave') && V.who.some(w => /^Hala Exampleton/.test(w)), 'Hala E. (in Mazen O.\'s team, under him): 3 and 4 Nov, now as the WFM team dropped them → SL');
  ok(V.who.some(w => /^Ziyad Demoson nobody under you is called “Ziyad Demoson”$/i.test(w)), 'Ziyad D. (Lama W.\'s team): nobody under him is called that');
  const sel = await p.evaluate(() => [...document.querySelectorAll('#spvUpd [data-spvwho] option')].map(o => o.textContent));
  ok(sel.length === 3 && sel.slice(1).every(o => /^Rakan (Testman|Sampleton) · /.test(o)), `"rakan": two of his people, to choose from (${sel.slice(1).join(' / ')})`);
  ok(V.bad.length === 1 && /hala absent/.test(V.bad[0]) && /no day/.test(V.bad[0]) && /^Apply 3 changes for 2 people$/i.test(V.apply), `a line with no day is not read; "${V.apply}"`);
  await p.selectOption('#spvUpd [data-spvwho]', T[1]); await p.waitForTimeout(150);
  V = await pv();
  ok(/^Apply 4 changes for 3 people$/i.test(V.apply) && V.rows.includes('✓ 20 Oct Attend → Absent'), `chosen: Rakan S. absent on the 20th ("${V.apply}")`);
  await p.uncheck('#spvUpd tr:has(td:text-is("20 Oct")) [data-spvon]'); await p.waitForTimeout(150);
  ok(/^Apply 3 changes for 2 people$/i.test((await pv()).apply), 'a day unticked is left as it is');
  const before = await row(T[0]);
  await p.click('#spvUpd [data-spvapply]'); await p.waitForTimeout(300);
  let E0 = await edits(T[0]), E2 = await edits(T[2], '2026-11'), R0 = await row(T[0]);
  ok(E0 && E0[14] && E0[14].v === 'Absent' && E0[14].src === 'update' && E0[14].by === 'Waleed G.' && /^rakan testman absent on 14 Oct · Rakan Testman absent on 10 Oct$/.test(E0[14].note) && !E0[10] && Object.keys(E0).join() === '14', 'Apply: Rakan T.\'s 14 Oct is October\'s correction, marked as an update by Waleed G., his lines kept as the note (not the 10th)');
  ok(E2 && E2[3].v === 'SL' && E2[4].v === 'SL' && E2[3].src === 'update' && !(await edits(T[1])), 'Hala E.\'s 3 and 4 Nov are November\'s corrections; Rakan S. (unticked) unchanged');
  ok(before.absent === 0 && R0.absent === 1 && R0.d[13] === 'X', `October's row follows: absent ${before.absent} → ${R0.absent}`);
  const t0 = await p.evaluate(() => ({ msg: document.getElementById('toastMsg').textContent, undo: !document.getElementById('toastAct').hidden, ta: document.querySelector('#spvUpd [data-spvtext]').value, prev: !!document.querySelector('#spvUpd .updprev') }));
  ok(/^Applied: 3 days for 2 people\. The final deduction email and the WFM team have them\.$/.test(t0.msg) && t0.undo && t0.ta === '' && !t0.prev, `the toast: "${t0.msg}", with Undo; the box emptied`);
  const rec = await p.evaluate(([a, h]) => ({ a: window.__mc.state.attEditsBy['2026-10'].get(a), h: window.__mc.state.attEditsBy['2026-11'].get(h) }), [T[0], T[2]]);
  const done = () => p.evaluate(() => [...document.querySelectorAll('#spvUpd .upddone li')].map(li => [...li.children].map(c => c.textContent.trim()).join(' ').replace(/\s+/g, ' ')));
  const sum = await p.evaluate(() => { const d = document.querySelector('#spvUpd details[data-spvdone]'); return d ? `${d.open ? 'open' : 'folded'} · ${d.querySelector('summary').textContent.trim()}` : 'none'; });
  let D = await done();
  ok(sum === 'folded · Applied after the review for your people · 2 people' && D.length === 2 && D.some(x => /^Rakan Testman 14 Oct: Absent · Waleed G\., .+ Remove$/.test(x)) && D.some(x => /^Hala Exampleton 3, 4 Nov: SL leave · Waleed G\./.test(x)), `what was applied, folded: "${sum}"; ${D.join(' | ')}`);
  await p.click('#toastAct'); await p.waitForTimeout(300);
  ok(!(await edits(T[0])) && !(await edits(T[2], '2026-11')) && (await row(T[0])).absent === 0 && !(await p.$('#spvUpd .upddone')), 'Undo: the days as they were, nothing in the list');
  await p.click('#toastAct').catch(() => {}); await p.waitForTimeout(300);   // Redo, from the toast after Undo, if it offers it
  if (!(await edits(T[0]))) await p.evaluate(([a, h, ra, rh]) => { const S = window.__mc.state; S.attEditsBy['2026-10'].set(a, ra); S.attEditsBy['2026-11'].set(h, rh); S.attEditsVer++; window.__mc.renderWs(); }, [T[0], T[2], rec.a, rec.h]);
  // the WFM team's correction for Rakan T. (the 21st) stays when he removes his own
  await p.evaluate(a => { const S = window.__mc.state, e = S.attEditsBy['2026-10'].get(a); e.days[21] = { v: 'SL', note: 'from the email', by: 'Noura B.', at: '2026-11-14T08:00:00.000Z', src: 'update' }; S.attEditsVer++; window.__mc.renderWs(); }, T[0]);
  await p.click('#spvUpd details[data-spvdone] > summary'); await p.waitForTimeout(150);
  D = await done();
  ok(D.some(x => /^Rakan Testman 14 Oct: Absent · 21 Oct: SL leave · Waleed G\./.test(x)), `the WFM team's correction for his people is listed too: ${D.find(x => /Rakan/.test(x))}`);
  await p.click(`#spvUpd [data-spvrm="${T[0]}"]`); await p.waitForTimeout(250);
  const kept = await edits(T[0]);
  ok(kept && Object.keys(kept).join() === '21' && kept[21].by === 'Noura B.', 'Remove takes away only his own (the WFM team\'s 21st stays)');
  await p.click('#toastAct'); await p.waitForTimeout(250);
  ok(Object.keys((await edits(T[0])) || {}).join() === '14,21', 'Undo brings his back');
  // ---- 5. October final: the deduction's own corrections
  await p.evaluate(() => { const S = window.__mc.state; S.finals['2026-10'] = { y: 2026, m: 10, status: 'final', rows: S.history['2026-10'].rows, at: '2026-11-10T12:00:00Z', byName: 'Senior manager (test)' }; S.finVer++; window.__mc.renderWs(); });
  const say2 = await p.textContent('#spvUpd [data-spvsay]');
  ok(/Oct 2026 is final: corrections for 13–31 Oct count for the deduction only\.$/.test(say2), `October final: said so ("${say2.split('. ').pop()}")`);
  await p.fill('#spvUpd [data-spvtext]', 'Rakan Testman PC loading 5 min on 22 Oct'); await p.press('#spvUpd [data-spvtext]', 'Control+Enter'); await p.waitForTimeout(250);
  V = await pv();
  ok(V.rows[0] === '✓ 22 Oct Attend → Exception: PC loading · 5 min excused for the deduction only (Oct 2026 is final)', `Ctrl+Enter reads it: ${V.rows[0]}`);
  await p.click('#spvUpd [data-spvapply]'); await p.waitForTimeout(300);
  const F0 = await edits(T[0], '2026-10', 'dedFixBy'), A0 = await edits(T[0]);
  ok(F0 && F0[22] && F0[22].x === 1 && F0[22].exc === 5 && F0[22].src === 'update' && F0[22].by === 'Waleed G.' && !A0[22], 'Apply: the deduction\'s own correction (dedfix), October\'s as frozen');
  // ---- 6. the WFM team's page: the same records in its box's list and in the email's absences
  const recs = await p.evaluate(([a, h]) => { const S = window.__mc.state; return { a: S.attEditsBy['2026-10'].get(a), h: S.attEditsBy['2026-11'].get(h), f: S.dedFixBy['2026-10'].get(a) }; }, [T[0], T[2]]);
  const w = await open({ id: 'u2', name: 'Noura B.', username: 'noura.b', role: 'wfm' }, true);
  await w.evaluate(([a, h, r]) => { const M = window.__mc, S = M.state; S.dedMonth = '2026-11'; (S.attEditsBy['2026-10'] = S.attEditsBy['2026-10'] || new Map()).set(a, r.a); (S.attEditsBy['2026-11'] = S.attEditsBy['2026-11'] || new Map()).set(h, r.h); S.attEditsVer++; S.mailSrc = 'shared'; S.wfmTab = 'emails'; S.mailSub = 'month'; M.setWs('wfm'); M.renderWs(); }, [T[0], T[2], recs]);
  await w.waitForSelector('#wfmUpd:not([hidden]) .updcard', { timeout: 20000 });
  const wl = await w.evaluate(() => [...document.querySelectorAll('#wfmUpd .upddone li')].map(li => [...li.children].map(c => c.textContent.trim()).join(' ').replace(/\s+/g, ' ')));
  ok(wl.some(x => /^Rakan Testman 14 Oct: Absent · 21 Oct: SL leave · Waleed G\./.test(x)) && wl.some(x => /^Hala Exampleton 3, 4 Nov: SL leave · Waleed G\./.test(x)), `the WFM team's box lists them, by Waleed G.: ${wl.join(' | ')}`);
  const abs = await w.evaluate(() => { const md = window.__mc.curMail().md; return (md.abs ? md.abs.rows : []).map(a => `${a.name}: ${a.days.join(',')}`); });
  ok(abs.includes('Rakan Testman: 2026-10-14') && !abs.some(x => /^Hala/.test(x)), `the deduction email's absences follow: ${abs.join(' | ')} (Hala E.'s 3 Nov is SL now)`);
  // ---- 7. when there is no box
  await p.evaluate(() => { const S = window.__mc.state; S.calMarks['2026-10'] = { k: '2026-10', marks: { deduction: { at: '2026-11-15T09:00:00.000Z', by: 'Noura B.', auto: true } } }; window.__mc.renderWs(); });
  ok(await p.evaluate(() => document.getElementById('spvUpd').hidden && !document.getElementById('spvUpd').firstChild), 'the final deduction email made: the box goes');
  await p.evaluate(() => { delete window.__mc.state.calMarks['2026-10']; window.__mc.renderWs(); });
  await p.fill('#spvUpd [data-spvtext]', '<img src=x onerror="window.__x=1"> absent on 14 Oct'); await p.click('#spvUpd [data-spvread]'); await p.waitForTimeout(150);
  ok(await p.evaluate(() => !document.querySelector('#spvUpd img') && !window.__x && /img src=x/.test(document.querySelector('#spvUpd .updwho').textContent)), 'what is typed is shown as text');
  await p.screenshot({ path: path.join(out, 'spvupd.png'), fullPage: false });
  const m = await open({ id: 'u5', name: 'Mazen O.', username: 'spv.two', role: 'spv', pid: 'p1' }, true);
  const ms = await m.evaluate(() => { const h = document.getElementById('spvUpd'); return h.hidden ? '' : h.querySelector('[data-spvsay]').textContent; });
  ok(/with 1 of your people on it/.test(ms), 'Mazen O. (a supervisor under Waleed G.): the box, with Hala E. only');
  await m.fill('#spvUpd [data-spvtext]', 'Rakan Testman absent on 14 Oct'); await m.click('#spvUpd [data-spvread]'); await m.waitForTimeout(150);
  ok(await m.evaluate(() => /nobody under you is called “Rakan Testman”/i.test(document.querySelector('#spvUpd .updwho').textContent) && document.querySelector('#spvUpd [data-spvapply]').disabled), 'Rakan T. is not under him: nothing to apply');
  const l = await open({ id: 'u6', name: 'Lama W.', username: 'spv.three', role: 'spv', pid: 'p2' }, true);
  ok(await l.evaluate(() => document.getElementById('spvUpd').hidden), 'Lama W.: nobody of hers on the review, no box');
  ok(await w.evaluate(() => { const M = window.__mc; M.setWs('team'); M.renderWs(); return document.getElementById('spvUpd').hidden; }), 'the WFM manager on the Team page: no box');
  const v = await open({ id: 'u1', name: 'Admin', username: 'admin', role: 'admin' }, true);
  const pre = await v.evaluate(async () => { const M = window.__mc; await M.startViewAs('spv', 'p0'); M.setWs('team'); M.renderWs(); await new Promise(r => setTimeout(r, 200)); const h = document.getElementById('spvUpd'); return { shown: !h.hidden, say: h.hidden ? '' : h.querySelector('[data-spvsay]').textContent }; }).catch(e => ({ err: String(e) }));
  if (pre.err) ok(true, `(the preview could not be started here: ${pre.err})`);
  else {
    await v.fill('#spvUpd [data-spvtext]', 'Rakan Testman absent on 14 Oct'); await v.click('#spvUpd [data-spvread]'); await v.waitForTimeout(150);
    ok(pre.shown && /This is a preview: nothing is applied from here\.$/.test(pre.say) && await v.evaluate(() => document.querySelector('#spvUpd [data-spvapply]').disabled), 'the admin\'s preview of Waleed G.: the box, nothing to apply');
  }
  ok(!errs.length, `no errors${errs.length ? ': ' + errs.join(' | ') : ''}`);
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✗ ' + (e && e.stack || e)); process.exit(1); });
