# ADR-0049 — Ajustes, secretos y números de la aplicación: qué va en `env`, qué en Administración y con qué resguardos

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-20
- **Requerimientos relacionados:** RF-CF-02, RF-CF-03, RF-CF-04, RF-CF-16, RF-CF-17, RF-US-13, RF-US-29, RF-US-30;
  RNF-01; ADR-0025, ADR-0031, ADR-0032, ADR-0034, ADR-0043, ADR-0047, ADR-0048

## Contexto
- El responsable quiere que **toda la aplicación se administre desde Administración**, salvo lo que abra un hueco de
  seguridad. Eso incluye los secretos que usa la aplicación y **todo número que la afecte**, también horarios y
  frecuencias, que son datos de la aplicación.
- Hoy todo eso vive en el `env` del servidor (fuera de `data/`, 600, solo lo lee el usuario de la aplicación; el
  contenedor lo recibe al arrancar y nunca lo puede escribir), cargado por la terminal del responsable:
  `OWNER_EMAIL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GITHUB_ISSUES_TOKEN`, `GITHUB_ISSUES_REPO`,
  `CONTACT_EMAIL`. La clave de la IA que lee las fotos se carga solo desde la pantalla (ADR-0034).
- No todo eso es igual: unos deciden **quién puede entrar**, otros son llaves de servicios que usa la aplicación y
  otros son datos públicos.
- Algunos números protegen la seguridad: la ventana de la confirmación (5 minutos, ADR-0047 §8), la de la prueba
  reciente para registrar una huella (10 minutos, RF-US-33), los límites de códigos del QR (10 por red, 1000 en total,
  60 s, ADR-0031 §4), los límites de intentos de ingreso.
- El responsable decidió que los números que ponen en riesgo la seguridad **no se editan desde Administración**, y que
  no quedan sueltos en el código sino juntos en un archivo de configuración del repositorio.
- Una sesión robada y confirmada es la amenaza que manda: no le tiene que alcanzar para mover el ancla, cambiar el
  ingreso, dejar a todos sin entrar ni debilitar la seguridad sin que el responsable se entere.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Dónde va cada valor | **Tres grupos: lo que decide quién entra, en `env` por SSH; los demás secretos, en archivos de `data/secrets/` desde Administración; los datos públicos, en la tabla de ajustes de la base** | Cada valor con el resguardo que necesita; lo que puede dejar a todos afuera no se toca desde una pantalla | Tres lugares que conocer |
| | Todo en `env`, por la terminal | Un solo lugar; el contenedor no lo escribe | Rotar una clave o cambiar un correo público pide SSH; contra el pedido del responsable |
| | Todo desde Administración | Todo en un lugar | Un error o una sesión robada cambia el cliente del ingreso o el ancla y nadie más entra a arreglarlo |
| | Los secretos en la base | Un solo lugar con los ajustes | Entrarían en cada copia de seguridad (ADR-0048) |
| Números de seguridad | **Todos juntos en el archivo de configuración de seguridad del repositorio, que se cambia por PR** | Ni un error ni una sesión robada los debilita; un solo lugar para verlos; cada cambio pasa por la revisión; pruebas y producción usan los mismos | Ajustarlos pide un PR y un despliegue |
| | Un archivo en el servidor, cambiado por SSH | Se cambia sin desplegar | Cada servidor con los suyos, sin revisión ni historia; uno más que cuidar al restaurar |
| | Constantes sueltas en el código | Nadie los debilita | Repartidos por el código; un número que usan el servidor y la pantalla se desincroniza |
| | En Administración, con mínimo y máximo fijos, permiso exclusivo, confirmación y aviso | Se ajustan desde una pantalla | Una sesión robada y confirmada los lleva al borde del límite; hay que decidir y probar cada límite |
| | En Administración sin límites | Lo más flexible | Una sesión robada abre la puerta (por ejemplo, una confirmación de un año) |

## Decisión
1. **Tres grupos, según dónde se guarda cada valor:**

   | Grupo | Qué va | Dónde se guarda | Quién lo escribe | ¿En la copia de seguridad? |
   |---|---|---|---|---|
   | 1. Quién puede entrar | `OWNER_EMAIL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `env` del servidor: fuera de `data/`, 600, solo lo lee el usuario de la aplicación; se lee al arrancar | El responsable, por SSH (al instalar y para cambiarlo) | No: al restaurar, el instalador lo vuelve a cargar |
   | 2. Secretos de servicios | El token de GitHub de los *issues*, las claves de los proveedores de IA (las de las fotos y, aparte, las de las listas), el token de cada Google Drive | Un archivo por secreto en `data/secrets/` (carpeta 700, archivos 600) | El servidor, desde Administración con los resguardos del punto 3 (el de Drive, desde el flujo de conectar, ADR-0048 §3) | No: al restaurar, se vuelven a cargar o se reconecta Drive |
   | 3. Ajustes públicos | `CONTACT_EMAIL` (el de Privacidad), `GITHUB_ISSUES_REPO`, los modelos de IA: el de las fotos (ADR-0034 §1) y el de las listas de proveedores (ADR-0067 §8) | La tabla de ajustes de la base, como cualquier parámetro | `CONTACT_EMAIL`: quien tiene «Parámetros», desde Administración. `GITHUB_ISSUES_REPO` y el modelo de IA: quien tiene el permiso de los secretos, desde «Claves de servicios», junto a su clave (punto 4) | Sí: vuelven con la base |

2. **Grupo 1: `env`, solo por SSH.** Estos valores deciden quién puede entrar:
   - Si se rompen desde una pantalla (un error de tipeo, un cliente borrado), nadie puede entrar a arreglarlos.
   - Una sesión robada y confirmada no tiene que poder cambiar el cliente del ingreso por uno suyo.
   - **`OWNER_EMAIL` es el ancla de recuperación** (ADR-0047 §9): si una sesión robada pudiera cambiarlo, movería el
     ancla a su cuenta y el reinicio, que hoy recupera el sistema, se lo entregaría a ella.
   - El aislamiento de `drive.file` depende de que el cliente de Drive sea el del mismo proyecto de Google Cloud que
     el del ingreso (ADR-0048 §2): cambiar el cliente del ingreso cambia qué copias ve la aplicación.
   - El contenedor nunca escribe `env`.
   - Se cargan con `deploy/google-keys.sh`, sin editor: pide el secreto sin mostrarlo, lo prueba con Google antes de guardarlo y
     lo pasa por la entrada, nunca por la línea de comandos.
3. **Grupo 2: secretos desde Administración.** Resguardos:
   1. **Solo de escritura:** nunca se muestran de vuelta, ni enteros ni en parte. La pantalla dice «Cargada el
      `<fecha>`» con «Reemplazar» y «Borrar». Única excepción: de las claves de leer fotos, los últimos 4 caracteres, si tienen 20 o más
      (`photoKeyEnding`), y solo en lo que lee esa pantalla (`GET`), nunca en la respuesta de una acción, que se guarda para los reintentos.
   2. **Fuera de la base:** cada uno en su archivo de `data/secrets/`, así nunca entra en una copia ni en un registro.
      El servidor lo escribe con un nombre temporal y lo renombra, para no dejarlo a medias; al arrancar borra los
      temporales de una escritura cortada. Nunca lee ni escribe a través de un enlace simbólico.
   3. **Permiso exclusivo con confirmación** (ADR-0047 §8).
   4. **Aviso en la aplicación en cada cambio** (cargado, reemplazado o borrado; qué secreto, nunca su valor) a
      **todos** los que tienen el permiso de esa pantalla de secretos, no solo a quien lo hizo: así los demás ven lo
      que hace una sesión robada. El archivo cambia junto con su aviso: si algo falla en el camino, el secreto queda
      como estaba y no hay aviso. Los cambios de un mismo secreto van de a uno. Es un tipo de «Avisos por permiso»
      (ADR-0047 §9, declarado en `src/shared/notices/noticeKinds.ts`): aparece en la pantalla de secretos (en la computadora, a la derecha de las claves; en el celular, arriba), para quienes tienen su
      permiso, y desaparece solo a los `noticeDays` días.
   5. **Se valida antes de guardar:** una clave de IA, con una respuesta mínima de un modelo de su proveedor, pedida igual que una foto (a una recién
      creada Google puede contestarle 401 [cerca de un minuto](https://aistudio.google.com/docs/api-key): se dice que espere, no
      que está mal); el token de GitHub, leyendo
      el repositorio de `GITHUB_ISSUES_REPO` y su permiso de *issues*; el de Drive llega validado por Google. Si no
      pasa, no se guarda y se dice por qué. El token de GitHub tiene que ser *fine-grained* (empieza con
      `github_pat_`, ADR-0025 §4): uno clásico se rechaza sin preguntarle a GitHub. El permiso de escribir se prueba
      editando una etiqueta (*label*) del repositorio sin mandar ningún cambio, y solo cuenta que GitHub lo haga
      (200); sin permiso contesta 403 y nada queda escrito. Toda la prueba tiene un
      solo tope, `secretTestSeconds`, y GitHub limitando los pedidos (429, o 403 por el límite) cuenta como que no
      contestó.
      - **Por qué así:** un *issue* sin título no sirve de prueba: GitHub revisa lo mandado antes que el permiso y
        contesta el mismo 422 a un token de solo lectura (visto con el GitHub real). Un rechazo de lo mandado nunca
        prueba un permiso; que haga el pedido, sí. Editar una etiqueta pide
        [*Issues* de escritura](https://docs.github.com/en/rest/authentication/permissions-required-for-fine-grained-personal-access-tokens)
        y [ninguno de sus campos es obligatorio](https://docs.github.com/en/rest/issues/labels#update-a-label). Una
        etiqueta y no un *issue*, porque no tiene fecha de cambio, historial ni a quién avisarle, y
        [GitHub pone varias en cada repositorio nuevo](https://docs.github.com/en/issues/using-labels-and-milestones-to-track-work/managing-labels).
      - **Si no se puede saber** (el repositorio no tiene etiquetas, o GitHub contesta 422), no se guarda y se dice.
      - **Límite:** GitHub acepta ese pedido también con *Pull requests* de escritura. Un token con ese permiso y con
        *Issues* de solo lectura pasa la prueba y falla recién al pedir un lector; los pasos de carga piden solo
        *Issues*.
   6. **El archivo manda sobre `env`** cuando están los dos: un secreto que se cargó en `env` en una instalación vieja
      sigue andando hasta que se carga desde Administración.
   7. **Se avisa antes de que venza** (RF-CF-27). GitHub dice el vencimiento de un token en cada respuesta, en el
      encabezado `GitHub-Authentication-Token-Expiration`
      ([anuncio de GitHub](https://github.blog/changelog/2021-07-26-expiration-options-for-personal-access-tokens/)).
      - El servidor guarda esa fecha en la base (`secret_expiry`), nunca el token: al cargarlo, cada vez que le
        pregunta algo a GitHub, al arrancar y con las tareas del día (en preproducción no le pregunta, RF-CF-26). Sin el
        encabezado no dice nada: el anuncio habla de todos los *personal access tokens*, sin nombrar los
        *fine-grained*.
      - La tabla no va en las copias: el token tampoco va, y GitHub vuelve a decir la fecha.
      - Avisa con una anomalía (`keyExpiring`, con `secrets.manage` para verla y revisarla), no con un aviso por
        permiso: esos se ven solo en su pantalla, y a esta se entra una vez por año. Hay una por etapa (30 días, 7,
        vencida): cada una cierra la anterior, y una clave nueva las cierra todas.
      - Los pasos para renovar usan «Regenerate token», que da otro token con las mismas propiedades (mismo anuncio).
        Los de uno nuevo abren GitHub con el nombre, un año y el permiso ya puestos
        ([parámetros de la dirección](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#pre-filling-fine-grained-personal-access-token-details-using-url-parameters)).
4. **Grupo 3: ajustes públicos en la base**, sin resguardos de secreto (no lo son): se muestran tal cual.
   `CONTACT_EMAIL` va con el permiso común de su pantalla. `GITHUB_ISSUES_REPO` decide adónde va el poder del token de
   GitHub, así que va en «Claves de servicios», en la fila del token, con el permiso de los secretos y su confirmación.
   Antes de guardarlo, el servidor prueba ahí el token en uso (la misma prueba que al cargar el token, con los mismos
   rechazos). Cada cambio deja el mismo tipo de aviso que un secreto, y queda en la actividad con su antes y su
   después. La ruta de Administración no lo acepta. El modelo de IA sigue las mismas reglas, sin valor inicial en `env`. `env.example` los conserva **solo como valor inicial**: al arrancar, si la tabla de ajustes no tiene el
   valor, el servidor copia el de `env`; después manda la base, y cambiar `env` ya no hace nada. Así una instalación
   nueva queda lista sin entrar a la aplicación.
5. **Lo que la aplicación nunca ve queda afuera de ella**, porque Ferrebress no puede ni debe tocarlo: el canal del
   despliegue, los secretos de GitHub Actions y la configuración de TLS y de Caddy.
6. **Todo número del negocio que afecta a la aplicación se configura en Administración** (RF-CF-03), también los
   horarios y las frecuencias.
   - Los números del negocio siguen la regla común de los parámetros (permiso «Parámetros», validados con su mínimo y
     su máximo).
   - **Los números de seguridad no se editan desde Administración** (RF-CF-17): viven todos juntos en el **archivo de
     configuración de seguridad**, `src/shared/security/securityLimits.ts`, nunca como constantes sueltas. Cada uno
     lleva su nombre y una línea de para qué sirve. Es un archivo de `src/shared/` porque el servidor y la pantalla
     leen de ahí el mismo número (como el vencimiento del QR). Se cambia por PR y llega con el despliegue al mergear:
     pruebas y producción usan los mismos, y no lleva mínimo ni máximo porque cada cambio pasa por la revisión. Nunca
     guarda secretos, hosts ni direcciones. Un módulo de `src/modules/` los recibe del anfitrión. Ejemplos: la ventana de la confirmación, la de la prueba reciente para
     registrar una huella, los límites de los códigos del QR, los límites de intentos de ingreso, la duración de las
     sesiones y los tamaños máximos de lo que se recibe.
   - **Los ajustes del negocio con un piso de seguridad** (las copias de seguridad, ADR-0048 §8; cuánto se guarda la
     actividad y cada cuántos días se revisa la cadena, RF-AU-15 y RF-AU-16) siguen en Administración, con su permiso
     exclusivo y su confirmación; su mínimo y su máximo viven en `securityLimits.ts`, con su nombre y su línea. Desde
     una pantalla se los mueve dentro de esos límites, nunca por debajo del piso.
   - Lo que vive en `deploy/` (memoria y CPU del contenedor, tiempos del despliegue) queda fuera de Administración (§5).
   - **Este ADR no cambia los números de hoy.** La ampliación «Todo número se configura en Administración»
     ([ampliaciones.md](../plan/ampliaciones.md)) parte del
     [inventario de los números fijos del código](../analisis/inventario-de-numeros.md), cada uno clasificado como del
     negocio, de seguridad o técnico; el responsable lo aprueba antes de construir.
7. **Qué construye cada ampliación:** las copias de seguridad, solo `data/secrets/` y el token de Drive. Las pantallas
   del grupo 2 **y las del grupo 3** (`CONTACT_EMAIL` y `GITHUB_ISSUES_REPO`, que van con el token de GitHub) son la
   ampliación «Secretos desde Administración». Hasta entonces, todo sigue en `env` por la terminal.

## Justificación
- **Seguridad (1):** lo que decide quién entra no se toca desde una pantalla, así que ni un error ni una sesión robada
  dejan a todos afuera ni cambian el ingreso o el ancla. Los demás secretos, solo de escritura y fuera de la base, no
  se filtran por una pantalla, una copia ni un registro; el permiso exclusivo con confirmación pide la huella del
  celular justo antes; el aviso hace que un cambio no esperado se vea enseguida; la validación evita guardar uno roto. Los
  números de seguridad, fuera de Administración, no se pueden debilitar desde una pantalla.
- **Agentes y KISS (4):** tres lugares con una regla cada uno, en vez de una excepción por valor.

## Lo que se pierde
- Rotar el secreto del cliente de Google del ingreso, o cambiar el ancla, pide SSH.
- Un secreto del grupo 2 pasa por el navegador de quien lo carga (por HTTPS, sin guardarse en el dispositivo): vive solo
  en la ventana de carga abierta. Si no se pudo mandar, lo dice esa ventana, nunca un aviso con «Reintentar»; se va al
  cerrarla, al irse o esconderse la página; el campo no invita a guardarlo al gestor de contraseñas.
- Una sesión robada y confirmada puede reemplazar una clave del grupo 2 (por ejemplo, la de IA por una suya); el aviso
  de «Avisos por permiso» lo muestra, pero el cambio ya está hecho hasta que alguien con el permiso lo vuelve atrás.
- **Un aviso dentro de la aplicación se ve recién cuando alguien con el permiso abre esa pantalla:** un cambio de una
  sesión robada puede pasar uno o dos días sin que nadie se entere, y si nadie la abre en `noticeDays` días, el aviso desaparece
  sin haberse visto.
- Después de restaurar en una máquina nueva hay que volver a cargar los secretos del grupo 2 y reconectar Drive.
- Cambiar un número de seguridad (por ejemplo, alargar la sesión del celular) no se hace desde una pantalla: se cambia
  el archivo de configuración de seguridad.
- Un ajuste del grupo 3 que se cambia en `env` después de la primera vez no hace nada: manda la base.

## Se revisa si
- Un secreto nuevo no encaja en ningún grupo (por ejemplo, uno que se necesita para arrancar pero que se quiere rotar
  seguido), o un secreto del grupo 2 no se puede validar antes de guardarlo.
- **Idea a futuro, sin planificar:** notificaciones del navegador (Web Push) a los dispositivos de quienes tienen el
  permiso, para que un aviso llegue sin abrir la aplicación. Necesita su propia llave (VAPID) y que cada persona lo
  acepte en su dispositivo.
