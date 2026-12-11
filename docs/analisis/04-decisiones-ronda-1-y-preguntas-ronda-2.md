# 04 — Decisiones de la ronda 1 y preguntas de la ronda 2

> Registra las respuestas del cliente a las preguntas críticas de la ronda 1
> ([`02-preguntas-abiertas.md`](02-preguntas-abiertas.md)) y las nuevas preguntas que surgen de esas
> respuestas y del análisis de las muestras ([`03-analisis-muestras-listas.md`](03-analisis-muestras-listas.md)).
> Cuando un documento anterior contradiga a este, **manda este**.

## 1. Decisiones (ronda 1)

| ID | Tema | Decisión del cliente | Consecuencia para la especificación |
|---|---|---|---|
| D-01 | Muestras | Se entregan 3 listas reales desactualizadas; pueden ser públicas. | Se usan como casos de prueba de los parsers. |
| D-02 | **Parsers** (P-LP-03/04) | **Nadie configura formatos a mano.** Al importar una planilla el sistema busca un parser que la reconozca. Si no hay, registra una **anomalía**; el administrador le pide a una **IA** que genere el parser nuevo y lo sube a `main`. Desde ese momento el formato queda soportado. | Los parsers son **código** versionado en el repositorio, no configuración. Hace falta un **contrato de parser** documentado (entrada, salida, cómo reconoce su formato, test con muestra) para que una IA pueda generarlo sin contexto adicional. Ver ADR-0005. |
| D-03 | **% de ganancia** (P-PR-03/04/05) | No hay tramos. El vendedor elige en el momento entre **300%, 200%, 100%, 50% y 25%** (siempre números redondos; se pueden agregar más). La elección queda guardada y se preselecciona en la próxima venta del mismo producto. | Se elimina la regla de tramos por precio. La lista de % es configurable en Administración. |
| D-04 | **IVA** (P-LP-06, P-PR-02) | Algunas listas vienen con IVA y otras sin; lo indica la propia planilla. | El parser informa si el precio incluye IVA y la alícuota. |
| D-05 | **Orden del cálculo y redondeo** (P-PR-02/06/07) | El redondeo es **siempre el último paso**: después de descuentos e IVA. Por defecto se redondea **cada unidad**; en la pantalla de venta hay un **selector "redondear por unidad / redondear el total"**. | Fórmula: `precio = redondearArriba( lista × (1 − desc.) × (1 + IVA si la lista no lo incluye) × (1 + %ganancia), múltiplo )`. El selector aplica a la venta. |
| D-06 | **Facturación** (P-VE-01) | En el MVP el sistema **no emite facturas** ni se conecta con ARCA. Es de uso interno: saber qué inventario hay, cuánto vale y cómo van las ventas para saber si el negocio es rentable. | Se elimina del alcance la emisión de comprobantes y los datos fiscales de clientes (P-VE-03). Ver R2-11 sobre el campo A/B. |
| D-07 | **Stock desconocido** (P-IN-01) | Aprobado: distinguir "no inventariado" de "inventariado en cero". | Vender algo no inventariado **no** es anomalía. |
| D-08 | **Deuda e inflación** (P-CC-03) | La deuda en cuenta corriente se cobra a **precio actual**. | La deuda se guarda como productos y cantidades; su monto se recalcula al precio de venta vigente al momento de consultarla o cobrarla. Ver R2-15. |
| D-09 | **Sin internet** (P-US-06) | No hay modo offline. Si se cae internet se vende en papel y luego se carga a mano. | Hace falta **carga de ventas diferidas** (con fecha y hora reales): excepción justificada a la regla de no cargar datos a mano. |
| D-10 | **Roles** (P-US-03, P-CC-05, P-AN-02) | En el MVP hay 3 usuarios y **todos pueden ver y hacer todo**. | No hay permisos por rol en el MVP. Se mantiene la auditoría (quién hizo qué). |
| D-11 | **Gastos y pagos a proveedores** (P-RE-02, P-CO-07) | Sí, entran en el MVP. | Módulos de gastos y de facturas/pagos a proveedores. |

## 2. Preguntas de la ronda 2

| ID | Pregunta | Propuesta del analista |
|---|---|---|
| ⭐ R2-01 | La primera vez que se vende un producto no hay % guardado. ¿Qué se preselecciona? | Nada: el vendedor toca uno de los 5 botones grandes. Así nunca se vende con un % que no eligió. |
| ⭐ R2-02 | Al importar, ¿el usuario indica de qué proveedor es la planilla, o el sistema lo detecta solo? | **Lo detecta solo**: cada parser sabe reconocer su formato (hojas, encabezados) y declara a qué proveedor pertenece. Cero datos a ingresar: solo subir el archivo. |
| ⭐ R2-03 | Cuando se sube a `main` el parser nuevo, ¿la planilla que generó la anomalía se procesa sola? | Sí: el sistema guarda la planilla pendiente y la reprocesa automáticamente cuando aparece un parser que la reconoce; la anomalía se cierra sola. |
| ⭐ R2-04 | ¿Cómo llegan las listas? En el zip venía una captura de Gmail: ¿llegan por mail como adjunto? | Si llegan por mail, se puede (en una etapa posterior al MVP) **leer automáticamente los adjuntos** de la casilla de la ferretería, sin que nadie suba nada. En el MVP: subir el archivo o compartirlo desde el celular. |
| R2-05 | 3GE trae "precio unitario" y "precio bulto" (más barato si se compra el bulto). ¿Qué costo se usa para calcular el precio de venta? | El **precio unitario** (conservador) mientras no haya compra registrada; cuando se recibe la factura, el costo real de esa compra. |
| R2-06 | ERPA trae **precio sugerido de venta** del proveedor. ¿Se muestra como referencia en la venta? | Sí, como dato al lado de la fórmula ("sugerido por proveedor: $…"), sin usarlo en el cálculo. |
| R2-07 | IXNOVA trae hojas de **cambios de precios** y **ofertas con vencimiento**. ¿Se aprovechan? | Cambios: no (el sistema calcula sus propias variaciones comparando listas). Ofertas: sí, visibles en la búsqueda de compras con su fecha de vencimiento. |
| R2-08 | Hay descuentos por cantidad escritos en la descripción ("Dcto. 10 x 6 Unds."). ¿Se interpretan? | No en el MVP: se muestran tal cual en la descripción. |
| ⭐ R2-09 | 3GE y ERPA **no dicen** en la planilla si el precio incluye IVA. ¿Sabés si son con o sin IVA? | El parser de esos formatos lo fija como dato conocido del proveedor. |
| R2-10 | Hay ítems a $0,01 (exhibidores, muestrarios). ¿Se importan? | Se importan marcados como "no vendible" y no aparecen en la búsqueda de venta. |
| ⭐ R2-11 | Si no se emiten facturas, ¿sigue haciendo falta el selector **Factura A / Factura B** en la venta? | Sí, como dato informativo con tres opciones: **A / B / sin comprobante**, para saber qué parte de las ventas está facturada. |
| R2-12 | Ventas cargadas después desde el papel (D-09): ¿hasta cuántos días atrás se permiten? ¿Se marcan de alguna forma? | Hasta 7 días (configurable). Quedan marcadas como "venta diferida" y se listan en anomalías como informativas. Si el producto se vendió con un precio distinto al que da hoy la fórmula, se respeta el precio del papel. |
| ⭐ R2-13 | ¿Cómo se valoriza el inventario ("cuánto vale")? | A **costo de reposición actual** (último costo conocido de cada producto), coherente con D-08. Opcionalmente también a precio de venta. |
| R2-14 | Las preguntas de la ronda 1 **sin estrella** no tuvieron respuesta explícita. ¿Se toman como aceptadas las propuestas del analista? | Sí, salvo las que quedaron sin efecto por las decisiones de arriba (tramos de %, datos fiscales, roles, offline). Podés comentar cualquiera en el PR. |
| R2-15 | Deuda a precio actual (D-08): si el producto **no tiene precio guardado** en el sistema (por ejemplo, se vendió con precio manual), ¿cómo se actualiza? | Se aplica la variación del costo del proveedor desde la fecha de la venta al precio original. |
| R2-16 | Gastos: ¿qué categorías? ¿Hay gastos fijos mensuales que se repiten (alquiler, sueldo)? | Categorías iniciales: alquiler, sueldos, servicios, impuestos, otros. Gastos recurrentes que se generan solos cada mes y se confirman con un toque. |
| R2-17 | El zip traía la captura de un mail con el adjunto `LISTA GENERAL AGOSTO 11-8.xlsx` (proveedor "Comodo"), pero no el archivo en sí. ¿Lo podés mandar? | Un cuarto formato mejora la definición del contrato de parser. La captura no se subió porque tiene datos personales de la casilla. |
