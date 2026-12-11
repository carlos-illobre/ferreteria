# VE — Ventas

- **RF-VE-01** `[ORIG]` Buscar productos del inventario o del catálogo (con stock 0 o desconocido) por
  texto o por código de barras escaneado con el celular.
- **RF-VE-02** `[ORIG]` Vender un producto sin stock está permitido: la venta se registra y descuenta stock.
- **RF-VE-03** `[SI]` Cada venta registra el comprobante **A / B / sin comprobante** como dato
  informativo. `[SI?]` El sistema **no emite** facturas ni se conecta con ARCA.
- **RF-VE-04** `[ORIG]` Medios de pago: efectivo, Mercado Pago, tarjeta de débito, tarjeta de
  crédito y cuenta corriente. Nunca se guardan datos de tarjetas. En cuenta corriente se elige el cliente.
- **RF-VE-05** `[SI?]` Si se corta internet se vende en papel; después se cargan esas **ventas
  diferidas** con su fecha real. *Excepción a la carga manual, justificada por la falta de modo offline.* → Q-30.

Pendientes: → Q-24 a Q-31.
