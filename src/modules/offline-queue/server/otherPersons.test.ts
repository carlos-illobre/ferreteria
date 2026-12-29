// RF-SC-20 RF-SC-25 RF-SC-36 (ADR-0060 §5): what another person kept, sent by somebody who may take out what never goes in.
import { expect, it } from "vitest";
import { later, note, testHost, type TestHost } from "./offlineFixtures";
import { takeEntry } from "./takeEntry";
import type { SealedEntry } from "../shared/types";

const setUp = async (gone: string[] = []) => {
  const host = await testHost();
  if (gone.length > 0) host.setup.isAccountGone = async (_, userId) => gone.includes(userId);
  return { host, laptop: await host.device("ana", "s1") };
};
const bySomebodyElse = ({ db, setup }: TestHost, entry: SealedEntry, mayTakeOut = true) =>
  takeEntry(db, setup, { entry, userId: "bea", now: later(60), mayTakeOut });

it("RF-SC-20: of an account that is still there, it waits for it, and the next one is looked at too", async () => {
  const { host, laptop } = await setUp();
  expect(await bySomebodyElse(host, laptop.close(1, note("one", 30)))).toEqual({
    ...{ result: "notNow", reason: "otherChecked" },
  });
  expect(await host.notes()).toEqual([]);
});

it("RF-SC-25: of an account taken away, it says so, and records nothing", async () => {
  const { host, laptop } = await setUp(["ana"]);
  expect(await bySomebodyElse(host, laptop.close(1, note("one", 30)))).toEqual({
    ...{ result: "notNow", reason: "closedAccount" },
  });
  expect(await host.notes()).toEqual([]);
});

it("RF-SC-36: damaged, or in a place something else took, nobody can read it", async () => {
  const { host, laptop } = await setUp();
  const damaged = { ...laptop.close(1, note("one", 30)), sealed: "A".repeat(40) };
  expect(await bySomebodyElse(host, damaged)).toEqual({ result: "unreadable" });
  await laptop.send(laptop.close(1, note("one", 30)), later(40));
  expect(await bySomebodyElse(host, laptop.close(1, note("other", 30)))).toEqual({ result: "unreadable" });
});

it("RF-SC-17: already recorded, its answer lost: the device forgets it, and nobody hears what it was", async () => {
  const { host, laptop } = await setUp(["ana"]);
  const entry = laptop.close(1, note("one", 30));
  await laptop.send(entry, later(40));
  expect(await bySomebodyElse(host, entry)).toEqual({ result: "recorded", answer: null });
  expect(await host.notes()).toHaveLength(1);
});

it("RF-SC-24: whoever may not take it out hears only that it is another person's", async () => {
  const { host, laptop } = await setUp(["ana"]);
  const damaged = { ...laptop.close(1, note("one", 30)), sealed: "A".repeat(40) };
  expect(await bySomebodyElse(host, damaged, false)).toEqual({ result: "notNow", reason: "otherAccount" });
});
