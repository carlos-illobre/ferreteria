// Fills a database file with the invented data for `pnpm dev:full` and the end-to-end tests (plan B2): every
// migration, then the common seed and each feature's db/seed/<feature>.ts, only while it has no users.
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { Kysely } from "kysely";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";
import type { Database } from "../schema";
import * as common from "./common";

type Seed = { seed: (db: Kysely<Database>, clock: Date) => Promise<void> };

// Each feature's seed adds what it needs on top of the common one, which runs first; never on another's.
const seeds: Record<string, Seed> = {
  common,
  ...import.meta.glob<Seed>(["./*.ts", "!./common*.ts", "!./seedFile.ts", "!**/*.test.ts"], { eager: true }),
};

export const seedFile = async (file: string, clock: Date): Promise<void> => {
  mkdirSync(dirname(file), { recursive: true });
  const db = openDatabase(file);
  await migrate(db, migrationFiles);
  const user = await db.selectFrom("authorized_user").select("id").executeTakeFirst();
  if (user === undefined) {
    await db.transaction().execute(async (trx) => {
      for (const { seed } of Object.values(seeds)) await seed(trx, clock);
    });
  }
  await db.destroy();
};
