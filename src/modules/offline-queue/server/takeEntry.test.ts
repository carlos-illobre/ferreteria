// ADR-0060 §5: what happens to each entry that arrives, one case per step.
import { describe, expect, it } from "vitest";
import { undoneKind } from "../shared/undoneKind";
import { later, note, testHost } from "./offlineFixtures";
import { defaultOfflineLimits } from "./offlineSetup";

describe("recorded", () => {
  it("RF-SC-13 RF-SC-18: once, at the time it was done, and its answer reaches the device", async () => {
    const { device, notes } = await testHost();
    const laptop = await device("ana", "s1");
    const entry = laptop.close(1, note("one", 30));
    expect(await laptop.send(entry, later(240))).toEqual({ result: "recorded", answer: { noted: "one" } });
    expect(await notes()).toEqual([{ text: "one", done_at: later(30).toISOString() }]);
  });

  it("RF-SC-13: the answer got lost and it comes again, a day later too: the same answer, nothing done twice", async () => {
    const { device, notes } = await testHost();
    const laptop = await device("ana", "s1");
    const entry = laptop.close(1, note("one", 30));
    const first = await laptop.send(entry, later(240));
    expect(await laptop.send(entry, later(240 + 26 * 60))).toEqual(first);
    expect(await notes()).toHaveLength(1);
  });

  it("RF-SC-13: twice at the same time, it is done once", async () => {
    const { device, notes } = await testHost();
    const laptop = await device("ana", "s1");
    const entry = laptop.close(1, note("one", 30));
    await Promise.allSettled([laptop.send(entry, later(60)), laptop.send(entry, later(60))]);
    expect(await notes()).toHaveLength(1);
    expect((await laptop.send(entry, later(61))).result).toBe("recorded");
  });

  it("RF-SC-08: an undone one takes its place and does nothing", async () => {
    const { device, notes, reviews } = await testHost();
    const laptop = await device("ana", "s1");
    const undone = { ...note("one", 30), kind: undoneKind, data: null };
    expect(await laptop.send(laptop.close(1, undone), later(40))).toEqual({
      result: "recorded",
      answer: null,
    });
    expect(await notes()).toEqual([]);
    expect(reviews).toEqual([]);
  });

  it("RF-SC-34: yesterday's, with its own key, once the same person signed in again", async () => {
    const { device, notes } = await testHost();
    const yesterday = await device("ana", "s1");
    const entry = yesterday.close(1, note("one", 30));
    await device("ana", "s2", later(24 * 60));
    expect((await yesterday.send(entry, later(24 * 60 + 1))).result).toBe("recorded");
    expect(await notes()).toEqual([{ text: "one", done_at: later(30).toISOString() }]);
  });

  it("ADR-0060 §5: a server failure leaves nothing behind, and the next try does it", async () => {
    const { db, device } = await testHost();
    const laptop = await device("ana", "s1");
    const entry = laptop.close(1, note("break", 30));
    await expect(laptop.send(entry, later(40))).rejects.toThrow("The server broke.");
    expect(await db.selectFrom("note").selectAll().execute()).toEqual([]);
    expect(await db.selectFrom("offline_entry").selectAll().execute()).toEqual([]);
  });
});

describe("not now: it stays on the device", () => {
  it("ADR-0060 §5: a key the server does not know may be a database put back: never thrown away", async () => {
    const { db, device } = await testHost();
    const laptop = await device("ana", "s1");
    const entry = laptop.close(1, note("one", 30));
    await db.deleteFrom("offline_key").execute();
    expect(await laptop.send(entry, later(40))).toEqual({ result: "notNow", reason: "unknownKey" });
  });

  it("RF-SC-20: with another person's session it waits for its own", async () => {
    const { device, notes } = await testHost();
    const laptop = await device("ana", "s1");
    const entry = laptop.close(1, note("one", 30));
    expect(await laptop.send(entry, later(40), "bea")).toEqual({ result: "notNow", reason: "otherAccount" });
    expect(await notes()).toEqual([]);
  });

  it("RNF-30: an account with too many waiting for review sends no more until some are decided", async () => {
    const { device } = await testHost({ ...defaultOfflineLimits, openReviews: 1 });
    const laptop = await device("ana", "s1");
    await laptop.send(laptop.close(1, note("stop", 30)), later(40));
    const next = laptop.close(2, note("two", 31));
    expect(await laptop.send(next, later(41))).toEqual({ result: "notNow", reason: "tooMany" });
  });
});

it("RNF-30: past the entries of an hour it is not now; an hour later it is, and other people never wait", async () => {
  const { device } = await testHost({ ...defaultOfflineLimits, hourlyEntries: 2 });
  const [laptop, other] = [await device("ana", "s1"), await device("bea", "s2")];
  for (const place of [1, 2]) await laptop.send(laptop.close(place, note("one", 1)), later(5));
  const third = laptop.close(3, note("three", 2));
  expect(await laptop.send(third, later(6))).toEqual({ result: "notNow", reason: "tooMany" });
  expect((await other.send(other.close(1, note("hers", 2)), later(6))).result).toBe("recorded");
  expect((await laptop.send(third, later(66))).result).toBe("recorded");
});

describe("unreadable: the device sets it aside", () => {
  it("RF-SC-21: planted without the key, moved to another place, or too short to be anything", async () => {
    const { device, notes } = await testHost();
    const [laptop, other] = [await device("ana", "s1"), await device("bea", "s2")];
    const entry = laptop.close(1, note("one", 30));
    const planted = { ...other.close(1, note("planted", 30)), keyId: laptop.keyId };
    for (const wrong of [planted, { ...entry, position: 2 }, { ...entry, sealed: "AAAA" }])
      expect(await laptop.send(wrong, later(40))).toEqual({ result: "unreadable" });
    expect(await notes()).toEqual([]);
  });

  it("ADR-0060 §5: another content in a place already taken", async () => {
    const { device, notes } = await testHost();
    const laptop = await device("ana", "s1");
    await laptop.send(laptop.close(1, note("one", 30)), later(40));
    expect(await laptop.send(laptop.close(1, note("two", 31)), later(41))).toEqual({
      result: "unreadable",
    });
    expect(await notes()).toHaveLength(1);
  });
});

it("OQ-1: a key given with the server's clock ahead counts as given now", async () => {
  const { device, notes } = await testHost();
  const laptop = await device("ana", "s1", later(365 * 24 * 60));
  await laptop.send(laptop.close(1, note("one", 30)), later(40));
  expect(await notes()).toEqual([{ text: "one", done_at: later(40).toISOString() }]);
});

it("OQ-8: one that arrives with the server's clock behind does not make its key old", async () => {
  const { db, device } = await testHost();
  const day = 24 * 60;
  const laptop = await device("ana", "s1");
  await laptop.send(laptop.close(1, note("one", 1)), later(-90 * day));
  const { created_at } = await db.selectFrom("offline_key").select("created_at").executeTakeFirstOrThrow();
  expect(created_at).toBe(later(0).toISOString());
  expect((await laptop.send(laptop.close(2, note("two", 30)), later(40))).result).toBe("recorded");
});
