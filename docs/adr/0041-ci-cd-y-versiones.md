# ADR-0041 — CI/CD y versiones: despliegue de `main`, migraciones al arrancar y número de API

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Nota (2026-12-16, aprobado por el responsable, SI):** el despliegue se dispara con un webhook
  firmado (ADR-0032) y se fijan la imagen y el workflow (puntos 1 y 6). Ideas tomadas del proyecto
  anterior cancelado (las ideas, no su texto ni sus datos).
- **Nota (2026-12-16, ADR-0044 y ADR-0045 aprobados):** la imagen base es **la más chica que sirva**
  para Node LTS (se compara al escribir el `Dockerfile`; `image.bytes` ≤ 250 MB, medido en CI). La
  imagen se construye en GitHub y en la VPS la baja **Podman** (`deploy/switch.sh`, ADR-0032).
- **Requerimientos relacionados:** RNF-17, RNF-18; ADR-0011, ADR-0015, ADR-0021, ADR-0032, ADR-0036

## Contexto
ADR-0011 corre la revisión en cada PR y ADR-0015 publica cada rama en GitHub Pages. Con backend: hay que
desplegar `main` en la VPS (ADR-0032; hoy una sola instancia, con un corte corto: es un ambiente de
pruebas, RNF-17), correr las migraciones y convivir con
dispositivos que todavía tienen la versión anterior abierta (se actualizan al abrir, ADR-0036).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Migraciones | **Al arrancar la instancia nueva**, antes de atender | Un solo paso; en producción, la vieja sigue sirviendo mientras tanto | En producción, la vieja corre sobre el esquema nuevo (por eso solo aditivas en la ventana, ADR-0021) |
| | Paso aparte del workflow | Visible en el registro | Un paso más que puede quedar a medias |
| Cliente viejo | **Número de API compatible hacia atrás una versión** | Los cambios aditivos no molestan; solo un cambio que rompe obliga a recargar | Hay que acordarse de subir el número |
| | Recargar siempre que cambie el build | Simple | Recargas sin necesidad, a veces en medio de una venta |
| Versiones | **El commit desplegado** | Nada que mantener | No hay números «lindos» |
| | Versiones semánticas con *releases* | Conocido | Trabajo sin usuarios externos que lo pidan |

## Decisión
1. **Workflows:** los que ya existen siguen igual (revisión, pruebas visuales y publicación de cada
   rama en GitHub Pages con los datos inventados del frontend, ADR-0011, ADR-0015, ADR-0016); la
   revisión suma el backend. Se agrega `deploy.yml` (punto 6), que no sabe de proveedores. GitHub avisa
   por correo si uno falla. Las pruebas del backend se definen en la etapa de construcción.
2. **Migraciones:** las corre la instancia nueva al arrancar, en una transacción, antes de pasar el
   chequeo de salud. Si fallan, `deploy/switch.sh` vuelve a arrancar la versión anterior y el despliegue
   queda en rojo. En producción, las destructivas, fuera de la ventana (ADR-0021).
3. **Compatibilidad:** `src/shared/api-version.ts` tiene un número. El cliente lo manda en cada pedido
   (`X-Api-Version`); el servidor acepta el actual y el anterior. Con uno más viejo responde 426 y el
   cliente recarga **al terminar la venta en curso** (ADR-0036). Regla de PR: un cambio que rompe el
   contrato sube el número; se prefiere agregar campos opcionales.
4. **Volver atrás:** el administrador corre `deploy/switch.sh <commit>` por SSH (el webhook nunca elige
   la versión, ADR-0032). En producción, como las
   migraciones de la ventana son aditivas, el código viejo corre sobre el esquema nuevo; en pruebas,
   después de una migración destructiva puede no correr (se acepta: los datos son de prueba).
5. **Publicación:** el frontend de `main` lo sirve la instancia en la VPS, detrás de Caddy (ADR-0032);
   las vistas previas de cada rama siguen en GitHub Pages (ADR-0015).
6. **Imagen y workflow de despliegue:**
   - `deploy/Dockerfile`: imagen base **fijada por digest**; corre como `USER node` (sin privilegios);
     recibe `VERSION=<commit>` al construir y `/api/health` la informa; `HEALTHCHECK` propio; incluye el
     build de Vite (frontend ya comprimido y backend en un archivo, ADR-0020).
   - `deploy.yml` corre con `workflow_run` **solo cuando la revisión de `main` terminó bien**; en un
     runner **ARM nativo** de GitHub; acciones de terceros **fijadas por el SHA de su commit**; permisos
     del `GITHUB_TOKEN` limitados a `contents: read` y `packages: write`; caché de build de GitHub
     Actions (`type=gha`). Construye y publica la imagen en GHCR, etiquetada con el commit, y después
     manda el webhook firmado (ADR-0032).

## Justificación
- **Agentes:** un workflow nuevo con un solo propósito; una regla de versión en un archivo.
- **Seguridad:** el workflow tiene los permisos justos y no ejecuta acciones que puedan cambiar sin
  aviso; la imagen no corre como root.
- **RNF-17:** sin recargas a mitad de una venta; sin corte desde producción.

## Lo que se pierde
- El proceso de actualización es complejo: **se revisa a fondo al terminar el MVP** (pedido del
  responsable).
- Un cambio que rompe el contrato y no sube el número se descubre en uso; lo cubre la revisión del PR.
- **Se revisa si** un despliegue falla por una migración dos veces en un mes.
