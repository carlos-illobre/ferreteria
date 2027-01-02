# Visión del producto

**Ferrebress**: sistema web interno de inventario, ventas y compras para una ferretería de barrio, de una sola
sucursal, que factura A y B.

## Problema
Un comercio chico sin sistema anota las ventas en un cuaderno y no tiene registro de inventario.
El precio se calcula en el mostrador buscando el producto en la planilla Excel del proveedor,
restando descuentos, sumando un % de ganancia y redondeando hacia arriba.

## Objetivo
- Conocer en todo momento el **stock** de cada producto, **cuánto vale** y las **ventas** diarias,
  para saber si el negocio es **rentable**.
- Llegar en **~6 meses** a que el inventario del sistema coincida con el real, de forma incremental:
  las ventas descuentan, las recepciones suman y los productos se cuentan de a poco.
- Que al vendedor le resulte **más fácil que el papel** (Constitución, art. 6 y 7).

## Usuarios
| Usuario | Uso principal |
|---|---|
| Vendedor | Vende, recibe mercadería, cuenta stock, arma pedidos. No se le piden conocimientos informáticos. |
| Administrador | Mantiene el sistema, autoriza usuarios, gestiona recetas y parámetros globales. |
| Dueño | Consulta indicadores del negocio. |

Lo que cada uno puede ver y hacer lo deciden los roles que se arman en la pantalla Roles, con permisos fijos
(RF-US-03, CU-19).

## Dispositivos
Está pensado para una laptop con cámara y Chrome en el mostrador (no hace falta lector de huella), un celular Android
con Chrome (cámara, huella) y un VPS en Oracle Cloud para alojar el sistema.

## El MVP cubre
- **Precios:** importa las listas de los proveedores y calcula el precio sugerido de cada producto con la
  fórmula a la vista (base, IVA, ganancia), redondeando el total de la venta.
- **Ventas:** busca o escanea el producto (con la cámara de la compu o del celular), cobra con factura A o B y
  un medio de pago, vende a cuenta corriente, carga ventas en papel, anula, devuelve y cierra la caja.
- **Inventario:** cuenta productos, registra bajas, ubicación y mínimo, y muestra el avance del inventario.
- **Compras:** arma pedidos internos, recibe mercadería con la foto del remito o la factura y registra las
  facturas a pagar.
- **Clientes:** carga clientes, cobra la deuda a precio actual e imputa pagos parciales.
- **Control:** anomalías para revisar, reportes de rentabilidad y costos fijos, errores y mejoras.
- **Acceso y ajustes:** ingreso con Google y huella, roles con permisos (ampliación del MVP, en un módulo
  reutilizable en otras aplicaciones), Administración para los parámetros de todos y Configuración para las
  preferencias de cada usuario.

## Fuera del alcance del MVP
- Integraciones con terceros del negocio: ARCA (no se emiten facturas), proveedores, Mercado Pago,
  bancos, clientes (WhatsApp, comprobantes, notificaciones).
- Funcionamiento sin internet (si se corta, se vende en papel y se carga después). Es una ampliación aparte, solo para
  el mostrador ([requerimientos](requerimientos/sin-internet.md)).
- Lectura automática de listas desde el correo.
- Unificar un mismo producto ofrecido por varios proveedores; listas en dólares.
- Recorrer la aplicación y vender por voz (buscar por voz ya está: RF-VE-21); pago con más de un medio en una venta; presupuestos; etiquetas de góndola.
- Límite de crédito y resumen de deuda para clientes; exportar reportes;
  consultar fotos de remitos (se borran al procesarlas); notificaciones push.
- **Auditoría total** (quién hizo qué): módulo reutilizable en otras aplicaciones, separado del código de
  Ferrebress. Se engancha a un único punto declarado por donde pasan todas las escrituras, sin código mezclado en
  cada operación.
- **Observabilidad y alertas:** registros consultables y avisos por correo al responsable. Los errores
  inesperados del servidor y del navegador ya llegan a Anomalías (RF-AN-05); además se escribe el registro del
  servicio y se miden los supuestos (RNF-20).
- Pantalla de **indicadores** (KPI) que muestra los supuestos medidos de la arquitectura (RNF-20): en el
  MVP solo se miden y se guardan.

## Glosario
| Término | Definición |
|---|---|
| Lista de precios | Planilla Excel de un proveedor con sus productos y precios. |
| Receta | Datos que dicen cómo leer un formato de lista de precios; los lee el motor de la aplicación (ADR-0067). En pantalla, también «lector». |
| Parser | Lector programado de antes (3GE, ERPA, IXNOVA): ya no importa, controla a las recetas mientras se prueban. |
| Catálogo | Productos ofrecidos por los proveedores, según las listas importadas. |
| Producto | Artículo que vende la ferretería: un ítem de la lista de algún proveedor, o un producto **provisorio** recibido antes de estar en una lista. |
| Stock | Cantidad del producto en el local. |
| Inventariado | Producto contado al menos una vez: su stock es confiable. Si nunca se contó, su stock es **desconocido**. |
| Base del precio | Costo del que parte el cálculo del precio de venta (RF-PR-08). |
| % de ganancia | Porcentaje que se suma al costo para obtener el precio de venta. |
| Pedido | Registro interno de una compra a un proveedor. |
| Descuento real | El único % que equivale a varios descuentos del proveedor, uno sobre otro: 10+5+3 es 17,07 % (RF-CO-05). |
| Recepción | Ingreso de mercadería al local, respaldado por remito o factura. |
| Cuenta corriente | Venta a crédito a un cliente autorizado. |
| Anomalía | Evento registrado que se aparta de lo esperado y merece revisión. |
| Configuración / Administración | Preferencias del usuario logueado / parámetros globales. |
| Provisorio | Producto que vino en un remito o una factura y no está en ninguna lista; se vende igual y queda para vincular (RF-CO-08). |
| No vendible | Ítem de una lista con precio simbólico (exhibidor, muestrario); no aparece al vender (RF-LP-14). |
| Discontinuado | Producto que dejó de venir en la lista nueva de su proveedor; se sigue viendo en la búsqueda, marcado (RF-LP-07, RF-VE-01). |
| Oferta | Precio rebajado con vencimiento que trae una lista; se ve y se usa al armar pedidos (RF-LP-16). |
| Factura A / B | Comprobante de cada venta: A para empresa con CUIT, B para consumidor final; se registra, no se emite (RF-VE-03). |
| Venta en papel | Venta anotada a mano (por ejemplo, sin internet) y cargada después con su fecha real (RF-VE-05). |
| Código desconocido | Código de barras que el sistema no tiene; al escanearlo se busca el producto y queda asociado (RF-VE-10). |
| Precio a mano | Precio que el vendedor escribe en lugar del sugerido; queda registrado quién y cuándo (RF-PR-05, RF-PR-10). |
