# CU-16 — Reportes y panel del negocio

**Objetivo:** saber cómo va el negocio y si es rentable.
**Actores:** cualquier usuario (en especial el dueño).
**Requisitos:** RF-RE-01, RF-RE-02, RF-RE-04.
**Dependencias:** CU-09, CU-10, CU-11, CU-12, CU-13, CU-14, CU-15 (blandas: cada indicador se habilita cuando existe su fuente).

## Flujo
1. El usuario elige período (día, semana, mes, año).
2. El sistema muestra gráficos de ventas y los indicadores: ventas por medio de pago y comprobante;
   margen bruto; compras; deudas de clientes y con proveedores; productos más vendidos; avance del
   inventario; anomalías abiertas; costos fijos y resultado.

## Reglas
- Montos nominales, sin ajuste por inflación.
