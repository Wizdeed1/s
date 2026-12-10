// The asks of 7 December 2026, on a made-up November 2026 (made-up people, test/fixture.js; exports, test/exports.cjs):
// 1. Genesys marks someone who left "(Inactive)": the name is the same person (their exports join the roster), two rows of one
//    person join, Resolve offers "has left" (one change marks them Inactive), and People keeps the ones in no export under Resigned.
// 2. A fingerprint report (Name, No., Date/Time, Location ID): a scheduled day with a punch is attended even with no Genesys sign-on,
//    late from the first punch against the shift's start; a name the roster does not have is said on the attendance card.
// 3. Resolve: a name on the exports that is not one of ours is deleted (kept in the shared data, in a Deleted list) and restored.
// 4. Quality: the Final EVAL and the CSAT results dropped at once; each agent's own DRC-CSAT counts for them, a name left over is
//    chosen by hand, and a newer EVAL keeps the DRC-CSAT.
// 5. Results: the agents' table scrolls inside its box, the tiles count what the filters show, a department across the brands.
// 6. The person drawer's incentive target and earned SR are whole SR.
// Usage: node test/csatpunch.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const Writer2 = require('../js/writer2.js');
const { evalBook } = require('./evalbook.cjs');
const [page0, out = path.join(__dirname, 'out-csatpunch')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
require('./fixture.js');
const F = globalThis.__FIX__;
/** a workbook from rows: [{ name, rows: [[cells]] }] (cells at A1; a null leaves a cell empty) */
async function book(sheets) {
  const S = new Writer2.Styles(), L = sheets.map(({ name, rows }) => { const sh = new Writer2.Sheet(name); rows.forEach((r, i) => r.forEach((v, j) => { if (v != null) sh.set(i + 1, j + 1, v); })); return sh; });
  return Buffer.from(await Writer2.pack(L, S));
}
(async () => {
  // ---- the made-up November exports, with three changes: X has left (every export says "X (Inactive)"), Y's first ten days of
  // adherence come on a second "(Inactive)" row, and P's sign-on of the 3rd is missing (the fingerprint report has P that day)
  const dir = path.join(out, 'exports-11-csatpunch'); execFileSync(process.execPath, [path.join(__dirname, 'exports.cjs'), dir, '11']);
  const agents = F.roster.filter(p => p.team !== 'OP').slice(0, 40), X = agents[5], Y = agents[6], P = agents[7];
  const files = fs.readdirSync(dir).filter(f => /\.csv$/i.test(f) && !/^Book1/.test(f)).map(f => path.join(dir, f));
  for (const f of files) {
    let lines = fs.readFileSync(f, 'utf8').split('\r\n');
    lines = lines.map(l => (l.startsWith(X.name + ',') ? X.name + ' (Inactive)' + l.slice(X.name.length) : l));
    if (/Monthly Adherence/.test(f)) {
      const i = lines.findIndex(l => l.startsWith(Y.name + ',')), cells = lines[i].split(',');
      lines.splice(i + 1, 0, [Y.name + ' (Inactive)', ...cells.slice(1, 11), ...cells.slice(11).map(() => '')].join(','));
      lines[i] = [Y.name, ...cells.slice(1, 11).map(() => ''), ...cells.slice(11)].join(',');
    }
    if (/Timeline/.test(f)) lines = lines.filter(l => !(l.startsWith(P.name + ',') && l.split(',')[1].startsWith('11/3/2026 ')));
    fs.writeFileSync(f, lines.join('\r\n'));
  }
  const punchPath = path.join(out, 'MCFPReport01112026_30112026.xlsx');
  fs.writeFileSync(punchPath, await book([{ name: 'MCFPReport01112026_30112026', rows: [['Name', 'No.', 'Date/Time', 'Location ID'],
    [P.name, '901', '11/3/2026 8:55:00 AM', '1'], [P.name, '901', '11/3/2026 5:10:00 PM', '2'], [P.name, '901', '11/4/2026 9:20:00 AM', '1'], [P.name, '901', '11/4/2026 5:00:00 PM', '2'],
    ['Kamal Z.', '902', '11/3/2026 9:00:00 AM', '1']] }]));
  // the quality team's files of November: the Final EVAL (test/evalbook.cjs) and the DRC's CSAT results
  const E = await evalBook(), evalPath = path.join(out, 'Final EVAL - November 2026.xlsx'); fs.writeFileSync(evalPath, Buffer.from(E.bytes));
  const evalNames = Object.keys(E.expect), A1 = F.roster.find(p => p.name === evalNames[0]), A2 = F.roster.find(p => p.name === evalNames[1]), A3 = F.roster.find(p => p.name === evalNames[2]);
  const csatPath = path.join(out, 'CSAT Results - November.xlsx');
  fs.writeFileSync(csatPath, await book([{ name: 'CSAT', rows: [[], [null, null, 'Question'], [null, null, 'How satisfied are you with the performance of our agent?'], [],
    [null, null, null, '#', 'Name', 'Count Of Response ', 'CSAT'], [null, null, null, 1, A1.name, 120, 0.913], [null, null, null, 2, A2.name, 40, 0.875], [null, null, null, 3, 'Kamal Z.', 3, 1]] }]));

  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-07T10:00:00'));
  const U = { id: 'u9', name: 'Amal A.', username: 'amal.a', role: 'admin' };
  await p.addInitScript(([fx, u]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); } catch (e) { /* none */ } window.__NOLOCK__ = true;
    // P, the fingerprint report's person is on the SM team: a punch judges the day only for the team whose late minutes come from the fingerprint
    // report; everyone else in the Genesys schedule is counted from their Genesys sign-on, punches or not
    const R = window.__FIX__.roster, sm = R.filter(q => q.team !== 'OP').slice(0, 40)[7].name;
    window.__ROSTER__ = R.map(q => (q.name === sm ? { ...q, team: 'SM' } : q)); window.__mcUser = u; }, [fixture, U]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  const ev = (fn, a) => p.evaluate(fn, a);
  await ev(() => {
    const S = window.__mc.state, mem = window.__mem = {}, subs = [];
    const snap = path => ({ docs: Object.keys(mem).filter(k => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).map(k => ({ id: k.slice(path.length + 1), data: () => mem[k] })) });
    const tell = id => subs.forEach(x => { if (id.startsWith(x.path + '/')) setTimeout(() => x.cb(snap(x.path)), 0); });
    S.db = { local: true, persistent: true, problems: () => [], doc: id => ({ id: id.split('/').pop(), path: id, set: async v => { mem[id] = JSON.parse(JSON.stringify(v)); tell(id); }, update: async v => { mem[id] = { ...(mem[id] || {}), ...v }; tell(id); }, delete: async () => { delete mem[id]; tell(id); }, get: async () => ({ exists: !!mem[id], data: () => mem[id] }) }),
      collection: path => ({ onSnapshot: cb => { subs.push({ path, cb }); setTimeout(() => cb(snap(path)), 0); return () => {}; }, get: async () => snap(path) }) };
    const F = window.__FIX__; S.history = Object.fromEntries(Object.entries(F.history).filter(([k]) => k < '2026-11')); S.finals = {}; S.histVer++; S.finVer++;
  });
  const pid = n => ev(nm => window.__mc.state.roster.find(x => x.name === nm)._id, n);
  const [Xid, Yid, Pid, A1id, A2id, A3id] = [await pid(X.name), await pid(Y.name), await pid(P.name), await pid(A1.name), await pid(A2.name), await pid(A3.name)];

  // ---- 1. November built: X is X, Y's two rows are one, and X has left
  await ev(() => { window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', files);
  await p.waitForFunction(() => { const S = window.__mc.state; return S.ctx && !S.pending.length && S.y === 2026 && S.m === 11; }, null, { timeout: 60000 });
  const c1 = await ev(([x, y, xn]) => { const S = window.__mc.state, m = S.byId.get(x), a = S.ctx.rawAdh.find(r => r.name === y); return { any: !!(m && m.any), left: S.ctx.left, ydays: a ? a.days.slice(0, 10).filter(v => v != null).length : -1, issues: S.issues.map(i => i.name).filter(n => /inactive/i.test(n)), xn }; }, [Xid, Y.name, X.name]);
  ok(c1.any && JSON.stringify(c1.left.slice().sort()) === JSON.stringify([X.name, Y.name].map(n => n.toLowerCase()).sort()) && !c1.issues.length, `"${X.name} (Inactive)" on every export is ${X.name}: matched, nobody "(Inactive)" left over as not on the roster; both names Genesys marks are known as having left (${c1.left.length})`);
  ok(c1.ydays >= 6, `${Y.name}'s first ten days, on a second "(Inactive)" row, join the rest of their adherence (${c1.ydays} work days)`);
  const scan = await ev(() => window.__mc.scan());
  ok(scan.some(f => f.id === 'left:' + Xid && f.g === 'sure' && /has left: Genesys marks them inactive/.test(f.title)) && scan.some(f => f.id === 'left:' + Yid), 'Resolve: a sure fix says each has left');
  await p.click('#rsvCard [data-rsvall]'); await p.waitForFunction(([x, y]) => [x, y].every(id => window.__mc.state.roster.find(q => q._id === id).status === 'Inactive'), [Xid, Yid]);
  ok(true, `Apply sure fixes: ${X.name} and ${Y.name} are Inactive on the roster`);
  // People: everyone but the resigned (Inactive and in no export); X left this month and stays with their month
  await ev(() => { window.__mc.setStep('people'); });
  await p.waitForSelector('#rseg [data-f="resigned"]');
  const segs = await ev(() => Object.fromEntries([...document.querySelectorAll('#rseg button')].map(x => [x.dataset.f, +x.querySelector('.cnt').textContent])));
  const expect = await ev(() => { const S = window.__mc.state, R = S.roster.filter(q => q.name), inS = q => { const m = S.byId.get(q._id); return !!(m && m.any); }; return { all: R.filter(q => !(q.status === 'Inactive' && !inS(q))).length, left: R.filter(q => q.status === 'Inactive' && inS(q)).length, res: R.filter(q => q.status === 'Inactive' && !inS(q)).length }; });
  ok(segs.resigned === expect.res && expect.res > 0 && segs.all === expect.all && segs.inactive === expect.left && expect.left === 2, `People: All ${segs.all}, Left this month ${segs.inactive} (${X.name}, ${Y.name}: still in the exports, their month kept), Resigned people ${segs.resigned} (Inactive and in no export)`);

  // ---- 2. the fingerprint report
  await ev(() => window.__mc.setStep('import'));
  await p.setInputFiles('#picker', [punchPath]);
  await p.waitForFunction(x => { const S = window.__mc.state, a = S.attRes && S.attRes.byPerson.get(x); return !S.pending.length && a && (a.srcs || []).includes('Fingerprint'); }, Pid, { timeout: 30000 });
  const a2 = await ev(x => { const a = window.__mc.state.attRes.byPerson.get(x); return { d3: a.days[2], d4: a.days[3], srcs: a.srcs }; }, Pid);
  ok(a2.d3 === 'Attend' && a2.d4 === 20, `${P.name}: the 3rd attended with no sign-on (punched 8:55), the 4th late 20 min (punched 9:20 for 9:00) · ${JSON.stringify(a2)}`);
  const card = await p.textContent('#attCard');
  ok(/fingerprint report: 5 punches of 2 people in November · 1 not on the roster/.test(card.replace(/\s+/g, ' ')), 'the attendance card names the fingerprint report and the name the roster does not have');

  // ---- 3. Resolve: Zaid Q. is not one of ours
  const zaid = '#rsvCard [data-rsvid="sys:zaid q."]';
  await p.waitForSelector(zaid);
  const lbl = await p.textContent(`${zaid} [data-rsvdo="2"]`);
  ok(/Delete: not one of ours/i.test(lbl), `the card of a name that matches nobody offers ${lbl.replace(/^\d/, '')}`);
  await p.click(`${zaid} [data-rsvdo="2"]`);
  await p.waitForFunction(() => !!window.__mem['config/notours']);
  const no = await ev(() => window.__mem['config/notours'].items.map(x => x.n));
  ok(JSON.stringify(no) === '["Zaid Q."]' && !(await p.$(zaid)), 'deleted: kept in the shared data (config/notours), its question gone');
  ok(!(await ev(() => window.__mc.state.issues.some(i => /zaid/i.test(i.name)))), 'and the checks no longer list it as not on the roster');
  await p.click('#rsvCard [data-rsvdel]');
  const dl = await p.textContent('#rsvCard .rsvdel');
  ok(/1 name deleted as not ours/.test(dl) && /Zaid Q\./.test(dl) && /deleted by Amal A\./.test(dl), 'the Deleted list shows it, who deleted it and when');
  await p.click('#rsvCard [data-rsvrestore]');
  await p.waitForSelector(zaid);
  ok(!(await ev(() => window.__mem['config/notours'])), 'Restore: asked about again, nothing deleted any more');

  // ---- 4. Quality: the Final EVAL and the CSAT results in one drop
  await ev(() => { window.__mc.state.qMonth = '2026-11'; window.__mc.setWs('quality'); });
  await p.setInputFiles('#qPicker', [evalPath, csatPath]);
  await p.waitForFunction(() => { const Q = window.__mc.state.quality['2026-11']; return !!(Q && Q.src && Q.csatSrc); }, null, { timeout: 30000 });
  const q4 = await ev(([a1, a2]) => { const Q = window.__mc.state.quality['2026-11'], C = window.__mc.csat(); return { src: Q.src, csrc: Q.csatSrc.file, r1: Q.csatRows[a1] && Q.csatRows[a1].v, r2: Q.csatRows[a2] && Q.csatRows[a2].v, left: (Q.csatLeft || []).map(x => x.n), own1: C.own('2026-11', a1) }; }, [A1id, A2id]);
  ok(q4.src === 'Final EVAL - November 2026.xlsx' && q4.csrc === 'CSAT Results - November.xlsx' && q4.r1 === 0.913 && q4.r2 === 0.875 && q4.own1 === 0.913 && JSON.stringify(q4.left) === '["Kamal Z."]',
    `one drop, both files: the EVAL, and each agent's own DRC-CSAT (91.3%, 87.5%), "Kamal Z." to choose · ${JSON.stringify(q4)}`);
  const step = (await p.textContent('#qs-csat')).replace(/\s+/g, ' ');
  ok(/2 agents with their own DRC-CSAT, 1 to choose · overall 90\.5% over 163 responses/.test(step) && /everyone the CSAT file does not have/.test(step), `the DRC-CSAT step: where it came from, the response-weighted overall, the typed score for everyone else ("${step.slice(0, 160)}")`);
  await ev(() => document.querySelectorAll('#qualityBody .flowstep.shut').forEach(st => st.classList.replace('shut', 'open')));
  await p.selectOption('#qualityBody [data-csatpick="0"]', A3id);
  await p.waitForFunction(x => { const Q = window.__mc.state.quality['2026-11']; return Q.csatRows[x] && !(Q.csatLeft || []).length; }, A3id);
  ok((await ev(x => window.__mc.csat().own('2026-11', x), A3id)) === 1, `"Kamal Z." chosen as ${A3.name}: their 100% counts`);
  await p.setInputFiles('#qPicker', [evalPath]);
  await p.waitForTimeout(800);
  ok((await ev(x => window.__mc.csat().own('2026-11', x), A1id)) === 0.913, 'a newer EVAL keeps the DRC-CSAT');

  // ---- 5. Results: the table scrolls, the tiles follow the filters, CC across the brands
  await ev(() => { const S = window.__mc.state; S.wsMonth = '2026-09'; window.__mc.setWs('results'); });
  await p.waitForSelector('#resultsBody .restab');
  const box = await ev(() => { const t = document.querySelector('#resultsBody .restab'); t.scrollTop = t.scrollHeight; return { ov: getComputedStyle(t).overflowY, top: t.scrollTop, h: t.clientHeight, sh: t.scrollHeight }; });
  ok(box.ov === 'auto' && box.sh > box.h && box.top > 0, `Every agent scrolls inside its box: the last names are reached (${box.top}px down of ${box.sh})`);
  const opts = await p.$$eval('#resultsBody [data-resunit] option', O => O.map(o => o.value));
  ok(opts.includes('dep:CC') && opts.includes('Virgin · CC'), 'the team filter offers CC · all brands');
  await p.selectOption('#resultsBody [data-resunit]', 'dep:CC'); await p.waitForTimeout(400);
  const t5 = await ev(() => { const n = [...document.querySelectorAll('#resultsBody .restab tbody tr')].length, units = [...new Set([...document.querySelectorAll('#resultsBody .restab tbody td:nth-child(3)')].map(x => x.textContent))]; return { n, units, tile: document.querySelector('#resultsBody .tile').textContent.replace(/\s+/g, ' ').trim() }; });
  ok(t5.units.every(u => / · CC$/.test(u)) && t5.units.length >= 2 && new RegExp(`^agents shown ?${t5.n} ?of \\d+ · CC · all brands$`).test(t5.tile), `CC · all brands: ${t5.units.join(', ')}; the tiles count ${t5.n} shown ("${t5.tile}")`);
  await ev(() => { window.__mc.state.wfmTab = 'agents'; window.__mc.setWs('wfm'); });
  ok((await p.$$eval('[data-agunit] option', O => O.map(o => o.value))).includes('dep:CC'), 'WFM team › Agents has the same filter');

  // ---- 6. the person drawer: whole SR
  await ev(() => { window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await ev(x => window.__mc.openPerson(x), A2id);
  await p.waitForSelector('.kpisum');
  const sr = await ev(() => [...document.querySelectorAll('.kpisum > div')].map(d => [d.querySelector('span').textContent, d.querySelector('b').textContent]).filter(([l]) => /SR/.test(l)));
  ok(sr.length === 2 && sr.every(([, v]) => /^(\d+|–)$/.test(v)), `the drawer's incentive target and earned SR are whole SR: ${sr.map(x => x.join(' ')).join(' · ')}`);
  await p.screenshot({ path: path.join(out, 'drawer.png') });
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
