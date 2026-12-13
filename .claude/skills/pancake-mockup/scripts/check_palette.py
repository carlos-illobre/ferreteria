#!/usr/bin/env python3
"""Revisa una paleta de pancake-mockup: que defina todos los colores y que los contrastes alcancen.

Toda letra pasa 4.5:1 (el texto principal, 7:1) contra el fondo, la tarjeta y un campo, también
el texto apagado (--text-3); la única excepción es la de un botón apagado (--disabled-text).

Uso:
  python check_palette.py kit/palettes/mi-paleta.css      # una paleta propia (claro y oscuro)
  python check_palette.py kit/palettes/*.css              # varias
  python check_palette.py --base kit                      # Lavanda, la de base: tokens.css + theme-dark.css

Para cada modo lista los contrastes (WCAG 2.x) contra su mínimo y las variables de color que
faltan o sobran respecto de tokens.css, y que los colores fijos con
significado (--pay-*) sean los mismos que en la paleta de base. Sale con 1 si algo no alcanza.
"""
import argparse
import re
import sys
from pathlib import Path

# (nombre, texto, fondo, mínimo)
# Toda letra pasa 4.5:1 (el texto principal, 7:1) contra lo que puede tener detrás: el fondo, la
# tarjeta y un campo. La única que queda por debajo, a propósito, es la de un botón apagado
# (--disabled-text), que no se mide.
PAIRS = [
    ("Texto / tarjeta", "ink", "surface", 7.0),
    ("Texto / fondo", "ink", "background", 7.0),
    ("Texto / campo", "ink", "sunken", 7.0),
    ("Secundario / tarjeta", "text-2", "surface", 4.5),
    ("Secundario / fondo", "text-2", "background", 4.5),
    ("Secundario / campo", "text-2", "sunken", 4.5),
    ("Apagado / tarjeta", "text-3", "surface", 4.5),
    ("Apagado / fondo", "text-3", "background", 4.5),
    ("Apagado / campo", "text-3", "sunken", 4.5),
    ("Letra / acción", "on-action", "action", 4.5),
    ("Letra / acción apretada", "on-action", "action-strong", 4.5),
    ("Letra / elegido", "on-selected", "selected", 4.5),
    ("Letra / marca", "on-brand", "brand", 4.5),
    ("Letra / flotante", "on-float", "float", 4.5),
    ("Marca / tarjeta", "brand", "surface", 4.5),
    ("Marca / campo", "brand", "sunken", 4.5),
    ("Marca como texto / tarjeta", "brand-text", "surface", 4.5),
    ("Acción como texto / tarjeta", "action-text", "surface", 4.5),
    ("Bien (texto) / tarjeta", "success-text", "surface", 4.5),
    ("Aviso (texto) / tarjeta", "urgent-text", "surface", 4.5),
    ("Mal (texto) / tarjeta", "error-text", "surface", 4.5),
    ("Bien (texto) / su fondo", "success-text", "success-soft", 4.5),
    ("Aviso (texto) / su fondo", "urgent-text", "urgent-soft", 4.5),
    ("Mal (texto) / su fondo", "error-text", "error-soft", 4.5),
]

# Las que no cambian con la paleta (tokens.css las fija para todas) o no son colores.
NOT_PALETTE = {"knob", "on-signal"}


def blocks(css):
    """Devuelve {selector: {var: valor}} de los bloques que definen variables."""
    out = {}
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    for sel, body in re.findall(r"([^{}]+)\{([^{}]*)\}", css):
        sel = " ".join(sel.split())
        vars_ = dict(re.findall(r"--([\w-]+)\s*:\s*([^;]+);", body))
        if vars_:
            out.setdefault(sel, {}).update({k: v.strip() for k, v in vars_.items()})
    return out


def hex_rgb(v):
    v = v.strip()
    if not re.fullmatch(r"#[0-9a-fA-F]{6}", v):
        return None
    return tuple(int(v[i:i + 2], 16) / 255 for i in (1, 3, 5))


def lum(rgb):
    def ch(c):
        return c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4
    r, g, b = (ch(c) for c in rgb)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b


def ratio(a, b):
    la, lb = lum(a), lum(b)
    return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)


NOT_COLOR = re.compile(r"^(font|s\d+|radius|ease|spring|time|sidebar|nav-h|home-bar|pad)")


def color_names(base_vars):
    """Las variables de color de tokens.css (las que una paleta tiene que redefinir)."""
    return {k for k in base_vars if not NOT_COLOR.match(k) and k not in NOT_PALETTE}


FIXED = re.compile(r"^pay-")  # colores con significado: iguales en todas las paletas


def check_mode(label, values, required, base=None):
    bad = 0
    print(f"  {label}")
    missing = sorted(required - set(values))
    extra = sorted(k for k in set(values) - required - NOT_PALETTE if not NOT_COLOR.match(k))
    for name, fg, bg, minimum in PAIRS:
        a, b = hex_rgb(values.get(fg, "")), hex_rgb(values.get(bg, ""))
        if not a or not b:
            print(f"    ??   {name}: --{fg} o --{bg} no es un #RRGGBB")
            bad += 1
            continue
        r = ratio(a, b)
        ok = r >= minimum
        bad += not ok
        print(f"    {'OK ' if ok else 'MAL'}  {name}: {r:.1f}:1 (mínimo {minimum:g})")
    if missing:
        bad += 1
        print("    MAL  faltan: " + ", ".join("--" + m for m in missing))
    if base:
        moved = sorted(k for k in values if FIXED.match(k) and k in base and values[k].upper() != base[k].upper())
        if moved:
            bad += 1
            print("    MAL  cambian colores fijos con significado (van iguales que en la de base): " + ", ".join("--" + m for m in moved))
    if extra:
        print("    ojo  no están en tokens.css: " + ", ".join("--" + m for m in extra))
    return bad


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("files", nargs="*", help="archivos de paleta (palettes/<id>.css)")
    ap.add_argument("--base", metavar="KIT", help="la carpeta del kit, para revisar la paleta de base")
    ap.add_argument("--tokens", metavar="CSS", help="tokens.css de referencia (si no, se busca al lado)")
    args = ap.parse_args()
    if not args.files and not args.base:
        ap.error("pasá uno o más archivos de paleta, o --base <carpeta del kit>")

    if args.base:
        kit = Path(args.base)
    elif args.tokens:
        kit = Path(args.tokens).resolve().parent
    else:
        kit = Path(args.files[0]).resolve().parent.parent
    tokens = Path(args.tokens) if args.tokens else kit / "tokens.css"
    if not tokens.exists():
        sys.exit(f"No encuentro tokens.css en {tokens}; pasalo con --tokens.")
    base_light = blocks(tokens.read_text(encoding="utf-8")).get(":root", {})
    required = color_names(base_light)

    bad = 0
    base_dark = blocks((kit / "theme-dark.css").read_text(encoding="utf-8")).get('html[data-theme="dark"]', {})
    if args.base:
        dark = blocks((kit / "theme-dark.css").read_text(encoding="utf-8")).get('html[data-theme="dark"]', {})
        print("Lavanda, la paleta de base (tokens.css + theme-dark.css)")
        bad += check_mode("claro", base_light, required)
        bad += check_mode("oscuro", dark, required)

    for f in args.files:
        bl = blocks(Path(f).read_text(encoding="utf-8"))
        light = {k: v for s, d in bl.items() if "data-palette" in s and "data-theme" not in s for k, v in d.items()}
        dark = {k: v for s, d in bl.items() if "data-palette" in s and 'data-theme="dark"' in s for k, v in d.items()}
        print(f)
        if not light or not dark:
            print('  MAL  le falta el bloque html[data-palette="<id>"] o html[data-palette="<id>"][data-theme="dark"]')
            bad += 1
            continue
        bad += check_mode("claro", light, required, base_light)
        bad += check_mode("oscuro", dark, required, base_dark)

    print("\nTodo alcanza." if not bad else f"\n{bad} problema(s).")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
