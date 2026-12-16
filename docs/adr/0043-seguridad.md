# ADR-0043 — Seguridad: servidor cerrado, cabeceras estrictas, cookies `__Host-` y pocas dependencias

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Nota (2026-12-16, aprobado por el responsable, SI):** se suman el endurecimiento del contenedor,
  las reglas de Caddy por ruta y los chequeos `secretlint` y `pnpm audit` (puntos 3, 5, 7 y 8). Ideas
  tomadas del proyecto anterior cancelado (las ideas, no su texto ni sus datos).
- **Requerimientos relacionados:** RNF-01, RNF-16, RNF-22, RNF-24; ADR-0021, ADR-0025, ADR-0028, ADR-0031, ADR-0032

## Contexto
El servidor está en internet, el repositorio es **público** y guarda datos de clientes (RNF-22). Ya
decidido: base con permisos 600 (ADR-0021), entradas validadas con Valibot (ADR-0028), sesiones con
hash en la base (ADR-0031), secretos fuera del repositorio (ADR-0032), muestras anonimizadas en los
*issues* (ADR-0025). Falta cerrar el resto con el menor trabajo.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Parches del sistema | **`unattended-upgrades` solo de seguridad, sin reinicio automático** | Parches sin intervención | Es un temporizador del sistema operativo. Justificado (RNF-28): las alternativas por eventos (parches en cada despliegue, que exige dar permisos de administrador al usuario de la aplicación, o al correr el script a mano, que deja vulnerabilidades abiertas semanas) empeoran la seguridad, criterio 1. Aprobado por el responsable (2026-12-16) |
| | Actualizar a mano al correr `deploy/oracle/install.sh` | Sin temporizadores | Los parches esperan a que alguien se acuerde |
| Dependencias | **Dependabot solo de seguridad** + versiones exactas y `pnpm-lock.yaml` | Avisa con un PR solo cuando hay un problema | — |
| | Dependabot de todas las versiones | Todo al día | Muchos PRs sin valor |
| CSRF | **Cookie `SameSite=Lax` + chequeo de `Origin` en cada `POST`** | Dos líneas; sin tokens | — |
| | Tokens CSRF | Clásico | Código en cada formulario |

## Decisión
1. **Máquina** (compartida con otra aplicación, ADR-0032):
   - SSH **ya** está como se pide: sin `root` ni contraseñas, clave y segundo factor, un solo usuario
     administrador. Es una **preferencia** del responsable (OK), no una regla fija: se puede sumar otro
     usuario si un ADR lo justifica técnicamente. Hoy no hace falta: el despliegue llega por un webhook
     firmado, no por SSH (ADR-0032).
   - Firewall (Oracle y el de la máquina): hacia internet, solo 22, 80 y 443, más lo que ya usa el acceso
     privado de administración. Las reglas **se agregan sin reemplazar** las existentes, para que la otra
     aplicación y el acceso privado sigan andando; se prueban las dos aplicaciones después de cada cambio.
   - Ferrebress no abre puertos hacia afuera: su contenedor y el socket del webhook escuchan solo en
     `127.0.0.1`.
   - Contenedor sin privilegios: `no-new-privileges`, `--cap-drop ALL`, usuario `node`, topes de CPU,
     memoria y registros (ADR-0032).
   - **Acciones recomendadas al responsable** (no las hace el script): que el servicio de impresión
     (`cupsd`) deje de escuchar en todas las interfaces o se desactive, y desactivar los servicios que no
     se usan (`ModemManager`; `iscsid` si no hay volúmenes iSCSI conectados).
2. **Parches:** `unattended-upgrades` solo de seguridad, sin reiniciar; los reinicios por kernel, a mano
   fuera de la ventana (aprobado por el responsable). Ubuntu lo trae: se verifica que esté activo solo
   para seguridad y sin reinicio automático. Las imágenes de Ferrebress toman los parches de Node y de su
   base en cada despliegue.
3. **Caddy** (`deploy/ferrebress.caddy`):
   - cabeceras: HSTS; CSP `default-src 'self'` (con `wasm-unsafe-eval` para el lector de
   códigos en Windows, ADR-0035; `img-src 'self' blob: data:`), `frame-ancestors 'none'`,
   `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`,
   `Permissions-Policy: camera=(self)` (y el resto de los permisos, apagados);
   - la IP del cliente: Caddy es el borde y pone la suya; el backend solo la toma del encabezado que
     manda Caddy (proxy de confianza: `127.0.0.1`), nunca de lo que diga el cliente;
   - `/api/events` con `flush_interval -1`, para que los eventos de SSE salgan enseguida (ADR-0030);
   - tamaño máximo del cuerpo por ruta: fotos 5 MB, planillas 20 MB, `/_deploy` vacío, el resto
     100 KB.
4. **Cookies:** `__Host-session`, `HttpOnly`, `Secure`, `SameSite=Lax`; cada `POST` verifica que
   `Origin` sea el propio dominio.
5. **Límites:** el tamaño por ruta lo corta Caddy (punto 3) y el backend lo vuelve a verificar; intentos de ingreso
   limitados por IP en memoria de la instancia; archivos subidos verificados por su contenido (WebP,
   planillas) y servidos con su tipo fijo.
6. **Repositorio público:** *secret scanning* y *push protection* de GitHub activados; ningún dato real
   en *issues* ni en pruebas.
7. **Dependencias:** versiones exactas, lockfile, Dependabot solo de seguridad; cada dependencia nueva
   se justifica en su ADR. `pnpm audit --prod` dentro de `pnpm check`.
8. **Secretos en el código:** `secretlint` (licencia MIT, se verifica al sumarlo) dentro de
   `pnpm check`, además del *push protection* de GitHub.

## Justificación
- **KISS:** casi todo es configuración de piezas ya elegidas (Caddy, Podman sin root, GitHub).
- **Agentes:** las reglas viven en `deploy/ferrebress.caddy`, un middleware y los scripts de `deploy/`
  (lo del firewall, en `deploy/oracle/`).

## Lo que se pierde
- `unattended-upgrades` agrega un temporizador del sistema operativo.
- El límite de intentos se reinicia al desplegar.
- **Se revisa si** aparece un aviso de seguridad de Dependabot sin resolver por más de una semana.
