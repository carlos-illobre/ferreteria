# Preguntas pendientes

> Documento vivo: cuando una pregunta se responde, se pasa al requerimiento correspondiente y se
> **borra de aquí**. Responder por ID con **SI / OK / NO** o con texto. Entre paréntesis, la
> propuesta del analista. Nada se da por aceptado sin respuesta (Constitución, art. 4).

## Transversales

- **Q-03** Descuento del proveedor (RF-CO-05): ¿un único % por orden de compra, o un % por
  renglón? ¿Hay descuentos sucesivos (ej. 10% + 5%)? (Un % por orden, con la posibilidad de cambiarlo en un renglón; sin descuentos sucesivos en el MVP)

## Listas de precios y catálogo

- **Q-04** Formatos aceptados (.xlsx, .xls y .csv; PDF fuera del MVP).
- **Q-05** Campos mínimos que debe entregar un parser (código del proveedor, descripción y precio; el resto opcional).
- **Q-06** Listas en dólares (moneda informada por el parser; cotización en Administración).
- **Q-07** Productos que dejan de estar en la lista nueva (se marcan discontinuados; no se borran).
- **Q-08** ¿Cada cuánto llegan listas nuevas? (informativo)
- **Q-09** Unidad de compra y unidad de venta con factor de conversión (caja = 100 unidades).
- **Q-10** Venta fraccionada con cantidades decimales (metros, kg).
- **Q-11** Productos propios sin proveedor, con costo cargado a mano como excepción justificada.
- **Q-12** Formato 3GE con precio unitario y precio por bulto: costo = precio unitario.
- **Q-13** Precio sugerido por el proveedor (formato ERPA): se muestra como referencia en la venta, sin usarlo en el cálculo.
- **Q-14** Ofertas con vencimiento (formato IXNOVA): visibles al buscar para comprar.
- **Q-15** Descuentos por cantidad escritos en la descripción: se muestran tal cual, sin interpretarlos.
- **Q-16** Ítems a $0,01 (exhibidores, muestrarios): se importan como "no vendibles".
- **Q-17** Desde la búsqueda en el catálogo se agrega el producto a un pedido en borrador del proveedor.

## Precio de venta

- **Q-18** Precio manual: se registra quién lo cargó; si difiere del sugerido más que un % configurable, anomalía.
- **Q-19** Recargo o descuento por medio de pago, configurable (ej. crédito +10%), sin cuotas.
- **Q-20** Etiquetas de precio para góndola (fuera del MVP).

## Ventas

- **Q-21** El boceto de login muestra "Transf.": ¿se agrega **transferencia bancaria** como medio de pago?
- **Q-22** Pago mixto (parte efectivo, parte Mercado Pago).
- **Q-23** Anulación y devolución de ventas, con motivo y reingreso de stock; anomalía informativa.
- **Q-24** Cierre de caja diario por medio de pago; las diferencias generan anomalía.
- **Q-25** Comprobante para el cliente (ticket o WhatsApp) (fuera del MVP).
- **Q-26** Presupuestos (fuera del MVP).
- **Q-27** Al vender un ítem del catálogo que todavía no es producto, se crea el producto automáticamente.
- **Q-28** Mercado Pago: solo se registra el medio, sin integración.
- **Q-29** Ventas diferidas: hasta 7 días atrás (configurable), marcadas y listadas como anomalía informativa; se respeta el precio anotado en papel.
- **Q-30** Búsqueda de productos por voz.

## Inventario

- **Q-31** Conteo: escanear o buscar el producto e indicar la cantidad (teclado grande o voz).
- **Q-32** Si el conteo difiere del stock de un producto inventariado: se ajusta y se genera anomalía.
- **Q-33** Indicador de avance del inventario visible en la pantalla principal.
- **Q-34** ¿Qué porcentaje aproximado de productos tiene código de barras? (informativo)
- **Q-35** Ubicación en el local, texto libre opcional.
- **Q-36** Stock mínimo opcional; los productos por debajo aparecen sugeridos al armar pedidos.
- **Q-37** Bajas por rotura, vencimiento o uso propio, con motivo.

## Compras, recepción y proveedores

- **Q-38** ¿Cómo se envían hoy los pedidos? (el sistema genera un texto para compartir por WhatsApp)
- **Q-39** Estados del pedido: borrador → enviado → recibido parcial → recibido → cancelado; aviso de atrasados.
- **Q-40** La recepción se vincula al pedido abierto, o se registra sin pedido; las diferencias generan anomalía.
- **Q-41** Renglón del remito sin producto en el catálogo: se vincula buscándolo o se crea un producto propio.
- **Q-42** El costo de la factura de compra reemplaza al de la lista.
- **Q-43** Pagos a proveedores: facturas con vencimiento que se marcan pagadas, sin conciliación bancaria.
- **Q-44** Las fotos de remitos y facturas se guardan indefinidamente.

## Cuenta corriente

- **Q-45** Datos del cliente: nombre y teléfono; DNI/CUIT, dirección y notas opcionales.
- **Q-46** Límite de crédito opcional; superarlo permite vender pero genera anomalía.
- **Q-47** Pagos parciales, imputados de la deuda más vieja a la más nueva.
- **Q-48** Botón para compartir el resumen de deuda por WhatsApp.
- **Q-49** Bloquear un cliente para nuevas ventas en cuenta corriente, conservando su historial.
- **Q-50** Deuda a precio actual cuando la venta fue con precio manual: se aplica al precio original la variación del costo desde la fecha de venta.

## Reportes y gastos

- **Q-51** Indicadores: ventas por período, medio de pago y comprobante; margen bruto; compras;
  deudas de clientes y con proveedores; productos más vendidos; avance del inventario; anomalías abiertas.
- **Q-52** Exportar reportes a Excel.
- **Q-53** Montos nominales, sin ajuste por inflación.
- **Q-54** Gastos: categorías iniciales (alquiler, sueldos, servicios, impuestos, otros) y gastos recurrentes que se confirman con un toque.

## Anomalías

- **Q-55** Anomalías adicionales propuestas: precio manual muy distinto del sugerido · venta por
  debajo del costo · diferencia de conteo · diferencia entre pedido y recepción · aumento de costo
  del proveedor mayor a X% · cliente que supera su límite · anulación o devolución · diferencia de
  cierre de caja · lectura de foto corregida · lista con muchas filas ilegibles · pedido atrasado.
- **Q-56** Una anomalía se marca como "revisada" con un comentario (cualquier usuario).
- **Q-57** Notificaciones push de anomalías (fuera del MVP).

## Usuarios, dispositivos y operación

- **Q-58** Se acepta cualquier cuenta Google, no solo @gmail.com.
- **Q-59** Laptop: sesión que dura la jornada; se bloquea tras X minutos sin uso y se desbloquea con QR + huella.
- **Q-60** Auditoría: cada operación guarda usuario y fecha.
- **Q-61** ¿El celular es Android o iPhone? ¿Qué navegador usa la laptop? (informativo)
- **Q-62** Lector de código de barras USB para la laptop (~USD 20, recomendado).
- **Q-63** Respaldo diario automático con copia fuera del VPS.

## Configuración

- **Q-64** Parámetros candidatos. Configuración: tamaño de letra, sonido y vibración al escanear,
  uso de voz, tiempo de bloqueo, pantalla de inicio. Administración: % de diferencia de precio manual
  que dispara anomalía, habilitar o deshabilitar el precio manual y el conteo manual, recargos por
  medio de pago, cotización del dólar, alícuota de IVA por defecto, umbrales de anomalías,
  categorías de gastos. ¿Agregás o quitás alguno?

## Alcance y proyecto

- **Q-65** ¿Hay fecha objetivo para empezar a usarlo? (informativo)
- **Q-66** Español rioplatense y pesos como únicos idioma y moneda.
- **Q-67** Plan de proyecto en Markdown con diagrama de Gantt (Mermaid) en el repo; ¿también en GitHub Issues/Projects?
