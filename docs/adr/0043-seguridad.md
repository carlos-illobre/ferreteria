# ADR-0043 — Seguridad: servidor cerrado, cabeceras estrictas, cookies `__Host-` y pocas dependencias

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-01, RNF-16, RNF-22, RNF-24; ADR-0021, ADR-0025, ADR-0028, ADR-0031, ADR-0032

## Contexto
El servidor está en internet, el repositorio es **público** y guarda datos de clientes (RNF-22). Ya
decidido: base con permisos 600 (ADR-0021), entradas validadas con Valibot (ADR-0028), sesiones con
hash en la base (ADR-0031), secretos fuera del repositorio (ADR-0032), muestras anonimizadas en los
*issues* (ADR-0025). Falta cerrar el resto con el menor trabajo.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Parches del sistema | **`unattended-upgrades` solo de seguridad, sin reinicio automático** | Parches sin intervención | Es un temporizador del sistema operativo (aprobado por el responsable) |
| | Actualizar a mano al correr `deploy/oracle/install.sh` | Sin temporizadores | Los parches esperan a que alguien se acuerde |
| Dependencias | **Dependabot solo de seguridad** + versiones exactas y `pnpm-lock.yaml` | Avisa con un PR solo cuando hay un problema | — |
| | Dependabot de todas las versiones | Todo al día | Muchos PRs sin valor |
| CSRF | **Cookie `SameSite=Lax` + chequeo de `Origin` en cada `POST`** | Dos líneas; sin tokens | — |
| | Tokens CSRF | Clásico | Código en cada formulario |

## Decisión
1. **Máquina** (compartida con otra aplicación, ADR-0032):
   - SSH **ya** está como se pide: sin `root` ni contraseñas, clave y segundo factor, un solo usuario
     administrador. La única excepción es el usuario de despliegue con comando forzado (ADR-0032), si el
     responsable la aprueba.
   - Firewall (Oracle y el de la máquina): hacia internet, solo 22, 80 y 443, más lo que ya usa el acceso
     privado de administración. Las reglas **se agregan sin reemplazar** las existentes, para que la otra
     aplicación y el acceso privado sigan andando; se prueban las dos aplicaciones después de cada cambio.
   - Ferrebress no abre puertos hacia afuera: sus contenedores escuchan solo en `127.0.0.1`.
   - **Acciones recomendadas al responsable** (no las hace el script): que el servicio de impresión
     (`cupsd`) deje de escuchar en todas las interfaces o se desactive, y desactivar los servicios que no
     se usan (`ModemManager`; `iscsid` si no hay volúmenes iSCSI conectados).
2. **Parches:** `unattended-upgrades` solo de seguridad, sin reiniciar; los reinicios por kernel, a mano
   fuera de la ventana (aprobado por el responsable). Ubuntu lo trae: se verifica que esté activo solo
   para seguridad y sin reinicio automático. Las imágenes de Ferrebress toman los parches de Node y de su
   base en cada despliegue.
3. **Cabeceras (Caddy):** HSTS; CSP `default-src 'self'` (con `wasm-unsafe-eval` para el lector de
   códigos en Windows, ADR-0035; `img-src 'self' blob: data:`), `frame-ancestors 'none'`,
   `X-Content-Type-Options: nosniff`, `Referrer-Policy: same-origin`,
   `Permissions-Policy: camera=(self)`.
4. **Cookies:** `__Host-session`, `HttpOnly`, `Secure`, `SameSite=Lax`; cada `POST` verifica que
   `Origin` sea el propio dominio.
5. **Límites:** tamaño máximo por pedido (5 MB con fotos, 100 KB el resto); intentos de ingreso
   limitados por IP en memoria de la instancia; archivos subidos verificados por su contenido (WebP,
   planillas) y servidos con su tipo fijo.
6. **Repositorio público:** *secret scanning* y *push protection* de GitHub activados; ningún dato real
   en *issues* ni en pruebas.
7. **Dependencias:** versiones exactas, lockfile, Dependabot solo de seguridad; cada dependencia nueva
   se justifica en su ADR.

## Justificación
- **KISS:** casi todo es configuración de piezas ya elegidas (Caddy, Docker sin root, GitHub).
- **Agentes:** las reglas viven en `deploy/ferrebress.caddy`, un middleware y los scripts de `deploy/`
  (lo del firewall, en `deploy/oracle/`).

## Lo que se pierde
- `unattended-upgrades` agrega un temporizador del sistema operativo.
- El límite de intentos se reinicia al desplegar.
- **Se revisa si** aparece un aviso de seguridad de Dependabot sin resolver por más de una semana.
