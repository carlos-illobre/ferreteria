// RF-AN-10 (ADR-0052 §3, ADR-0037): the application's errors are deleted by themselves the years of Administración
// after being reviewed; nothing else is, and never on a day that does not follow the last one closely (S4 SRV-15).
import { describe, expect, it } from "vitest";
import { genericKindIds } from "@modules/anomalies/shared/genericKinds";
import { anomalyCatalog } from "@shared/anomalies/anomalyCatalog";
import { ranEveryDay } from "@backend/app/daysRunFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import { dailyTask } from "./pruneReviewedErrors";

const now = "2026-12-16T15:00:00.000Z";
const { serverError, screenError } = genericKindIds;

const rowOf = (id: string, type: string, reviewed: string | null) => ({
  ...{ id, type, key: id, open_key: null, subject: "x", data: null, origin_id: null, user_id: null },
  ...{ created_at: "2015-01-01T12:00:00.000Z", day: "2015-01-01", last_at: null, occurrences: 1 },
  ...{ closed_at: null, reviewed_at: reviewed, reviewed_by: null, review_comment: null },
});

const appWith = async (rows: ReturnType<typeof rowOf>[], lastRun: string | null = now) => {
  const app = await testApp();
  for (let at = 0; at < rows.length; at += 500)
    await app.db
      .insertInto("anomaly")
      .values(rows.slice(at, at + 500))
      .execute();
  if (lastRun) await ranEveryDay(app.db, lastRun);
  return app;
};
const setYears = ({ db }: TestApp, years: number) =>
  db
    .insertInto("param")
    .values({ id: "errorYears", value_e4: years * 10_000, updated_at: now })
    .execute();
const run = ({ db, filesDir }: TestApp): Promise<void> =>
  dailyTask({ db, filesDir, clock: () => new Date(now) });
const left = async ({ db }: TestApp): Promise<string[]> =>
  (await db.selectFrom("anomaly").select("id").orderBy("id").execute()).map(({ id }) => id);

const byAge = [
  rowOf("a-open", serverError, null),
  rowOf("b-10", serverError, "2016-12-01T12:00:00.000Z"),
  rowOf("c-2", screenError, "2024-12-20T12:00:00.000Z"),
  rowOf("d-1", serverError, "2025-12-16T14:59:59.000Z"),
  rowOf("e-less", serverError, "2025-12-16T15:00:01.000Z"),
];

describe("deleting the errors already reviewed (daily)", () => {
  it("RF-AN-10: a year after being reviewed, not after happening; an open one stays, however old", async () => {
    const app = await appWith(byAge);
    await run(app);
    expect(await left(app)).toEqual(["a-open", "e-less"]);
  });

  it("RF-AN-10 RF-AN-04: of the whole catalogue only the application's errors go: no business, copies nor security", async () => {
    const ids = [...anomalyCatalog.keys()].sort();
    const app = await appWith(ids.map((id) => rowOf(id, id, "2010-01-01T12:00:00.000Z")));
    await run(app);
    expect((await left(app)).sort()).toEqual(ids.filter((id) => id !== serverError && id !== screenError));
    const pruned = [...anomalyCatalog.values()].filter((kind) => kind.isPrunedOnceReviewed);
    expect(pruned.map(({ seeWith }) => seeWith)).toEqual(["anomalies.errors", "anomalies.errors"]);
  });

  it.each([
    ["3 years", 3, ["a-open", "c-2", "d-1", "e-less"]],
    ["a year and a half, as 2", 1.5, ["a-open", "c-2", "d-1", "e-less"]],
    ["0, out of its range, as the initial 1", 0, ["a-open", "e-less"]],
  ])("RF-AN-10 RF-CF-04: with %s", async (_, years, expected) => {
    const app = await appWith(byAge);
    await setYears(app, years);
    await run(app);
    expect(await left(app)).toEqual(expected);
  });

  it("RF-AN-10: all of them the same day, 1000 at a time", async () => {
    const app = await appWith(
      Array.from({ length: 1002 }, (_, n) => rowOf(`e${n}`, screenError, "2020-01-01T12:00:00.000Z")),
    );
    await run(app);
    expect(await left(app)).toEqual([]);
  });

  it.each([
    ["a clock gone ahead, or the app off for long", "2026-11-02T15:00:00.000Z"],
    ["a restored copy, or a new database", null],
  ])("RF-AN-10 S4 SRV-15: %s deletes nothing that day", async (_, lastRun) => {
    const app = await appWith(byAge, lastRun);
    await run(app);
    expect(await left(app)).toHaveLength(byAge.length);
  });

  it("RF-AN-10 S4 SRV-15: nor the days after, while the clock stays ahead", async () => {
    const app = await appWith(byAge, "2016-12-16T15:00:00.000Z");
    for (const day of [13, 14, 15]) {
      const started_at = `2026-12-${day}T15:00:00.000Z`;
      await app.db
        .insertInto("daily_run")
        .values({ day: started_at.slice(0, 10), started_at })
        .execute();
    }
    await run(app);
    expect(await left(app)).toHaveLength(byAge.length);
  });
});
