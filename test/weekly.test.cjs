// The Weekly Commercial Presentation, in Node, with made-up numbers only (no real exports, names or IDs):
// 1. The month to date from the brands' history: the days up to the day before the presentation (a day twice counted once),
//    calls a day on average, the service level as the average of the days; the monthly trend from the history's monthly rows,
//    a month with only days worked out from its days, empty months at the start left out; the month before for FRiENDi Pay.
// 2. The month's call reasons per brand (the usual reasons left out, FRiENDi Pay keeps Follow Up), tickets per brand (logged,
//    resolved on time within the hours set, still open, complaint drivers without "Other" for Virgin), Postpaid's tickets as the
//    daily email counts them, FRiENDi Pay's from its tickets sheet when the export has none; rows of other months left out.
// 3. The outages of the month and the two before, up to the presentation's day.
// 4. The deck: 7 slides, a column-and-line chart with its own workbook for each trend, the numbers on the slides, text escaped,
//    the logo as a picture, a second outages slide when there are many, and "–" where a file is missing.
// 5. The complaints email (a made-up answer to "Weekly commercial meeting", as a .msg keeps it and as copied from Outlook): its
//    numbers before the tickets export's, one by one; another email not taken for it; an email of another month said so.
// Usage: node test/weekly.test.cjs [outDir: the made-up deck is written there, to open or render]
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const repo = path.join(__dirname, '..');
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + m); };
// the report builder's modules (Engine, Build…), as the page has them
const src = fs.readFileSync(path.join(repo, 'js/rb_src.html'), 'utf8'), code = src.split('<script id="rb-code">')[1].split('</' + 'script>')[0];
const W = { console, TextDecoder, TextEncoder, setTimeout, clearTimeout }; W.window = W; vm.createContext(W); vm.runInContext(code, W);
const E = W.Engine, Core = require(path.join(repo, 'js/core.js')), WcDeck = require(path.join(repo, 'js/wcdeck.js'));
const pad = n => String(n).padStart(2, '0'), oct = d => `2026-10-${pad(d)}`, dmy = d => `${pad(d)}/10/2026 09:30`;
// ---- the brands' history: Jan–Aug as monthly rows, September as days only, 1–23 October (5 October twice)
const H = {};
for (const b of ['virgin', 'friendi', 'fpay', 'postpaid']) {
  const monthly = [1, 2, 3, 4, 5, 6, 7, 8].map(m => ({ date: `2026-${pad(m)}-01`, presented: 1000 + m * 10, handled: 900 + m * 10, sl: +(0.6 + m * 0.03).toFixed(2) }));
  const daily = [];
  for (let d = 1; d <= 30; d++) daily.push({ date: `2026-09-${pad(d)}`, presented: 1000, handled: 950, sl: 0.9 });
  for (let d = 1; d <= 23; d++) daily.push({ date: oct(d), presented: 1000 + d, handled: 990 + d, sl: d % 2 ? 0.8 : 0.95 });
  daily.push({ date: oct(5), presented: 99999, handled: 1, sl: 0.01 });
  H[b] = { voice: { monthly, daily } };
}
// ---- the month's call history (Crystal): [_, _, _, date, type, service, sub reason, _, language, contact]
const call = (date, type, service, sub, n) => Array.from({ length: n }, () => [null, null, null, date, type, service, sub, null, 'English', 'Inbound']);
const calls = [
  ...call(oct(3), 'Virgin Inquiry', 'Prepaid', 'Renew Now', 30), ...call(oct(4), 'Virgin Inquiry', 'Prepaid', 'Internet Settings - اعدادات الإنترنت', 20),
  ...call(oct(6), 'Virgin Inquiry', 'Prepaid', 'Terminated Number', 15), ...call(oct(7), 'Virgin Inquiry', 'Prepaid', 'Follow Up', 50),
  ...call(oct(8), 'Virgin Inquiry', 'Postpaid', 'Billing Details', 12), ...call(oct(9), 'Virgin Inquiry', 'Postpaid', 'Migration from Postpaid to Prepaid', 6),
  ...call(oct(10), 'Virgin Inquiry', 'Prepaid', 'CVM Offers', 10), ...call(oct(11), 'Virgin Inquiry', 'Prepaid', 'SIM Validity', 8),
  ...call(oct(2), 'FRiENDi Complaint', 'Prepaid', 'Terminated Number', 9), ...call(oct(2), 'FRiENDi Inquiry', 'Prepaid', 'Check Data Usage', 7),
  ...call(oct(5), 'FRiENDi Pay', 'Inquiry', 'Follow Up', 25), ...call(oct(5), 'FRiENDi Pay', 'Inquiry', 'Error While Transfer', 6),
  ...call('2026-09-30', 'Virgin Inquiry', 'Prepaid', 'Old Reason', 400), ...call(oct(22), 'Virgin Inquiry', 'Prepaid', 'Too New', 400),
];
// ---- the month's tickets (Crystal): [_, _, _, date, type, category, sub, status, _, ticket id, life cycle, group]
let tid = 1000; const tk = (d, type, cat, sub, status, life) => [null, null, null, typeof d === 'number' ? dmy(d) : d, type, cat, sub, status, null, 'T' + (tid++), life || '', 'Member Care'];
const tickets = [
  tk(1, 'Virgin Complaint', 'Network', 'SM is not working', 'Closed', '0 Day(s) 5:00:00 Hours'), tk(2, 'Virgin Complaint', 'Network', 'SM is not working', 'Closed', '1 Day(s) 2:00:00 Hours'),
  tk(3, 'Virgin Complaint', 'Network', 'SM is not working', 'Closed', '2 Day(s) 23:59:00 Hours'), tk(4, 'Virgin Complaint', 'Network', 'SM is not working', 'Open'),
  tk(5, 'Virgin Complaint', 'Network', 'Weak Coverage', 'Closed', '3 Day(s) 0:00:00 Hours'), tk(6, 'Virgin Complaint', 'Network', 'Weak Coverage', 'Closed', '3 Day(s) 2:00:00 Hours'),
  tk(7, 'Virgin Complaint', 'Other', 'Other', 'Closed', '4 Day(s) 0:00:00 Hours'), tk(8, 'Virgin Complaint', 'Other', 'Other', 'Pending'),
  tk(9, 'Virgin Complaint', 'Network', 'No Network', 'Closed', '0 Day(s) 0:30:00 Hours'), tk(10, 'Virgin Complaint', 'Billing', 'Monthly Billing/Dispute', 'Closed', '0 Day(s) 1:00:00 Hours'),
  tk(11, 'Virgin Complaint', 'Billing', 'Monthly Billing/Dispute', 'Open'), tk(12, 'Virgin Complaint', 'End service', 'Final Postpaid Deactivation', 'Closed', '0 Day(s) 3:00:00 Hours'),
  tk(13, 'Virgin Complaint', 'End service', 'Final Prepaid Deactivation', 'Closed', '0 Day(s) 3:00:00 Hours'),
  tk(14, 'FRiENDi Complaint', 'Network', 'SM is not working', 'Closed', '0 Day(s) 2:00:00 Hours'), tk(15, 'FRiENDi Complaint', 'Network', 'Weak coverage', 'Open'),
  tk('30/09/2026 10:00', 'Virgin Complaint', 'Network', 'From September', 'Open'), tk(22, 'Virgin Complaint', 'Network', 'After the day before', 'Open'),
];
const sheet = [{ date: oct(3), category: 'Remittance', sub: 'Technical error while processing the remittance', count: 7 }, { date: oct(4), category: 'Limit Update', sub: 'Limit Update', count: 2 }, { date: '2026-09-28', category: 'Old', sub: 'Old', count: 5 }];
const outages = [
  { date: '2026-07-31', title: 'Before the three months', brands: ['virgin'], desc: '' }, { date: '2026-08-06', title: 'Genesys outage', brands: ['virgin', 'friendi', 'fpay'], desc: 'The phones stopped' },
  { date: '2026-10-02', title: 'Plan <b>issue</b> & more', brands: ['friendi'], desc: 'Plans "could not" start' }, { date: '2026-09-15', title: 'OTP issue', brands: ['fpay'], desc: 'No OTP' },
  { date: '2026-10-23', title: 'After the presentation', brands: ['virgin'], desc: '' },
];
const near = (a, b) => a != null && Math.abs(a - b) < 1e-9;
(async () => {
  const m = WcDeck.model({ date: '2026-10-22', hist: H, calls, tickets, fpayTickets: sheet, outages, onTimeH: 72, reports: W.Build.REPORTS }, E);
  const [V, F, P] = m.brands, PP = m.postpaid;
  // ---- 1. the history
  ok(m.ref === '2026-10-21' && m.month === 'Oct 2026' && m.prev === "Sep '26", `the month: ${m.month}, up to ${m.ref} (the day before the presentation)`);
  ok(V.v.daily.length === 21 && V.v.daily[4].presented === 1005, `21 days, 5 October counted once (the first row) (${V.v.daily.length})`);
  ok(near(V.v.mtd.sl, (11 * 0.8 + 10 * 0.95) / 21) && near(V.v.mtd.presented, 1011) && near(V.v.mtd.handled, 1001), `month to date: SL the average of the days (${(V.v.mtd.sl * 100).toFixed(2)}%), 1011 presented and 1001 handled a day`);
  const labels = V.v.trend.map(x => x.label);
  ok(labels.join(',') === 'Jan-26,Feb-26,Mar-26,Apr-26,May-26,Jun-26,Jul-26,Aug-26,Sep-26,MTD', `monthly trend: ${labels.join(' ')}`);
  ok(near(V.v.trend[0].v.sl, 0.63) && near(V.v.trend[7].v.presented, 1080) && near(V.v.trend[8].v.sl, 0.9) && near(V.v.trend[8].v.presented, 1000), 'January–August from the monthly rows, September worked out from its days');
  ok(near(P.v.prev.sl, 0.9), "FRiENDi Pay's service level of the month before: 90%");
  const feb = WcDeck.model({ date: '2026-02-10', hist: H }, E).brands[0].v.trend.map(x => x.label).join(' ');
  ok(feb === 'Jan-26 MTD', `in February, months with no data before January are left out (${feb})`);
  const nov = WcDeck.model({ date: '2026-11-01', hist: H }, E);
  ok(nov.ym === '2026-10' && nov.brands[0].v.daily.length === 23 && nov.month === 'Oct 2026', `on 1 November the deck is October's: ${nov.brands[0].v.daily.length} days`);
  // ---- 2. reasons and tickets
  const rs = B => B.reasons.list.map(x => `${x.label} ${x.count}`).join(', ');
  ok(rs(V) === 'Renew Now 30, Internet Settings - اعدادات الإنترنت 20, Terminated Number 15, Billing Details 12, CVM Offers 10' && V.reasons.base === 151, `Virgin's top call reasons, Follow Up left out, other months left out: ${rs(V)}`);
  ok(rs(P) === 'Follow Up 25, Error While Transfer 6', `FRiENDi Pay keeps Follow Up: ${rs(P)}`);
  ok(rs(PP) === 'Billing Details 12, Migration from Postpaid to Prepaid 6', `Postpaid's reasons: ${rs(PP)}`);
  ok(V.tickets.total === 13 && V.tickets.open === 3 && V.tickets.closed === 10 && near(V.tickets.onTime, 0.8), `Virgin: 13 tickets, 3 still open (Open and Pending), 8 of 10 closed within 72 hours (${V.tickets.total}, ${V.tickets.open}, ${V.tickets.onTime})`);
  const dv = V.tickets.drivers.list.map(x => `${x.label} ${Math.round(x.pct * 100)}%`).join(', ');
  ok(dv === 'SM is not working 31%, Weak Coverage 15%, Monthly Billing/Dispute 15%, No Network 8%, Final Postpaid Deactivation 8%', `Virgin's complaint drivers, "Other" left out: ${dv}`);
  ok(F.tickets.total === 2 && F.tickets.open === 1 && near(F.tickets.onTime, 1), "FRiENDi's tickets apart from Virgin's");
  ok(P.from === 'sheet' && P.tickets.total === 9 && P.tickets.open === null && P.tickets.drivers.list[0].label === 'Remittance / Technical error while processing the remittance' && Math.round(P.tickets.drivers.list[0].pct * 100) === 78, `FRiENDi Pay from its tickets sheet: 9 this month, still open unknown; ${P.tickets.drivers.list[0].label}`);
  const pt = PP.tickets.list.map(x => `${x.label} ${x.count}`).join(', ');
  ok(pt === 'Monthly Billing/Dispute 2, Final Switch Postpaid Deactivation 1' && PP.tickets.base === 3, `Postpaid's tickets as the daily email counts them: ${pt}`);
  const m24 = WcDeck.model({ date: '2026-10-22', hist: H, tickets, onTimeH: 24 }, E);
  ok(near(m24.brands[0].tickets.onTime, 0.5), 'within 24 hours: 5 of 10');
  // ---- 3. outages
  ok(m.outages.list.map(x => x.date).join(' ') === '2026-08-06 2026-09-15 2026-10-02' && m.outages.brands === 3 && m.outages.span === 'Aug–Oct 2026', `outages: ${m.outages.list.length} in ${m.outages.span}, ${m.outages.brands} brands`);
  // ---- 4. the deck
  const png = Uint8Array.from(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
  const bytes = await WcDeck.deck(m, { presenter: 'Huda S.', title: 'Member Care lead', org: 'Beyond One', logo: { png, w: 300, h: 100 } }).bytes();
  if (process.argv[2]) { fs.mkdirSync(process.argv[2], { recursive: true }); fs.writeFileSync(path.join(process.argv[2], WcDeck.fileName(m.date)), bytes); }
  const z = await Core.readZip(bytes), names = z.names(), t = n => z.text(n);
  const slides = names.filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)), charts = names.filter(n => /^ppt\/charts\/chart\d+\.xml$/.test(n)), books = names.filter(n => /^ppt\/embeddings\/.+\.xlsx$/.test(n));
  ok(slides.length === 7 && charts.length === 7 && books.length === 7, `7 slides, 7 charts (the daily and monthly trends of each brand, Postpaid's daily trend), each with its workbook (${charts.length})`);
  const ct = await t('[Content_Types].xml');
  ok((ct.match(/presentationml\.slide\+xml/g) || []).length === 7 && (ct.match(/drawingml\.chart\+xml/g) || []).length === 7, 'every slide and chart in [Content_Types].xml');
  const s1 = await t('ppt/slides/slide1.xml'), s2 = await t('ppt/slides/slide2.xml'), s4 = await t('ppt/slides/slide4.xml'), s5 = await t('ppt/slides/slide5.xml'), s6 = await t('ppt/slides/slide6.xml'), s7 = await t('ppt/slides/slide7.xml');
  // the text of every run, and of every paragraph whole (a title is a light run and a bold one)
  const runsOf = x => [...x.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map(r => r[1]), T = x => runsOf(x).concat([...x.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)].map(p => runsOf(p[1]).join('')));
  ok(T(s1).includes('Member Care Performance Review') && T(s1).includes('22 Oct 2026') && T(s1).includes('Huda S.') && T(s1).includes('Member Care lead — Beyond One'), 'the cover: title, date, presenter and job title');
  const t2 = T(s2);
  ok(t2.includes('Performance Insights') && t2.includes('Virgin Mobile — Contact Centre Voice Channel') && t2.includes('87%') && t2.includes('Service Level · Oct 2026'), `Virgin's slide: ${t2.find(x => /%$/.test(x))} service level for Oct 2026`);
  ok(['13', '80%', '3', 'Complaints logged', 'Closed tickets resolved on time', 'Tickets still open', 'Renew Now', 'SM is not working', '31%', 'Daily Trend — Oct 2026', 'Monthly Trend — 2026 to Date'].every(x => t2.includes(x)), "Virgin's tiles, call reasons and complaint drivers");
  const t4 = T(s4);
  ok(['FRiENDi Pay — Contact Centre Voice Channel', '9', '–', '90%', "Service level — Sep '26", 'Follow Up', 'Remittance / Technical error while processing the remittance'].every(x => t4.includes(x)), "FRiENDi Pay's slide: complaints, still open –, last month's service level");
  ok(['Postpaid Insights', 'Cross-Brand Postpaid — Contact Centre Voice Channel', 'Monthly Billing/Dispute', '67%', 'Final Switch Postpaid Deactivation', 'Billing Details'].every(x => T(s5).includes(x)), "Postpaid's slide");
  ok(T(s6).includes('Outages Insights') && T(s6).includes('Incidents logged, 3 brands') && T(s6).includes('6-Aug') && s6.includes('Plan &lt;b&gt;issue&lt;/b&gt; &amp; more') && s6.includes('Plans &quot;could not&quot; start') && !/<b>issue/.test(s6), 'the outages slide, its text escaped');
  ok(T(s7).includes('Thank You') && T(s7).includes('Huda S.  ·  Member Care lead  ·  Beyond One'), 'thank you');
  const media = names.filter(n => /^ppt\/media\//.test(n));
  ok(media.length === 5 && /<p:pic>[\s\S]*?descr="Beyond One"/.test(s2) && /descr="Virgin Mobile"/.test(s2) && /descr="Beyond One"/.test(s7) && /descr="Beyond One"/.test(s1), `Beyond One's logo on every slide and each brand's on its own, as pictures, each kept once in the file (${media.length})`);
  const c1 = await t('ppt/charts/chart1.xml'), c2 = await t('ppt/charts/chart2.xml');
  ok((c1.match(/<c:v>\d+-Oct<\/c:v>/g) || []).length === 21 * 3 && c1.includes('<c:v>Calls Presented</c:v>') && c1.includes('<c:v>Service Level</c:v>') && c1.includes('<c:max val="1.2"/>') && c1.includes('<c:crosses val="max"/>') && c1.includes('<a:srgbClr val="C00000"/>') && c1.includes('<a:srgbClr val="D9D9D9"/>') && c1.includes('<a:srgbClr val="002060"/>'), "Virgin's daily trend: 21 days, the columns (grey and the template's red) and the service level as a navy line on its own axis, 0 to 120% as the template shows it");
  ok(c2.includes('<c:v>Jan-26</c:v>') && c2.includes('<c:v>MTD</c:v>') && c2.includes('<c:v>0.63</c:v>') && c2.includes('<c:max val="1"/>'), 'the monthly trend chart (0 to 100%)');
  // ---- the team's template (Beyond One Member Care Review, 14 December 2026): its fonts, colours and places
  const c6 = await t('ppt/charts/chart6.xml'), c7 = await t('ppt/charts/chart7.xml'), s3 = await t('ppt/slides/slide3.xml');
  const at = (x, name) => { const m0 = x.match(new RegExp(`name="${name}"[\\s\\S]*?<a:off x="(-?\\d+)" y="(-?\\d+)"/><a:ext cx="(\\d+)" cy="(\\d+)"/>`)); return m0 ? m0.slice(1).map(v => Math.round(+v / 9144) / 100) : null; };
  ok(/<a:rPr[^>]*sz="3000" b="1"[^>]*><a:solidFill><a:srgbClr val="1E2761"\/><\/a:solidFill><a:latin typeface="Cambria"\/>[\s\S]*?<a:t>Performance Insights<\/a:t>/.test(s2) && /sz="1350" b="0" i="1"[^>]*><a:solidFill><a:srgbClr val="6B7280"\/>/.test(s2) && String(at(s2, 'Title')) === '0.45,1.02,8.1,0.55',
    'the title in navy Cambria, 30 pt, where the template has it; the brand and channel in grey italics under it');
  ok(/prst="roundRect"[\s\S]*?<a:srgbClr val="D0021B"\/>[\s\S]*?outerShdw/.test(s2) && String(at(s2, 'Callout')) === '10.85,0.95,2.03,1.12' && /<a:srgbClr val="119DA4"\/>/.test(s3) && /<a:srgbClr val="C8860D"\/>/.test(s4) && /<a:srgbClr val="3A5A8C"\/>/.test(s5),
    "the service level in a rounded box with a shadow, in each brand's colour as the template has them (Virgin, FRiENDi, FRiENDi Pay, Postpaid)");
  ok(/<a:srgbClr val="F4F6FB"\/>/.test(s2) && /sz="1900" b="1"[^>]*><a:solidFill><a:srgbClr val="D0021B"\/><\/a:solidFill><a:latin typeface="Cambria"\/>/.test(s2) && T(s2).includes('Weekly Commercial Presentation  · 22 Oct 2026') && T(s2).includes('Beyond One  |  Member Care') && T(s2).includes('2'),
    "the figures on pale tiles in the brand's colour, the presentation and its date at the top right, the foot and the slide's number");
  ok(/<a:tcPr[^>]*>(<a:ln[LRTB] [^>]*><a:solidFill><a:srgbClr val="E2E6EF"\/><\/a:solidFill><\/a:ln[LRTB]>){4}<a:solidFill><a:srgbClr val="1E2761"\/>/.test(s2) && /<a:solidFill><a:srgbClr val="F4F6FB"\/><\/a:solidFill><\/a:tcPr>/.test(s2) && /<a:solidFill><a:srgbClr val="002060"\/><\/a:solidFill><\/a:tcPr>/.test(s6),
    'tables with a navy heading and banded rows; the outages under a dark navy heading');
  ok(/<p:bg>[\s\S]*?1E2761/.test(s1) && /<p:bg>[\s\S]*?1E2761/.test(s7) && (s1.match(/<a:alpha val="55000"\/>/g) || []).length === 6 && (s7.match(/<a:alpha val="55000"\/>/g) || []).length === 12 && T(s1).includes('BEYOND ONE') && !/Confidential/i.test(T(s2).join(' ') + T(s1).join(' ')),
    'the cover and the last slide navy with the pixel squares; no CONFIDENTIAL (that is the house look)');
  ok(c6.includes('<a:srgbClr val="196B24"/>') && (c6.match(/<c:showVal val="1"\/>/g) || []).length === 2 && c7.includes('<a:srgbClr val="0070C0"/>') && !/descr="Virgin Mobile"/.test(s5),
    "FRiENDi Pay's monthly trend as the template has it (a green line, its calls handled labelled); Postpaid's columns blue and no brand logo");
  // the template's own logos (js/tpllogos.js, built in at the analyst's request): each brand's at the top right as the template places it
  const TG = require(path.join(repo, 'js/tpllogos.js')), same = (a, b) => !!a && !!b && a.length === b.length && a.every((v, i) => v === b[i]);
  const picBytes = async (n, name) => {
    const x = await t(n), m0 = x.match(new RegExp(`name="${name}"[^>]*>[\\s\\S]*?r:embed="([^"]+)"`)); if (!m0) return null;
    const R = Object.fromEntries([...((await t(n.replace('slides/', 'slides/_rels/') + '.rels')) || '').matchAll(/Id="([^"]+)"[^>]*Target="([^"]+)"/g)].map(r => [r[1], r[2]]));
    return R[m0[1]] ? z.bytes('ppt/' + R[m0[1]].replace(/^\.\.\//, '')) : null;
  };
  ok(same(await picBytes('ppt/slides/slide2.xml', 'Brand'), TG.virgin.png) && same(await picBytes('ppt/slides/slide3.xml', 'Brand'), TG.friendi.png) && same(await picBytes('ppt/slides/slide4.xml', 'Brand'), TG.fpay.png)
    && same(await picBytes('ppt/slides/slide1.xml', 'Logo'), TG.mark.png) && same(await picBytes('ppt/slides/slide7.xml', 'Logo'), TG.mark.png)
    && String(at(s2, 'Brand')) === '12.45,0.3,0.4,0.4' && String(at(s3, 'Brand')) === '11.96,0.3,0.89,0.4' && String(at(s4, 'Brand')) === '12.05,0.3,0.8,0.4',
    `the template's own logos: each brand's at the top right where the template has it (${at(s2, 'Brand')} · ${at(s3, 'Brand')} · ${at(s4, 'Brand')}), the Beyond One mark on the cover and the last slide`);
  const wb = await Core.readZip(await z.bytes(books[0])), sh = await wb.text('xl/worksheets/sheet1.xml'), ss = (await wb.text('xl/sharedStrings.xml')) || '';
  ok(/Calls Presented|Service Level/.test(sh + ss) && /1-Oct/.test(sh + ss), "the chart's data in its workbook (Edit Data)");
  // ---- many outages: a second slide; nothing dropped: "–"
  const many = Array.from({ length: 20 }, (_, i) => ({ date: oct(1 + (i % 20)), title: 'Outage ' + (i + 1), brands: ['virgin'], desc: i ? '' : 'A very long description '.repeat(20) }));
  const zb = await Core.readZip(await WcDeck.deck(WcDeck.model({ date: '2026-10-22', hist: H, outages: many }, E), {}).bytes());
  const sl8 = zb.names().filter(n => /^ppt\/slides\/slide\d+\.xml$/.test(n)).length, s7b = await zb.text('ppt/slides/slide7.xml');
  const t6b = T(await zb.text('ppt/slides/slide6.xml')), long = t6b.find(x => /^A very long/.test(x)) || '';
  ok(sl8 === 8 && T(s7b).includes('Outages Insights (continued)') && T(s7b).includes('Outage 18') && t6b.includes('20'), `20 outages: two outages slides (${sl8} slides)`);
  ok(/…$/.test(long) && long.length <= 140, `a long description cut to one line with … (${long.length} characters)`);
  const e = WcDeck.model({ date: '2026-10-22', hist: {} }, E), ze = await Core.readZip(await WcDeck.deck(e, {}).bytes()), te = T(await ze.text('ppt/slides/slide2.xml'));
  ok(te.filter(x => x === '–').length >= 6 && e.notes.length >= 5 && /descr="Beyond One"/.test(await ze.text('ppt/slides/slide1.xml')), `no history and no files: "–" on the slides, ${e.notes.length} notes, the logo built in`);
  ok(WcDeck.fileName('2026-10-25') === 'Beyond_One_Member_Care_Review - 25 Oct 2026.pptx', 'the file name as sent before');
  ok(WcDeck.ticketBrand('FRiENDi Pay Complaint') === 'fpay' && WcDeck.ticketBrand('FRiENDi Inquiry') === 'friendi' && WcDeck.ticketBrand('Virgin Complaint') === 'virgin' && WcDeck.ticketBrand('') === null, 'tickets: the brand from the type');
  // ---- 5. the complaints email (the answer to "Weekly commercial meeting"): its numbers before the tickets export's
  const { complaintsBody, sampleBody } = require('./msgfile.cjs');
  const CM = WcDeck.complaintsOf(complaintsBody()), CT = WcDeck.complaintsOf(complaintsBody({ tabs: true }));
  const cmv = x => x && [x.period && x.period.label, x.total, x.onTime, x.open, x.drivers && x.drivers.list.length].join('|');
  ok(cmv(CM.brands.virgin) === 'Oct 2026|1240|0.97|210|5' && cmv(CM.brands.friendi) === 'Oct 2026|300|1|40|5' && cmv(CM.brands.fpay) === 'Oct 2026|90||25|5',
    `the email read: Virgin ${cmv(CM.brands.virgin)}, FRiENDi ${cmv(CM.brands.friendi)}, FRiENDi Pay ${cmv(CM.brands.fpay)} (FRiENDi Pay's resolution only as targets in days)`);
  ok(JSON.stringify(CT) === JSON.stringify(CM), 'the same numbers when the email is copied from Outlook (a row tab-separated)');
  ok(CM.brands.virgin.drivers.list[0].label === 'Data not working' && near(CM.brands.virgin.drivers.list[0].pct, 0.1) && CM.brands.fpay.drivers.list[0].label === 'Remittance / Technical error while processing the remittance', 'its top complaints with their totals and shares');
  ok(WcDeck.complaintsOf('Hello, see you on Sunday.') === null && WcDeck.complaintsOf(sampleBody()) === null, 'another email: not read as the complaints email (the request quoted under the answer, with no numbers, is left out too)');
  const me = WcDeck.model({ date: '2026-10-22', hist: H, complaints: CM }, E), [mv, mf, mp] = me.brands;
  ok(mv.from === 'email' && mv.tickets.total === 1240 && near(mv.tickets.onTime, 0.97) && mv.tickets.open === 210 && mv.tickets.drivers.list[0].label === 'Data not working' && mv.period === null,
    'no tickets export: the slides take the email\'s complaints logged, resolved on time, still open and top tickets');
  ok(mf.tickets.total === 300 && mp.tickets.total === 90 && mp.tickets.onTime === null && !me.notes.some(n => /tickets export/.test(n)), `FRiENDi and FRiENDi Pay too; no note asks for the tickets export (${me.notes.join(' | ')})`);
  const mb = WcDeck.model({ date: '2026-10-22', hist: H, tickets, complaints: CM }, E);
  ok(mb.brands[0].tickets.total === 1240 && mb.brands[0].tickets.drivers.list[0].label === 'Data not working' && mb.brands[2].tickets.onTime === null, 'with the tickets export too, the email\'s numbers come first');
  const part = WcDeck.complaintsOf(complaintsBody().replace('Resolution Time of Closed TKT', 'Resolution'));
  const mpart = WcDeck.model({ date: '2026-10-22', hist: H, tickets, onTimeH: 72, complaints: part }, E);
  ok(mpart.brands[0].tickets.total === 1240 && near(mpart.brands[0].tickets.onTime, 0.8), 'a number the email leaves out comes from the tickets export (Virgin resolved on time 80%)');
  const sep = WcDeck.model({ date: '2026-10-22', hist: H, complaints: WcDeck.complaintsOf(complaintsBody({ period: 'Sep 2026' })) }, E);
  ok(sep.brands[0].period && sep.brands[0].period.label === 'Sep 2026' && sep.notes.some(n => /^The complaints email is for Sep 2026, not Oct 2026/.test(n)), 'an email of another month: said in the notes');
  const zs = await Core.readZip(await WcDeck.deck(sep, {}).bytes()), ts2 = T(await zs.text('ppt/slides/slide2.xml')), ts4 = T(await zs.text('ppt/slides/slide4.xml'));
  ok(['1,240', '97%', '210', 'Complaints logged · Sep 2026', 'Resolved on time · Sep 2026', 'Tickets still open · Sep 2026', 'Top Complaint Drivers · Sep 2026', 'Data not working'].every(x => ts2.includes(x)), "Virgin's slide: the email's numbers, with its month beside them");
  ok(['90', '25', 'Complaints logged · Sep 2026', 'Tickets still open · Sep 2026'].every(x => ts4.includes(x)), "FRiENDi Pay's slide too");
  const zo = await Core.readZip(await WcDeck.deck(me, {}).bytes()), to2 = T(await zo.text('ppt/slides/slide2.xml'));
  ok(to2.includes('Complaints logged') && to2.includes('1,240') && !to2.some(x => /· Oct 2026$/.test(x) && /Complaints/.test(x)), "the email of the deck's own month: the tiles' labels as they are");
  console.log(bad ? `${bad} failed` : 'all passed'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✗ ' + (e && e.stack || e)); process.exit(1); });
