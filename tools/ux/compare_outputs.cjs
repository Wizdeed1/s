// The files the suites downloaded before and after a round, compared: a workbook or a deck part by part, an email without its date,
// message id and MIME boundaries, every other file byte for byte (a date in a file's name, the time a file was made and the
// moment a backup was taken are set aside, nothing else). Prints one line per file and the files that differ, with their parts.
// A data export (.mcbak) is locked with a new salt and IV each time: with UX_MCBAK_PW (the made-up password of the datafolder
// suite) both are opened and their records compared; without it, only what the file says outside the lock.
// Usage: [UX_MCBAK_PW=…] node tools/ux/compare_outputs.cjs [before=ux-baseline/outputs] [after=ux-after/outputs]
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), crypto = require('node:crypto');
const A = path.resolve(process.argv[2] || 'ux-baseline/outputs'), B = path.resolve(process.argv[3] || 'ux-after/outputs');
/** the parts of a zip (an .xlsx or a .pptx): name -> Buffer */
function unzip(buf) {
  const out = {}; let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) return null;
  let at = buf.readUInt32LE(e + 16);
  for (let i = 0, n = buf.readUInt16LE(e + 10); i < n; i++) {
    const method = buf.readUInt16LE(at + 10), size = buf.readUInt32LE(at + 20), nl = buf.readUInt16LE(at + 28), xl = buf.readUInt16LE(at + 30), cl = buf.readUInt16LE(at + 32), off = buf.readUInt32LE(at + 42);
    const name = buf.toString('utf8', at + 46, at + 46 + nl), start = off + 30 + buf.readUInt16LE(off + 26) + buf.readUInt16LE(off + 28), data = buf.subarray(start, start + size);
    out[name] = method === 8 ? zlib.inflateRawSync(data) : Buffer.from(data); at += 46 + nl + xl + cl;
  }
  return out;
}
const TS = /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z/g;
/** a data export opened the way the tool does: PBKDF2-SHA256, AES-GCM (the tag at the end), gzip */
function openBak(buf, pw) {
  const f = JSON.parse(buf.toString('utf8')), b64 = x => Buffer.from(x, 'base64');
  if (!pw) return JSON.stringify({ kind: f.kind, v: f.v, n: f.n, gz: f.gz, kdf: f.kdf && f.kdf.name });
  const key = crypto.pbkdf2Sync(pw, b64(f.kdf.salt), f.kdf.iter, 32, 'sha256'), d = b64(f.data), dc = crypto.createDecipheriv('aes-256-gcm', key, b64(f.iv));
  dc.setAuthTag(d.subarray(d.length - 16)); const plain = Buffer.concat([dc.update(d.subarray(0, d.length - 16)), dc.final()]);
  return (f.gz ? zlib.gunzipSync(plain) : plain).toString('utf8').replace(TS, 'TS');
}
const norm = {
  part: (name, b) => b.toString('latin1').replace(TS, 'TS'),   // a time a file was made (docProps, a hidden sheet's "made") is set aside
  // an email without its date, message id and MIME boundaries; an attached workbook by its parts (its zip carries the time it was made)
  eml: b => b.toString('utf8').replace(/^Date: .*$/m, 'Date: X').replace(/^Message-ID: .*$/mi, 'Message-ID: X').replace(/(boundary="?)[^";\r\n]+/g, '$1B').replace(/^--[A-Za-z0-9_=.'-]{8,}(--)?$/gm, '--B$1')
    .replace(/(Content-Transfer-Encoding: base64\r?\n(?:[^\r\n]+\r?\n)*?\r?\n)([A-Za-z0-9+/=\r\n]+)/g, (m, h, data) => {
      const buf = Buffer.from(data.replace(/\s+/g, ''), 'base64'), z = buf.length > 4 && buf[0] === 0x50 && buf[1] === 0x4b ? unzip(buf) : null;
      return z ? h + Object.keys(z).sort().map(n => n + ':' + crypto.createHash('sha256').update(norm.part(n, z[n])).digest('hex')).join('\n') + '\n' : m;
    }),
  text: b => b.toString('utf8').replace(TS, 'TS'),
};
const key = f => f.replace(/^\d{2,3}-/, '').replace(/\d{4}-\d{2}-\d{2}/g, 'DATE');
function files(dir) {
  const L = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => fs.statSync(path.join(dir, f)).isFile()).sort() : [], by = new Map();
  for (const f of L) { const k = key(f); if (!by.has(k)) by.set(k, []); by.get(k).push(f); }
  return by;
}
function diff(fa, fb) {
  const a = fs.readFileSync(fa), b = fs.readFileSync(fb), ext = path.extname(fa).toLowerCase();
  if (a.equals(b)) return [];
  if (ext === '.xlsx' || ext === '.pptx' || ext === '.docx') {
    const za = unzip(a), zb = unzip(b); if (!za || !zb) return ['not a zip'];
    const names = [...new Set([...Object.keys(za), ...Object.keys(zb)])].sort(), out = [];
    for (const n of names) { if (!za[n] || !zb[n]) { out.push(`${n} only ${za[n] ? 'before' : 'after'}`); continue; } if (norm.part(n, za[n]) !== norm.part(n, zb[n])) out.push(n); }
    return out;
  }
  if (ext === '.eml' || (!ext && /^(X-Unsent|MIME-Version|Subject|From|To): /m.test(a.subarray(0, 300).toString('latin1')))) return norm.eml(a) === norm.eml(b) ? [] : ['the email'];   // an email saved without its extension too
  if (ext === '.mcbak') return openBak(a, process.env.UX_MCBAK_PW) === openBak(b, process.env.UX_MCBAK_PW) ? [] : ['the records'];
  if (ext === '.json' || ext === '.csv' || ext === '.html' || ext === '.txt') return norm.text(a) === norm.text(b) ? [] : ['the text'];
  return ['the bytes'];
}
let same = 0, differ = 0, only = 0; const report = [];
const suites = [...new Set([...fs.readdirSync(A), ...(fs.existsSync(B) ? fs.readdirSync(B) : [])])].filter(s => !s.startsWith('_') && fs.existsSync(path.join(A, s)) && fs.statSync(path.join(A, s)).isDirectory()).sort();
/** the folders of a suite that hold its files: files/, else the suite's own folder and its sub-folders (the walker's jobs) */
const dirsOf = s => {
  if (fs.existsSync(path.join(A, s, 'files'))) return ['files'];
  const L = [''], walk = rel => { for (const d of fs.readdirSync(path.join(A, s, rel))) { const r = path.join(rel, d); if (fs.statSync(path.join(A, s, r)).isDirectory() && d !== 'out') { L.push(r); walk(r); } } };
  walk(''); return L;
};
for (const s of suites) {
  for (const sub of dirsOf(s)) {
    const da = path.join(A, s, sub), db = path.join(B, s, sub);
    const fa = files(da), fb = files(db);
    for (const k of [...new Set([...fa.keys(), ...fb.keys()])].sort()) {
      const la = fa.get(k) || [], lb = fb.get(k) || [];
      for (let i = 0; i < Math.max(la.length, lb.length); i++) {
        if (!la[i] || !lb[i]) { only++; report.push(`${s}${sub ? '/' + sub : ''}: ${k} only ${la[i] ? 'before' : 'after'}`); continue; }
        const d = diff(path.join(da, la[i]), path.join(db, lb[i]));
        if (d.length) { differ++; report.push(`${s}${sub ? '/' + sub : ''}: ${k} differs in ${d.slice(0, 8).join(', ')}${d.length > 8 ? ` and ${d.length - 8} more` : ''}`); } else same++;
      }
    }
  }
}
console.log(`${same} files the same, ${differ} different, ${only} on one side only`);
for (const r of report) console.log('  ' + r);
process.exitCode = differ || only ? 1 : 0;
