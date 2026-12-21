// The attendance count's late sign-on, as the WFM team counts it on its attendance sheets (October 2026): the whole minutes (rounded)
// from the shift's scheduled start to the first sign-on in Genesys, every minute (no grace since 21 December 2026: the WFM team wants
// each employee's actual minutes; 2 minutes were forgiven before); an exception that opens the shift
// (Tardy - PC Loading, Tardy - PC Shortage, Excuse, Exceptions) takes its minutes off, an Excuse up to 180 a day; a mid-shift
// exception does not; 180 minutes or more late is Absent. The daily review keeps its own count (no grace, an exception day excused).
// Made-up agent, times and days. Usage: node test/lategrace.test.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const Core = require(path.join(__dirname, '..', 'js', 'core.js'));
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok', name); };
const T = (d, h, m, s = 0) => Date.UTC(2026, 9, d, h, m, s);
const A = 'Agent A.';
const seg = (code, d, h0, m0, h1, m1) => ({ name: A, code, s: T(d, h0, m0), e: T(d, h1, m1), full: false, mins: Math.round((T(d, h1, m1) - T(d, h0, m0)) / 60000) });
const sched = [
  seg('On Queue', 2, 16, 0, 20, 0), seg('Break', 2, 20, 0, 20, 15), seg('On Queue', 2, 20, 15, 23, 59),   // on time, 2 minutes late
  seg('On Queue', 3, 16, 0, 23, 59),                                                                    // 3 minutes late
  seg('Tardy - PC Loading ', 4, 14, 0, 14, 10), seg('On Queue', 4, 14, 10, 22, 0),                      // 17 late, 10 excused: 7
  seg('Tardy - PC Shortage ', 5, 16, 0, 16, 10), seg('On Queue', 5, 16, 10, 23, 59),                    // 7 late, 10 excused: on time
  seg('Excuse', 6, 16, 0, 18, 30), seg('On Queue', 6, 18, 30, 23, 59),                                   // 152 late, 150 excused: 2, on time
  seg('On Queue', 7, 8, 0, 12, 0), seg('Excuse', 7, 12, 0, 13, 0), seg('On Queue', 7, 13, 0, 16, 0),      // 11 late, a mid-shift excuse: 11
  seg('Exceptions', 8, 8, 0, 8, 45), seg('On Queue', 8, 8, 45, 16, 0),                                   // 49 late, 45 excused: 4
  seg('Excuse', 9, 8, 0, 12, 0), seg('On Queue', 9, 12, 0, 16, 0),                                       // 194 late, the Excuse counts 180: 14
  seg('On Queue', 10, 8, 0, 16, 0),                                                                      // 185 late, no exception: Absent
  seg('Sick Leave', 11, 8, 0, 16, 0),                                                                    // a leave
];
const firstOn = { 2: T(2, 16, 1, 50), 3: T(3, 16, 2, 50), 4: T(4, 14, 16, 50), 5: T(5, 16, 6, 48), 6: T(6, 18, 31, 44), 7: T(7, 8, 11, 17), 8: T(8, 8, 49, 2), 9: T(9, 11, 13, 50), 10: T(10, 11, 4, 31) };
const tl = Object.entries(firstOn).map(([d, t]) => ({ name: A, status: 'On Queue', s: t, e: t + 6 * 3600000 }));
const R = Core.computeDayReview([{ data: { segs: sched } }], [{ data: { segs: tl } }], 2026, 10).get(Core.normName(A));
const day = d => R.days.find(o => o.day === d);
const TH = { tardyAfter: 0, absentAfter: 180, shortfall: 15, adhTarget: 0.95 }, WFM = { ...TH, lateGrace: 0 }, OLD = { ...TH, lateGrace: 2 };
const Extras = require('node:fs').readFileSync(path.join(__dirname, '..', 'js', 'extras.js'), 'utf8');
const verdict = (d, t) => { const j = Core.judgeDay(day(d), null, t); return j.leave ? 'leave' : j.absent ? 'Absent' : j.late ? j.late : j.excused ? 'excused' : 'Attend'; };

ok('the scheduled start is the exception that opens the shift, with its minutes', () => {
  assert.equal(day(4).start0, T(4, 14, 0)); assert.equal(day(4).excAt, 10);
  assert.equal(day(6).excAt, 150); assert.equal(day(8).excAt, 45);
  assert.equal(day(9).excAt, 180, 'an Excuse counts up to 180 minutes');
  assert.equal(day(7).start0, undefined, 'a mid-shift exception does not open the shift');
  assert.equal(day(3).start0, undefined);
});
ok('every minute late counts: 2 minutes late is 2, 3 is 3 (with the old grace of 2, the 2 was on time); the tool counts with none', () => {
  assert.equal(verdict(2, WFM), 2);
  assert.equal(verdict(3, WFM), 3);
  assert.equal(verdict(2, OLD), 'Attend', 'the grace, when there was one');
  assert.match(Extras, /^const LATE_GRACE = 0;$/m, 'the attendance count forgives no minute');
});
ok('an exception at the start takes its minutes off: 17 late with 10 excused is 7; 7 with 10 is on time; 152 with 150 is 2', () => {
  assert.equal(verdict(4, WFM), 7);
  assert.equal(verdict(5, WFM), 'excused');
  assert.equal(verdict(6, WFM), 2, '152 late with 150 excused leaves 2, which count now');
  assert.equal(verdict(6, OLD), 'excused', 'within the old grace');
  assert.equal(verdict(8, WFM), 4, "the 'Exceptions' activity counts too");
});
ok('a mid-shift Excuse does not cover a late start; an Excuse counts 180 minutes at most; 180 late with nothing to cover it is Absent', () => {
  assert.equal(verdict(7, WFM), 11);
  assert.equal(verdict(9, WFM), 14);
  assert.equal(verdict(10, WFM), 'Absent');
  assert.equal(verdict(11, WFM), 'leave');
});
ok('the daily review keeps its count: every minute late, an exception day excused', () => {
  assert.equal(verdict(2, TH), 2);
  assert.equal(verdict(4, TH), 'excused');
  assert.equal(verdict(7, TH), 'excused');
  assert.equal(verdict(3, TH), 3);
});
console.log(`${n} checks passed`);
