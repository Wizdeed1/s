// The month's figures written in a sheet (Kpi.readFigs): a table with a column per brand (the quality sheet's Month figures), and the
// incentive workbook's brand table (the brand in the label, the value last). Made-up figures only. Node only.
const assert = require('node:assert/strict');
const path = require('node:path'), js = p => path.join(__dirname, '..', 'js', p);
const Core = require(js('core.js')), Kpi = require(js('kpi.js')), Writer2 = require(js('writer2.js'));
let n = 0, failed = 0; const tests = [];
const ok = (name, fn) => tests.push([name, fn]);
const one = rows => [{ name: 'Month figures', rows }];

ok('a table with a column per brand: Floor QoS per brand, the floor DRC-CSAT, the resolution times (minutes, or a time)', () => {
  const F = Kpi.readFigs(one([
    ['Month figures - November 2026'], ['The figures of the whole floor'],
    ['Figure', 'Virgin', 'FRiENDi', 'FRiENDi Pay', 'All brands'],
    ['Floor Quality of Service / Empowerment (%)', '94.2%', 90.5, '', ''],
    ['DRC-CSAT of the floor (%), when not the CSAT file\'s overall', '', '', '', '86%'],
    ['Complaints Resolution Time (%)', '', '', '', 0.87],
    ['Digital Team Resolution Time (minutes)', '', '', '', 25],
    ['Something else entirely', 12, 13, '', ''],
  ]));
  assert.deepEqual(F.figs, { fqos: { Virgin: 0.942, Friendi: 0.905 }, csat: { all: 0.86 }, cresp: { all: 0.87 }, dres: { all: 1500 } });
  assert.equal(F.n, 5);
  assert.deepEqual(Kpi.readFigs(one([['Figure', 'Virgin', 'FRiENDi'], ['Digital Team Resolution Time', '', ''], ['Digital Team Resolution Time', '24:30', '']])).figs, { dres: { Virgin: 1470 } }, 'a time typed as mm:ss');
});

ok('the workbook\'s brand table: the brand in the label, the target before the value, averages and team rows left out', () => {
  const t = s => (+s.split(':')[0] * 60 + +s.split(':')[1]) / 86400;   // an Excel time of m:ss
  const F = Kpi.readFigs(one([
    ['ID', 'Name', 'Team', 'Final %'], [9000000001, 'Lina A.', 'CC', 0.9],
    [null, 'KPI', 'Target'],
    [null, 'Virgin Quality of service / Empowerment', 0.95, 0.912],
    [null, 'FRiENDi Quality of service / Empowerment', 0.95, 0.934],
    [null, 'Virgin & FRiENDi', null, 0.923],
    [null, ' Virgin Floor Empowerment', 0.95, 0.97],
    [null, ' Resolution', 2 / 24, 31 / 1440],   // h:mm times: 2:00 and 0:31
    [null, ' Virgin AHT', 150, t('2:41')], [null, 'FRiENDi AHT', 150, t('2:19')],
    [null, 'Virgin SLA', '80%/30sec', 0.81], [null, 'FRiNDi SLA', '80%/30sec', 0.86], [null, 'Fpay SLA', '80%/30sec', 0.9], [null, 'All brands', '80%/30sec', 0.852],
    [null, 'Virgin FCR', '4-5', 0.84], [null, 'FCR', '4-5', 0.84],
    [null, ' Virgin CC Adherance', 1, 0.95], [null, 'SM Utilization', 1, 0.98], [null, 'SM Performance', 1, 0.9], [null, 'Complaints resolution Time', 0.85, 0.88],
  ]));
  assert.deepEqual(F.figs, { fqos: { Virgin: 0.912, Friendi: 0.934 }, dres: { all: 31 * 60 }, aht: { Virgin: 161, Friendi: 139 }, sl: { Virgin: 0.81, Friendi: 0.86, 'Friendi Pay': 0.9 },
    csat: { Virgin: 0.84, all: 0.84 }, radh: { Virgin: 0.95 }, util: { all: 0.98 }, cresp: { all: 0.88 } });
});

ok('never a person\'s row: an EVAL sheet with "FCR" in a critical error, a name, scores', () => {
  assert.equal(Kpi.readFigs(one([
    ['National ID', 'Agent Name', 'Call QA', 'Ticket QA / Empowerment Utilization', 'Call Reason & FCR Accuracy', 'Final Score', 'Critical Error', 'Number of Critical Errors'],
    ['9000000001', 'Lina A.', 0.95, 0.9, 1, 0.95, 'Wrong FCR tagging', 1], ['9000000002', 'Omar B.', 0.97, 1, 1, 0.99, '', null],
  ])), null);
});

ok('read from a real workbook as the quality team fills it (numbers, percentages typed as text)', async () => {
  const S = new Writer2.Styles(), W = new Writer2.Sheet('Month figures');
  [['Month figures - November 2026'], [], ['Figure', 'Virgin', 'FRiENDi', 'FRiENDi Pay', 'All brands'], ['Floor Quality of Service / Empowerment (%)', '93', '0.91', null, null], ['Complaints Resolution Time (%)', null, null, null, '88%']]
    .forEach((r, i) => r.forEach((v, j) => { if (v != null) W.set(i + 1, j + 1, v); }));
  const F = Kpi.readFigs(await Core.readXlsx(await Writer2.pack([W], S, {}, {})));
  assert.deepEqual(F.figs, { fqos: { Virgin: 0.93, Friendi: 0.91 }, cresp: { all: 0.88 } });
});

(async () => {
  for (const [name, fn] of tests) {
    n++;
    try { await fn(); console.log('ok ' + name); } catch (e) { failed++; console.log('NOT OK ' + name + '\n  ' + (e && e.message ? e.message.split('\n').slice(0, 14).join('\n  ') : e)); }
  }
  console.log(failed ? `${failed} of ${n} checks failed` : `${n} checks passed`);
  process.exit(failed ? 1 : 0);
})();
