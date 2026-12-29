// ADR-0060 §5: what is old goes, and nothing that could still be used.
import type { Kysely } from "kysely";
import { expect, it } from "vitest";
import { closeAccountKeys } from "./closeAccountKeys";
import { decideReview } from "./decideReview";
import { later, note, testHost } from "./offlineFixtures";
import { pruneOffline } from "./pruneOffline";
import type { OfflineQueueTables } from "./tables";

const own = (db: unknown) => db as Kysely<OfflineQueueTables>;

it("OQ-5: old keys go with what arrived with them, old reviews once decided; the rest stays", async () => {
  const { db, setup, device, reviews } = await testHost();
  const [old, recent] = [await device("ana", "s1"), await device("ana", "s2", later(100))];
  await old.send(old.close(1, note("stop", 1)), later(2));
  await old.send(old.close(2, note("stop", 1)), later(2));
  await recent.send(recent.close(1, note("one", 101)), later(102));
  const id = reviews[0]?.id as string;
  await db
    .transaction()
    .execute((trx) => decideReview(trx, setup, { id, isRecorded: false, accepted: [], now: later(3) }));
  const run = (max: number) => pruneOffline(own(db), { before: later(50).toISOString(), max });
  expect(await run(1)).toBe(2);
  expect(await run(1)).toBe(2);
  expect(await run(1)).toBe(0);
  const keys = await db.selectFrom("offline_key").select("id").execute();
  expect(keys).toEqual([{ id: recent.keyId }]);
  expect(await db.selectFrom("offline_entry").select("key_id").execute()).toEqual([{ key_id: recent.keyId }]);
  const left = await db.selectFrom("offline_review").select("id").execute();
  expect(left).toEqual([{ id: reviews[1]?.id }]);
});

it("OQ-7: the keys of an account taken away close: what arrives later waits for a person", async () => {
  const { db, device, reviews } = await testHost();
  const [laptop, other] = [await device("ana", "s1"), await device("bea", "s2")];
  await closeAccountKeys(own(db), { userId: "ana", now: later(1) });
  await laptop.send(laptop.close(1, note("one", 0)), later(2));
  expect(reviews).toMatchObject([{ userId: "ana", reasons: ["closedKey"] }]);
  expect((await other.send(other.close(1, note("hers", 0)), later(2))).result).toBe("recorded");
});
