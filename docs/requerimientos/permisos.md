# US — Anexo: catálogo de permisos

Los permisos fijos de RF-US-15, agrupados por pantalla. El **id** es el nombre en el código (lo que guarda la base
y lo que declara cada pedido al servidor, [ADR-0047](../adr/0047-roles-y-permisos.md)); el **nombre** y **qué deja
hacer** son los textos que muestra la pantalla Roles, tal cual; la **pantalla** es el grupo en el que los muestra.
El SuperAdministrador los tiene todos (RF-US-17). En el código, cada funcionalidad declara los suyos en un archivo de
su carpeta; esta tabla es la suma de esos archivos y tiene que coincidir con ellos.

**Necesita:** los permisos que se marcan solos al marcar este, y que no se pueden desmarcar mientras este siga
marcado (RF-US-16). Una pantalla aparece en el menú si la persona tiene al menos uno de sus permisos. Los costos (precio de lista,
base del precio) no tienen permiso propio: Vender calcula el precio en el dispositivo a partir del costo y el % que
se elige, así que quien vende puede deducirlo. Pedidos, Recepción, Facturas, Planillas y el Historial también los
muestran: quien tiene esos permisos los ve ahí.

| Pantalla | Id | Nombre | Qué deja hacer | Necesita | CU |
|---|---|---|---|---|---|
| Vender (P-04) | `sell.charge` | Vender | Armar una venta y cobrarla, también a cuenta corriente y con precio a mano. | — | CU-09 |
| Productos y ficha (P-02, P-03) | `products.view` | Ver productos | Buscar productos y ver su ficha: precio, cómo se forma, stock, ubicación e historial. | — | CU-06, CU-07, CU-08 |
| | `products.edit` | Cambiar productos | Asociar códigos de barras, sacar fotos, cambiar ubicación y mínimo, elegir el % de ganancia y dar de baja unidades, desde cualquier pantalla. | `products.view` | CU-06, CU-08, CU-11 |
| Planillas e Historial (P-12, P-12b) | `lists.import` | Listas de precios | Ver las listas de cada proveedor, importar planillas y ver el historial de precios. | — | CU-04 |
| Inventario (P-06) | `count.save` | Contar stock | Ver el avance del inventario y cargar lo contado. | — | CU-11 |
| Recepción (P-07) | `receive.save` | Recibir mercadería | Sacar la foto del remito, revisarlo y sumar la mercadería al stock. | — | CU-13 |
| Pedidos (P-08, P-09) | `orders.manage` | Pedidos | Ver, armar, mandar, cancelar y borrar pedidos a proveedores. | — | CU-12 |
| Facturas (P-13b) | `invoices.manage` | Facturas de proveedores | Ver lo que se debe a cada proveedor, cargar facturas y marcarlas pagadas. | — | CU-15 |
| Ventas del día y caja (P-05) | `sales.view` | Ver ventas | Ver las ventas de cualquier día y los totales por medio de pago. | — | CU-10 |
| | `sales.void` | Anular y devolver | Anular una venta o devolver productos, con su motivo. | `sales.view` | CU-10 |
| | `sales.paper` | Ventas en papel | Cargar las ventas anotadas en el cuaderno. | `sales.view` | CU-10 |
| | `cash.manage` | Caja | Abrir, cerrar y volver a abrir la caja. | `sales.view` | CU-10 |
| Clientes (P-10, P-11) | `customers.view` | Ver clientes | Ver los clientes, lo que deben y sus compras y pagos. | — | CU-14 |
| | `customers.edit` | Cambiar clientes | Agregar, editar, bloquear, desbloquear y borrar clientes. | `customers.view` | CU-14 |
| | `customers.charge` | Cobrar cuentas | Cobrarle a un cliente lo que debe, todo o una parte. | `customers.view` | CU-14 |
| Costos fijos (P-13) | `expenses.manage` | Costos fijos | Ver, anotar y confirmar los costos fijos e impuestos. | — | CU-15 |
| Reportes (P-14) | `reports.view` | Reportes | Ver cuánto se vendió, la ganancia, los costos y el resultado. | — | CU-16 |
| Anomalías (P-15) | `anomalies.view` | Ver anomalías | Ver la lista de anomalías y su detalle. | — | CU-03 |
| | `anomalies.resolve` | Resolver anomalías | Marcarlas revisadas y usar sus arreglos de un toque (precio, recuento, vincular, pedir el lector). | `anomalies.view` | CU-03 |
| Sugerencias (P-18) | `feedback.manage` | Sugerencias | Ver los reportes de errores y mejoras y marcarlos hechos o descartados. | — | CU-17 |
| Administración (P-16) | `params.edit` | Parámetros | Cambiar los parámetros de todos y las categorías de costos fijos. | — | CU-02 |
| | `users.manage` | Autorizar correos | Agregar o quitar los correos que pueden entrar. | — | CU-01 |
| | `users.roles` | Dar roles | Dar y quitar roles a otras personas (nunca a uno mismo), menos SuperAdministrador. | — | CU-19 |
| | `users.superAdmin` | Dar o quitar SuperAdministrador | Dar o quitar el rol SuperAdministrador a otras personas (nunca a uno mismo). | `users.roles` | CU-19 |
| Roles (P-20) | `roles.manage` | Roles | Crear roles; renombrar, borrar y sumar o sacar permisos a los roles que no tiene quien lo usa. | — | CU-19 |

## Sin permiso

Lo que puede cualquiera que entra (RF-US-22): entrar y salir, registrar la huella, conectar el celular como lector o
cámara de la compu, Configuración (sus preferencias) y el botón de reportar de la cabecera.

## Lo que comparten varias pantallas

Un dato que usan varias pantallas se pide con cualquiera de sus permisos:

| Qué | Lo pide quien tiene |
|---|---|
| El catálogo del dispositivo y sus cambios (buscador) | `products.view`, `sell.charge`, `count.save`, `orders.manage` o `receive.save` |
| Los clientes que ofrece Vender, con su deuda | `sell.charge` |
| La cantidad de anomalías abiertas del menú | `anomalies.view` |
| La cantidad de pedidos que esperan mercadería del menú | `orders.manage` o `receive.save` |
| Descartar una foto leída sin confirmarla | El permiso de la pantalla que la leyó |
| La lista de correos de Administración | `users.manage` o `users.roles` |
| La lista de roles en Administración | `users.roles` o `roles.manage` |
| Quién puede dar un permiso que falta: los roles que lo tienen y el nombre de quienes pueden darlos (RF-US-28) | Cualquiera que entra |
