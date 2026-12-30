# AU — Auditoría: quién hizo qué

Ampliación pedida por el responsable: **cada acción que hace una persona en la aplicación queda registrada con quién,
qué, cuándo, dónde y por qué** (el permiso y el rol que la dejaron hacer). Sirve para saber qué hizo cada usuario: lo
que consultó o vio no interesa, y lo que el sistema hace solo tampoco. Caso de uso:
[CU-21](../casos-de-uso/CU-21-auditoria.md). Diseño: [ADR-0050](../adr/0050-auditoria.md).

## Qué se registra

- **RF-AU-01** `[SI]` **Cada acción de una persona es una entrada** del registro: todo pedido que cambia algo, hecho
  desde una pantalla con la sesión de esa persona. Una funcionalidad nueva no queda afuera sin decirlo: una prueba falla
  si una ruta que cambia algo no declara su acción (RF-AU-20).
  Lo que no cambió nada no es una acción. Lo rechazado se registra hasta un tope por cuenta y hora; lo de más se cuenta
  en Anomalías. Lo que cambió algo se registra siempre, sin tope.
- **RF-AU-02** `[SI]` **Lo que el sistema hace solo no se registra:** copias de seguridad programadas, tareas del día,
  limpiezas, tareas al arrancar. Si algo de eso falla, es una anomalía. Tampoco lo hecho por la terminal del servidor
  (`sql.sh`, que es una herramienta de emergencia, ni una restauración, que deja solo su aviso, ADR-0048).
- **RF-AU-03** `[SI]` **Ninguna lectura se registra:** ni abrir pantallas, ni buscar, ni bajar planillas, ni ver
  capturas, ni mirar el propio registro. Solo acciones.
- **RF-AU-04** `[SI]` **Quién:** la cuenta que actuó. La entrada guarda su id; la pantalla muestra su nombre y su
  correo actuales.
- **RF-AU-05** `[SI]` **Qué:**
  - el **tipo de acción**, de un catálogo fijo en el código: cada tipo tiene su frase en palabras, armada con los
    datos de la entrada («Cambió el precio de Tornillo 6 mm», «Le dio el rol Administrador a…»), su grupo (Catálogo,
    Caja, Roles…), su ícono y su tono (lo que borra, anula o quita, en rojo; lo que no se hizo, en ámbar);
  - **a quién o a qué** se hizo (una persona, un rol, un producto, un cliente…), con su nombre en ese momento; una
    acción puede tocar varios;
  - **lo que la persona cambió a mano** (un precio, un cliente, un rol), con su valor **antes y después**: en un alta,
    lo nuevo; en una baja, lo que se borró; en un cambio, solo los campos que cambiaron;
  - **lo que la acción hizo cambiar al sistema**, como un resumen con cantidades, no cada cambio: «Importó la lista de
    Proveedor X: 3.000 precios y 12 productos nuevos». El detalle vive en los historiales del negocio (precios,
    movimientos de stock);
  - **los secretos nunca se guardan:** de un campo secreto queda solo que cambió («Se cambió; no se muestra»);
  - **los datos personales de clientes y proveedores tampoco:** de esos campos queda cuál cambió, no su valor («Cambió
    el CUIT»), y su nombre no se guarda como «a quién» (RF-AU-14).
- **RF-AU-06** `[SI]` **Cuándo:** la hora del servidor. Si la acción salió del dispositivo antes de llegar (el cobro
  que esperó la conexión, RF-GE-03; lo que se repite después de confirmar, RF-US-29), también la hora del dispositivo,
  marcada «según el dispositivo».
- **RF-AU-07** `[SI]` **Dónde:** el dispositivo (celular o compu), la sesión (un número propio que no sirve para
  entrar), la pantalla y la acción (la ruta del pedido, ADR-0028) y la **dirección IP** desde la que llegó.
- **RF-AU-08** `[SI]` **Por qué:** el permiso con el que se hizo y **los roles que lo daban en ese momento**, con sus
  nombres de entonces; si pedía confirmar (RF-US-29), cómo se confirmó (la huella, o la huella del celular para una compu) y a qué hora. Lo que puede
  cualquiera que entra (RF-US-22) dice «Lo puede hacer cualquiera que entra».
- **RF-AU-09** `[SI]` **El ingreso y la salida** son acciones: quedan con quién, cuándo, dónde y cómo entró (huella,
  Google o el QR; la huella que hace entrar a la vez al celular y a una compu lo dice; la que conecta un celular a una compu ya abierta, RF-US-06, también). Una cuenta no autorizada que intenta entrar no se registra en ningún lado.

## Lo que no se hizo

- **RF-AU-10** `[SI]` Van al registro, como parte del uso normal, con el motivo en palabras y sin lo que se mandó:
  - una confirmación que falla o se cancela (la huella de otra cuenta, la que no coincide, «No, cancelar» en el
    celular, «Cancelar»);
  - una acción que una regla del negocio rechaza («No hay stock suficiente»);
  - un guardado que choca con el de otra persona («Otra persona lo cambió antes», 409).
- **RF-AU-11** `[SI]` Van a **Anomalías**, no al registro:
  - un pedido de algo que los permisos de la persona no dejan, o armado como la pantalla nunca lo manda: es
    sospechoso («Pedido que la pantalla no ofrece»). Se agrupa por cuenta,
    tipo y día. Un valor fuera de sus límites (RNF-30) que una persona puede escribir no es sospechoso: va al registro
    como rechazado;
  - el registro cambiado por fuera de la aplicación (RF-AU-13).

  Las dos las ve el SuperAdministrador, con «Anomalías de seguridad» (RF-AN-03, RF-AN-04).

## Casos que la aplicación ya cubre

- **RF-AU-12** `[SI]` Los cinco casos en que la funcionalidad muestra quién hizo algo (precio a mano, Sugerencias,
  anomalías, movimientos de stock, apertura y cierre de caja, ADR-0023 §6) **siguen guardando el usuario como dato del
  negocio**, para siempre y en sus pantallas. El registro tiene además la acción de la persona; no los reemplaza ni
  los lee. Lo mismo la lista de operaciones de copia de Administración (RF-CF-20). Los cambios de roles y permisos
  (RF-US-15 a RF-US-33) quedan con los permisos antes y después.

## Cuidado del registro

- **RF-AU-13** `[SI]` **Nadie lo edita ni lo borra desde la aplicación;** solo se borran solas las entradas vencidas
  (RF-AU-15). **Se nota si alguien lo cambió por fuera:** cada entrada guarda una huella (hash) de sí misma y de la
  anterior, en cadena. «Revisar el registro» recorre la cadena y dice si está completa o desde qué entrada no coincide;
  las tareas del día la revisan entera cada N días (RF-AU-16) y, si no coincide, abren la anomalía «Registro
  cambiado por fuera de la aplicación», que ve el SuperAdministrador con «Anomalías de seguridad» (RF-AN-04). Cada copia de seguridad guarda el final de la cadena. *Límite:* quien entra al servidor como
  administrador puede rehacer la cadena entera; solo lo muestra compararla con una copia anterior.
- **RF-AU-14** `[SI]` **Datos personales:**
  - **de clientes y proveedores, sin valores:** sus campos personales (hoy: nombre, descripción, CUIT y logo del
    cliente; nombre del proveedor) y todo texto libre que pueda nombrarlos (un motivo, lo leído de un remito, el nombre
    de un costo fijo) quedan solo como «cambió»: el texto se lee donde corresponde. Así, una supresión (Ley 25.326, art. 16) no tiene nada
    que borrar en el registro. Qué campo es personal lo declara la aplicación por tabla, y una prueba falla si una
    columna de una tabla registrada no está clasificada;
  - **del personal y la IP, como están:** la cuenta de quien actuó (nombre y correo) y la IP se leen hasta que la
    entrada vence. Una supresión de una cuenta del personal no borra lo que esa persona hizo: se conserva para proteger
    derechos e intereses legítimos de terceros (art. 16 inc. 5);
  - Privacidad lo dice (RF-US-13; texto aprobado en CU-21).
- **RF-AU-15** `[SI]` **Cuánto se guarda:** en Administración, en años. **Inicial 10; entre 2 y 10**: el piso y el techo
  viven en el archivo de configuración de seguridad (`src/shared/security/securityLimits.ts`, RF-CF-17); el ajuste,
  con permiso exclusivo y confirmación. Bajarlo **rige a los 7 días** y abre un
  aviso por permiso para quien tiene «Actividad» (ADR-0047 §9), para que un cambio no esperado se pueda deshacer antes
  de que se borre nada. La tarea del día borra lo vencido. Orientación, no asesoramiento legal: el Código Civil y
  Comercial (art. 328) pide conservar 10 años los registros de quien lleva contabilidad; la Ley 25.326 no fija un
  máximo en años: pide borrar los datos cuando dejan de ser necesarios (art. 4 inc. 7).
- **RF-AU-16** `[OK]` **Números del registro en Administración** (RF-CF-03), con permiso exclusivo `audit.manage` y
  confirmación; su mínimo y su máximo de seguridad viven en `src/shared/security/securityLimits.ts` (RF-CF-17), cada
  uno con su nombre y una línea de para qué sirve:

  | Número | Inicial | Mínimo | Máximo |
  |---|---|---|---|
  | Años que se guarda (RF-AU-15) | 10 | 2 | 10 |
  | Cada cuántos días se revisa la cadena entera (RF-AU-13) | 7 | 1 | 30 |
- **RF-AU-17** `[SI]` **Entra en las copias de seguridad**, como toda la base (RF-CF-06). Al restaurar una copia, el
  registro vuelve al momento de esa copia; lo posterior queda en la base reemplazada, que el script conserva.

## Quién lo ve

- **RF-AU-18** `[SI]` **Permiso exclusivo «Actividad»** (`audit.manage`, del SuperAdministrador): ver el registro,
  revisarlo y cambiar sus números. Ver no pide confirmar; cambiar un número sí (RF-US-29). Queda en
  [permisos.md](permisos.md) cuando se construye.
- **RF-AU-19** `[SI]` **Pantalla «Actividad»** (P-21, una pestaña de Administración), igual en el celular y en la compu:
  - la lista, la más nueva primero, con el ícono y el tono de cada tipo: quién, qué, a quién, cuándo y si se hizo;
  - filtros: **«Hecho por»** (la persona), **«Hecho a»** (a quién o a qué), tipo, grupo, fechas y resultado («Hecho»,
    «No se hizo»);
  - al abrir una entrada: **Quién, Qué** (cada campo con su nombre en palabras, antes → después, montos y cantidades
    como en el resto de la aplicación; el resumen de lo que cambió el sistema), **A quién o a qué** (el nombre de
    entonces y, si cambió, «(hoy: …)»), **Cuándo, Dónde, Por qué**;
  - «Revisar el registro» (RF-AU-13): «El registro está completo: se revisaron 12.345 entradas desde el 3 de enero.» o
    «Alguien cambió el registro por fuera de la aplicación: la entrada del 5 de marzo a las 10:02 no coincide.»;
  - cuánto se guarda se cambia en la pestaña «General» (P-16).

## Para quien construye

- **RF-AU-20** `[SI]` **Módulo reutilizable** `src/modules/audit/`, como el de roles (ADR-0047): no sabe nada de
  Ferrebress y otro proyecto lo copia leyendo solo su carpeta y su README. Se engancha a **un solo punto**, por donde
  pasan todas las escrituras (la conexión a la base). Cada ruta que cambia algo declara su tipo de acción en una línea,
  junto a su permiso (`allow(...)`, `audit("customers.changed", …)`), y el código del negocio no tiene nada del registro, salvo
  el resumen de lo que hizo cambiar al sistema (`auditSummary`). Ferrebress declara, en archivos propios al lado de cada
  funcionalidad, los tipos de acción y los nombres en palabras de tablas y campos. Pruebas: todo tipo usado está
  declarado, todo tipo declarado se usa y ningún ícono se repite.
- **RF-AU-21** `[OK]` **Rendimiento:** registrar una acción no se nota (RNF-27). Supuesto medido nuevo
  `audit.bytesPerMonth`: ≤ 3 MB por mes, dentro de lo que crece la base (RNF-27); revisar si pasa de 5 MB.
- **RF-AU-22** `[SI]` **Portable a PostgreSQL** (RNF-26): solo `text` e `integer`, sin disparadores ni SQL crudo.
