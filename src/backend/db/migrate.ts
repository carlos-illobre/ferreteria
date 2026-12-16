// Brings the database to the latest schema when the instance starts, all pending migrations in one
// transaction, before serving (ADR-0041 §2). Order between features does not matter, only within one.
import type { Kysely } from "kysely";
import { Migrator, type Migration } from "kysely/migration";
import type { Database } from "./schema";

export const migrate = async (db: Kysely<Database>, migrations: Record<string, Migration>): Promise<void> => {
  const migrator = new Migrator({
    db,
    provider: { getMigrations: async () => migrations },
    allowUnorderedMigrations: true,
  });
  const { error } = await migrator.migrateToLatest();
  if (error) throw error;
};
