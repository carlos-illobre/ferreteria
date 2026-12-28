// RF-SC-16 (ADR-0060 §5): «Registrar igual» and «No registrar».
import { describe, expect, it } from "vitest";
import { decideReview } from "./decideReview";
import { later, note, testHost, type HostTables, type TestHost } from "./offlineFixtures";
import type { OfflineKind } from "./offlineSetup";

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

  it("OQ-2: kept for several reasons, all of them show and are accepted together", async () => {
    const host = await testHost();
    const laptop = await host.device("ana", "s1");
    await host.db
      .updateTable("offline_key")
      .set({ closed_at: later(1).toISOString() })
      .execute();
    await laptop.send(laptop.close(1, note("stop", 30)), later(40));
    const { id, reasons } = host.reviews[0] as { id: string; reasons: string[] };
    expect(reasons).toEqual(["closedKey", "stopped"]);
    const decided = await decideReview(host.db, host.setup, { id, isRecorded: true, now: later(90) });
    expect(decided).toEqual({ answer: { noted: "stop" } });
  });

  it("what is no operation can only be left out", async () => {
    const { db, setup, id } = await waiting("a text");
    const decision = { id, isRecorded: true, now: later(90) };
    expect(await decideReview(db, setup, decision)).toEqual({ reasons: ["malformed"] });
    expect(await decideReview(db, setup, { ...decision, isRecorded: false })).toEqual({ answer: null });
  });

  it("two people at once, when it cannot be recorded: the second one finds it decided", async () => {
    const { db, setup, id } = await waiting("a text");
    const decided = await Promise.all([
      decideReview(db, setup, { id, isRecorded: true, now: later(90) }),
      decideReview(db, setup, { id, isRecorded: false, now: later(90) }),
    ]);
    expect(decided).toEqual([undefined, { answer: null }]);
  });
});

describe("the kind, when someone decides", () => {
  type Kind = OfflineKind<HostTables>;

  // The same review with the kind changed.
  const waitingWith = async (change: Partial<Kind>) => {
    const { setup, ...host } = await waiting();
    const changed = { ...setup, kinds: { note: { ...(setup.kinds["note"] as Kind), ...change } } };
    const decide = (as = setup) =>
      decideReview(host.db, as, { id: host.id, isRecorded: true, now: later(90) });
    return { ...host, setup, changed, decide };
  };

  it("what stops it later is told with the rest, and accepted the next time", async () => {
    const { changed, decide, notes } = await waitingWith({ reasons: async () => ["stopped", "gone"] });
    expect(await decide(changed)).toEqual({ reasons: ["stopped", "gone"] });
    expect(await notes()).toEqual([]);
    expect(await decide(changed)).toEqual({ answer: { noted: "stop" } });
  });

  it("OQ-3: never recorded when the host has no such kind or version; once it has it, it is", async () => {
    const { setup, changed, decide, notes } = await waitingWith({ versions: [2] });
    for (const as of [{ ...setup, kinds: {} }, changed])
      expect(await decide(as)).toEqual({ reasons: ["stopped", "unknownKind"] });
    expect(await notes()).toEqual([]);
    expect(await decide()).toEqual({ answer: { noted: "stop" } });
  });

  it("a failure of the server decides nothing", async () => {
    const { changed, decide } = await waitingWith({ record: () => Promise.reject(new Error("broke")) });
    await expect(decide(changed)).rejects.toThrow("broke");
    expect(await decide()).toEqual({ answer: { noted: "stop" } });
  });

  it("without reasons of its own, it records what the module accepts", async () => {
    const { changed, decide } = await waitingWith({ reasons: undefined as never });
    expect(await decide(changed)).toEqual({ answer: { noted: "stop" } });
  });
});
