#!/usr/bin/env python3
"""Captura cada pantalla de una maqueta pancake-mockup en modo claro y oscuro.

Para cada página abre file://…?theme=light y ?theme=dark (más ?palette=… si se
pide), espera las letras, toma la captura del tamaño del dispositivo, la
comprime a menos de --max-kb y junta los errores de la consola y de la página.
Termina con código 1 si hubo algún error, así sirve de control antes de entregar.

Uso:
  python screenshots.py maqueta/                     # todas las index.html y *.html de adentro
  python screenshots.py maqueta/desktop/orders/index.html maqueta/phone/orders/index.html
  python screenshots.py kit/showcase.html --device desktop --palette clay --out /tmp/capturas

Dispositivo: «auto» (por defecto) elige el celular (390 × 844) si la ruta tiene
«phone», «mobile» o «celular», o si la página tiene <body class="phone">; si no,
la computadora (1366 × 768). --device desktop|phone lo fuerza.

Dónde quedan: al lado de cada página, screenshot.png (claro) y screenshot-dark.png
(oscuro); con --palette, screenshot-<paleta>.png y screenshot-<paleta>-dark.png.
Con --out, en esa carpeta, con el nombre de la página adelante.

Chromium: el de Playwright (`playwright install chromium`) o uno propio con
--executable-path o la variable PLAYWRIGHT_CHROMIUM (en la nube de Claude Code:
/opt/pw-browsers/chromium, que se usa solo si existe y no se dijo otro).
Necesita: pip install playwright pillow
"""
import argparse
import io
import os
import re
import sys
from pathlib import Path

try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover
    sys.exit("Falta Playwright: pip install playwright && python -m playwright install chromium")
try:
    from PIL import Image
except ImportError:  # pragma: no cover
    sys.exit("Falta Pillow: pip install pillow")

SIZES = {"desktop": (1366, 768), "phone": (390, 844)}
CLOUD_CHROMIUM = "/opt/pw-browsers/chromium"
PHONE_HINT = re.compile(r"(^|[\\/_.-])(phone|mobile|celular|movil|móvil)([\\/_.-]|$)", re.I)


def find_pages(targets):
    pages = []
    for t in targets:
        p = Path(t).resolve()
        if p.is_dir():
            found = sorted(x for x in p.rglob("*.html") if "node_modules" not in x.parts)
            # dentro de una carpeta de pantalla, solo su index.html
            found = [x for x in found if x.name == "index.html" or not (x.parent / "index.html").exists()]
            pages.extend(found)
        elif p.is_file():
            pages.append(p)
        else:
            print(f"No existe: {t}", file=sys.stderr)
    seen, out = set(), []
    for p in pages:
        if p not in seen:
            seen.add(p)
            out.append(p)
    return out


def device_for(page_path, forced):
    if forced != "auto":
        return forced
    if PHONE_HINT.search(str(page_path)):
        return "phone"
    try:
        head = page_path.read_text(encoding="utf-8", errors="ignore")[:20000]
        if re.search(r'<body[^>]*class="[^"]*\bphone\b', head):
            return "phone"
    except OSError:
        pass
    return "desktop"


def compress(png_bytes, max_kb):
    """Devuelve (bytes, nota). Primero el PNG optimizado; si pasa del tope, menos colores."""
    img = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    best = None
    for colors in (None, 256, 192, 128, 96, 64, 48, 32):
        buf = io.BytesIO()
        if colors is None:
            img.save(buf, "PNG", optimize=True)
        else:
            img.quantize(colors=colors, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(buf, "PNG", optimize=True)
        data = buf.getvalue()
        best = (data, "color completo" if colors is None else f"{colors} colores")
        if len(data) <= max_kb * 1024:
            return best
    return best[0], best[1] + f" (sigue pasando de {max_kb} KB)"


def chromium_path(arg):
    if arg:
        return arg
    env = os.environ.get("PLAYWRIGHT_CHROMIUM")
    if env:
        return env
    if os.path.exists(CLOUD_CHROMIUM):
        return CLOUD_CHROMIUM
    return None  # el Chromium que instaló Playwright


def main():
    ap = argparse.ArgumentParser(description="Capturas claras y oscuras de una maqueta pancake-mockup.")
    ap.add_argument("targets", nargs="+", help="páginas .html o carpetas")
    ap.add_argument("--device", choices=["auto", "desktop", "phone"], default="auto")
    ap.add_argument("--palette", default=None, help="lavender (Lavanda, la de arranque), clay, steel, forest o una propia")
    ap.add_argument("--query", default="", help="más parámetros para la dirección, por ejemplo case=empty")
    ap.add_argument("--modes", default="light,dark", help="light, dark o los dos (por defecto)")
    ap.add_argument("--out", default=None, help="carpeta donde dejar las capturas (por defecto, al lado de cada página)")
    ap.add_argument("--full-page", action="store_true", help="toda la página y no solo lo que entra en la pantalla")
    ap.add_argument("--max-kb", type=int, default=150, help="peso máximo de cada captura (por defecto 150)")
    ap.add_argument("--wait", type=int, default=450, help="ms de espera después de cargar (las animaciones)")
    ap.add_argument("--executable-path", default=None, help="el Chromium a usar (o PLAYWRIGHT_CHROMIUM)")
    args = ap.parse_args()

    pages = find_pages(args.targets)
    if not pages:
        sys.exit("No encontré páginas .html.")
    modes = [m.strip() for m in args.modes.split(",") if m.strip() in ("light", "dark")]
    out_dir = Path(args.out).resolve() if args.out else None
    if out_dir:
        out_dir.mkdir(parents=True, exist_ok=True)

    problems = 0
    with sync_playwright() as pw:
        exe = chromium_path(args.executable_path)
        browser = pw.chromium.launch(executable_path=exe) if exe else pw.chromium.launch()
        for page_path in pages:
            dev = device_for(page_path, args.device)
            w, h = SIZES[dev]
            for mode in modes:
                ctx = browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1,
                                          color_scheme=mode, reduced_motion="reduce",
                                          has_touch=dev == "phone", is_mobile=False)
                page = ctx.new_page()
                errors = []
                page.on("console", lambda m: errors.append(f"consola [{m.type}] {m.text}") if m.type in ("error", "warning") else None)
                page.on("pageerror", lambda e: errors.append(f"error de la página: {e}"))
                page.on("requestfailed", lambda r: errors.append(f"no cargó: {r.url} ({r.failure})"))
                q = [f"theme={mode}"]
                if args.palette:
                    q.append(f"palette={args.palette}")
                if args.query:
                    q.append(args.query.lstrip("?&"))
                url = page_path.as_uri() + "?" + "&".join(q)
                try:
                    page.goto(url, wait_until="load")
                    page.evaluate("document.fonts ? document.fonts.ready.then(() => true) : true")
                    page.wait_for_timeout(args.wait)
                    shot = page.screenshot(full_page=args.full_page)
                except Exception as e:  # noqa: BLE001
                    errors.append(f"no se pudo abrir: {e}")
                    shot = None
                ctx.close()

                suffix = (f"-{args.palette}" if args.palette else "") + ("-dark" if mode == "dark" else "")
                if out_dir:
                    stem = page_path.parent.name if page_path.name == "index.html" else page_path.stem
                    target = out_dir / f"{stem}-{dev}{suffix}.png"
                else:
                    target = page_path.parent / (f"screenshot{suffix}.png" if page_path.name == "index.html" else f"{page_path.stem}-screenshot{suffix}.png")
                note = ""
                if shot:
                    data, note = compress(shot, args.max_kb)
                    target.write_bytes(data)
                    kb = len(data) / 1024
                    flag = "" if kb <= args.max_kb else "  ← PASA DEL TOPE"
                    print(f"{'OK ' if not errors else 'ERR'} {dev:7} {mode:5} {kb:6.1f} KB  {target}  ({note}){flag}")
                    if kb > args.max_kb:
                        problems += 1
                for e in errors:
                    print(f"      {e}")
                problems += len(errors)
        browser.close()

    if problems:
        print(f"\n{problems} problema(s): revisá la consola de las páginas marcadas.")
        sys.exit(1)
    print(f"\nListo: {len(pages)} página(s), sin errores en la consola.")


if __name__ == "__main__":
    main()
