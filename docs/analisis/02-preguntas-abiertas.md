# 02 — Preguntas abiertas del relevamiento (ronda 1)

> **Cómo responder:** cada pregunta trae una **propuesta del analista**. Si estás de acuerdo,
> alcanza con responder "OK" (o comentar en el PR sobre la línea). Si no, escribí la respuesta.
> Las preguntas marcadas con ⭐ bloquean la redacción de los requerimientos del módulo core.

---

## A. Listas de precios y parsers (CORE)

| ID | Pregunta | Propuesta del analista |
|---|---|---|
| ⭐ P-LP-01 | ¿Cuántos proveedores hay hoy y cuántos formatos distintos de lista? ¿Podés subir al repo 2–3 listas reales de ejemplo (en `docs/analisis/muestras/`)? | Necesitamos muestras reales para especificar los parsers. |
| ⭐ P-LP-02 | ¿Los archivos son siempre .xlsx/.xls? ¿Llegan también en CSV o PDF? | MVP: .xlsx, .xls y .csv. PDF queda fuera del MVP. |
| ⭐ P-LP-03 | ¿Quién crea un parser nuevo cuando aparece un formato desconocido: el administrador desde una pantalla, o un programador escribiendo código? | **Desde una pantalla, sin programar**: asistente que muestra las primeras filas y pide indicar hoja, fila de encabezado y qué columna es código, descripción, precio, etc. El sistema guarda ese "mapeo" como parser. |
| ⭐ P-LP-04 | ¿Cómo se reconoce automáticamente qué parser usar? | El usuario elige el proveedor al subir el archivo; el sistema prueba los parsers de ese proveedor y usa el que "encaja" (encabezados esperados). Si ninguno encaja, ofrece crear uno nuevo o ajustar el existente. |
| ⭐ P-LP-05 | ¿Qué columnas trae típicamente una lista? (código proveedor, descripción, marca, precio, unidad/presentación, código de barras, rubro, moneda, IVA) | Campos mínimos obligatorios: código del proveedor, descripción, precio. El resto opcional. |
| ⭐ P-LP-06 | ¿Los precios de lista incluyen IVA o son netos? ¿Varía por proveedor? | Se configura por parser (incluye IVA sí/no, alícuota por defecto 21%). |
| P-LP-07 | ¿Hay listas en dólares? | Soportar moneda por parser; cotización del dólar cargada en Administración. |
| ⭐ P-LP-08 | Cuando llega una lista nueva del mismo proveedor, ¿reemplaza a la anterior? ¿Hay que guardar el historial de precios? | Reemplaza como "vigente" y se guarda historial (permite ver aumentos y calcular inflación de costos). |
| P-LP-09 | ¿Qué pasa con productos que estaban en la lista vieja y no en la nueva? | Se marcan "discontinuados" (no se borran: pueden tener stock o ventas). |
| P-LP-10 | ¿Cada cuánto llegan listas nuevas? | Solo informativo para dimensionar. |
| ⭐ P-LP-11 | Un mismo producto (ej. un taladro marca X) puede estar en las listas de 2 proveedores. ¿Hay que unificarlos como un único producto? | Sí: un **Producto** propio de la ferretería se vincula a uno o más **ítems de catálogo**. La vinculación se hace automática por código de barras si existe, y si no, el sistema sugiere y el empleado confirma. Hasta que se vincula, cada ítem es un producto aparte. |
| P-LP-12 | Si un producto tiene varios proveedores, ¿qué costo se usa para calcular el precio? | El del último proveedor al que se le compró; si nunca se compró, el más alto (criterio conservador). |
| P-LP-13 | ¿Las listas traen el precio por unidad o por caja/pack (ej. tornillos x100)? ¿Se vende suelto? | Cada producto tiene "unidad de compra" y "unidad de venta" con factor de conversión (ej. caja = 100 unidades). |
| P-LP-14 | ¿Se venden productos fraccionados (cable por metro, clavos por kg)? | Sí, cantidades decimales permitidas según el producto. |
| P-LP-15 | ¿Se venden productos que no están en ninguna lista de proveedor (ej. usados, artesanales, servicios como copia de llaves)? | Se pueden crear "productos propios" sin proveedor, con costo cargado a mano (excepción justificada). |
| P-LP-16 | La búsqueda en el catálogo de proveedores, ¿debe permitir agregar directamente al pedido de compra? | Sí: desde el resultado de búsqueda se agrega a un pedido en borrador del proveedor correspondiente. |

## B. Cálculo de precio de venta

| ID | Pregunta | Propuesta del analista |
|---|---|---|
| ⭐ P-PR-01 | "Precio de lista menos los descuentos que haya hecho el proveedor en el momento de la compra": ¿esos descuentos vienen en la lista, en la factura, o se negocian? ¿Son por proveedor, por rubro o por producto? ¿Pueden ser en cascada (ej. 10% + 5%)? | Descuentos configurables por proveedor (y opcionalmente por rubro/marca), en cascada. Al recibir una factura con otro descuento, se actualiza el costo de ese producto. |
| ⭐ P-PR-02 | ¿El precio de venta final incluye IVA? En **Factura A** el IVA se discrimina: ¿el redondeo a $1000 se aplica al total con IVA, o al neto? | El precio de venta se piensa siempre **con IVA incluido** y redondeado; para Factura A se discrimina neto + IVA a partir de ese total. El cliente paga lo mismo con A o B. |
| ⭐ P-PR-03 | **Contradicción:** se mencionaron los % 200, 100, 50 y 25, pero también "tornillo usa 300%". ¿Cuáles son los porcentajes y cuáles son los tramos de precio exactos? | Propuesta editable en Administración: costo < $1.000 → 300%; $1.000–$10.000 → 100%; $10.000–$50.000 → 50%; > $50.000 → 25%. **Necesitamos los valores reales.** |
| P-PR-04 | ¿El tramo se decide por el costo o por el precio de lista? | Por el costo. |
| P-PR-05 | El sistema preselecciona el % según el tramo, pero el vendedor puede elegir otro de la lista. ¿Puede escribir un % libre (ej. 70%)? | No: solo los % configurados (evita carga manual). La vía libre es el precio manual. |
| P-PR-06 | Redondeo: ¿siempre hacia arriba, aunque el precio sea $1.001 → $2.000? ¿Un tornillo de costo $30 se vende a $1.000? | Sí, siempre hacia arriba al múltiplo configurado (1000 por defecto, editable: 100/500/1000). **Confirmar el caso tornillo**: quizás convenga vender tornillos por bolsita/cantidad. |
| P-PR-07 | Si se venden 10 unidades de algo barato, ¿se redondea el precio unitario o el total de la línea? | Se redondea el **total del ticket**, no cada unidad. **Pregunta importante, cambia mucho los números.** |
| P-PR-08 | Precio manual: ¿debe quedar registrado quién lo ingresó y la diferencia con el sugerido? | Sí, y si la diferencia supera un % configurable se genera anomalía. |
| P-PR-09 | Cuando el vendedor elige un % para un producto, ¿se recuerda para ese producto o para todos los del mismo tramo/rubro? | Solo para ese producto. |
| P-PR-10 | ¿Se hacen descuentos al cliente (por pago en efectivo, por cantidad, a clientes habituales)? ¿Recargo por tarjeta de crédito/cuotas? | MVP: recargo/descuento por medio de pago configurable en Administración (ej. crédito +10%, efectivo 0%). Sin cuotas. |
| P-PR-11 | ¿Hace falta imprimir etiquetas de precio para las góndolas? | Fuera del MVP. |

## C. Ventas y facturación

| ID | Pregunta | Propuesta del analista |
|---|---|---|
| ⭐ P-VE-01 | **Factura A/B: ¿el sistema debe emitir la factura electrónica ante ARCA (ex AFIP) y obtener CAE, o solo registrar el tipo de comprobante** mientras la factura se sigue haciendo por otro medio (Facturador de ARCA, talonario)? | MVP: **solo registra** tipo (A/B), y para A el CUIT y razón social del cliente. Integración con ARCA en una etapa posterior (requiere certificado digital y homologación). **Pregunta crítica para el alcance.** |
| P-VE-02 | ¿Cómo se factura hoy? ¿Todas las ventas llevan factura, o hay ventas sin comprobante? | Informativo. Si hay ventas sin factura, el sistema necesita una opción "sin comprobante" (a confirmar). |
| P-VE-03 | Para Factura A, ¿hay que guardar los datos del cliente (CUIT, razón social, condición IVA)? ¿Se reutilizan? | Sí, se guardan como "cliente facturable" y se buscan por CUIT/nombre. Distinto de clientes de cuenta corriente (aunque un cliente puede ser ambos). |
| P-VE-04 | ¿Una venta puede pagarse con más de un medio (parte efectivo, parte Mercado Pago)? | Sí, pago mixto. |
| P-VE-05 | ¿Se registran devoluciones o anulaciones de ventas? ¿Cambios de producto? | Sí: anulación (con motivo) y devolución que reingresa stock. Ambas generan anomalía informativa. |
| P-VE-06 | ¿Se hace cierre de caja diario (arqueo: lo que dice el sistema vs. lo que hay en la caja)? | Sí, cierre de caja simple por medio de pago, con diferencia registrada como anomalía. |
| P-VE-07 | ¿Hace falta entregar un comprobante al cliente (ticket no fiscal, por WhatsApp)? | Fuera del MVP (o compartir por WhatsApp un resumen, a definir). |
| P-VE-08 | ¿Se pueden armar presupuestos (cotizar sin vender)? | Fuera del MVP. |
| P-VE-09 | ¿Se registra cuándo el producto se vendió pero se busca en el catálogo de un proveedor y no se sabe si existe en el local? | Sí, es el caso normal al inicio. Se crea automáticamente el Producto a partir del ítem de catálogo al venderlo. |
| P-VE-10 | Mercado Pago: ¿solo se registra el medio, o se quiere integrar (QR de cobro, conciliación)? | Solo registrar el medio en el MVP. |

## D. Inventario

| ID | Pregunta | Propuesta del analista |
|---|---|---|
| ⭐ P-IN-01 | ¿Vender un producto **nunca contado** debe generar anomalía? Al inicio serán casi todas las ventas. | **No.** Ver el concepto "stock desconocido" en el doc 01 §7. Solo genera anomalía vender un producto **inventariado** cuyo stock queda en negativo. |
| ⭐ P-IN-02 | ¿Cómo registra el empleado un conteo? | Escanea el código de barras con el celular (o busca/dicta el nombre), dice la cantidad (teclado numérico grande o voz). El producto pasa a "inventariado". |
| P-IN-03 | Si el conteo difiere de lo que el sistema calculaba, ¿qué se hace? | Se ajusta al valor contado y, si estaba inventariado, se registra anomalía de "diferencia de inventario" (posible pérdida/robo/error). |
| P-IN-04 | ¿Querés un indicador de avance del inventario (ej. "inventariado el 37% de los productos vendidos este mes")? | Sí, en la pantalla principal del vendedor y del dueño, para motivar. |
| P-IN-05 | ¿Los productos tienen código de barras propio del fabricante? ¿Qué porcentaje aprox.? | Informativo; si muchos no tienen, el sistema puede generar e imprimir códigos propios (fuera del MVP). |
| P-IN-06 | ¿Hace falta registrar ubicación en el local (estante, cajón)? | Opcional, campo de texto libre. Útil para encontrar productos. |
| P-IN-07 | ¿Alertas de stock mínimo para sugerir compras? | Sí, stock mínimo opcional por producto; los que están por debajo aparecen sugeridos al armar pedidos. |
| P-IN-08 | ¿Se registran bajas por rotura, vencimiento o uso propio? | Sí, ajuste de stock con motivo. |

## E. Compras, pedidos y recepción de mercadería

| ID | Pregunta | Propuesta del analista |
|---|---|---|
| P-CO-01 | ¿Cómo se envía hoy un pedido al proveedor (WhatsApp, mail, viajante que pasa)? | El sistema genera el pedido como texto/PDF para compartir por WhatsApp (botón "compartir"), sin integración. |
| P-CO-02 | Estados del pedido: | Borrador → Enviado → Recibido parcial → Recibido → Cancelado. Con fecha estimada de llegada y aviso de atrasados. |
| ⭐ P-CO-03 | Lectura de remitos/facturas por foto: ¿aceptás usar un servicio de IA/OCR en la nube con costo por uso (estimado centavos de dólar por foto)? | Sí, servicio de IA con visión (ver ADR-0004). Alternativa gratuita local con peor precisión. |
| P-CO-04 | ¿La recepción se vincula con un pedido previo? ¿Hay recepciones sin pedido? | Se sugiere el pedido abierto del proveedor; también se permite recepción sin pedido. Diferencias pedido vs. recibido → anomalía. |
| P-CO-05 | Si el producto del remito no se encuentra en el catálogo, ¿qué pasa? | El empleado lo vincula buscándolo, o se crea un producto propio. |
| P-CO-06 | ¿El costo de la factura del proveedor (con su descuento real) debe actualizar el costo del producto? | Sí, la factura manda sobre la lista. |
| ⭐ P-CO-07 | ¿Hay que registrar **pagos a proveedores** y deudas con ellos (cuenta corriente con proveedores)? Mencionaste "pagos" en lo que quiere ver el dueño. | MVP: registrar facturas de proveedor con fecha de vencimiento y marcar pagadas. Sin conciliación bancaria. |
| P-CO-08 | ¿Se guardan las fotos de remitos y facturas? ¿Por cuánto tiempo? | Sí, indefinidamente (respaldo ante reclamos). |

## F. Clientes con cuenta corriente

| ID | Pregunta | Propuesta del analista |
|---|---|---|
| P-CC-01 | ¿Qué datos del cliente? | Nombre, teléfono (WhatsApp), DNI/CUIT opcional, dirección opcional, notas. Foto opcional. |
| P-CC-02 | ¿Hay límite de crédito por cliente? | Sí, opcional. Superarlo permite vender pero genera anomalía. |
| ⭐ P-CC-03 | **Inflación:** si un cliente debe un producto por 2 meses, ¿paga el precio de cuando lo llevó o el precio actual? | Configurable en Administración: precio histórico (por defecto) o precio actualizado al día del pago. **Decisión de negocio importante.** |
| P-CC-04 | ¿Se aceptan pagos parciales? ¿Se imputan a la deuda más vieja? | Sí, parciales, imputados de la más vieja a la más nueva. |
| P-CC-05 | ¿Quién decide el alta de un cliente de cuenta corriente: el vendedor o solo el administrador/dueño? | Solo administrador o dueño. **Contradice el rol de "solo lectura" del dueño: ver P-US-03.** |
| P-CC-06 | ¿Se le envía al cliente un resumen o recordatorio de deuda por WhatsApp? | Botón "compartir resumen" (WhatsApp) en el MVP, sin envío automático. |
| P-CC-07 | ¿Se puede bloquear/dar de baja a un cliente? | Sí, se bloquea para nuevas ventas en cuenta corriente; se conserva el historial. |

## G. Reportes y dueño

| ID | Pregunta | Propuesta del analista |
|---|---|---|
| P-RE-01 | ¿Qué indicadores quiere ver el dueño? | Ventas (día/semana/mes/año, por medio de pago, por tipo de factura), margen bruto estimado, compras, deuda de clientes, deuda con proveedores, productos más vendidos, avance del inventario, anomalías abiertas. |
| ⭐ P-RE-02 | Para saber si el negocio es rentable hacen falta los **gastos** (alquiler, luz, sueldo, impuestos). ¿Se registran en el sistema? | MVP: registro simple de gastos por categoría, mensual, para calcular resultado = margen bruto − gastos. |
| P-RE-03 | ¿Exportar reportes a Excel/PDF? | Excel sí (el contador puede pedirlo). |
| P-RE-04 | ¿Los montos se muestran solo en pesos nominales, o también ajustados por inflación? | Nominales en el MVP. |

## H. Anomalías

| ID | Pregunta | Propuesta del analista |
|---|---|---|
| P-AN-01 | Lista inicial de anomalías propuestas. ¿Agregás o quitás alguna? | Venta que deja stock negativo de producto inventariado · precio manual muy distinto del sugerido · venta por debajo del costo · diferencia en conteo de inventario · diferencia pedido vs. recepción · aumento de costo del proveedor mayor a X% · cliente supera límite de crédito · anulación/devolución de venta · diferencia de cierre de caja · lectura de foto con baja confianza corregida · lista importada con muchas filas que no se pudieron leer · pedido atrasado. |
| P-AN-02 | ¿Una anomalía se puede marcar como "revisada" con un comentario? ¿Quién? | Sí: administrador y dueño. El vendedor solo las ve. |
| P-AN-03 | ¿Notificaciones (push al celular del dueño) ante anomalías graves? | Fuera del MVP; el dueño las ve en su panel. |

## I. Usuarios, acceso y dispositivos

| ID | Pregunta | Propuesta del analista |
|---|---|---|
| P-US-01 | ¿Las cuentas son siempre @gmail.com o también cuentas Google Workspace (dominio propio)? | Cualquier cuenta Google. |
| ⭐ P-US-02 | Huella: el objetivo es (a) no escribir la contraseña de Google cada vez, (b) seguridad extra, o (c) que el empleado entre rápido a la laptop escaneando un QR con el celular? | (c) + (a): la primera vez se entra con Google; luego se registra una **passkey** en el celular; en la laptop se muestra un QR, se escanea, se pone la huella y la laptop queda logueada. Ver ADR-0003. |
| ⭐ P-US-03 | Roles: ¿son exactamente Vendedor, Administrador y Dueño (lectura)? ¿Una persona puede tener más de un rol? ¿El dueño realmente no hace nada (ni aprobar clientes, ni revisar anomalías)? | Roles acumulables. El dueño es lectura **más** aprobar clientes de cuenta corriente y revisar anomalías. |
| P-US-04 | ¿Cuánto dura una sesión? ¿Se cierra sola en la laptop del local? | Laptop: sesión de jornada, se bloquea tras X minutos sin uso (configurable) y se desbloquea con QR + huella. |
| P-US-05 | ¿Hace falta registro de auditoría (quién hizo qué y cuándo)? | Sí, todas las operaciones guardan usuario y fecha. |
| ⭐ P-US-06 | **Sin internet:** si se cae el wifi, ¿hay que poder seguir vendiendo? | MVP: la app sigue mostrando el catálogo ya descargado y permite registrar ventas que se sincronizan al volver la conexión. **Agrega complejidad; si no es necesario, lo sacamos.** |
| P-US-07 | Voz: ¿te imaginás dictar búsquedas ("taladro percutor Bosch") y cantidades? ¿Algo más? | Búsqueda por voz y dictado de cantidades en conteos. |
| P-US-08 | ¿El celular del empleado es Android o iPhone? ¿Qué navegador usa la laptop? | Informativo, condiciona huella y cámara. |
| P-US-09 | ¿Tiene sentido comprar un lector de código de barras USB (~USD 20) para la laptop, además del celular? | Recomendado: es lo más rápido en el mostrador. El sistema soporta ambos. |

## J. Configuración y Administración (lista inicial, se irá ampliando)

**Configuración (por usuario):** tema claro/oscuro · tamaño de letra · sonido al escanear · vibración · usar voz · tiempo de bloqueo de pantalla · pantalla de inicio.

**Administración (global):** múltiplo de redondeo · tramos y % de ganancia · % de diferencia de precio manual que dispara anomalía · habilitar/deshabilitar precio manual · habilitar/deshabilitar alta manual de inventario · recargos por medio de pago · cotización del dólar · alícuota de IVA por defecto · datos fiscales de la ferretería · usuarios y roles · proveedores y descuentos · parsers · política de deuda en cuenta corriente · umbrales de anomalías · categorías de gastos · respaldo de datos.

| ID | Pregunta | Propuesta del analista |
|---|---|---|
| P-AD-01 | ¿Algo más que se te ocurra configurable? | — |
| P-AD-02 | ¿Respaldo de la base de datos: dónde y cada cuánto? | Diario, automático, con copia fuera del VPS (ej. Google Drive del administrador). |

## K. Alcance, proceso y prioridades

| ID | Pregunta | Propuesta del analista |
|---|---|---|
| ⭐ P-AL-01 | Orden de etapas propuesto: (1) usuarios + listas/parsers + búsqueda, (2) ventas, (3) inventario y conteos, (4) pedidos y recepción por foto, (5) cuenta corriente, (6) reportes y anomalías avanzadas. ¿De acuerdo? | Así permite usar el sistema en el mostrador lo antes posible: con la etapa 1 ya reemplaza la búsqueda en la planilla y el cálculo mental del precio. |
| P-AL-02 | ¿Hay fecha objetivo para empezar a usarlo? | Informativo. |
| P-AL-03 | ¿Idioma y moneda únicos: español rioplatense y pesos? | Sí. |
| P-AL-04 | ¿Querés usar GitHub Issues/Projects para el plan, o alcanza con un documento Markdown con diagrama de Gantt (Mermaid) en el repo? | Markdown + Mermaid en el repo (vive junto a la especificación), opcionalmente reflejado en Issues. |
