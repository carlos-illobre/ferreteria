# US — Anexo: catálogo de permisos

Los permisos fijos de RF-US-15, agrupados por pantalla. El **id** es el nombre en el código (lo que guarda la base
y lo que declara cada pedido al servidor, [ADR-0047](../adr/0047-roles-y-permisos.md)); el **nombre** y **qué deja
hacer** son los textos que muestra la pantalla Roles, tal cual; la **pantalla** es el grupo en el que los muestra.
Los marcados **exclusivo** son solo del rol SuperAdministrador, que tiene además todos los de Administrador; ningún otro
rol puede tenerlos (RF-US-17). Ver las copias, hacerlas y cambiar sus ajustes son suyos de fábrica, pero se le pueden dar a un rol (RF-CF-30). **De fábrica** dice con qué empieza cada rol que viene con la instalación (RF-US-37): Encargado,
Gerente, Contador y RRHH se cambian, se renombran o se borran como cualquiera. Todo lo exclusivo, y lo marcado **confirma**, pide confirmar en el dispositivo
justo antes (RF-US-29). Una persona puede hacer exactamente la suma de los permisos de sus roles: ninguno quita, y nada
pregunta qué rol tiene ([ADR-0064](../adr/0064-el-permiso-es-la-unidad.md)). En el código, cada funcionalidad declara los suyos en un archivo de
su carpeta; esta tabla es la suma de esos archivos y tiene que coincidir con ellos.

**Los que administran personas o roles** son cuatro: `users.manage`, `users.roles`, `users.rolesSelf` y `roles.manage`. Un rol que
tiene alguno lo arma, lo cambia, lo borra, lo da y lo quita solo un SuperAdministrador, como a Administrador (RF-US-17).
**Dar un permiso de sueldos o de las copias** (`payroll.*`, `backups.*`: dar un rol que tiene alguno, o sumárselo a un rol que alguien ya tiene) pide la huella
justo antes; quitarlo, no (RF-US-29).

**Necesita:** los permisos que se marcan solos al marcar este, y que no se pueden desmarcar mientras este siga
marcado (RF-US-16). Una pantalla aparece en el menú si la persona tiene al menos uno de sus permisos; una sección con pestañas, con las
que la persona puede abrir. Los costos (precio de lista,
base del precio) no tienen permiso propio: Vender calcula el precio en el dispositivo a partir del costo y el % que
se elige, así que quien vende puede deducirlo. Pedidos, Recepción, Facturas, Planillas y el Historial también los
muestran: quien tiene esos permisos los ve ahí.

| Pantalla | Id | Nombre | Qué deja hacer | Necesita | De fábrica | CU |
|---|---|---|---|---|---|---|
| Vender (P-04) | `sell.charge` | Vender | Armar una venta y cobrarla, también a cuenta corriente y con precio a mano. | — | Encargado | CU-09 |
| Productos y ficha (P-02, P-03) | `products.view` | Ver productos | Buscar productos y ver su ficha: precio, cómo se forma, stock, ubicación e historial. | — | Encargado, Gerente | CU-06, CU-07, CU-08 |
| | `products.edit` | Cambiar productos | Asociar códigos de barras, sacar fotos, cambiar ubicación y mínimo, elegir el % de ganancia y la unidad en que se vende, y dar de baja unidades, desde cualquier pantalla. | `products.view` | Encargado | CU-06, CU-08, CU-11 |
| Planillas e Historial (P-12, P-12b) | `lists.view` | Ver las planillas | Ver la última lista de cada proveedor, con sus precios, y buscar en ella. | — | Encargado, Gerente | CU-27 |
| | `lists.import` | Listas de precios | Importar y descargar planillas, contestar lo que preguntan, y ver el historial de precios. | `lists.view` | Encargado | CU-04 |
| Inventario (P-06) | `count.save` | Contar stock | Ver el avance del inventario y cargar lo contado. | — | Encargado | CU-11 |
| Recepción (P-07) | `receive.save` | Recibir mercadería | Sacar la foto del remito, revisarlo y sumar la mercadería al stock. | — | Encargado | CU-13 |
| Pedidos (P-08, P-09) | `orders.manage` | Pedidos | Ver, armar, mandar, cancelar y borrar pedidos a proveedores. | — | Encargado | CU-12 |
| Facturas (P-13b) | `invoices.manage` | Facturas de proveedores | Ver lo que se debe a cada proveedor, cargar facturas y marcarlas pagadas. | — | Encargado, Gerente, Contador | CU-15 |
| Ventas del día y caja (P-05) | `sales.view` | Ver ventas | Ver las ventas de cualquier día y los totales por medio de pago. | — | Encargado, Gerente, Contador | CU-10 |
| | `sales.void` | Anular y devolver | Anular una venta o devolver productos, con su motivo. | `sales.view` | Encargado | CU-10 |
| | `sales.paper` | Ventas en papel | Cargar las ventas anotadas en el cuaderno. | `sales.view` | Encargado | CU-10 |
| | `cash.manage` | Caja | Abrir, cerrar y volver a abrir la caja. | `sales.view` | Encargado | CU-10 |
| Clientes (P-10, P-11) | `customers.view` | Ver clientes | Ver los clientes, lo que deben y sus compras y pagos. | — | Encargado, Gerente, Contador | CU-14 |
| | `customers.edit` | Cambiar clientes | Agregar, editar, bloquear, desbloquear y borrar clientes. | `customers.view` | Encargado | CU-14 |
| | `customers.charge` | Cobrar cuentas | Cobrarle a un cliente lo que debe, todo o una parte. | `customers.view` | Encargado | CU-14 |
| Costos fijos (P-13) | `expenses.manage` | Costos fijos | Ver, anotar y confirmar los costos fijos e impuestos. | — | Encargado, Gerente, Contador | CU-15 |
| Recibos de sueldo (P-27) | `payroll.review` | Revisar sueldos | Ver los recibos, los comercios y los empleados, completar lo que falta, cargar la escala, corregir y aprobar. | — | Contador, RRHH | CU-26 |
| | `payroll.manage` | Recibos de sueldo | Cargar comercios y empleados, preparar los recibos y marcarlos firmados. | `payroll.review` | RRHH | CU-26 |
| | `payroll.issue` | Emitir recibos de sueldo | Emitir, mandar y anular recibos, cambiar el correo de un empleado y vincular su celular. | `payroll.manage` | RRHH; confirma | CU-26 |
| Reportes (P-14) | `reports.view` | Reportes | Ver cuánto se vendió, la ganancia, los costos y el resultado. | — | Encargado, Gerente, Contador | CU-16 |
| Anomalías (P-15) | `anomalies.view` | Anomalías del negocio | Ver las de la caja, el stock, los precios, las planillas, los pedidos y las ventas sin internet, con su detalle. | — | Administrador | CU-03 |
| | `anomalies.resolve` | Resolver anomalías del negocio | Marcarlas revisadas y usar sus arreglos de un toque (precio, recuento, vincular, pedir el lector). | `anomalies.view` | Administrador | CU-03 |
| | `anomalies.errors` | Anomalías administrativas | Ver los errores inesperados del servidor y de las pantallas, y marcarlos revisados. | — | Administrador | CU-03 |
| | `anomalies.security` | Anomalías de seguridad | Ver y revisar las anomalías de seguridad. | — | exclusivo | CU-03 |
| Sugerencias (P-18) | `feedback.manage` | Sugerencias | Ver los reportes de errores y mejoras de todos, editarlos, contestarlos y marcarlos hechos o descartados. | — | Administrador | CU-17 |
| Administración (P-16) | `params.business` | Parámetros del negocio | Cambiar los porcentajes, los recargos, los números de ventas, stock, compras y avisos, las categorías de costos fijos y el horario del local. | — | Encargado, Gerente | CU-02 |
| | `params.edit` | Parámetros del sistema | Cambiar los parámetros de los procesos y los datos públicos. | — | Administrador | CU-02 |
| | `users.manage` | Autorizar correos | Agregar correos que pueden entrar y quitar los de quienes no administran personas ni roles. | — | Administrador | CU-01 |
| | `users.roles` | Dar roles | Dar y quitar a otras personas cualquier rol, también los que uno no tiene, menos los que administran personas o roles. | — | Administrador | CU-19 |
| | `users.rolesSelf` | Darse roles | Darse y quitarse a uno mismo cualquier rol menos los que administran personas o roles. | — | Administrador | CU-19 |
| | `fixed.giveAdmin` | Dar o quitar Administrador | Dar o quitar el rol Administrador, y cualquiera que administre personas o roles, también a uno mismo. | — | exclusivo | CU-19 |
| | `fixed.giveSuperAdmin` | Dar o quitar SuperAdministrador | Dar el rol SuperAdministrador a otra persona, o quitárselo; nunca a uno mismo. | — | exclusivo | CU-19 |
| | `fixed.removeAccount` | Quitar cuentas con rol fijo | Quitar el correo de alguien que tiene Administrador, SuperAdministrador u otro rol que administra personas o roles (nunca el propio). | — | exclusivo | CU-01 |
| | `users.access` | Ver qué puede hacer cada persona | Elegir a una persona en Usuarios y ver sus roles, todo lo que puede hacer, lo que no, y qué rol le da cada cosa. | — | exclusivo | CU-19 |
| Claves de servicios (P-23) | `secrets.manage` | Claves de servicios | Cargar, reemplazar y borrar las claves con las que la aplicación usa otros servicios (GitHub para pedir lectores y la lectura de fotos), y elegir el modelo de IA que lee las fotos y ver cómo anda. Las claves nunca se ven. | — | exclusivo | — |
| Roles (P-20) | `roles.manage` | Roles | Crear roles; renombrar, borrar y sumar o sacar permisos a cualquiera menos los que administran personas o roles. Para sumar uno que no se tiene hacen falta también «Dar roles» y «Darse roles». | — | Administrador | CU-19 |
| | `fixed.editAdmin` | Cambiar el rol Administrador | Sumarle o sacarle permisos al rol Administrador (nunca uno exclusivo), y crear, cambiar o borrar los roles que administran personas o roles. | — | exclusivo | CU-19 |
| Actividad (P-21) | `audit.manage` | Actividad | Ver qué hizo cada persona en la aplicación, revisar que nadie haya cambiado ese registro y elegir cuántos años se guarda. | — | exclusivo | CU-21 |
| Copias de seguridad (P-31) | `backups.view` | Ver las copias | Ver cómo andan las copias de seguridad: la última y la próxima, las que se guardan, las operaciones, sus avisos y sus anomalías. | — | SuperAdministrador | CU-20 |
| | `backups.copy` | Hacer una copia | Hacer una copia de seguridad en el momento. | `backups.view` | SuperAdministrador; confirma | CU-20 |
| | `backups.settings` | Ajustes de las copias | Cambiar cada cuánto se copia, qué se copia, cuántas copias se guardan, la prueba de restauración y cuándo avisa, y marcar revisadas las anomalías de las copias. | `backups.view` | SuperAdministrador; confirma | CU-20 |
| | `backups.drives` | Conectar Google Drive | Conectar y desconectar el Google Drive donde se guardan las copias. | — | exclusivo | CU-20 |
| | `backups.restore` | Recuperar una copia | Volver todo el sistema a como estaba en una copia de seguridad, y deshacerlo. | — | exclusivo | CU-20 |
| Procesos (P-24) | `processes.view` | Ver procesos | Ver los diagramas de los procesos y sus versiones, y bajarlos como archivo o imagen. | — | Encargado, Gerente | CU-22 |
| | `processes.edit` | Cambiar procesos | Crear diagramas, cambiarlos, traerlos de un archivo, cambiarles el nombre y volver a una versión anterior. | `processes.view` | Encargado, Gerente | CU-22 |
| | `processes.delete` | Borrar procesos | Borrar diagramas con todas sus versiones. | `processes.view` | Encargado, Gerente | CU-22 |

## Propuestos (ampliación, todavía sin código)

Pasan a la tabla de arriba, en el lugar indicado, cuando la construcción los declara en su `permissions.ts` (la prueba
del catálogo compara la tabla con el código). Hoy no hay ninguno.

## Sin permiso

Lo que puede cualquiera que entra (RF-US-22): entrar y salir, registrar la huella (con prueba reciente, RF-US-33),
conectar el celular como lector o cámara de la compu, Configuración (sus preferencias), el botón de reportar de la cabecera y, en Sugerencias, los reportes que mandó: verlos,
editarlos y comentarlos, sin cambiarles el estado (RF-EM-07). También mandar lo
que su dispositivo guardó sin internet: cada operación pide su propio permiso al registrarse (RF-SC-04).

## Lo que comparten varias pantallas

Un dato que usan varias pantallas se pide con cualquiera de sus permisos:

| Qué | Lo pide quien tiene |
|---|---|
| El catálogo del dispositivo y sus cambios (buscador), con los más vendidos en orden y sin cantidades (RF-VE-14) | `products.view`, `sell.charge`, `count.save`, `orders.manage` o `receive.save` |
| Los clientes que ofrece Vender, con su deuda | `sell.charge` |
| La fila de un producto en la planilla de su proveedor, y «Está mal» (RF-LP-23, RF-LP-24) | `products.view` o `sell.charge`; abrir la planilla, `lists.view`; descargarla y resolver la duda, `lists.import` |
| La cantidad de anomalías abiertas del menú y de Reportes (cuenta solo los tipos que la persona ve, RF-AN-04) | Cualquier permiso que ve un tipo: `anomalies.view`, `anomalies.errors`, `anomalies.security`, `backups.view`, `secrets.manage` o `payroll.manage` |
| Parámetros (P-16): cada parámetro, solo con el suyo | `params.business` o `params.edit` |
| La cantidad de pedidos que esperan mercadería del menú | `orders.manage` o `receive.save` |
| Pedirle una foto al celular, mandarla y recibirla en la laptop (RF-GE-19) | El permiso de la pantalla que la usa: `products.edit`, `receive.save`, `invoices.manage`, `sales.paper` o `expenses.manage` |
| Descartar una foto leída sin confirmarla | El permiso de la pantalla que la leyó |
| La lista de correos de Usuarios (P-16c), con los roles de cada uno, y «Quiénes lo tienen» de cada rol en Roles (RF-US-36) | `users.manage`, `users.roles`, `users.rolesSelf` o un permiso exclusivo |
| Todo lo que puede y lo que no puede una persona, y qué rol se lo da, en Usuarios (RF-US-38) | `users.access` |
| La lista de roles en Usuarios | `users.roles`, `users.rolesSelf`, `roles.manage` o un permiso exclusivo |
| Un archivo guardado (foto leída, captura de Sugerencias, planilla, foto de producto, logo de cliente) | El permiso de la pantalla que lo muestra; la captura de un reporte, también quien lo mandó (RF-EM-07) |
| Quién puede dar un permiso que falta: los roles que lo tienen y el nombre de quienes pueden darlos (RF-US-28) | Cualquiera que entra |
