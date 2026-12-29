// ADR-0060 §3: a key per sign-in.
import type { Kysely } from "kysely";
import { expect, it } from "vitest";
import { deviceKeyOf } from "./deviceKeyOf";
import { later, note, offlineTestDb, start, testHost } from "./offlineFixtures";
import type { OfflineQueueTables } from "./tables";

it("ADR-0060 §3: the same sign-in always gets the same one; another, another", async () => {
  const db = (await offlineTestDb()) as unknown as Kysely<OfflineQueueTables>;
  const ask = (signIn: string, id: string) => deviceKeyOf(db, { userId: "ana", signIn }, { now: start, id });
  const first = await ask("s1", "k1");
  expect(Buffer.from(first.secret, "base64url")).toHaveLength(32);
  expect(await ask("s1", "k2")).toEqual(first);
  const second = await ask("s2", "k3");
  expect(second).toMatchObject({ id: "k3", last: 0 });
  expect(second.secret).not.toBe(first.secret);
});

it("RF-SC-20: nobody gets the key of another person's sign-in", async () => {
  const db = (await offlineTestDb()) as unknown as Kysely<OfflineQueueTables>;
  await deviceKeyOf(db, { userId: "ana", signIn: "s1" }, { now: start, id: "k1" });
  await expect(deviceKeyOf(db, { userId: "bea", signIn: "s1" }, { now: start, id: "k2" })).rejects.toThrow();
});

it("RF-SC-13: with the last place that arrived, whatever the order: a device that lost its data goes on after it", async () => {
  const { db, device } = await testHost();
  const laptop = await device("ana", "s1");
  await (await device("ana", "s2")).send((await device("ana", "s2")).close(9, note("other", 1)), later(5));
  for (const position of [3, 1]) await laptop.send(laptop.close(position, note("one", 1)), later(5));
  const own = db as unknown as Kysely<OfflineQueueTables>;
  const key = await deviceKeyOf(own, { userId: "ana", signIn: "s1" }, { now: start, id: "x" });
  expect(key).toMatchObject({ id: laptop.keyId, last: 3 });
});
