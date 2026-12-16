# ADR-0041 — CI/CD y versiones: despliegue de `main`, migraciones al arrancar y número de API

- **Estado:** Propuesto
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-17, RNF-18; ADR-0011, ADR-0015, ADR-0021, ADR-0032, ADR-0036, ADR-0040
- **Revisa:** ADR-0011 (punto 2, publicación en GitHub Pages)

## Contexto
ADR-0011 corre la revisión en cada PR y publica el frontend en GitHub Pages. Con backend: hay que
desplegar `main` en la VPS sin corte (RNF-17, ADR-0032), correr las migraciones y convivir con
dispositivos que todavía tienen la versión anterior abierta (se actualizan al abrir, ADR-0036).

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Migraciones | **Al arrancar la instancia nueva**, antes de atender | Un solo paso; la instancia vieja sigue sirviendo mientras tanto | La instancia vieja corre sobre el esquema nuevo (por eso solo aditivas en la ventana, ADR-0021) |
| | Paso aparte del workflow | Visible en el registro | Un paso más que puede quedar a medias |
| Cliente viejo | **Número de API compatible hacia atrás una versión** | Los cambios aditivos no molestan; solo un cambio que rompe obliga a recargar | Hay que acordarse de subir el número |
| | Recargar siempre que cambie el build | Simple | Recargas sin necesidad, a veces en medio de una venta |
| Versiones | **El commit desplegado** | Nada que mantener | No hay números «lindos» |
| | Versiones semánticas con *releases* | Conocido | Trabajo sin usuarios externos que lo pidan |

## Decisión
1. **Workflows:** `ci.yml` (lint, tipos, formato, `pnpm test`, build y tamaño) en cada PR;
   `visual.yml` (ADR-0016); `preview.yml` (ADR-0040); `deploy.yml` al entrar un PR en `main`
   (ADR-0032). GitHub avisa por correo si uno falla.
2. **Migraciones:** las corre la instancia nueva al arrancar, en una transacción, antes de pasar el
   chequeo de salud. Si fallan, no arranca y la vieja sigue (el despliegue queda en rojo). Las
   destructivas, fuera de la ventana (ADR-0021).
3. **Compatibilidad:** `src/shared/api-version.ts` tiene un número. El cliente lo manda en cada pedido
   (`X-Api-Version`); el servidor acepta el actual y el anterior. Con uno más viejo responde 426 y el
   cliente recarga **al terminar la venta en curso** (ADR-0036). Regla de PR: un cambio que rompe el
   contrato sube el número; se prefiere agregar campos opcionales.
4. **Volver atrás:** `deploy.yml` se puede correr a mano con un commit anterior; como las migraciones de
   la ventana son aditivas, el código viejo corre sobre el esquema nuevo.
5. **Publicación:** el frontend de `main` lo sirve Caddy (ADR-0032); GitHub Pages deja de usarse.

## Justificación
- **Agentes:** cuatro workflows con un propósito cada uno; una regla de versión en un archivo.
- **RNF-17:** sin corte y sin recargas a mitad de una venta.

## Lo que se pierde
- Un cambio que rompe el contrato y no sube el número se descubre en uso; lo cubre la revisión del PR.
- **Se revisa si** un despliegue falla por una migración dos veces en un mes.
