# ADR-0020 — Estructura del repositorio con backend

- **Estado:** Aceptado (arquitectura)
- **Nota (2026-12-16, regla del responsable, SI):** todo lo del despliegue vive en `deploy/` (raíz del
  repositorio) y lo propio de cada proveedor en `deploy/<proveedor>/` (hoy `deploy/oracle/`); detalle
  en ADR-0032. La regla entra en `src/CONVENTIONS.md` con la sección del backend.
- **Nota (2026-12-16, aprobado por el responsable, SI):** `pnpm check` suma `secretlint` y
  `pnpm audit --prod` (ADR-0043) y dos chequeos propios en `tools/checks/`, de unas 20 líneas cada uno:
  que cada archivo de código empiece con su comentario de cabecera, y que los enlaces de los documentos
  apunten a archivos que existen. Ideas tomadas del proyecto anterior cancelado (las ideas, no su texto
  ni sus datos).
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** Constitución art. 12; ADR-0008, ADR-0019
- **Completa:** ADR-0008 (que dejó `src/backend/` reservado)

## Contexto
ADR-0008 reservó `src/backend/` y fijó la regla de dependencias. Falta decidir cómo se organiza
adentro, cómo importa `src/shared` y cómo se compila y corre.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| **Un solo paquete**; backend por caso de uso en `src/backend/<feature>/` | Mismos nombres de carpeta en `frontend/features`, `shared` y `backend`: un CU se trabaja leyendo tres carpetas con el mismo nombre; una sola configuración | Un `package.json` mezcla dependencias de los dos lados |
| pnpm workspaces (frontend, backend, shared como paquetes) | Dependencias separadas | Tres configuraciones más; YAGNI con un solo producto (ADR-0008) |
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
- Un solo paquete. Alias `@shared` y `@backend`. `backend` importa de `shared`; nunca de `frontend`.
  Una funcionalidad del backend no importa de otra: lo común sube a `app/` o `db/` (misma regla que
  ADR-0008). ESLint lo verifica.
- Mismos límites de `src/CONVENTIONS.md` (complejidad, largo, parámetros) para el backend.
- Build: Vite compila `src/backend/app/main.ts` a `dist/backend/main.js`; las dependencias nativas
  quedan externas.
- `src/CONVENTIONS.md` suma la sección del backend al construirlo, con la regla de `deploy/`: lo común
  del despliegue en `deploy/`, lo de un proveedor en `deploy/<proveedor>/` con su `README.md`; cambiar
  de proveedor es agregar una carpeta.

## Justificación
- **Agentes:** un caso de uso = `features/x`, `shared/x`, `backend/x`. Nada de capas genéricas
  (repositorios, servicios) sin dos usos (art. 12.4).
- **KISS y reutilización:** la misma herramienta de build que el frontend; un archivo para desplegar.

## Lo que se pierde
- Un solo `package.json`: una librería del servidor podría colarse en el cliente. Lo evita la regla de
  dependencias (el cliente nunca importa de `backend`) y el control de peso (`pnpm size`).
