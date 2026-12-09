// The month's figures worked out from the month's uploads (made-up people, test/fixture.js; exports, test/exports.cjs; a made-up Daily
// run history and a made-up quality sheet; November 2026), so nobody types them: a leader's AHT and Service Level from the Daily run
// (each brand's average of its days; AHT of Virgin and FRiENDi), a WF specialist's Resources Adherence from the CC agents' Genesys
// adherence, the Digital manager's Utilization from the SM team's; the Month figures box shows each in grey with where it came from;
// a number typed there wins; the quality sheet's Month figures table gives Floor QoS (by brand for a Quality specialist), the Complaints
// and the Digital resolution times. DRC-CSAT with the month's CSAT file in: a Champion's own; a FRiENDi Champion it does not have is
// N/A (not counted yet); a Virgin one takes the month's typed score; a floor card the typed score, else the file's overall.
// Usage: node test/figauto.cjs page.html outDir
const { chromium } = require('playwright');
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const Writer2 = require(path.join(__dirname, '..', 'js', 'writer2.js'));
require(path.join(__dirname, 'fixture.js'));
const [page0, out = path.join(__dirname, 'out-figauto')] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const fixture = fs.readFileSync(path.join(__dirname, 'fixture.js'), 'utf8');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
const near = (a, b) => typeof a === 'number' && typeof b === 'number' && Math.abs(a - b) < 1e-9;
(async () => {
  // the made-up exports have the roster's first 40 agents (Virgin Champions): some of them are made FRiENDi Champions and SM agents here
  const F = globalThis.__FIX__, vcc = F.roster.filter(p => p.team !== 'OP').slice(0, 40);
  const L = vcc[5], W = vcc[9], D = vcc[10], Q1 = vcc[11], S = vcc[12], own = vcc[13], vNo = vcc[14], fOwn = vcc[24], fNo = vcc[25];
  const dir = path.join(out, 'exports-11-figauto'); execFileSync(process.execPath, [path.join(__dirname, 'exports.cjs'), dir, '11']);
  const files = fs.readdirSync(dir).filter(f => /\.csv$/i.test(f) && !/^Book1/.test(f)).map(f => path.join(dir, f));
  // the quality sheet's Month figures table (made-up figures)
  const XS = new Writer2.Styles(), XW = new Writer2.Sheet('Month figures');
  [['Month figures - November 2026'], [], ['Figure', 'Virgin', 'FRiENDi', 'FRiENDi Pay', 'All brands'], ['Floor Quality of Service / Empowerment (%)', '94%', '90%', null, null],
    ['Complaints Resolution Time (%)', null, null, null, '87%'], ['Digital Team Resolution Time (minutes)', null, null, null, 25]].forEach((r, i) => r.forEach((v, j) => { if (v != null) XW.set(i + 1, j + 1, v); }));
  const qfile = path.join(out, 'Month figures - November 2026.xlsx'); fs.writeFileSync(qfile, Buffer.from(await Writer2.pack([XW], XS, {}, {})));
  // the Daily run's history for November (made-up days): Virgin SL 79/83/88% and AHT 150/160/170 s, FRiENDi 91/86% and 138/146 s, FRiENDi Pay 92%
  const day = (d, sl, aht) => ({ date: `2026-11-0${d}`, presented: 1000, handled: 950, sl, aht, asa: 20, abandoned: 50 });
  const H = { virgin: { voice: { daily: [day(1, 0.79, 150), day(2, 0.83, 160), day(3, 0.88, 170)], monthly: [{ date: '2026-10-01', sl: 0.5, aht: 999 }] } },
    friendi: { voice: { daily: [day(1, 0.91, 138), day(2, 0.86, 146)] } }, fpay: { voice: { daily: [day(1, 0.92, 175)] } } };
  const b = await chromium.launch(), errs = [];
  const p = await (await b.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  await p.clock.setFixedTime(new Date('2026-12-09T10:00:00'));
  const U = { id: 'u9', name: 'Amal A.', username: 'amal.a', role: 'admin' };
  const map = { [L.name]: { team: 'OP' }, [W.name]: { team: 'WF' }, [D.name]: { team: 'OP', card: 'OP-DIG' }, [Q1.name]: { team: 'QA' }, [S.name]: { team: 'CT', card: 'CT-SPV' },
    ...Object.fromEntries([24, 25, 26, 27].map(i => [vcc[i].name, { brand: 'Friendi' }])), ...Object.fromEntries([20, 21, 22].map(i => [vcc[i].name, { team: 'SM' }])) };
  await p.addInitScript(([fx, u, mp, h]) => { eval(fx); try { localStorage.setItem('mc-today-toast:' + u.id, new Date().toISOString().slice(0, 10)); localStorage.setItem('mc.history.v1', JSON.stringify(h)); } catch (e) { /* none */ } window.__NOLOCK__ = true;
    window.__ROSTER__ = window.__FIX__.roster.map(q => (mp[q.name] ? { ...q, ...mp[q.name] } : q)); window.__mcUser = u; }, [fixture, U, map, H]);
  await p.goto('file://' + path.resolve(page0)); await p.waitForFunction(() => window.__mc && window.__mc.state.rosterReady);
  const ev = (fn, a) => p.evaluate(fn, a);
  await ev(() => { const S0 = window.__mc.state, Fx = window.__FIX__; S0.history = Object.fromEntries(Object.entries(Fx.history).filter(([k]) => k < '2026-11')); S0.finals = {}; S0.histVer++; S0.finVer++; window.__mc.setWs('build'); window.__mc.setStep('import'); });
  await p.setInputFiles('#picker', files);
  await p.waitForFunction(() => { const S0 = window.__mc.state; return S0.ctx && !S0.pending.length && S0.y === 2026 && S0.m === 11 && S0.kpi.size > 0; }, null, { timeout: 60000 });
  const id = n => ev(x => window.__mc.state.roster.find(q => q.name === x)._id, n);
  const [Lid, Wid, Did, Q1id, Sid, ownId, vNoId, fOwnId, fNoId] = await Promise.all([L, W, D, Q1, S, own, vNo, fOwn, fNo].map(x => id(x.name)));
  const row = (pid, kid) => ev(([x, k]) => { const K = window.__mc.state.kpi.get(x), r = K && K.res.rows.find(z => z.k.id === k); return r ? { v: r.v, r: r.r, s: r.s || '', na: !!r.na, card: K.card.title } : null; }, [pid, kid]);

  // the Daily run: a leader's AHT and Service Level
  const la = await row(Lid, 'aht'), ls = await row(Lid, 'sl');
  ok(la && near(la.v, (160 + 142) / 2) && la.s === 'fig' && la.r === 4, `${L.name}: AHT from the Daily run, Virgin's and FRiENDi's averages of their days, 151 s (rank 4) · ${JSON.stringify(la)}`);
  ok(ls && near(ls.v, ((0.79 + 0.83 + 0.88) / 3 + (0.91 + 0.86) / 2 + 0.92) / 3) && ls.s === 'fig', `Service Level: the three brands' averages of their days · ${JSON.stringify(ls)}`);
  // Genesys: Resources Adherence (the CC agents of each brand), the Digital manager's Utilization (the SM team)
  const want = await ev(() => { const S0 = window.__mc.state, k = '2026-11', avg = L0 => L0.reduce((a, v) => a + v, 0) / L0.length;
    const cc = b0 => S0.model.filter(m => m.shown && typeof m.avg === 'number' && window.__mc.state.kpi.get(m.p._id) && window.__mc.state.kpi.get(m.p._id).ck === 'CC' && m.p.brand === b0).map(m => m.avg);
    const by = ['Virgin', 'Friendi', 'Friendi Pay'].map(cc).filter(x => x.length).map(avg), sm = S0.model.filter(m => m.shown && typeof m.avg === 'number' && S0.kpi.get(m.p._id) && S0.kpi.get(m.p._id).ck === 'SM').map(m => m.avg);
    return { radh: avg(by), util: avg(sm), n: by.length };
  });
  const wr = await row(Wid, 'radh'), du = await row(Did, 'util');
  ok(wr && near(wr.v, want.radh) && wr.s === 'fig' && want.n >= 2, `${W.name} (WF): Resources Adherence, the average of each brand's CC agents' adherence (${want.n} brands) · ${JSON.stringify(wr)} / ${want.radh}`);
  ok(du && near(du.v, want.util) && du.s === 'fig', `${D.name} (Digital manager): Utilization, the SM team's average adherence · ${JSON.stringify(du)} / ${want.util}`);
  // the Month figures box: in grey, with where from
  await ev(() => { window.__mc.setStep('review'); window.__mc.setTab('kpi'); }); await p.waitForTimeout(400);
  const box = await ev(() => { const a = document.querySelector('[data-kfig="aht|Virgin"]'), r = document.querySelector('[data-kfig="radh|Virgin"]'), c = document.querySelector('[data-kfig="cresp|all"]');
    return { a: [a.value, a.placeholder, a.classList.contains('figauto'), a.title], r: [r.placeholder, r.title], c: [c.placeholder, c.classList.contains('figauto')] }; });
  ok(box.a[0] === '' && box.a[1] === '160' && box.a[2] && /Daily run/.test(box.a[3]), `the box: Virgin's AHT 160 in grey, "${box.a[3]}"`);
  ok(/Genesys/.test(box.r[1]) && /%$/.test(box.r[0]), `Resources Adherence for Virgin ${box.r[0]}: "${box.r[1]}"`);
  ok(box.c[0] === '–' && !box.c[1], 'the Complaints resolution time: none found yet');
  await p.screenshot({ path: path.join(out, 'figauto-box.png') });
  // a number typed wins over the worked-out one
  await p.fill('[data-kfig="aht|Virgin"]', '150'); await p.press('[data-kfig="aht|Virgin"]', 'Tab'); await p.waitForTimeout(400);
  const lt = await row(Lid, 'aht');
  ok(lt && near(lt.v, (150 + 142) / 2) && lt.r === 5, `typed Virgin AHT 150 wins, FRiENDi's stays worked out: 146 s, rank 5 · ${JSON.stringify(lt)}`);

  // the quality sheet's Month figures table, dropped on the Quality page
  await ev(() => { window.__mc.setWs('quality'); }); await p.waitForTimeout(300);
  await p.setInputFiles('#qPicker', qfile);
  await p.waitForFunction(() => { const Q = window.__mc.state.quality['2026-11']; return Q && Q.figs; }, null, { timeout: 15000 });
  await p.waitForTimeout(300);
  const qline = await ev(() => ((document.querySelector('[data-qfigs]') || {}).textContent || '').replace(/\s+/g, ' ').trim());
  ok(/^Month figures from Month figures - November 2026\.xlsx: Floor QoS \/ Empowerment: Virgin 94(\.0)?%, FRiENDi 90(\.0)?%; Complaints Resolution Time: all brands 87(\.0)?%; Digital Team Resolution Time: all brands 25:00\.$/.test(qline), `the Quality page says what it read: "${qline}"`);
  const qf = await row(Q1id, 'fqos'), sc = await row(Sid, 'cresp'), dr = await row(Did, 'dres');
  ok(qf && near(qf.v, 0.94) && qf.s === 'fig' && near(sc && sc.v, 0.87) && near(dr && dr.v, 1500), `the quality sheet: ${Q1.name} (Quality, Virgin) Floor QoS 94%, the Complaint SPV's resolution time 87%, the Digital manager's 25 minutes · ${JSON.stringify([qf, sc, dr])}`);

  // DRC-CSAT with the month's CSAT file in (made-up scores)
  await ev(([a, f]) => { const M = window.__mc, S0 = M.state, Q = S0.quality['2026-11']; Object.assign(Q, { csatSrc: { file: 'CSAT Results - November.xlsx', n: 2 }, csatRows: { [a]: { n: 'own', v: 0.9, c: 10 }, [f]: { n: 'urdu', v: 0.8, c: 5 } }, csatLeft: [] }); S0.qualityVer++; M.refresh(); }, [ownId, fOwnId]);
  await p.waitForTimeout(300);
  const c1 = await Promise.all([ownId, fOwnId, fNoId, vNoId, Sid].map(x => row(x, 'csat')));
  ok(near(c1[0].v, 0.9) && near(c1[1].v, 0.8), `their own CSAT: a Virgin Champion 90%, a FRiENDi Champion with Virgin's Urdu calls 80% · ${JSON.stringify(c1.slice(0, 2))}`);
  ok(c1[2].na && c1[2].v == null, `a FRiENDi Champion the file does not have: N/A, not counted yet · ${JSON.stringify(c1[2])}`);
  ok(c1[3].v == null && !c1[3].na, `a Virgin Champion the file does not have, no score typed: no value · ${JSON.stringify(c1[3])}`);
  ok(near(c1[4].v, (0.9 * 10 + 0.8 * 5) / 15), `a floor card (the Complaint SPV): the file's overall, weighted by responses · ${JSON.stringify(c1[4])}`);
  await ev(() => { const M = window.__mc, S0 = M.state; S0.quality['2026-11'].csat = 0.85; S0.qualityVer++; M.refresh(); }); await p.waitForTimeout(300);
  const c2 = await Promise.all([vNoId, fNoId, Sid].map(x => row(x, 'csat')));
  ok(near(c2[0].v, 0.85) && c2[1].na && near(c2[2].v, 0.85), `the month's score typed: the Virgin Champion and the floor card take it, the FRiENDi Champion stays N/A · ${JSON.stringify(c2)}`);
  ok(!errs.length, errs.length ? 'page errors: ' + errs.join(' | ') : 'no page errors');
  await b.close();
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
