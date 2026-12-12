# CU-10 — Postventa y caja

**Objetivo:** corregir ventas, cargar las hechas en papel y cerrar la caja del día.
**Actores:** vendedor.
**Requisitos:** RF-VE-05, RF-VE-08, RF-VE-09.
**Dependencias:** CU-09 (dura).

## Flujos
- **Anular o devolver:** se busca la venta, se elige anular (total) o devolver (productos y
  cantidades) con motivo; el stock vuelve (CU-08).
- **Venta diferida:** después de un corte de internet se saca una foto de la hoja del cuaderno y se
  leen sus ventas; el vendedor revisa y corrige lo leído (también puede cargarlas a mano). Cada venta
  del papel se carga con su fecha real
  (sin hora: no se registra a mano), cada producto con su cantidad y el precio anotado (hasta N días
  atrás); queda marcada como diferida.
- **Cierre de caja:** al final del día el sistema muestra lo esperado por medio de pago; el vendedor
  informa lo contado y el sistema registra las diferencias.

## Anomalías que genera
Anulación o devolución · venta diferida (informativa) · diferencia en el cierre de caja.

## Parámetros
Días máximos para cargar ventas diferidas.
