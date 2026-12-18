# ADR-0041 — CI/CD y versiones: despliegue de `main`, migraciones al arrancar y número de API

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RF-GE-04; RNF-17, RNF-18, RNF-27; ADR-0011, ADR-0015, ADR-0016, ADR-0021,
  ADR-0032, ADR-0036

## Contexto
Cada PR pasa la revisión automática (ADR-0011) y cada rama se publica en GitHub Pages (ADR-0015). `main`
se despliega en la VPS (ADR-0032): hoy una sola instancia, con un corte corto (ambiente de pruebas,
RNF-17). Hay que correr las migraciones y convivir con dispositivos que todavía tienen abierta la versión
anterior (se actualizan al abrir, ADR-0036).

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
1. **Workflows:** revisión, pruebas visuales y publicación de cada rama en GitHub Pages con los datos
   inventados del frontend (ADR-0011, ADR-0015, ADR-0016); la revisión incluye el backend. `deploy.yml`
   (punto 6) despliega y no sabe de proveedores. GitHub avisa por correo si uno falla.
2. **Migraciones:** las corre la instancia nueva al arrancar, en una transacción, antes de pasar el
   chequeo de salud. Si fallan, `deploy/switch.sh` vuelve a arrancar la versión anterior con la copia de
   la base y el despliegue queda en rojo. En producción, las destructivas van fuera de la ventana (ADR-0021).
3. **Compatibilidad:** `src/shared/api-version.ts` tiene un número. El cliente lo manda en cada pedido
   (`X-Api-Version`); el servidor acepta el actual y el anterior. Con uno más viejo responde 426: el
   cliente muestra «Hay una versión nueva» con «Actualizar», guarda la venta en curso en
   `sessionStorage`, recarga y la recupera (RF-GE-04, ADR-0036). Regla de PR: un cambio que rompe el
   contrato sube el número; se prefiere agregar campos opcionales.
4. **Volver atrás:** el administrador corre `deploy/switch.sh <commit>` por SSH (el aviso de despliegue
   nunca elige la versión, ADR-0032). En producción el código viejo corre sobre el esquema nuevo (migraciones aditivas
   en la ventana); en pruebas, después de una migración destructiva puede no correr (se acepta: los datos
   son de prueba).
5. **Publicación:** en la VPS, el frontend de `main` lo sirve la instancia, detrás de Caddy (ADR-0032).
6. **Imagen y workflow de despliegue:**
   - `deploy/Dockerfile`: imagen base **la más chica que sirva** para Node LTS (se comparan al escribirlo;
     `image.bytes` ≤ 250 MB, medido en CI), **fijada por digest**; corre como `USER node`; recibe
     `VERSION=<commit>` al construir y `/api/health` la informa; `HEALTHCHECK` propio; incluye el build de
     Vite (frontend ya comprimido y backend en un archivo, ADR-0020).
   - `deploy.yml` corre con `workflow_run` **solo cuando la revisión de `main` terminó bien**, en un
     runner **ARM nativo** de GitHub; acciones de terceros **fijadas por el SHA de su commit**; permisos
     del `GITHUB_TOKEN` limitados a `contents: read` y `packages: write`; caché de build de GitHub Actions
     (`type=gha`). Construye y publica la imagen en GHCR, etiquetada con el commit, avisa al servidor
     por su tema secreto de ntfy y espera que `/api/health` informe el commit (ADR-0032 §4). En la VPS la baja Podman (ADR-0045).
   - Las pruebas y dónde corre cada una: ADR-0046.

## Justificación
- **Seguridad:** el workflow tiene los permisos justos y no ejecuta acciones que puedan cambiar sin aviso;
  la imagen no corre como root.
- **Disponibilidad (RNF-17):** una recarga obligada no pierde la venta en curso; sin corte desde producción.
- **Agentes:** un workflow nuevo con un solo propósito; una regla de versión en un archivo.
- **Disco (RNF-27):** la imagen base más chica que sirva.

## Lo que se pierde
- El proceso de actualización es complejo.
- Un cambio que rompe el contrato y no sube el número se descubre en uso; lo cubre la revisión del PR.

## Se revisa si
Se termina el MVP (revisión a fondo del proceso de actualización, pedida por el responsable), o un
despliegue falla por una migración dos veces en un mes.
