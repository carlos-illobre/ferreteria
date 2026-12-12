# Mapa de pantallas

> Primer artefacto de la etapa UI/UX: qué pantallas hay, qué muestran, qué se puede hacer en cada
> una y en qué estados pueden estar. Las maquetas se construyen a partir de este documento.
> Todas las pantallas existen en celular y laptop (RNF-06); cambia la disposición, no la función.

## Principios de diseño (derivados de la Constitución y los requisitos)
1. **Más fácil que el papel** (art. 7): la acción principal de cada pantalla, a un toque y destacada.
2. **Mínima escritura** (art. 6): escanear, elegir y confirmar antes que tipear.
3. **Sin sorpresas** (RNF-02): diseño estable; lo que se aprende no cambia.
4. **Todo explicado**: precios y montos calculados muestran su cálculo (RF-PR-04, RF-CC-04).
5. **Ahorro de batería**: las animaciones se pueden apagar (RF-CF-01).

## Navegación
| Celular: barra inferior | Laptop: menú lateral |
|---|---|
| **Catálogo** · **Vender** · **Inventario** · **Más** | Las mismas 4 secciones, con los ítems de "Inventario" y "Más" desplegados |

- **Inventario:** Contar · Recibir mercadería · Pedidos. [SI: nombres y contenido de Inventario y Más]
- **Más:** Ventas del día y caja · Clientes · Listas de precios · Facturas y gastos · Reportes ·
  Anomalías · Administración · Configuración · Errores y mejoras.
- Siempre visibles: indicador de **anomalías abiertas** (con cantidad) y, en la laptop, indicador de
  **celular conectado como lector** (RF-US-06).

## Componentes comunes
| Componente | Dónde se usa | Qué hace |
|---|---|---|
| **Buscador** | Catálogo, Vender, Contar, Pedido | Texto + botón de escanear (cámara). En la laptop recibe también lo escaneado desde el celular. Contextos venta/compra (CU-06). |
| **Tarjeta de producto** | Resultados de búsqueda | Nombre, marca, presentación, proveedor, precio sugerido, stock o "sin contar", discontinuado (RF-VE-01). |
| **Asociar código** | Al escanear un código desconocido | "No conozco este código: buscá el producto" → elegir → queda asociado (RF-VE-10). |
| **Fórmula explicada** | Vender, Detalle de producto, Cliente | Base (y su origen) → IVA → % ganancia, con valores (CU-07); el recargo y el redondeo van sobre el total de la venta. |
| **Selector de %** | Vender | 5 botones grandes (300/200/100/50/25); el último elegido, marcado (RF-PR-02). |
| **Teclado numérico grande** | Cantidades, montos, precio manual | Respeta el paso de venta de los productos fraccionables (RF-VE-07). |
| **Aviso de anomalía** | Tras una operación que la genera | Mensaje breve no bloqueante ("Quedó registrado en Anomalías"). |

## Pantallas

| ID | Pantalla | Sección | CU |
|---|---|---|---|
| P-01 | Ingreso | — | CU-01 |
| P-02 | Catálogo (inicio) | Catálogo | CU-06 |
| P-03 | Detalle de producto | Catálogo | CU-06, CU-07, CU-08, CU-11 |
| P-04 | Vender | Vender | CU-09, CU-07, CU-14 |
| P-05 | Ventas del día y caja | Más | CU-10 |
| P-06 | Contar | Inventario | CU-11 |
| P-07 | Recibir mercadería | Inventario | CU-13 |
| P-08 | Pedidos | Inventario | CU-12 |
| P-09 | Pedido | Inventario | CU-12 |
| P-10 | Clientes | Más | CU-14 |
| P-11 | Cliente | Más | CU-14 |
| P-12 | Listas de precios | Más | CU-04 |
| P-13 | Facturas y gastos | Más | CU-15 |
| P-14 | Reportes | Más | CU-16 |
| P-15 | Anomalías | Más | CU-03 |
| P-16 | Administración | Más | CU-02, CU-01 |
| P-17 | Configuración | Más | CU-02 |
| P-18 | Errores y mejoras | Más | CU-17 |

### P-01 Ingreso
- **Laptop:** QR de un solo uso con cuenta regresiva y los pasos "apuntá el celular / poné la huella"; "Continuar con Google" como alternativa. Referencia: [`referencias/login-laptop.webp`](referencias/login-laptop.webp).
- **Celular:** "Continuar con Google"; después, huella. Al escanear un QR de laptop: confirmación + huella.
- **Estados:** QR vencido (se renueva solo) · correo no autorizado · sin conexión · primera vez (ofrecer registrar huella).

### P-02 Catálogo (inicio)
- **Muestra:** buscador con foco listo; resultados con la foto de cada producto y el **precio de lista
  del proveedor** (RF-LP-17); al elegir uno, su ficha con el precio de venta y la fórmula.
- **Acciones:** **Agregar a la venta** (abre P-04 con el producto) · ver detalle (P-03) · escanear.
- **Estados:** sin listas importadas (invita a ir a P-12) · sin resultados · código desconocido (asociar).

### P-03 Detalle de producto
- **Muestra:** datos de la lista (todo lo que la identifica, fotos si hay), precio sugerido con
  fórmula explicada, precio sugerido del proveedor, último precio manual, stock y estado
  (inventariado o no), ubicación, stock mínimo, historial de precios, códigos de barras asociados.
- **Acciones:** agregar a la venta · contar · dar de baja (motivo) · agregar a pedido · editar ubicación y stock mínimo.
- **Estados:** discontinuado · no vendible · provisorio (pendiente de vincular a una lista).

### P-04 Vender
- **Muestra:** buscador; renglones (producto, cantidad, precio sugerido con fórmula desplegable,
  selector de %); total (redondeado al final).
- **Acciones:** agregar/quitar renglón · cambiar cantidad · elegir % · precio manual · aplicar descuento
  sugerido del proveedor (un toque) · **Cobrar**.
- **Cobrar (paso final, en la misma pantalla)** [SI]**:** Factura B (consumidor final, por defecto) o A (empresa con CUIT; se marca sola si el cliente es responsable inscripto) · cliente opcional (por defecto «Cliente de mostrador»), sin opción "sin factura" · un medio de pago, de una lista que muestra cuánto se cobra con cada uno (ya con su recargo)
  (con su recargo) · si es cuenta corriente, elegir cliente · confirmar.
- **Estados:** venta vacía · producto sin stock o sin contar (se vende igual) · precio manual fuera
  del umbral (aviso de anomalía) · venta confirmada.

### P-05 Ventas del día y caja [OK: ventas y caja en una sola pantalla]
- **Muestra:** ventas del día (hora, total, medio, comprobante, marca de diferida/anulada); totales por medio de pago.
- **Acciones:** anular · devolver productos (motivo) · **cargar venta diferida** (fecha real sin hora, cantidad y precio del papel) · **cerrar caja** (lo esperado por medio vs. lo contado).
- **Estados:** sin ventas · caja cerrada · diferencia en el cierre (aviso de anomalía).

### P-06 Contar
- **Muestra:** buscador/escáner con foco listo; producto encontrado con su stock actual; avance del
  inventario (% de lo vendido en los últimos N días ya inventariado, productos inventariados, valor).
- **Acciones:** ingresar cantidad contada · siguiente producto (flujo continuo) · dar de baja.
- **Estados:** primer conteo (pasa a inventariado) · diferencia en producto ya inventariado (aviso de anomalía).

### P-07 Recibir mercadería
- **Paso 1:** sacar foto del remito o factura (cámara).
- **Paso 2:** verificación: proveedor, número, fecha y renglones leídos, vinculados a productos y al
  pedido abierto; lo dudoso, resaltado para corregir.
- **Paso 3:** confirmar → suma stock; el pedido cambia de estado.
- **Estados:** leyendo · lectura dudosa · renglón sin producto en listas (se crea provisorio) ·
  diferencias con el pedido · precio facturado distinto (avisos de anomalía) · sin pedido.

### P-08 Pedidos
- **Muestra:** pedidos agrupados por estado (borrador, enviado, recibido parcial, recibido,
  cancelado), con proveedor y fecha esperada; atrasados destacados.
- **Acciones:** abrir (P-09) · nuevo pedido · cancelar.

### P-09 Pedido
- **Muestra:** proveedor; renglones (producto, cantidad, precio de lista, descuento); % de descuento
  del pedido precargado; fecha esperada; sugeridos por stock mínimo; buscador en contexto compra (con ofertas).
- **Acciones:** agregar/quitar · cambiar descuento del pedido o de un renglón · fijar fecha · marcar enviado.

### P-10 Clientes
- **Muestra:** buscador por nombre; lista con deuda actual de cada cliente; bloqueados marcados.
- **Acciones:** nuevo cliente (nombre + descripción + factura B/A y CUIT si es A + «puede llevar a cuenta») · abrir (P-11).

### P-11 Cliente
- **Muestra:** deuda a precio actual con su cálculo explícito; compras pendientes (fecha, productos, cantidades); pagos.
- **Acciones:** **cobrar** (total o parcial) · bloquear/desbloquear · editar.

### P-12 Listas de precios
- **Muestra:** listas vigentes por proveedor (fecha, cantidad de productos); planillas pendientes de parser.
- **Acciones:** **importar archivo** · ver resumen de la última importación (nuevos, cambios de precio,
  discontinuados, filas no leídas) · responder el selector de IVA cuando aparece.
- **Estados:** importando · importada · pendiente (sin parser) · rechazada (dos parsers la reconocen).

### P-13 Facturas y gastos
- **Muestra:** facturas de proveedores por vencer y vencidas; gastos del mes; recurrentes a confirmar.
- **Acciones:** registrar factura · marcar pagada · registrar gasto · confirmar recurrente (un toque).

### P-14 Reportes
- **Muestra:** selector de período (día/semana/mes/año); gráfico de ventas; indicadores de RF-RE-02; gastos y resultado.
- **Acciones:** cambiar período · tocar un indicador para ver el detalle.

### P-15 Anomalías
- **Muestra:** lista (abiertas primero) con tipo, descripción, fecha, usuario; filtros por tipo y fecha.
- **Acciones:** abrir la operación de origen · marcar revisada con comentario.

### P-16 Administración
- **Muestra:** parámetros agrupados por módulo con valor actual e inicial; usuarios autorizados.
- **Acciones:** cambiar un parámetro (validado) · agregar o quitar correos autorizados.

### P-17 Configuración
- **Muestra:** preferencias del usuario (MVP: animaciones activadas).
- **Acciones:** activar/desactivar.

### P-18 Errores y mejoras
- **Muestra:** lista de reportes (pendientes primero) con tipo (error o mejora), mensaje, quién, cuándo,
  pantalla de origen y capturas; filtros por tipo y estado.
- **Acciones:** nuevo reporte · ver un reporte con sus capturas en grande · marcar Pendiente, Hecho o Descartado.
- **En todas las pantallas:** un botón chico de reportar abre el formulario con la captura de esa pantalla ya
  adjunta; al mandar, se vuelve a la pantalla igual que estaba.
- **Estados:** sin reportes · reporte sin capturas · mensaje vacío (no deja mandar).

## Cobertura
Cada CU tiene al menos una pantalla: CU-01 (P-01, P-16) · CU-02 (P-16, P-17) · CU-03 (P-15) ·
CU-04 (P-12) · CU-05 (sin pantalla: código) · CU-06 (P-02, P-03) · CU-07 (P-03, P-04) · CU-08 (P-03) ·
CU-09 (P-04) · CU-10 (P-05) · CU-11 (P-06, P-03) · CU-12 (P-08, P-09) · CU-13 (P-07) · CU-14 (P-10,
P-11, P-04) · CU-15 (P-13) · CU-16 (P-14) · CU-17 (P-18).
