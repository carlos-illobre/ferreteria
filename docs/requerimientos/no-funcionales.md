# RNF — Requisitos no funcionales

Marcas de tipo: ver [README](README.md).
Cada número es un **supuesto medido** (RNF-20): si la medición se aparta, se revisa la decisión que
depende de él.

## Producto
- **RNF-02** `[SI]` La interfaz debe estar **terminada y validada antes de entregarla al vendedor**;
  después, los cambios visibles se minimizan para no incomodarlo. No hay fecha objetivo: se prioriza
  acotar la funcionalidad.
- **RNF-03** `[SI]` Español rioplatense; moneda: pesos argentinos.
- **RNF-04** `[SI]` Dispositivos: una **laptop con Windows** y Chrome, con cámara; un **celular
  Android** con Chrome (modelo sin definir). Solo Chrome: no se prueba otro navegador.
- **RNF-05** `[SI]` En el MVP no hay integración con terceros del negocio (proveedores, Mercado
  Pago, bancos, ARCA, clientes): el sistema es de uso interno. ARCA, facturación electrónica y
  obligaciones fiscales quedan fuera.
- **RNF-06** `[SI]` **Todas** las funciones están disponibles en el celular y en la laptop. Excepción: el
  uso con el teclado (las flechas y los atajos) es solo de la laptop (RF-TE-01).
- **RNF-07** `[OK]` En el MVP **no se imprime nada**: no se supone que haya una impresora. Ninguna pantalla
  ofrece imprimir (ni comprobantes, ni pedidos, ni resúmenes, ni reportes). Excepción, cuando se construya:
  los recibos de sueldo, que se firman en papel (RF-RS-41).
- **RNF-08** `[SI]` **Deshacer solo donde tiene sentido:** las acciones que no se revierten con el mismo
  control (cancelar un pedido, bloquear un cliente, anular una venta, cobrar, sacar un renglón, dar de
  baja, guardar un conteo) se pueden **deshacer** durante unos segundos, desde el aviso que confirma la
  acción. Los cambios que se revierten con el mismo control (una cantidad, un porcentaje, un precio, una
  preferencia) no llevan Deshacer: llenarían la pantalla de avisos. `[OK]` No es obligatorio en el MVP;
  va porque no cuesta código en el servidor (ADR-0027).
- **RNF-09** `[OK]` Accesibilidad: alcanza con lo que tiene la interfaz aprobada (contraste, tamaños,
  reducir movimiento).

## Uso y volumen
- **RNF-10** `[OK]` Supuestos de un comercio chico (RNF-20). Uso a la vez: **1 laptop + 1 celular**. Abierto de **lunes a
  viernes, de 9 a 17**. Una venta cada 10 minutos (unas **50 por día**), **7 renglones** por venta. **20 proveedores**
  con lista; productos sin límite conocido (supuesto: hasta **50.000**, 20 listas del tamaño promedio de
  las muestras). **10 fotos** de documentos por día.

## Velocidad, datos y batería
- **RNF-11** `[OK]` Tiempos de respuesta (percentil 95, medidos en el dispositivo):
  | Acción | Objetivo |
  |---|---|
  | Resultado de la búsqueda de un producto mientras se escribe | < 0,1 s |
  | Abrir una pantalla | < 1 s con wifi; < 2 s con 4G |
  | Cobrar una venta, guardar un conteo y toda acción que guarda | < 1 s |
  | Abrir la aplicación ya instalada | < 1,5 s |
  | Leer la foto de un documento | < 15 s |
- **RNF-12** `[SI]` Primera carga (marco + pantalla de entrada): **< 100 KB gzip de JS** (ADR-0006).
- **RNF-13** `[OK]` Datos móviles: el plan puede ser **de quien usa el celular**, así que se cuidan. Lo normal es el wifi
  del local. Objetivo: **< 100 MB por mes** de la aplicación fuera
  del wifi.
- **RNF-14** `[OK]` Batería: la
  aplicación **no trabaja en segundo plano**: sin conexiones abiertas ni consultas periódicas cuando no
  está en pantalla, y apaga la cámara apenas deja de usarla. *Por qué:* cuesta poco cumplirlo y evita
  que la batería dependa del diseño.

## Disponibilidad y actualizaciones
- **RNF-15** `[SI]` Sin modo offline: si el servidor o internet se caen, se vende en papel y se carga
  después (RF-VE-05). Se tolera que **internet del local** esté caído **hasta una semana**. La ampliación
  [sin internet](sin-internet.md) lo reemplaza para las operaciones del mostrador, desde que se construye cada etapa.
- **RNF-16** `[OK]` Disponibilidad del **servidor** en la **ventana de servicio**, el horario del local
  con una hora de margen (lunes a viernes de **8 a 18**, hora de Argentina). Un solo servidor. Si se
  cae la máquina, **el responsable la restaura a mano** (con el script de instalación); no hay vigía
  que la recupere sola. Si se cae solo el proceso, el sistema operativo lo vuelve a arrancar (ADR-0032).
  **2 horas** por caída es una **referencia medida** (`downtime.restore`), no un tiempo garantizado. La
  disponibilidad del mes (`uptime.window`) se mide, sin un porcentaje fijo como objetivo. Los dos
  valores se miden (RNF-20) y se ajustan con el uso. Fuera de la ventana se hace el mantenimiento.
  `[OK]` El horario del local es un ajuste de Administración (RF-CF-04) y la ventana sigue a ese horario.
  `[OK]` **Excepción:** las copias de seguridad corren dentro del horario (unos segundos de lectura de la base, sin
  frenar las ventas), porque perder las ventas del día pesa más (ADR-0048 §6).
- **RNF-28** `[SI]` **Primero, eventos; temporizadores solo si no hay alternativa:** una tarea se
  dispara siempre por un evento (un pedido, un arranque, un aviso, una acción del usuario). Un
  temporizador (cron, systemd timers, `setInterval`, bucles con espera) se usa **solo si no existe**
  una alternativa orientada a eventos, y su ADR lo justifica mostrando por qué no existe.
- **RNF-17** `[OK]` Se despliega al aprobar un PR. En los dispositivos, la versión nueva se toma **al
  abrir la aplicación**, nunca a mitad de una venta. En el ambiente de pruebas actual, un despliegue
  corta el servicio unos segundos. `[SI]` **En producción, solo cuando el responsable aprueba la versión** (RNF-18). `[OK]` Se hace
  con el local cerrado, porque también corta unos segundos. Lo que esté abierto sigue: una pantalla toma la versión nueva al
  volver a abrirla, y una venta hecha en esos segundos queda en la computadora y sale sola (con «Seguir vendiendo sin
  internet»; sin eso, se reintenta). Sin corte, con dos instancias (ADR-0021), queda para cuando haga falta cambiar de versión con el
  local abierto.
- **RNF-18** `[SI]` `main` va al ambiente de **pruebas**; producción es otro ambiente y todavía no se
  instaló (Constitución 8.1). `[SI]` Cuando haya producción, en su máquina va también **preproducción**, una instalación
  aparte con las copias de producción y sin copias propias (RF-CF-21 a RF-CF-26, RNF-32, ADR-0057). `[SI]` **Por ahora
  producción va en el servidor de pruebas, como instalaciones del todo independientes** (RNF-34), con su propia dirección de
  DuckDNS; cuando haya un servidor pago, pasa ahí y se compra el dominio. `[SI]` **La aplicación no depende de Caddy,** que existe solo en el servidor de hoy: en otro se usa
  el servidor web que esa máquina recomiende, que da HTTPS; las cabeceras, los topes y la compresión son de la aplicación (ADR-0068). `[SI]` **Producción empieza vacía,** sin ningún dato de
  pruebas. `[OK]` Mientras no haya producción, **el local no vende con el sistema**. Si
  empezara a hacerlo antes, ese ambiente pasaría a ser producción en los hechos. `[SI]` **Una versión pasa a producción solo
  cuando el responsable la aprueba:** es la que ya corre en pruebas, la misma imagen, y antes de aprobarla ve en palabras qué trae y si
  cambia la base. Ni un merge, ni un reinicio, ni volver a instalar la cambian. Antes del cambio se copia la base; si la nueva no
  arranca, vuelve sola. Volver a la anterior es un comando, que avisa si se perderían datos (ADR-0041 §4 y §6). Al armar
  producción se deciden también, con el dueño: la protección de `main`, la
  verificación de la marca en Google, y cómo se automatiza armar un ambiente: un script que corre el agente de
  la máquina (instala, DuckDNS, ambiente y secretos de GitHub sin mostrarlos), con una llave de GitHub
  temporal (un día, solo ese repositorio, solo ambientes y secretos) o con el ambiente de GitHub creado a mano.
  El cliente de Google es siempre uno por ambiente y manual. Las pruebas automáticas usan siempre **datos inventados en una base aparte** y nunca
  tocan la del servidor.

## Resguardo de los datos
- **RNF-01** `[SI]` Los datos son muy valiosos y deben estar bien resguardados.
  - `[OK]` Una operación confirmada queda escrita en disco antes de responder (ADR-0021).
  - `[SI]` **Respaldos: solo los datos del negocio de la base**, fuera de Oracle, en el Google Drive del
    responsable, sin copias locales en el servidor: en el horario del local cada N horas más una al cierre, salteando
    las que no tienen cambios en los datos del negocio, con la frecuencia y la retención de Administración (al
    principio, cada 2 horas; 8 frecuentes, 7 diarias, 4 semanales, 12 mensuales y una anual por 10 años), probadas
    solas cada semana con la última y la más vieja (RF-CF-05 a RF-CF-15, RF-CF-18, RF-CF-20, ADR-0048). Pérdida
    máxima (RPO): lo hecho desde la última copia (2 horas dentro del horario con los valores iniciales, nunca más de
    8). Las fotos, las planillas y las capturas no van: se vuelven a sacar o a pedir.
  - `[OK]` Dentro del sistema: ventas, movimientos y precios para siempre.
  - Fotos de remitos y facturas (y las demás fotos de documentos que lee la IA): **solo hasta
    procesarlas**; confirmada o descartada la lectura, se borran (ADR-0026). No van a los respaldos. El navegador no las guarda
    en su caché: solo guarda las fotos de productos y los logos de clientes.
  - Un archivo guardado se borra solo cuando ya no lo usa nada: una foto de producto, un logo, una
    captura de Sugerencias y una foto de documento pueden ser el mismo archivo (ADR-0026 §6).
  - Planillas: **solo la última de cada proveedor** (la nueva reemplaza a la anterior) y las pendientes
    (RF-LP-18, ADR-0025).
  - Fotos de productos: guardadas para ocupar poco (ADR-0026).
  - `[OK]` En el MVP todo vive en la VPS de **Oracle Cloud**; las copias, en Google Drive (RF-CF-05). *Riesgo
    aceptado:* si se pierde su disco o la cuenta, se pierde lo hecho desde la última copia y los archivos (fotos,
    planillas, capturas).

## Acceso, privacidad y costos
- **RNF-19** `[OK]` Sesiones: en el celular, la huella **una vez por día** y la sesión dura 30 días
  (RF-US-09); en la laptop, la sesión queda abierta **hasta que se cierra Chrome**, como mucho 7 días
  (RF-US-05).
- **RNF-21** `[OK]` Las preferencias de Configuración se guardan **por usuario**, en el servidor (RF-CF-01).
- **RNF-22** `[OK]` Las fotos de remitos, facturas, hojas del cuaderno y comprobantes se pueden mandar
  al proveedor de IA, también con una cuenta gratis que las use para mejorar sus productos (ADR-0034 §7). Pueden llevar
  nombres y CUIT de clientes y proveedores: al elegir el modelo se advierte lo de la cuenta gratis, una sola vez, y Privacidad lo dice todo. De la lista de un proveedor va una parte, sin contactos, para aprender a leerla (ADR-0067 §8). Datos personales: solo clientes (nombre, CUIT, deuda) y correos de los usuarios,
  guardados en el servidor propio.
- **RNF-29** `[OK]` **Lo que queda en el navegador:** al «Salir», desde cualquiera de sus botones, se borran del navegador la venta en curso
  (con su cliente y su deuda) y la copia del catálogo del dispositivo (con costos y stock); la sesión siguiente
  la baja entera otra vez (ADR-0029 §4). Las otras pestañas salen en el momento, y ninguna vuelve a entrar con esa sesión aunque el servidor tarde en
  cerrarla o no haya conexión: se cierra apenas se puede. La página se carga de nuevo al salir y al entrar otra persona, también
  sin conexión, para que no siga nada escrito en la consola del navegador. Lo mismo cuando se quita la cuenta de la sesión (RF-US-31), cuando entra otra cuenta en el dispositivo y, con lo
  que la cuenta ya no puede ver, cuando pierde un permiso (RF-US-24). Las respuestas de la API no se guardan en la caché del navegador. Un
  enlace con `?p=` que no es una dirección propia de la aplicación abre el ingreso, nunca una página en blanco
  (ADR-0043 §9).
- **RNF-23** `[OK]` Gasto en IA: tope de **USD 10 por mes**, configurable en Administración, contado siempre al precio pago (es una estimación); al 80 % se
  avisa; al 100 % la foto no se lee y se carga a mano (RF-GE-08).
- **RNF-31** `[SI]` **Sin IA, todo sigue andando a mano.** Cada función que usa IA tiene un camino manual
  que se usa cuando la IA no está configurada (falta su clave o su permiso), no responde, falla o llegó al tope
  de gasto; la pantalla dice en palabras simples que se hace a mano y nada queda trabado. Una función nueva con
  IA no se aprueba sin su camino manual. Los de hoy:
  | Función con IA | Camino manual |
  |---|---|
  | Lectura de remitos, facturas, hojas del cuaderno y comprobantes | Cargar a mano con la foto a la vista (RF-GE-08 a RF-GE-11) |
  | Receta nueva de una planilla | Bajar la muestra anonimizada y pasársela a quien escriba la receta; la planilla queda pendiente y rigen los precios anteriores (RF-LP-02) |
- **RNF-24** `[OK]` Infraestructura del MVP: solo el servidor de Oracle Cloud y el subdominio gratuito
  de DuckDNS del responsable; `[SI]` las copias de seguridad, en su Google Drive (RF-CF-05). **En el MVP no se mandan alertas**: observabilidad y alertas (por correo
  al responsable) quedan para después del MVP. Si una decisión necesita un
  servicio pago o de otro proveedor (por ejemplo, para cumplir RNF-16 o RNF-01), **no hay tope de
  costo**, siempre que el ADR lo justifique.
  `[OK]` La VPS **ya existe** y se mantiene en la **capa gratuita**: Oracle Ampere A1 (ARM64), 2 OCPU,
  12 GB de memoria sin swap, unos 190 GB de disco, Ubuntu 24.04 LTS, región de Brasil, IP pública
  reservada. Es **compartida** con otra aplicación: cada una con su usuario, su motor de contenedores sin root (Ferrebress: Podman, ADR-0045) y un
  bloque propio en el Caddy compartido (ADR-0032). Ferrebress usa un subdominio de DuckDNS propio.
- **RNF-25** `[SI]` **Auditoría en el MVP:** toda acción que hace una persona en la aplicación queda registrada con
  quién, qué, cuándo, dónde y por qué (el permiso y el rol que la permitieron), por su propia ampliación
  ([plan de construcción](../plan/construccion.md#ampliación-auditoría)): requerimientos en
  [auditoria.md](auditoria.md) (RF-AU), diseño en ADR-0050. Ni lecturas ni lo que el sistema hace solo. Toma el antes y el después en el único punto de escritura
  (ADR-0023 §7). Los cinco casos en que la funcionalidad muestra quién hizo algo (precio a mano,
  Sugerencias, anomalías, movimientos de stock, apertura y cierre de caja) guardan además el usuario como **dato del
  negocio**.

## Portabilidad de la base
- **RNF-26** `[SI]` Todo lo que toca SQLite se escribe para que **pasar a PostgreSQL sea rápido y sin
  riesgos**. Las reglas (ADR-0022) se verifican con **chequeos estáticos** dentro de `pnpm check`
  (ESLint y un chequeo de migraciones). **No hay pruebas contra un PostgreSQL real**, ni en CI ni en
  otro lado: no deben frenar el desarrollo. Lo no portable vive en un solo módulo y está contado
  (`db.nonPortablePoints`).

## Recursos del servidor
- **RNF-27** `[SI]` El servidor usa **CPU, memoria y disco de forma óptima**: en la misma VPS ya corre
  otra aplicación y van a correr más. Metas (supuestos medidos, RNF-20): en reposo, el proceso de
  Ferrebress no consume CPU (nada corre sin pedidos) y ocupa ≤ 80 MB de memoria; con la carga normal,
  ≤ 120 MB y menos de 2 ms de CPU por pedido en promedio; lo que el motor de contenedores agrega por
  aplicación, ≤ 20 MB; la imagen, ≤ 250 MB y como mucho dos guardadas; la base crece ≤ 10 MB por mes.
  Las imágenes subidas que ninguna fila usa se borran al día siguiente (ADR-0026 §7).
- **RNF-33** `[OK]` **Un reloj del servidor mal puesto no rompe nada:**
  - **No borra antes de tiempo.** Lo que se borra por su edad (la actividad, los errores revisados, las copias anuales,
    las fotos sin confirmar, las imágenes sin usar y las respuestas guardadas para los reintentos) espera a que el reloj
    pase sin saltos el tiempo que se guarda, hasta 30 días (`clockKnownDays`, `app/sureNow.ts`). Un salto es que el reloj
    no coincida con el tiempo que pasó de verdad, medido por la máquina; apagada hasta un día no cuenta. Vale igual
    aunque nadie use la aplicación. Un salto de un día o más queda en Anomalías, una vez, como un error inesperado del
    servidor (RF-AN-05), para corregirlo mucho antes.
    *Límites conocidos:* con el reloj adelantado más de 30 días seguidos sin que nadie lo corrija, lo que se guarda años
    se borra antes; y con la máquina apagada menos de un día, un adelanto menor a un día no se nota.
  - **No alarga las sesiones** ni los desbloqueos del celular cuando el reloj vuelve: los de entonces terminan para siempre
    la primera vez que se ven (`clockToleranceMinutes`).
  - **No cierra la caja de hoy ni abre la de otro día:** después de un salto, las cajas no se mueven solas (RF-VE-13) hasta que el reloj pasa un
    día sin otro (`app/isClockTrusted.ts`). Una base nueva o restaurada no espera.
  - **No frena ni repite las copias** (ADR-0048 §6), y nunca saca la más reciente.
- **RNF-34** `[SI]` **Varias instalaciones en un servidor no se tocan** (ADR-0032 §12): cada una con su nombre, su usuario, su carpeta,
  su base, sus claves, su contenedor, sus copias y su dirección; comparten la máquina y su servidor web (hoy, Caddy). Instalar, actualizar, reiniciar,
  volver atrás o sacar una no cambia nada de otra. `[OK]` Producción tiene prioridad: pesa más en el procesador, es la última que se
  corta si falta memoria y su disco está reservado. Antes de instalar se comprueba que haya lugar para todas.
- **RNF-35** `[OK]` **La dirección se puede cambiar** (ADR-0032 §13) sin perder nada sin mandar: un tiempo andan las dos y después la
  vieja dice cuál es la nueva. Cada persona entra otra vez y registra su huella.
- **RNF-32** `[SI]` **Preproducción no molesta a producción en la máquina compartida** (ADR-0057 §3): su usuario y su
  contenedor, con los mismos topes de memoria y CPU que producción y una sola instancia; nada residente fuera del
  contenedor ni nada que corra por reloj; una sola base de antes guardada; antes de restaurar comprueba que quede el
  espacio libre mínimo de las copias (ADR-0048 §8), porque el disco es el mismo que usan las copias de producción. En
  reposo no usa CPU (RNF-27).
- **RNF-30** `[OK]` **Entradas acotadas:** nada que mande un cliente puede trabar el servidor, llenarle la
  memoria ni guardar datos sin tope (ADR-0043 §5).
  - Planillas: una .xlsx se descomprime primero para medirla; no puede pasar de **50 MB** descomprimida ni de
    **100 veces** su tamaño. Se lee aparte del servidor, con **256 MB** de memoria, **30 s** y como mucho
    **100.000 filas** por hoja, de a una por vez. La que no se puede leer así se rechaza y no queda guardada;
    una pendiente que deja de poder leerse se descarta sola al arrancar y su anomalía se cierra.
  - Cuerpos de los pedidos: todo texto tiene largo máximo, todo número un mínimo y un máximo finitos y toda
    lista un máximo de elementos.
  - Lo que puede guardar cualquiera que entra, sin un permiso, tiene un tope por cuenta y hora: **120** cambios de las
    preferencias y **120** de los atajos, **20** sugerencias, **60** comentarios (y **120** ediciones), **40** capturas (y **100** por día), y **20** huellas puestas o
    registradas cada **10 minutos**.
    Pasado el tope no se guarda (429), y quien insiste queda en Anomalías.

## RNF-20 — Supuestos medidos

`[SI]` Cada número de arriba es un **supuesto**: la aplicación lo **mide desde el MVP** (cómo, en
ADR-0024) para volver a ajustar la arquitectura cuando cambie. La **pantalla de indicadores** que los
muestra está fuera del MVP; el MVP solo los guarda.

Origen de la medición: **derivada** = sale de los datos que el sistema ya guarda (no cuesta nada);
**servidor** = la toma el servidor; **dispositivo** = la toma el navegador y viaja dentro del pedido
siguiente (sin pedidos extra).

| Indicador (nombre en el código) | Supuesto | Cómo se mide | Revisar si | Decisión afectada |
|---|---|---|---|---|
| `devices.concurrent` | 2 (1 laptop + 1 celular) | Servidor: máximo de sesiones con actividad en una misma ventana de 5 min | > 10 | ADR-0021 |
| `sales.perDay` | 50 | Derivada | Promedio del mes > 500 | ADR-0021; ADR-0039 |
| `sales.linesPerSale` | 7 | Derivada | Promedio del mes > 30 | ADR-0028 |
| `suppliers.withList` | 20 | Derivada | > 40 | ADR-0029; ADR-0025 |
| `products.total` | ≤ 50.000 | Derivada | > 100.000 | ADR-0021; ADR-0029 |
| `catalog.bytes` | ≤ 3 MB comprimido | Servidor, en cada importación | > 5 MB | ADR-0029 |
| `photos.perDay` | 10 | Derivada (registro de cada lectura, ADR-0024) | Promedio del mes > 50 | ADR-0026; ADR-0034 |
| `activity.byHour` | Lunes a viernes, 9 a 17 | Derivada (ventas) y servidor (pedidos por hora) | > 5 % de la actividad fuera de horario | ADR-0032 |
| `time.search` | < 0,1 s | Dispositivo | p95 por encima 3 días hábiles seguidos | ADR-0006; ADR-0029 |
| `time.screenOpen` | < 1 s wifi; < 2 s 4G | Dispositivo, con el tipo de conexión | Igual | ADR-0006; ADR-0028 |
| `time.save` | < 1 s | Dispositivo | Igual | ADR-0028; ADR-0021 |
| `time.appStart` | < 1,5 s | Dispositivo | Igual | ADR-0006; ADR-0036 |
| `time.photoRead` | < 15 s | Servidor | Igual | ADR-0034 |
| `time.server` | p95 < 0,2 s por ruta | Servidor | Igual | ADR-0019; ADR-0021; ADR-0022 |
| `bpmn.checkMs` | < 50 ms por diagrama de 512 KB | Servidor, en cada guardado de un diagrama | > 200 ms | ADR-0051 |
| `js.firstLoad` | < 100 KB gzip | Build (`pnpm size`, ya existe) | Lo supera (falla el PR) | ADR-0006 |
| `js.bpmnEditor` | < 40 KB gzip (editor de diagramas, aparte de la primera carga) | Build (`pnpm size`) | Lo supera (falla el PR) | ADR-0051 |
| `data.cellularPerMonth` | < 100 MB por celular | Servidor: bytes de cada sesión, separados por tipo de conexión que informa el dispositivo | > 100 MB | ADR-0028; ADR-0029; ADR-0026 |
| `battery.proxies` | Sin supuesto numérico | Dispositivo: minutos en pantalla, con cámara encendida y con conexión en tiempo real | Cámara > 60 min/día, o queja del empleado | ADR-0030; ADR-0035 |
| `uptime.window` | Sin objetivo fijo: se mide en la ventana de servicio | Dispositivo: desde que el servidor dejó de responder hasta que volvió; servidor: arranques sin apagado previo (ADR-0024) | Cae dos meses seguidos | ADR-0032; ADR-0021 |
| `downtime.restore` | Referencia: 2 h por caída (restauración a mano) | Duración de cada caída, medida como `uptime.window` | Una caída > 2 h, o la mediana > 15 min | ADR-0032; ADR-0021 |
| `db.nonPortablePoints` | ≤ 10 | CI: funciones del único módulo no portable (ADR-0022) | > 10 | ADR-0021; ADR-0022 |
| `storage.used` | Dentro del disco de la VPS | Servidor, en el primer pedido de cada día | > 70 % | ADR-0026; ADR-0037; ADR-0045 |
| `ai.spendMonth` | ≤ USD 10 | Derivada (costo de cada lectura) | > 80 % | ADR-0034 |
| `ai.correctedShare` | Sin supuesto | Derivada (lecturas corregidas por el empleado) | > 30 % | ADR-0034 |
| `server.rssIdle` | ≤ 80 MB | Servidor: memoria del proceso al vaciar las métricas de una hora sin pedidos (ADR-0024) | > 100 MB | ADR-0019; ADR-0045 |
| `server.rssBusy` | ≤ 120 MB | Servidor: máximo de memoria del proceso en cada hora con pedidos | > 150 MB | ADR-0019; ADR-0045 |
| `server.cpuPerRequest` | < 2 ms | Servidor: CPU del proceso en la hora ÷ pedidos de la hora | > 5 ms | ADR-0019 |
| `server.cpuIdle` | 0 | Servidor: CPU del proceso en las horas sin pedidos | > 1 s por hora | ADR-0019 |
| `host.engineOverhead` | ≤ 20 MB | A mano, con el comando de `deploy/<proveedor>/README.md`, al instalar y al cambiar el motor de contenedores | > 50 MB | ADR-0045 |
| `image.bytes` | ≤ 250 MB | CI, al construir la imagen | > 300 MB | ADR-0041; ADR-0019; ADR-0045 |
| `db.growthPerMonth` | ≤ 10 MB | Servidor: tamaño de la base en el primer pedido de cada día | > 30 MB | ADR-0021; ADR-0026 |
| `audit.bytesPerMonth` | ≤ 3 MB (dentro de `db.growthPerMonth`) | Derivada: la suma del mes de `audit.bytes`, lo que ocupa cada entrada del registro de actividad | > 5 MB | ADR-0050 |
