# CU-03 — Anomalías

**Objetivo:** reportar solo, sin frenar la operación, las incidencias, los errores y los ataques: lo que no debería
haber pasado según lo previsto.
**Actores:** quien tiene el permiso de ver al menos un tipo de anomalía (RF-AN-04); el sistema, que las abre.
**Requisitos:** RF-AN-01 a RF-AN-10 (mecanismo, tipos, permisos, errores inesperados y pantalla).
**Dependencias:** CU-01 (blanda), CU-02 (blanda: umbrales y topes), CU-19 (dura: permisos).

## Flujo principal
1. Cualquier CU registra una anomalía: tipo, datos, operación que la originó, fecha y usuario (o el sistema). Si el
   tipo se repite (RF-AN-06) y ya hay una abierta del mismo caso, le suma una vez.
2. La pantalla de anomalías lista **solo los tipos que la persona puede ver** (abiertas primero) con filtros por tipo
   y fecha. El menú y Reportes cuentan solo esas.
3. El usuario abre una, ve la operación de origen y, si tiene el permiso de revisar ese tipo, la marca **revisada**
   con un comentario. Si el permiso es exclusivo, confirma antes (RF-US-29).
4. Según su tipo, la resuelve con un toque, lo que también la marca revisada:
   - precio facturado distinto: «Usar el precio de la factura» lo guarda como costo del producto, base del
     precio y del margen hasta la próxima lista o el próximo pedido; «Dejar el del pedido» no cambia nada;
   - planilla sin parser: «Pedir el parser nuevo» (queda «Pedido» con la fecha, CU-04) o descartar la planilla;
   - diferencia de conteo: «Quedarse con lo contado», o «Volver a contar», que pone el producto primero entre
     las sugerencias de Inventario (CU-11) hasta que se lo cuente;
   - producto provisorio: vincularlo con el producto sugerido, o «Elegir otro» con el buscador de productos;
     el elegido recibe su stock.
   - Los botones que solo llevan a la operación andan sin comentario; solo «Marcar revisada» lo pide.
- Algunas anomalías se cierran solas (ej. planilla pendiente que se importa: CU-04).

## Flujos alternativos
- **Error inesperado en el servidor:** un pedido o una tarea falla sin un rechazo previsto; el sistema abre (o suma
  una vez a) «Error inesperado en el servidor» con su firma. La persona ve el error de siempre (RF-GE-02).
- **Error inesperado en la pantalla:** la página atrapa el error y lo manda sin mostrar nada; el servidor lo acepta
  dentro de los topes (RF-AN-07) y abre o suma a «Error inesperado en la pantalla». Pasado un tope de la cuenta, abre
  «Demasiados reportes de errores desde una cuenta».
- **Pedido sospechoso:** el servidor rechaza algo que la pantalla nunca ofrece o nunca manda; no va a la auditoría:
  abre o suma a «Pedido que la pantalla no ofrece» de esa cuenta y ese día (RF-AU-11).
- **Revisada y vuelve a pasar:** un tipo que se repite abre una anomalía nueva.

## Reglas
- Registrar una anomalía nunca bloquea la operación que la origina, y un error al registrarla no falla nada.
- Lo que hizo cada persona va a la auditoría (CU-21); lo informativo, a los avisos por permiso.
- Una anomalía de un tipo que la persona no ve no existe para ella: no aparece ni se puede abrir.
- Los errores de la aplicación ya revisados se borran solos al cumplir los años de Administración (RF-AN-10).
- Este CU provee el **mecanismo**; cada anomalía del negocio la detecta y registra el CU indicado en su sección
  "Anomalías que genera". Umbrales en Administración; los topes de RF-AN-07 no se
  editan (RF-CF-17).
