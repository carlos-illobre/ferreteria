// How Reportes says each period and the one before (CU-16, RF-RE-01, RF-RE-05).
import { describe, expect, it } from "vitest";
import type { ReportPeriod } from "@shared/reports/types";
import { periodWords, type PeriodWords } from "./periodWords";

describe("periodWords", () => {
  it.each<[string, [ReportPeriod, string], PeriodWords]>([
    [
      "RF-RE-01: the day, against yesterday",
      ["day", "2026-12-16"],
      {
        range: "Hoy, miércoles 16/12",
        stretchName: "Por hora",
        than: "que ayer",
        salesThan: "que ayer",
        now: "hoy",
        before: "ayer",
      },
    ],
    [
      "RF-RE-01: the week from Monday to Sunday",
      ["week", "2026-12-16"],
      {
        range: "Del 14/12 al 20/12",
        stretchName: "Por día",
        than: "que la anterior",
        salesThan: "que la anterior",
        now: "esta semana",
        before: "la semana anterior",
      },
    ],
    [
      "RF-RE-05: the month's sales say they are compared up to this day",
      ["month", "2026-12-16"],
      {
        range: "Diciembre",
        stretchName: "Por día",
        than: "que noviembre",
        salesThan: "que noviembre a esta altura",
        now: "este mes",
        before: "en noviembre",
      },
    ],
    [
      "RF-RE-05: in January, the month before is December",
      ["month", "2026-01-05"],
      {
        range: "Enero",
        stretchName: "Por día",
        than: "que diciembre",
        salesThan: "que diciembre a esta altura",
        now: "este mes",
        before: "en diciembre",
      },
    ],
    [
      "RF-RE-01: the year by month",
      ["year", "2026-12-16"],
      {
        range: "2026",
        stretchName: "Por mes",
        than: "que 2025",
        salesThan: "que 2025",
        now: "este año",
        before: "en 2025",
      },
    ],
  ])("%s", (_, [period, today], expected) => {
    expect(periodWords[period](today)).toEqual(expected);
  });
});
