# ADR-0022 — Acceso a datos con Kysely, portable a PostgreSQL

- **Estado:** Aceptado (arquitectura)
- **Nota (2026-12-16, decisión del responsable):** la regla de migraciones que agregan (punto 3 de
  ADR-0021) y su parte del chequeo rigen desde producción, después del MVP.
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-26; ADR-0019, ADR-0021, ADR-0023; Constitución art. 12

## Contexto
Hay que decidir cómo el código del backend escribe consultas, cómo se tipan los resultados y cómo
cambia el esquema. Los agentes tienen que ver lo que corre y no depender de código generado. Además
(RNF-26, SI), todo lo que toca SQLite tiene que permitir **pasar a PostgreSQL rápido y sin riesgos**, y
eso se verifica con **chequeos estáticos**: el responsable decidió que **no** haya pruebas contra un
PostgreSQL real (ni en CI ni en otro lado) para no frenar el desarrollo. Supuesto (RNF-20):
`db.nonPortablePoints` ≤ 10.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Consultas | SQL a mano con el driver | Cero dependencias | Sin tipos; el SQL de cada motor se escribe a mano: no portable |
| | **Kysely** | Se lee como SQL; tipado; el mismo código genera SQL de SQLite o de PostgreSQL; sin código generado; MIT | Interfaz de tipos de las tablas escrita a mano |
| | Drizzle | Esquema en TypeScript da tipos y migraciones | 0.x con la 1.0 en beta hace mucho; migraciones generadas por diferencia |
| | Prisma | Productivo | Motor y cliente generados; más magia |
| Migraciones | Archivos SQL | El SQL a la vista | Un juego por motor, o SQL «común» que nadie verifica |
| | **Constructor de esquema de Kysely** (TypeScript) | Una migración sirve para los dos motores; lo que difiere queda en un solo módulo | El SQL exacto se ve corriendo la migración, no leyendo el archivo |
| Verificar «sin riesgos» | Confiar en las reglas escritas | Cero costo | Una regla sin herramienta es una sugerencia (art. 12.7) |
| | **Chequeos estáticos (ESLint y un chequeo de migraciones)** | Corren en segundos dentro de `pnpm check`; no frenan a nadie | No prueban el comportamiento en PostgreSQL |
| | Pruebas contra PostgreSQL (en cada PR, cada noche o a pedido) | Prueban el comportamiento real | **Descartado por el responsable:** frena el desarrollo |

Driver: **better-sqlite3** (estable, binarios para Linux ARM) frente a `node:sqlite` (sin estabilidad
garantizada ni dialecto oficial de Kysely).

## Decisión
1. **Todas las consultas pasan por Kysely.** Nada de capa «repositorio»: cada operación del caso de uso
   escribe su consulta (art. 12.4).
2. **Un único módulo no portable:** `src/backend/db/dialect.ts`. Ahí, y solo ahí, viven el SQL crudo
   (`sql` de Kysely), los PRAGMA de ADR-0021, la conversión de booleanos y todo lo propio de SQLite, cada
   función marcada `// non-portable: <equivalente en PostgreSQL>`. **ESLint** prohíbe importar `sql` de `kysely` y `better-sqlite3`/`pg` fuera de
   `src/backend/db/`. CI cuenta sus funciones (`db.nonPortablePoints`).
3. **Migraciones con el constructor de esquema de Kysely**, numeradas en
   `src/backend/db/migrations/`, aplicadas al arrancar. Solo usan los **tipos de columna permitidos**,
   que el módulo traduce a cada motor sin pérdida:
   | Tipo permitido | SQLite (tablas `STRICT`) | PostgreSQL |
   |---|---|---|
   | Identificador | `TEXT` (UUID v7 que genera la aplicación) | `text` |
   | Entero (montos, cantidades, ADR-0023) | `INTEGER` | `bigint` (el driver lo devuelve como número) |
   | Texto | `TEXT` | `text` |
   | Booleano | `INTEGER` 0/1, convertido a `boolean` al leer | `boolean` |
   | Instante | `TEXT` ISO 8601 UTC (`…T…Z`) | `timestamptz` |
   | Día del negocio | `TEXT` `AAAA-MM-DD` | `date` |
   | Datos estructurados (poco uso) | `TEXT` con JSON | `jsonb` |
   Prohibido: números con coma (`REAL`), autoincrementales (sin secuencias que reajustar al migrar),
   `rowid`, columnas sin tipo, `INSERT OR REPLACE` (se usa `onConflict`, que existe en los dos).
   Las tablas SQLite son `STRICT`: rechazan un valor del tipo equivocado, como PostgreSQL.
4. **Sin funciones de fecha ni de texto propias de un motor en las consultas:** el día y la hora del
   negocio se guardan en su columna al escribir (ADR-0023); la búsqueda compara contra una columna de
   texto ya normalizado (minúsculas, sin acentos), nunca con `LIKE` sin distinguir mayúsculas.
5. **Escrituras correctas con varios escritores**, aunque SQLite las ponga en fila:
   - sumas y restas con `UPDATE … SET stock = stock - ?` (nunca leer, calcular en JS y escribir);
   - cambios de estado condicionados (`UPDATE … WHERE status = 'sent'`) y se verifica la cantidad de
     filas tocadas;
   - números correlativos (pedido P-0045) con `UPDATE contador SET valor = valor + 1 RETURNING valor`;
   - si hay que leer antes de escribir (deuda, caja), la lectura usa `forUpdate()` del módulo: bloqueo
     de fila en PostgreSQL; en SQLite, las transacciones que escriben abren con `BEGIN IMMEDIATE`.
   Esta regla la cuida la revisión del PR (ESLint no puede detectar un «leer y después escribir»); va
   en `src/CONVENTIONS.md` con un ejemplo por caso.
6. **Tipos de las tablas** (`src/backend/db/schema.ts`) escritos a mano; una prueba (con SQLite en
   memoria) verifica que coinciden con la base que dejan las migraciones.
7. **Verificación (RNF-26), solo estática, dentro de `pnpm check`:**
   - ESLint: `sql` de Kysely, `better-sqlite3` y `pg` solo dentro de `src/backend/db/`;
   - chequeo de migraciones: solo los tipos de columna permitidos (punto 3), nada de `REAL`,
     autoincremento ni SQL crudo, y la regla de migraciones que agregan (ADR-0021);
   - CI cuenta las funciones de `dialect.ts` (`db.nonPortablePoints`).
   No hay pruebas contra PostgreSQL ni herramienta de copia: la copia se escribe el día que se migre
   (YAGNI).

## Justificación
- **Sin riesgos:** las reglas que se pueden verificar sin PostgreSQL tienen su herramienta (ESLint,
  chequeo de migraciones, tablas `STRICT`); lo no portable está contado y en un solo archivo.
- **Rápido:** sin secuencias que reajustar ni tipos que convertir a mano; migrar es escribir la versión
  PostgreSQL de `dialect.ts` y una copia tabla por tabla con el mismo código Kysely.
- **Agentes:** las consultas se escriben igual; lo raro está en un archivo marcado; los chequeos tardan
  segundos.
- **KISS:** se descartó abstraer el motor más allá de ese módulo; Kysely ya hace el resto.

## Lo que se pierde
- Funciones útiles de SQLite (`REAL`, autoincremento, funciones de fecha) no se usan.
- Sin pruebas en PostgreSQL, un error de comportamiento (por ejemplo, de concurrencia) recién aparece
  el día de la migración; lo acota el módulo único y la revisión de la regla del punto 5.
- UUID de texto ocupa más que un entero (irrelevante con estos volúmenes).
- **Se revisa si** `db.nonPortablePoints` > 10.
