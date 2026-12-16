// The kit the UI and UX document and the backend document share: the look of the earlier Word documents (the journeys, the
// functions), the text helpers, tables, notes, pictures (a screenshot as JPEG, a drawn diagram) and the document itself.
// Usage: const K = require('../dockit.cjs'); ... await K.write(out, K.doc({ title, header, children })); await K.close();
// Needs NODE_PATH=$(npm root -g) for docx and Playwright.
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const { Document, Packer, Paragraph, TextRun, HeadingLevel, Table, TableRow, TableCell, WidthType, ShadingType, AlignmentType, LevelFormat,
  ImageRun, Footer, Header, PageNumber, BorderStyle, VerticalAlign } = require('docx');

const INK = '111827', MUTED = '5B6472', ACCENT = '0D76BD', LINE = 'D7DCE3', HEAD = 'EEF2F7', SOFT = 'F6F8FB', W = 9638;

/** text with **bold**, *italic* and `code` */
function runs(text, o = {}) {
  const out = [], re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g; let last = 0, m;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(new TextRun({ text: text.slice(last, m.index), ...o }));
    const t = m[0];
    out.push(t.startsWith('**') ? new TextRun({ text: t.slice(2, -2), bold: true, ...o }) : t.startsWith('`') ? new TextRun({ text: t.slice(1, -1), font: 'Consolas', ...o, size: (o.size || 21) - 2 }) : new TextRun({ text: t.slice(1, -1), italics: true, ...o }));
    last = m.index + t.length;
  }
  if (last < text.length) out.push(new TextRun({ text: text.slice(last), ...o }));
  return out;
}
const P = (text, o = {}) => new Paragraph({ children: runs(text, o.run || {}), spacing: { after: o.after ?? 120, before: o.before ?? 0 }, alignment: o.align, keepNext: o.keepNext });
const H1 = (t, o = {}) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)], pageBreakBefore: o.br !== false });
const H2 = t => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const H3 = t => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] });
const caption = t => P(`*${t}*`, { run: { size: 18, color: MUTED }, after: 160 });
const label = t => new Paragraph({ children: [new TextRun({ text: t, bold: true, color: ACCENT })], spacing: { before: 140, after: 60 }, keepNext: true });
let listN = 0;
const bullets = L => L.map(t => new Paragraph({ children: runs(t), numbering: { reference: 'bul', level: 0 }, spacing: { after: 50 } }));
const steps = L => { const inst = ++listN; return L.map(t => new Paragraph({ children: runs(t), numbering: { reference: 'num', level: 0, instance: inst }, spacing: { after: 50 } })); };
const border = { style: BorderStyle.SINGLE, size: 4, color: LINE }, borders = { top: border, bottom: border, left: border, right: border };
const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }, noBorders = { top: none, bottom: none, left: none, right: none };
function cell(text, w, o = {}) {
  const paras = (Array.isArray(text) ? text : [text]).map(t => new Paragraph({ children: runs(String(t), { size: o.size || 18, color: o.color, bold: o.bold }), spacing: { after: 30 } }));
  return new TableCell({ children: paras, width: { size: w, type: WidthType.DXA }, borders, shading: o.fill ? { fill: o.fill, type: ShadingType.CLEAR, color: 'auto' } : undefined, margins: { top: 60, bottom: 60, left: 100, right: 100 }, verticalAlign: VerticalAlign.TOP });
}
/** a table: the first row is the heading (unless head: false); widths in DXA, summing to the page's width */
function table(rows, widths, o = {}) {
  const sum = widths.reduce((a, b) => a + b, 0); if (sum !== W) throw new Error(`widths ${sum} ≠ ${W}`);
  return new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: widths,
    rows: rows.map((r, i) => new TableRow({ tableHeader: i === 0 && o.head !== false, cantSplit: true,
      children: r.map((c, j) => cell(c, widths[j], i === 0 && o.head !== false ? { bold: true, fill: HEAD } : { fill: o.fills ? o.fills(i, j) : undefined })) })) });
}
/** a two-column card: the left column names, the right one says */
const card = (rows, left = 1700) => table(rows, [left, W - left], { head: false, fills: (i, j) => (j === 0 ? HEAD : undefined) });
const note = (title, lines) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [W], rows: [new TableRow({ children: [new TableCell({ width: { size: W, type: WidthType.DXA }, borders,
  shading: { fill: SOFT, type: ShadingType.CLEAR, color: 'auto' }, margins: { top: 120, bottom: 120, left: 160, right: 160 },
  children: [new Paragraph({ children: [new TextRun({ text: title, bold: true, color: ACCENT })], spacing: { after: 60 } }), ...lines.map(t => new Paragraph({ children: runs(t, { size: 19 }), spacing: { after: 40 } }))] })] })] });
const gap = (n = 120) => new Paragraph({ children: [], spacing: { after: n } });

// ------------------------------------------------------------------------------------------------ pictures
let browser = null;
const page = async () => { if (!browser) browser = await chromium.launch(); return (await browser.newContext({ deviceScaleFactor: 2 })).newPage(); };
async function close() { if (browser) await browser.close(); browser = null; }
/** a drawn diagram (an <svg>) as a picture: { data, type, w, h } */
async function svgShot(svg, w, h) {
  const p = await page(); await p.setViewportSize({ width: w, height: h });
  await p.setContent(`<html><body style="margin:0">${svg}</body></html>`); const data = await p.locator('svg').screenshot({ type: 'png' }); await p.context().close();
  return { data, type: 'png', w, h };
}
/** a screenshot (PNG) as a smaller JPEG for the document: { data, type, w, h } */
async function photo(file, q = 0.86) {
  const png = fs.readFileSync(file), p = await page();
  const r = await p.evaluate(async ([b64, q]) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0);
    return { url: c.toDataURL('image/jpeg', q), w: im.naturalWidth, h: im.naturalHeight };
  }, [png.toString('base64'), q]);
  await p.context().close();
  return { data: Buffer.from(r.url.split(',')[1], 'base64'), type: 'jpg', w: r.w, h: r.h };
}
const pic = (d, w, title) => new ImageRun({ type: d.type, data: d.data, transformation: { width: w, height: Math.round(w * d.h / d.w) }, altText: { title, description: title, name: title } });
/** one picture across the page, centred */
const img = (d, w, title) => new Paragraph({ children: [pic(d, w, title)], spacing: { after: 80 }, alignment: AlignmentType.CENTER, keepNext: true });
/** pictures side by side, each with its caption under it: items [{ d, w, title, cap }] */
function imgRow(items) {
  const cw = Math.floor(W / items.length), widths = items.map((_, i) => (i === items.length - 1 ? W - cw * (items.length - 1) : cw));
  return new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: widths, rows: [new TableRow({ cantSplit: true, children: items.map((it, i) => new TableCell({
    width: { size: widths[i], type: WidthType.DXA }, borders: noBorders, margins: { top: 40, bottom: 40, left: 60, right: 60 },
    children: [new Paragraph({ children: [pic(it.d, it.w, it.title)], alignment: AlignmentType.CENTER, spacing: { after: 60 } }), ...(it.cap ? [new Paragraph({ children: runs(it.cap, { size: 17, color: MUTED, italics: true }), alignment: AlignmentType.CENTER })] : [])] })) })] });
}
// the drawing kit for diagrams
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const box = (x, y, w, h, lines, fill, stroke, o = {}) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${o.rx ?? 12}" fill="${fill}" stroke="${stroke}" stroke-width="1.6"/>` +
  lines.map((t, i) => `<text x="${o.left ? x + 16 : x + w / 2}" y="${y + h / 2 + (i - (lines.length - 1) / 2) * (o.lh || 19) + 6}" text-anchor="${o.left ? 'start' : 'middle'}" font-size="${i === 0 && o.title ? (o.ts || 16) : (o.fs || 15)}" font-weight="${i === 0 && o.title ? 700 : 400}" fill="#111827"${o.mono && i > 0 ? ' font-family="Consolas, monospace"' : ''}>${esc(t)}</text>`).join('');
const DEFS = `<defs><marker id="h" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="#4B5563"/></marker><style>.ar{fill:none;stroke:#4B5563;stroke-width:1.8;marker-end:url(#h)}.ar2{fill:none;stroke:#4B5563;stroke-width:1.8;marker-end:url(#h);marker-start:url(#h)}.dash{fill:none;stroke:#4B5563;stroke-width:1.6;stroke-dasharray:6 5;marker-end:url(#h)}</style></defs>`;
const svgDoc = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Arial, Helvetica, sans-serif">${DEFS}<rect width="${w}" height="${h}" fill="#fff"/>${body}</svg>`;
const txt = (x, y, t, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'middle'}" font-size="${o.fs || 14}" font-weight="${o.b ? 700 : 400}" fill="${o.c || '#374151'}"${o.mono ? ' font-family="Consolas, monospace"' : ''}>${esc(t)}</text>`;

// ------------------------------------------------------------------------------------------------ the document
/** the cover: the name, the title, what it is, who it is for */
function cover(title, lead, extra = []) {
  return [new Paragraph({ children: [], spacing: { before: 2600 } }),
    new Paragraph({ children: [new TextRun({ text: 'Cadence', bold: true, size: 64, color: INK })], spacing: { after: 120 } }),
    new Paragraph({ children: [new TextRun({ text: title, size: 40, color: ACCENT })], spacing: { after: 360 } }),
    P(lead, { run: { size: 24, color: MUTED }, after: 240 }),
    P('Member Care · Beyond One (Virgin Mobile, FRiENDi mobile, FRiENDi pay) · December 2026', { run: { size: 20, color: MUTED }, after: 120 }),
    ...extra.map(t => P(t, { run: { size: 18, color: MUTED, italics: true } }))];
}
function doc({ title, description, header, children }) {
  return new Document({
    creator: 'Cadence', title, description,
    styles: {
      default: { document: { run: { font: 'Calibri', size: 21, color: INK } } },
      paragraphStyles: [
        { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Calibri', size: 34, bold: true, color: INK }, paragraph: { spacing: { before: 240, after: 160 }, keepNext: true, outlineLevel: 0 } },
        { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Calibri', size: 26, bold: true, color: ACCENT }, paragraph: { spacing: { before: 300, after: 80 }, keepNext: true, outlineLevel: 1 } },
        { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true, run: { font: 'Calibri', size: 22, bold: true, color: INK }, paragraph: { spacing: { before: 160, after: 80 }, keepNext: true, outlineLevel: 2 } },
      ],
    },
    numbering: { config: [
      { reference: 'bul', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 400, hanging: 260 } } } }] },
      { reference: 'num', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 420, hanging: 300 } } } }] },
    ] },
    sections: [{
      properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } },
      headers: { default: new Header({ children: [new Paragraph({ children: [new TextRun({ text: header, size: 16, color: MUTED })], alignment: AlignmentType.RIGHT })] }) },
      footers: { default: new Footer({ children: [new Paragraph({ children: [new TextRun({ text: 'Made-up names and numbers only · Page ', size: 16, color: MUTED }), new TextRun({ children: [PageNumber.CURRENT], size: 16, color: MUTED })], alignment: AlignmentType.RIGHT })] }) },
      children: children.flat(Infinity),
    }],
  });
}
async function write(out, d) {
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, await Packer.toBuffer(d));
  return Math.round(fs.statSync(out).size / 1024);
}

module.exports = { INK, MUTED, ACCENT, LINE, HEAD, SOFT, W, runs, P, H1, H2, H3, caption, label, bullets, steps, cell, table, card, note, gap,
  svgShot, photo, img, imgRow, box, DEFS, svgDoc, txt, esc, cover, doc, write, close, Paragraph, TextRun, HeadingLevel };
