# 05 — Decisiones de la ronda 2 y preguntas de la ronda 3

> Continúa [`04-decisiones-ronda-1-y-preguntas-ronda-2.md`](04-decisiones-ronda-1-y-preguntas-ronda-2.md).
> Desde esta ronda cada decisión lleva su **tipo** según la [Constitución](../constitucion.md), art. 3:
> **SI** = regla inamovible · **OK** = idea aceptada, modificable si aparece algo mejor · **NO** = rechazada.
> Lo que no tenga respuesta explícita **sigue pendiente** (art. 4) y vuelve a preguntarse.

## 1. Decisiones de la ronda 2

| ID | Pregunta | Decisión | Tipo |
|---|---|---|---|
| D-12 | R2-01 % preseleccionado la primera vez | No se preselecciona ninguno; el vendedor elige. | OK |
| D-13 | R2-02 Detección del proveedor | El sistema detecta solo el formato y el proveedor, **si es técnicamente viable**. | OK |
| D-14 | R2-03 Reproceso automático | La planilla pendiente se procesa sola cuando se despliega el parser que la reconoce; la anomalía se cierra sola. | OK |
| D-15 | R2-04 Lectura automática del correo | Fuera del MVP. | NO (para el MVP) |
| D-16 | R2-09 IVA no indicado en la planilla | **En revisión**: ver §2.1. | Pendiente |
| D-17 | R2-11 Tipo de comprobante | La venta registra **A / B / sin comprobante** como dato informativo. | SI |
| D-18 | R2-13 Valorización del inventario | A **costo de reposición actual**. | SI |
| D-19 | R2-14 Propuestas sin respuesta | **Nunca** se dan por aceptadas: se vuelven a preguntar. Pasó a la Constitución (art. 4). | SI |
| D-20 | R2-17 Cuarto formato | No está disponible: se trabaja con las 3 muestras existentes. | — (informativo) |

## 2. Cuestionamientos (Constitución, art. 5)

Estas respuestas contradicen la recomendación del analista. Antes de registrarlas se exponen sus
desventajas; **necesitan confirmación**.

### 2.1. D-16 — Selector de IVA al subir la planilla

**Tu respuesta:** si la planilla no dice si incluye IVA, quien la sube lo indica con un selector.
**Mi recomendación era:** que el parser de ese formato lo fije como dato conocido del proveedor.

**Desventajas del selector:**

1. **Es carga manual** (art. 6) y se repite en **cada** importación, aunque la respuesta para un
   mismo proveedor sea siempre la misma.
2. **Un error es grave y silencioso:** elegir mal cambia en un 21% (o 10,5%) el costo de **miles de
   productos** a la vez, y con eso todos los precios de venta y la valorización del inventario. Nada
   en la pantalla de venta delataría el error.
3. **Quien sube la planilla puede no saberlo**, igual que hoy no lo dice la planilla.
4. **Frena la automatización:** el reproceso automático de planillas pendientes (D-14) necesita que
   una persona responda la pregunta antes de poder importar.

**Alternativa propuesta (mixta):**
- Cuando se genera el parser de un formato, se averigua **una sola vez** si ese proveedor cotiza con
  o sin IVA y queda fijo en el parser.
- El selector aparece **solo** si el parser declara que no lo sabe; viene **precargado** con la
  respuesta anterior para ese formato.
- Si la respuesta cambia respecto de la importación anterior del mismo formato, se genera una anomalía.

**Pregunta Q3-01:** ¿selector en cada importación (tu respuesta), o la alternativa mixta? ¿De qué tipo (SI/OK)?

### 2.2. D-19 — No dar nada por aceptado

**Desventajas:** el análisis lleva más rondas y más tiempo. Quedan ~60 preguntas de la ronda 1 sin
responder (§4), y hay que responderlas todas antes de cerrar los requerimientos.
**Mitigación:** se agrupan en bloques; se puede responder por bloque ("bloque C: OK a todas salvo
P-VE-05: NO"). Eso es una respuesta explícita, no un supuesto.
**Registrado como SI** porque la regla vino formulada de forma taxativa. Si no es así, avisá.

## 3. Tipo de las decisiones de la ronda 1 (pendiente de confirmar)

La ronda 1 se respondió antes de existir los tipos SI/OK. Esta es **mi propuesta de clasificación**;
no se aplica hasta que la confirmes (Q3-02).

| ID | Decisión | Tipo propuesto | Por qué |
|---|---|---|---|
| D-02 | Parsers como código generado por IA, sin configuración manual | SI | Fue una corrección firme a mi propuesta |
| D-03 | % elegidos por el vendedor entre 300/200/100/50/25, recordados por producto | SI | Regla central del precio |
| D-04 | El IVA del precio de lista depende del formato | SI | Es un hecho, no una preferencia |
| D-05 | Redondeo hacia arriba como último paso; por unidad por defecto; selector unidad/total | SI | Regla central del precio |
| D-06 | MVP sin facturación ni conexión con ARCA | SI | Define el alcance |
| D-07 | Stock "no inventariado" distinto de "inventariado en cero" | OK | Respondiste "me parece bien" |
| D-08 | Deuda en cuenta corriente a precio actual | SI | Regla de negocio |
| D-09 | Sin modo offline; ventas en papel cargadas después | SI | Define el alcance |
| D-10 | Tres usuarios que pueden hacer todo | SI | Define el alcance |
| D-11 | Gastos y pagos a proveedores en el MVP | SI | Define el alcance |

## 4. Preguntas pendientes (ronda 3)

Responder por ID con **SI / OK / NO / otra respuesta**. Entre paréntesis, la propuesta del analista.
Las preguntas ya resueltas por decisiones anteriores no se repiten.

### Bloque A — Listas de precios y catálogo

| ID | Pregunta (propuesta) |
|---|---|
| P-LP-02 ⭐ | Formatos aceptados (.xlsx, .xls y .csv; PDF fuera del MVP) |
| P-LP-05 ⭐ | Campos mínimos de una lista (código, descripción, precio; el resto opcional) |
| P-LP-07 | Listas en dólares (moneda por parser + cotización en Administración) |
| P-LP-08 ⭐ | Lista nueva del mismo proveedor (reemplaza a la vigente y se guarda historial de precios) |
| P-LP-09 | Productos que desaparecen de la lista nueva (se marcan "discontinuados", no se borran) |
| P-LP-10 | ¿Cada cuánto llegan listas nuevas? (informativo) |
| P-LP-11 ⭐ | Mismo producto en 2 proveedores (se unifica en un Producto propio; automático por código de barras, si no sugerencia + confirmación) |
| P-LP-12 | Costo cuando hay varios proveedores (el de la última compra; si nunca se compró, el más alto) |
| P-LP-13 | Unidad de compra vs. unidad de venta con factor de conversión (caja = 100 unidades) |
| P-LP-14 | Venta fraccionada con cantidades decimales (metros, kg) |
| P-LP-15 | Productos propios sin proveedor, con costo cargado a mano (excepción justificada) |
| P-LP-16 | Desde la búsqueda en el catálogo se agrega directo a un pedido en borrador |
| R2-05 | 3GE: costo = precio unitario hasta que haya una compra real |
| R2-06 | Precio sugerido del proveedor visible como referencia en la venta |
| R2-07 | IXNOVA: no usar la hoja de cambios; mostrar las ofertas con su vencimiento al buscar para comprar |
| R2-08 | Descuentos por cantidad escritos en la descripción: se muestran tal cual, no se interpretan |
| R2-10 | Ítems a $0,01 (exhibidores): se importan como "no vendibles" |

### Bloque B — Precio de venta

| ID | Pregunta (propuesta) |
|---|---|
| P-PR-01 ⭐ | Descuentos del proveedor: configurables por proveedor (y opcionalmente por rubro/marca), en cascada; la factura de compra actualiza el costo. **¿De dónde salen hoy esos descuentos?** |
| P-PR-08 | Precio manual: se registra quién y la diferencia con el sugerido; si supera un % configurable, anomalía |
| P-PR-10 | Recargo/descuento por medio de pago configurable (ej. crédito +10%), sin cuotas |
| P-PR-11 | Etiquetas de precio para góndola: fuera del MVP |

### Bloque C — Ventas

| ID | Pregunta (propuesta) |
|---|---|
| P-VE-04 | Pago mixto (parte efectivo, parte Mercado Pago) |
| P-VE-05 | Anulación y devolución de ventas, con motivo y reingreso de stock; anomalía informativa |
| P-VE-06 | Cierre de caja diario por medio de pago; diferencias como anomalía |
| P-VE-07 | Comprobante para el cliente (ticket o WhatsApp): fuera del MVP |
| P-VE-08 | Presupuestos: fuera del MVP |
| P-VE-09 | Al vender un ítem del catálogo que no es Producto todavía, se crea automáticamente |
| P-VE-10 | Mercado Pago: solo se registra el medio, sin integración |
| R2-12 | Ventas diferidas (desde el papel): hasta 7 días atrás (configurable), marcadas y listadas como anomalía informativa; se respeta el precio del papel |

### Bloque D — Inventario

| ID | Pregunta (propuesta) |
|---|---|
| P-IN-02 ⭐ | Conteo: escanear o buscar/dictar el producto e indicar la cantidad (teclado grande o voz); pasa a "inventariado" |
| P-IN-03 | Conteo distinto de lo calculado: se ajusta y, si ya estaba inventariado, anomalía |
| P-IN-04 | Indicador de avance del inventario visible para el vendedor y el dueño |
| P-IN-05 | ¿Qué porcentaje aproximado de productos tiene código de barras? (informativo) |
| P-IN-06 | Ubicación en el local, texto libre opcional |
| P-IN-07 | Stock mínimo opcional; los productos debajo aparecen sugeridos al armar pedidos |
| P-IN-08 | Bajas por rotura, vencimiento o uso propio, con motivo |

### Bloque E — Compras y recepción

| ID | Pregunta (propuesta) |
|---|---|
| P-CO-01 | Pedido generado como texto/PDF para compartir por WhatsApp. **¿Cómo se pide hoy?** |
| P-CO-02 | Estados del pedido: borrador → enviado → recibido parcial → recibido → cancelado; aviso de atrasados |
| P-CO-03 ⭐ | Lectura de remitos con IA en la nube, con costo por foto (ADR-0004) |
| P-CO-04 | Recepción vinculada al pedido abierto o sin pedido; diferencias como anomalía |
| P-CO-05 | Renglón del remito sin producto en el catálogo: se vincula buscando o se crea un producto propio |
| P-CO-06 | El costo de la factura de compra reemplaza al de la lista |
| P-CO-07 | Pagos a proveedores: facturas con vencimiento, marcar pagadas, sin conciliación bancaria (el "sí" de D-11 confirma el módulo; falta confirmar este alcance) |
| P-CO-08 | Fotos de remitos y facturas guardadas indefinidamente |

### Bloque F — Cuenta corriente

| ID | Pregunta (propuesta) |
|---|---|
| P-CC-01 | Datos del cliente: nombre, teléfono, DNI/CUIT, dirección y notas opcionales |
| P-CC-02 | Límite de crédito opcional; superarlo permite vender pero genera anomalía |
| P-CC-04 | Pagos parciales, imputados de la deuda más vieja a la más nueva |
| P-CC-06 | Botón para compartir el resumen de deuda por WhatsApp |
| P-CC-07 | Bloquear cliente para nuevas ventas en cuenta corriente, conservando el historial |
| R2-15 | Deuda a precio actual cuando la venta fue con precio manual: se aplica la variación del costo desde la fecha de venta |

### Bloque G — Reportes, gastos y anomalías

| ID | Pregunta (propuesta) |
|---|---|
| P-RE-01 | Indicadores: ventas por período, medio de pago y comprobante; margen bruto; compras; deudas de clientes y con proveedores; más vendidos; avance del inventario; anomalías abiertas |
| P-RE-03 | Exportar reportes a Excel |
| P-RE-04 | Montos nominales (sin ajuste por inflación) |
| R2-16 | Gastos: categorías iniciales (alquiler, sueldos, servicios, impuestos, otros) y gastos recurrentes que se confirman con un toque |
| P-AN-01 | Lista inicial de anomalías (ver doc 02, P-AN-01; quitar "venta con stock cero de no inventariado" por D-07) |
| P-AN-02 | Anomalía marcable como "revisada" con comentario (por D-10, cualquier usuario) |
| P-AN-03 | Notificaciones push de anomalías: fuera del MVP |

### Bloque H — Usuarios, dispositivos y configuración

| ID | Pregunta (propuesta) |
|---|---|
| P-US-01 | Cualquier cuenta Google (no solo @gmail.com) |
| P-US-02 ⭐ | Huella = passkey en el celular; en la laptop, QR + huella para entrar rápido (ADR-0003) |
| P-US-04 | Laptop: sesión de jornada, bloqueo tras X minutos sin uso, desbloqueo con QR + huella |
| P-US-05 | Auditoría: toda operación guarda usuario y fecha |
| P-US-07 | Voz: búsqueda por voz y dictado de cantidades en conteos |
| P-US-08 | ¿Celular Android o iPhone? ¿Navegador de la laptop? (informativo) |
| P-US-09 | Lector de código de barras USB para la laptop (recomendado, ~USD 20) |
| P-AD-01 | Lista inicial de parámetros de Configuración y Administración (doc 02, §J): ¿agregás algo? |
| P-AD-02 | Respaldo diario automático con copia fuera del VPS |

### Bloque I — Alcance y proceso

| ID | Pregunta (propuesta) |
|---|---|
| P-AL-01 ⭐ | Orden de etapas: (1) usuarios + listas/parsers + búsqueda, (2) ventas, (3) inventario, (4) pedidos y recepción por foto, (5) cuenta corriente, (6) reportes, gastos y anomalías avanzadas |
| P-AL-02 | ¿Hay fecha objetivo para empezar a usarlo? (informativo) |
| P-AL-03 | Español rioplatense y pesos como únicos idioma y moneda |
| P-AL-04 | Plan de proyecto en Markdown + Gantt (Mermaid) en el repo, opcionalmente reflejado en GitHub Issues |
