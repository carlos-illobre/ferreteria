// What each person sees and reviews (ADR-0052 §1, RF-AN-01, RF-AN-02, RF-AN-04): the list, the count and the detail
// only of the kinds they see; one they do not see does not exist for them; reviewing asks for the kind's own
// permission and a comment, and only an open one.
import type { Kysely } from "kysely";
import { beforeEach, describe, expect, it } from "vitest";
import { anomalyTestDb, at, openLate, openSync, refusal, testSetup, viewer } from "./anomaliesFixtures";
import { closeAnomaly } from "./closeAnomaly";
import { countOpen } from "./countOpen";
import { listAnomalies } from "./listAnomalies";
import { markReviewed } from "./markReviewed";
import { readAnomaly } from "./readAnomaly";
import type { AnomalyTables } from "./tables";
import { lateReturn } from "./anomaliesFixtures";

const desk = viewer("u1", ["loans.view", "loans.resolve"]);
const watcher = viewer("u2", ["ops.errors"]);
const nobody = viewer("u3", []);
const setup = testSetup();

let db: Kysely<AnomalyTables>;
let ids: { dune: string; emma: string; sync: string };

beforeEach(async () => {
  db = await anomalyTestDb();
  await openLate(db, "Dune", "09:00");
  await openSync(db, "10:00");
  await openLate(db, "Emma", "11:00");
  const all = await listAnomalies(db, setup, viewer("u0", ["loans.view", "ops.errors"]));
  const idOf = (subject: string): string => all.find((row) => row.subject === subject)?.id ?? "";
  ids = { dune: idOf("Dune"), emma: idOf("Emma"), sync: idOf("mail") };
});

const review = (id: string, who = desk, comment = "Called them") =>
  db.transaction().execute((trx) => markReviewed(trx, setup, { id, comment, viewer: who, now: at("12:00") }));

describe("listAnomalies and countOpen", () => {
  it("RF-AN-04: each person lists and counts only the kinds they see", async () => {
    const subjects = async (who = desk) =>
      (await listAnomalies(db, setup, who)).map(({ subject }) => subject);
    expect(await subjects(desk)).toEqual(["Emma", "Dune"]);
    expect(await subjects(watcher)).toEqual(["mail"]);
    expect(await subjects(nobody)).toEqual([]);
    expect(await countOpen(db, setup, desk)).toBe(2);
    expect(await countOpen(db, setup, watcher)).toBe(1);
    expect(await countOpen(db, setup, nobody)).toBe(0);
  });

  it("RF-AN-01: the open ones first, newest first; reviewed or closed ones after, and not counted", async () => {
    await review(ids.emma);
    await closeAnomaly(db, { kind: lateReturn, key: "Dune", now: at("12:30") });
    await openLate(db, "Ivanhoe", "08:00");
    expect((await listAnomalies(db, setup, desk)).map(({ subject }) => subject)).toEqual([
      "Ivanhoe",
      "Emma",
      "Dune",
    ]);
    expect(await countOpen(db, setup, desk)).toBe(1);
  });
});

describe("readAnomaly", () => {
  it("RF-AN-04: the detail of one they see", async () => {
    expect(await readAnomaly(db, setup, { id: ids.sync, viewer: watcher })).toMatchObject({
      kind: "syncFailed",
      subject: "mail",
      userId: null,
      data: { service: "mail" },
    });
  });

  it("RF-AN-04: one of a kind they do not see is 404, as one that does not exist", async () => {
    const notFound = { status: 404, code: "anomaly_not_found" };
    expect(await refusal(readAnomaly(db, setup, { id: ids.sync, viewer: desk }))).toEqual(notFound);
    expect(await refusal(readAnomaly(db, setup, { id: "nope", viewer: desk }))).toEqual(notFound);
  });

  it("ADR-0052 §1: one of a kind the host no longer declares exists for nobody", async () => {
    await db.updateTable("anomaly").set({ type: "gone" }).where("id", "=", ids.dune).execute();
    expect(await refusal(readAnomaly(db, setup, { id: ids.dune, viewer: desk }))).toEqual({
      status: 404,
      code: "anomaly_not_found",
    });
  });
});

describe("markReviewed", () => {
  it("RF-AN-02: marked reviewed with a comment, by whom and when", async () => {
    await review(ids.dune);
    expect(await readAnomaly(db, setup, { id: ids.dune, viewer: desk })).toMatchObject({
      reviewedAt: at("12:00").toISOString(),
      reviewedBy: "u1",
      reviewComment: "Called them",
    });
  });

  it("RF-AN-04: one they do not see is 404; one they see but may not review, the host's refusal", async () => {
    expect(await refusal(review(ids.sync, desk))).toEqual({ status: 404, code: "anomaly_not_found" });
    expect(await refusal(review(ids.sync, watcher))).toEqual({ host: "ops.review" });
    await review(ids.sync, viewer("u4", ["ops.errors", "ops.review"]));
    expect(await countOpen(db, setup, watcher)).toBe(0);
  });

  it("RF-AN-02: without a comment it is not reviewed", async () => {
    expect(await refusal(review(ids.dune, desk, "  "))).toEqual({ status: 400, code: "comment_required" });
    expect(await countOpen(db, setup, desk)).toBe(2);
  });

  it("RF-AN-02: one already reviewed or closed by itself is no longer open", async () => {
    await review(ids.dune);
    await closeAnomaly(db, { kind: lateReturn, key: "Emma", now: at("12:00") });
    const notOpen = { status: 409, code: "anomaly_not_open" };
    expect(await refusal(review(ids.dune))).toEqual(notOpen);
    expect(await refusal(review(ids.emma))).toEqual(notOpen);
  });
});
