# ADR-0043 — Seguridad: servidor cerrado, cabeceras estrictas, cookies `__Host-` y pocas dependencias

- **Estado:** Propuesto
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
| Parches del sistema | **`unattended-upgrades` solo de seguridad, sin reinicio automático** | Parches sin intervención | Es un temporizador del sistema operativo: **pide el OK del responsable** |
| | Actualizar a mano al correr `deploy/install.sh` | Sin temporizadores | Los parches esperan a que alguien se acuerde |
| Dependencias | **Dependabot solo de seguridad** + versiones exactas y `pnpm-lock.yaml` | Avisa con un PR solo cuando hay un problema | — |
| | Dependabot de todas las versiones | Todo al día | Muchos PRs sin valor |
| CSRF | **Cookie `SameSite=Lax` + chequeo de `Origin` en cada `POST`** | Dos líneas; sin tokens | — |
| | Tokens CSRF | Clásico | Código en cada formulario |

## Decisión
1. **Máquina:** firewall de Oracle y `nftables` con solo 22, 80 y 443; SSH solo con clave, sin `root` ni
   contraseña; usuarios separados para el servicio y para el despliegue (ADR-0032).
2. **Parches:** `unattended-upgrades` solo de seguridad, sin reiniciar; los reinicios por kernel, a mano
   fuera de la ventana. Si el responsable no lo aprueba, se actualiza al correr `deploy/install.sh`.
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
- **KISS:** casi todo es configuración de piezas ya elegidas (Caddy, systemd, GitHub).
- **Agentes:** las reglas viven en el Caddyfile, un middleware y `deploy/install.sh`.

## Lo que se pierde
- `unattended-upgrades` agrega un temporizador del sistema (si se aprueba).
- El límite de intentos se reinicia al desplegar.
- **Se revisa si** aparece un aviso de seguridad de Dependabot sin resolver por más de una semana.
