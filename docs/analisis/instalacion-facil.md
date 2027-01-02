# Instalación fácil para la versión 1.0.0: análisis y diseño

Para instalar producción y, después, otras ferreterías: cada una con su servidor, dominio, base, Drive, correo y claves, sin
compartir nada. Lo decidido y construido está en los ADR y la guía que se nombran; **lo demás es propuesta**. Páginas de afuera
consultadas el 2 de enero de 2027 (§9). Los tiempos son estimaciones, no mediciones.

## 0. Resumen

- **Hoy:** unos 35 pasos a mano, de 4 a 6 horas de una persona que sepa de terminal. **Propuesto:** lo de afuera (servidor,
  dominio, Google) en alrededor de una hora, un comando de unos 10 minutos y una guía dentro de la aplicación.
- **Cuatro cosas frenaban una instalación en un servidor nuevo.** Tres están resueltas (ADR-0032 §12, ADR-0041 §6): el instalador pone Caddy
  si falta; producción ya no sigue a `main`; pruebas y producción entran en la misma máquina. Queda una: **la imagen es solo
  ARM64**, y en un servidor común (x86) no arranca.
- **Vigilancia (en suspenso, §8):** un servicio gratuito de afuera pregunta cada 5 minutos y avisa al celular. En el servidor no corre nada por
  reloj (RNF-28): la pregunta es el evento.

### Decisiones del responsable

| | Decisión | Dónde está |
|---|---|---|
| Servidor | Por ahora, el de pruebas: dos instalaciones del todo independientes. Uno propio cuando haya fondos | RNF-34, ADR-0032 §12 |
| Dirección | Un nombre de DuckDNS solo para producción; el dominio se compra con el servidor propio | RNF-35, ADR-0032 §13, [guía](../../deploy/oracle/README.md#cambiar-la-dirección) |
| Datos | **Producción empieza vacía** | RNF-18, §5 |
| Versiones | Llegan solo cuando las aprueba | RNF-17, RNF-18, ADR-0041 §6 |
| Google | Un script para lo que se puede, y lo demás listo para pegar | [guía](../../deploy/oracle/README.md#5-ingreso-con-google-a6) |
| UptimeRobot | **En suspenso:** se vuelve a proponer cuando diga que pasa a producción | §8 |

## 1. Una instalación antes de esto

Cómo era, para medir el cambio. Ya no son a mano el 5 (lo hace el instalador), la mitad del 8 ni el 9.

| # | Paso | Quién y dónde | Tiempo | Qué puede salir mal | ¿Lo hace una máquina? |
|---|---|---|---|---|---|
| 1 | Comprar el servidor, con Ubuntu 24.04 y una clave SSH | Persona, proveedor | 15–30 min | Elegir x86; sin lugar en el plan gratis; IP que cambia | No |
| 2 | Abrir 80 y 443 en la red del proveedor | Persona, consola | 5–10 min | Se olvida: el certificado no sale | No (sí comprobarlo) |
| 3 | Dominio y su registro A a la IP | Persona, registrador o DuckDNS | 10 min, más la espera del DNS | IP vieja; un registro AAAA que va a otro lado. Cambiarlo después cuesta: cada uno registra otra vez su huella | No (sí comprobarlo) |
| 4 | Asegurar SSH, firewall, parches y hora | Persona, terminal | 30 min | Quedarse afuera por SSH | **Sí** |
| 5 | Instalar Caddy | Persona, terminal | 10 min | No está en la guía; el de Ubuntu 24.04 es 2.6, y la guía pide 2.10 para responder bien los topes | **Sí** |
| 6 | Comprobar que la imagen existe y clonar | Persona, terminal | 10 min | Identificador mal copiado | **Sí** |
| 7 | Instalador con 4 o 5 opciones | Persona, terminal | 10 min | Opción que falta; correo mal escrito | **Sí** |
| 8 | Proyecto de Google del ingreso y Drive | Persona, Google | 30–45 min | §3 | No |
| 9 | Cargar 4 valores en `env` con vim y reiniciar | Persona, terminal | 15 min | El paso más difícil para quien no usa vim; un espacio de más y nadie entra | **Sí** |
| 10 | Tema de ntfy, ambiente y secretos de GitHub | Persona, terminal y GitHub | 15 min | Solo lo puede hacer el dueño del repositorio: **no sirve para otra ferretería** | Sobra (§4) |
| 11 | Entrar, registrar la huella | Persona, celular | 5 min | Cliente mal cargado | No |
| 12 | Conectar Drive, mover la carpeta, hacer la primera copia y probarla | Persona, aplicación y Drive | 15 min | No mover la carpeta; otra cuenta de Google | En parte |
| 13 | Gmail del negocio y su proyecto | Persona, Google y aplicación | 30 min | Queda en «Testing» y se corta a los 7 días | No |
| 14 | Clave de las fotos; token de GitHub | Persona, aplicación | 15 min | Clave recién creada que tarda un minuto | No |
| 15 | Horario, parámetros, usuarios y roles | Persona, aplicación | 30–60 min | Nadie se acuerda de una parte | No |
| 16 | Listas de proveedores, conteo | Persona, aplicación | Horas o días | **Solo se leen tres formatos:** otro proveedor pide un lector nuevo | No |
| 17 | Primera venta | Persona | — | Sin productos no hay venta: nacen de una lista o de una recepción | No |

**Lo que más pesa para otra ferretería es el 16**, no el servidor: antes de prometer una fecha hay que ver sus planillas.
Además, su «Pedir el lector nuevo» escribe en el repositorio de este proyecto, con un token que solo puede dar su dueño. Ahí
el token no se carga: baja la muestra anonimizada y la manda a mano (el camino que ya existe, RNF-31).

## 2. Cómo sería

### 2.1 Dónde se hace cada parte

| Opción | A favor | En contra |
|---|---|---|
| **A. Un comando para el servidor y una guía en la aplicación (recomendada)** | Reusa `install-common.sh` y Administración; cada secreto sigue donde dice ADR-0049 | Hay que entrar una vez por SSH |
| B. Todo por una página web desde el primer minuto | Sin terminal | Una página abierta a internet, sin dueño todavía, que recibe el cliente del ingreso: quien llegue primero se queda con la tienda |
| C. Una imagen de disco o un `cloud-init` ya armado | Menos pasos | Una por proveedor; los secretos quedan en la consola del proveedor; no dice qué falló |
| D. Ansible o Terraform | Conocido | Otra herramienta en otra computadora, para un servidor por cliente |

### 2.2 El comando

En el servidor nuevo, como el usuario administrador. `<versión>` y `<dueño>/<repositorio>` van ya escritos en la guía:

```sh
curl -fsSLO https://github.com/<dueño>/<repositorio>/releases/download/<versión>/instalar.sh
echo '<suma SHA-256 que dice la guía>  instalar.sh' | sha256sum -c && sudo bash instalar.sh
```

- **No se hace `curl … | sudo bash`:** si la bajada se corta corre la mitad, no hay nada para mirar antes y ocupa la entrada
  del teclado.
- **Cómo se confía:** la suma cuida el archivo; `instalar.sh` trae escrito el commit completo que clona, y los scripts salen de
  ese commit; la imagen solo entra si la firmó `deploy.yml` en `main`, como hoy. La versión se publica como *immutable
  release* de GitHub: ni la etiqueta ni el archivo se pueden cambiar después. **Límite:** quien tome la cuenta de GitHub puede
  publicar otra versión y otra guía; eso lo cuida la verificación en dos pasos de esa cuenta.
- **Es una capa fina** (`deploy/instalar.sh`): pregunta, prepara la máquina y llama a `install-common.sh`, que no cambia su regla
  de no preguntar nada.

**Qué pregunta (cuatro cosas):** el dominio; el correo de Google del dueño, dos veces; el *Client ID*; el *Client secret*. El
ambiente es producción, salvo que se pida otro. Antes de Google muestra, ya completas con el dominio, las direcciones para
copiar en la consola (§3).

**Qué hace, en orden. Cada paso mira si ya está hecho:**

| Paso | Comprueba | Si falla dice (ejemplo) |
|---|---|---|
| 1. Máquina | Ubuntu 24.04 (26.04 cuando esté probada), arquitectura con imagen, 2 GB de memoria, 10 GB libres, systemd, nada más en 80 y 443 | «Este servidor tiene 1 GB de memoria y hacen falta 2. Elegí un plan más grande en tu proveedor y empezá de nuevo. No cambió nada.» |
| 2. Hora | Sincronizada, y a menos de 30 s de la que dice GitHub por HTTPS | «La hora está 7 minutos atrasada: el ingreso fallaría. La corrijo ahora…» |
| 3. Salida | Llega a GitHub, GHCR, Sigstore, Google y Let's Encrypt | «El servidor no llega a … : revisá el firewall de salida del proveedor.» |
| 4. Dominio | El registro A es la IP pública; sin AAAA, o que sea de esta máquina | «`<dominio>` apunta a otra dirección. En tu proveedor de dominio poné el registro A en `<IP>`. Espero acá: Enter para volver a probar.» |
| 5. Seguridad | Firewall, SSH, parches (§2.3) | — |
| 6. Caddy | Instalado de su repositorio oficial, si no hay uno | — |
| 7. Puertos | 80 y 443 se abren **desde afuera** | «Desde internet no se llega al puerto 80. Falta abrirlo en la consola del proveedor: …» |
| 8. Google | El ID y el secreto sirven: se pide un permiso con un código inventado; si Google dice `invalid_client` están mal. Es la prueba que la aplicación ya hace con el Gmail | «Google no reconoce esas claves. Copialas otra vez; si perdiste el secreto, en *Clients* → tu cliente → *Add secret*.» |
| 9. Aplicación | `install-common.sh`: imagen firmada, salud, HTTPS, cabeceras | Los mensajes de hoy |
| 10. Fin | — | «Listo. Abrí https://`<dominio>` en el celular y entrá con `<correo del dueño>`.» |

- **Puertos desde afuera (7):** la máquina no se ve a sí misma desde internet. La prueba real es el certificado: Let's Encrypt
  entra por ahí. Se pide primero en su servidor de ensayo, porque el verdadero frena 5 validaciones fallidas por hora y 5
  certificados iguales por semana. Sin otro tercero.
- **Cortarlo y repetirlo:** el mismo comando. Recuerda en `/etc/<app>/instalar.conf` (root, 600) el dominio y el ambiente,
  nunca secretos; el secreto ya cargado no se vuelve a pedir («ya está cargado; Enter para dejarlo»). En una
  instalación viva tiene que reparar sin cambiar de versión. En producción ya es así; en pruebas,
  repetirlo toma la última `:main` sin copiar antes la base.
- **Cada falla dice tres cosas:** qué pasó, qué hacer y si cambió algo. El detalle técnico queda en un registro de root, sin
  secretos, con un `instalar.sh --informe` que arma un resumen sin correos, IP ni dominio para pedir ayuda.
- **Sobran pasos:** «ID de cliente» y «secreto» los escribe el comando en `env`; `CONTACT_EMAIL` pasa a la guía; el tema de ntfy
  y los secretos de GitHub, solo en las instalaciones del responsable.

### 2.3 Seguridad del servidor

| Tema | Qué hace el comando |
|---|---|
| Secretos | El secreto se escribe con la pantalla muda y pasa por la entrada, nunca como argumento: no queda en el historial, en `ps` ni en el registro de `sudo`. Mejora lo de hoy: el correo va en la línea de comandos |
| Privilegios | `sudo` solo para instalar. La aplicación sigue como hoy: su usuario sin clave ni SSH, contenedor sin root, sin puertos |
| Firewall | Entrada cerrada salvo SSH (**el puerto que usa la conexión actual**), 80 y 443. `ufw` donde no haya otro; en Oracle, las reglas de hoy. Nunca borra reglas que ya estaban |
| SSH | Con una clave que ya funcionó, ofrece apagar la entrada con contraseña y la de root. Antes de aplicarlo pide abrir **otra ventana y probar**; sin el «sí», a los 2 minutos vuelve atrás. Sin clave cargada, no toca nada y lo avisa. El segundo factor sigue a mano |
| Parches | `unattended-upgrades`, solo de seguridad y sin reinicio automático (ADR-0043 §2). Hoy el instalador solo avisa |
| Otros programas | En una máquina con otros sitios (un Caddy andando) no toca SSH ni el firewall: pide usar la instalación de hoy, con sus opciones |

### 2.4 «Puesta en marcha», dentro de la aplicación

Una lista en Administración que se abre sola al dueño hasta terminarla. **Casi no agrega pantallas:** cada renglón dice su
estado, lleva a la pantalla que ya existe y usa su prueba. El estado sale de los datos, no de un tilde.

| Renglón | Ya existe | Falta | ¿Obligatorio para vender? |
|---|---|---|---|
| 1. El dueño: entró, su huella y una segunda persona con acceso | Ingreso, Usuarios, Roles | Nada | Sí |
| 2. Horario del local y correo de Privacidad | Parámetros, Horario, «Datos públicos» | Nombre del comercio como dato propio | Sí |
| 3. Copias en Drive: conectar, mover la carpeta, primera copia buena | «Conectar Google Drive», «Hacer una copia ahora» | El renglón | **Sí** |
| 4. Listas de proveedores y primeros productos | Planillas | Decir qué formatos lee hoy | Sí |
| 5. Porcentajes, medios de pago, cajas | Parámetros | El renglón | Sí |
| 6. Vigilancia (§8) | — | La pantalla | **Sí** |
| 7. Correo del negocio | «Claves de servicios», «Probar» | Los pasos ilustrados | No |
| 8. Clave de las fotos | «Claves de servicios», pasos y prueba | Nada | No: se carga a mano |
| 9. Lectores nuevos (GitHub) | «Claves de servicios» | Nada | No |

Una instalación restaurada no la muestra: ya tiene ventas. La necesita quien tiene todos los permisos; los demás no la ven.

## 3. Google

### 3.1 Qué pide la aplicación y qué dice Google hoy

| Uso | Alcance | Tipo | Consecuencia |
|---|---|---|---|
| Ingreso | `openid`, `email`, `profile` | No sensible | Sin verificación obligatoria [1] |
| Copias | `drive.file` | No sensible [2] | Igual; pero en «Testing» el permiso **vence a los 7 días** [3] |
| Correo | `gmail.send` | **Sensible** [4] | Publicado sin verificar: advertencia y tope de 100 usuarios nuevos. En modo **personal**: sin verificación, sin tope y sin vencimiento de 7 días [5][6] |

- **Modo de prueba:** hasta 100 usuarios anotados a mano, que vencen a los 7 días, salvo si solo se pide el ingreso [5].
  Conclusión: **el proyecto del ingreso y Drive va siempre publicado**; el del correo, personal.
- **Personal no sirve para el ingreso:** solo entra la cuenta que creó el proyecto, y no se puede cambiar después [5].
- **Verificar la marca** hace falta solo para mostrar nombre y logo; sin ella Google muestra el dominio [7]. No se hace: no
  cambia lo que la aplicación puede. Sin logo, para no pedirla.
- **También corta un permiso:** seis meses sin uso o, en el correo, cambiar la contraseña [3]. Un cliente sin actividad por seis meses se borra
  solo [8]. El secreto se ve completo **una sola vez** [8].
- **La verificación en dos pasos es obligatoria** para entrar a la consola de Google Cloud [9].
- **Nadie puede crear el cliente por comando:** la única interfaz (la de IAP) se apagó el 19 de marzo de 2026 [10]. Proyecto y API, sí:
  `deploy/google.sh` los crea y guía el resto.

### 3.2 ¿Un proyecto para todas, o uno por instalación?

**Uno por instalación (recomendado), de la cuenta de la ferretería.** Uno solo para todas es posible, pero: todas guardarían el mismo
secreto, y uno filtrado obliga a cambiar todos; si Google suspende el proyecto, no entra nadie en ninguna; cada dominio nuevo
pide tocarlo; Google pide direcciones de dominios propios y proyectos separados por ambiente [11]; y contradice «no comparten
nada». Son dos proyectos: ingreso con Drive (cuenta del dueño) y correo (Gmail del negocio). El segundo puede esperar.

### 3.3 Qué tocar: ingreso y Drive

Con la cuenta del dueño, en [console.cloud.google.com](https://console.cloud.google.com). Los nombres en inglés pueden cambiar:

1. Selector de proyectos → *New project* → nombre → *Create* → elegirlo.
2. ☰ → *APIs & Services* → *Library* → «Google Drive API» → *Enable*.
3. ☰ → *Google Auth Platform* → *Get started*: *App name*, *User support email*; *Audience*: **External**; *Contact information*; aceptar → *Create*.
4. *Branding*: página `https://<dominio>`; privacidad `https://<dominio>/privacidad`; *Authorized domains*: `<dominio>`. **Sin
   logo.** *Save*.
5. *Data Access* → *Add or remove scopes* → `…/auth/drive.file` → *Update* → *Save*.
6. *Clients* → *Create client* → *Web application* → *Authorized redirect URIs*, dos:
   `https://<dominio>/api/login/google/callback` y `https://<dominio>/api/backup/drive/callback` → *Create* → **Download JSON**
   antes de cerrar.
7. *Audience* → *Publish app* → *Confirm*: tiene que decir **In production**.
8. Pegar ID y secreto cuando el comando los pide. Borrar el JSON bajado.

**Correo:** los pasos de [CU-28](../casos-de-uso/CU-28-correo-del-negocio.md#paso-a-paso-en-google), con el Gmail del negocio.

### 3.4 Qué se acorta

- **Construido:** `deploy/google.sh` (Cloud Shell) y `deploy/google-keys.sh` (servidor). Comprueban las claves y, con el *Client ID*, si
  cada dirección de vuelta está cargada: Google lo contesta sin entrar. Eso último no está documentado, así que solo avisa.
- **No se puede ver** si el proyecto quedó publicado ni si el permiso de Drive está puesto. Lo cubren el primer ingreso y «Conectar Google
  Drive»; y a los 8 días, que siga conectado.
- **Quien da soporte puede hacer los clics:** la ferretería crea el proyecto y lo suma como *Owner* en *IAM*; al terminar lo saca.
  Así el proyecto es siempre del cliente y nadie pasa contraseñas. Falta probarlo una vez entero.
- Capturas de cada pantalla en la guía, con la fecha: Google las cambia seguido.

## 4. Actualizar

**Hoy:** cada merge a `main` publica una imagen firmada, avisa por ntfy a **un** servidor y espera su salud; si no arranca, vuelve
sola a la versión y la base anteriores. Los scripts del servidor cambian solo al volver a correr el instalador.

**Para la 1.0.0, construido** (ADR-0041 §4 y §6): producción sigue el canal `:estable`, que se mueve solo con la aprobación del responsable en
GitHub; volver atrás es `switch.sh --volver`. Los scripts del servidor se ponen al día corriendo otra vez el instalador, que no cambia
la versión. «1.0.0» sería el nombre de la publicación, con el `v1.<número>` de siempre al lado (A16).

**Para la 1.1.0, varias instalaciones:** hasta entonces, las pocas que haya se actualizan por SSH con `switch.sh` sin argumentos,
que toma `:estable`. Después, un botón «Actualizar» en Administración, para que cada ferretería elija el momento; aviso
de versión nueva; un tablero de todas. Ninguna manda datos a un lugar central sin que su dueño lo acepte.

## 5. Producción al lado de pruebas

Cada una con su clon, usuario, base, claves, disco, límites y dirección. Qué se comprueba antes, quién gana si falta lugar y cómo se
muda después: [guía](../../deploy/oracle/README.md#producción-en-el-servidor-de-pruebas).

- **Preproducción** (RNF-18 `[SI]`, en la máquina de producción) es la tercera, y conviene **después** de la primera semana: necesita una copia de
  producción para servir.
- **Para distinguirlas** hoy está solo la dirección: **pruebas no tiene franja**, la única que existe es la de preproducción. Recomendado
  antes de ese día: una franja «Pruebas» con la misma pieza (S). Es un cambio a la vista: se muestra antes con capturas.
- **Lo que se acepta** mientras compartan máquina: si se cae, caen las dos.

**Producción empieza vacía.** Nada de pruebas pasa, y los scripts lo impiden: no aceptan datos de otro ambiente. Hay que cargar:

| Qué | Dónde | Cuándo |
|---|---|---|
| Dueño y su huella | Entrar con Google en el celular | Primero |
| Google Drive de las copias | Copias de seguridad → «Conectar Google Drive» | Antes de cargar nada más |
| Horario del local | Administración → Horario del local | El mismo día |
| Correo de Privacidad | Administración → Parámetros → «Datos públicos» | El mismo día |
| Parámetros: porcentajes, medios de pago, redondeo, IVA, umbrales | Administración → Parámetros | El mismo día |
| Usuarios y roles | Administración → Usuarios, y Roles | El mismo día; cada uno registra su huella |
| Listas de proveedores | Planillas, las mismas de pruebas | El mismo día: de ahí salen los productos |
| Clave de las fotos, y el token de los lectores | Administración → Claves de servicios | El mismo día; sin ellas se carga a mano |
| Gmail del negocio | Administración → Claves de servicios | Cuando haga falta |
| Porcentajes y precios puestos a mano | Cada producto | De a poco |
| Clientes y lo que deben | Clientes | Los que tienen cuenta, el mismo día |
| Fotos de productos y logos | Cada producto y cliente | De a poco |
| Primer conteo | Inventario | Lo que más se vende, antes de abrir; el resto, en la semana |
| Costos fijos, comercios y empleados | Costos; Recibos de sueldo | Antes del primer cierre de mes |

**El día, en orden.**
0. **Pendiente, lo primero: proponerle otra vez al responsable la vigilancia desde afuera** (UptimeRobot, §8). Pidió que se le vuelva a
   preguntar cuando diga que pasa a producción. No hay nada construido.
   **Y la otra decisión, proteger `main`** (ADR-0041): hoy cualquiera con permiso de escritura en el repositorio puede cambiar el flujo que
   aprueba y poner una versión sin el responsable.
   - *Recomendado: sí,* antes de instalar: una regla en GitHub para que a `main` se entre solo por PR con «revisar» en verde, sin excepciones.
   - *Qué cambia:* lo que hoy va derecho a `main` (`proceso-sdd/`, Constitución 8.5) pasaría por un PR, y hay que cambiar esa regla. El
     robot de las capturas no se entera: empuja a la rama de cada PR, no a `main`. Publicar la demo tampoco: usa otra rama.
   - *Límite:* un PR con todo en verde lo puede mergear cualquiera con escritura. Pedir además la aprobación del responsable en los que
     tocan `.github/` y `deploy/` lo cierra del todo, pero frena cada uno de esos cambios hasta que la dé.
1. Días antes: el nombre de DuckDNS, los proyectos de Google (`deploy/google.sh`), el ambiente `produccion` de GitHub, las planillas a mano.
2. `majorVersion` a 1 (A16) y, cuando corra en pruebas, aprobarla para producción.
3. Con el local cerrado, los comandos de la [guía](../../deploy/oracle/README.md#producción-en-el-servidor-de-pruebas). Cargar los dos secretos de GitHub.
4. Entrar como dueño, registrar la huella, conectar Drive, primera copia y **probar restaurarla** antes de cargar nada.
5. Cargar lo de la tabla, en ese orden.
6. Una venta chica, anularla y cerrar la caja.
7. Vender. El papel sigue al lado la primera semana.
8. A los 8 días: que Drive y el correo sigan conectados. Después, preproducción.

Para volver atrás ese día alcanza con seguir en papel: pruebas no se toca.

## 6. Cómo se prueba sin los servidores del responsable

- **Recomendado: en GitHub Actions, directo sobre la máquina del trabajo.** Cada trabajo recibe una máquina virtual nueva, con
  `sudo` sin clave [13]: es un servidor descartable de verdad, con systemd y Podman, sin máquinas dentro de máquinas. Hay x86 y ARM, con 24.04 y 26.04.
- **Recorrido:** instalar con la última imagen firmada; correrlo de nuevo; cortarlo en cada paso y repetirlo; actualizar; una versión rota que
  vuelve sola; desinstalar. En cada uno: salud, permisos, que ningún secreto aparezca en la salida ni en los registros.
- **Lo de afuera, inventado:** dominio en `/etc/hosts`, certificados de un servidor ACME de prueba, Google de mentira. Cada mensaje de
  falla tiene su prueba, con programas falsos, como las de hoy.
- **Cuándo:** en un PR que cambie `deploy/`. Gratis en un repositorio público.

**Qué no se prueba así:** el firewall y la red de cada proveedor; el DNS real; las consolas y permisos de Google; el aviso al
celular; quedarse afuera por SSH desde otra computadora; un reinicio completo de la máquina; y que esa máquina trae programas
que un servidor nuevo no tiene. Por eso hace falta **un ensayo real en un servidor alquilado por horas** antes de la 1.0.0 y uno por cada
proveedor nuevo.

## 7. Pasos publicables y decisiones

| Paso | Tamaño | Estado |
|---|---|---|
| Varias instalaciones en una máquina, Caddy, cambio de dirección, sacar una | L | **Hecho** |
| Producción por aprobación, `--volver` | M | **Hecho** |
| Google guiado y claves sin editor | M | **Hecho** |
| Franja «Pruebas» | S | Falta mostrarla |
| `instalar.sh`: un comando que pregunta y comprueba (§2.2), con la seguridad del servidor (§2.3) | L | Para el servidor propio y otras ferreterías; en el de pruebas no hace falta |
| El recorrido de instalación en GitHub Actions (§6) | M | Junto con el anterior |
| «Puesta en marcha» en la aplicación (§2.4) | M | Propuesto |
| Vigilancia (§8) | M | **En suspenso** |
| Imagen para x86 | M | Cuando se elija el servidor propio, si no es ARM |
| Botón «Actualizar», tablero de varias, lectores para otras ferreterías | L | 1.1.0 |

## 8. Vigilar una instalación de producción (en suspenso)

**El responsable dejó esta decisión para cuando diga que pasa a producción: se le vuelve a proponer entonces.** No hay nada construido. Lo
que sigue es la comparación, para ese momento.

### 8.1 Quién pregunta

Lo que se cayó no puede avisar: alguien de afuera tiene que preguntar.

| | **Servicio de afuera (recomendado)** | Flujo programado de GitHub | Un celular |
|---|---|---|---|
| Cada cuánto | 5 min (UptimeRobot) o 1 min (HetrixTools) | Desde 5 min; GitHub puede demorarlo o saltearlo [14] | Cuando el teléfono lo deja |
| Se apaga solo | UptimeRobot: sus términos no lo dicen. HetrixTools: si nadie entra en 90 días [16] | En un repositorio público, a los 60 días sin actividad [14] | Sin batería, sin datos o por ahorro de energía; iPhone no deja a una web preguntar sola |
| Cómo avisa | Notificación al celular y correo | Solo correo de GitHub, a quien escribió el horario | El mismo teléfono |
| Qué se ve de afuera | Nada público, si no se activa su página de estado | Con la dirección en un secreto no se ve, pero **cada caída queda a la vista** en las corridas | Nada |
| Costo | Cero | Cero; en uno privado, preguntar cada 5 minutos gasta el cupo gratis | Cero, y una aplicación para hacer |

**Servicios, según sus propias páginas:**

| | UptimeRobot [15] | HetrixTools [16] | Better Stack [17] | Healthchecks [18] |
|---|---|---|---|---|
| Gratis | 50 monitores, 5 min | 15 monitores, 1 min | 10 monitores | 20 controles |
| Uso comercial gratis | Sí, en sus términos | Sí | Dice «uso personal» | No lo dice |
| Al celular | Aplicación con notificaciones | Correo, Telegram y otros | — | — |
| Certificado y dominio | Pago (una página suya dice lo contrario) | **Incluidos** | — | No: espera que el servidor le avise, y eso pide un reloj en el servidor |

**Recomendación: UptimeRobot.** Avisa al celular con su aplicación, permite uso comercial y vuelve a probar hasta tres veces antes de
avisar. Los términos de un plan gratis pueden cambiar: la dirección que consulta es nuestra, y pasar a otro servicio es
cargarla ahí. Cada ferretería, su cuenta.

**Qué sabe de nosotros:** el correo de quien abre la cuenta, la dirección del sitio (que ya es pública: todo certificado queda en un
registro público), la dirección secreta de vigilancia, cuánto tarda y cuándo falla. Ningún dato del negocio. Su política nombra terceros de publicidad: usar
un correo que no importe y nombres neutros para los monitores.

### 8.2 RNF-28: no hace falta cambiarlo

Nada corre por reloj en el servidor: mide **cuando le preguntan**. El pedido de afuera es el evento, y el reloj es de otro. Lo que
sí cambia, con la aprobación del responsable, es RNF-24. RNF-16 sigue igual: nadie recupera la máquina sola; ahora alguien avisa.

### 8.3 Qué contesta la aplicación

**Hoy `/api/health`** dice solo `{"version":"<commit>"}`. No toca la base, el disco ni las copias: contesta bien con la base
trabada o el disco lleno. Sirve para «¿está viva?», nada más. **No se cambia:** la usan `switch.sh`, el instalador y el despliegue, y si dijera
«mal» por el disco, una versión sana volvería atrás.

**Se agrega `GET /api/watch/<clave>`:**
- La clave, al azar y de 256 bits, la crea la aplicación en `data/secrets/`. Se copia y se cambia en la pantalla «Vigilancia», con permiso y confirmación.
  Es la única clave que se vuelve a mostrar, porque solo abre un semáforo.
- **200 `{"ok":true}`** o **503 `{"ok":false}`**. Ni números, ni motivos, ni versión. El motivo se lee dentro de la aplicación.
- Sin clave, o con otra, el mismo 404 que cualquier dirección que no existe, comparada en tiempo constante y con el límite por IP.
  Responde también a `HEAD`, que usan algunos servicios.
- Guarda la respuesta un minuto: quien la tenga no puede cansar al servidor.
- Anota cuándo le preguntaron: si pasan 24 horas sin una pregunta, «Nadie está vigilando» en Administración.

### 8.4 Qué mira, cuándo avisa y qué hace el dueño

Dos monitores: **«Caída»**, a `/api/health`, y **«Para revisar»**, a `/api/watch/<clave>`. Los números son iniciales propuestos.

| Qué pasa | Cómo se sabe | Se prende | Se apaga | Qué hace el dueño |
|---|---|---|---|---|
| Caída o no contesta | Monitor «Caída» | Falla y dos o tres repeticiones | Contesta | Mirar internet del local; reiniciar el servidor desde el proveedor; llamar a soporte. Se vende en papel o sin internet |
| Base trabada | Una lectura mínima | No lee | Lee | Igual que caída |
| Disco | `statfs`, que ya usan las copias | Menos de 15 % libre | Más de 20 % | Llamar a soporte; es de días, no de minutos |
| Copias | `backup_run` y el ajuste «cambios sin copiar» que ya existe | Pasó ese tiempo sin una copia buena en ningún Drive; no hay Drive conectado; o más de 26 h sin que corra ninguna tarea | Copia buena | Abrir «Copias de seguridad» y reconectar Drive |
| Certificado | La aplicación mira el suyo, como mucho una vez por día, al ser preguntada | Le quedan menos de 10 días | Se renovó | Llamar a soporte |
| Versión que no entró | `switch.sh` deja el resultado en un archivo de `data/` | Falló y volvió a la anterior | La próxima sale bien | Nada urgente: la anterior anda. Avisar a soporte |
| Muchos errores | Contador en memoria de los errores inesperados, y `server_run` | 10 en una hora, o 3 arranques en una hora | Una hora sin llegar | Ver Anomalías; avisar a soporte |
| Hora mal | Los saltos que ya detecta (RNF-33), y la hora con que contesta Google en cada copia | Más de 5 minutos | Coincide | Llamar a soporte |

- **Certificado:** Caddy renueva cuando queda un tercio. Let's Encrypt baja de 90 a 64 días en febrero de 2027 y a 45 en 2028 [19]: 10 días sirve
  para los tres. Vencido, avisa también «Caída» si el servicio lo rechaza. Si la máquina no llega a su propia dirección pública, dice «no lo puedo mirar» y no molesta.
- **Dominio:** la aplicación no sabe cuándo vence. Renovación automática y el correo del registrador; cuando cae, llega «Caída».
  Si se quiere otro aviso, HetrixTools lo incluye gratis, entrando cada 90 días.
- **Despliegue cuyo aviso nunca llegó** (ntfy caído): lo dice GitHub, que deja «Publicar versión» en rojo y manda correo.

### 8.5 Por dónde llega y cómo no cansar

| Vía | Para qué | ¿1.0.0? |
|---|---|---|
| Notificación de la aplicación de UptimeRobot | Las dos | Sí |
| Correo de UptimeRobot al dueño | Respaldo | Sí |
| Correo del negocio | No sirve: si se cayó el servidor no sale, es solo para enviar y cada correo lo pide una persona (RF-CR-06) | No |
| Notificación propia (Web Push) | Diría el motivo en el aviso. Pide una llave propia, permiso por aparato, y pasa por Google o Apple | 1.1.0, si hace falta |
| ntfy | Su tema es solo para desplegar (ADR-0032 §4) | No |

- **Un aviso al empezar y otro al terminar**, nunca uno por chequeo. Por eso cada renglón se prende y se apaga con números distintos.
- Varias cosas a la vez son **un** «Para revisar». Una caída puede traer los dos avisos.
- Un cambio de versión corta unos segundos: las repeticiones lo suelen tapar. Puede escaparse alguno.
- El aviso dice «Para revisar», no qué. Al abrir la aplicación, arriba de todo, el motivo y qué hacer en castellano simple.

**Tamaño: M.** Ruta y medidas (S), archivo de `switch.sh` (S), pantalla (S), guía (S). **Límite que queda:** vigila un solo servicio, cada
5 minutos; si falla justo él, nadie avisa.

**¿Ahora o después?** Una, ahora: sin esto, una copia que dejó de salir o una caída de fin de semana se descubren al abrir el local. Varias
desde un lugar, en la 1.1.0, cuando haya varias.

## 9. Fuentes

1. [Google: cuándo hace falta verificar](https://support.google.com/cloud/answer/13463073).
2. [Google: alcances de Drive](https://developers.google.com/workspace/drive/api/guides/api-specific-auth).
3. [Google: vencimiento de los permisos](https://developers.google.com/identity/protocols/oauth2).
4. [Google: alcances de Gmail](https://developers.google.com/workspace/gmail/api/auth/scopes).
5. [Google: público, modo de prueba, producción y personal](https://support.google.com/cloud/answer/15549945).
6. [Google: cuándo no hace falta verificar](https://support.google.com/cloud/answer/13464323).
7. [Google: marca de la aplicación](https://support.google.com/cloud/answer/15549049).
8. [Google: clientes, secreto y borrado por falta de uso](https://support.google.com/cloud/answer/15549257).
9. [Google Cloud: verificación en dos pasos obligatoria](https://docs.cloud.google.com/docs/authentication/mfa-requirement).
10. [Google Cloud: baja de la interfaz que creaba clientes](https://docs.cloud.google.com/iap/docs/deprecations/migrate-oauth-client).
11. [Google: políticas de OAuth](https://developers.google.com/identity/protocols/oauth2/policies).
12. [Oracle: recursos siempre gratis](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm).
13. [GitHub: máquinas de Actions](https://docs.github.com/en/actions/reference/runners/github-hosted-runners) e
    [*immutable releases*](https://docs.github.com/en/code-security/concepts/supply-chain-security/immutable-releases).
14. [GitHub: flujos programados](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows) y
    [a quién avisan](https://docs.github.com/en/actions/concepts/workflows-and-actions/notifications-for-workflow-runs).
15. UptimeRobot: [términos](https://uptimerobot.com/terms/), [plan gratis](https://uptimerobot.com/free-uptime-monitoring/),
    [precios](https://uptimerobot.com/pricing/), [repeticiones](https://uptimerobot.com/false-alerts/) y
    [privacidad](https://uptimerobot.com/privacy/).
16. [HetrixTools: planes](https://hetrixtools.com/pricing/uptime-monitor/).
17. [Better Stack: precios](https://betterstack.com/pricing).
18. [Healthchecks: precios](https://healthchecks.io/pricing/).
19. Let's Encrypt: [límites](https://letsencrypt.org/docs/rate-limits/) y
    [certificados más cortos](https://letsencrypt.org/2025/12/02/from-90-to-45).
