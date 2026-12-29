// RF-SC-16 (ADR-0060 §5): «Registrar igual» and «No registrar».
import { describe, expect, it } from "vitest";
import { decideReview, type Decision } from "./decideReview";
import { ForReview } from "./forReview";
import { keepReviewOpen } from "./keepReviewOpen";
import { later, note, testHost, type HostTables, type TestHost } from "./offlineFixtures";
import type { OfflineKind, OfflineSetup } from "./offlineSetup";

const waiting = async (operation: unknown = note("stop", 30)): Promise<TestHost & { id: string }> => {
  const host = await testHost();
  const laptop = await host.device("ana", "s1");
  await laptop.send(laptop.close(1, operation), later(40));
  return { ...host, id: host.reviews[0]?.id as string };
};

// As a host does it: in one transaction, and what stops it, kept apart.
const decide = async (
  { db, setup }: Pick<TestHost, "db" | "setup">,
  given: Omit<Decision, "accepted"> & { accepted?: string[] },
): Promise<unknown> => {
  const row = await db
    .selectFrom("offline_review")
    .select("reasons")
    .where("id", "=", given.id)
    .executeTakeFirst();
  // As whoever saw them all, unless the test says which.
  const decision = { accepted: JSON.parse(String(row?.reasons)) as string[], ...given };
  const as: OfflineSetup<HostTables> = setup;
  try {
    return await db.transaction().execute((trx) => decideReview(trx, as, decision));
  } catch (error) {
    if (!(error instanceof ForReview)) throw error;
    return keepReviewOpen(db, decision.id, error.reasons);
  }
};

describe("deciding", () => {
  it("records it with its person and its time, once, even if two people decide", async () => {
    const { db, setup, id, notes } = await waiting();
    const decision = { id, isRecorded: true, now: later(90) };
    expect(await decide({ db: db, setup: setup }, decision)).toMatchObject({ answer: { noted: "stop" } });
    expect(await decide({ db: db, setup: setup }, decision)).toBeUndefined();
    expect(await notes()).toEqual([{ text: "stop", done_at: later(30).toISOString() }]);
    const review = await db.selectFrom("offline_review").selectAll().executeTakeFirstOrThrow();
    expect(review).toMatchObject({ decision: "recorded", decided_at: later(90).toISOString() });
  });

  it("leaves it out", async () => {
    const { db, setup, id, notes } = await waiting();
    expect(await decide({ db: db, setup: setup }, { id, isRecorded: false, now: later(90) })).toMatchObject({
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
    const decided = await decide(
      { db: host.db, setup: host.setup },
      { id, isRecorded: true, now: later(90) },
    );
    expect(decided).toMatchObject({ answer: { noted: "stop" } });
  });

  it("what is no operation can only be left out", async () => {
    const { db, setup, id } = await waiting("a text");
    const decision = { id, isRecorded: true, now: later(90) };
    expect(await decide({ db: db, setup: setup }, decision)).toEqual(["malformed"]);
    expect(await decide({ db: db, setup: setup }, { ...decision, isRecorded: false })).toMatchObject({
      answer: null,
    });
  });

  it("two people at once, when it cannot be recorded: the second one finds it decided", async () => {
    const { db, setup, id } = await waiting("a text");
    const decided = await Promise.all([
      decide({ db: db, setup: setup }, { id, isRecorded: true, now: later(90) }),
      decide({ db: db, setup: setup }, { id, isRecorded: false, now: later(90) }),
    ]);
    expect(decided).toEqual([undefined, expect.objectContaining({ answer: null })]);
  });
});

it("RV-5: a reason the person did not see is not accepted: it stays, with all of them", async () => {
  const { db, setup, id, notes } = await waiting();
  const decision = { id, isRecorded: true, now: later(90), accepted: ["other"] };
  expect(await decide({ db, setup }, decision)).toEqual(["stopped"]);
  expect(await notes()).toEqual([]);
});

describe("the kind, when someone decides", () => {
  type Kind = OfflineKind<HostTables>;

  // The same review with the kind changed.
  const waitingWith = async (change: Partial<Kind>) => {
    const { setup, ...host } = await waiting();
    const changed = { ...setup, kinds: { note: { ...(setup.kinds["note"] as Kind), ...change } } };
    const decideAs = (as = setup): Promise<unknown> =>
      decide({ db: host.db, setup: as }, { id: host.id, isRecorded: true, now: later(90) });
    return { ...host, setup, changed, decideAs };
  };

  it("what stops it later is told with the rest, and accepted the next time", async () => {
    const { changed, decideAs, notes } = await waitingWith({ reasons: async () => ["stopped", "gone"] });
    expect(await decideAs(changed)).toEqual(["stopped", "gone"]);
    expect(await notes()).toEqual([]);
    expect(await decideAs(changed)).toMatchObject({ answer: { noted: "stop" } });
  });

  it("OQ-3: never recorded when the host has no such kind or version; once it has it, it is", async () => {
    const { setup, changed, decideAs, notes } = await waitingWith({ versions: [2] });
    for (const as of [{ ...setup, kinds: {} }, changed])
      expect(await decideAs(as)).toEqual(["stopped", "unknownKind"]);
    expect(await notes()).toEqual([]);
    expect(await decideAs()).toMatchObject({ answer: { noted: "stop" } });
  });

  it("a failure of the server decides nothing", async () => {
    const { changed, decideAs } = await waitingWith({ record: () => Promise.reject(new Error("broke")) });
    await expect(decideAs(changed)).rejects.toThrow("broke");
    expect(await decideAs()).toMatchObject({ answer: { noted: "stop" } });
  });

  it("without reasons of its own, it records what the module accepts", async () => {
    const { changed, decideAs } = await waitingWith({ reasons: undefined as never });
    expect(await decideAs(changed)).toMatchObject({ answer: { noted: "stop" } });
  });
});
