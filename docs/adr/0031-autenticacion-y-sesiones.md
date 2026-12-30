# ADR-0031 — Ingreso con Google, passkeys y QR; sesiones y preferencias en la base; dominio DuckDNS

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-US-01, RF-US-02, RF-US-05, RF-US-09 a RF-US-13, RF-US-31, CU-01; RNF-16, RNF-19, RNF-24, RNF-29; [ADR-0047](0047-roles-y-permisos.md)

## Contexto
Identidad de Google, huella con passkeys y QR para entrar en la laptop (RF-US-01, RF-US-02). En el
celular la huella se pide **una vez por día**; en la laptop la sesión queda abierta **hasta que se cierra
Chrome**, como mucho 7 días (RF-US-05, RNF-19); quitar un correo cierra sus sesiones (CU-01). El responsable tiene un
subdominio gratuito de **DuckDNS** (RNF-24).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Google | **Flujo OIDC con código, en el servidor** (`openid-client`, MIT, certificada por la OpenID Foundation) | Ningún script de Google en el cliente; el servidor valida todo | Una redirección a Google y vuelta |
| | Botón de Google (Google Identity Services) | Sin salir de la página | Script de terceros en la entrada; depende de FedCM y cookies de terceros |
| | Servicio de identidad (Auth0, Firebase) | Menos código | Otro proveedor y otra cuenta; costo según uso |
| Sesión | **Token al azar en cookie, guardado (con hash) en la base** | Se revoca al instante (CU-01) | Una consulta por pedido (microsegundos en SQLite) |
| | Token firmado (JWT) | Sin consulta | No se puede revocar antes de que venza |
| Passkeys | **SimpleWebAuthn** (MIT) | La más usada; cliente chico, cargado solo al ingresar | Una librería en cada lado |
| Laptop | **QR propio** | La laptop no necesita Bluetooth; usa el lector de la app | Código propio que hay que probar |
| | WebAuthn entre dispositivos | Sin código propio | Pide Bluetooth en la laptop |
| Dominio | **Subdominio DuckDNS** | Gratis, ya existe | Servicio gratuito sin garantía; dominio de otro |
| | Dominio propio (USD 10–15 por año) | Control total; DNS confiable | Costo y una compra |

**DuckDNS:**
- **HTTPS:** Let's Encrypt funciona (`duckdns.org` está en la lista pública de sufijos: cada subdominio
  cuenta como dominio propio). El proxy lo renueva solo.
- **Passkeys:** el RP ID es el subdominio completo; válido por la misma lista. Si cambia el dominio, las
  passkeys se vuelven a registrar (se entra con Google).
- **Google:** acepta orígenes y direcciones de vuelta HTTPS en ese subdominio; con `openid`, `email` y `profile` no
  hace falta verificación de Google. A confirmar al configurarlo: si Google exige verificar la propiedad
  del dominio, se usa el registro TXT de DuckDNS; si no alcanza, se compra un dominio.
- **Confiabilidad:** servicio gratuito de voluntarios. La IP es fija, así que el registro casi nunca
  cambia; si el DNS de DuckDNS se cae, nadie entra.

## Decisión
1. **Google por flujo OIDC con código** en el servidor; se acepta solo si el correo verificado está en la
   tabla de usuarios autorizados. El primer correo lo carga el script de instalación (ADR-0032).
   - **Google solo dice quién entra.** No sirve para confirmar quién hace algo con una sesión ya abierta: «Google does
     not support Google Account reauth requests» ([Security bundle](https://developers.google.com/identity/siwg/security-bundle)).
     No documenta `prompt=login` ni `max_age`, así que no vuelve a pedir la cuenta por mandarlos; y `auth_time` lo manda
     solo a una app publicada **y verificada** que activó «Session age claims» y lo pide en `claims`. Ninguna decisión de
     seguridad depende de eso (la confirmación: [ADR-0047](0047-roles-y-permisos.md) §8).
   - **La app de OAuth de Google va publicada** («In production»), sin usuarios de prueba, también en el
     ambiente de pruebas, para que funcione igual que producción: quién entra lo decide solo esa tabla, los
     correos se manejan en un solo lugar y el modo de prueba admite como mucho 100 usuarios en toda su vida.
     Con solo `openid`, `email` y `profile` (alcances no sensibles; `profile` da el nombre, ADR-0047 §3) publicarla no pasa por la revisión de Google; verificar
     la marca es opcional y gratis. Paso a paso: `deploy/oracle/README.md` (A6).
2. **Sesión:** 32 bytes al azar en una cookie `HttpOnly`, `Secure`, `SameSite=Lax` (nombre y prefijo en
   ADR-0043); en la base, su hash, el usuario, el tipo de dispositivo y hasta cuándo vale. Qué puede hacer la
   sesión lo dicen los roles de su usuario, leídos en cada pedido; los cambios de poder piden además confirmar
   con la huella del celular justo antes (`session.confirmed_until`, [ADR-0047](0047-roles-y-permisos.md) §3 y §8).
   - **Celular:** la sesión dura 30 días; cada día **la primera vez pide la huella** (passkey con
     verificación del usuario) y queda desbloqueada hasta las 23:59.
   - **Laptop:** cookie sin vencimiento (se borra al cerrar Chrome) y como mucho 7 días en el servidor.
3. **Passkeys con SimpleWebAuthn:** la huella se registra después del primer ingreso con Google en el
   celular, con prueba reciente (ingreso en los últimos 10 minutos, con Google o con la huella del paso 4, o sesión confirmada, [ADR-0047](0047-roles-y-permisos.md)
   §8, RF-US-33); verificación del usuario obligatoria. La parte del cliente se carga solo en el ingreso.
4. **QR de la laptop:**
   1. la laptop pide un código: un id público y un secreto que **solo la laptop** conoce; vale 60 s y se renueva. El QR
      lleva un enlace al ingreso con el id después del «#» (`https://<sitio>/#qr=<id>`): lo abre cualquier cámara, y esa
      parte de la dirección nunca viaja al servidor ni queda en el registro de un proxy. Se dibuja con `uqr` (MIT, unos
      KB), cargado solo en el ingreso, tan chico como deja la dirección del sitio. El servidor guarda con el código el
      navegador y el sistema que dice el `User-Agent` de la laptop, la hora y su red (la IP; en IPv6, su mitad `/64`).
      Una red tiene **como mucho 10 códigos vivos** (las pocas compus del local, cada una con el suyo) y todas juntas,
      1000: nadie sin sesión agota los códigos de los demás;
   2. el celular lo abre desde cualquier cámara o lo lee con la de la aplicación (ADR-0035), que solo acepta enlaces de su
      propio sitio. El ingreso saca el id de la dirección en el acto, y no hace nada con él hasta que la persona ve la
      página (una pestaña de fondo o abierta por adelantado espera). El servidor le dice qué compu lo pidió: navegador,
      sistema, hora y si está en la misma red. El celular lo muestra y pide la huella **en el momento**, **tenga o no
      sesión**; si la persona la cancela, o el navegador exige un toque, queda «Poner la huella»;
   3. la passkey dice quién es. El servidor comprueba la firma sobre un desafío guardado con ese código y que, **en ese
      momento, su cuenta esté autorizada**; si no, 403 `account_not_authorized`. Liga el código a esa persona y avisa a la
      laptop por su canal (ADR-0030). **Con esa misma huella entra también el
      celular:** si tenía la sesión de esa persona, queda desbloqueada por el día; si no tenía ninguna, el servidor le da
      una de celular, como las del paso 2, en la respuesta a ese navegador y a nadie más (no viaja por el código, el enlace
      ni la laptop). Si en ese navegador está **otra** persona, su sesión queda como estaba: no se cambia de cuenta un
      celular en uso; entra solo la laptop. Si el código venció o ya se usó, no entra ninguno de los dos y el celular lo
      dice. **Solo sin huella en ese celular** hace lo que falta (Google, si no hay sesión;
      registrar la huella, RF-US-33) y sigue con el mismo id, que guarda en la pestaña solo durante la ida a Google;
   4. la laptop canjea el id + su secreto por la sesión. El código no se puede usar dos veces.

   **Conectar un celular a una compu ya abierta (RF-US-06)** usa un código de otro propósito (`connect`), que el servidor
   fija al pedirlo: `POST /api/login/connect/code`, con sesión. El celular lo lee igual, dice que entra él y que en la
   compu no entra nadie, y `POST /api/login/qr/connect` solo le da la sesión al celular. `qr/enter` lo rechaza siempre,
   también aprobado, y `qr/approve` y `qr/confirm`, también. Si en ese celular está otra persona: 403
   `phone_of_other_account`.

   **Lo que protege sin agregar pasos:** el secreto que solo tiene la laptop, un solo uso, 60 s, los límites por red y de
   intentos, la cuenta autorizada y la huella puesta para ese código. Una sesión abierta nunca alcanza, y sin sesión no
   se pierde nada: quien ve el código sin tener la huella de una cuenta autorizada solo puede saber qué navegador lo pidió.
   Leerlo no lo ata a ningún celular y lo alarga una sola vez; guarda hasta 5 desafíos a la vez (`challengesPerCode`), cada
   uno de un solo uso, para que dos celulares no se pisen. Quien lo tiene a la vista puede, como mucho, estorbar (pedir
   desafíos sin parar, o cancelar uno de confirmar): la compu pide otro. Adivinar un código (128 bits al azar, 60 s) choca con
   el límite de intentos. El registro de actividad anota a quien puso la huella; una huella que no se pudo comprobar, a
   quien tenía la sesión de ese celular, o a nadie.

   **Lo que cambia al no pedir la sesión:** una huella registrada sirve mientras su cuenta esté autorizada, también pasados
   los 30 días del celular (paso 2), que por este camino empiezan de nuevo sin Google. Quitar el correo la borra en el
   acto (paso 5).

   **Riesgo aceptado por el responsable (2026-12-24): el enlace reenviado** (*QRLjacking*). Alguien puede mandarle a un
   usuario el enlace de su propia compu; si el usuario lo abre y pone la huella, esa compu entra con su cuenta (que además
   entre el celular del usuario no le da nada más a quien lo mandó). El
   celular muestra qué compu es y si está en otra red, pero no lo pregunta, ni hace falta que ese celular tenga sesión: se eligió un escaneo y una huella, sin más
   pasos. El `User-Agent` lo escribe la compu: es una pista, no una prueba; «la misma red» tampoco lo es (con datos
   móviles, muchos teléfonos comparten una IP). Con esa sesión no se cambia el poder de nadie: eso pide otra huella, con
   su pregunta (RF-US-29). Se evita no poniendo la huella por un enlace que llegó por mensaje.

   Una compu ya abierta usa el mismo código, con **otro propósito**, para confirmar un cambio de poder (RF-US-29,
   [ADR-0047](0047-roles-y-permisos.md) §8). El servidor guarda para qué es cada código y cada operación rechaza los
   del otro; el celular muestra una pregunta distinta para cada uno.
5. **Quitar un correo** termina sus sesiones y borra sus passkeys y sus preferencias (paso 7), con sus atajos
   (ADR-0058 §5). El servidor rechaza quitar el propio correo (RF-US-11). Las sesiones no se borran: quedan vencidas
   (vencen y se bloquean en ese instante), para que cada dispositivo de esa cuenta se entere al volver a pedir algo
   (RF-US-31):
   - un pedido con la cookie de una sesión cuyo usuario está quitado recibe **401 `account_removed`**; una sesión
     vencida, bloqueada, inexistente o sin cookie sigue recibiendo **401 `session_expired`**. Solo lo sabe quien tiene
     el token de esa sesión: sin él no se puede preguntar por ninguna cuenta;
   - el canal de eventos (ADR-0030) no puede leer el código de un 401: a esa sesión le abre un canal que manda
     `accountRemoved` y termina. Quitar el correo cierra sus canales abiertos al instante, y el navegador, al
     reconectarse, recibe ese evento;
   - con cualquiera de los dos, el dispositivo borra lo que borra «Salir» (la venta en curso y la copia del catálogo,
     RNF-29) y, después, abre el ingreso; no pide entrar encima de la pantalla (paso 6), porque esa cuenta ya no
     entra;
   - si el correo se vuelve a autorizar, esas sesiones siguen vencidas y responden `session_expired`.
6. **Sesión vencida** (401 `session_expired`): la pantalla queda como está y el ingreso se abre encima (huella en el
   celular, QR en la laptop); al entrar, se repite el pedido que falló (RF-US-10).
7. **Preferencias** (animaciones, paleta y modo claro u oscuro) se guardan por usuario en la base y llegan
   con la sesión; el dispositivo guarda una copia en `localStorage` para dibujar el primer cuadro sin
   esperar la red (RF-CF-01, RNF-21).
8. Límite de intentos en las rutas de ingreso, por IP (los fallidos), y de códigos vivos del QR por red (paso 4.1).
9. **Dominio:** subdominio **DuckDNS** en el MVP. Se pasa a un dominio propio si Google no lo acepta, si
   DuckDNS se cae una vez dentro de la ventana de servicio, o antes de pasar a producción.
10. **Privacidad pública** (RF-US-13): Google pide una página de inicio (el ingreso) y una política de privacidad
    para publicar el cliente OAuth. Es una pantalla más de la aplicación, `/privacidad`, sin marco ni sesión: el
    servidor responde `index.html` con 200 como a toda pantalla y el texto lo dibuja el navegador (Google lee páginas
    hechas con JavaScript; no hace falta dibujarla en el servidor). El texto vive en el código, con la fecha de su
    último cambio. El **correo de contacto** no va en el repositorio (es público): es un ajuste público de la base
    ([ADR-0049](0049-secretos-y-numeros-desde-administracion.md) §4: sale de `CONTACT_EMAIL` del `env` la primera vez),
    que la página pide a `GET /api/privacy/contact`, sin sesión; vacío, la página manda a consultar en el
    local. No da ningún rol: el ancla del SuperAdministrador es otro ajuste, `OWNER_EMAIL`, que no se muestra
    ([ADR-0047](0047-roles-y-permisos.md) §9).
11. **El ingreso es la dirección del sitio** (`/`), la página de inicio que Google muestra al pedir permiso. Sin
    sesión, toda pantalla con marco manda ahí; la vuelta de Google llega a `/?google=<resultado>`. En la compu, con
    sesión, el ingreso pasa a Vender y reemplaza la dirección (RF-US-07); en el celular se queda, porque ahí el
    celular con sesión lee el código de la compu (RF-US-02). Una dirección que no es de ninguna pantalla muestra
    «Todavía no está».

## Justificación
- **Seguridad:** sesiones revocables; la huella no sale del celular; el QR no sirve sin el secreto de la
  laptop, y el celular muestra qué compu lo pidió mientras pide la huella.
- **Datos y velocidad:** sin scripts de terceros; las librerías del ingreso se bajan solo en el ingreso.
- **Agentes y KISS:** tres librerías chicas y conocidas; todo en `src/backend/login/` y
  `features/login`.
- **Costo:** DuckDNS es gratis.

## Lo que se pierde
- Depender de Google para el primer ingreso de cada dispositivo (RF-US-01).
- Si se pierde el celular, la laptop entra con Google hasta registrar la huella en el nuevo.
- **Lo que las pruebas no ven:** todas usan un Google inventado, que contesta solo lo que Google documenta. Contra el
  Google real se prueba a mano, una vez por cliente nuevo o cuando cambia ese pedido:
  | Camino | Contra el Google real |
  |---|---|
  | Entrar con Google (compu y celular) | Probado por el responsable |
  | Conectar Google Drive ([ADR-0048](0048-copias-de-seguridad-en-google-drive.md) §3) | **Falta** |

  La huella se prueba con un autenticador inventado de Chromium. Con un celular real se prueban a mano: abrir el código
  de la compu con la cámara del teléfono (y si su navegador pide la huella solo o quiere un toque) y confirmar un cambio.
- El riesgo de DuckDNS hasta tener dominio propio.
- **Una cuenta quitada solo limpia los dispositivos que todavía tienen su cookie** (RF-US-31). Una compu cuyo Chrome
  se cerró ya no la tiene: su copia del catálogo queda hasta el próximo «Salir» en ese navegador. Las filas de sesión
  de las cuentas quitadas quedan en la base (unas pocas por cuenta).
- **El tipo de dispositivo lo dice la pantalla** (`?device=` al ir a Google). No da nada por sí solo: pasado el día
  del ingreso con Google, la sesión de celular sirve solo si se pone la huella (passkey con verificación del
  usuario), y aprobar el QR también la pide. Pero una laptop con lector propio (Windows Hello, Touch ID) que dice
  ser celular puede registrar su passkey y quedar como un celular: 30 días con la huella de cada día, en vez de 7
  sin bloqueo, y aprobar el QR de otra compu. Ninguna señal de la passkey separa un celular de esa laptop (las
  passkeys se sincronizan entre dispositivos, y la atestación no lo distingue); se acepta: esa laptop pide una
  verificación biométrica o un PIN por día, más que una compu común.
