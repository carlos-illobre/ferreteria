// RF-CF-10, ADR-0048 §7 (plan C10): the kind of each copy, with the clock fixed. The closing copy is at 20:15 in
// Argentina (23:15 UTC), the copies of the hours at 11:00 (14:00 UTC).
import { describe, expect, it } from "vitest";
import { backupSettingValues } from "@shared/backup/backupSettingValue";
import { copyKindOf, type CopyRequest, type PastRun } from "./copyKind";

const production = backupSettingValues({}, "produccion");
const tests = backupSettingValues({}, "pruebas");
const closingOff = backupSettingValues({ backupClosingCopy: 0 }, "produccion");

const good = (kind: PastRun["kind"], startedAt: string): PastRun => ({ kind, status: "done", startedAt });
const failed = (kind: PastRun["kind"], startedAt: string): PastRun => ({ kind, status: "failed", startedAt });

const annual = good("anual", "2027-01-01T23:15:00Z");

type Case = [string, CopyRequest, string, PastRun[], typeof production, string];

const cases: Case[] = [
  [
    "the first closing copy of the year is the annual",
    "closing",
    "2027-01-01T23:15:00Z",
    [],
    production,
    "anual",
  ],
  [
    "the annual counts as the week's and the day's, so the next closing is a daily",
    "closing",
    "2027-01-02T23:15:00Z",
    [good("anual", "2027-01-01T23:15:00Z")],
    production,
    "diaria",
  ],
  [
    "the first closing copy of the week (Monday) is the weekly",
    "closing",
    "2027-01-04T23:15:00Z",
    [good("diaria", "2027-01-03T23:15:00Z"), good("anual", "2027-01-01T23:15:00Z")],
    production,
    "semanal",
  ],
  [
    "the first closing copy of the month is the monthly",
    "closing",
    "2027-02-01T23:15:00Z",
    [good("diaria", "2027-01-31T23:15:00Z"), good("anual", "2027-01-01T23:15:00Z")],
    production,
    "mensual",
  ],
  [
    "a closing copy skipped for no changes on day 1 leaves the annual to the next closing copy",
    "closing",
    "2027-01-02T23:15:00Z",
    [good("diaria", "2026-12-31T23:15:00Z")],
    production,
    "anual",
  ],
  [
    "a closing copy that failed hands its kind to the next good copy, even one of the hours",
    "frequent",
    "2027-01-02T14:00:00Z",
    [failed("anual", "2027-01-01T23:15:00Z"), good("diaria", "2026-12-31T23:15:00Z")],
    production,
    "anual",
  ],
  [
    "the hand-over goes on while the copies fail, the highest kind first",
    "frequent",
    "2027-01-02T16:00:00Z",
    [
      failed("frecuente", "2027-01-02T14:00:00Z"),
      failed("anual", "2027-01-01T23:15:00Z"),
      failed("diaria", "2026-12-31T23:15:00Z"),
      good("frecuente", "2026-12-31T18:00:00Z"),
    ],
    production,
    "anual",
  ],
  [
    "a failure before the last good copy hands nothing",
    "frequent",
    "2027-01-02T16:00:00Z",
    [good("anual", "2027-01-02T14:00:00Z"), failed("anual", "2027-01-01T23:15:00Z")],
    production,
    "frecuente",
  ],
  [
    "a copy of the hours is frequent",
    "frequent",
    "2027-01-04T14:00:00Z",
    [failed("frecuente", "2027-01-03T23:15:00Z")],
    production,
    "frecuente",
  ],
  [
    "the year and the day are Argentina's: 23:30 of December 31 is still 2026",
    "closing",
    "2027-01-01T02:30:00Z",
    [good("anual", "2026-01-01T23:15:00Z")],
    production,
    "mensual",
  ],
  [
    "with the closing copy off, the first good copy of the day takes the kind",
    "frequent",
    "2027-01-05T14:00:00Z",
    [good("frecuente", "2027-01-04T18:00:00Z"), good("semanal", "2027-01-04T14:00:00Z"), annual],
    closingOff,
    "diaria",
  ],
  [
    "with the closing copy off, the next ones of the day are frequent, also the one at the safety hour",
    "closing",
    "2027-01-06T02:00:00Z",
    [good("diaria", "2027-01-05T14:00:00Z"), good("semanal", "2027-01-04T14:00:00Z"), annual],
    closingOff,
    "frecuente",
  ],
  ["pruebas makes no annual nor monthly copies", "closing", "2027-01-01T23:15:00Z", [], tests, "semanal"],
  [
    "pruebas: the next closing copy of the week is a daily",
    "closing",
    "2027-01-02T23:15:00Z",
    [good("semanal", "2027-01-01T23:15:00Z")],
    tests,
    "diaria",
  ],
  [
    "a second closing copy the same day is still a daily",
    "closing",
    "2027-01-02T23:45:00Z",
    [good("diaria", "2027-01-02T23:15:00Z"), good("anual", "2027-01-01T23:15:00Z")],
    production,
    "diaria",
  ],
  ["a copy made by hand is manual", "manual", "2027-01-01T23:15:00Z", [], production, "manual"],
];

describe("copyKindOf", () => {
  it.each(cases)("RF-CF-10: %s", (...[, request, now, runs, settings, kind]: Case) => {
    expect(copyKindOf(request, { now: new Date(now).toISOString(), runs, settings })).toBe(kind);
  });
});
