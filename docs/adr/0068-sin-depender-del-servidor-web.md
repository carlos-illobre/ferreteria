# ADR-0068 — La aplicación no depende del servidor web que tenga adelante

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2027-01-02
- **Requerimientos relacionados:** RNF-18, RNF-22, RNF-30, RNF-34; ADR-0028, ADR-0030, ADR-0032, ADR-0043, ADR-0063

## Contexto
Caddy está solo en la VPS de hoy. En otra se usa lo que esa máquina recomiende: nginx, Traefik, el proxy de un panel o un
balanceador (decisión del responsable). Las cabeceras de seguridad, los topes de tamaño y la compresión vivían en
`deploy/site.caddy`: con otro servidor web había que escribirlos de nuevo, y olvidarse de uno no se notaba.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Quién pone cabeceras, topes y compresión | **La aplicación** | Un solo lugar, probado en cada PR; igual con cualquier servidor web | Node gasta algo de CPU en comprimir |
| | Una configuración por servidor web | Nada que cambiar en el código | Cuatro copias de las mismas reglas de seguridad, sin pruebas |
| | Llevar un proxy propio dentro del contenedor | Nada que cambiar en el código | Otro programa que actualizar, para lo que son pocas líneas |
| Compresión | **gzip, con lo que trae Hono** | Ninguna librería; lo aceptan todos | Algo más grande que brotli o zstd |
| | brotli o zstd | Menos datos | Código propio que mantener, para respuestas de pocos KB |
| Instalar con otro servidor web | **El socket de siempre, para el usuario de ese servidor web** | Nadie más de la máquina lo abre: nada que perder frente a Caddy | El servidor web tiene que saber usar un socket y volver a cargarse una vez |
| | **Un puerto de `127.0.0.1` que systemd pasa al socket** | Lo entiende cualquier servidor web; el contenedor, la salud y volver atrás no cambian | Cualquier programa de la máquina lo abre y puede inventar de dónde viene |
| | Publicar el puerto del contenedor | Una pieza menos | La dirección de quien se conecta se pierde en la red de Podman; dos formas de preguntar la salud |

## Decisión
1. **Cabeceras:** `src/shared/security/siteHeaders.ts` es el único lugar que las dice, y `src/backend/app/siteAnswer.ts` las pone en
   **todas** las respuestas: páginas, archivos, API, rechazos, errores y eventos. Donde la respuesta trae una propia, más estricta
   (`privatePageHeaders`, ADR-0063 §5), manda esa. `Strict-Transport-Security`, solo si la dirección del sitio es `https`. El *service
   worker* usa las mismas (ADR-0036 §6). Una respuesta de eventos lleva además `X-Accel-Buffering: no` y `no-transform`, para que nadie la
   retenga ni la comprima. Lo que se rechaza antes de llegar a la aplicación (400, 408, 431) también lleva las cabeceras, salvo
   `Strict-Transport-Security`: ahí no se sabe qué dirección se pidió (`earlyRefusals.ts`).
2. **Topes de tamaño:** los del servidor (`bodyLimit`, ADR-0043 §5) son los únicos. Cortan contando lo que llega, también sin
   `Content-Length`, con uno falso o en pedazos (`sentOverHttp.test.ts`). `site.caddy` queda en HTTPS y pasar el pedido; repite las cabeceras solo
   donde la aplicación no mandó ninguna (`?`), así vale también para una versión de antes, y nunca salen dos veces.
3. **Compresión:** el JSON de más de 1 KB sale con gzip (`compressJson.ts`). Nunca un flujo de eventos ni lo que ya está comprimido: el catálogo, las
   fotos y los archivos del build, que salen de él con brotli. **Una respuesta que puede llevar lo que abre algo** (ingreso, claves, correo, copias, la
   llave de lo guardado sin internet, el vínculo y el enlace del recibo) no se comprime, y `no-transform` le pide lo mismo a quien esté adelante: el
   tamaño de algo comprimido deja adivinar un secreto que viaja junto a un texto elegido por otro (BREACH).
4. **Dirección del cliente** (límites de intentos, actividad): `X-Forwarded-For` se cree solo si lo escribió alguien declarado:
   lo que llega por el socket, o por TCP desde `TRUSTED_PROXIES` (direcciones o redes, con coma; sin ella, nadie). Se lee de atrás
   para adelante y vale la primera que no es de un proxy declarado: lo que el cliente haya inventado queda antes. Un valor de `TRUSTED_PROXIES` que no es una
   dirección frena el arranque. Del encabezado se saca el puerto, y lo que no es una dirección cuenta como «unknown», uno solo para todos: nadie
   estrena límite inventando textos. Con un balanceador adelante: [deploy/README.md](../../deploy/README.md#con-otro-servidor-web).
5. **Dirección del sitio:** Caddy dejaba pasar solo la de la instalación; otro servidor web puede dejar pasar cualquiera, y el enlace de un
   recibo sale con la que se pidió. Con `SITE_HOSTS` (la pone el instalador) la aplicación contesta 421 a las demás. La salud, que se pregunta desde
   la máquina, no la mira.
6. **Tiempos:** una conexión sin uso se deja abierta 130 s, más que lo que la guardan los servidores web: si la cerrara antes la aplicación, un pedido recién
   mandado por ahí se perdería con un 502. Un pedido que no termina de llegar lo corta Node: 1 minuto para sus encabezados (16 KB como mucho) y 5 para todo.
7. **Instalar sin Caddy** (`deploy/install-web.sh`): `--sin-caddy <usuario>` le abre el socket al servidor web de la máquina en vez de a Caddy;
   `--sin-caddy <puerto>`, para el que no sabe usar un socket, abre `127.0.0.1:<puerto>`, que `systemd-socket-proxyd` pasa a ese mismo socket.
   Nunca otra dirección. La aplicación escucha siempre solo en su socket, así que `switch.sh`, volver atrás, la salud y `uninstall.sh` no
   cambian. El instalador no toca el servidor web: comprueba la salud y las cabeceras como las va a pedir él, y dice qué le falta hacer.
   El camino de antes (el sitio y el permiso de Caddy, el puerto) se saca al final, cuando el nuevo responde; si algo falla, se deshace el nuevo.
   Recuerda la elección; sin la opción, todo es como siempre, con Caddy. Dos instalaciones no comparten puerto ni dirección.

## Lo que sigue siendo del servidor web
HTTPS y su certificado, pasar de HTTP a HTTPS, HTTP/2, conservar el `Host`, escribir `X-Forwarded-For` y no poner un tope de tamaño
menor a 20 MB. Lista completa y ejemplo: [deploy/README.md](../../deploy/README.md).

## Justificación
- **Seguridad:** una regla que se olvida al cambiar de servidor web no protege. Ahora viaja con la imagen y la revisa cada PR.
- **KISS:** ninguna librería nueva, y `site.caddy` pasa de 90 líneas a 20.

## Lo que se pierde
- Con `--sin-caddy <puerto>`, un programa de la misma máquina puede esquivar el límite de intentos de ingreso inventando direcciones
  (el hallazgo L2 de la auditoría, que el socket cierra). El instalador lo avisa.
- nginx comprime sin mirar `no-transform` si se lo configuran para todo: el ejemplo lleva `gzip off`.
- Un pedido grande llega a Node antes de cortarse; lo que pasa del tope no se guarda.
- Las respuestas que pueden llevar un secreto viajan sin comprimir: son chicas.
- Volviendo a una versión de antes de esta, con el `site.caddy` de ahora, el JSON sale sin comprimir; lo demás anda igual.

## Se revisa si
`data.cellularPerMonth` pasa de 100 MB (comprimir con brotli) o comprimir pesa en la CPU del servidor (RNF-27).
