// The snapshot of a backup copy (RF-CF-06, ADR-0048 §4, §6 and §9.2): the database taken while it runs, with only the
// business data (the technical tables emptied, not dropped, and their counters forgotten) and compacted, so the same
// business data gives the same file. Then what its .json says of it, read only if it passes the checks; the restore
// test (C11) reads a downloaded copy the same way.
import { sql, type Kysely, type RawBuilder } from "kysely";
import { compactDatabase, forgetSequences, isSoundDatabase, openDatabase, vacuumInto } from "./dialect";
import type { Database } from "./schema";

export interface SnapshotOf {
  // A path that does not exist yet.
  file: string;
  technicalTables: readonly string[];
}

export const emptyTables = async (db: Kysely<Database>, tables: readonly string[]): Promise<void> => {
  for (const table of tables) await sql`delete from ${sql.table(table)}`.execute(db);
  await forgetSequences(db, tables);
  await compactDatabase(db);
};

export const takeSnapshot = async (
  db: Kysely<Database>,
  { file, technicalTables }: SnapshotOf,
): Promise<void> => {
  await vacuumInto(db, file);
  const snapshot = openDatabase(file);
  try {
    await emptyTables(snapshot, technicalTables);
  } finally {
    await snapshot.destroy();
  }
};

export interface SnapshotFacts {
  // The last migration it has (ADR-0048 §12): names sort by their date.
  migration: string;
  // The rows of each table.
  rows: Record<string, number>;
}

// An aggregate always answers one row.
const oneValue = async <T>(snapshot: Kysely<Database>, query: RawBuilder<{ value: T }>): Promise<T> => {
  const [{ value }] = (await query.execute(snapshot)).rows as [{ value: T }];
  return value;
};

const factsOf = async (snapshot: Kysely<Database>, tables: readonly string[]): Promise<SnapshotFacts> => {
  const rows: Record<string, number> = {};
  for (const table of tables)
    rows[table] = await oneValue(
      snapshot,
      sql<{ value: number }>`select count(*) as value from ${sql.table(table)}`,
    );
  const migration = await oneValue(
    snapshot,
    sql<{ value: string }>`select max(name) as value from kysely_migration`,
  );
  return { migration, rows };
};

// null: the snapshot did not pass integrity_check or foreign_key_check.
export const snapshotFacts = async (
  file: string,
  tables: readonly string[],
): Promise<SnapshotFacts | null> => {
  const snapshot = openDatabase(file);
  try {
    return (await isSoundDatabase(snapshot)) ? await factsOf(snapshot, tables) : null;
  } finally {
    await snapshot.destroy();
  }
};
