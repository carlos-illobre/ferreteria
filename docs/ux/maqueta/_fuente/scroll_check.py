#!/usr/bin/env python3
"""Busca scroll horizontal en todas las pantallas (todos los casos del panel «Estados» no; el normal),
en varios anchos de computadora y de celular. Uso: python3 _fuente/scroll_check.py [--executable-path X]"""
import sys, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
only = [a for a in sys.argv[1:] if not a.startswith("--") and not a.startswith("/")]
exe = sys.argv[sys.argv.index("--executable-path") + 1] if "--executable-path" in sys.argv else None
SIZES = {"desktop": [(1280, 720), (1366, 768), (1536, 864), (1920, 1080)], "phone": [(360, 740), (390, 844), (430, 932)]}
JS = """() => { const out = [];
  if (document.documentElement.scrollWidth > innerWidth + 1) out.push('página: ' + document.documentElement.scrollWidth + ' > ' + innerWidth);
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el); if (!/(auto|scroll)/.test(cs.overflowX)) continue;
    if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0) {
      out.push((el.id ? '#' + el.id : el.tagName.toLowerCase() + '.' + [...el.classList].join('.')) + ': ' + el.scrollWidth + ' > ' + el.clientWidth);
    } }
  return out; }"""
bad = 0
with sync_playwright() as p:
    b = p.chromium.launch(**({"executable_path": exe} if exe else {}))
    for dev, sizes in SIZES.items():
        for f in sorted((ROOT / dev).glob("*/index.html")):
            if only and f.parent.name not in only: continue
            for w, h in sizes:
                for theme in ("light",):
                    pg = b.new_page(viewport={"width": w, "height": h})
                    pg.goto(f.as_uri()); pg.wait_for_timeout(500)
                    r = pg.evaluate(JS); pg.close()
                    if r: bad += 1; print(f"{dev}/{f.parent.name} {w}x{h}:", "; ".join(r[:4]))
    b.close()
print("sin scroll horizontal" if not bad else f"{bad} casos con scroll horizontal"); sys.exit(1 if bad else 0)
