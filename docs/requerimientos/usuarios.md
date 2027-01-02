# US — Usuarios y acceso

- **RF-US-01** `[SI]` Login exclusivamente con cuentas Google. El correo del primer usuario se
  carga al instalar; quien tiene el permiso «Autorizar correos» (RF-US-15) autoriza o quita los demás correos
  desde Administración. Quitar el correo de alguien que tiene un rol fijo pide además un permiso exclusivo del
  SuperAdministrador (RF-US-20).
- **RF-US-02** `[SI]` La huella se usa **solo en el celular** (la laptop no tiene lector). Login en la laptop: la
  pantalla muestra un **QR** de un solo uso que se renueva periódicamente. **Se lee con cualquier cámara del
  celular** (la del teléfono, o «Escanear código QR» de Ferrebress en el ingreso o en «Más»): es un enlace que abre
  Ferrebress, que pide la huella en el momento y, si es válida, la laptop queda logueada. **Un escaneo, una huella,
  nada más:** la huella sirve si la cuenta de Google a la que pertenece está autorizada, **aunque en ese celular no
  haya nadie adentro**; una sesión abierta, sin la huella, no hace entrar a la laptop. **Con esa misma huella entra
  también el celular** y queda en su primera pantalla (RF-US-07); si ya estaba adentro, sigue adentro, y si en ese
  celular está otra persona, no se cambia de cuenta: entra solo la laptop. Si el código ya no sirve, no entra
  ninguno. El enlace abre siempre la versión publicada (ADR-0036). Mientras tanto el celular muestra qué compu lo
  pidió (navegador, sistema, la hora y si está en su misma red; el lugar no, porque saberlo exige un servicio de
  terceros), con «Cancelar». Si la huella se cancela, o el navegador quiere un toque antes, queda el botón «Poner la
  huella». **Solo si ese celular no tiene huella** se hace lo que falta en el camino, con la misma compu mientras el
  código sirva: entrar con Google y registrarla (RF-US-33). Un código vencido, ya usado o de otro sitio lo dice y
  hay que escanear de nuevo. Abrir el enlace sin poner la huella (una vista previa) no gasta el código. La laptop
  también ofrece "Continuar con Google". Referencia funcional:
  [`../ux/referencias/login-laptop.webp`](../ux/referencias/login-laptop.webp).
- **RF-US-03** `[SI]` Lo que cada usuario puede ver y hacer lo deciden sus **roles** (RF-US-15 a RF-US-30, RF-US-32,
  RF-US-33, RF-US-37 y RF-US-38).
- **RF-US-04** `[SI]` El celular se usa como lector de códigos de barras y como cámara para remitos y facturas, y para
  toda foto que se pide desde la laptop (RF-GE-19).
- **RF-US-05** `[SI]` En la laptop la sesión queda abierta **hasta que se cierra Chrome**, como mucho
  7 días, y en el MVP **no se bloquea** por inactividad. Al volver a abrir Chrome se entra otra vez con el QR.
- **RF-US-06** `[OK]` El celular logueado con el mismo usuario funciona como **lector de códigos de
  barras de la pantalla abierta en la laptop** (venta, conteo, pedidos), sin ningún paso de vinculación.
  También saca fotos para la laptop (RF-GE-19).
  Si no hay ninguno conectado, la ventana «Escanear» de la laptop, o la de una foto, lo dice y ofrece **«Conectar el celular»**: muestra
  un QR de un solo uso, propio de esto, que se lee con el celular y pide su huella. **Ese código solo hace entrar al
  celular, a nombre de quien pone la huella; nunca a una laptop**, y el celular lo dice antes. Cuando el celular entra con
  la misma cuenta, la ventana sigue sola con él. La laptop sigue con la sesión que tenía; un celular de otra
  cuenta no se conecta, y uno donde ya está otra persona lo dice y no cambia de cuenta.
- **RF-US-07** `[OK]` La primera pantalla al entrar es **Vender**, porque es la tarea más importante; quien no
  tiene el permiso «Vender» y ve Reportes entra a **Reportes**, porque viene a mirar cómo va el negocio; los demás, a la
  primera pantalla que pueden abrir, en el orden del menú (RF-US-22). En la compu, abrir la dirección del sistema (el ingreso) con la sesión abierta lleva directo a esa pantalla.
  En la búsqueda de productos (Catálogo), cada resultado tiene **"Agregar a la venta"**, que abre la
  venta con ese producto.
- **RF-US-08** `[SI]` El MVP **no incluye manual de usuario** ni un botón para abrirlo desde el ingreso. Se
  retoma cuando exista el manual.
- **RF-US-09** `[SI]` En el celular la huella se pide **la primera vez de cada día**; la sesión dura 30
  días y después se entra otra vez con Google. Hacer entrar a la laptop (RF-US-02) no depende de esa sesión: pide la huella
  siempre, y deja también al celular adentro, con sus 30 días de nuevo. El QR de la laptop vale 60 s y se renueva solo.
- **RF-US-10** `[OK]` Si la sesión vence a mitad de una tarea, la pantalla queda como está y se pide
  entrar encima (huella en el celular, QR en la laptop): lo cargado no se pierde.
- **RF-US-11** `[OK]` Nadie puede quitar su propio correo: siempre queda al menos un usuario autorizado.
- **RF-US-12** `[OK]` La aplicación se instala en cada dispositivo desde el menú de Chrome; la
  aplicación no muestra un aviso propio para instalarla.
- **RF-US-13** `[OK]` **Privacidad:** una página pública, sin iniciar sesión, en `/privacidad`, dice en palabras
  simples qué datos guarda el sistema, con quién los comparte, dónde y por cuánto tiempo, qué cookies usa y a quién
  pedir ver o borrar los datos; describe solo lo que el sistema hace y muestra la fecha de su último cambio. De una
  cuenta quitada dice, con el texto aprobado: «se cierran sus sesiones y se borran su llave de acceso, sus roles, sus
  colores y animaciones, y sus atajos». De lo que queda en el navegador (RNF-29) dice, también con el texto aprobado:
  «Cuando salís, en este navegador quedan tus preferencias, si el celular tiene tu huella registrada y unas marcas
  internas, para reconocer si después entra otra persona. No muestran tu nombre ni tu correo, y no alcanzan para
  entrar.» Dice también que, al buscar por voz, Chrome le manda el audio a Google (RF-VE-21). Se llega desde un enlace discreto «Privacidad» en el ingreso (compu y
  celular). El correo de contacto no está en el código: es un ajuste público de Administración, «Correo de Privacidad»
  en «Datos públicos» (RF-CF-16; al instalar, sale de `CONTACT_EMAIL`), que no da ningún rol (el ancla del
  SuperAdministrador es otro correo, RF-US-30); sin él, la página dice que se consulte en persona en el local. Google
  la pide para publicar el ingreso con Google (RF-US-01). De las fotos de documentos dice lo que pasa en ese momento en la
  instalación: no se mandan a una IA, o a qué proveedor se mandan, qué pueden llevar y qué hace
  con ellas, con una cuenta gratis y con una paga (ADR-0034 §7); si el servidor no contesta, todos los casos.
  `[SI]` Sus frases se cambian con el trabajo que las necesita, sin pedir aprobación antes: se avisa cuáles cambiaron y el responsable las
  lee después. Mandar datos a alguien nuevo sí se pregunta antes.
- **RF-US-14** `[OK]` **Demo pública:** la versión de GitHub Pages (ADR-0015) es una demo con los datos inventados,
  sin servidor ni Google, para que cualquiera vea cómo se usa. En su ingreso se entra de un toque, con «Continuar
  con Google» (o la huella en el celular), sin pedir ninguna cuenta y directo a Vender. Cada pantalla de la demo
  (compu y celular, también las de las ramas) lleva arriba la banda «Demo con datos inventados: lo que hagas no se
  guarda.» (en el celular, más corta: «Demo: no se guarda nada») con «Empezar de nuevo», que borra lo que la demo
  guardó en el navegador, solo lo suyo (no lo de otros sitios de la misma dirección), y vuelve a su ingreso; el
  celular de muestra del ingreso no la lleva. El ingreso real muestra el enlace discreto «Probar la demo» junto a
  «Privacidad» (compu: pie de la tarjeta; celular: final de «Conocer más»), solo si la dirección de la demo se fijó
  al construir la imagen (sale del repositorio: `https://<dueño>.github.io/<repo>/`); dentro de la demo no se
  muestra.
- **RF-US-31** `[OK]` **Cuenta quitada, dispositivo limpio.** Si a alguien le quitan el correo mientras tiene la
  aplicación abierta en un dispositivo, o la abre después con la sesión que tenía, ese dispositivo borra la copia del
  catálogo (con costos y stock) y la venta en curso, como al «Salir», y muestra el ingreso: en la compu y en el
  celular, al abrir la aplicación o a mitad de una tarea. Una sesión que solo terminó (se cerró Chrome en la compu,
  el celular pide la huella del día, pasaron sus días) no borra nada: la sesión siguiente no baja el catálogo
  entero otra vez (RNF-13). Solo el dispositivo que tiene esa sesión se entera de que la cuenta se quitó; nadie más
  puede preguntar si un correo tiene acceso. Si en el dispositivo entra otra cuenta, se borra lo que guardaba la
  anterior.

## Roles y permisos

- **RF-US-15** `[SI]` **Permisos fijos.** Cada permiso deja hacer una cosa concreta en una o más pantallas. Los
  define el sistema, cada uno con su nombre, una explicación de una línea en palabras simples y los permisos que
  necesita (por ejemplo, «Cambiar productos» necesita «Ver productos»); no se crean, no se renombran ni se borran
  desde la aplicación. La lista está en [permisos.md](permisos.md).
- **RF-US-16** `[SI]` **Roles.** Un rol es un nombre, una descripción opcional y un grupo de permisos. En la
  pantalla **Roles** se crean roles, y a los que no son fijos (RF-US-17) se les cambia el nombre o la descripción,
  se les suman o sacan permisos y se borran. El nombre es obligatorio, no se repite (sin importar mayúsculas) y no lleva signos que no se ven. Un rol puede quedar sin permisos.
  `[OK]` **Permisos que se necesitan:** al marcar un permiso se marcan también los que necesita. Un permiso que
  necesita otro permiso marcado no se puede desmarcar: queda marcado, con «Lo necesita «…»», hasta desmarcar el
  que lo necesita.
- **RF-US-17** `[SI]` **Dos roles protegidos,** que no se borran ni se renombran:
  - **SuperAdministrador:** todo lo que hace un Administrador y, además, el sistema por dentro: las claves de servicios, el
    Drive, el Gmail del negocio, las copias, la actividad y los números de seguridad. Tiene los permisos **exclusivos** del
    catálogo ([permisos.md](permisos.md)), que ningún otro rol puede tener, y los de ver y hacer las copias, que sí se le pueden dar a otro (RF-CF-30). Nadie lo puede cambiar.
  - **Administrador:** las cuentas, los roles, las anomalías del negocio y las administrativas, las sugerencias y los
    parámetros del sistema. No vende, no lleva la caja ni ve sueldos: para eso se le da otro rol (los permisos se suman).
    Sus permisos solo los cambia quien tiene «Cambiar el rol Administrador».
  - **Lo mismo vale para cualquier rol que administra personas o roles** («Autorizar correos», «Dar roles», «Darse roles» o
    «Roles»): solo un SuperAdministrador le pone o le saca esos permisos, lo cambia, lo renombra, lo borra, lo da o lo quita. Un
    Administrador los ve en Roles sin poder marcarlos: «Decide quién administra: solo un SuperAdministrador puede sumarlo». Un
    rol que ya los tenía los conserva, y quien lo tiene no pierde nada.
- **RF-US-37** `[SI]` **Roles de fábrica.** La instalación trae además **Encargado, Gerente, Contador y RRHH**, con los permisos
  de la columna «De fábrica» de [permisos.md](permisos.md). Son roles como cualquiera: quien administra los cambia, los
  renombra o los borra, y uno borrado no vuelve. En una instalación que ya andaba, nadie pierde nada de lo que podía hacer,
  los roles armados quedan como estaban, y uno de fábrica cuyo nombre ya se usa no se crea. Si había roles armados que administran personas o roles, los
  SuperAdministradores ven un aviso en Usuarios que los nombra.
- **RF-US-18** `[SI]` **Varios roles por persona.** Una persona puede tener ninguno, uno o varios roles, y puede
  hacer todo lo que permita cualquiera de ellos: los permisos se suman, nunca se restan. Los roles de cada persona se dan y
  se quitan en la lista de correos de Administración o desde el rol, en Roles (RF-US-36), cada caso con su permiso:
  - cualquier rol a otra persona, también a otro Administrador: «Dar roles»;
  - cualquier rol a uno mismo: «Darse roles»;
  - Administrador (y cualquier rol que administra personas o roles, RF-US-17) y SuperAdministrador: cada uno, su propio permiso
    exclusivo, también sobre uno mismo.
- **RF-US-19** `[SI]` **El permiso manda, no el rol.** Nada en la aplicación pregunta «¿es Administrador?», solo «¿tiene este
  permiso?» ([ADR-0064](../adr/0064-el-permiso-es-la-unidad.md)). Cada acción de cada pantalla la puede hacer cualquiera que
  tenga un rol con el permiso de esa acción. Las reglas de roles son permisos, salvo las de RF-US-20. El sistema lo
  verifica siempre: lo que alguien no tiene permiso de ver no le llega a su dispositivo, aunque no se muestre; tampoco sus
  archivos (fotos leídas, capturas de Sugerencias, planillas), que piden el permiso de la pantalla que los muestra (las capturas de un reporte las ve también quien lo mandó, RF-EM-07).
- **RF-US-20** `[SI]` **Siempre queda un SuperAdministrador.** Nadie se quita a sí mismo el rol SuperAdministrador
  (sí los demás roles propios, con su permiso), y nadie quita su propio correo (RF-US-11). Quitarle
  SuperAdministrador a otra persona, o quitar la cuenta de alguien que tiene un rol fijo o que administra personas o roles, pide permisos exclusivos:
  solo puede hacerlo otro SuperAdministrador, que lo sigue siendo.
- **RF-US-21** `[SI]` **Al instalar y al arrancar.** El correo cargado al instalar (RF-US-01) tiene los dos roles
  fijos; la instalación lo pide dos veces y no sigue si no coinciden o si no es un correo que el sistema acepta.
  Conviene que sea el mismo del ancla. Al arrancar, el servidor revisa el **ancla**: el correo del ajuste
  `OWNER_EMAIL`, la cuenta de Google del responsable, que no se muestra en ninguna pantalla (es otro ajuste que el
  correo de Privacidad, RF-US-13). Si tiene un correo válido, ese correo queda autorizado (o vuelve a estarlo) y con
  SuperAdministrador; si ninguna cuenta activa tiene Administrador, también ese. No le quita nada a nadie y nunca le
  da un rol fijo a otra cuenta: sin el ajuste, si nadie tiene SuperAdministrador, el servidor lo registra como error.
  Cuando le da un rol fijo a una cuenta que no lo tenía, el registro del servidor dice qué cuenta (sin el correo) y
  cada SuperAdministrador ve en Usuarios, arriba de «Quién puede entrar», un aviso por permiso sin el correo
  («Al arrancar, el sistema le dio SuperAdministrador a la cuenta que se eligió al instalar Ferrebress. Si no
  lo esperabas, revisá esta lista.»), con la fecha, durante unos días (7 al empezar; ADR-0047 §9). Al actualizar un sistema que ya tenía
  correos, los demás quedan sin roles. Un correo nuevo se autoriza sin roles.
- **RF-US-22** `[OK]` **Lo que no se puede, no se ve.** El menú muestra solo las pantallas que la persona puede
  abrir, y en cada pantalla no aparecen las acciones que no puede hacer. Si llega a una pantalla que no puede abrir
  (por ejemplo, desde una dirección guardada), ve «No tenés permiso para ver esta pantalla.». Lo que puede hacer
  cualquiera que entra, sin permisos: salir, registrar la huella, conectar el celular, sus preferencias
  (Configuración), reportar un error o una mejora con el botón de la cabecera y seguir en Sugerencias los reportes que mandó (RF-EM-07).
- **RF-US-23** `[OK]` **Sin roles.** Una cuenta autorizada sin roles entra igual y ve, en vez de Vender: «Todavía
  no tenés permisos.», con quién se los puede dar (RF-US-28) y el menú reducido a lo que puede cualquiera
  (RF-US-22).
- **RF-US-24** `[SI]` **Los cambios valen enseguida.** Al sacarle un rol a alguien, o un permiso a un rol, esa
  persona deja de poder hacerlo desde su siguiente acción, aunque tenga la pantalla abierta; sus pantallas abiertas
  se actualizan solas (el menú y los botones cambian sin volver a entrar, y lo que ya no puede ver sale de la
  pantalla). Lo mismo al darle un permiso. Su dispositivo borra lo que guardaba y ya no puede ver (la copia del
  catálogo, con costos y stock; la venta en curso sin «Vender»).
- **RF-US-25** `[SI]` **Avisos antes de perder permisos.** Borrar un rol que tienen personas dice antes cuántas son
  («2 personas tienen este rol: lo pierden.»), quién es cada una y qué permisos pierde, los que ningún otro rol suyo le da. Si
  mientras tanto lo tiene otra gente, no se borra y se avisa. Quitar un correo le quita sus roles: si se lo vuelve a autorizar,
  entra sin roles.
- **RF-US-26** `[OK]` **Límites.** Como mucho 100 roles en el sistema y 50 roles por persona; el nombre de un rol,
  hasta 40 letras, y su descripción, hasta 200. Al llegar a un límite, la pantalla lo dice («Llegaste al máximo de
  100 roles: borrá uno que no se use.») y no deja seguir.
- **RF-US-27** `[OK]` **Dos personas cambiando el mismo rol.** Si alguien guarda un rol que otra persona cambió
  mientras lo editaba, no se pisa: se avisa «Alguien cambió este rol mientras lo editabas. Mirá cómo quedó y volvé
  a hacer tu cambio.» y se muestra el rol como quedó. Lo mismo al borrarlo. Dar o quitar roles a una persona se
  guarda rol por rol, así dos personas que lo hacen a la vez no se pisan.
- **RF-US-28** `[OK]` **El aviso «sin permiso» dice quién lo da.** Cuando a alguien le falta un permiso (una
  pantalla que no puede abrir, o la cuenta sin roles), el aviso nombra los roles que tienen ese permiso y las
  personas que pueden darle esos roles, por su nombre y nunca por su correo: «Para ver Reportes hace falta el rol
  Gerencia. Te lo pueden dar: Ana Pérez, Juan Gómez.». El nombre es el de su cuenta de Google; quien todavía no
  entró nunca no aparece. A la cuenta sin roles le nombra quiénes pueden darle un rol.
- **RF-US-29** `[SI]` **Confirmar antes de los cambios de poder.** Todo lo que pide un permiso exclusivo (dar o
  quitar Administrador o SuperAdministrador, cambiar el rol Administrador,
  todo lo de los roles que administran personas o roles y quitar la cuenta de quien tiene uno de esos,
  [permisos.md](permisos.md)), y **dar permisos de sueldos o de las copias** (dar un rol que tiene alguno, a otro o a uno mismo, o sumárselo a un rol
  que alguien ya tiene; quitarlos, no), pide confirmar justo antes, **siempre con la huella de su celular**:
  - **En el celular**, la huella otra vez.
  - **En la compu**, la pantalla muestra un código QR; la persona lo lee con cualquier cámara de su celular
    (RF-US-02), el celular dice que va a confirmar un cambio en esa compu, con el navegador, el sistema, la
    hora y si está en su misma red, y pregunta «¿Estás haciendo un cambio en esa compu?». Con «Sí, lo pedí yo» pone la
    huella y el cambio se guarda solo en la compu, sin salir de la pantalla ni perder lo escrito. Con «No, cancelar»
    no se confirma nada y la compu lo dice. El código vale 60 s, sirve una sola vez, y solo lo confirma la huella de
    **la misma cuenta**, haya o no una sesión en ese celular; la de otra cuenta recibe el rechazo y la compu avisa. Un código para confirmar nunca hace
    entrar a nadie, y uno para entrar nunca confirma.
  - **Sin huella registrada todavía**, la compu dice cómo empezar (entrar en el celular con Google, registrar la huella
    en los 10 minutos siguientes, RF-US-33, y leer el código), y el celular ofrece registrarla ahí mismo.

  La confirmación vale unos minutos y solo en ese dispositivo; con una sesión robada, o con la compu abierta en el
  mostrador, no alcanza. Lo demás no la pide: armar, cambiar o dar un rol sin sueldos que no administra, también el SuperAdministrador. Google no confirma: no vuelve a pedir la cuenta cuando se le pide
  ([ADR-0047](../adr/0047-roles-y-permisos.md) §8).
- **RF-US-30** `[SI]` **Recuperar el SuperAdministrador con el ancla (RF-US-21).** La cuenta de `OWNER_EMAIL`
  siempre vuelve a ser SuperAdministrador al reiniciar el servidor:
  - **Si roban otra cuenta con SuperAdministrador:** aunque el ladrón le quite el rol al ancla, reiniciar el servidor
    se lo devuelve; después, desde la aplicación, se le quitan los roles y la cuenta a la robada.
  - **Si roban la cuenta del ancla:** desde su terminal, el responsable quita la cuenta robada con sus roles,
    sesiones y huellas, cambia `OWNER_EMAIL` por otra cuenta de Google suya y reinicia. Privacidad no cambia.
- **RF-US-32** `[SI]` **Quien administra da cualquier rol,** a otra persona o a sí mismo, también con permisos que no tiene,
  menos Administrador, SuperAdministrador y los que administran personas o roles (RF-US-17), que no los da, ni los cambia, ni los
  borra. Uno con sueldos lo da con la huella (RF-US-29). `[OK]` Poner en un rol un permiso que uno no
  tiene pide «Roles», «Dar roles» y «Darse roles» juntos; con «Roles» solo, se arman roles con lo que uno tiene. Roles
  muestra lo que no se puede marcar, con el motivo.
- **RF-US-33** `[SI]` **Una huella nueva pide prueba reciente.** Registrar una huella se puede justo después de
  entrar con Google o de hacer entrar una compu con la huella (en los 10 minutos siguientes), o con la confirmación de RF-US-29 hecha. Así, con una sesión
  robada no se registra una huella para confirmar cambios de poder. Si pasaron los 10 minutos, el celular pide entrar
  de nuevo con Google y vuelve a lo que estaba haciendo (la pantalla del cambio, o leer el código de la compu).

  Paso a paso: [`deploy/oracle/README.md`](../../deploy/oracle/README.md#recuperar-el-superadministrador).

- **RF-US-34** `[SI]` **«@gmail.com» no se escribe a mano.** Al autorizar un correo, el campo ya termina en
  «@gmail.com» y la persona escribe solo lo que va antes: «usuario1» autoriza a usuario1@gmail.com.
  - **Otra dirección:** al escribir o pegar una «@», el final fijo se va y la dirección es la escrita (también entran
    cuentas de Google con dominio propio); al borrar la «@», vuelve. Pegar una dirección entera no duplica el final.
  - **Antes de agregar se lee la dirección entera:** «Se va a autorizar a usuario1@gmail.com», completa aunque sea
    larga, también con un lector de pantalla.
  - **Consejo:** si lo escrito después de la «@» parece un dominio común mal tipeado (gmial.com, gmail.con,
    hotmial.com), aparece «¿Quisiste decir usuario1@gmail.com?», que al tocarlo corrige la dirección. Es solo un
    consejo: no frena ni agrega pasos, y «Agregar» agrega lo escrito. De un dominio poco común que puede existir (el de
    un negocio, gmx.com, ymail.com, mail.com) no dice nada. No consulta a ningún servicio.
- **RF-US-35** `[SI]` **Quitar el acceso pregunta antes.** Una ventana nombra la dirección entera y dice qué pasa: esa
  persona ya no puede entrar y se le cierra lo que tenga abierto; lo que hizo queda guardado. Ofrece «Volver», donde
  empieza el cursor, y «Quitar el acceso»; Esc la cierra sin cambiar nada. Si el cambio pide confirmar quién lo hace
  (RF-US-29), eso viene después, como siempre, sin otra pregunta.
- **RF-US-36** `[SI]` **Quiénes tienen un rol, y dárselo o quitárselo ahí mismo.** En Roles, el rol abierto muestra
  **«Quiénes lo tienen»**: la dirección de cada persona, la última vez que entró y cuántas son; sin nadie, «Nadie tiene
  este rol todavía.». La lista de roles dice cuántas personas tiene cada uno.
  - **«Dárselo a alguien»** ofrece a quienes pueden entrar, no lo tienen y a quienes uno se lo puede dar; se toca a la
    persona y queda dado. Si ya lo tienen todos, lo dice.
  - **«Quitar»** pregunta antes, en una ventana que nombra a la persona y el rol y dice qué permisos pierde: los que
    ningún otro rol suyo le da. Si pide confirmar quién lo hace (RF-US-29), eso viene después, sin otra pregunta.
  - **Valen las mismas reglas que en Administración** (RF-US-18, RF-US-20, RF-US-24, RF-US-26, RF-US-27, RF-US-29 y
    RF-US-32), y queda igual en Actividad. Si otra persona cambió algo mientras tanto y ya no se puede, no se hace, se
    avisa y se ve cómo quedó.
  - **Con cambios del rol sin guardar** se ve quiénes lo tienen, pero no se da ni se quita hasta guardarlos o
    descartarlos.
  - **Los nombres los ve solo quien ya los ve en Administración** ([permisos.md](permisos.md)); con «Roles» solo se ve
    cuántas personas tiene cada rol.

- **RF-US-38** `[SI]` **Qué puede hacer cada persona.** En Usuarios, elegir a una persona (también a uno mismo) muestra quién es, sus
  roles y todos los permisos del catálogo, por pantalla: los que **puede**, cada uno con qué deja hacer y qué rol o roles se lo dan, y
  los que **no puede**. `[OK]` Dice cuántos hay de cada uno; se muestran todos, solo unos o solo los otros, y se buscan escribiendo.
  - `[OK]` **Es para mirar.** Para cambiar algo, «Cambiar sus roles» abre lo mismo que la llave de su renglón (RF-US-18), y tocar uno de sus
    roles lo abre en Roles.
  - `[OK]` **Muestra lo de ahora:** si alguien le cambia los roles, cambia uno de ellos o le quita el acceso, acá o en otro dispositivo, se
    actualiza solo.
  - **La ve solo un SuperAdministrador:** pide el permiso exclusivo «Ver qué puede hacer cada persona». A los demás no se les ofrece ni se
    les manda.
  - `[OK]` **Lo que dice es lo que el sistema deja hacer:** sale del mismo cálculo que se hace en cada acción de esa persona (RF-US-19).
  - `[OK]` Mirarla no pide la huella ni queda en Actividad: es una lectura (RF-AU-03).

**Recomendación (el sistema no la exige):** tener al menos **dos cuentas con SuperAdministrador**. Con el ancla
(RF-US-30) es menos grave perder una, pero recuperarla pide entrar al servidor y reiniciarlo; con dos, la otra
sigue trabajando mientras tanto.

**El ancla es una cuenta de Google con la que el responsable entra**, nunca un buzón compartido. Su correo no se
muestra en ninguna pantalla; el de Privacidad es otro y no da ningún rol.

**Quién cambió qué roles y permisos, y cuándo,** lo guarda el registro de actividad, con los permisos antes y
después y cómo se confirmó (RF-AU-12, [auditoria.md](auditoria.md)); lo ve quien tiene «Actividad» (RF-AU-18).
