# VE — Ventas

- **RF-VE-01** `[SI]` Buscar productos por texto o por código de barras, escaneado con la cámara
  del celular o de la laptop. Se encuentran aunque su stock sea 0 o desconocido.
- **RF-VE-02** `[SI]` Vender un producto sin stock está permitido: la venta se registra y descuenta stock.
- **RF-VE-03** `[SI]` Cada venta registra el comprobante **A / B / sin comprobante** como dato
  informativo. El sistema **no emite** facturas.
- **RF-VE-04** `[SI]` Medios de pago: efectivo, Mercado Pago, transferencia, tarjeta de débito,
  tarjeta de crédito y cuenta corriente. **Un medio por venta.** Solo se registra el medio (sin
  integración). Nunca se guardan datos de tarjetas. En cuenta corriente se elige el cliente.
- **RF-VE-05** `[SI]` Si se corta internet se vende en papel; después se cargan esas **ventas
  diferidas** con su fecha real. *Excepción a la carga manual, justificada por la falta de modo offline.*
  `[OK]` Hasta 7 días atrás (configurable); quedan marcadas y listadas como anomalía informativa; se
  respeta el precio anotado en papel.
- **RF-VE-06** `[SI]` Solo se venden productos que estén en alguna lista de proveedor. `[EN REVISIÓN]` → Q-69.
- **RF-VE-07** `[SI]` Cantidades con decimales para productos fraccionables, siempre en valores
  "redondos" (100 g sí, 78 g no). Qué valores se permiten → Q-73.
- **RF-VE-08** `[SI]` Anular una venta o registrar una devolución, con motivo; el producto vuelve
  al stock y se genera una anomalía informativa.
- **RF-VE-09** `[OK]` Cierre de caja diario por medio de pago; las diferencias generan una anomalía.
