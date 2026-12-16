"""The logos of the team's weekly template (Beyond One Member Care Review), built into the page for the Weekly Commercial deck
(run when a picture in assets/template changes):
  tpllogos.js   the brands' logos as the template shows them on white (Virgin Mobile, FRiENDi mobile, FRiENDi pay) and the Beyond
                One mark of its cover and last slide, as TplLogos (PNG bytes and their size)
The pictures were taken from the template the WFM analyst sent on 14 December 2026, at their request, and saved again with their
pixels only. The template's stacked Beyond One logo is the one already built in (assets/brand), so it is not here.
No web address anywhere: every picture is data in the page."""
import base64, os, struct
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here)
def png(name):
    b = open(os.path.join(root, 'assets', 'template', name), 'rb').read()
    if b[:8] != b'\x89PNG\r\n\x1a\n': raise SystemExit(name + ' is not a PNG')
    w, h = struct.unpack('>II', b[16:24]); return b, w, h
logos = {k: png(f) for k, f in [('virgin', 'virgin-mobile.png'), ('friendi', 'friendi-mobile.png'), ('fpay', 'friendi-pay.png'), ('mark', 'beyond-one-mark.png')]}
js = ("/* The logos of the team's weekly template (Beyond One Member Care Review) for the Weekly Commercial deck (made by\n"
      '   js/make_tpl_logos.py from assets/template): the brands\' logos on white and the Beyond One mark, as PNG bytes with their size. */\n'
      "'use strict';\nconst TplLogos = (() => {\nconst b = s => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; };\n"
      'const L = {\n' + ''.join("  %s: { w: %d, h: %d, b64: '%s' },\n" % (k, w, h, base64.b64encode(d).decode()) for k, (d, w, h) in logos.items()) +
      '};\n// each picture decoded once and then the same bytes every time, so a deck keeps it once however many slides show it\n'
      "const out = {}; for (const k of Object.keys(L)) { let u = null; out[k] = { w: L[k].w, h: L[k].h, get png() { return u || (u = b(L[k].b64)); }, type: 'png' }; }\n"
      'return out;\n})();\n'
      "if (typeof module !== 'undefined') module.exports = TplLogos;\n")
open(os.path.join(here, 'tpllogos.js'), 'w', encoding='utf-8').write(js)
print('tpllogos.js', len(js), 'bytes')
