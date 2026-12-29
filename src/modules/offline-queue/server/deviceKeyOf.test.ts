// ADR-0060 §3: a key per sign-in.
import type { Kysely } from "kysely";
import { expect, it } from "vitest";
import { deviceKeyOf } from "./deviceKeyOf";
import { offlineTestDb, start } from "./offlineFixtures";
import type { OfflineQueueTables } from "./tables";

it("ADR-0060 §3: the same sign-in always gets the same one; another, another", async () => {
  const db = (await offlineTestDb()) as unknown as Kysely<OfflineQueueTables>;
  const ask = (signIn: string, id: string) => deviceKeyOf(db, { userId: "ana", signIn }, { now: start, id });
  const first = await ask("s1", "k1");
  expect(Buffer.from(first.secret, "base64url")).toHaveLength(32);
  expect(await ask("s1", "k2")).toEqual(first);
  const second = await ask("s2", "k3");
  expect(second.id).toBe("k3");
  expect(second.secret).not.toBe(first.secret);
});

it("RF-SC-20: nobody gets the key of another person's sign-in", async () => {
  const db = (await offlineTestDb()) as unknown as Kysely<OfflineQueueTables>;
  await deviceKeyOf(db, { userId: "ana", signIn: "s1" }, { now: start, id: "k1" });
  await expect(deviceKeyOf(db, { userId: "bea", signIn: "s1" }, { now: start, id: "k2" })).rejects.toThrow();
});
