# ADR-0022 — Acceso a datos con Kysely y migraciones en SQL

- **Estado:** Propuesto
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** ADR-0019, ADR-0021; Constitución art. 12

## Contexto
Hay que decidir cómo el código del backend escribe consultas, cómo se tipan los resultados y cómo
cambia el esquema. Los agentes tienen que ver el SQL que corre y no depender de código generado que
se desincroniza.

## Alternativas consideradas
| Alternativa | A favor | En contra |
|---|---|---|
| SQL a mano con el driver | Cero dependencias; SQL total | Resultados sin tipos (o casteados a mano): errores que TypeScript no ve |
| **Kysely** (constructor de consultas tipado) | Se lee como SQL; los resultados salen tipados; sin código generado ni motor aparte; estable; MIT | Hay que escribir la interfaz de tipos de las tablas además de las migraciones (dos lugares) |
| Drizzle | El esquema en TypeScript da tipos y migraciones a la vez | Sigue en 0.x con la 1.0 en beta hace mucho: cambios que rompen; la generación de migraciones es «magia» que hay que revisar |
| Prisma | Muy productivo | Motor y cliente generados; esquema en un lenguaje propio; más peso y más magia |

Driver: **better-sqlite3** (síncrono, el más usado, binarios para Linux ARM) frente a `node:sqlite`
(incluido en Node, todavía sin estabilidad garantizada y sin dialecto oficial de Kysely).

## Decisión
- **Kysely** sobre **better-sqlite3**.
- **Migraciones en archivos SQL** numerados en `src/backend/db/migrations/` (`0001-init.sql`…), que el
  servidor aplica solo al arrancar, en orden, dentro de una transacción. Nunca se edita una migración
  aplicada: se agrega otra.
- Los tipos de las tablas (`src/backend/db/schema.ts`) se escriben a mano, y una **prueba verifica que
  coinciden** con la base que dejan las migraciones (lee el esquema real de SQLite y lo compara). Así
  los dos lugares no se desincronizan sin que falle CI.
- Nada de capa «repositorio»: cada operación del caso de uso escribe su consulta (art. 12.4).

## Justificación
- **Agentes:** el SQL está a la vista en el archivo del caso de uso; los tipos los da Kysely; el
  desajuste entre tipos y esquema lo atrapa una prueba (art. 12.7), no la memoria del agente.
- **KISS:** sin generadores ni motores aparte.
- **Estabilidad:** Kysely y better-sqlite3 cambian poco.

## Lo que se pierde
- Escribir el tipo de cada tabla además de su migración (mitigado por la prueba de coincidencia).
- better-sqlite3 es nativo: se instala para ARM en la VPS (tiene binarios precompilados). Se revisa
  cuando `node:sqlite` sea estable y Kysely lo soporte.
