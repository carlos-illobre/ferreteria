# CU-03 — Anomalías

**Objetivo:** dejar a la vista todo lo extraño que pasa, sin frenar la operación.
**Actores:** cualquier usuario.
**Requisitos:** RF-AN-01, RF-AN-02, RF-AN-03 (mecanismo y pantalla).
**Dependencias:** CU-01 (blanda), CU-02 (blanda: umbrales).

## Flujo principal
1. Cualquier CU registra una anomalía: tipo, descripción, operación que la originó, fecha y usuario.
2. La pantalla de anomalías las lista (abiertas primero) con filtros por tipo y fecha.
3. El usuario abre una, ve la operación de origen y la marca **revisada** con un comentario.
4. Según su tipo, la resuelve con un toque, lo que también la marca revisada:
   - precio facturado distinto: usar el precio de la factura o dejar el del pedido;
   - planilla sin parser: «Pedir el parser nuevo» (queda «Pedido» con la fecha, CU-04) o descartar la planilla;
   - diferencia de conteo: aceptar lo contado o volver a contar;
   - producto provisorio: vincularlo con el producto sugerido o elegir otro.
- Algunas anomalías se cierran solas (ej. planilla pendiente que se importa: CU-04).

## Reglas
- Registrar una anomalía nunca bloquea la operación que la origina.
- Este CU provee el **mecanismo**; cada anomalía la detecta y registra el CU indicado en su sección
  "Anomalías que genera". Umbrales en Administración.
