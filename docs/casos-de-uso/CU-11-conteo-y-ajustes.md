# CU-11 — Conteo y ajustes de inventario

**Objetivo:** ir inventariando de a poco en los ratos libres y corregir el stock.
**Actores:** vendedor.
**Requisitos:** RF-IN-04, RF-IN-05, RF-IN-06, RF-IN-07, RF-IN-08, RF-IN-10, RF-IN-12, RF-IN-13.
**Dependencias:** CU-06, CU-08 (duras); CU-03 (dura).

## Flujos
- **Contar:** busca o escanea el producto (CU-06), ingresa la cantidad con el teclado; el producto
  queda inventariado y sigue en pantalla, con lo guardado, hasta elegir el próximo. Opcional: ubicación en el local y stock mínimo. Se sugieren primero los productos
  más vendidos que todavía no se contaron.
- **Corregir lo recién guardado:** escribe otra cantidad y guarda de nuevo (RF-IN-04).
- **Dar de baja:** elige producto, cantidad y motivo (rotura, vencimiento, uso propio u otro,
  escrito a mano).
- **Ver el avance:** % de lo vendido en los últimos N días que ya está inventariado, cantidad de
  productos inventariados y valor de su stock.

## Anomalías que genera
Diferencia en el conteo de un producto ya inventariado.

## Parámetros
Días considerados en el avance del inventario.
