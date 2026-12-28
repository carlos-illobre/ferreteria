// RF-SC-16 (ADR-0060 §5): «Registrar igual» and «No registrar».
import { describe, expect, it } from "vitest";
import { decideReview } from "./decideReview";
import { ForReview } from "./forReview";
import { later, note, testHost, type TestHost } from "./offlineFixtures";

const waiting = async (operation: unknown = note("stop", 30)): Promise<TestHost & { id: string }> => {
  const host = await testHost();
  const laptop = await host.device("ana", "s1");
  await laptop.send(laptop.close(1, operation), later(40));
  return { ...host, id: host.reviews[0]?.id as string };
};

describe("deciding", () => {
  it("records it with its person and its time, once, even if two people decide", async () => {
    const { db, setup, id, notes } = await waiting();
    const decision = { id, isRecorded: true, now: later(90) };
    expect(await decideReview(db, setup, decision)).toEqual({ answer: { noted: "stop" } });
    expect(await decideReview(db, setup, decision)).toBeUndefined();
    expect(await notes()).toEqual([{ text: "stop", done_at: later(30).toISOString() }]);
    const review = await db.selectFrom("offline_review").selectAll().executeTakeFirstOrThrow();
    expect(review).toMatchObject({ decision: "recorded", decided_at: later(90).toISOString() });
  });

  it("leaves it out", async () => {
    const { db, setup, id, notes } = await waiting();
    expect(await decideReview(db, setup, { id, isRecorded: false, now: later(90) })).toEqual({
      answer: null,
    });
    expect(await notes()).toEqual([]);
  });

  it("what still cannot be recorded stays open", async () => {
    const { db, setup, id, notes } = await waiting({ ...note("one", 30), kind: "roles" });
    await expect(decideReview(db, setup, { id, isRecorded: true, now: later(90) })).rejects.toThrow(
      ForReview,
    );
    expect(await notes()).toEqual([]);
    expect(await decideReview(db, setup, { id, isRecorded: false, now: later(91) })).toBeDefined();
  });
});
