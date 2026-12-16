// The KPIs file (every role's scorecard written out, test/kpidefs_fix.js: no people in it) read, lined up with the scorecards and put
// in; and a KPI that ranks the month's figure never takes the person's own value. Node only.
const assert = require('node:assert/strict');
const path = require('node:path'), js = p => path.join(__dirname, '..', 'js', p);
const Core = require(js('core.js')), Kpi = require(js('kpi.js')), Writer2 = require(js('writer2.js')), { defsRows } = require('./kpidefs_fix.js');
let n = 0, failed = 0; const tests = [];
const ok = (name, fn) => tests.push([name, fn]);
const T0 = () => Kpi.DEFAULTS().teams, sheet = rows => [{ name: 'Sheet1', rows }];

ok('every built-in scorecard written out reads back as it is: no change, nothing unused, nothing left out', () => {
  const D = Kpi.readDefs(sheet(defsRows(T0(), { shift: ['SM'], mark: ['CC', 'CT'] })));
  assert.equal(D.cards.length, Object.keys(T0()).length);
  const P = Kpi.defPlan(T0(), D, { virgin: 1000 });
  assert.deepEqual(P.cards.flatMap(c => c.changes.map(x => `${c.key} ${x.kind} ${x.name}`)), []);
  assert.deepEqual([P.unmatched, P.notIn], [[], []]);
  const sm = D.cards.find(c => /social/i.test(c.title)), cc = D.cards.find(c => c.title === 'Member Care Champion');
  assert.deepEqual([sm.base, sm.kpis.length, sm.kpis[0].weight, cc.kpis[0].name], [1000, 6, 0.2, 'DRC-CSAT'], 'a block without the Scope column, and one with a stray mark for KPI');
});

ok('the band texts: a range, "and above", a 1-5 score, NIL and n/a, minutes and seconds, "less than", a strict "<" of whole numbers', () => {
  const pct = { unit: 'pct', dir: 'high' }, csat = { id: 'csat', unit: 'pct', dir: 'high' }, sec = { unit: 'sec', dir: 'low' }, min = { unit: 'min', dir: 'low' }, num = { unit: 'num', dir: 'high' };
  assert.deepEqual(['85% and above', '84.99% - 80%', '80% - 84 %', '> = 74%', 'NIL', 'N/A', '-', '', 0.95].map(t => Kpi.defBand(pct, t)), [0.85, 0.8, 0.8, 0.74, null, null, null, null, 0.95]);
  assert.deepEqual(['4.25 -5', '4-4.24', '3-3.9', 'n/a', '4.5 -5'].map(t => Kpi.defBand(csat, t)), [0.85, 0.8, 0.6, null, 0.9]);
  assert.deepEqual(['< = 150', '151 - 160', '< 180', '181 till 239 ', '< = 30 Min', '30:01 till 34:59 M', '2:30'].map(t => Kpi.defBand(sec, t)), [150, 160, 179, 239, 1800, 2099, 150]);
  assert.deepEqual(['0-9', '10--14', 'less than 5', '5 to 10', '>=30'].map(t => Kpi.defBand(min, t)), [9, 14, 4, 10, 30]);
  assert.deepEqual(['>= 120-100', '99-90'].map(t => Kpi.defBand(num, t)), [100, 90]);
  assert.equal(Kpi.defBand(pct, 'see the note'), undefined, 'no number: not read');
  assert.deepEqual([Kpi.defTarget(pct, '>= 85%'), Kpi.defTarget(pct, '85/60'), Kpi.defTarget(pct, '95%-0'), Kpi.defTarget(sec, '< = 150 Sec'), Kpi.defTarget(pct, 0.98)], [0.85, null, null, 150, 0.98]);
});

ok('the differences: a weight, bands that keep to their target, bands that do not, a lower and a higher base, a KPI not on the card, a block with no card', () => {
  const tweak = (key, card, b) => {
    if (key === 'SM') { b.kpis[0].weight = 0.25; b.kpis[1].weight = 0.05; }
    if (key === 'CC') b.kpis[0].bands = ['4.5 -5', '4-4.4', '3-3.9', 'n/a', '<3'];                      // its target stays >= 85%
    if (key === 'TS') { b.base = 1200; const cr = b.kpis.find(k => k.name === 'Contact Rate'); cr.target = '>=105'; cr.bands = ['>= 105', '104-95', '94-85', '84-75', '< 75']; }
    if (key === 'DE') b.base = 1000;
    if (key === 'WF') { const r = b.kpis.find(k => /resources/i.test(k.name)); r.name = 'Floor Help Desk'; b.kpis.find(k => /^adherence/i.test(k.name)).under = [0.95, 0.9, 0.85, '-', 0.8]; }
    if (key === 'QA') b.title = 'Night Shift Champion';
    if (key === 'WF-MGR') b.kpis = null;                                                                // not in the file
  };
  const D = Kpi.readDefs(sheet(defsRows(T0(), { tweak }))), P = Kpi.defPlan(T0(), D, { virgin: 1000 });
  const got = P.cards.flatMap(c => c.changes.map(x => [c.key, x.kind, x.name, x.tick]));
  assert.deepEqual(got, [
    ['CC', 'bands', 'DRC-CSAT', false],
    ['SM', 'weight', 'Quality Observations', true], ['SM', 'weight', 'Empowerment Utilization', true],
    ['WF', 'add', 'Floor Help Desk', false], ['WF', 'remove', 'Resources Adherence', false],
    ['TS', 'bands', 'Contact Rate', true], ['TS', 'base', 'Incentive base', true],
    ['DE', 'base', 'Incentive base', false]]);
  const cc = P.cards.find(c => c.key === 'CC').changes[0], de = P.cards.find(c => c.key === 'DE').changes[0];
  assert.equal(cc.note, "the file's own target is 85%, but its ranking 5 starts at 90%");
  assert.deepEqual([cc.old, cc.now], [[0.85, 0.8, 0.6, null], [0.9, 0.8, 0.6, null]]);
  assert.deepEqual([de.old, de.now, de.note], [1600, 1000, 'lowers the base']);
  assert.deepEqual(P.unmatched, ['Night Shift Champion']);
  assert.deepEqual(P.notIn.sort(), ['QA', 'WF-MGR']);
});

ok('put in: only the changes picked; a base of one number stays one, a base per brand changes its Virgin one, a card on the brands\' bases takes it for Virgin only', () => {
  const tweak = (key, card, b) => { if (key === 'SM') { b.kpis[0].weight = 0.25; b.kpis[1].weight = 0.05; } if (key === 'TS') b.base = 1200; if (key === 'OP') b.base = 1700; if (key === 'CC') b.base = 1100; if (key === 'DE') b.base = 1000; };
  const teams = T0(), D = Kpi.readDefs(sheet(defsRows(T0(), { tweak }))), P = Kpi.defPlan(teams, D, { virgin: 1000 }), all = P.cards.flatMap(c => c.changes);
  const pick = new Set(all.filter(x => x.key !== 'DE').map(x => x.id));
  assert.equal(Kpi.defApply(teams, P, pick, { virgin: 1000 }), 5);
  assert.deepEqual(teams.SM.kpis.slice(0, 2).map(k => k.weight), [0.25, 0.05]);
  assert.deepEqual([teams.TS.pay, teams.OP.pay, teams.CC.pay, teams.DE.pay], [1200, { Virgin: 1700, Friendi: 1000, 'Friendi Pay': 1000 }, { Virgin: 1100 }, 1600]);
  assert.deepEqual(Kpi.validate({ teams }), [], 'the weights still add up to 100%');
  const t2 = T0(); assert.equal(Kpi.defApply(t2, P, new Set(), { virgin: 1000 }), 0); assert.deepEqual(t2, T0(), 'nothing picked, nothing changes');
});

ok('a KPI not on the card goes in typed per person, its unit and direction from its bands; one taken off goes', () => {
  const tweak = (key, card, b) => { if (key === 'WF') b.kpis.find(k => /resources/i.test(k.name)).name = 'Floor Help Desk'; };
  const teams = T0(), P = Kpi.defPlan(teams, Kpi.readDefs(sheet(defsRows(T0(), { tweak }))), { virgin: 1000 });
  Kpi.defApply(teams, P, new Set(P.cards.flatMap(c => c.changes).map(x => x.id)), { virgin: 1000 });
  const k = teams.WF.kpis.find(q => q.name === 'Floor Help Desk');
  assert.deepEqual([k.src, k.unit, k.dir, k.weight, k.bands], ['file', 'pct', 'high', 0.25, [0.95, 0.9, 0.85, 0.8]]);
  assert.ok(!teams.WF.kpis.some(q => q.id === 'radh'));
});

ok('read from a real workbook (the titles in merged cells, numbers as numbers, an empty column first)', async () => {
  const S = new Writer2.Styles(), W = new Writer2.Sheet('KPIs'), rows = defsRows(T0(), { shift: ['CC'] });
  rows.forEach((r, i) => r.forEach((v, j) => { if (v != null) W.set(i + 1, j + 2, v); }));
  rows.forEach((r, i) => { if (r.length === 1 && r[0]) W.merge(i + 1, 2, i + 1, 10); });
  const back = await Core.readXlsx(await Writer2.pack([W], S, {}, {}));
  const P = Kpi.defPlan(T0(), Kpi.readDefs(back), { virgin: 1000 });
  assert.equal(P.cards.length, Object.keys(T0()).length);
  assert.deepEqual(P.cards.flatMap(c => c.changes), []);
});

ok('a KPI that ranks the month\'s figure takes it, or a value typed for the person, and never their own value', () => {
  const op = T0().OP, vals = { team: 0.9, aht: 133, file: { sl: 0.86, qow: 0.99, ssmc: 0.95 } };
  const a = Kpi.score(op, vals, { sched: 20, attended: 15 }, 1600);
  assert.deepEqual(a.rows.map(x => [x.k.id, x.v]), [['tperf', 0.9], ['sl', null], ['aht', null], ['qow', 0.99], ['ssmc', 0.95]], 'no own AHT, no KPI file column');
  assert.deepEqual(a.missing, ['Service Level', 'AHT']);
  const b = Kpi.score(op, { ...vals, over: { sl: 0.8612, aht: 152.5 }, from: { sl: 'fig', aht: 'fig' } }, { sched: 20, attended: 15 }, 1600);
  assert.deepEqual([b.rows[2].v, b.rows[2].r, b.finalPct, Math.round(b.earned * 100) / 100], [152.5, 4, 0.98, 1176], 'an all-brands AHT of 152.5 s ranks 4: 98%, 1176 SR on 15 of 20 days (made-up)');
  const c = Kpi.score(op, { ...vals, over: { aht: 140 }, from: { aht: 'hand' } }, null, 1600);
  assert.deepEqual([c.rows[2].v, c.rows[2].s], [140, 'hand'], 'typed for the person wins');
  const cc = Kpi.score(T0().CC, { aht: 133, file: {} }, null, 1000);
  assert.equal(cc.rows.find(x => x.k.id === 'aht').v, 133, 'the Champions\' AHT is their own (not a month\'s figure)');
});

(async () => {
  for (const [name, fn] of tests) {
    n++;
    try { await fn(); console.log('ok ' + name); } catch (e) { failed++; console.log('NOT OK ' + name + '\n  ' + (e && e.message ? e.message.split('\n').slice(0, 12).join('\n  ') : e)); }
  }
  console.log(failed ? `${failed} of ${n} checks failed` : `${n} checks passed`);
  process.exit(failed ? 1 : 0);
})();
