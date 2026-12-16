// The audit's raw view: each toast Undo's closure (the fn given with label 'Undo'), with the patterns that matter in a long history.
const fs = require('node:fs');
const files = fs.readdirSync('js').filter(f => f.endsWith('.js')).map(f => 'js/' + f);
const out = [];
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8'), lines = src.split('\n');
  let idx = -1;
  while ((idx = src.indexOf("label: 'Undo'", idx + 1)) >= 0) {
    const line = src.slice(0, idx).split('\n').length;
    // the closure: from "fn:" after the label to its balanced end
    let s = src.indexOf('fn:', idx); if (s < 0 || s - idx > 200) { out.push({ at: `${f}:${line}`, body: '(fn not next to the label)' }); continue; }
    let i = src.indexOf('=>', s) + 2; while (src[i] === ' ') i++;
    let body = '';
    if (src[i] === '{') { let d = 0, j = i; for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } } body = src.slice(i, j + 1); }
    else { let d = 0, j = i; for (; j < src.length; j++) { const c = src[j]; if ('([{'.includes(c)) d++; else if (')]}'.includes(c)) { if (!d) break; d--; } else if (c === ',' && !d) break; } body = src.slice(i, j); }
    const flags = [];
    if (/state\.form\b|state\.form\./.test(body)) flags.push('writes the open form');
    if (/openId\s*===|\$\('d[A-Z]\w+'\)\.hidden|isOpen\(/.test(body)) flags.push('branches on the open drawer');
    if (/splice\(\s*\w+\s*,/.test(body)) flags.push('index captured');
    if (/state\.ws\b|state\.wfmTab|state\.step\b/.test(body)) flags.push('depends on the page');
    if (/\bold\b|\bprev\b|\bbefore\b|\bwas\b|snapshot|\bsnap\b/.test(body)) flags.push('puts back a captured copy');
    if (/restorePeople\(/.test(body)) flags.push('restorePeople (same ids)');
    if (/addPerson\(/.test(body)) flags.push('addPerson (a new id)');
    if (/updatePerson\(\s*[\w.]+\._id|updatePerson\(\s*\w+\s*,/.test(body)) flags.push('person by id');
    if (/queueWrite\(|\.set\(|\.update\(|\.delete\(/.test(body)) flags.push('writes directly');
    out.push({ at: `${f}:${line}`, flags: flags.join('; ') || '-', body: body.replace(/\s+/g, ' ').slice(0, 260) });
  }
}
fs.writeFileSync((process.env.UX_DIR || 'ux-baseline') + '/inventory/closures.md', ['# The toast Undo closures (raw)', '', '| Where | Patterns | The closure (start) |', '|---|---|---|', ...out.map(o => `| ${o.at} | ${o.flags} | \`${(o.body || '').replace(/\|/g, '\\|').replace(/`/g, "'")}\` |`)].join('\n') + '\n');
const C = {}; out.forEach(o => (o.flags || '').split('; ').forEach(x => { C[x] = (C[x] || 0) + 1; }));
console.log(out.length, 'closures', JSON.stringify(C));
