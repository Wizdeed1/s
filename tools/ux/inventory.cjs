// Phase 1 raw material: every toast Undo, every queueWrite, every save that skips it (with the function around it). No app change.
const fs = require('node:fs'), path = require('node:path');
const files = [...fs.readdirSync('js').filter(f => f.endsWith('.js')).map(f => 'js/' + f), ...fs.readdirSync('dt').filter(f => f.endsWith('.js') && !/templates|logos|seed/.test(f)).map(f => 'dt/' + f)];
const fnAt = (lines, i) => {   // the nearest enclosing named function or handler above line i
  for (let k = i; k >= 0 && k > i - 400; k--) {
    const l = lines[k];
    let m = l.match(/^\s*(?:async\s+)?function\s+([\w$]+)\s*\(/) || l.match(/^\s*(?:const|let)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:\([^)]*\)|[\w$]+)\s*=>/) || l.match(/\$\('([\w-]+)'\)\.addEventListener\('(\w+)'/);
    if (m) return m[2] ? `#${m[1]} ${m[2]}` : m[1];
  }
  return '(top level)';
};
const undo = [], qw = [], skip = [], local = [];
for (const f of files) {
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  lines.forEach((l, i) => {
    if (/label: 'Undo'/.test(l)) {
      const msg = (l.match(/toast\((`[^`]*`|'[^']*')/) || lines.slice(Math.max(0, i - 3), i).join(' ').match(/toast\((`[^`]*`|'[^']*')/) || [])[1] || '';
      undo.push({ at: `${f}:${i + 1}`, fn: fnAt(lines, i), msg: msg.replace(/\s+/g, ' ').slice(0, 140) });
    }
    if (/queueWrite\(/.test(l) && !/function queueWrite/.test(l)) {
      for (const m of l.matchAll(/queueWrite\(\s*(`[^`]*`|'[^']*'|[\w$.]+)/g)) qw.push({ at: `${f}:${i + 1}`, fn: fnAt(lines, i), key: m[1].slice(0, 90) });
    }
    if (/\b(?:state\.)?db\.(?:doc|collection)\([^)]*\)\.(?:set|update|delete|add)\(|\.batch\(\)|\.commit\(\)/.test(l) && !/queueWrite\(/.test(l)) {
      const ctx = lines.slice(Math.max(0, i - 2), i + 1).join(' ');
      if (!/queueWrite\(/.test(ctx)) skip.push({ at: `${f}:${i + 1}`, fn: fnAt(lines, i), what: (l.match(/db\.(?:doc|collection)\(([^)]*)\)\.(\w+)/) || ['', l.trim().slice(0, 60), ''])[1].slice(0, 80) + ' .' + ((l.match(/db\.(?:doc|collection)\([^)]*\)\.(\w+)/) || [])[1] || '') });
    }
    if (/localStorage\.setItem\(|sessionStorage\.setItem\(|indexedDB\.open\(|createWritable\(|\.removeEntry\(/.test(l)) local.push({ at: `${f}:${i + 1}`, fn: fnAt(lines, i), what: (l.match(/(localStorage|sessionStorage)\.setItem\(([^,]+)/) || l.match(/(indexedDB\.open|createWritable|removeEntry)\(([^)]*)/) || ['', '', ''])[2].slice(0, 60) });
  });
}
const md = [];
md.push(`# Phase 1 raw material (baseline ${fs.readFileSync((process.env.UX_DIR || 'ux-baseline') + '/BASELINE_COMMIT', 'utf8').trim().slice(0, 7)})`, '');
md.push(`## Toast Undo (${undo.length})`, '', '| # | Where | Function | Toast text |', '|---|---|---|---|', ...undo.map((u, i) => `| U${String(i + 1).padStart(2, '0')} | ${u.at} | ${u.fn} | ${u.msg.replace(/\|/g, '\\|')} |`), '');
md.push(`## queueWrite calls (${qw.length})`, '', '| # | Where | Function | Key |', '|---|---|---|---|', ...qw.map((u, i) => `| Q${String(i + 1).padStart(2, '0')} | ${u.at} | ${u.fn} | ${u.key.replace(/\|/g, '\\|')} |`), '');
md.push(`## Shared-data writes outside queueWrite (${skip.length})`, '', '| # | Where | Function | Record |', '|---|---|---|---|', ...skip.map((u, i) => `| S${String(i + 1).padStart(2, '0')} | ${u.at} | ${u.fn} | ${u.what.replace(/\|/g, '\\|')} |`), '');
md.push(`## Browser storage and files written (${local.length})`, '', '| # | Where | Function | Key |', '|---|---|---|---|', ...local.map((u, i) => `| L${String(i + 1).padStart(2, '0')} | ${u.at} | ${u.fn} | ${u.what.replace(/\|/g, '\\|')} |`), '');
fs.writeFileSync((process.env.UX_DIR || 'ux-baseline') + '/inventory/raw-material.md', md.join('\n'));
console.log('undo', undo.length, 'queueWrite', qw.length, 'outside', skip.length, 'browser storage/files', local.length);
