# US — Anexo: catálogo de permisos

Los permisos fijos de RF-US-15, agrupados por pantalla. El **id** es el nombre en el código (lo que guarda la base
y lo que declara cada pedido al servidor, [ADR-0047](../adr/0047-roles-y-permisos.md)); el **nombre** y **qué deja
hacer** son los textos que muestra la pantalla Roles, tal cual; la **pantalla** es el grupo en el que los muestra.
Los marcados **exclusivo** son solo del rol SuperAdministrador, que tiene esos y ningún otro; ningún otro rol puede
tenerlos (RF-US-17). El rol Administrador empieza con los marcados **Administrador**. Todo lo exclusivo pide confirmar en el dispositivo
justo antes (RF-US-29). Nadie suma a un rol un permiso que no tiene ni da un rol con un permiso que no tiene,
salvo el SuperAdministrador (RF-US-32). En el código, cada funcionalidad declara los suyos en un archivo de
su carpeta; esta tabla es la suma de esos archivos y tiene que coincidir con ellos.

**Necesita:** los permisos que se marcan solos al marcar este, y que no se pueden desmarcar mientras este siga
marcado (RF-US-16). Una pantalla aparece en el menú si la persona tiene al menos uno de sus permisos. Los costos (precio de lista,
base del precio) no tienen permiso propio: Vender calcula el precio en el dispositivo a partir del costo y el % que
se elige, así que quien vende puede deducirlo. Pedidos, Recepción, Facturas, Planillas y el Historial también los
muestran: quien tiene esos permisos los ve ahí.

| Pantalla | Id | Nombre | Qué deja hacer | Necesita | Rol fijo | CU |
|---|---|---|---|---|---|---|
| Vender (P-04) | `sell.charge` | Vender | Armar una venta y cobrarla, también a cuenta corriente y con precio a mano. | — | — | CU-09 |
| Productos y ficha (P-02, P-03) | `products.view` | Ver productos | Buscar productos y ver su ficha: precio, cómo se forma, stock, ubicación e historial. | — | — | CU-06, CU-07, CU-08 |
| | `products.edit` | Cambiar productos | Asociar códigos de barras, sacar fotos, cambiar ubicación y mínimo, elegir el % de ganancia y dar de baja unidades, desde cualquier pantalla. | `products.view` | — | CU-06, CU-08, CU-11 |
| Planillas e Historial (P-12, P-12b) | `lists.import` | Listas de precios | Ver las listas de cada proveedor, importar planillas y ver el historial de precios. | — | — | CU-04 |
| Inventario (P-06) | `count.save` | Contar stock | Ver el avance del inventario y cargar lo contado. | — | — | CU-11 |
| Recepción (P-07) | `receive.save` | Recibir mercadería | Sacar la foto del remito, revisarlo y sumar la mercadería al stock. | — | — | CU-13 |
| Pedidos (P-08, P-09) | `orders.manage` | Pedidos | Ver, armar, mandar, cancelar y borrar pedidos a proveedores. | — | — | CU-12 |
| Facturas (P-13b) | `invoices.manage` | Facturas de proveedores | Ver lo que se debe a cada proveedor, cargar facturas y marcarlas pagadas. | — | — | CU-15 |
| Ventas del día y caja (P-05) | `sales.view` | Ver ventas | Ver las ventas de cualquier día y los totales por medio de pago. | — | — | CU-10 |
| | `sales.void` | Anular y devolver | Anular una venta o devolver productos, con su motivo. | `sales.view` | — | CU-10 |
| | `sales.paper` | Ventas en papel | Cargar las ventas anotadas en el cuaderno. | `sales.view` | — | CU-10 |
| | `cash.manage` | Caja | Abrir, cerrar y volver a abrir la caja. | `sales.view` | — | CU-10 |
| Clientes (P-10, P-11) | `customers.view` | Ver clientes | Ver los clientes, lo que deben y sus compras y pagos. | — | — | CU-14 |
| | `customers.edit` | Cambiar clientes | Agregar, editar, bloquear, desbloquear y borrar clientes. | `customers.view` | — | CU-14 |
| | `customers.charge` | Cobrar cuentas | Cobrarle a un cliente lo que debe, todo o una parte. | `customers.view` | — | CU-14 |
| Costos fijos (P-13) | `expenses.manage` | Costos fijos | Ver, anotar y confirmar los costos fijos e impuestos. | — | — | CU-15 |
| Reportes (P-14) | `reports.view` | Reportes | Ver cuánto se vendió, la ganancia, los costos y el resultado. | — | — | CU-16 |
| Anomalías (P-15) | `anomalies.view` | Ver anomalías | Ver la lista de anomalías y su detalle. | — | — | CU-03 |
| | `anomalies.resolve` | Resolver anomalías | Marcarlas revisadas y usar sus arreglos de un toque (precio, recuento, vincular, pedir el lector). | `anomalies.view` | — | CU-03 |
| Sugerencias (P-18) | `feedback.manage` | Sugerencias | Ver los reportes de errores y mejoras y marcarlos hechos o descartados. | — | — | CU-17 |
| Administración (P-16) | `params.edit` | Parámetros | Cambiar los parámetros de todos y las categorías de costos fijos. | — | Administrador | CU-02 |
| | `users.manage` | Autorizar correos | Agregar correos que pueden entrar y quitar los de quienes no tienen un rol fijo. | — | Administrador | CU-01 |
| | `users.roles` | Dar roles | Dar y quitar los roles que no son fijos a otras personas que no tienen Administrador. | — | Administrador | CU-19 |
| | `users.rolesSelf` | Darse roles | Darse y quitarse a uno mismo los roles que no son fijos. | — | Administrador | CU-19 |
| | `fixed.rolesOfAdmin` | Roles de un Administrador | Dar y quitar los roles que no son fijos a otra persona que tiene Administrador, y cambiar o borrar un rol que no es fijo si lo tiene alguien con Administrador. | — | exclusivo | CU-19 |
| | `fixed.giveAdmin` | Dar o quitar Administrador | Dar o quitar el rol Administrador a cualquier persona, también a uno mismo. | — | exclusivo | CU-19 |
| | `fixed.giveSuperAdmin` | Dar o quitar SuperAdministrador | Dar el rol SuperAdministrador a otra persona, o quitárselo; nunca a uno mismo. | — | exclusivo | CU-19 |
| | `fixed.removeAccount` | Quitar cuentas con rol fijo | Quitar el correo de alguien que tiene Administrador o SuperAdministrador (nunca el propio). | — | exclusivo | CU-01 |
| Roles (P-20) | `roles.manage` | Roles | Crear roles; renombrar, borrar y sumar o sacar permisos a los roles que no son fijos. | — | Administrador | CU-19 |
| | `fixed.editAdmin` | Cambiar el rol Administrador | Sumarle o sacarle permisos al rol Administrador (nunca uno exclusivo). | — | exclusivo | CU-19 |

## Propuestos (ampliación, todavía sin código)

Pasan a la tabla de arriba, en el lugar indicado, cuando la construcción los declara en su `permissions.ts` (la prueba
del catálogo compara la tabla con el código).

- **Copias de seguridad** (CU-20, [ADR-0048](../adr/0048-copias-de-seguridad-en-google-drive.md)): pantalla
  Administración (P-16), antes de `fixed.removeAccount`; id `backups.manage`; nombre «Copias de seguridad»; qué deja
  hacer: «Conectar y desconectar el Google Drive de las copias, hacer una copia en el momento y cambiar sus ajustes
  (cada cuántas horas, copia de cierre, cuántas se guardan, prueba de restauración y avisos).»; necesita: —; **exclusivo** (pide confirmar, RF-US-29).
- **Actividad** (CU-21, [ADR-0050](../adr/0050-auditoria.md)): pantalla Actividad (P-21, nueva, después de Roles); id
  `audit.manage`; nombre «Actividad»; qué deja hacer: «Ver qué hizo cada persona en la aplicación, revisar que nadie
  haya cambiado ese registro y elegir cuántos años se guarda.»; necesita: —; **exclusivo** (ver no pide confirmar;
  cambiar cuántos años se guarda sí, RF-US-29).
- **Anomalías por permiso** (CU-03, [ADR-0052](../adr/0052-anomalias-por-permiso.md)), pantalla Anomalías (P-15):
  - `anomalies.view` cambia su texto a «Ver las anomalías del negocio y su detalle.», y `anomalies.resolve` a «Marcar
    revisadas las del negocio y usar sus arreglos de un toque (precio, recuento, vincular, pedir el lector).»;
  - después de `anomalies.resolve`: id `anomalies.errors`; nombre «Errores de la aplicación»; qué deja hacer: «Ver los
    errores inesperados del servidor y de las pantallas, y marcarlos revisados.»; necesita: —; rol fijo
    **Administrador** (una migración se lo suma al rol que ya existe);
  - después de `anomalies.errors`: id `anomalies.security`; nombre «Anomalías de seguridad»; qué deja hacer: «Ver y
    revisar las anomalías de seguridad, y cambiar los topes de los reportes de errores.»; necesita: —; **exclusivo**
    (ver no pide confirmar; revisar y cambiar los topes sí, RF-US-29).

- **Procesos** (CU-22, [ADR-0051](../adr/0051-diagramas-bpmn.md)): pantalla nueva Procesos (P-24), después de Roles (P-20);
  - `processes.view`, «Ver procesos»: «Ver los diagramas de los procesos y sus versiones, y bajarlos como archivo o
    imagen.»; necesita: —;
  - `processes.edit`, «Cambiar procesos»: «Crear diagramas, cambiarlos, traerlos de un archivo, cambiarles el nombre y
    volver a una versión anterior.»; necesita: `processes.view`;
  - `processes.delete`, «Borrar procesos»: «Borrar diagramas con todas sus versiones.»; necesita: `processes.view`.
  - Ninguno es exclusivo ni pide confirmar, y ninguno está en el rol Administrador al empezar. La lista y un diagrama
    se piden con `processes.view`.

## Sin permiso

Lo que puede cualquiera que entra (RF-US-22): entrar y salir, registrar la huella (con prueba reciente, RF-US-33),
conectar el celular como lector o cámara de la compu, Configuración (sus preferencias) y el botón de reportar de la cabecera.

## Lo que comparten varias pantallas

Un dato que usan varias pantallas se pide con cualquiera de sus permisos:

| Qué | Lo pide quien tiene |
|---|---|
| El catálogo del dispositivo y sus cambios (buscador) | `products.view`, `sell.charge`, `count.save`, `orders.manage` o `receive.save` |
| Los clientes que ofrece Vender, con su deuda | `sell.charge` |
| La cantidad de anomalías abiertas del menú y de Reportes (cuenta solo los tipos que la persona ve, RF-AN-04) | Cualquier permiso que ve un tipo: `anomalies.view`, `anomalies.errors`, `anomalies.security` o `backups.manage` |
| La cantidad de pedidos que esperan mercadería del menú | `orders.manage` o `receive.save` |
| Descartar una foto leída sin confirmarla | El permiso de la pantalla que la leyó |
| La lista de correos de Administración, con los roles de cada uno | `users.manage`, `users.roles`, `users.rolesSelf` o un permiso exclusivo (el SuperAdministrador ve en Administración solo esta lista, sin los parámetros) |
| El estado de las copias de seguridad en Administración (cuenta conectada sin el correo, última copia, cuántas se guardan) | `backups.manage` |
| La lista de roles en Administración | `users.roles`, `users.rolesSelf`, `roles.manage` o un permiso exclusivo |
| Un archivo guardado (foto leída, captura de Sugerencias, planilla, foto de producto, logo de cliente) | El permiso de la pantalla que lo muestra |
| Quién puede dar un permiso que falta: los roles que lo tienen y el nombre de quienes pueden darlos (RF-US-28) | Cualquiera que entra |
