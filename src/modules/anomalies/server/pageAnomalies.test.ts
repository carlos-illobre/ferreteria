// S5 SRV-10 (RF-AN-01, RF-AN-04, ADR-0052 §1): the list comes in pages, the open ones first and each part newest first,
// with how many the filters leave over the whole set and how many of each kind are open; only the kinds the person
// sees, filtered in the query.
import type { Kysely } from "kysely";
import { beforeEach, describe, expect, it } from "vitest";
import { anomalyTestDb, at, openLate, openSync, testSetup, viewer } from "./anomaliesFixtures";
import { countOpenByKind } from "./countOpenByKind";
import { markReviewed } from "./markReviewed";
import { pageAnomalies, type AnomalyPageQuery } from "./pageAnomalies";
import type { AnomalyTables } from "./tables";

const everyone = viewer("u0", ["loans.view", "loans.resolve", "ops.errors"]);
const desk = viewer("u1", ["loans.view", "loans.resolve"]);
const setup = testSetup();

let db: Kysely<AnomalyTables>;

const all: AnomalyPageQuery = { isDoneShown: true, limit: 2 };

const subjects = async (query: AnomalyPageQuery, who = everyone) =>
  (await pageAnomalies(db, setup, { ...query, viewer: who })).rows.map(({ subject }) => subject);

const review = async (subject: string): Promise<void> => {
  const { rows } = await pageAnomalies(db, setup, { viewer: everyone, ...all, limit: 50 });
  const id = rows.find((row) => row.subject === subject)?.id ?? "";
  await db
    .transaction()
    .execute((trx) => markReviewed(trx, setup, { id, comment: "Visto", viewer: desk, now: at("12:00") }));
};

// Five late returns from 09:00 to 11:00 and the mail failing at 10:30; Cleo and Ana reviewed.
beforeEach(async () => {
  db = await anomalyTestDb();
  for (const [book, time] of [
    ["Ana", "09:00"],
    ["Bea", "09:30"],
    ["Cleo", "10:00"],
    ["Dora", "10:15"],
    ["Emma", "11:00"],
  ])
    await openLate(db, book ?? "", time);
  await openSync(db, "10:30");
  await review("Cleo");
  await review("Ana");
});

describe("pageAnomalies", () => {
  it("S5 SRV-10: page after page, the open ones first, then the reviewed ones, each part newest first; none twice", async () => {
    const first = await pageAnomalies(db, setup, { ...all, viewer: everyone });
    expect([first.rows.map(({ subject }) => subject), first.total]).toEqual([["Emma", "mail"], 6]);
    const second = await pageAnomalies(db, setup, {
      viewer: everyone,
      ...all,
      ...(first.next ? { after: first.next } : {}),
    });
    expect(second.rows.map(({ subject }) => subject)).toEqual(["Dora", "Bea"]);
    const third = await pageAnomalies(db, setup, {
      viewer: everyone,
      ...all,
      ...(second.next ? { after: second.next } : {}),
    });
    expect([third.rows.map(({ subject }) => subject), third.next]).toEqual([["Cleo", "Ana"], null]);
  });

  it("S5 SRV-10: a page that ends among the reviewed ones goes on with them", async () => {
    const first = await pageAnomalies(db, setup, { ...all, limit: 5, viewer: everyone });
    expect(first.next).toMatchObject({ isOpen: false });
    expect(await subjects({ ...all, limit: 5, ...(first.next ? { after: first.next } : {}) })).toEqual([
      "Ana",
    ]);
  });

  it("S5 SRV-10: without the reviewed ones, only the open ones, and the total says so", async () => {
    const page = await pageAnomalies(db, setup, { viewer: everyone, isDoneShown: false, limit: 10 });
    expect([page.rows.map(({ subject }) => subject), page.total, page.next]).toEqual([
      ["Emma", "mail", "Dora", "Bea"],
      4,
      null,
    ]);
  });

  it("S5 SRV-10: by kind and from a day, over the whole set; a kind the person does not see brings nothing", async () => {
    expect(await subjects({ ...all, kinds: ["syncFailed"], limit: 10 })).toEqual(["mail"]);
    expect(await subjects({ ...all, kinds: ["syncFailed"], limit: 10 }, desk)).toEqual([]);
    await db
      .updateTable("anomaly")
      .set({ day: "2026-12-20" })
      .where("subject", "in", ["Emma", "Ana"])
      .execute();
    const fromToday = await pageAnomalies(db, setup, {
      viewer: everyone,
      ...all,
      sinceDay: "2026-12-22",
      limit: 10,
    });
    expect([fromToday.rows.map(({ subject }) => subject), fromToday.total]).toEqual([
      ["mail", "Dora", "Bea", "Cleo"],
      4,
    ]);
  });

  it("S5 SRV-10: one reviewed between two pages comes again with the reviewed ones; none is skipped", async () => {
    const first = await pageAnomalies(db, setup, { ...all, viewer: everyone });
    await review("Emma");
    const rest = await pageAnomalies(db, setup, {
      viewer: everyone,
      ...all,
      limit: 10,
      ...(first.next ? { after: first.next } : {}),
    });
    expect(rest.rows.map(({ subject }) => subject)).toEqual(["Dora", "Bea", "Emma", "Cleo", "Ana"]);
  });

  it("RF-AN-04: without a visible kind, nothing is asked", async () => {
    expect(await pageAnomalies(db, setup, { ...all, viewer: viewer("u3", []) })).toEqual({
      rows: [],
      total: 0,
      next: null,
    });
  });
});

describe("countOpenByKind", () => {
  it("S5 SRV-10: how many of each kind are open, over the whole set, only the kinds the person sees", async () => {
    expect(await countOpenByKind(db, setup, everyone)).toEqual({ lateReturn: 3, syncFailed: 1 });
    expect(await countOpenByKind(db, setup, desk)).toEqual({ lateReturn: 3 });
    expect(await countOpenByKind(db, setup, viewer("u3", []))).toEqual({});
  });
});
