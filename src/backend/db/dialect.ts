// The only non-portable module (ADR-0021 §1, ADR-0022 §2): everything SQLite-specific lives here, each piece
// marked with its PostgreSQL equivalent, so moving engines means rewriting this file only (RNF-26).
import { mkdtempSync, readFileSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import Sqlite from "better-sqlite3";
import {
  CompiledQuery,
  Kysely,
  SqliteAdapter,
  SqliteDialect,
  SqliteDriver,
  sql,
  type DatabaseConnection,
  type DialectAdapter,
  type Driver,
  type RawBuilder,
} from "kysely";
import { auditedDialect } from "@backend/app/audit";
import type { Database } from "./schema";

// non-portable: PostgreSQL runs DDL inside transactions natively; Kysely assumes SQLite cannot, but it can,
// so a failed migration leaves nothing behind (ADR-0041 §2).
class TransactionalDdlAdapter extends SqliteAdapter {
  override get supportsTransactionalDdl(): boolean {
    return true;
  }
}

// non-portable: PostgreSQL locks the rows it reads with forUpdate(); SQLite takes the write lock up front with
// BEGIN IMMEDIATE, so a read-then-write never races another writer (ADR-0022 §5).
class ImmediateDriver extends SqliteDriver {
  override async beginTransaction(connection: DatabaseConnection): Promise<void> {
    await connection.executeQuery(CompiledQuery.raw("begin immediate"));
  }
}

class FerrebressDialect extends SqliteDialect {
  constructor(private readonly database: Sqlite.Database) {
    super({ database });
  }
  override createDriver(): Driver {
    return new ImmediateDriver({ database: this.database });
  }
  override createAdapter(): DialectAdapter {
    return new TransactionalDdlAdapter();
  }
}

// non-portable: PostgreSQL takes these settings in the server config. WAL lets readers run while one writes;
// synchronous=FULL keeps every confirmed transaction on disk before answering (RNF-01, ADR-0021 §1).
// A Buffer (databaseBytes) opens as a new database in memory with those bytes. Every write goes through the audit's
// driver, which notes only inside an action of a person (ADR-0050 §3).
export const openDatabase = (file: string | Buffer): Kysely<Database> => {
  const database = new Sqlite(file);
  database.pragma("journal_mode = WAL");
  database.pragma("synchronous = FULL");
  database.pragma("foreign_keys = ON");
  database.pragma("busy_timeout = 5000");
  return new Kysely<Database>({ dialect: auditedDialect(new FerrebressDialect(database)) });
};

// non-portable: PostgreSQL names its data directory with pg_control_system().system_identifier. Here, the file's
// inode: whatever takes the database's place is written as a new file while the one in use is still there, so its
// inode is always another one.
export const databaseFileRef = (file: string): string => String(statSync(file, { bigint: true }).ino);

// non-portable: PostgreSQL takes a consistent copy with pg_dump. VACUUM INTO writes a compact copy to a new file
// while others keep writing (WAL), without stopping the server (ADR-0048 §4).
export const vacuumInto = async (db: Kysely<Database>, file: string): Promise<void> => {
  await sql`vacuum into ${file}`.execute(db);
};

// non-portable: PostgreSQL copies a database with CREATE DATABASE <copy> TEMPLATE <original>. Here, its bytes
// (VACUUM INTO a file of its own), for openDatabase: the tests migrate once and open each app on a copy (testApp).
export const databaseBytes = async (db: Kysely<Database>): Promise<Buffer> => {
  const folder = mkdtempSync(join(tmpdir(), "ferrebress-copy-"));
  const file = join(folder, "copy.db");
  await vacuumInto(db, file);
  const bytes = readFileSync(file);
  rmSync(folder, { recursive: true });
  return bytes;
};

// non-portable: PostgreSQL columns are always strictly typed; there this is an empty modifier. A STRICT
// SQLite table rejects a value of the wrong type, as PostgreSQL does (ADR-0022 §3).
export const strictTable = (): RawBuilder<unknown> => sql`strict`;

// non-portable: PostgreSQL plans with the values sent apart. SQLite chooses a partial index (one with a `where`) only when
// the value is written in the query itself. For fixed words of the code, never for what comes from outside.
export const written = <Word extends string>(word: Word): RawBuilder<Word> => sql.lit(word);

// non-portable: PostgreSQL returns query.forUpdate(). In SQLite the BEGIN IMMEDIATE of every transaction
// already holds the write lock, so the read stays as it is (ADR-0022 §5).
export const forUpdate = <Query>(query: Query): Query => query;

// non-portable: PostgreSQL gives the size with pg_database_size(current_database()) and the folder with
// current_setting('data_directory'). The file is empty for an in-memory database (RNF-20 db.growthPerMonth).
interface DatabaseStorage {
  file: string;
  bytes: number;
}
export const databaseStorage = async (db: Kysely<Database>): Promise<DatabaseStorage> => {
  const { rows } = await sql<DatabaseStorage>`
    select file, page_count * page_size as bytes
    from pragma_database_list, pragma_page_count, pragma_page_size where name = 'main'`.execute(db);
  // The main database is always listed.
  const [main] = rows as [DatabaseStorage];
  return main;
};

// non-portable: PostgreSQL compacts with VACUUM FULL. Rewritten from scratch, the same rows give the same file
// (ADR-0048 §6, «sin cambios»).
export const compactDatabase = async (db: Kysely<Database>): Promise<void> => {
  await sql`vacuum`.execute(db);
};

// non-portable: PostgreSQL restarts a table's counter with ALTER SEQUENCE … RESTART. SQLite keeps the counters in
// sqlite_sequence, which exists only once a table uses AUTOINCREMENT; left there, a technical table's counter would
// change the copy (ADR-0048 §6).
export const forgetSequences = async (db: Kysely<Database>, tables: readonly string[]): Promise<void> => {
  const { rows } = await sql`select 1 from sqlite_master where name = 'sqlite_sequence'`.execute(db);
  if (rows.length === 0) return;
  await sql`delete from sqlite_sequence where name in (${sql.join([...tables])})`.execute(db);
};

// non-portable: PostgreSQL checks its indexes with the amcheck extension and never holds a broken foreign key.
// Sound: integrity_check says only «ok» and foreign_key_check finds nothing (ADR-0048 §4).
export const isSoundDatabase = async (db: Kysely<Database>): Promise<boolean> => {
  const integrity = await sql<{ integrity_check: string }>`pragma integrity_check`.execute(db);
  if (integrity.rows.some((row) => row.integrity_check !== "ok")) return false;
  const broken = await sql`pragma foreign_key_check`.execute(db);
  return broken.rows.length === 0;
};

// Whether what failed is the database held by someone else, or its disk (S5 SRV-9): another write now would only wait
// again, holding the whole server. non-portable: PostgreSQL's codes 55P03, 53100 and 58030.
export const isDatabaseStuck = (error: unknown): boolean =>
  /^SQLITE_(?:BUSY|LOCKED|FULL|IOERR)/.test(String((error as { code?: unknown } | null)?.code));
