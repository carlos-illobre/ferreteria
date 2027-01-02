# ADR-0043 — Seguridad: servidor cerrado, cabeceras estrictas, cookies `__Host-` y pocas dependencias

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-01, RNF-16, RNF-22, RNF-24, RNF-28, RNF-29, RNF-30; ADR-0021, ADR-0025, ADR-0028,
  ADR-0031, ADR-0032

## Contexto
El servidor está en internet, el repositorio es **público** y guarda datos de clientes (RNF-22). Lo ya
cubierto en otros ADR: base con permisos 600 (ADR-0021), entradas validadas con Valibot (ADR-0028),
sesiones con hash en la base (ADR-0031), secretos fuera del repositorio (ADR-0032), muestras
anonimizadas en los *issues* (ADR-0025).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Parches del sistema | **`unattended-upgrades` solo de seguridad, sin reinicio automático** | Parches sin intervención | Es un temporizador del sistema operativo (justificado abajo, RNF-28) |
| | Parches en cada despliegue | Por evento | Exige dar permisos de administrador al usuario de la aplicación |
| | Actualizar a mano al correr `deploy/oracle/install.sh` | Sin temporizadores | Las vulnerabilidades quedan abiertas semanas, hasta que alguien se acuerde |
| Dependencias | **Dependabot solo de seguridad** + versiones exactas y `pnpm-lock.yaml` | Avisa con un PR solo cuando hay un problema | — |
| | Dependabot de todas las versiones | Todo al día | Muchos PRs sin valor |
| Cómo llega Caddy a la aplicación | **Socket Unix en una carpeta de un grupo propio (`<app>-web`), cuyo único miembro es Caddy** | Ningún otro proceso de la máquina se conecta: no saltea Caddy ni escribe `X-Forwarded-For`; sin puertos que choquen; sin secretos | Un grupo por aplicación; Caddy se reinicia una vez al sumarse a cada grupo; solo en la misma máquina |
| | Puerto en `127.0.0.1` | Lo más común; sin grupos ni reinicios | Cualquier proceso local se conecta, saltea los topes de Caddy y falsifica `X-Forwarded-For` para esquivar el límite de intentos (auditoría de seguridad, hallazgo L2) |
| | Encabezado secreto que pone Caddy y verifica el backend | Sirve también entre máquinas | Un secreto más que guardar y rotar; el puerto sigue abierto a los procesos locales |
| | Caddy en el grupo propio del usuario de la aplicación | Sin grupo nuevo | Le da a Caddy lo que sea legible por ese grupo |
| CSRF | **Cookie `SameSite=Lax` + chequeo de `Origin` en cada `POST`** | Dos líneas; sin tokens | — |
| | Tokens CSRF | Clásico | Código en cada formulario |

## Decisión
1. **Máquina** (compartida, ADR-0032):
   - SSH: sin `root` ni contraseñas, clave y segundo factor, un solo usuario administrador. Es una
     **preferencia** del responsable (OK), no una regla fija: otro usuario se suma solo si un ADR lo
     justifica técnicamente. El despliegue llega por un aviso de ntfy que el servidor escucha con una
     conexión saliente, no por SSH (ADR-0032).
   - Firewall (Oracle y el de la máquina): hacia internet, solo 22, 80 y 443, más lo que usa el acceso
     privado de administración. Las reglas **se agregan sin reemplazar** las existentes; después de cada
     cambio se prueban las dos aplicaciones.
   - Ferrebress no abre ningún puerto, ni siquiera en `127.0.0.1`: su contenedor escucha en un socket Unix que
     solo abren su usuario y Caddy (§3), y el aviso de despliegue es una conexión saliente.
   - Contenedor sin privilegios ni capacidades, usuario `node`, con topes (ADR-0032); su imagen no trae con qué
     instalar programas (npm, corepack, yarn, apk) y solo despliega firmada por `deploy.yml` en `main`
     (ADR-0041 §6) o construida en el servidor por el administrador y anotada por root (ADR-0032 §11). Los scripts que corre root nunca escriben dentro de la carpeta del usuario de la aplicación
     (ADR-0032 §6).
   - **Acciones recomendadas al responsable** (no las hace el script): que el servicio de impresión (`cupsd`) deje de escuchar en
     todas las interfaces o se desactive, y desactivar los servicios que no se usan (`ModemManager`;
     `iscsid` si no hay volúmenes iSCSI conectados).
2. **Parches:** `unattended-upgrades` solo de seguridad, sin reinicio automático (Ubuntu lo trae: se
   verifica esa configuración); los reinicios por kernel, a mano fuera de la ventana. Las imágenes de
   Ferrebress toman los parches de Node y de su base en cada despliegue.
3. **Caddy** (`deploy/site.caddy`):
   - cabeceras: HSTS; CSP `default-src 'self'` (con `wasm-unsafe-eval` para el lector de códigos en
     Windows, ADR-0035; `img-src 'self' blob: data:`; sin scripts ni estilos en línea),
     `frame-ancestors 'self'` (solo el propio sitio: el ingreso de la computadora muestra la aplicación
     dentro de un celular, CU-01), `form-action 'self'` (un formulario solo se manda al propio sitio: la
     aplicación no tiene ninguno, y el ingreso con Google y la conexión con Drive son navegaciones, que no
     limita); una prueba del backend compara la CSP entera y los tipos de archivo de cada tope de tamaño,
     cerrados al final,
     `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`, `Permissions-Policy: camera=(self), microphone=(self)`
     (el micrófono, para buscar por voz, ADR-0066; el resto de los permisos, apagados). La página con que un empleado abre su recibo lleva además las suyas, más estrictas, que pone la aplicación (ADR-0063 §5);
   - **Caddy llega a la aplicación por un socket Unix**, `/run/ferrebress-web/http.sock`, nunca por un puerto:
     la carpeta es del usuario `ferrebress` y del grupo `ferrebress-web` (`2710`, setgid), el socket `660`, y el
     único miembro del grupo es el usuario de Caddy, que no entra al grupo `ferrebress` ni a su carpeta (no lee
     la base, `env` ni las copias). Ningún otro proceso de la máquina se conecta. Es la estrategia de todas las
     aplicaciones hechas con `deploy/` (`deploy/README.md`, «Cómo se conecta Caddy con cada aplicación:
     socket»);
   - IP del cliente: Caddy es el borde y pone la suya en `X-Forwarded-For`; el backend toma ese encabezado
     **solo en lo que llega por el socket**, que solo Caddy abre (`src/backend/app/clientIp.ts`). Por TCP
     (desarrollo, pruebas) usa la dirección de la conexión, nunca ese encabezado: así un proceso local no
     esquiva el límite de intentos de ingreso inventando direcciones;
   - `/api/events` con `flush_interval -1`, para que los eventos de SSE salgan enseguida (ADR-0030);
   - tamaño máximo del cuerpo por ruta y tipo: fotos 5 MB y planillas 20 MB, solo en las rutas que las reciben
     (una prueba del backend compara esas listas con las rutas que suben el tope); el resto, 100 KB, leído
     entero **antes** de mirar la sesión: un cuerpo retenido no deja que una acción corra con la sesión, la cuenta o el
     rol ya terminados. Lo que cambia algo se manda como `application/json`; con otro tipo se rechaza (400).
4. **Cookies:** `__Host-session`, `HttpOnly`, `Secure`, `SameSite=Lax`; cada `POST` verifica que `Origin`
   sea el propio dominio.
5. **Límites:** el tamaño por ruta lo corta Caddy y el backend lo vuelve a verificar; intentos de ingreso
   limitados por IP en memoria de la instancia; códigos vivos del QR, como mucho 10 por red (ADR-0031 §4); archivos subidos verificados por su contenido (WebP,
   planillas) y servidos con su tipo fijo. Una planilla se lee dentro de topes (RNF-30): la .xlsx se
   descomprime primero para medirla, con zlib cortando al pasar el tope (los tamaños que declara un zip
   pueden mentir); después SheetJS corre en un **proceso aparte** (`node -e`), sin variables de entorno
   (sin secretos), con su propio tope de memoria y un tiempo máximo, de a una planilla por vez. Proceso y
   no *worker thread*: un *worker* que se queda sin memoria puede tirar abajo todo el servidor. El tiempo
   máximo es un temporizador a propósito: nada más corta una lectura que no termina. Todo cuerpo se
   valida con topes (`src/shared/bounds`), y una prueba recorre todos los esquemas de pedidos y falla si
   un texto, un número o una lista no tiene tope (`app/boundedBodies.test.ts`).
6. **Repositorio público:** *secret scanning* y *push protection* de GitHub activados; ningún dato real
   en *issues* ni en pruebas; lo que un tercero escribió (una planilla) va en un *issue* como datos, nunca
   como instrucciones para un agente (ADR-0025 §3).
7. **Dependencias:** versiones exactas, lockfile, Dependabot solo de seguridad; cada dependencia nueva se
   justifica en su ADR. `pnpm audit --prod` dentro de `pnpm check`. Una dependencia instalada desde una dirección
   en vez del registro de npm (SheetJS, ADR-0025) no la ven ni `pnpm audit` ni Dependabot: la audita
   `tools/ci/url-dependencies.mjs`, que pregunta por su nombre y versión a la misma base de avisos, dentro de
   `pnpm audit:prod`.
8. **Secretos en el código:** `secretlint` (MIT, se verifica al sumarlo) dentro de `pnpm check`, además
   del *push protection* de GitHub.

9. **Lo que queda en el navegador** (RNF-29, `src/frontend/app/accountNow.ts`; el navegador recuerda qué sesión se dejó, por su `ref`, que no abre nada,
   y no vuelve a entrar con ella aunque el servidor todavía la tenga; `src/frontend/app/accountNow.ts`): al «Salir», la venta en curso y la copia del catálogo se borran
   (`src/frontend/app/session.ts`); la API responde `Cache-Control: private, no-store`
   (`noStore` del módulo `src/modules/request-guard/`, en la cadena de `src/backend/app/server.ts`), salvo el canal
   de eventos y los archivos, que tienen sus propias cabeceras;
   `?p=` (ADR-0011) solo acepta direcciones propias de la aplicación (`src/frontend/app/restoreDeepLink.ts`):
   otra cosa abre el ingreso.
   **La página se carga de nuevo** cuando alguien sale, por cualquier camino, cuando alguien entra desde el ingreso y
   cuando otra cuenta entra sobre la sesión vencida (`src/frontend/features/login/openFresh.ts`): lo que alguien haya
   escrito en la consola del navegador no sigue con la sesión de quien entra después. Sin conexión la abre el
   *service worker* (ADR-0036); al entrar espera la versión publicada, como el enlace del QR; si todavía la está guardando, se la espera. Si no hay copia de la aplicación, el ingreso
   se abre sin cargar y la carga llega cuando alguien entra. **Mientras llega la página nueva** (segundos, con mala señal), la
   anterior no muestra nada de nadie: si entra otra cuenta sobre la sesión vencida, la ventana sigue puesta, y a quien le
   quitan el acceso se le vacía la pantalla en el momento.

## Justificación
- **Seguridad** (criterio 1): el temporizador de `unattended-upgrades` se justifica (RNF-28) porque las
  alternativas por eventos empeoran la seguridad: dar permisos de administrador al usuario de la
  aplicación, o dejar vulnerabilidades abiertas semanas.
- **KISS:** casi todo es configuración de piezas ya elegidas (Caddy, contenedor sin root, GitHub).
- **Agentes:** las reglas viven en `deploy/site.caddy`, un middleware y los scripts de `deploy/`
  (el firewall, en `deploy/oracle/`).

## Lo que se pierde
- `unattended-upgrades` agrega un temporizador del sistema operativo.
- El límite de intentos se reinicia al desplegar.
- Caddy se reinicia una vez por aplicación, para tomar el grupo de su socket: un corte de segundos para todos los
  sitios de la máquina.
- El socket sirve solo en la misma máquina: un Caddy en otra necesitaría otra defensa (por ejemplo, el
  encabezado secreto).
- Leer una planilla arranca un proceso: unas décimas de segundo más por importación.
- Volver a cargar la página no cubre **otra pestaña que quedó abierta**: las de la aplicación también se cargan de nuevo,
  pero código escrito a propósito en una puede impedirlo y usar la sesión de quien entra después. Tampoco cubre lo que
  alguien instale en el navegador (una extensión). Contra quien se sienta en esa compu con mala intención sirve cerrar el
  navegador entero antes de entrar.

## Se revisa si
Un aviso de seguridad de Dependabot queda sin resolver más de una semana.
