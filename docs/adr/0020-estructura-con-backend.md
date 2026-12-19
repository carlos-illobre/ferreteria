# ADR-0020 — Estructura del backend dentro del repositorio

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** Constitución art. 12; ADR-0008, ADR-0019, [ADR-0047](0047-roles-y-permisos.md)

## Contexto
`src/backend/` sigue la regla de dependencias de ADR-0008. Falta cómo se organiza adentro, cómo importa
`src/shared`, cómo se compila y qué verifica `pnpm check`.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Un solo paquete**; backend por caso de uso en `src/backend/<feature>/` | Mismos nombres de carpeta en `frontend/features`, `shared` y `backend`; una sola configuración | Un `package.json` mezcla dependencias de los dos lados |
| pnpm workspaces (frontend, backend, shared como paquetes) | Dependencias separadas | Tres configuraciones más; YAGNI con un solo producto |
| Backend por capa (`routes/`, `services/`, `db/`) | Conocido | Un cambio de un CU toca 3 o 4 carpetas (art. 12.3) |
| Correr el código fuente con Node (sin compilar) | Sin paso de build | Node no resuelve los alias `@shared`; obliga a cambiar todos los imports |
| **Compilar a un archivo** con Vite (modo SSR/biblioteca, ya instalado) | Resuelve alias; despliega un archivo + dependencias nativas | Un paso de build más (lo corre CI) |

## Decisión
```
src/backend/
  app/            arranque, servidor HTTP, sesión, rutas registradas, tareas al arrancar
  db/             conexión, migraciones, tipos de la base y el único módulo no portable
                  (dialect.ts, ADR-0022)
  <feature>/      una carpeta por caso de uso, con los MISMOS nombres que src/frontend/features
    routes.ts       los pedidos del CU (un archivo por CU mientras entre en los límites)
    <action>.ts     cada operación que escribe (chargeSale.ts, receiveGoods.ts…)
    <feature>.test.ts
```
- Un solo paquete. Alias `@shared` y `@backend`. `backend` importa de `shared`, nunca de `frontend`. Una
  funcionalidad del backend no importa de otra: lo común sube a `app/` o `db/`, o a un módulo común declarado en `src/CONVENTIONS.md` (`reading/`, ADR-0034; `daily/`, ADR-0037). ESLint lo verifica.
- `backend` importa también los módulos reutilizables (`@modules/<módulo>/server` y `shared`); sus migraciones y
  los tipos de sus tablas entran al migrador y a `db/schema.ts` como los de una funcionalidad ([ADR-0047](0047-roles-y-permisos.md) §7).
- Los límites de `src/CONVENTIONS.md` (complejidad, largo, parámetros) rigen también en el backend.
- Build: Vite compila `src/backend/app/main.ts` a `dist/backend/main.js`; las dependencias nativas quedan
  externas.
- `src/CONVENTIONS.md` suma la sección del backend al construirlo, con la regla de `deploy/` (ADR-0032).
- `pnpm check` suma `secretlint` y `pnpm audit --prod` (ADR-0043) y dos chequeos propios en
  `tools/checks/`, de unas 20 líneas cada uno: que cada archivo de código empiece con su comentario de
  cabecera y que los enlaces de los documentos apunten a archivos que existen.

## Justificación
- **Agentes:** un caso de uso = `features/x`, `shared/x`, `backend/x`; nada de capas genéricas
  (repositorios, servicios) sin dos usos (art. 12.4); las reglas las verifican herramientas.
- **KISS y reutilización:** la misma herramienta de build que el frontend; un archivo para desplegar.

## Lo que se pierde
- Un solo `package.json`: una librería del servidor podría colarse en el cliente. Lo evitan la regla de
  dependencias y el control de peso (`pnpm size`).
