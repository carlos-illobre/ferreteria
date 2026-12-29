# CU-14 — Cuenta corriente

**Objetivo:** vender a crédito a clientes de confianza y cobrarles a precio actual.
**Actores:** vendedor.
**Requisitos:** RF-CC-01, RF-CC-02, RF-CC-03, RF-CC-04, RF-CC-05, RF-CC-06, RF-CC-07, RF-VE-04 (medio cuenta corriente).
**Dependencias:** CU-09 (dura: agrega el medio de pago), CU-07 (dura: precio actual).

## Flujos
- **Alta de cliente:** nombre, descripción libre, factura (B por defecto, o A con su CUIT) y la marca
  «puede llevar a cuenta». Solo con esa marca se le vende en cuenta corriente.
- **Lista de clientes:** se filtra por los que deben y los bloqueados.
- **Vender en cuenta corriente:** en CU-09 se elige el medio "cuenta corriente" y se busca el
  cliente por nombre (los bloqueados no aparecen). La deuda se guarda como productos y cantidades.
- **Consultar deuda:** el sistema muestra fechas, productos y el monto **a precio actual**, con el
  cálculo explícito (incluido el ajuste de las ventas con precio manual).
- **Cobrar:** pago total o parcial, imputado de la deuda más vieja a la más nueva.
- **Devolver:** lo que vuelve de una venta en cuenta corriente deja de deberse, y lo que
  el cliente pagó de más por lo que se queda se le devuelve; al anular, todo lo que pagó de esa compra. Lo demás que debe
  no cambia (RF-VE-08, CU-10).
- **Bloquear:** el cliente no puede comprar más en cuenta corriente y se conserva su historial.
