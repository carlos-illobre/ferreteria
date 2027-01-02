# CU-20 — Copias de seguridad

**Objetivo:** que los datos propios del negocio (ventas, caja, cuentas corrientes, pedidos, stock, precios,
clientes, usuarios, roles) no se pierdan si se pierde el servidor: copias de la base en el Google Drive del
responsable, probadas solas, que se configuran y se miran desde Administración.
**Actores:** quien tiene los permisos de las copias (`backups.*`, de fábrica solo el SuperAdministrador); el
sistema, en el horario del local y al cierre; el responsable, por SSH, para restaurar.
**Requisitos:** RF-CF-05, RF-CF-06, RF-CF-07, RF-CF-08, RF-CF-09, RF-CF-10, RF-CF-11, RF-CF-12, RF-CF-13, RF-CF-14,
RF-CF-15, RF-CF-18, RF-CF-20, RF-CF-30, RF-CF-31, RF-CF-32, RF-CF-33, RF-CF-34; los ajustes en RF-CF-04; diseño en
[ADR-0048](../adr/0048-copias-de-seguridad-en-google-drive.md).
**Dependencias:** CU-19 (dura: permiso exclusivo y confirmación, RF-US-29); CU-02 (blanda: parámetros).

## Antes, una sola vez (el responsable, fuera de la aplicación)
1. En su Google Drive crea `copias-de-seguridad/`, adentro `ferrebress/`, y adentro `resguardo-produccion/`. No las
   comparte con nadie.
2. El cliente de Google del ambiente (el del ingreso, uno por ambiente y en su propio proyecto de Google Cloud)
   suma el alcance `drive.file` (paso a paso en la guía de operación del servidor).

## La pestaña «Copias de seguridad» (P-31)
De arriba abajo: lo que pide algo ahora, el estado con «Hacer una copia ahora», dónde se guardan, las copias guardadas y qué se copia con lo que ocupa; al costado
(en el celular, los avisos arriba y lo demás abajo), los avisos y las últimas operaciones. Cada botón, solo a quien tiene su permiso (RF-CF-30).

## Flujo principal — conectar Google Drive
1. El usuario abre **Copias de seguridad** y ve «Las copias no están conectadas.»
2. Toca «Conectar Google Drive». El sistema pide confirmar que es él (RF-US-29): con la huella de su celular.
3. Se abre la pantalla de Google, que pide permiso para que Ferrebress guarde archivos en su Drive. Elige la cuenta
   del responsable y acepta.
4. Vuelve a la pestaña: «Listo: Google Drive conectado.» Todos los que ven las copias ven el aviso.
5. La primera vez, el sistema crea en su Drive la carpeta del ambiente (`produccion` o `pruebas`) y muestra «Mové
   la carpeta `<ambiente>` a copias-de-seguridad/ferrebress/ en tu Drive», con un enlace que la abre. El aviso queda
   hasta que la primera copia sale bien.
- **Otra cuenta de Google:** «Esa cuenta de Google no puede guardar las copias: tiene que ser la de un SuperAdministrador de Ferrebress.» No se
  conecta nada y no se dice cuáles sirven (RF-CF-08). Una que ya está conectada: «Esa cuenta de Google ya está conectada…».
- **Para tenerlas en más de un lugar** (RF-CF-31): «Conectar otro» hace lo mismo con la cuenta de otro SuperAdministrador, hasta tres. Cada uno
  tiene su renglón, con «Anda bien» o con lo que le pasa.
- **Cancela en Google o no acepta:** «No se conectó Google Drive.» Todo queda como estaba.
- **El servidor no tiene configuradas las copias** (falta el ambiente o el ancla): «Las copias no están
  configuradas en el servidor. Hay que hacerlo por la terminal.», sin el botón.

## Flujo — ver el estado
1. La pestaña muestra:
   - «Google Drive: Conectado» (sin el correo, RF-CF-08);
   - la última copia: cuándo, cuánto pesa y si salió bien; si falló, por qué en palabras simples («No se pudo
     llegar a Google Drive», «La carpeta de Drive no es la de este sistema», «No hay lugar en el servidor para
     armar la copia», «La base no pasó la revisión»);
   - la última prueba de restauración: cuándo, si salió bien y cuánto tardó;
   - cuántas copias se guardan de cada tipo (frecuentes, diarias, semanales, mensuales, anuales, hechas a mano) y
     cuánto ocupan en Drive;
   - la próxima copia y la próxima prueba; la próxima copia anual que se borra y cuándo; la última mensual o anual
     para guardar a mano en resguardo, con un enlace que la abre en Drive;
   - las últimas operaciones: copias, pruebas, alertas y restauraciones, con su resultado (quién hizo qué queda en la
     auditoría, [CU-21](CU-21-auditoria.md));
   - «Hacer una copia ahora» y «Desconectar».
2. Si hay cambios sin copiar hace más que el umbral: «Hay cambios sin copiar desde hace N horas.»

## Flujo — hacer una copia ahora
1. Toca «Hacer una copia ahora» y confirma que es él (RF-US-29).
2. «Haciendo la copia…», con una barra que avanza; puede seguir usando la aplicación. Al terminar, el estado
   muestra la copia nueva.
- Si ya se está haciendo una: «Ya se está haciendo una copia.»
- Si falla, el estado dice por qué y queda una anomalía para todos los que tienen el permiso (RF-CF-13).

## Flujo — elegir qué se copia, cada cuánto y cuánto ocupa (RF-CF-32)
1. En «Qué se copia y cuánto ocupa» elige lo máximo que se puede perder, en cuánto tiempo hay que volver a andar y qué va además de la base (fotos, documentos,
   planillas, capturas; cada una dice cuántas son y cuánto pesan). Al lado ve, mientras cambia, cuánto ocuparía en cada Google Drive hoy y en un año, de qué, y si en
   alguno no entra. En «Más ajustes», plegados: la copia de cierre y su espera, saltear sin cambios, cuántas se guardan de cada tipo, los años de las anuales y su aviso, la prueba
   de restauración y los umbrales de lugar y de tamaño. Cada valor tiene su mínimo, su máximo y su inicial («Entre 1
   y 8 · Inicial 2»); lo cambiado se resalta y ofrece «Volver a» su valor inicial, y uno fuera de sus límites dice
   «Tiene que estar entre 1 y 8» y no deja guardar. Guarda y confirma que es él. El horario del local se cambia en Parámetros.
   - **Cómo se copia la base** (RF-CF-34): «Completa», la recomendada, o «Incremental», cada una con cada cuánto se hace, qué pide para recuperar y cuánto ocuparía hoy y en un año;
     abajo, cuánto se ahorra. Con «Incremental» elige además cada cuántos días va una completa.
   - «Volver a los valores recomendados» (apagado si ya lo son) muestra qué cambiaría, uno por uno, y «Usar estos valores» los deja escritos, para guardar o descartar.
2. «Listo: se guardó el cambio.» La próxima copia se muestra con la hora nueva. Bajar cuántas se guardan rige para
   las copias nuevas: las que ya están siguen el tiempo que tenían. Todos los que tienen el permiso ven el aviso (con
   quién lo hizo, el valor anterior y el nuevo) y el cambio queda en la auditoría
   ([CU-21](CU-21-auditoria.md)).

## Flujo — recuperar una copia (RF-CF-33)
1. El SuperAdministrador toca «Elegir una copia» en «Recuperar una copia» y ve las copias con su día, tipo, tamaño y en qué Google Drive están.
2. Toca «Preparar» en una y confirma que es él. Ve «Bajando y revisando la copia. No se tocó nada»; todos siguen trabajando.
3. Ve «Volvés a como estaba el sistema: Martes, 17:15», qué se pierde y qué cambia. «Dejar todo como está» la descarta.
4. Escribe RECUPERAR, toca «Recuperar esta copia» y confirma que es él. Todas las pantallas dicen «Se está recuperando una copia».
5. En uno o dos minutos la aplicación se abre sola y pide entrar. En las copias, el aviso «Se restauró la copia…».

**Si algo falla:** una copia dañada, sin lugar en el disco o un Google Drive que no responde se dicen antes de tocar nada; una que no arranca vuelve sola a como estaba.
**Volver atrás:** «Cómo estaba antes de recuperar» lista las bases de antes, con lo que ocupan en el servidor. «Volver a esta» sigue los mismos pasos; «Borrar»
pregunta y pide la huella: libera ese lugar, y a esa ya no se puede volver. Las copias de Google Drive quedan.

## Flujo — desconectar
1. Toca «Desconectar» en el Drive que quiere sacar, confirma la pregunta (dice si es el único o si los otros siguen igual; las copias
   que están quedan) y confirma que es él.
2. «Google Drive desconectado.» Todos los que tienen el permiso ven el aviso.
- Si el responsable saca el acceso de Ferrebress desde su cuenta de Google, el sistema se da cuenta en la copia
  siguiente, lo desconecta y abre una anomalía «Google desconectó Drive». Ese renglón
  ofrece «Volver a conectar».

## Flujo — la copia programada (el sistema)
1. Dentro del horario del local, cada N horas desde la apertura, y todos los días un rato después del cierre (la
   copia de cierre, que tiene el día entero). Si nada cambió desde la última copia buena, no la hace y lo anota
   («Sin cambios desde la copia de las 15:00»), sin aviso.
2. Comprueba que la carpeta de Drive es la de esta aplicación y este ambiente y que hay lugar
   en el servidor.
3. Toma la base sin parar el servidor, comprueba que esté sana, la comprime, la sube y comprueba que llegó igual
   (suma de control). La toma lleva solo los datos del negocio: las tablas técnicas (métricas, sesiones, avisos)
   van vacías, y «sin cambios» se mide sobre esos datos.
4. Con la copia ya hecha, sube los archivos elegidos que a cada Drive le falten (RF-CF-32).
5. Comprueba que no falte en Drive ninguna copia que debería estar; manda a la papelera de Drive las que sobran
   según la retención.
5. Si es una copia de cierre mensual o anual, deja un aviso para que alguien con el permiso la copie a mano a
   `resguardo-produccion/`.
6. Si una copia anual se borra dentro de N días (inicial 30), deja el aviso «Dentro de N días se borra la copia anual
   de 2027. Si la necesitás, guardala a mano.» (también cuando la copia se saltea por no tener cambios). La base en uso
   conserva toda la historia: con la anual se pierde solo la foto de ese día.
7. Si algo falla, no borra nada, lo registra y abre una anomalía. También abre una si su tamaño salta (sobre todo
   si achica), si falta en Drive una copia que el sistema no sacó o si hay cambios sin copiar hace más que el umbral.
- Con las incrementales elegidas, una frecuente o una diaria lleva solo lo que cambió desde la última completa. Si esa falta o cambió en algún Google Drive, va una completa y lo dice:
  «Se hizo completa: la anterior completa falta o cambió en Google Drive 2.»
- Si el servidor estaba caído a la hora, la hace al volver.

## Flujo — la prueba de restauración (el sistema)
1. Cada N días, un rato después del cierre y de la copia de cierre, prueba dos copias: la última buena y la más vieja
   que se guarda (casi siempre, la anual más vieja); si son la misma, una sola vez.
2. Solo con el espacio libre mínimo de las copias (si no, falla diciendo que no hay lugar). A cada una la baja de
   Drive, comprueba que su descripción (`.json`) diga esta aplicación y este ambiente, y que su suma de control sea la
   de esa descripción y la que guardó este servidor al subirla; la abre aparte (sin tocar la base en uso) sin pasar
   del tamaño que dice, comprueba que esté sana y que tenga las filas que tenía al copiarla, la pone al día con las
   migraciones de la versión de hoy y la borra. Así se sabe que hasta la copia más vieja se puede restaurar con la
   aplicación de hoy.
3. Si una falla, abre una anomalía que dice cuál y por qué («La copia anual de 2027 no se pudo poner al día con la
   versión de hoy»). Si las dos juntas tardan más que el umbral, otra.

## Flujo — resguardar una copia (el responsable, en Drive)
Recomendado al responsable; el sistema solo lo recuerda.
1. En la pestaña ve «Hay una copia mensual nueva: copiala a resguardo-produccion»; el
   estado también muestra la última mensual o anual para resguardar, con el enlace que la abre en Drive.
2. En el Drive del responsable, sobre esa copia, «Hacer una copia» y la mueve a
   `copias-de-seguridad/ferrebress/resguardo-produccion/`. Esa copia no la puede borrar el sistema, ni quien le robe
   el acceso.

## Restaurar (fuera de la aplicación, por SSH)
No es un flujo de pantalla: ninguna pantalla ofrece restaurar (RF-CF-14). El responsable, en su terminal, lista las
copias, elige una y la restaura con el script de la guía de operación, que la comprueba, deja la base anterior al
lado. Una copia más vieja que la aplicación se pone al día sola al arrancar; una más nueva se rechaza sin tocar
nada (primero hay que desplegar una versión que la conozca). Una copia que dice ser de otra aplicación u otro
ambiente, aunque su nombre sea de este, o que no es igual a la que este servidor subió, se rechaza sin tocar nada;
también si el servidor no tiene el espacio libre mínimo de las copias para comprobarla.
- **Las cuentas sacadas después de la copia siguen sacadas** (sin sus roles), y la terminal dice cuáles, por el
  nombre de su perfil, nunca por el correo.
- **Los cambios de roles y permisos hechos después de la copia quedan como estaban en ella:** la terminal los lista
  (quién vuelve a tener o deja de tener un rol, qué rol vuelve a tener o deja de tener un permiso), por nombre de
  perfil y nunca por correo, para revisarlos en Administración, y el aviso «Se restauró la copia…» dice cuántos son.

**Después de restaurar**, el responsable revisa en Administración esos cambios de roles y permisos, y los pedidos de
supresión de datos hechos después de la fecha de la copia, y vuelve a borrar a mano a esas personas.
Después de restaurar, todos vuelven a entrar y vuelven a registrar el celular (las sesiones y las llaves de
acceso no viajan en la copia). El simulacro
(restaurar aparte, sin tocar la base en uso) se hace igual, recomendado cada 6 meses.
- **En una máquina nueva** faltan las fotos, las planillas y las capturas: los productos y clientes quedan sin foto
  (como si nunca la hubieran tenido, sin errores); las fotos de documentos que esperaban confirmación se pierden y
  hay que volver a sacarlas, salvo las que iban con las copias (RF-CF-32), que vuelven solas; las planillas pendientes se descartan y rigen los precios de la última procesada.

## Texto para Privacidad (RF-US-13)
Aprobado por el responsable, salvo qué puede ir además de la base (RF-CF-32), que falta que lo apruebe. Para sumar a la página `/privacidad` en la construcción (el texto vive en el código):

> «El sistema guarda copias de seguridad de su base de datos (clientes, ventas, precios y demás datos del negocio
> y, si el negocio lo elige, también las fotos, los documentos leídos, las planillas y las capturas de Sugerencias) en el Google Drive del negocio. Las copias se guardan un tiempo y después
> se borran solas; una por año se guarda 10 años, por las obligaciones de conservación de registros. Si pedís que se
> borren tus datos, se borran del sistema; en las copias de seguridad pueden quedar hasta que esas copias venzan.»

## Anomalías y avisos
Los ve **cada** persona con `backups.view`, no solo quien hizo algo. Se ven recién al abrir la aplicación.
- **Anomalías** (lo que falló o no debió pasar; «Anomalías por permiso» ([ADR-0052](../adr/0052-anomalias-por-permiso.md))): una copia que falla, cambios sin copiar hace
  más que el umbral, un tamaño que salta, una copia que falta en Drive, Drive cortado por Google y la prueba de
  restauración que falla o tarda. Quedan hasta que alguien con el permiso las marca revisadas.
- **«Avisos por permiso»** (lo informativo, ADR-0047 §9): una copia anual que se borra pronto, el recordatorio
  mensual del resguardo, un ajuste cambiado, Drive conectado o desconectado por una persona y la restauración hecha
  por la terminal (su aviso aparece al arrancar el servidor). Aparecen en la pestaña y desaparecen solos a los `noticeDays` días (inicial
  7), sin botón.

## Reglas
- Drive es solo la copia: ninguna pantalla espera a Google (RF-CF-05).
- Cada acción pide su permiso y confirmar justo antes; ver el estado pide «Ver las copias», sin confirmar.
