# ADR-0022 — Acceso a datos con Kysely, portable a PostgreSQL

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-26; ADR-0019, ADR-0021, ADR-0023; Constitución art. 12

## Contexto
El backend necesita consultas tipadas y migraciones que los agentes lean sin código generado. Todo lo
que toca SQLite tiene que permitir pasar a PostgreSQL rápido y sin riesgos (RNF-26), verificado con
**chequeos estáticos**: no hay pruebas contra un PostgreSQL real (decisión del responsable: no deben
frenar el desarrollo). Supuesto (RNF-20): `db.nonPortablePoints` ≤ 10.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Consultas | SQL a mano con el driver | Cero dependencias | Sin tipos; SQL por motor: no portable |
| | **Kysely** | Se lee como SQL; tipado; el mismo código genera SQL de SQLite o de PostgreSQL; sin código generado; MIT | Interfaz de tipos de las tablas escrita a mano |
| | Drizzle | Esquema en TypeScript da tipos y migraciones | 0.x con la 1.0 en beta hace mucho; migraciones generadas por diferencia |
| | Prisma | Productivo | Motor y cliente generados; más magia |
| Migraciones | Archivos SQL | El SQL a la vista | Un juego por motor, o SQL «común» que nadie verifica |
| | **Constructor de esquema de Kysely** | Una migración sirve para los dos motores; lo que difiere queda en un módulo | El SQL exacto se ve corriendo la migración |
| Verificar | Confiar en las reglas escritas | Cero costo | Una regla sin herramienta es una sugerencia (art. 12.7) |
| | **Chequeos estáticos (ESLint y chequeo de migraciones)** | Segundos dentro de `pnpm check` | No prueban el comportamiento en PostgreSQL |
| | Pruebas contra PostgreSQL | Prueban el comportamiento real | Frenan el desarrollo (descartado por el responsable) |
| Driver | **better-sqlite3** | Estable; binarios para Linux ARM | — |
| | `node:sqlite` | Incluido en Node | Sin estabilidad garantizada ni dialecto oficial de Kysely |

## Decisión
1. **Todas las consultas pasan por Kysely.** Sin capa «repositorio»: cada operación del caso de uso
   escribe su consulta (art. 12.4).
2. **Un único módulo no portable:** `src/backend/db/dialect.ts`. Solo ahí viven el SQL crudo (`sql` de
   Kysely), los PRAGMA de ADR-0021, la conversión de booleanos y todo lo propio de SQLite; cada función,
   marcada `// non-portable: <equivalente en PostgreSQL>`.
3. **Migraciones con el constructor de esquema de Kysely**, numeradas en `src/backend/db/migrations/`,
   aplicadas al arrancar. Solo usan los **tipos de columna permitidos**:
   | Tipo permitido | SQLite (tablas `STRICT`) | PostgreSQL |
   |---|---|---|
   | Identificador | `TEXT` (UUID v7 que genera la aplicación, en orden también dentro del mismo milisegundo) | `text` |
   | Entero (montos, cantidades, ADR-0023) | `INTEGER` | `bigint` (el driver lo devuelve como número) |
   | Texto | `TEXT` | `text` |
   | Booleano | `INTEGER` 0/1, convertido a `boolean` al leer | `boolean` |
   | Instante | `TEXT` ISO 8601 UTC (`…T…Z`) | `timestamptz` |
   | Día del negocio | `TEXT` `AAAA-MM-DD` | `date` |
   | Datos estructurados (poco uso) | `TEXT` con JSON | `jsonb` |
   Prohibido: `REAL`, autoincrementales, `rowid`, columnas sin tipo, `INSERT OR REPLACE` (se usa
   `onConflict`). Las tablas SQLite son `STRICT`: rechazan un valor del tipo equivocado, como PostgreSQL.
4. **Sin funciones de fecha ni de texto propias de un motor:** el día y la hora del negocio se guardan en
   su columna al escribir (ADR-0023); la búsqueda compara contra una columna de texto normalizado
   (minúsculas, sin acentos), nunca con `LIKE` sin distinguir mayúsculas.
5. **Escrituras correctas con varios escritores:**
   - sumas y restas con `UPDATE … SET stock = stock - ?` (nunca leer, calcular en JS y escribir);
   - cambios de estado condicionados (`UPDATE … WHERE status = 'sent'`), verificando las filas tocadas;
   - números correlativos (pedido P-0045) con `UPDATE contador SET valor = valor + 1 RETURNING valor`;
   - si hay que leer antes de escribir (deuda, caja), la lectura usa `forUpdate()` del módulo: bloqueo de
     fila en PostgreSQL; en SQLite, las transacciones que escriben abren con `BEGIN IMMEDIATE`.
   Lo cuida la revisión del PR (ESLint no detecta un «leer y después escribir»); va en
   `src/CONVENTIONS.md` con un ejemplo por caso.
6. **Tipos de las tablas** (`src/backend/db/schema.ts`) escritos a mano; una prueba con SQLite en
   memoria verifica que coinciden con la base que dejan las migraciones.
7. **Verificación, solo estática, dentro de `pnpm check`:**
   - ESLint: `sql` de Kysely, `better-sqlite3` y `pg` solo dentro de `src/backend/db/`;
   - chequeo de migraciones: solo tipos permitidos, sin `REAL`, autoincremento ni SQL crudo; desde
     producción, también la regla de migraciones que agregan (ADR-0021);
   - CI cuenta las funciones de `dialect.ts` (`db.nonPortablePoints`).
   Sin pruebas contra PostgreSQL ni herramienta de copia: la copia se escribe el día que se migre (YAGNI).

## Justificación
- **Seguridad (sin riesgos):** lo verificable sin PostgreSQL tiene su herramienta; lo no portable está
  contado y en un archivo.
- **Agentes:** las consultas se leen como SQL; lo raro está en un archivo marcado; los chequeos tardan
  segundos.
- **KISS:** migrar es escribir la versión PostgreSQL de `dialect.ts` y una copia tabla por tabla con el
  mismo código Kysely; sin secuencias que reajustar ni tipos que convertir a mano.

## Lo que se pierde
- Funciones útiles de SQLite (`REAL`, autoincremento, funciones de fecha) no se usan.
- Sin pruebas en PostgreSQL, un error de comportamiento (por ejemplo, de concurrencia) aparece el día de
  la migración; lo acotan el módulo único y la revisión del punto 5.
- UUID de texto ocupa más que un entero (irrelevante con estos volúmenes).

## Se revisa si
`db.nonPortablePoints` > 10.
