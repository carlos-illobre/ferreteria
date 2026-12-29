// ADR-0060 §3: the keys of earlier sign-ins close once their device has nothing left, and what is missing shows.
import type { Kysely } from "kysely";
import { expect, it } from "vitest";
import { closeKeys } from "./closeKeys";
import { later, note, testHost, type TestHost } from "./offlineFixtures";
import type { OfflineQueueTables } from "./tables";

const close = ({ db }: TestHost, keyIds: string[], who = { userId: "ana", signIn: "s2" }) =>
  closeKeys(db as unknown as Kysely<OfflineQueueTables>, { ...who, keyIds, now: later(60) });
const closedOnes = async ({ db }: TestHost) =>
  (await db.selectFrom("offline_key").select("id").where("closed_at", "is not", null).execute()).map(
    ({ id }) => id,
  );

it("closes the person's earlier ones, and says how many operations of each never arrived", async () => {
  const host = await testHost();
  const [first, empty, now] = [
    await host.device("ana", "s0"),
    await host.device("ana", "s1"),
    await host.device("ana", "s2"),
  ];
  for (const position of [1, 2, 5])
    await first.send(first.close(position, note(`n${position}`, position)), later(30));
  expect(await close(host, [first.keyId, empty.keyId, now.keyId])).toEqual([
    { keyId: first.keyId, userId: "ana", missing: 2 },
  ]);
  expect((await closedOnes(host)).sort()).toEqual([first.keyId, empty.keyId].sort());
  // Its answer got lost: the device asks again, and hears the same.
  expect(await close(host, [first.keyId])).toHaveLength(1);
});

it("RF-SC-20: never another person's, but what is missing of theirs is told too; with none, nothing", async () => {
  const host = await testHost();
  const laptop = await host.device("ana", "s0");
  await laptop.send(laptop.close(2, note("two", 2)), later(30));
  const bea = { userId: "bea", signIn: "s9" };
  expect(await close(host, [laptop.keyId], bea)).toEqual([
    { keyId: laptop.keyId, userId: "ana", missing: 1 },
  ]);
  expect(await close(host, [], bea)).toEqual([]);
  expect(await closedOnes(host)).toEqual([]);
});

it("ADR-0060 §3: the sign-in in use is not over: nothing of it is told", async () => {
  const host = await testHost();
  const laptop = await host.device("ana", "s2");
  await laptop.send(laptop.close(2, note("two", 2)), later(30));
  expect(await close(host, [laptop.keyId])).toEqual([]);
});
