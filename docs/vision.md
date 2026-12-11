# Visión del producto

**Ferrebress**: sistema web interno de inventario, ventas y compras para una ferretería de barrio
(una sucursal, Responsable Inscripto).

## Problema
No hay sistema ni planillas: las ventas se anotan en un cuaderno y no hay registro de inventario.
El precio se calcula en el mostrador buscando el producto en la planilla Excel del proveedor,
restando descuentos, sumando un % de ganancia y redondeando hacia arriba.

## Objetivo
- Conocer en todo momento el **stock** de cada producto, **cuánto vale** y las **ventas** diarias,
  para saber si el negocio es **rentable**.
- Llegar en **~6 meses** a que el inventario del sistema coincida con el real, de forma incremental:
  las ventas descuentan, las recepciones suman y el empleado cuenta productos en sus ratos libres.
- Que al empleado le resulte **más fácil que el papel** (Constitución, art. 6 y 7).

## Usuarios
| Usuario | Uso principal |
|---|---|
| Vendedor (único empleado) | Vende, recibe mercadería, cuenta stock, arma pedidos. Sin conocimientos informáticos. |
| Administrador | Mantiene el sistema, autoriza usuarios, gestiona parsers y parámetros globales. |
| Dueño | Consulta indicadores del negocio. |

En el MVP los tres usuarios tienen los mismos permisos (RF-US-03).

## Dispositivos
Laptop con wifi en el mostrador (sin lector de huella), celular del empleado (cámara, huella,
micrófono) y un VPS en Oracle Cloud para alojar el sistema.

## Fuera del alcance del MVP
- Emisión de facturas o cualquier conexión con ARCA (solo se registra el tipo de comprobante).
- Funcionamiento sin internet (si se corta, se vende en papel y se carga después).
- Lectura automática de listas desde el correo.
- Unificar un mismo producto ofrecido por varios proveedores.

## Glosario
| Término | Definición |
|---|---|
| Lista de precios | Planilla Excel de un proveedor con sus productos y precios. |
| Parser | Código que lee un formato de lista de precios y lo convierte al modelo común. |
| Catálogo | Productos ofrecidos por los proveedores, según las listas importadas. |
| Producto | Artículo que vende la ferretería; en el MVP, un ítem del catálogo de un proveedor o un producto propio. |
| Stock | Cantidad del producto en el local. |
| Inventariado | Producto contado al menos una vez: su stock es confiable. Si nunca se contó, su stock es **desconocido**. |
| Costo | Precio de lista menos descuentos del proveedor, con IVA. |
| % de ganancia | Porcentaje que se suma al costo para obtener el precio de venta. |
| Pedido | Registro interno de una compra a un proveedor. |
| Recepción | Ingreso de mercadería al local, respaldado por remito o factura. |
| Cuenta corriente | Venta a crédito a un cliente autorizado. |
| Anomalía | Evento registrado que se aparta de lo esperado y merece revisión. |
| Configuración / Administración | Preferencias del usuario logueado / parámetros globales. |
