# CU-10 — Postventa y caja

**Objetivo:** corregir ventas, cargar las hechas en papel y cerrar la caja del día.
**Actores:** vendedor.
**Requisitos:** RF-VE-05, RF-VE-08, RF-VE-09, RF-VE-12, RF-VE-13, RF-VE-16, RF-VE-17, RF-VE-19, RF-VE-20.
**Dependencias:** CU-09 (dura).

## Flujos
- **Anular o devolver:** se busca la venta, se elige anular (total) o devolver (productos y
  cantidades) con motivo; el stock vuelve (CU-08). Si era en cuenta corriente y el cliente ya había pagado, la ventana
  dice cuánto devolverle y por qué medio, y queda anotado al confirmar (RF-VE-08). Si era en papel y de un día
  anterior, pregunta si se devolvió la plata: con «No», la caja de hoy no cambia.
- **Venta diferida:** después de un corte de internet se saca una foto de la hoja del cuaderno y se
  leen sus ventas, que aparecen de a una (RF-VE-05); cada renglón viene con su producto, con los parecidos para elegir o con el de la vez pasada (RF-VE-16, RF-VE-17); el vendedor revisa y corrige lo leído (también puede cargarlas a mano). Cada venta
  del papel se carga con su fecha real
  (sin hora: no se registra a mano), cada producto con su cantidad y el precio anotado (hasta N días
  atrás); queda marcada como diferida y dice quién la cargó, no quién vendió (RF-VE-19). La lectura de la foto sigue CU-18.
- **Ventas del día:** se filtran por medio de pago (efectivo, digitales, a cuenta) y se ven las
  anuladas; se pueden ver las ventas y la caja de otro día eligiendo la fecha. Cada venta dice quién vendió; si ese día
  vendió más de una persona, se ven las de una sola con sus totales, y la caja sigue siendo la de todos (RF-VE-20).
- **Apertura de caja:** se registra la hora y el fondo de cambio; el cierre lo tiene en cuenta. Si nadie la abre, se abre sola con la
  primera venta (RF-VE-13) y la pantalla lo dice; su cambio se corrige desde ahí.
- **Cierre de caja:** al final del día el sistema muestra lo esperado por medio de pago; el vendedor
  informa lo contado y el sistema registra las diferencias. Lo esperado cuenta también lo que se cobró y se devolvió ese día
  de cuentas corrientes, y lo que se devolvió ese día de ventas de otro (RF-VE-09).
- **Caja que nadie cerró:** se cierra sola, sin contar, con la primera venta de otro día (RF-VE-09). Desde su anomalía, o eligiendo ese
  día, se cuenta la plata y se cierra como siempre.

## Anomalías que genera
Diferencia en el cierre de caja · la caja se abrió sola · la caja se cerró sola, sin contar. La anulación, la devolución y la venta diferida quedan en la auditoría (RF-AN-03).

## Parámetros
Días máximos para cargar ventas diferidas.
