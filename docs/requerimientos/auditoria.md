# AU — Auditoría: quién hizo qué

Ampliación pedida por el responsable: **toda acción que se hace en la aplicación queda registrada con quién, qué,
cuándo, dónde y por qué** (el permiso y el rol que la dejaron hacer). Caso de uso: [CU-21](../casos-de-uso/CU-21-auditoria.md).
Diseño: [ADR-0050](../adr/0050-auditoria.md) (propuesto). Todo está pendiente de confirmar (`[SI?]`, `[OK?]`).

## Qué se registra

- **RF-AU-01** `[SI?]` **Toda acción queda registrada**, en una **entrada** del registro: cada pedido que cambia algo
  (todo `POST`), hecho desde una pantalla, por el sistema (tareas al arrancar, tareas del día, copias de seguridad) o
  por la terminal del servidor (RF-AU-11). Ninguna funcionalidad nueva queda afuera sin decirlo: una prueba falla si
  una ruta o una tabla nueva no declara cómo se registra (RF-AU-21).
- **RF-AU-02** `[SI?]` **Quién:** la cuenta que actuó (su id, nunca su correo copiado en la entrada; la pantalla
  muestra el nombre y el correo actuales de la cuenta) o **el sistema**, con el nombre de la tarea («Tareas al
  arrancar», «Tareas del día», «Copia programada», «Restauración por la terminal»).
- **RF-AU-03** `[SI?]` **Qué:** la acción, en palabras («Cobró una venta», «Le dio el rol Administrador a…»), y cada
  registro que cambió, con sus valores **antes y después**:
  - en un alta, el registro nuevo; en una baja, el que se borró; en un cambio, solo los campos que cambiaron;
  - **los secretos nunca se guardan:** de un campo secreto solo queda que cambió («Se cambió; no se muestra»). Los
    secretos de servicios ni siquiera están en la base (ADR-0049);
  - no se guardan los campos técnicos que no dicen nada (la última vez que se vio a alguien): la aplicación los declara por tabla;
  - **cambios masivos:** si una acción cambia más de 200 registros de una misma tabla (una lista de precios
    importada), se guarda cuántos se dieron de alta, se cambiaron y se borraron, no cada uno; el detalle ya está en el
    historial propio del negocio (precios que cambiaron, RF-LP-07). El número es un ajuste de la aplicación con
    límites en el código (RF-AU-17);
  - de las tablas que ya son un libro que no se edita (movimientos de stock, renglones de venta, cambios de precio),
    se guarda qué registros se agregaron, no sus valores, que el libro ya guarda para siempre. → Q-117
- **RF-AU-04** `[SI?]` **Cuándo:** la hora del servidor. Si la acción salió del dispositivo antes de llegar (el cobro
  que esperó la conexión, RF-GE-03; lo que se repite después de confirmar, RF-US-29), también la hora del dispositivo,
  marcada como «según el dispositivo».
- **RF-AU-05** `[SI?]` **Dónde:**
  - el dispositivo (celular o compu) y la sesión (un número propio de la sesión, que no sirve para entrar);
  - la pantalla y la acción (la ruta del pedido: la API tiene una ruta por acción de cada pantalla, ADR-0028);
  - `[OK?]` la **dirección IP** desde la que llegó (→ RF-AU-15). Es dato personal: se guarda cifrada con la clave de
    la persona (RF-AU-14) y Privacidad lo dice (RF-US-13).
- **RF-AU-06** `[SI?]` **Por qué:** el permiso con el que se hizo y **los roles que lo daban en ese momento**, con sus
  nombres de entonces. Si el permiso pedía confirmar (RF-US-29), cómo se confirmó (huella o Google) y a qué hora. Lo
  que puede cualquiera que entra (RF-US-22) dice «Lo puede hacer cualquiera que entra». Lo del sistema dice qué tarea
  y por qué corrió («al arrancar», «primer pedido del día», «a la hora de la copia»).
- **RF-AU-07** `[SI?]` **También lo que no se hizo:** un pedido rechazado por falta de permiso, una confirmación que
  falla (otra cuenta de Google, huella que no coincide), un ingreso de una cuenta no autorizada (sin guardar su
  correo) y una acción que falló o el servidor rechazó (con el motivo en una palabra: «Sin permiso», «Datos
  inválidos», «Otra persona lo cambió antes»). No se guarda lo que la persona mandó en un pedido rechazado. → Q-116
- **RF-AU-08** `[OK?]` **Lecturas:** no se registran, salvo las sensibles: **ver el propio registro** (cada búsqueda y
  cada entrada abierta), **bajar una planilla de proveedor** y **ver una captura de Sugerencias**. Abrir pantallas,
  buscar productos y ver fotos de productos no se registra. → Q-114

## Casos que la aplicación ya cubre

- **RF-AU-09** `[SI?]` Los cinco casos en que la funcionalidad muestra quién hizo algo (precio a mano, Sugerencias,
  anomalías, movimientos de stock, apertura y cierre de caja, ADR-0023 §6) **siguen guardando el usuario como dato del
  negocio**, para siempre y en sus pantallas. El registro los registra además como a cualquier acción; no los
  reemplaza ni los lee.
- **RF-AU-10** `[SI?]` **Copias de seguridad** (CU-20, ADR-0048): quedan registrados los cambios de sus ajustes (antes
  y después), conectar y desconectar Drive (sin el token), la copia hecha a mano, cada copia y prueba de restauración
  programada (el sistema), las que fallan y cada restauración. La lista de operaciones de copia de Administración
  (RF-CF-20) sigue: es la vista de esa pantalla, no el registro.
- **RF-AU-11** `[SI?]` **Lo hecho por la terminal del servidor** se registra la próxima vez que arranca la aplicación
  o corren las tareas del día: cada restauración (qué copia, dónde quedó la base reemplazada y el final del registro que
  tenía, RF-AU-13) y cada sentencia de `sql.sh` que cambia algo (la sentencia, sin los valores, y cuántas filas
  cambió). Quien entra al servidor como administrador puede saltear esto: el registro no lo impide (RF-AU-13). → Q-118
- **RF-AU-12** `[SI?]` **Cambios de roles y permisos** (RF-US-15 a RF-US-33): crear, cambiar y borrar roles, dar y
  quitar roles, autorizar y quitar correos, las confirmaciones y lo que hace el ancla al arrancar (RF-US-30), con los
  permisos antes y después.

## Cuidado del registro

- **RF-AU-13** `[SI?]` **Nadie lo edita ni lo borra desde la aplicación:** no hay acción que cambie o borre una
  entrada; solo se borran las vencidas (RF-AU-16). **Se nota si alguien lo cambió por fuera:** cada entrada guarda una
  huella (hash) de sí misma y de la anterior, en cadena; «Revisar el registro» recorre la cadena y dice si está
  completo o desde qué entrada no coincide. Las tareas del día la revisan entera cada N días (RF-AU-17) y, si no coincide, dejan
  un aviso arriba de Administración (P-16) para quien tiene «Actividad», que se va solo a los N días (ADR-0047 §9).
  Cada copia de seguridad guarda el final de la cadena en sus datos. *Límite
  honesto:* quien entra al servidor como administrador puede rehacer la cadena entera; lo detecta solo comparándola
  con una copia anterior.
- **RF-AU-14** `[SI?]` **Privacidad (Ley 25.326, art. 16):** cuando una persona pide que se borren sus datos (o se
  borra un cliente), sus datos personales del registro **dejan de poder leerse**, sin romper la cadena: se guardan
  cifrados con una clave propia de cada persona y se borra la clave. La entrada queda con «Persona borrada» y sigue
  diciendo qué se hizo y cuándo. El registro conserva el resto por la excepción del art. 16 inc. 5 (derechos o
  intereses legítimos de terceros; obligación legal de conservar) y por el art. 9 (medidas que permitan detectar
  desviaciones). Privacidad lo dice. Orientación, no asesoramiento legal: el responsable lo confirma con quien lo
  asesore. → Q-111
- **RF-AU-15** `[OK?]` **La IP:** se guarda en cada entrada (RF-AU-05). A favor: muestra que una sesión robada actuó
  desde otra red. En contra: es dato personal y se conserva tanto como el registro; por eso va cifrada con la clave de
  la persona (RF-AU-14). → Q-112
- **RF-AU-16** `[SI?]` **Cuánto se guarda:** en Administración, en años. **Inicial 5 años; mínimo 2 y máximo 10, fijos
  en el código** (es un número de seguridad, RF-CF-17): permiso exclusivo, confirmación y el mismo aviso en
  Administración. Bajarlo rige **a los 7 días**, para que un cambio no esperado se pueda deshacer antes de que se borre
  nada. Las entradas vencidas se borran en las tareas del día (ADR-0037), y ese borrado queda registrado con el final
  de lo borrado, para que la cadena siga revisándose. Orientación, no asesoramiento legal:
  - el mínimo de 2 años cubre la prescripción de los reclamos laborales (Ley 20.744, art. 256): el registro muestra
    qué hizo cada persona que trabaja en el local;
  - los 5 iniciales acompañan la prescripción de los impuestos para inscriptos (Ley 11.683, art. 56);
  - el máximo de 10 es el plazo de conservación del Código Civil y Comercial (art. 328) y el de las copias anuales
    (ADR-0048 §11.8). Ninguna ley conocida pide un registro como este a un comercio chico. → Q-113
- **RF-AU-17** `[SI?]` **Números del registro en Administración** (RF-CF-03), todos de seguridad (RF-CF-17), con
  mínimo y máximo fijos en el código:

  | Número | Inicial | Mínimo | Máximo |
  |---|---|---|---|
  | Años que se guarda (RF-AU-16) | 5 | 2 | 10 |
  | Registros de una tabla desde los que un cambio es masivo (RF-AU-03) | 200 | 50 | 1000 |
  | Cada cuántos días se revisa la cadena entera (RF-AU-13) | 7 | 1 | 30 |
- **RF-AU-18** `[SI?]` **Entra en las copias de seguridad**, como toda la base (RF-CF-06). Al restaurar una copia, el
  registro vuelve al momento de esa copia; lo posterior queda en la base reemplazada, que el script conserva, y la
  restauración se registra (RF-AU-11).

## Quién lo ve

- **RF-AU-19** `[SI?]` **Permiso exclusivo «Actividad»** (`audit.manage`, del SuperAdministrador, pide confirmar para
  cambiar cuánto se guarda; ver no pide confirmar, RF-US-29): ver el registro, revisarlo y cambiar sus números. Queda
  en [permisos.md](permisos.md) cuando se construye. → Q-115
- **RF-AU-20** `[SI?]` **Pantalla «Actividad»** (P-21, en «Más»), igual en el celular y en la compu:
  - la lista, la más nueva primero, con quién, qué, cuándo y si se hizo; filtros por persona (o «El sistema»), fechas,
    pantalla, resultado y registro (un producto, un cliente, una cuenta);
  - al abrir una entrada: **Quién, Qué** (cada campo con su nombre en palabras, antes → después, con montos y
    cantidades como en el resto de la aplicación), **Cuándo, Dónde, Por qué**;
  - «Revisar el registro» (RF-AU-13), con el resultado en palabras: «El registro está completo: se revisaron 12.345
    entradas desde el 3 de enero.» o «Alguien cambió el registro por fuera de la aplicación: la entrada del 5 de marzo
    a las 10:02 no coincide.»;
  - cuánto se guarda se cambia en Administración (P-16), con el permiso de RF-AU-19.

## Para quien construye

- **RF-AU-21** `[SI?]` **Módulo reutilizable** `src/modules/audit/`, como el de roles (ADR-0047): no sabe nada de
  Ferrebress y otro proyecto lo copia leyendo solo su carpeta y su README. Se engancha a **un solo punto**, donde
  pasan todas las escrituras (la conexión a la base), no a cada operación. Ferrebress le dice, en archivos propios,
  qué tablas y rutas registra y cómo, los nombres en palabras y quién actúa y por qué. Una prueba falla si una tabla
  o una ruta no lo declara.
- **RF-AU-22** `[SI?]` **Rendimiento:** registrar una acción no se nota (menos de 2 ms por pedido en promedio,
  RNF-27). Supuesto medido nuevo `audit.bytesPerMonth`: ≤ 4 MB por mes, dentro de lo que crece la base (RNF-27);
  revisar si pasa de 6 MB.
- **RF-AU-23** `[SI?]` **Portable a PostgreSQL** (RNF-26): solo `text` e `integer`, sin disparadores ni SQL crudo.
