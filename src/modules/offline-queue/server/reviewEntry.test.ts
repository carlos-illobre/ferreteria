// ADR-0060 §5 (RF-SC-16, RF-SC-22): what a person has to decide.
import { describe, expect, it } from "vitest";
import { later, note, testHost } from "./offlineFixtures";
import { sealRaw } from "./sealRawFixtures";

describe("for review (RF-SC-16)", () => {
  it("its kind cannot decide: nothing of it is left, it is kept whole, and the next one goes on", async () => {
    const { db, device, notes, reviews } = await testHost();
    const laptop = await device("ana", "s1");
    const stopped = note("stop", 30);
    expect(await laptop.send(laptop.close(1, stopped), later(40))).toEqual({
      result: "review",
      answer: { waits: ["stopped"] },
    });
    expect((await laptop.send(laptop.close(2, note("two", 31)), later(41))).result).toBe("recorded");
    expect((await notes()).map(({ text }) => text)).toEqual(["two"]);
    expect(reviews).toMatchObject([
      { userId: "ana", reasons: ["stopped"], operation: stopped, doneAt: later(30), now: later(40) },
    ]);
    const kept = await db.selectFrom("offline_review").selectAll().executeTakeFirstOrThrow();
    expect(JSON.parse(kept.operation)).toEqual(stopped);
    expect(kept).toMatchObject({ is_exact: 1, decided_at: null, done_at: later(30).toISOString() });
  });

  it("RF-SC-22: not an operation, one of no known kind, or of a version it never had", async () => {
    const { device, reviews, notes } = await testHost();
    const laptop = await device("ana", "s1");
    const wrong = [
      "a text",
      { path: "/api/roles", body: {} },
      { ...note("x", 1), kind: "roles" },
      { ...note("x", 1), kind: "constructor" },
      { ...note("x", 1), version: 9 },
    ];
    for (const [at, operation] of wrong.entries())
      expect((await laptop.send(laptop.close(at + 1, operation), later(40))).result).toBe("review");
    expect(reviews.flatMap(({ reasons }) => reasons)).toEqual([
      ...["malformed", "malformed"],
      ...["unknownKind", "unknownKind", "unknownKind"],
    ]);
    expect(await notes()).toEqual([]);
  });

  it("ADR-0060 §5: an id that is already another's", async () => {
    const { device, reviews, notes } = await testHost();
    const laptop = await device("ana", "s1");
    const one = note("one", 30);
    await laptop.send(laptop.close(1, one), later(40));
    await laptop.send(laptop.close(2, { ...note("two", 31), id: one.id }), later(41));
    expect(reviews.flatMap(({ reasons }) => reasons)).toEqual(["repeated"]);
    expect(await notes()).toHaveLength(1);
  });

  it("ADR-0060 §3: with a key already closed, or of more than 30 days ago", async () => {
    const { db, device, reviews } = await testHost();
    const laptop = await device("ana", "s1");
    const old = 31 * 24 * 60;
    await laptop.send(laptop.close(1, note("one", 30)), later(old));
    await db
      .updateTable("offline_key")
      .set({ closed_at: later(40).toISOString() })
      .execute();
    await laptop.send(laptop.close(2, note("two", 31)), later(50));
    expect(reviews.flatMap(({ reasons }) => reasons)).toEqual(["closedKey", "closedKey"]);
  });
});

it("RF-SC-22: a text that opens but is not JSON goes to review too", async () => {
  const { db, device, reviews } = await testHost();
  const laptop = await device("ana", "s1");
  const { secret } = await db.selectFrom("offline_key").select("secret").executeTakeFirstOrThrow();
  const entry = sealRaw(secret, { keyId: laptop.keyId, position: 1 }, "{not json");
  expect((await laptop.send(entry, later(5))).result).toBe("review");
  expect(reviews).toMatchObject([{ operation: null, doneAt: later(5), reasons: ["malformed"] }]);
});

it("OQ-4: the host already has that id: it is kept, and never as another one's", async () => {
  const { db, device, reviews } = await testHost();
  const laptop = await device("ana", "s1");
  const one = note("one", 30);
  await db
    .insertInto("note")
    .values({ id: one.id, text: "made before", user_id: "bea", done_at: "x", is_exact: 1 })
    .execute();
  const entry = laptop.close(1, { ...one, id: one.id.toUpperCase() });
  const first = await laptop.send(entry, later(40));
  expect(first.result).toBe("review");
  expect(await laptop.send(entry, later(41))).toEqual(first);
  expect(reviews).toMatchObject([{ reasons: ["repeated"] }]);
});

it("OQ-6: what is nested too deep to be written again is kept as malformed", async () => {
  const { db, device, reviews } = await testHost();
  const laptop = await device("ana", "s1");
  const { secret } = await db.selectFrom("offline_key").select("secret").executeTakeFirstOrThrow();
  for (const [at, levels] of [30, 5000, 30_000].entries()) {
    const data = `${"[".repeat(levels)}${"]".repeat(levels)}`;
    const text = JSON.stringify({ ...note("x", 1), data: 0 }).replace('"data":0', `"data":${data}`);
    const entry = sealRaw(secret, { keyId: laptop.keyId, position: at + 1 }, text);
    expect((await laptop.send(entry, later(5))).result).toBe("review");
  }
  expect(reviews.map(({ reasons, operation }) => [reasons, operation])).toEqual(
    Array(3).fill([["malformed"], null]),
  );
});
