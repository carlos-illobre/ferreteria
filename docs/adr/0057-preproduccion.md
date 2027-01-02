# ADR-0057 — Preproducción: una instalación aparte en la máquina de producción, con copias de producción y sin copias propias

- **Estado:** Aceptado (diseño)
- **Fecha:** 2026-12-23
- **Requerimientos relacionados:** RF-CF-11, RF-CF-14, RF-CF-21 a RF-CF-26, CU-23; RNF-01, RNF-16, RNF-17, RNF-18,
  RNF-27, RNF-28, RNF-32; ADR-0021, ADR-0026, ADR-0031, ADR-0032, ADR-0041, ADR-0043, ADR-0045, ADR-0048, ADR-0049

## Contexto
- **Lo que pide el responsable:** un ambiente de **preproducción** para probar con los datos de producción sin
  mezclarlos con los de pruebas, y para probar una versión nueva contra los datos reales antes de que llegue a
  producción. Vive **en el servidor de producción, como una instalación aparte**: su carpeta, sus datos, su usuario
  de Linux, su dirección, su nombre (`APP_NAME`) y su `env`. Entran solo las cuentas que autoriza el responsable, como
  en producción. **No hace copias propias** en Drive: sus datos se descartan. Las copias de producción se restauran
  ahí, y solo ahí; en el servidor de pruebas una copia de producción se sigue rechazando siempre.
- **La máquina es compartida** (ADR-0032): cada aplicación con su usuario, su Podman sin root (ADR-0045), su socket y su
  sitio en el Caddy compartido (ADR-0043 §3; con otro servidor web, ADR-0068 §7). Sin swap: los topes de memoria de cada contenedor son los que la cuidan.
  `APP_MEMORY` es 768 MB y `APP_CPUS` 1 por contenedor; la meta de RNF-27 es ≤ 120 MB con carga normal.
- **Cómo llega una versión hoy** (ADR-0032 §4–5, ADR-0041 §6): cada merge a `main` que cambia la imagen la publica
  firmada por `deploy.yml` en `main`, y el servidor de pruebas la toma sola por el aviso de ntfy. `switch.sh <commit>`
  pone por SSH cualquier commit de `main` firmado. Cómo pasa una versión a producción todavía no está decidido (RNF-18:
  «un paso del dueño»).
- **Las copias** (ADR-0048): un proyecto de Google Cloud por aplicación y ambiente, con `drive.file` (capa 1): el
  cliente de un ambiente no ve lo de otro. El nombre de cada copia dice aplicación y ambiente (capa 4) y
  `backup-restore.sh` rechaza otra aplicación u otro ambiente (C14, `BACKUP_ENVIRONMENT`, `--ambiente
  produccion|pruebas`). La copia lleva solo la base: sin fotos, sin sesiones ni llaves de acceso, sin secretos.
- **Los secretos** (ADR-0049): lo que decide quién entra (`OWNER_EMAIL`, el cliente de Google del ingreso) va en `env`;
  las demás claves (GitHub, IA, Drive) en `data/secrets/` de cada instalación, fuera de la base: no viajan en una
  copia.
- **La pantalla hoy no marca el ambiente:** ninguna pantalla aprobada dice si es pruebas o producción.
- **Decisiones del responsable sobre este diseño:** los requerimientos son `[SI]`; preproducción muestra la franja
  «Preproducción» en todas las pantallas; la versión llega a mano; la copia la baja producción con `bajar`;
  `--instalacion` es obligatorio al restaurar en toda instalación; entra la lista de correos que llega con la copia; sin
  claves de afuera salvo que una prueba las necesite y vaciar los datos después de cada prueba son pasos de la guía;
  por ahora producción va en la misma máquina que pruebas, como otra instalación (ADR-0032 §12). La Constitución 8.1 («`main` es el único
  ambiente») se ajusta, con la aprobación explícita del responsable, cuando exista producción.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Dónde vive | **Una instalación aparte en la máquina de producción** (decisión del responsable) | Los datos reales no salen de la máquina donde ya están; la copia pasa de una instalación a la otra sin cruzar internet; mismo motor, mismo Caddy y mismo sistema que producción | Comparte memoria, CPU y disco con producción (§3) |
| | En el servidor de pruebas (opción del responsable, descartada por él) | Una máquina que ya se usa para probar | Mezcla datos reales con los de pruebas, que es lo que el pedido quiere evitar; pruebas toma cada merge solo y está pensado para datos inventados (RNF-18); haría falta aflojar la regla que rechaza ahí toda copia de producción, y con ella la defensa contra restaurar por error una copia real en pruebas |
| | Otra VPS | Aislada de producción | Otra máquina que pagar, mantener y asegurar; la copia real viaja por internet |
| | Otra base dentro de la instalación de producción (mismo usuario y contenedor) | Nada nuevo que instalar | Un error de la versión en prueba alcanza la base de producción; mismos secretos; no se puede probar una versión distinta |
| | Un segundo contenedor del usuario de producción, con otra base | Comparte la imagen bajada | Mismo usuario y mismo `env`: una intrusión en la prueba lee los secretos y los datos de producción |
| Cómo se distingue la instalación en `deploy/` | **Un archivo del clon, fuera de git, que dice el ambiente; en preproducción el nombre es `<APP_NAME>-preproduccion`** | Cada script del clon sabe solo a qué instalación habla; `app.conf` sigue siendo uno para todos | Un segundo clon en la máquina |
| | Una opción `--ambiente` en cada script | Un solo clon | Olvidarla corre la orden contra producción, también una restauración |
| | Editar `APP_NAME` en el `app.conf` del clon | Nada nuevo | Un cambio local en un archivo de git: choca en cada `git pull` |
| Cómo llega una versión | **El responsable pone por SSH el commit que quiere probar** (`switch.sh <commit>`), sin despliegue automático | Cada versión que toca datos reales llega a propósito; ningún tema de ntfy ni secreto de GitHub más; nada residente | Un paso a mano por versión |
| | Sigue `main` sola, como pruebas (otro ambiente de GitHub con su tema de ntfy) | Sin pasos a mano | Cada merge corre sus migraciones sobre datos reales sin que nadie lo decida; otro secreto en GitHub; otra conexión siempre abierta |
| Cliente de Google | **El suyo, en su propio proyecto de Google Cloud, sin la API de Drive** (RNF-18: uno por ambiente) | Si la versión en prueba filtra su secreto, no es el de producción; Google mismo rechaza Drive: no puede ver ni borrar las copias de producción (capa 1) | Un proyecto más que el responsable arma a mano |
| | El de producción, con la dirección de preproducción sumada | Un paso menos | El secreto del ingreso de producción en una versión menos probada; con `drive.file` del mismo proyecto, un token de preproducción vería y podría borrar las copias de producción |
| Cómo llega la copia | **La baja la instalación de producción de la misma máquina** (`bajar`) y la restaura la de preproducción (`desde-archivo`) | No pasa por la computadora del responsable; producción comprueba la suma de control al bajarla; preproducción no tiene acceso a Drive | Una orden nueva en producción que deja datos reales en un archivo de la máquina (solo root, solo por SSH) |
| | El responsable la baja de Drive a mano y la sube con `scp` | Ya existe (`desde-archivo`) | Datos reales en su computadora y por la red; más pasos |

## Decisión
1. **Tres ambientes:** `pruebas` (datos inventados, toma cada merge solo), `produccion` (datos reales, copias en
   Drive) y `preproduccion` (copias de producción, sin copias propias). Un ambiente es una instalación; una instalación
   nunca cambia de ambiente (la regla de C14 sigue). Un `BACKUP_ENVIRONMENT` que falta, está vacío o no es exactamente
   uno de los tres es un ambiente **desconocido**: la aplicación arranca (una instalación anterior sigue andando),
   deja un error en el registro y no se comporta como ninguno: sin copias, sin restaurar y sin tocar GitHub al
   arrancar. `GET /api/login/installation`, sin sesión, dice solo `usual` (producción o pruebas), `preproduction` o
   `unknown`: ni la dirección, ni la versión, ni el valor cargado.

   **Pruebas y preproducción no son lo mismo ni se reemplazan:** pruebas sigue `main` sola, con datos inventados, y es donde se mira
   cada cambio; preproducción recibe a mano la versión que se quiere probar con una copia de los datos reales. Las tres
   pueden estar en la misma máquina, cada una con su clon y su nombre: `<app>`, `<app>-produccion` y
   `<app>-preproduccion` (ADR-0032 §12).

2. **La instalación de preproducción, aparte en la máquina de producción:**
   - **Un segundo clon** del repositorio (`<clon de preproducción>`) en la máquina. El instalador, con `--ambiente
     preproduccion`, deja en ese clon el archivo `deploy/ambiente` (fuera de git, de root, 644) con
     `preproduccion`; `app-user.sh` lo lee después de `app.conf`. Con él, `APP_NAME` pasa a ser
     `<APP_NAME>-preproduccion` para todo lo que sale de ese nombre (usuario, carpeta, contenedor, servicios, socket y su
     grupo, sitio de Caddy, `/usr/local/lib/<nombre>-deploy/`) y `BACKUP_APP` sigue siendo el `APP_NAME` de `app.conf`,
     porque es el nombre de las copias de producción que restaura. Producción usa el mismo archivo con `produccion`. Un clon cuyo archivo dice otro ambiente que
     `--ambiente` frena antes de cambiar nada. Sin el archivo, el clon es el de pruebas (o una producción instalada antes con el nombre solo).
   - **El instalador nunca actúa sobre una instalación que ya está sin que el comando la nombre:** si la instalación
     existe, frena sin `--ambiente` (un clon de preproducción lo dice solo), con otro ambiente o con otro `--domain`
     que el de su sitio de Caddy, antes de tocar usuarios, unidades, Caddy, firewall, imagen o base. Así un clon de
     preproducción que perdió su archivo nunca cae sobre producción. Un clon instala una sola instalación: la carpeta
     de root de cada una anota qué clon la instaló, y el clon de producción no puede pasar a preproducción. Con una
     versión instalada, `--commit` de otra frena y manda a `switch.sh`, que copia la base y vuelve atrás.
   - Su **dirección propia** (`<subdominio de preproducción>`), con las mismas cabeceras de seguridad y el mismo
     `site.caddy`.
   - **Su `env`**, completado por el instalador como cualquier otro: su cliente de Google (punto 6), `OWNER_EMAIL` (el
     mismo responsable) y `CONTACT_EMAIL`. Sin `GITHUB_ISSUES_TOKEN`. `BACKUP_APP` y `BACKUP_ENVIRONMENT=preproduccion`
     no van en `env`: el instalador los escribe en el Quadlet, que manda sobre `env`, así editar `env` nunca cambia el
     ambiente.
   - Cada script del clon dice primero a qué instalación habla («Instalación: `<nombre>` (`<ambiente>`)»), y las órdenes
     que cambian la base o la versión piden el nombre de la instalación (`--instalacion <nombre>`) y frenan si no
     coincide (RF-CF-24): `<copia>` y `desde-archivo` de `backup-restore.sh`, `switch.sh <commit>`, `data-copy.sh
     import` y las sentencias de `sql.sh` que escriben. Así una orden pensada para preproducción, corrida por error
     desde el clon de producción, no pisa la base ni la versión de producción. El despliegue automático de `main`
     (`switch.sh` sin argumentos, el de pruebas) no lo pide.

3. **Aislamiento en la máquina compartida:**
   - **Usuario y contenedor propios:** sin contraseña ni SSH, carpeta 700, `data/` 700 y archivos 600, `env` 600,
     Podman sin root, sin puertos (ADR-0032 §2–3, ADR-0045). El usuario de preproducción no puede leer la carpeta de
     producción ni al revés; la copia la pasa root (punto 5).
   - **Memoria y CPU:** los mismos topes de `app.conf` (`APP_MEMORY`, `APP_CPUS`), así la versión se prueba como va a
     correr. **Una sola instancia**, aunque producción tenga dos (ADR-0021): preproducción puede cortarse unos segundos
     al cambiar de versión. Con la máquina sin swap, el tope de memoria hace que un error de la versión en prueba mate
     su contenedor, nunca el de producción. Restaurar y migrar usan CPU unos segundos: la guía pide hacerlo fuera del
     horario del local.
   - **Nada residente fuera del contenedor:** sin el aviso de ntfy ni su conexión (punto 4); nada corre por reloj
     (RNF-28): en preproducción no se arma el temporizador de las copias (punto 5).
   - **Disco:** comparte el disco con producción, y la copia de producción mira el espacio libre antes de armarse
     (ADR-0048 §8). Por eso preproducción guarda **una sola base de antes** (`<base>.before-<fecha>`): al restaurar bien,
     borra la anterior; `switch.sh` guarda sus últimas 5 copias, como siempre. **Antes de restaurar** comprueba que,
     con la copia descomprimida y la base de antes, el disco siga con al menos el espacio libre mínimo de las copias
     (el ajuste de ADR-0048 §8 de su base, nunca menos que su mínimo de seguridad); si no, no toca nada y lo dice.
     Las fotos no ocupan: la copia no las trae (ADR-0048 §4).

4. **Cómo llega una versión:** preproducción **no sigue `main` sola**. No tiene tema de ntfy, ni el servicio que lo
   escucha, ni el despliegue al arrancar la máquina, ni un ambiente de GitHub: `deploy.yml` no cambia.
   - La primera instalación pide `--commit`; volver a correr el instalador sin `--commit` deja la versión que corre
     (no salta a `:main`).
   - El responsable pone la versión que quiere probar con
     `sudo <clon de preproducción>/deploy/switch.sh --instalacion <app>-preproduccion <commit>`: la
     imagen de ese commit, publicada y firmada por `deploy.yml` en `main` (ADR-0041 §6). Nunca una rama: `switch.sh`
     solo acepta esa firma. Sin commit, `switch.sh` frena en preproducción. `build-here.sh` (ADR-0032 §11), que construye
     en el servidor una imagen sin firma, también frena.
   - Al arrancar, la versión corre sus migraciones sobre la copia de producción: es la prueba de que una migración
     anda con los datos reales. Si no arranca, `switch.sh` vuelve a la versión anterior con su copia de la base, como
     siempre.
   - Probada, la misma versión pasa a producción por el paso del dueño que se decida al armar producción (RNF-18).

5. **Las copias en preproducción** (sigue a ADR-0048 y a C14):
   - **Sin copias propias:** con `BACKUP_ENVIRONMENT=preproduccion` no se conecta Drive (la ruta lo rechaza), no se
     arma el temporizador, no hay copias, pruebas de restauración ni retención, y no se abren las anomalías de las copias
     (cambios sin copiar, copia que falta). Las que producción tenía abiertas viajan en la copia: al restaurar
     acá se sacan de la base restaurada, antes de arrancar con ella; las revisadas quedan. «Copias de seguridad» dice
     «Este ambiente no hace copias: sus datos se descartan.», sin botones (tarjeta Y3). Una clave de Drive que haya quedado (el `env` dijo otro ambiente un tiempo)
     se borra al arrancar, y «Desconectar» la borra también con un ambiente desconocido. Solo se borra el archivo:
     devolvérsela a Google podría cortar las copias de producción, si es el mismo permiso.
   - **Restaura solo copias de producción:** el nombre que acepta es `<BACKUP_APP>-produccion-…`. Pruebas sigue
     aceptando solo `pruebas` y producción solo `produccion`: una copia de producción en pruebas se rechaza siempre.
   - **Traer la copia** (dos pasos, por SSH):
     1. Producción la baja y la comprueba: `sudo <clon>/deploy/backup-restore.sh bajar <copia> <carpeta>`. La
        aplicación de producción la baja de Drive, comprueba su suma de control contra el `.json` y deja el `.db.gz` y
        el `.json` en su `data/`; root los copia a `<carpeta>` (una carpeta del administrador, que existe, no es un
        enlace y es de root, 700), con 600, y los borra de `data/`. La orden es genérica: sirve en cualquier
        instalación con copias. En el `.json` que deja suma `accessNow`: las cuentas sacadas y los roles y permisos de
        producción en ese momento, con ids y nombres de perfil, nunca correos (el de Drive no cambia).
     2. Preproducción la prueba o la restaura: `probar-archivo <carpeta>/<copia>` (el simulacro, aparte) o
        `--instalacion <nombre> desde-archivo <carpeta>/<copia>`, con las comprobaciones de siempre (nombre, suma de
        control, sana, filas, migraciones; una copia más nueva que la versión se rechaza). En preproducción `lista`,
        `probar <copia>` y `<copia>` no tienen Drive: dicen que se use `bajar` en producción.
        Aplica `accessNow` como una restauración de producción aplica su base en uso (ADR-0048 §12): las cuentas
        sacadas quedan sacadas y sin roles, y los cambios de roles y permisos que lista son los de producción, nunca la
        diferencia con la prueba anterior. Una copia sin `accessNow` se rechaza. Lo que cambie en producción después
        de `bajar` no llega: la terminal dice hasta cuándo vale.
     3. La guía termina con `rm` de los dos archivos de `<carpeta>`.
   - Después de restaurar rige lo de siempre (ADR-0048 §4 y §12): las tablas técnicas empiezan vacías, todos vuelven a
     entrar y a registrar el celular, las filas cuyo archivo no está quedan sin él, y queda el aviso «Se restauró la
     copia…». La guía pide también, como en producción, volver a borrar a quienes pidieron la supresión de sus datos
     después de la fecha de la copia.
   - **Al terminar cada prueba**, la guía pide vaciar los datos de preproducción (con los pasos de la guía, sin una orden
     nueva): un dato real no queda ahí más de lo necesario.

6. **Quién entra y los secretos:**
   - **La lista de correos autorizados es la de la base:** la que llega con la copia de producción, que autorizó el
     responsable, y el ancla `OWNER_EMAIL` de su `env` (ADR-0047 §9). Como en producción.
   - **Su propio cliente de Google,** en su propio proyecto de Google Cloud, publicado, con la vuelta del ingreso de
     `<subdominio de preproducción>` y **sin la API de Drive ni `drive.file`** (RNF-18: uno por ambiente). No comparte
     el secreto del ingreso de producción.
   - **Sin claves que hablen afuera:** el token de GitHub, las claves de IA y el acceso a Drive viven en `data/secrets/`
     de cada instalación y no viajan en la copia (ADR-0049): preproducción empieza sin ellas. La guía no las carga salvo
     que una prueba las necesite. Al arrancar no se lee ni se escribe ningún pedido de GitHub (los que trae la copia son
     de producción), aunque haya un token. Sin las claves, lo que las usa dice que no pudo y todo sigue a mano (RNF-31).

7. **El riesgo de datos reales en una versión menos probada:**
   - Es un commit de `main`: pasó la revisión del responsable, la de CI y la firma; lo que le falta es el uso en
     producción. Puede traer un error que muestre o cambie datos que no debía.
   - **Lo que lo acota:** solo entran las cuentas autorizadas, con los mismos permisos y cabeceras; nada sale de la
     máquina (punto 6); sus cambios nunca vuelven a producción (no hay copia de preproducción); su base se descarta y se
     vuelve a traer; un error que la rompe se arregla restaurando otra copia.
   - **Lo que no acota:** quien entra ve datos reales en otra dirección, y una persona puede confundirse de dirección y
     cargar una venta en preproducción. Por eso **todas sus pantallas muestran la franja «Preproducción»**, en la
     computadora y en el celular (tarjeta Y3, con su diseño y sus capturas). El servidor dice el ambiente y el
     dispositivo recuerda el último: sin conexión abre con su franja, y uno que nunca lo supo no deja trabajar hasta
     saberlo. Se ve también sin sesión (ingreso, Privacidad): el servidor dice sin sesión solo qué ambiente es
     (`GET /api/login/installation`). Ninguna capa la tapa (fichas, panel lateral, «Se cerró la sesión»). La pestaña, su ícono y la aplicación
     instalada se llaman «Preproducción» (la misma imagen: lo decide la página con lo que dice el servidor), y un
     servidor que no sabe su ambiente muestra su propia franja.

## Justificación
- **Seguridad y resguardo (1):** los datos reales no salen de la máquina ni se mezclan con los de pruebas; usuario,
  contenedor, secretos y cliente de Google propios; preproducción no puede ver ni borrar las copias de producción
  (Google lo rechaza: su proyecto no tiene Drive); ninguna versión llega a los datos reales sin que el responsable la
  elija, y solo con la firma de `main`; nombrar la instalación evita restaurar en la equivocada; producción sigue
  teniendo su espacio libre.
- **Batería y datos (2):** nada cambia en los dispositivos.
- **Velocidad (3):** producción no comparte proceso ni base con preproducción; sus topes la cuidan.
- **Agentes (4):** `deploy/` sigue siendo uno, con un archivo que dice el ambiente; las copias, una regla más en el
  mismo módulo (qué ambiente restaura cada uno).
- **Disco, memoria, CPU (5–7):** una base de antes, una instancia, sin procesos residentes fuera del contenedor; en
  reposo, preproducción no usa CPU (RNF-27).
- **KISS y costo:** sin otra máquina ni otro ambiente de GitHub; la misma imagen que producción.

## Lo que se pierde
- **Comparte la máquina con producción:** un pico de preproducción (restaurar, migrar) usa CPU y disco de la misma
  máquina; el tope de cada contenedor lo limita, no lo anula.
- **Un segundo clon, un segundo usuario, otro subdominio y otro proyecto de Google Cloud**, armados una vez a mano.
- **Un paso a mano por versión** (`switch.sh <commit>`) y dos por copia (`bajar` y `desde-archivo`).
- **Datos reales en una segunda dirección:** más superficie para una cuenta autorizada o una sesión robada.
- **Sin las claves de afuera,** lo que usa IA o GitHub no se prueba en preproducción con datos reales.
- **Preproducción no tiene fotos** (la copia no las trae): los productos y clientes se ven sin foto.
- **Una sola base de antes:** volver dos restauraciones atrás pide traer la copia otra vez.
- **Un dato suprimido en producción** sigue en preproducción hasta que se vacía al terminar la prueba o se restaura
  otra copia, salvo que se borre a mano.
- **`bajar`** deja por un rato datos reales en un archivo de root fuera de la instalación, hasta el `rm` de la guía.
- **Riesgo aceptado por el responsable (auditoría S7, DEP-16): los valores de una orden se ven en la lista de
  procesos.** Los correos y demás valores que se pasan a `sql.sh` y el `--email` del instalador van en la línea de
  comandos, así que mientras la orden corre cualquier usuario de la máquina los ve con `ps`, porque `/proc` no se monta
  con `hidepid`. Quién: un proceso de otro usuario de la máquina que corra fuera de su contenedor (por ejemplo, del
  usuario de preproducción mirando una orden de producción). Una versión comprometida no los ve: el contenedor tiene
  su propio espacio de procesos. Por qué no se arregla: los escribe el administrador como argumentos, y `sudo` y la
  terminal que los recibe ya los muestran, así que pasarlos al contenedor por la entrada estándar no los esconde.
  Esconderlos pide que cada orden pregunte sus valores en la terminal, o montar `/proc` con `hidepid`, que es de toda
  la máquina y cambia a las otras aplicaciones.

## Se revisa si
- La memoria de la máquina pasa el 70 % o `storage.used` pasa el 70 % (ADR-0032), o `time.server` de producción sube
  mientras se restaura o se prueba en preproducción.
- Se decide cómo pasa una versión a producción (RNF-18): si ese paso también puede poner la versión en preproducción.
- Producción pasa a una máquina propia.
