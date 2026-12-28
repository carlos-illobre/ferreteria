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

it("closes the person's earlier ones, once, and says how many operations never arrived", async () => {
  const host = await testHost();
  const [first, empty, now] = [
    await host.device("ana", "s0"),
    await host.device("ana", "s1"),
    await host.device("ana", "s2"),
  ];
  for (const position of [1, 2, 5])
    await first.send(first.close(position, note(`n${position}`, position)), later(30));
  expect(await close(host, [first.keyId, empty.keyId, now.keyId])).toBe(2);
  expect((await closedOnes(host)).sort()).toEqual([first.keyId, empty.keyId].sort());
  expect(await close(host, [first.keyId])).toBe(0);
});

it("RF-SC-20: never another person's, and with none nothing", async () => {
  const host = await testHost();
  const laptop = await host.device("ana", "s0");
  expect(await close(host, [laptop.keyId], { userId: "bea", signIn: "s9" })).toBe(0);
  expect(await close(host, [])).toBe(0);
  expect(await closedOnes(host)).toEqual([]);
});
