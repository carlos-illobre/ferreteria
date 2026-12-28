// The module reads and writes only its own tables of the host's database.
import type { Kysely } from "kysely";
import type { OfflineQueueTables } from "./tables";

export const ownTables = <DB extends OfflineQueueTables>(db: Kysely<DB>): Kysely<OfflineQueueTables> =>
  db as unknown as Kysely<OfflineQueueTables>;
