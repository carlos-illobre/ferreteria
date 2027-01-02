# CU-08 — Stock y valorización

**Objetivo:** llevar el stock de cada producto a partir de sus movimientos y saber cuánto vale.
**Actores:** — (servicio usado por CU-09 a CU-13).
**Requisitos:** RF-IN-01, RF-IN-02, RF-IN-03, RF-IN-09.
**Dependencias:** CU-04 (dura: productos).

## Reglas
1. El stock solo cambia por movimientos: venta (−), devolución (+), recepción (+), conteo (= valor
   contado), baja (−). Cada movimiento guarda origen, fecha y usuario.
2. Estado: **no inventariado** (desconocido) hasta el primer conteo; después **inventariado**.
3. Compra por caja, stock y venta por unidad: unidades por caja de la lista. El stock va en la unidad de venta; al cambiarla se
   convierte, con un movimiento (RF-VE-18).
4. Valorización a **costo de reposición actual** (último costo conocido).

## Anomalías que genera
Movimiento que deja en negativo el stock de un producto inventariado.
