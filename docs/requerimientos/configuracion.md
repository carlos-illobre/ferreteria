# CF — Configuración y Administración

- **RF-CF-01** `[SI]` **Configuración**: preferencias que afectan solo al usuario logueado.
  `[SI]` Activar o desactivar las **animaciones** (modo de ahorro de batería en el celular).
  `[OK]` Elegir la **paleta de colores**. El modo claro u oscuro se cambia con el sol y la luna de la
  cabecera y también es una preferencia. `[OK]` Las preferencias (animaciones, paleta y modo) se guardan **por usuario**, en el servidor: son las mismas en la
  laptop y en el celular.
- **RF-CF-28** `[SI]` **Letra grande** (computadora): para quien ve poco, en Configuración → «Cómo se ve». Apagada de entrada;
  se guarda con la cuenta, como las demás preferencias, y se aplica en el acto, también en el ingreso si esa computadora ya
  la conoce.
  - Agranda alrededor de un 30 % lo que se lee para trabajar (nombres, precios, cantidades, botones, campos, menús), nada
    queda por debajo de 16 px, y lo secundario lleva más contraste. Las cifras que se vienen a buscar son lo más grande.
  - Las pantallas se acomodan para que todo entre: ningún texto cortado, ninguna barra horizontal. También con el zoom del
    navegador en 110, 125 y 150 %.
  - No cambia nada con la opción apagada, ni en el celular, aunque la cuenta la tenga prendida. Tampoco lo que se imprime.
- **RF-CF-02** `[SI]` **Administración**: parámetros que afectan a todos los usuarios, en su pestaña Parámetros, con el
  horario del local como una sección más. `[SI]` Las copias de seguridad no son parámetros: tienen su propia pestaña.
- **RF-CF-03** `[SI]` **Ningún valor fijo en el código:** todo número del negocio que afecta a la aplicación
  (precios, porcentajes, umbrales, uso de IA, horarios y frecuencias…) se modifica desde Administración, dentro de su
  mínimo y su máximo. `[SI]` Los números de seguridad no se modifican desde Administración (RF-CF-17), y lo que vive
  en el despliegue (memoria y CPU del contenedor, tiempos del despliegue) tampoco (ADR-0049 §5). Inventario:
  [inventario-de-numeros.md](../analisis/inventario-de-numeros.md).
- **RF-CF-04** Parámetros. Los de Administración se encuentran con un buscador, y cada sección dice cuánto valen hoy sin abrirla:
  | Parámetro | Pantalla | Origen |
  |---|---|---|
  | Animaciones activadas | Configuración | RF-CF-01 |
  | Paleta de colores | Configuración | RF-CF-01 |
  | Letra grande (computadora) | Configuración | RF-CF-28 |
  | Atajos de teclado (computadora) | Configuración | RF-TE-26 |
  | IVA de los productos cuya lista no lo dice (inicial: 21 %) | Administración | RF-PR-16 |
  | Múltiplo de redondeo | Administración | RF-PR-07 |
  | Opciones de % de ganancia | Administración | RF-PR-02 |
  | Umbral de diferencia del precio manual | Administración | RF-PR-10 |
  | Recargos y descuentos por medio de pago | Administración | RF-PR-11 |
  | Días máximos para cargar ventas diferidas | Administración | RF-VE-05 |
  | Seguir vendiendo sin internet (computadora) | Configuración | RF-SC-02 |
  | Confirmar antes de cobrar | Configuración | RF-VE-15 |
  | Horas que se puede vender sin internet | Administración | RF-SC-11 |
  | Paso de venta por defecto de cada unidad | Administración | RF-VE-07 |
  | Días considerados en el avance del inventario | Administración | RF-IN-10 |
  | Umbrales de anomalías | Administración | RF-AN-03 |
  | Años que se guardan los errores de la aplicación ya revisados | Administración | RF-AN-10 |
  | Categorías de costos fijos | Administración | RF-RE-03 |
  | Usuarios autorizados | Administración | RF-US-01 |
  | Tope de gasto mensual en IA (inicial: USD 10) | Administración | RNF-23 |
  | Horario del local: días y horas de apertura y cierre (inicial lunes a viernes de 9 a 17); las copias lo siguen y la ventana de servicio es este horario con su margen | Administración | RNF-16, RF-CF-09 |
  | Copias de seguridad: lo máximo que se puede perder, en cuánto hay que volver, qué se copia, copia de cierre y su margen, saltear sin cambios, completas o incrementales, copias que se guardan de cada tipo y años de las anuales y días de aviso antes de borrar una, frecuencia y hora de la prueba de restauración y umbrales de espacio y tamaño (valores y límites en ADR-0048 §8) | Copias de seguridad, con «Ajustes de las copias» | RF-CF-09, RF-CF-10, RF-CF-13, RF-CF-18, RF-CF-32, RF-CF-34 |
  | Diagramas de procesos: versiones anteriores que se guardan (valor y límites en RF-PN-13; los tamaños son de seguridad y no se editan, RF-CF-17) | Administración | RF-PN-13 |

## Copias de seguridad (ampliación, CU-20)

Diseño técnico:
[ADR-0048](../adr/0048-copias-de-seguridad-en-google-drive.md).

- **RF-CF-05** `[SI]` **Copia de la base fuera del servidor:** el sistema hace copias de seguridad de la base en el
  Google Drive del responsable, con las prácticas de una empresa que depende de su software para operar y tiene
  obligaciones legales (ADR-0048 §11), salvo el cifrado (RF-CF-15). Drive es solo la copia: la aplicación trabaja
  siempre con la base del servidor y ninguna pantalla depende de Google.
- **RF-CF-06** `[SI]` **Qué lleva:** siempre la base, con todos los datos propios del negocio (ventas, caja, cuentas
  corrientes, pedidos, recepciones, stock, costos, precios, clientes, usuarios, roles y demás datos operativos),
  tomada de forma consistente y comprobada antes de subirla, con una suma de control que se verifica después de
  subirla. Las tablas técnicas (métricas, tareas, sesiones e ingreso, llaves de acceso, avisos, el estado de las
  copias) van vacías: una base restaurada tiene todas sus tablas, pero todos vuelven a entrar y vuelven a registrar
  el celular. Las llaves de lo que se guarda sin internet sí van: sin ellas, lo que espera en un dispositivo no se podría
  abrir (ADR-0060 §3).
- **RF-CF-07** `[SI]` **Qué no lleva nunca:** las fotos de ejemplo de la prueba de IA; los secretos y la configuración del
  servidor; el código y los parsers; los reportes; los registros. Las fotos, los documentos, las planillas y las capturas van solo si se eligen
  (RF-CF-32). **Al restaurar en una máquina nueva**, lo que nombra un archivo que no está queda sin él y se ve como si nunca lo hubiera
  tenido, sin errores; las lecturas de documentos que esperaban confirmación se pierden y las planillas pendientes se descartan.
- **RF-CF-08** `[SI]` **Solo cuentas de un SuperAdministrador:** el primer Google Drive es el de la cuenta del ancla
  (RF-US-30); los otros (RF-CF-31), cada uno el de la cuenta de otro SuperAdministrador: quien ya puede ver todo lo que hay en una copia. Cualquier
  otra se rechaza sin decir cuáles sirven, y ninguna pantalla muestra esos correos. Nadie ve ni escribe el acceso a Drive: lo recibe el servidor directo de Google.
- **RF-CF-09** `[SI]` **Cuándo y cuánto se puede perder:** dentro del horario del local, cada cuántas horas se
  elige en Administración (al principio, cada 2; entre 1 y 8), más una **copia de cierre** todos los días, que tiene
  el día entero, y cuando se toca «Hacer una copia ahora». Una copia programada **se saltea si nada cambió** desde la
  última buena (un domingo, un feriado). Valores iniciales recomendados: el administrador los cambia. Lo que se puede
  perder es lo hecho desde la última copia (RPO: «cada cuántas horas» dentro del horario). El tiempo de recuperación
  objetivo es el de RNF-16. La prueba de restauración corre después del cierre. Una sola copia a la vez; si el
  servidor estaba caído a la hora, la hace al volver. «Sin cambios» quiere decir sin cambios en los datos del
  negocio: un día cerrado en que solo se escribieron métricas no hace copia. No hay copias locales en el servidor.
- **RF-CF-10** `[SI]` **Retención:** se guardan las últimas N copias de cada tipo (frecuentes, diarias, semanales,
  mensuales, hechas a mano) y una por año durante N años (al principio y como mínimo, 10 en producción, por la
  conservación legal); todo N en Administración, dentro de límites. Las más viejas se borran solas; nunca la última
  buena ni una anual antes de tiempo. N días antes de borrar una anual (inicial 30, entre 7 y 90), avisa para que, si
  hace falta, se guarde a mano; la base viva conserva toda la historia, así que se pierde solo la foto de ese día.
  Pruebas también hace copias, con retención corta y sin anuales. Preproducción no hace copias (RF-CF-23).
- **RF-CF-11** `[SI]` **Sin mezclar:** las copias de cada aplicación y de cada ambiente quedan en su propia carpeta
  y no las puede ver ni tocar otra aplicación ni otro ambiente. Cada ambiente restaura solo las suyas, salvo
  preproducción, que restaura solo las de producción (RF-CF-24). Antes de subir, el sistema comprueba que la carpeta
  es la suya; si no, no sube y abre una anomalía. El nombre de cada copia dice aplicación, ambiente, fecha y tipo.
- **RF-CF-12** `[OK]` **Estado, en la pestaña Copias de seguridad:** la cuenta conectada (sin el correo), la última copia (cuándo,
  tamaño, en KB si no llega a 1 MB, si salió bien y, si no, por qué en palabras simples), la última prueba de restauración, cuántas se guardan
  de cada tipo, cuánto ocupan en Drive, la próxima copia, el registro de las operaciones, «Hacer una copia ahora» y
  «Desconectar».
- **RF-CF-13** `[SI]` **Anomalías y avisos dentro de la aplicación** para **todas** las personas con el permiso de
  las copias (no solo para quien hizo algo), sin datos del negocio:
  - **anomalías** («Anomalías por permiso» ([ADR-0052](../adr/0052-anomalias-por-permiso.md))), que quedan hasta que se revisan: cuando una copia falla, cuando hay
    cambios sin copiar hace más que el umbral, cuando su tamaño salta (sobre todo si achica), cuando falta en Drive
    una copia que el sistema no sacó, cuando Google corta el acceso a Drive y cuando la prueba de restauración falla
    o tarda;
  - **«Avisos por permiso»** (ADR-0047 §9), en la pestaña Copias de seguridad, que desaparecen solos a los
    `noticeDays` días: N días antes de borrar una copia anual, cuando hay una copia mensual o anual nueva para
    copiar al resguardo, al cambiar un ajuste, al conectar o desconectar Drive a mano y después de una restauración
    por la terminal.
- **RF-CF-14** `[SI]` **Restaurar por la terminal:** además de la pantalla (RF-CF-33), una copia se restaura por SSH, con un script y la
  guía de operación, que comprueban la copia antes de usarla y dejan la base anterior al lado. Una copia más vieja
  que la aplicación se pone al día con las migraciones al arrancar; una más nueva se rechaza. Después de restaurar,
  la guía pide volver a borrar a mano a quienes pidieron la supresión de sus datos después de la fecha de la copia. Sirve
  cuando la aplicación no arranca. El simulacro de restauración también es por SSH. En preproducción, con una copia de producción
  (RF-CF-24).
- **RF-CF-15** `[SI]` **Sin cifrar** (decisión del responsable: las cuentas de Google están protegidas con la verificación en dos pasos): quien entre a
  la cuenta ve los datos del negocio. Mitigaciones: verificación en dos pasos en la cuenta, la carpeta sin compartir y el aviso en
  Privacidad (RF-US-13). En tránsito, siempre cifrado (HTTPS). El cifrado en reposo con la passkey del responsable
  queda para una versión futura (ADR-0048).
- **RF-CF-30** `[SI]` **Cada cosa de las copias, con su permiso** ([permisos.md](permisos.md)): ver cómo andan («Ver las copias»), hacer una
  copia, cambiar los ajustes y conectar o desconectar Google Drive. Los tres últimos piden la huella. `[OK]` Conectar y desconectar es solo del
  SuperAdministrador: quien conecta un Drive decide quién recibe todos los datos. Los otros vienen solo con él, que los tiene siempre, y se
  le pueden dar a un rol, con la huella (RF-US-29); hacer una copia y los ajustes necesitan el de ver. Los avisos y las anomalías de
  las copias los ve quien ve las copias; las marca revisadas quien cambia los ajustes. La pestaña aparece con cualquiera; cada botón, solo a quien puede usarlo.
- **RF-CF-31** `[SI]` **Más de un Google Drive:** se pueden conectar varios, para que las copias estén en más de un lugar; cada copia va a todos.
  - `[OK]` Hasta tres (`securityLimits.backupDrives`), cada uno con su cuenta de Google y su permiso; la misma cuenta dos veces se rechaza.
    Se llaman «Google Drive», «Google Drive 2» y «Google Drive 3», y de cada uno se ve desde cuándo, la última copia que llegó, cuánto ocupan, cuánto
    queda libre y, si anda mal, por qué. Desconectar uno pregunta antes y no toca a los otros.
  - `[OK]` Uno que falla no frena a los demás. Una copia es buena si está en uno por lo menos, y dice en cuál no está. En el que falló se vuelve a intentar
    con la copia siguiente; si nada cambió, se le manda la última, sin repetirla en los otros. Avisa con una anomalía, una vez hasta que le llegue otra.
  - `[OK]` Cada uno guarda y borra lo suyo (RF-CF-10), y se sabe si falta una copia en cada uno. Restaurar y probar la restauración la traen
    del primero que conteste; cada prueba empieza por uno distinto.
  - `[OK]` Si una de esas personas deja de ser SuperAdministrador, a su Drive no se le mandan más copias, y se avisa.
- **RF-CF-32** `[SI]` **Qué se copia, cuánto se puede perder, en cuánto hay que volver y cuánto ocupa,** todo en la pestaña, con lo que ocuparía al lado:
  - **Lo máximo que se puede perder** (RPO): cada cuántas horas se copia en el horario del local (RF-CF-09). `[OK]` «Hay cambios sin copiar» avisa
    al doble de eso.
  - **En cuánto tiempo hay que volver a andar** (RTO): la meta, inicial 2 horas (RNF-16). `[OK]` La prueba de restauración se compara con ella y avisa si
    tarda más; al lado dice cuánto tardó la última, y que mide bajar y comprobar, no toda la restauración a mano.
  - **Qué va además de la base**, cada cosa con su interruptor, su tamaño de hoy y cuántas son: fotos de productos y logos, documentos leídos
    (mientras se guardan), planillas de los proveedores y capturas de Sugerencias. `[OK]` Todas apagadas al principio.
  - `[OK]` Cada archivo se sube **una sola vez** a cada Google Drive, después de la copia de la base, que nunca lo espera; lo que no entra en el tiempo sigue
    con la próxima. Se borra de un Drive solo cuando ninguna copia guardada ahí lo necesita. Restaurar trae los que faltan en el servidor, y la prueba de
    restauración mira que estén.
  - **Cuánto ocuparía** en cada Google Drive, hoy y en un año, calculado con los tamaños reales mientras se cambian los ajustes, antes de guardar: la base
    por cuántas copias se guardan, y cada clase de archivo. `[OK]` Lo compara con el lugar de cada cuenta y dice cuando hay poca historia para saber cuánto crece.
- **RF-CF-33** `[SI]` **Recuperar una copia desde la pantalla,** solo el SuperAdministrador (un permiso que no se puede dar) y con la huella:
  - Ofrece las copias de cada Google Drive, de la más nueva a la más vieja, y la base que había antes de cada recuperación («volver atrás»).
  - **Preparar:** se baja y se comprueba aparte, sin tocar nada, y dice qué se perdería, con números: «14 ventas por $ …, 2 recepciones». También quién cambia de rol y cuántos
    archivos no están en ningún lado. `[OK]` Vale 30 minutos.
  - **Recuperar:** hay que escribir una palabra y poner otra vez la huella. Si mientras tanto se vendió o se guardó algo, no sigue: lo muestra de nuevo. Se manda una copia de lo que hay a Google Drive si responde, y la base de ahora queda siempre entera en el servidor, con sus fotos y planillas.
    Mientras, todas las pantallas dicen «Se está recuperando una copia» y nadie guarda nada. Uno o dos minutos después anda con la copia; si no arranca, vuelve sola a
    como estaba y lo dice.
  - **Las bases de antes** quedan en el servidor, cada una tan grande como la de ahora, hasta que el SuperAdministrador las borre: la pantalla dice cuánto ocupan.
  - **Después:** todos entran de nuevo y registran la huella; a quien se sacó después de la copia, sigue afuera; Google Drive y las claves siguen conectados; lo que un
    dispositivo cobró sin internet entra una sola vez. Lo borrado o cambiado después hay que revisarlo a mano.
  - Queda en Actividad quién lo hizo, y el aviso para quienes ven las copias. Una a la vez, y no mientras se hace una copia. En preproducción, no (RF-CF-24).
- **RF-CF-34** `[SI]` **Copias completas o incrementales:** al principio, todas completas, lo recomendado; se puede cambiar en la pestaña cuando se quiera, con cada cuánto se hace
  cada una y cuánto ocuparía cada forma, hoy y en un año.
  - Una incremental lleva solo lo que cambió desde la última completa: ocupa menos, y para recuperarla hace falta también esa completa.
  - `[OK]` Cada N días (inicial 7, entre 1 y 30) se hace una completa. Solo las frecuentes y las diarias son incrementales; las semanales, mensuales, anuales y hechas a mano, siempre completas.
  - `[OK]` Cada incremental se arma de nuevo y se compara antes de darla por buena; si no da igual, se hace completa.
  - `[OK]` Si su completa falta o cambió en un Google Drive, las que la necesitan dejan de contar ahí y van a la papelera, se avisa y se hace una completa. La retención no borra una completa que una
    incremental guardada necesita, y solo se ofrece recuperar lo que se puede recuperar. Cambiar de una forma a la otra no toca las copias que ya están.
  - **«Volver a los valores recomendados»** pone todos los ajustes de las copias en su valor inicial (cada cuánto, cuántas se guardan, qué va, completas, el tiempo que se puede perder), no los
    Google Drive conectados ni otra cosa. Antes muestra qué cambiaría («De 1 hora a 2 horas»); después se guarda o se descarta como cualquier cambio.
- **RF-CF-18** `[SI]` **Prueba automática de restauración:** cada N días (en Administración, como mucho cada 30),
  después del cierre, el sistema prueba dos copias: la última buena y la más vieja que se guarda (una sola vez si
  son la misma). A cada una la baja de Drive, comprueba su suma de control, que esté sana y que tenga las filas que
  tenía al copiarla, y la pone al día con las migraciones de hoy, en una copia aparte. Abre una
  anomalía con cuál falló y por qué, o si las dos juntas tardan más que el umbral.
- **RF-CF-20** `[SI]` **Registro de las operaciones de copia:** Administración muestra las últimas copias, pruebas y
  restauraciones con su resultado. Quién cambió un ajuste, conectó o desconectó Drive o pidió una copia a mano queda
  en la auditoría (RNF-25, [auditoria.md](auditoria.md)). Una restauración hecha por la terminal no queda en la
  auditoría: deja su aviso en Administración (RF-AU-02).

## Preproducción (ampliación, CU-23)

Diseño técnico: [ADR-0057](../adr/0057-preproduccion.md).

- **RF-CF-21** `[SI]` **Tercer ambiente, preproducción:** además de pruebas y producción, una instalación de
  preproducción para probar con los datos de producción sin mezclarlos con los de pruebas, y para probar una versión
  nueva contra los datos reales antes de que llegue a producción. Vive en el servidor de producción, como una
  instalación aparte: su carpeta, sus datos, su usuario del sistema, su dirección, su nombre y su archivo de
  configuración. No comparte nada con la instalación de producción salvo la máquina. **Todas sus pantallas muestran
  la franja «Preproducción»**, en la computadora y en el celular, para que nadie la confunda con producción. Una
  instalación cuyo ambiente falta o está mal escrito sigue andando, pero nunca se toma por producción ni por ninguna
  otra: no hace copias ni restaura, no escribe en GitHub al arrancar, lo dice en su registro y lo dice a la pantalla.
- **RF-CF-22** `[SI]` **Quién entra:** solo las cuentas que autoriza el responsable, como en producción: la lista de
  correos autorizados de su base (la que llega con la copia de producción) y el ancla del SuperAdministrador
  (RF-US-30). Quien se sacó en producción entre la copia y el momento de bajarla no entra: la copia que baja
  producción dice a quiénes se sacó, y sin ese dato preproducción no la restaura. A quien se saca en producción más
  tarde hay que sacarlo también en preproducción, traer otra copia o vaciar los datos; la terminal lo recuerda al
  restaurar. Tiene su propio cliente de Google para el ingreso, como cada ambiente (RNF-18).
- **RF-CF-23** `[SI]` **Sin copias propias:** preproducción no conecta Google Drive, no hace copias ni pruebas de
  restauración y no abre las anomalías ni los avisos de las copias; las anomalías de las copias que producción tenía
  abiertas no llegan con la copia, y tampoco lo que se vendió sin internet y espera: las llaves y lo que está para revisar
  se borran al restaurar (RF-SC-16), así nadie registra allá una venta real. Tampoco llegan los datos de sueldos: comercios,
  empleados, lo que completó el contador y la escala (RF-RS-45). Lo borrado tampoco queda dentro del archivo. Si quedó una clave de Drive de otro ambiente, la
  borra al arrancar, sin avisarle a Google (puede ser el mismo permiso que usa producción). Sus datos se descartan: se
  reemplazan con la próxima copia de producción, y la guía pide vaciarlos al terminar cada prueba. La parte «Copias de
  seguridad» de Administración dice «Este ambiente no hace copias: sus datos se descartan.», sin botones.
- **RF-CF-24** `[SI]` **Restaura copias de producción, y solo ahí:** el simulacro y la restauración de preproducción
  aceptan una copia de producción, y solo esa; en el servidor de pruebas una copia de producción se rechaza siempre, y
  producción restaura solo las suyas. La copia la baja la instalación de producción de la misma máquina, por la
  terminal, sin pasar por otra computadora, y se comprueba como cualquier restauración (RF-CF-14). Antes de
  restaurar, preproducción comprueba que al servidor le quede el espacio libre mínimo de las copias; guarda una sola
  base de antes. Las órdenes que cambian la base piden el nombre de la instalación, así no se restaura en la
  equivocada.
- **RF-CF-25** `[SI]` **Cómo llega una versión:** preproducción no toma sola cada versión nueva. El responsable pone
  por la terminal la versión de `main` que quiere probar (solo una publicada y firmada desde `main`, nunca una rama);
  al arrancar, sus migraciones corren sobre los datos reales; si no arranca, vuelve sola a la anterior. Probada, la
  misma versión pasa a producción por el paso del dueño (RNF-18).
- **RF-CF-26** `[SI]` **Nada sale del servidor:** preproducción no tiene el aviso de despliegue ni acceso a Drive, y
  no se le cargan el token de GitHub ni claves de IA salvo que una prueba los necesite: los datos reales no salen de la
  máquina. Con el token cargado para una prueba, al arrancar no lee ni escribe en GitHub: solo lo hace una persona con
  «Pedir el lector nuevo». Sin esas claves, lo que las usa dice que no pudo y todo sigue a mano (RNF-31).

## Secretos y números de seguridad (ADR-0049)

- **RF-CF-16** `[SI]` **Dónde va cada ajuste y cada secreto** (ADR-0049):
  - **Lo que decide quién puede entrar** (el correo del responsable, que es el ancla, RF-US-30, y el cliente de Google
    del ingreso) se carga solo por la terminal, en el archivo de configuración del servidor, que la aplicación nunca
    escribe. Así ni un error ni una sesión robada dejan a todos afuera o cambian el ingreso.
  - **Los demás secretos que usa la aplicación** (el token de GitHub, las claves de IA, el acceso a Google Drive) se
    cargan desde Administración, con estos resguardos (la IA que lee las listas de proveedores tiene su modelo y su clave, aparte de la de las fotos): nunca se muestran de vuelta (solo «Cargada el `<fecha>`» y, de las de leer fotos, los últimos 4 caracteres, RF-CF-29;
    «Reemplazar» y «Borrar»); se guardan fuera de la base, así nunca entran en una copia; piden un permiso exclusivo y
    confirmar justo antes (RF-US-29); cada cambio deja un aviso de «Avisos por permiso», en la pantalla de
    secretos (P-23, la pestaña «Claves de servicios» de Administración; en la computadora, a la derecha de las claves; en el celular, arriba), a todas las personas con ese permiso; se prueban antes de guardarlos.
  - **Los ajustes públicos** (el correo de Privacidad, el repositorio de los pedidos de parser) se guardan en la base y
    entran en las copias. El correo de Privacidad es un ajuste común de Administración. El repositorio de los pedidos
    decide adónde va el poder del token de GitHub: se carga en la pantalla de secretos, junto al token, con sus
    mismos resguardos (el permiso exclusivo y confirmar, la prueba del token en uso antes de guardarlo y el aviso a
    todos los que tienen el permiso), aunque se muestra tal cual.
  - Lo que la aplicación nunca usa (el aviso del despliegue, los secretos de GitHub Actions, la configuración de
    HTTPS) queda fuera de la aplicación.
- **RF-CF-27** `[SI]` **Aviso antes de que venza una clave** (ADR-0049 §3.7):
  - «Claves de servicios» muestra el día en que vence la clave de GitHub («Vence el `<fecha>`»), tal como lo dice
    GitHub. De una que no vence no dice nada.
  - El servidor lo mira solo, al arrancar y una vez por día, y abre una **anomalía** para quien tiene el permiso de las
    claves, con su cantidad en el menú: una desde 30 días antes, otra desde 7 y otra cuando ya venció, aunque la
    anterior esté revisada. Dice qué deja de andar y qué hacer. Se cierra sola al reemplazar o borrar la clave. Los días
    están en `src/shared/security/securityLimits.ts` (RF-CF-17).
  - Desde la anomalía y desde la fila, «Cómo renovarla» muestra los pasos numerados, con el enlace a GitHub y el botón
    que abre «Reemplazar». Si ya venció, o no está más en GitHub, los pasos son los de una clave nueva, con el nombre
    del proyecto. Los mismos pasos están al cargar la primera.
- **RF-CF-29** `[SI]` **El modelo de IA y cómo anda** (ADR-0034 §1, §7 y §8), en «Claves de servicios» y con su permiso:
  - Se elige el modelo que lee las fotos, de Google (Gemini) o de Anthropic (Claude), con lo que cuesta como mucho cada foto. Con uno de
    Google, una sola advertencia: si la cuenta es gratis, puede usar las fotos para mejorar sus productos. No se pregunta si la cuenta es gratis o paga.
  - La clave y el modelo son solo de la lectura de fotos: otra tarea con IA lleva los suyos.
  - Se ve solo la clave del proveedor del modelo elegido (sin modelo, ninguna), con sus últimos 4 caracteres para saber cuál es. Se prueba antes de
    guardarla. Cambiar de proveedor no borra la del otro: si quedó cargada, un renglón lo dice y deja borrarla. Al cargarla se
    ven los pasos para conseguirla: una solo para esta aplicación, con un tope de gasto, y dónde anularla.
  - Al lado se ve cada cuánto falla: qué parte de los intentos falló y cuántos fueron, en los últimos 7 y 30 días; por
    qué; a qué hora del día; cuántas fotos quedaron sin leer, cuántas hubo que probar de nuevo y cuántas lecturas corrigió
    una persona. Con menos de 100 intentos en 30 días dice que todavía son pocos para decidir.
  - Cuentan solo los intentos del modelo elegido. Se guardan un año, sin fotos, nombres ni contenidos.
- **RF-CF-17** `[SI]` **Números de seguridad:** los que ponen en riesgo el acceso o los datos si se debilitan (la
  ventana de la confirmación, la de la prueba reciente para registrar una huella, los límites de los códigos de
  ingreso, los intentos de ingreso, la duración de las sesiones, los tamaños máximos de lo que se recibe, los topes
  de los reportes de errores, los límites de los diagramas) **no se editan desde Administración**: viven todos juntos
  en el archivo de configuración de seguridad del repositorio (`src/shared/security/securityLimits.ts`), nunca como
  constantes sueltas en el código; el servidor y las pantallas los leen de ahí, y se cambian por PR. Los ajustes de las copias de seguridad
  (RF-CF-09, RF-CF-10, RF-CF-18; ADR-0048 §8) y de la actividad (RF-AU-15, RF-AU-16) siguen en Administración, con su
  permiso exclusivo y su confirmación; sus pisos y techos de seguridad viven en ese archivo.
