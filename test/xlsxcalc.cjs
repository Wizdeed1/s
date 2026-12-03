// A workbook read back for the tests (test/mci.test.cjs, test/mcibook.cjs): its parts, its sheets and cells, and a small evaluator
// for the formulas Cadence writes (VLOOKUP, SUM, AVERAGE, COUNT, COUNTIF, MIN, MAX, IF, ROUND, ROUNDDOWN, ROUNDUP, + - * / ^ &, the
// comparisons) that works out every formula and compares it with the value written with it. Nothing here reads real data.
const zlib = require('node:zlib');

/** the files of a zip: name -> text */
function unzip(buf) {
  const out = {}; let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  let at = buf.readUInt32LE(e + 16);
  for (let i = 0, n = buf.readUInt16LE(e + 10); i < n; i++) {
    const method = buf.readUInt16LE(at + 10), size = buf.readUInt32LE(at + 20), nl = buf.readUInt16LE(at + 28), xl = buf.readUInt16LE(at + 30), cl = buf.readUInt16LE(at + 32), off = buf.readUInt32LE(at + 42);
    const name = buf.toString('utf8', at + 46, at + 46 + nl), start = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28), data = buf.subarray(start, start + size);
    out[name] = (method === 8 ? zlib.inflateRawSync(data) : data).toString('utf8'); at += 46 + nl + xl + cl;
  }
  return out;
}
/** well formed enough for Excel: every tag closed in order, every attribute quoted */
function wellFormed(xml) {
  const stack = [], re = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+="[^"]*")*)\s*(\/?)>|<\?[^?]*\?>|<!\[CDATA\[[\s\S]*?\]\]>/g;
  let m, last = 0;
  while ((m = re.exec(xml))) {
    if (/[<>]/.test(xml.slice(last, m.index))) return false;
    last = re.lastIndex;
    if (!m[2]) continue;
    if (m[1]) { if (stack.pop() !== m[2]) return false; } else if (!m[4]) stack.push(m[2]);
  }
  return !stack.length && !/[<>]/.test(xml.slice(last)) && !/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(xml);   // and no bare &
}
const unesc = s => s.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attrs = s => Object.fromEntries([...s.matchAll(/([\w:]+)="([^"]*)"/g)].map(m => [m[1], unesc(m[2])]));
const colN = s => [...s].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
const colL = n => { let s = ''; for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s; return s; };

/** the workbook as sheets in order: { name, xml, cells: Map(ref -> { v, f }), maxRow, merges } */
function book(Z) {
  const tgt = {}; for (const m of Z['xl/_rels/workbook.xml.rels'].matchAll(/<Relationship\s([^>]*?)\/?>/g)) { const a = attrs(m[1]); tgt[a.Id] = a.Target; }
  return [...Z['xl/workbook.xml'].matchAll(/<sheet\s([^>]*?)\/>/g)].map(m => {
    const a = attrs(m[1]), t = tgt[a['r:id']], p = t.startsWith('/') ? t.slice(1) : 'xl/' + t.replace(/^\.\//, ''), xml = Z[p], cells = new Map(); let maxRow = 0;
    for (const c of xml.matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ca = attrs(c[1]), inner = c[2] || '', f = (inner.match(/<f>([\s\S]*?)<\/f>/) || [])[1], vt = (inner.match(/<v>([\s\S]*?)<\/v>/) || [])[1], it = (inner.match(/<t[^>]*>([\s\S]*?)<\/t>/) || [])[1];
      const v = ca.t === 'inlineStr' ? unesc(it ?? '') : ca.t === 'str' ? unesc(vt ?? '') : ca.t === 'b' ? vt === '1' : vt == null ? null : +vt;
      cells.set(ca.r, { v, f: f == null ? null : unesc(f), s: ca.s });
      maxRow = Math.max(maxRow, +ca.r.replace(/^[A-Z]+/, ''));
    }
    return { name: a.name, xml, cells, maxRow, merges: [...xml.matchAll(/<mergeCell ref="([^"]+)"/g)].map(x => x[1]) };
  });
}

// ---------------------------------------------------------------- a small evaluator for the formulas the workbook writes
const TOK = /\s*(?:('(?:[^']|'')+'|[A-Za-z_][\w.]*)!(\$?[A-Z]+\$?\d*(?::\$?[A-Z]+\$?\d*)?)|(\$?[A-Z]+\$?\d+(?::\$?[A-Z]+\$?\d+)?|[A-Z]+:[A-Z]+)(?![\w(])|(\d+(?:\.\d+)?(?:E[+-]?\d+)?)|"((?:[^"]|"")*)"|(TRUE|FALSE)(?![\w(])|([A-Za-z_][\w.]*)\(|(<=|>=|<>|[-+*/^&=<>(),]))/y;
function parse(src) {
  const T = []; TOK.lastIndex = 0; let m;
  while (TOK.lastIndex < src.length) {
    const at = TOK.lastIndex; if (!src.slice(at).trim()) break;
    m = TOK.exec(src); if (!m) throw new Error(`cannot read "${src}" at ${at}`);
    if (m[2]) T.push({ k: 'ref', sh: m[1].startsWith("'") ? m[1].slice(1, -1).replace(/''/g, "'") : m[1], a: m[2] });
    else if (m[3]) T.push({ k: 'ref', sh: null, a: m[3] });
    else if (m[4]) T.push({ k: 'lit', v: +m[4] });
    else if (m[5] != null) T.push({ k: 'lit', v: m[5].replace(/""/g, '"') });
    else if (m[6]) T.push({ k: 'lit', v: m[6] === 'TRUE' });
    else if (m[7]) T.push({ k: 'fn', v: m[7].toUpperCase() });
    else T.push({ k: 'op', v: m[8] });
  }
  let i = 0;
  const is = v => T[i] && T[i].k === 'op' && T[i].v === v, need = v => { if (!is(v)) throw new Error(`"${v}" expected in ${src}`); i++; };
  const bin = (next, ops) => () => { let a = next(); while (T[i] && T[i].k === 'op' && ops.includes(T[i].v)) { const op = T[i++].v; a = { op, a, b: next() }; } return a; };
  const prim = () => {
    const t = T[i++]; if (!t) throw new Error('unexpected end of ' + src);
    if (t.k === 'lit') return { lit: t.v };
    if (t.k === 'ref') return { ref: t };
    if (t.k === 'fn') { const args = []; if (!is(')')) { args.push(cmp()); while (is(',')) { i++; args.push(cmp()); } } need(')'); return { fn: t.v, args }; }
    if (t.k === 'op' && t.v === '(') { const e = cmp(); need(')'); return e; }
    if (t.k === 'op' && t.v === '-') return { op: 'neg', a: prim() };
    throw new Error(`unexpected ${t.v} in ${src}`);
  };
  const pow = bin(prim, ['^']), mul = bin(pow, ['*', '/']), add = bin(mul, ['+', '-', '&']), cmp = bin(add, ['=', '<', '>', '<=', '>=', '<>']);
  const e = cmp(); if (i < T.length) throw new Error('left over in ' + src); return e;
}
const ERR = e => ({ err: e }), isErr = v => v && typeof v === 'object' && 'err' in v;
function evaluator(sheets) {
  const by = new Map(sheets.map(s => [s.name, s])), memo = new Map(), busy = new Set();
  const cell = (sh, ref) => {
    const k = sh + '!' + ref; if (memo.has(k)) return memo.get(k);
    if (busy.has(k)) throw new Error('circular: ' + k);
    const S = by.get(sh); if (!S) throw new Error('no sheet ' + sh);
    const c = S.cells.get(ref); busy.add(k);
    const v = !c ? null : c.f ? run(parse(c.f), sh) : c.v; busy.delete(k); memo.set(k, v); return v;
  };
  const rng = (t, sh0) => {
    const sh = t.sh || sh0, [a, b = a] = t.a.replace(/\$/g, '').split(':'), p = x => { const m = /^([A-Z]+)(\d*)$/.exec(x); return [colN(m[1]), m[2] ? +m[2] : null]; };
    const [c1, r1] = p(a), [c2, r2] = p(b); if (!by.has(sh)) throw new Error('no sheet ' + sh);
    return { sh, c1, c2, r1: r1 ?? 1, r2: r2 ?? by.get(sh).maxRow };
  };
  const vals = R => { const out = []; for (let r = R.r1; r <= R.r2; r++) for (let c = R.c1; c <= R.c2; c++) out.push(cell(R.sh, colL(c) + r)); return out; };
  const nums = (args, sh) => args.flatMap(a => (a.ref ? vals(rng(a.ref, sh)).filter(v => typeof v === 'number') : [num(run(a, sh))]));
  const num = v => (isErr(v) ? v : v == null || v === '' ? 0 : typeof v === 'boolean' ? +v : typeof v === 'number' ? v : Number.isFinite(+v) ? +v : ERR('#VALUE!'));
  const rnd = (x, n, how) => { const f = Math.pow(10, n), a = +(Math.abs(x) * f).toPrecision(15); return Math.sign(x) * Math[how](a) / f; };
  const like = (v, crit) => { if (typeof v !== 'string') return false; const w = crit.endsWith('*'), c = (w ? crit.slice(0, -1) : crit).toLowerCase(); return w ? v.toLowerCase().startsWith(c) : v.toLowerCase() === c; };
  function run(e, sh) {
    if ('lit' in e) return e.lit;
    if (e.ref) { const R = rng(e.ref, sh); if (R.r1 !== R.r2 || R.c1 !== R.c2) return ERR('#VALUE!'); return cell(R.sh, colL(R.c1) + R.r1); }
    if (e.op === 'neg') { const a = num(run(e.a, sh)); return isErr(a) ? a : -a; }
    if (e.op) {
      const a = run(e.a, sh), b = run(e.b, sh); if (isErr(a)) return a; if (isErr(b)) return b;
      if (e.op === '&') return `${a ?? ''}${b ?? ''}`;
      if (['=', '<', '>', '<=', '>=', '<>'].includes(e.op)) { const x = typeof a === 'string' ? a.toLowerCase() : num(a), y = typeof b === 'string' ? b.toLowerCase() : num(b); return { '=': x === y, '<': x < y, '>': x > y, '<=': x <= y, '>=': x >= y, '<>': x !== y }[e.op]; }
      const x = num(a), y = num(b); if (isErr(x)) return x; if (isErr(y)) return y;
      if (e.op === '/' && y === 0) return ERR('#DIV/0!');
      return { '+': x + y, '-': x - y, '*': x * y, '/': x / y, '^': Math.pow(x, y) }[e.op];
    }
    const A = e.args;
    switch (e.fn) {
      case 'SUM': { const v = nums(A, sh); return v.find(isErr) || v.reduce((s, x) => s + x, 0); }
      case 'AVERAGE': { const v = nums(A, sh); return v.find(isErr) || (v.length ? v.reduce((s, x) => s + x, 0) / v.length : ERR('#DIV/0!')); }
      case 'COUNT': return A.flatMap(a => (a.ref ? vals(rng(a.ref, sh)) : [run(a, sh)])).filter(v => typeof v === 'number').length;
      case 'COUNTIF': { const crit = String(run(A[1], sh)); return vals(rng(A[0].ref, sh)).filter(v => like(v, crit)).length; }
      case 'MIN': case 'MAX': { const v = nums(A, sh); return v.find(isErr) || (v.length ? Math[e.fn.toLowerCase()](...v) : 0); }
      case 'ROUND': case 'ROUNDDOWN': case 'ROUNDUP': { const x = num(run(A[0], sh)), n = num(run(A[1], sh)); return isErr(x) ? x : rnd(x, n, { ROUND: 'round', ROUNDDOWN: 'floor', ROUNDUP: 'ceil' }[e.fn]); }
      case 'IF': { const c = run(A[0], sh); return isErr(c) ? c : c && c !== 0 ? run(A[1], sh) : A[2] ? run(A[2], sh) : false; }
      case 'VLOOKUP': {
        const want = run(A[0], sh), R = rng(A[1].ref, sh), n = num(run(A[2], sh));
        for (let r = R.r1; r <= R.r2; r++) {
          const v = cell(R.sh, colL(R.c1) + r);
          if (v != null && (typeof want === 'number' ? v === want : typeof v === 'string' && String(want).toLowerCase() === v.toLowerCase())) return cell(R.sh, colL(R.c1 + n - 1) + r);
        }
        return ERR('#N/A');
      }
      default: throw new Error('no function ' + e.fn);
    }
  }
  return { cell, formula: (f, sh) => run(parse(f), sh) };
}
const near = (a, b) => (typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)) : (a ?? '') === (b ?? ''));
/** every formula in the workbook against the value written with it: [count, the ones that differ] */
function recheck(sheets) {
  const E = evaluator(sheets), bad = []; let n = 0;
  for (const s of sheets) for (const [ref, c] of s.cells) {
    if (!c.f) continue; n++;
    let v; try { v = E.formula(c.f, s.name); } catch (e) { bad.push(`${s.name}!${ref} =${c.f}: ${e.message}`); continue; }
    if (isErr(v) || !near(v, c.v)) bad.push(`${s.name}!${ref} =${c.f}: written ${JSON.stringify(c.v)}, works out to ${JSON.stringify(v)}`);
  }
  return [n, bad];
}

module.exports = { unzip, wellFormed, book, evaluator, recheck, colL, colN };
