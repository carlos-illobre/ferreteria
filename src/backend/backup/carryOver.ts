// RF-CF-33, ADR-0048 §20: what belongs to this server and not to the day of the copy goes on as it is when one is put in place: which
// Google Drives are connected, with their folders (their tokens are in data/secrets/); the id that goes with the Gmail's secret; and the keys of what the
// devices keep without internet (ADR-0060 §3): a sale kept with a key given after the copy still opens, and goes in once. What arrived
// with them is not carried: it is in the numbers of what is lost. Last, whoever was removed since stays out.
import type { Kysely } from "kysely";
import { openDatabase } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { readAccessNow } from "./accessNow";
import { keepRemoved } from "./keepRemoved";

type Trx = Kysely<Database>;

const carryDrives = async (live: Trx, ready: Trx): Promise<void> => {
  await ready.deleteFrom("backup_drive").execute();
  await ready.deleteFrom("backup_drive_more").execute();
  const first = await live.selectFrom("backup_drive").selectAll().execute();
  if (first.length > 0) await ready.insertInto("backup_drive").values(first).execute();
  const people = new Set(
    (await ready.selectFrom("authorized_user").select("id").execute()).map(({ id }) => id),
  );
  const more = await live.selectFrom("backup_drive_more").selectAll().execute();
  // Of somebody the copy does not know, it waits to be connected again.
  const known = more.filter(({ user_id }) => people.has(user_id));
  if (known.length > 0) await ready.insertInto("backup_drive_more").values(known).execute();
};

const carrySetting = async (live: Trx, ready: Trx): Promise<void> => {
  const row = await live
    .selectFrom("public_setting")
    .selectAll()
    .where("id", "=", "gmailClientId")
    .executeTakeFirst();
  await ready.deleteFrom("public_setting").where("id", "=", "gmailClientId").execute();
  if (row) await ready.insertInto("public_setting").values(row).execute();
};

const carryKeys = async (live: Trx, ready: Trx): Promise<void> => {
  for (const key of await live.selectFrom("offline_key").selectAll().execute())
    await ready
      .insertInto("offline_key")
      .values(key)
      .onConflict((conflict) =>
        conflict.column("id").doUpdateSet(({ fn }) => ({
          // One closed on either side stays so.
          closed_at: fn.coalesce("excluded.closed_at", "offline_key.closed_at"),
        })),
      )
      .execute();
};

export const carryOver = async (live: Trx, { file, now }: { file: string; now: Date }): Promise<void> => {
  const access = await readAccessNow(live, now);
  const ready = openDatabase(file);
  try {
    await ready.transaction().execute(async (trx) => {
      await carryDrives(live, trx);
      await carrySetting(live, trx);
      await carryKeys(live, trx);
    });
    await keepRemoved(access, ready);
  } finally {
    await ready.destroy();
  }
};
