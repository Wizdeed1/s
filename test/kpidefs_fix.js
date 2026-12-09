/* A KPIs file written out from scorecards (made-up layout like the role sheet the senior manager keeps: one block per role, a title,
   "Monthly (N SAR)", a header row with KPI, Target, Weight (%) and the rankings 5 4 3 2 1, a row per KPI, Total). No people in it.
   defsRows(teams, o) -> the sheet's rows. o.tweak(key, card, block) may change a block (its title, base, KPI rows) before it is
   written; o.shift = keys of the blocks written without the Scope column; o.mark = keys whose header has a stray mark for 'KPI'. */
(function (root) {
  const P = v => `${+(v * 100).toFixed(2)}%`;
  /** a KPI's five band texts as people write them in the file */
  function texts(k) {
    const b = k.bands, lo = k.dir === 'low', used = b.filter(x => x != null && x !== ''), last = used[used.length - 1];
    if (k.id === 'csat') {   // a 1-5 score
      const s = v => +(v * 5).toFixed(2);
      return [`${s(b[0])} -5`, ...[1, 2, 3].map(i => (b[i] == null ? 'n/a' : `${s(b[i])}-${+(s(b[i - 1]) - 0.01).toFixed(2)}`)), `<${s(last)}`];
    }
    if (k.unit === 'sec' && k.id === 'dres') {   // minutes and seconds
      const ms = v => `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`;
      return [`< = ${b[0] / 60} Min`, ...[1, 2, 3].map(i => (b[i] == null ? 'N/A' : `${ms(b[i - 1] + 1)} till ${ms(b[i])} M`)), `>${ms(last + 1)} M`];
    }
    if (k.unit === 'pct') return [`${P(b[0])} and above`, ...[1, 2, 3].map(i => (b[i] == null ? 'NIL' : `${P(b[i - 1] - 0.0001)} - ${P(b[i])}`)), `< ${P(last)}`];
    if (lo) return [`< = ${b[0]}`, ...[1, 2, 3].map(i => (b[i] == null ? '-' : `${b[i - 1] + 1} - ${b[i]}`)), `> ${last}`];
    return [`>= ${b[0]}`, ...[1, 2, 3].map(i => (b[i] == null ? 'N/A' : `${b[i]}-${b[i - 1] - 1}`)), `< ${last}`];
  }
  /** a KPI's target as the file writes it (its ranking 5) */
  const target = k => (k.unit === 'pct' ? (k.id === 'csat' ? `>= ${P(k.bands[0])}` : k.bands[0]) : k.dir === 'low' ? `< = ${k.unit === 'sec' && k.id === 'dres' ? `${k.bands[0] / 60} Min` : `${k.bands[0]}${k.unit === 'sec' ? ' Sec' : ''}`}` : `>=${k.bands[0]}`);
  function defsRows(teams, o = {}) {
    const rows = [], shift = new Set(o.shift || []), mark = new Set(o.mark || []);
    for (const [key, card0] of Object.entries(teams)) {
      const card = JSON.parse(JSON.stringify(card0)), pay = card.pay == null ? 1000 : typeof card.pay === 'object' ? card.pay.Virgin : card.pay;
      const block = { title: card.title.replace(' / ', '/'), base: pay, kpis: card.kpis.map(k => ({ name: k.name, target: target(k), weight: k.weight, bands: texts(k) })) };
      if (o.tweak) o.tweak(key, card, block);
      if (!block.kpis) continue;
      const sc = !shift.has(key);   // KPI | Scope | Target | Weight (%) | 5 4 3 2 1, or without the Scope column
      rows.push([block.title]);
      rows.push(block.base == null ? [null, null, 'Ranking'] : [`Monthly (${block.base.toLocaleString('en-US')} SAR)`, null, 'Ranking']);
      rows.push([mark.has(key) ? '`' : 'KPI', ...(sc ? [null] : []), 'Target', 'Weight (%)', 5, 4, 3, 2, 1]);
      for (const k of block.kpis) {
        rows.push([k.name, ...(sc ? ['Virgin & FRiENDi'] : []), k.target, k.weight, ...k.bands]);
        if (k.under) rows.push([null, ...(sc ? [null] : []), null, null, ...k.under]);   // a second line of bands (the adherence %)
      }
      rows.push(['Total:', ...(sc ? [null] : []), null, block.kpis.reduce((a, k) => a + (+k.weight || 0), 0)]);
      rows.push([], [], []);
    }
    return rows;
  }
  root.KpiDefsFix = { defsRows, texts };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.KpiDefsFix;
