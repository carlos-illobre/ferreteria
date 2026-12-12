#!/usr/bin/env python3
"""Arma desktop/<id>/index.html y phone/<id>/index.html desde _fuente/pantallas/<id>.html.

Cada fuente tiene bloques separados por marcas de una línea:
  <!--@meta key="valor" ...-->   title, task, section, tab, crumb (computadora), back (celular), frame
  <!--@style-->    CSS de la pantalla (solo variables)
  <!--@actions-->  contenido de <template id="header-actions">
  <!--@desktop-->  contenido de <main> en la computadora
  <!--@phone-->    contenido de <main> en el celular (si falta, el de la computadora)
  <!--@bar-->      contenido de <template id="action-bar"> (celular)
  <!--@script-->   JS de la pantalla (los dos; Mock.phone dice cuál)
  <!--@dscript--> / <!--@pscript-->  JS solo de uno
"""
import re, sys, pathlib, html

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "_fuente" / "pantallas"

def parse(text):
    blocks, cur = {}, None
    meta = {}
    for line in text.splitlines(keepends=True):
        m = re.match(r"\s*<!--@(\w+)(.*?)-->\s*$", line)
        if m:
            cur = m.group(1)
            if cur == "meta":
                meta.update(dict(re.findall(r'(\w+)="([^"]*)"', m.group(2))))
                cur = None
            else:
                blocks.setdefault(cur, "")
            continue
        if cur:
            blocks[cur] += line
    return meta, blocks

def page(sid, meta, b, device):
    phone = device == "phone"
    attrs = [f'data-screen="{sid}"', f'data-title="{html.escape(meta.get("title",""))}"']
    for k in ("section", "tab", "frame"):
        if meta.get(k): attrs.append(f'data-{k}="{meta[k]}"')
    if phone and meta.get("back"): attrs.append(f'data-back="{meta["back"]}"')
    if not phone and meta.get("crumb"): attrs.append(f'data-crumb="{meta["crumb"]}"')
    if phone: attrs.insert(0, 'class="phone"')
    main = (b.get("phone") if phone and b.get("phone") is not None else b.get("desktop", ""))
    js = b.get("script", "") + (b.get("pscript", "") if phone else b.get("dscript", ""))
    out = f"""<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1{', viewport-fit=cover' if phone else ''}">
<title>{html.escape(meta.get("title",""))} · Ferrebress · {'celular' if phone else 'computadora'}</title>
<!-- Generado por _fuente/build.py desde _fuente/pantallas/{sid}.html: no editar a mano.
     La tarea, en una línea: {html.escape(meta.get("task",""))} -->
<script src="../../kit/theme.js?v={V}"></script>
<link rel="stylesheet" href="../../kit/kit.css?v={V}">
<link rel="icon" href="../../marca/isotipo-chico.svg">
<link rel="stylesheet" href="../../fb.css?v={V}">
<script src="../../fb.js?v={V}"></script>
<style>
{b.get("style","").strip()}
</style>
</head>
<body {' '.join(attrs)}>
<template id="header-actions">
{b.get("actions","").strip()}
</template>
<main id="screen">
{main.strip()}
</main>
"""
    if phone and b.get("bar", "").strip():
        out += f'<template id="action-bar">\n{b["bar"].strip()}\n</template>\n'
    out += f"""<script src="../../app.js?v={V}"></script>
<script src="../../kit/icons.js?v={V}"></script>
<script src="../../kit/{'phone-frame' if phone else 'frame'}.js?v={V}"></script>
<script>
{js.strip()}
</script>
</body>
</html>
"""
    return out

def version():
    """Marca de versión de los estilos y scripts compartidos: cambia cuando cambia alguno, así el navegador
    no mezcla una página nueva con un estilo viejo guardado."""
    import hashlib
    h = hashlib.sha1()
    for f in sorted(list((ROOT / "kit").glob("*.css")) + list((ROOT / "kit").glob("*.js")) + [ROOT / "fb.css", ROOT / "fb.js", ROOT / "app.js"]):
        h.update(f.read_bytes())
    return h.hexdigest()[:8]

V = version()

def main():
    only = sys.argv[1:]
    for f in sorted(SRC.glob("*.html")):
        sid = f.stem
        if only and sid not in only: continue
        meta, b = parse(f.read_text(encoding="utf-8"))
        for dev in ("desktop", "phone"):
            d = ROOT / dev / sid
            d.mkdir(parents=True, exist_ok=True)
            (d / "index.html").write_text(page(sid, meta, b, dev), encoding="utf-8")
        print("ok", sid)

if __name__ == "__main__":
    main()
