# CU-16 — Reportes y panel del negocio

**Objetivo:** saber cómo va el negocio y si es rentable.
**Actores:** cualquier usuario (en especial el dueño).
**Requisitos:** RF-RE-01, RF-RE-02, RF-RE-04, RF-RE-05, RF-RE-06.
**Dependencias:** CU-09, CU-10, CU-11, CU-12, CU-13, CU-14, CU-15 (blandas: cada indicador se habilita cuando existe su fuente).

## Flujo
1. El usuario elige período (día, semana, mes, año).
2. El sistema muestra gráficos de ventas y los indicadores: ventas por medio de pago, comprobante y quién vendió (RF-RE-06);
   margen bruto; compras; deudas de clientes y con proveedores; productos más vendidos; avance del
   inventario; anomalías abiertas; costos fijos y resultado.
3. Gráficos de apoyo: ventas por hora del día, cobrado por mes, los clientes que más deben, el total por
   recibir de los pedidos enviados y la comparación de cada indicador con el período anterior.

## Reglas
- Montos nominales, sin ajuste por inflación.
- Cada período va de su primer día (el lunes en la semana) hasta ahora, en días de Argentina.
- **Ventas:** lo vendido, también a cuenta corriente, sin las anuladas y menos lo devuelto (la devolución
  cuenta en el día de la venta). **Ganancia estimada:** las ventas menos el costo de cada producto guardado
  al venderlo. **Costos fijos:** los pagados en el período. **Compras:** lo recibido en Recepción, con IVA como
  las ventas: el precio del remito más el IVA que el producto tenía al recibirlo. **Pagado a proveedores:** las facturas marcadas
  pagadas en el período. **Cobrado a clientes:** los pagos de cuenta corriente, menos
  lo que se les devolvió en el período (RF-VE-08). **Lo más vendido:** los seis
  productos que más plata trajeron.
- Deudas, anomalías abiertas e inventario son de hoy; el inventario se mide como en Inventario.
- **Comparación:** con el período anterior hasta el mismo punto: ayer hasta esta hora, la semana anterior
  hasta este día y hora, el mes anterior hasta este día, el año anterior hasta esta fecha. Todo número lo dice,
  en porcentaje redondeado: «+12 % que ayer a esta hora», «que la anterior a esta altura», «que noviembre a esta
  altura», «que 2025 a esta altura»; si redondea a 0 %, «Igual que ayer a esta hora». Sin nada en el anterior,
  «Sin ventas ayer», «Sin ganancia en noviembre»; sin costos fijos en el período, «Sin costos fijos hoy» (esta
  semana, este mes, este año).
- **Montos negativos** (ganancia, resultado): con signo menos y en el color de error («−$ 219.164»).
