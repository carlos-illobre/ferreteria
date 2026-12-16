# ADR-0022 — Acceso a datos con Kysely, portable a PostgreSQL

- **Estado:** Aceptado (arquitectura)
- **Fecha:** 2026-12-16
- **Requerimientos relacionados:** RNF-26; ADR-0019, ADR-0021, ADR-0023; Constitución art. 12

## Contexto
Hay que decidir cómo el código del backend escribe consultas, cómo se tipan los resultados y cómo
cambia el esquema. Los agentes tienen que ver lo que corre y no depender de código generado. Además
(RNF-26, SI), todo lo que toca SQLite tiene que permitir **pasar a PostgreSQL rápido y sin riesgos**, y
eso se verifica con herramientas. Supuestos (RNF-20): `db.nonPortablePoints` ≤ 10,
`db.copyToPostgres` < 30 min.

## Alternativas consideradas
| Tema | Alternativa | A favor | En contra |
|---|---|---|---|
| Consultas | SQL a mano con el driver | Cero dependencias | Sin tipos; el SQL de cada motor se escribe a mano: no portable |
| | **Kysely** | Se lee como SQL; tipado; el mismo código genera SQL de SQLite o de PostgreSQL; sin código generado; MIT | Interfaz de tipos de las tablas escrita a mano |
| | Drizzle | Esquema en TypeScript da tipos y migraciones | 0.x con la 1.0 en beta hace mucho; migraciones generadas por diferencia |
| | Prisma | Productivo | Motor y cliente generados; más magia |
| Migraciones | Archivos SQL | El SQL a la vista | Un juego por motor, o SQL «común» que nadie verifica |
| | **Constructor de esquema de Kysely** (TypeScript) | Una migración sirve para los dos motores; lo que difiere queda en un solo módulo | El SQL exacto se ve corriendo la migración, no leyendo el archivo |
| Verificar «sin riesgos» | Nunca: confiar en las reglas | Cero costo | Una regla sin herramienta es una sugerencia (art. 12.7) |
| | A pedido | No suma tiempo | Se olvida; el error aparece el día de la migración |
| | Cada noche | No suma tiempo al PR | El error llega a `main` y se descubre al otro día, cuando el agente ya no está |
| | **En cada PR del backend, en un trabajo paralelo** | El error se ve en el mismo PR; no alarga la espera (corre al mismo tiempo que el resto) | Algo de CI más; el agente no lo corre en su máquina |

Driver: **better-sqlite3** (estable, binarios para Linux ARM) frente a `node:sqlite` (sin estabilidad
garantizada ni dialecto oficial de Kysely). Para PostgreSQL, `pg` (solo en CI hasta que se migre).

## Decisión
1. **Todas las consultas pasan por Kysely.** Nada de capa «repositorio»: cada operación del caso de uso
   escribe su consulta (art. 12.4).
2. **Un único módulo no portable:** `src/backend/db/dialect.ts`. Ahí, y solo ahí, viven el SQL crudo
   (`sql` de Kysely), los PRAGMA de ADR-0021, la conversión de booleanos y todo lo propio de SQLite, cada
   función marcada `// non-portable: <equivalente en PostgreSQL>` y con su versión para PostgreSQL
   al lado. **ESLint** prohíbe importar `sql` de `kysely` y `better-sqlite3`/`pg` fuera de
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
   Una prueba de concurrencia por cada una de esas operaciones (stock, caja, deuda, correlativos)
   corre en PostgreSQL con dos transacciones simultáneas.
6. **Tipos de las tablas** (`src/backend/db/schema.ts`) escritos a mano; una prueba verifica que
   coinciden con la base que dejan las migraciones, en los dos motores.
7. **Verificación (RNF-26):**
   - `pnpm check` y el agente en su máquina corren las pruebas del backend **solo con SQLite en
     memoria** (segundos);
   - en CI, cada PR que toca `src/backend/` o `src/shared/` corre **en paralelo** el trabajo
     «Backend · PostgreSQL»: todas las pruebas del backend contra PostgreSQL (contenedor de la versión
     elegida para producción) y la copia de la base de prueba de SQLite a PostgreSQL, comparando cada
     tabla. Si falla, el PR queda en rojo. Localmente: `pnpm test:pg`, a pedido;
   - una vez por semana, CI genera una base de 3 años de datos (volúmenes de RNF-10) y mide
     `db.copyToPostgres`.
8. **Herramienta de copia** `tools/db-to-postgres/`: aplica las migraciones en PostgreSQL y copia tabla
   por tabla, en el orden de sus dependencias, con el mismo código Kysely. Es el plan de migración: ya
   existe y se prueba todo el tiempo.

## Justificación
- **Sin riesgos:** cada regla tiene una herramienta (ESLint, tablas `STRICT`, pruebas en los dos
  motores, la copia probada en cada PR). El día de la migración no hay nada nuevo que escribir.
- **Rápido:** sin secuencias que reajustar, sin conversión de tipos a mano; la copia ya existe y se mide.
- **Agentes:** las consultas se escriben igual que hoy; lo raro está en un solo archivo marcado. El
  trabajo de PostgreSQL corre en paralelo: no alarga la espera del PR ni el trabajo local.
- **KISS:** se descartó abstraer el motor más allá de ese módulo; Kysely ya hace el resto.

## Lo que se pierde
- Funciones útiles de SQLite (`REAL`, autoincremento, funciones de fecha) no se usan.
- Un minuto más de CI por PR del backend, en paralelo.
- UUID de texto ocupa más que un entero (irrelevante con estos volúmenes).
- **Se revisa si** `db.nonPortablePoints` > 10 o `db.copyToPostgres` > 30 min.
