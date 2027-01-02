# ADR-0063 — Enlace del recibo de sueldo: se abre con la huella del celular que el empleado vinculó en persona

- **Estado:** Aceptado (diseño)
- **Fecha:** 2026-12-29
- **Requerimientos relacionados:** RF-RS-36 a RF-RS-42, RF-RS-67 a RF-RS-72, CU-26; RF-CR-07, RF-CF-17, RF-CF-23, RF-US-29, RF-AU-14;
  RNF-28, RNF-29, RNF-30; ADR-0031, ADR-0036, ADR-0043, ADR-0048, ADR-0053, ADR-0061, ADR-0062

## Contexto
El recibo emitido se le da al empleado por correo. El empleado no tiene cuenta en Ferrebress, usa su celular y puede no saber nada de
computadoras. La página que lo muestra queda abierta a internet y lo que muestra es un sueldo. Un archivo adjunto no se puede retirar ni
limitar, y Gmail marca los cifrados como peligrosos o los manda a spam.

## Alternativas consideradas

| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Cómo viaja | **Un enlace** | Se vence, se anula, se sabe si lo abrieron; el recibo no queda en ninguna casilla | Una página abierta a internet |
| | El PDF adjunto, cifrado | Sin página | «Archivo cifrado» y spam; mandado, no vuelve |
| | El PDF adjunto, sin cifrar | Lo más simple | Lo lee cualquiera que entre a una de las dos casillas |
| Con qué se abre | **Una llave de acceso (WebAuthn) del celular vinculado en persona** | No hay nada para adivinar, copiar ni reenviar; un toque | Hay que vincularlo una vez, en el local |
| | El DNI | Sin preparación | Lo sabe mucha gente y se puede adivinar |
| | Solo el enlace | Nada que hacer | Quien lo tenga lo abre; un correo se reenvía |
| | Un código por correo | Sin preparación | Llega a la misma casilla que el enlace |
| | Una cuenta en Ferrebress | Ya existe | Un empleado que solo cobra no tiene por qué entrar |
| Dónde va la llave | **En su propia tabla, del módulo de recibos** | Ingreso no la busca: no abre ninguna sesión | Otra tabla |
| | En `passkey`, con una marca | Una tabla | Un olvido de la marca deja entrar a la aplicación |
| Dónde va el secreto | **Después del `#`** | Ningún navegador lo manda al servidor: no queda en registros ni en `Referer` | Hace falta JavaScript |
| | En la ruta o en `?` | Anda sin JavaScript | Queda en registros, y un filtro de correo que abre el enlace lo usa |
| La página | **Aparte de la aplicación** (`recibo.html`) | No carga sesión, menú, *service worker* ni reportes; su propia CSP | Otra entrada del build |
| | Una pantalla más | Reutiliza el marco | Todo eso habría que apagarlo ahí |

## Decisión

### 1. Vincular el celular
1. En el empleado, o en un recibo que no se puede mandar, «Vincular su celular» (`payroll.issue`, con la huella de quien atiende) muestra un QR.
2. El QR es un enlace a `/recibo#vincular=<código>`: lo abre la cámara de cualquier celular. El código tiene 24 bytes al azar, **sirve una sola vez**, dura
   2 minutos y vive en la memoria del servidor. También queda en `idempotency`, como respuesta guardada de `phone/new`: sirve los mismos 2 minutos y una sola vez, y esa tabla no va en ninguna copia. Lo gasta el primer celular que lo lee; otro no encuentra nada.
3. El celular muestra **a nombre de quién** queda y para qué sirve. La pantalla de quien atiende muestra el mismo nombre y avisa cuando se leyó (`employeePhone`, por el canal
   de eventos). Recién entonces la persona pone la huella, dentro de los 5 minutos.
4. El servidor guarda la **llave pública** en `payslip_phone`. Exige que el celular haya verificado a la persona (huella, cara o su clave) y que la llave quede en el celular
   (`residentKey`), así al abrir un recibo no hace falta decir de quién es.
5. **Uno solo a la vez por empleado:** otro QR, cerrar la ventana que lo muestra, un celular vinculado o «Desvincular» terminan todos los anteriores, leídos o no. Cerrarla no pide la huella otra vez, aunque la confirmación haya vencido. Al guardar la llave, en la misma escritura, se
   comprueba otra vez que siga siendo el último, que quien lo mostró tenga abierta esa sesión y conserve `payroll.issue`, y que el CUIL sea el mismo.
6. Queda en Actividad, a nombre de quien mostró el QR y con el permiso con que lo hizo, sin la IP, que es la del celular del empleado. De la llave no queda nada ahí, ni
   su identificador. Sale un correo a la dirección del empleado. Si ese correo no sale, el celular queda vinculado igual.

**No da ninguna entrada a Ferrebress:** Ingreso busca solo en `passkey`; esta llave no está ahí ni crea sesión ni cookie. Del módulo de ingreso (ADR-0053) se usan
piezas sueltas: el origen del sitio, los intentos por red y la lectura del desafío. Su tabla y sus operaciones piden una cuenta.

**Hasta dos celulares por empleado,** el que usa y uno nuevo: al cambiar de celular no se queda sin ninguno. «Desvincular» lo corta en el momento.

### 2. El enlace
- `https://<dominio>/recibo#<token>`: 20 bytes al azar (160 bits), en hexadecimal: los programas de correo cortan un guion o un guion bajo al final de una dirección. En la
  base queda solo su SHA-256 (`payslip_link`). La pantalla de Ferrebress muestra el correo con «…» en lugar del token.
- **El dominio es el de la instalación:** la aplicación solo abre con el que recibió el instalador (`SITE_HOSTS`, ADR-0068 §5), y es el mismo con el que vuelven Google y las llaves (`siteOrigin`).
  Siempre con `https`.
- Vence al terminar el día 30.
- **Se comprueba en pruebas, con correos verdaderos:** que Gmail y Outlook conserven lo que va después del `#` y que se vea el nombre del remitente.
  Si un programa corta el enlace, la página pide abrirlo de nuevo y, si vuelve a pasar, el recibo en papel.
- **El bueno es el último de cada recibo.** Mandar otra vez deja sin efecto el anterior; si el correo nuevo seguro no salió, su enlace se borra y el anterior sigue. Si no se sabe si
  salió, vale el nuevo.
- **Deja de servir** también al anular el recibo, al cambiar el correo del empleado y al cambiar su CUIL.

### 3. Abrir
1. Abrir la página no le pide nada al servidor: el filtro de un correo o la vista previa de un mensaje no la abren ni cuentan. La página saca el token de la dirección y del
   historial apenas carga; si se recarga, pide abrir otra vez el enlace del correo.
2. «Ver mi recibo» pide un desafío, igual para cualquiera, y el celular lo firma. La página manda por `POST` el token y la firma.
3. El servidor comprueba la firma, de quién es la llave y si ese enlace es de un recibo **suyo**, vigente y emitido. Responde el PDF **en esa misma respuesta**, sin dirección
   propia. Guarda cuándo se abrió por primera vez.
4. **Una sola respuesta para todo lo demás** (`receipt_closed`): enlace que no existe, vencido, reemplazado, anulado o de otro, y celular sin vincular. La página dice qué hacer sin decir
   cuál fue.
- Muestra **solo ese recibo**; un historial sería otra decisión.
- En una computadora, el navegador puede ofrecer usar un celular cercano; la página pide abrirlo desde el celular.

### 4. Topes (`securityLimits.ts`)
60 pedidos por red cada 15 minutos, contados antes de mirar nada y terminen como terminen: un local entero comparte la red. Los desafíos para abrir no se
guardan: van firmados por el servidor, con su hora, así nadie saca el de otro pidiendo muchos desde muchas redes; se recuerdan solo los ya usados, hasta que vencen.
Códigos para vincular en espera, hasta 1000: pasado eso se va el más viejo. **No se cuentan intentos por enlace:** una firma no se adivina.

### 5. Encabezados

| Encabezado | De quién |
|---|---|
| `Strict-Transport-Security` | La aplicación, en todo el sitio (ADR-0068 §1) |
| El paso de HTTP a HTTPS | El servidor web de adelante |
| `Cache-Control: no-store`, `X-Robots-Tag: noindex, nofollow, noarchive`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` | La aplicación (`privatePageHeaders`), en la página y en cada respuesta |
| `Content-Security-Policy` con `default-src 'none'`: solo sus propios archivos, y `frame-ancestors 'none'` | La aplicación. La del resto del sitio va solo donde no hay una propia, y lo mismo con `Referrer-Policy` |
| `Content-Disposition: attachment; filename="recibo.pdf"` | La aplicación, con el PDF: el nombre no dice de quién es |

La página lleva además, adentro, su CSP y su `Referrer-Policy`: valen aunque el servidor tenga un `site.caddy` de antes de esta decisión, que pisa las dos. Lo único que falta ahí es
`frame-ancestors 'none'` (rige `'self'`: ningún otro sitio la muestra), hasta volver a correr el instalador.

Caddy no registra los pedidos (`site.caddy` no tiene `log`); otro servidor web puede hacerlo. Tampoco ahí queda el token: no va en la dirección.

### 6. Qué queda y dónde
- **Fuera de las copias:** `payslip_phone` y `payslip_link` son técnicas (`tableKinds.ts`), como `passkey`. Ninguna copia las lleva, tampoco a preproducción. Después de restaurar hay que
  vincular otra vez y mandar otra vez: un celular desvinculado después de la copia no vuelve.
- **El *service worker* no toca `/recibo`** ni guarda sus archivos.
- **CUIL cambiado:** puede ser otra persona. Se borran sus celulares y terminan sus enlaces.
- **Dejó de trabajar:** el celular y los enlaces siguen, para que abra sus últimos recibos. Se desvincula a mano.
- **Empleado borrado** (solo sin recibos emitidos): se borran sus celulares.

### 7. Si cambia el dominio
**Las llaves de acceso son del dominio y no se mudan.** Con otro dominio, los enlaces mandados no abren y **cada empleado vincula su celular otra vez, en persona**; lo mismo pasa con la huella
de Ingreso. Conviene fijar el dominio definitivo antes de vincular celulares en producción.

## Justificación
- **Seguridad:** hacen falta tres cosas a la vez, el correo, el celular vinculado y la persona. Quien entra a la casilla del negocio o a la del empleado no abre nada.
- **Facilidad de uso:** un botón y la huella, que la persona ya usa para desbloquear el celular.
- **KISS:** sin librerías nuevas ni temporizadores; una página y dos tablas.

## Lo que se pierde
- Sin celular vinculado no se manda por correo: se imprime o se descarga.
- Un empleado sin un celular con bloqueo de pantalla no lo puede usar.
- Una llave puede copiarse sola a otros dispositivos de la misma cuenta de Google o de Apple de la persona: también los abren.
- La huella puede ser la de otra persona que la registró en ese celular.
- Un PDF ya descargado no se retira.

## Se revisa si
- Se pide ver más de un recibo.
- Los empleados comparten celulares.
- Cambia el dominio.
