// RF-AN-05, RF-AN-07: a screen-error report is kept as one anomaly per signature that counts, with nothing of who sent
// it and its message redacted again; past the session's limit per hour it is not kept and the account opens
// «reportFlood»; past the new signatures of the day it adds to «Other screen errors»; too big or outside the schema
// it is not kept. It always answers { kept }.
import type { Kysely } from "kysely";
import { beforeEach, describe, expect, it } from "vitest";
import type { ScreenErrorReport } from "../shared/screenErrorSchema";
import { anomalyTestDb, at, emptyDb, errorSetup, errorWatcher, testSetup } from "./anomaliesFixtures";
import { listAnomalies } from "./listAnomalies";
import { receiveScreenError } from "./receiveScreenError";
import { createReportLimiter, type ReportLimiter } from "./reportLimiter";
import type { AnomalyTables } from "./tables";

const report = (overrides: Partial<ScreenErrorReport> = {}): ScreenErrorReport => ({
  name: "TypeError",
  message: "x is undefined",
  screen: "/product/:id",
  frames: [{ file: "/assets/index-a1.js", fn: "render", line: 1, column: 200 }],
  version: "1.4.0",
  cause: "error",
  ...overrides,
});

let db: Kysely<AnomalyTables>;
let limiter: ReportLimiter;

beforeEach(async () => {
  db = await anomalyTestDb();
  limiter = createReportLimiter();
});

const receive = (sent: unknown, sessionKey = "s1", { time = "10:00", setup = errorSetup() } = {}) =>
  receiveScreenError(db, setup, { report: sent, sessionKey, userId: "u1", limiter, now: at(time) });

const shown = async () =>
  (await listAnomalies(db, errorSetup(), errorWatcher())).map(({ kind, subject, userId, occurrences }) => ({
    kind,
    subject,
    userId,
    occurrences,
  }));

describe("receiveScreenError", () => {
  it("RF-AN-05: keeps the report with its screen as declared, redacted again and without who sent it", async () => {
    const frames = [{ file: "/assets/index-a1.js", fn: "of usuario1@ejemplo.com", line: 1, column: 200 }];
    const sent = { name: "Error 12345", message: 'Bad "Juan" 12345', frames };
    expect(await receive(report(sent))).toEqual({ kept: true });
    const [row] = await listAnomalies(db, errorSetup(), errorWatcher());
    expect(row).toMatchObject({ kind: "screenError", subject: "/product/:id", userId: null, originId: null });
    expect(row?.data).toEqual(
      report({
        name: "Error …",
        message: 'Bad "…" …',
        frames: [{ ...report().frames[0], fn: "of …" }],
      } as never),
    );
  });

  it("RF-AN-06: the same signature adds to the open one, with the latest frames", async () => {
    await receive(report({ message: "Item 3 missing" }), "s1");
    await receive(report({ message: "Item 4 missing", version: "1.5.0" }), "s2");
    await receive(report({ screen: "/sell" }), "s3");
    expect((await shown()).map(({ subject, occurrences }) => [subject, occurrences])).toEqual([
      ["/sell", 1],
      ["/product/:id", 2],
    ]);
    const rows = await listAnomalies(db, errorSetup(), errorWatcher());
    expect(rows[1]?.data).toMatchObject({ version: "1.5.0" });
  });

  it("RF-AN-07: past the session's limit per hour it is not kept and the account opens reportFlood", async () => {
    const answers = [];
    for (const time of ["10:00", "10:10", "10:20", "10:30"])
      answers.push(await receive(report(), "s1", { time }));
    answers.push(
      await receive(report(), "s2", { time: "10:40" }),
      await receive(report(), "s1", { time: "11:00" }),
    );
    expect(answers.map(({ kept }) => kept)).toEqual([true, true, false, false, true, true]);
    expect(await shown()).toEqual([
      { kind: "reportFlood", subject: "u1", userId: "u1", occurrences: 2 },
      { kind: "screenError", subject: "/product/:id", userId: null, occurrences: 4 },
    ]);
  });

  it("RF-AN-07: a flood of refused reports stops being written past the limit an hour of the account", async () => {
    for (let index = 0; index < 50; index++) await receive(report(), "s1");
    expect((await shown()).map(({ kind, occurrences }) => [kind, occurrences])).toEqual(
      expect.arrayContaining([
        ["reportFlood", 30],
        ["screenError", 2],
      ]),
    );
  });

  it("RF-AN-07: past the new signatures of the day, the rest add to «Other screen errors»; the next day, new ones", async () => {
    const screens = ["/a", "/b", "/c", "/d", "/a"];
    for (const [index, screen] of screens.entries()) await receive(report({ screen }), `s${index}`);
    await receive(report({ screen: "/e" }), "s9", { setup: { ...errorSetup(), dayOf: () => "2026-12-23" } });
    expect((await shown()).map(({ subject, occurrences }) => [subject, occurrences])).toEqual([
      ["/e", 1],
      ["other", 2],
      ["/b", 1],
      ["/a", 2],
    ]);
  });

  it.each([
    [
      "bigger than the limit",
      report({ message: "x".repeat(300), frames: Array(3).fill(report().frames[0]) }),
    ],
    ["a text over its bound", report({ name: "x".repeat(61) })],
    [
      "more than 10 frames",
      report({ frames: Array(11).fill({ file: "/a.js", fn: "f", line: 1, column: 1 }) }),
    ],
    ["an extra field", { ...report(), email: "usuario1@ejemplo.com" }],
    ["a screen with an id", report({ screen: "/product/4567" })],
    ["a screen with its query", report({ screen: "/customers?name=juan" })],
    ["a file that is no path", report({ frames: [{ file: "Juan Pérez", fn: "f", line: 1, column: 1 }] })],
    ["another cause", { ...report(), cause: "timeout" }],
    ["not a report", "boom"],
    ["nothing", undefined],
  ])("RF-AN-07: %s is not kept", async (_, sent) => {
    expect(await receive(sent)).toEqual({ kept: false });
    expect(await shown()).toEqual([]);
  });

  it("RF-AN-07: without the generic kinds or the table it keeps nothing and still answers", async () => {
    expect(await receive(report(), "s1", { setup: testSetup() })).toEqual({ kept: false });
    const setup = { ...testSetup(), limits: errorSetup().limits };
    for (const time of ["10:01", "10:02", "10:03"]) await receive(report(), "s1", { time, setup });
    expect(await shown()).toEqual([]);
    db = emptyDb();
    expect(await receive(report(), "s7")).toEqual({ kept: false });
  });
});
