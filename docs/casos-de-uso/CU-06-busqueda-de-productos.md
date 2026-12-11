# CU-06 — Búsqueda de productos y códigos de barras

**Objetivo:** encontrar cualquier producto en segundos, por texto o escaneando.
**Actores:** cualquier usuario.
**Requisitos:** RF-LP-08 (búsqueda en catálogo), RF-VE-01, RF-VE-10, RF-US-04.
**Dependencias:** CU-04 (dura: catálogo).
**Entrega para otros CU:** un **buscador reutilizable** con dos contextos: venta/conteo y compra (CU-09, CU-11, CU-12).

## Flujo principal
1. El usuario escribe texto (nombre, marca, código, presentación) o escanea con la cámara del celular o de la laptop.
2. El sistema muestra coincidencias con proveedor, presentación, precio de lista y stock (0, cantidad o desconocido).

## Flujos alternativos
- **Código de barras desconocido:** el usuario busca el producto por texto y lo elige; el sistema
  asocia el código a ese producto para siempre.
- **Contexto venta:** no muestra productos no vendibles; muestra discontinuados con stock.
- **Contexto compra:** muestra las ofertas vigentes; no muestra discontinuados.
