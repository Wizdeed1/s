// The annual leave counter, Node only, made-up people and days: each brand's rule (Virgin 21 days a year, 30 from the 5th
// anniversary of the joining day, 5 carried; FRiENDi and FRiENDi Pay 30 from the first day, 20 carried), the days earned as each
// month goes (a whole month 1.75 or 2.5, part of a month its share), the typed balance and its day, the leave days taken off at
// once (planned ones too, today's as taken), 31 December keeping only the carry, the coming 31 December, the schedule's annual
// leave by agent and month, a newer schedule over an older one, and the attendance's letters winning over the schedule.
// Usage: node test/leaves.test.cjs
const assert = require('node:assert/strict');
const path = require('node:path');
const Leaves = require(path.join(__dirname, '..', 'js', 'leaves.js'));
const tests = []; const ok = (name, fn) => tests.push([name, fn]);
const B = o => Leaves.balance(o);
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.006, `${msg || ''} ${a} ≈ ${b}`);

ok('rules: the brands as the roster writes them; another brand counts as Virgin and is told', () => {
  assert.deepEqual(['Virgin', 'VM', 'FRiENDi', 'Friendi mobile', 'FRiENDi Pay', 'friendi-pay', '', 'Other'].map(Leaves.brandOf), ['Virgin', 'Virgin', 'Friendi', 'Friendi', 'Friendi Pay', 'Friendi Pay', '', '']);
  const v = Leaves.ruleOf('Virgin'), f = Leaves.ruleOf('FRiENDi'), p = Leaves.ruleOf('FRiENDi Pay'), x = Leaves.ruleOf('');
  assert.deepEqual([v.year, v.long, v.after, v.carry, v.known], [21, 30, 5, 5, true]);
  assert.deepEqual([f.year, f.long, f.after, f.carry], [30, 30, 0, 20]);
  assert.deepEqual([p.year, p.long, p.after, p.carry], [30, 30, 0, 20], 'FRiENDi Pay as FRiENDi');
  assert.deepEqual([x.year, x.carry, x.known, x.brand], [21, 5, false, '']);
});
ok('anniversary: five years after the joining day; 29 February gives 1 March', () => {
  assert.equal(Leaves.anniversary('2021-03-15', 5), '2026-03-15');
  assert.equal(Leaves.anniversary('2024-02-29', 5), '2029-03-01');
  assert.equal(Leaves.anniversary('', 5), '');
  assert.equal(Leaves.anniversary('2021-02-30', 5), '', 'not a day');
});
ok('earned: whole months earn 1.75 (21 days) or 2.5 (30 days)', () => {
  const v = B({ brand: 'Virgin', joined: '2024-01-10', open: 10, asOf: '2026-01-01', today: '2026-07-01' });
  assert.equal(v.earned, 10.5); assert.equal(v.balance, 20.5); assert.equal(v.year, 21); assert.equal(v.longFrom, '2029-01-10');
  const f = B({ brand: 'FRiENDi', joined: '2026-01-01', open: 0, asOf: '2026-01-01', today: '2026-04-01' });
  assert.equal(f.earned, 7.5); assert.equal(f.year, 30); assert.equal(f.longFrom, '');
});
ok('earned: part of a month earns its share; the day typed shows what was typed; nothing before the joining day', () => {
  near(B({ brand: 'Virgin', joined: '2025-05-01', open: 0, asOf: '2026-01-16', today: '2026-02-01' }).earned, 1.75 * 16 / 31);
  const t = B({ brand: 'Virgin', joined: '2025-05-01', open: 7.25, asOf: '2026-03-09', today: '2026-03-09' });
  assert.equal(t.earned, 0); assert.equal(t.balance, 7.25, 'typed today: the same number');
  assert.equal(B({ brand: 'FRiENDi', joined: '2026-03-01', open: 0, asOf: '2026-01-01', today: '2026-05-01' }).earned, 5, 'from the joining day');
});
ok('5 years: 21 days a year up to the anniversary, 30 from it, inside the month', () => {
  const before = B({ brand: 'Virgin', joined: '2021-03-16', open: 0, asOf: '2026-03-01', today: '2026-03-10' });
  assert.equal(before.year, 21); assert.equal(before.longFrom, '2026-03-16');
  const after = B({ brand: 'Virgin', joined: '2021-03-16', open: 0, asOf: '2026-03-01', today: '2026-04-01' });
  assert.equal(after.year, 30); assert.equal(after.longFrom, '');
  near(after.earned, (15 * 21 + 16 * 30) / 12 / 31, 'March: 15 days at 21, 16 at 30');
  assert.equal(B({ brand: 'Virgin', joined: '2019-06-01', open: 0, asOf: '2026-01-01', today: '2026-02-01' }).earned, 2.5, 'long past 5 years');
});
ok('no joining day: Virgin counts 21 days and says so', () => {
  const v = B({ brand: 'Virgin', open: 3, asOf: '2026-01-01', today: '2026-03-01' });
  assert.equal(v.noJoin, true); assert.equal(v.year, 21); assert.equal(v.earned, 3.5);
  assert.equal(B({ brand: 'FRiENDi', open: 3, asOf: '2026-01-01', today: '2026-03-01' }).noJoin, false, 'FRiENDi needs no joining day');
  assert.equal(B({ brand: 'Virgin', open: 3, today: '2026-03-01' }), null, 'no day typed: no balance');
});
ok('leave days: taken off at once, planned ones too; before the day typed they are in the balance already; each day once', () => {
  const v = B({ brand: 'Virgin', joined: '2024-01-01', open: 10, asOf: '2026-06-01', today: '2026-06-20',
    days: ['2026-05-30', '2026-06-10', '2026-06-11', '2026-06-10', '2026-07-05', '2026-02-30', 'soon'] });
  assert.deepEqual(v.taken, ['2026-06-10', '2026-06-11']); assert.deepEqual(v.planned, ['2026-07-05']);
  near(v.balance, 10 + 1.75 * 19 / 30 - 3);
  const t = B({ brand: 'FRiENDi', open: 4, asOf: '2026-06-01', today: '2026-06-01', days: ['2026-06-01', '2026-06-02'] });
  assert.deepEqual([t.taken, t.planned, t.balance], [['2026-06-01'], ['2026-06-02'], 2], 'today\'s leave is taken');
  assert.equal(B({ brand: 'Virgin', open: 0, asOf: '2026-06-01', today: '2026-06-01', days: ['2026-06-03', '2026-06-04'] }).balance, -2, 'below zero is shown');
});
ok('31 December: what is above the carry goes; the leave before it counts first; planned leave after it comes off after', () => {
  const v = B({ brand: 'Virgin', joined: '2024-01-01', open: 12, asOf: '2026-12-01', today: '2027-01-10' });
  assert.equal(v.lapsed, 8.75); near(v.balance, 5 + 1.75 * 9 / 31);
  const w = B({ brand: 'Virgin', joined: '2024-01-01', open: 12, asOf: '2026-12-01', today: '2027-01-10', days: ['2026-12-20', '2027-01-20'] });
  assert.equal(w.lapsed, 7.75, 'December\'s leave before the year ends'); near(w.balance, 5 + 1.75 * 9 / 31 - 1);
  assert.deepEqual(w.taken, ['2026-12-20']); assert.deepEqual(w.planned, ['2027-01-20']);
  const f = B({ brand: 'FRiENDi', open: 10, asOf: '2026-12-01', today: '2027-01-01' });
  assert.equal(f.lapsed, 0); assert.equal(f.balance, 12.5, 'under 20: all carried');
  const y = B({ brand: 'FRiENDi Pay', open: 0, asOf: '2026-01-01', today: '2027-01-01' });
  assert.deepEqual([y.earned, y.lapsed, y.balance], [30, 10, 20], 'a whole year: 30 earned, 20 carried');
  const two = B({ brand: 'Virgin', joined: '2025-01-01', open: 0, asOf: '2025-01-01', today: '2027-01-01' });
  assert.deepEqual([two.lapsed, two.balance], [16 + 21, 5], 'two year ends: 21 - 5, then 5 + 21 - 5');
  const typed = B({ brand: 'Virgin', joined: '2025-01-01', open: 12, asOf: '2026-12-31', today: '2027-01-01' });
  near(typed.balance, 5, 'typed on 31 December: the carry the next day');
  assert.equal(B({ brand: 'Virgin', joined: '2025-01-01', open: 12, asOf: '2026-12-31', today: '2026-12-31' }).balance, 12, '31 December itself is not over yet');
});
ok('the coming 31 December: the days still to earn this year and its planned leave; what would go', () => {
  const v = B({ brand: 'Virgin', joined: '2024-01-01', open: 10, asOf: '2026-10-01', today: '2026-11-01', days: ['2026-12-24', '2026-12-25'] });
  assert.equal(v.balance, 9.75);
  assert.deepEqual(v.yearEnd, { day: '2026-12-31', balance: 13.25, lapse: 8.25 });
  const f = B({ brand: 'FRiENDi', open: 2, asOf: '2026-10-01', today: '2026-11-01' });
  assert.deepEqual(f.yearEnd, { day: '2026-12-31', balance: 9.5, lapse: 0 });
});
ok('the schedule: annual leave by agent and month, a day once; other leave and work only mark the days covered', () => {
  const t = (y, m, d, h = 0) => Date.UTC(y, m - 1, d, h);
  const S = Leaves.fromSchedule([
    { name: 'Lina A.', code: 'Annual Leave', s: t(2026, 12, 3) },
    { name: 'Lina A.', code: 'Annual Leave', s: t(2026, 12, 4, 8) },
    { name: 'Lina A.', code: 'Annual Leave', s: t(2026, 12, 4, 12) },
    { name: 'Lina A.', code: 'Sick Leave', s: t(2026, 12, 5) },
    { name: 'Omar B.', code: 'Day Off', s: t(2026, 12, 6) },
    { name: 'Omar B.', code: 'Annual', s: t(2026, 12, 7) },
    { name: 'Omar B.', code: 'On Queue', s: t(2026, 11, 28, 9) },
    { name: 'Omar B.', code: 'Annual Holiday', s: t(2027, 1, 2) },
    { name: '', code: 'Annual Leave', s: t(2026, 12, 9) },
    { name: 'Sara C.', code: 'Annual Leave', s: NaN }]);
  assert.deepEqual([...S.names.keys()], ['Lina A.', 'Omar B.']);
  assert.deepEqual([...S.names.get('Lina A.').get('2026-12')], [3, 4]);
  assert.deepEqual([...S.names.get('Omar B.').keys()], ['2027-01'], 'a code without "leave" is not annual leave, as in the attendance');
  assert.deepEqual(Object.fromEntries(S.months), { '2026-12': { from: 3, to: 9 }, '2026-11': { from: 28, to: 28 }, '2027-01': { from: 2, to: 2 } });
  assert.deepEqual([Leaves.isAnnual('Annual Leave'), Leaves.isAnnual('annual  holiday'), Leaves.isAnnual('Annual'), Leaves.isAnnual('Sick Leave'), Leaves.isAnnual('')], [true, true, false, false, false]);
});
ok('a newer schedule of a month: its days replace the days it covers, the others stay', () => {
  const m = Leaves.mergeMonth({ from: 1, to: 15, days: { a: [3, 10], b: [14] } }, { from: 10, to: 31, at: 'new', days: { a: [20], c: [12] } });
  assert.deepEqual(m, { from: 1, to: 31, at: 'new', days: { a: [3, 20], c: [12] } });
  assert.deepEqual(Leaves.mergeMonth(null, { from: 1, to: 31, days: { a: [2] }, seen: ['a'] }), { from: 1, to: 31, days: { a: [2] } });
});
ok('a newer schedule of one team: the people not on it keep their days', () => {
  const m = Leaves.mergeMonth({ from: 1, to: 31, days: { a: [3, 10], b: [14], c: [20] } }, { from: 1, to: 31, days: { a: [11] }, seen: ['a', 'b'] });
  assert.deepEqual(m, { from: 1, to: 31, days: { a: [11], c: [20] } }, 'b is on it without leave: none; c is not on it: kept');
  const S = Leaves.fromSchedule([{ name: 'Lina A.', code: 'On Queue', s: Date.UTC(2026, 11, 1, 9) }, { name: 'Omar B.', code: 'Annual Leave', s: Date.UTC(2027, 0, 2) }]);
  assert.deepEqual(Object.fromEntries([...S.seen].map(([n, K]) => [n, [...K]])), { 'Lina A.': ['2026-12'], 'Omar B.': ['2027-01'] });
});
ok('a person\'s leave days: the attendance decides the days it has, the schedule the rest', () => {
  const hist = [{ k: '2026-11', d: 'AALLO-----' }, { k: 'bad', d: 'LLL' }, { k: '2026-10', d: null }];
  const plan = [{ k: '2026-11', days: [1, 3, 6, 31] }, { k: '2026-12', days: [24] }];
  assert.deepEqual(Leaves.leaveDays(hist, plan), ['2026-11-03', '2026-11-04', '2026-11-06', '2026-12-24'], 'day 1 attended, day 31 of November is no day');
  assert.deepEqual(Leaves.leaveDays([], []), []);
});
ok('numbers as people read them', () => {
  assert.deepEqual([12, 12.5, 12.255, -0.004, -2.5, null, NaN].map(Leaves.fmt), ['12', '12.5', '12.26', '0', '-2.5', '–', '–']);
});

let pass = 0;
for (const [name, fn] of tests) { try { fn(); pass++; console.log('✓', name); } catch (e) { console.log('✗', name, '\n ', e.message); } }
console.log(`${pass}/${tests.length} passed`);
if (pass !== tests.length) process.exit(1);
