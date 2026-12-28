// RF-CF-10, ADR-0048 §7 and §8 (plan C10): what the retention keeps, along invented years of copies that all go
// well (three in the hours and the closing one, every day), and the rules that never delete before time.
import { describe, expect, it } from "vitest";
import { backupSettingValues } from "@shared/backup/backupSettingValue";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import type { BackupCopyKind } from "@shared/backup/types";
import { copyKindOf, pastDays, type CopyRequest, type PastRun } from "./copyKind";
import { keepOf, surplusOf, type KeptCopy } from "./retention";

const production = backupSettingValues({}, "produccion");
const tests = backupSettingValues({}, "pruebas");
const dayMs = 86_400_000;
// 11:00, 13:00 and 15:00 in Argentina, then the closing copy at 20:15.
const schedule: [CopyRequest, number][] = [
  ["frequent", 14 * 60],
  ["frequent", 16 * 60],
  ["frequent", 18 * 60],
  ["closing", 23 * 60 + 15],
];

interface Simulation {
  kept: KeptCopy[];
  made: PastRun[];
}

const copyAt = (
  sim: Simulation,
  [request, now]: [CopyRequest, string],
  settings: BackupSettingValues,
): void => {
  const kind = copyKindOf(request, { now, runs: sim.made, settings });
  const copy = { id: now, kind, startedAt: now, ...keepOf({ kind, startedAt: now }, settings) };
  if (kind !== "manual") sim.made.unshift({ kind, status: "done", startedAt: now });
  // As pastRuns reads them: only those of the last pastDays days.
  const since = new Date(Date.parse(now) - pastDays * dayMs).toISOString();
  sim.made = sim.made.filter(({ startedAt }) => startedAt >= since);
  sim.kept.push(copy);
  const surplus = new Set(surplusOf(sim.kept, { settings, now, lastId: copy.id }));
  sim.kept = sim.kept.filter((kept) => !surplus.has(kept));
};

const simulate = (
  settings: BackupSettingValues,
  days: { from: string; to: string },
  copies = schedule,
): Simulation => {
  const sim: Simulation = { kept: [], made: [] };
  for (let day = Date.parse(days.from); day <= Date.parse(days.to); day += dayMs)
    for (const [request, minute] of copies)
      copyAt(sim, [request, new Date(day + minute * 60_000).toISOString()], settings);
  return sim;
};

const countOf = (kept: readonly KeptCopy[]): Partial<Record<BackupCopyKind, number>> =>
  Object.fromEntries(
    ["frecuente", "diaria", "semanal", "mensual", "anual"]
      .map((kind) => [kind, kept.filter((copy) => copy.kind === kind).length])
      .filter(([, count]) => count !== 0),
  );

const yearsOf = (kept: readonly KeptCopy[]): string[] =>
  kept.filter(({ kind }) => kind === "anual").map(({ startedAt }) => startedAt.slice(0, 4));

const copy = (kind: BackupCopyKind, day: number, keep: Partial<KeptCopy> = {}): KeptCopy => ({
  id: `copia-${kind}-${day}`,
  kind,
  startedAt: new Date(Date.parse("2027-03-01T23:15:00Z") + day * dayMs).toISOString(),
  keepCount: null,
  keepUntil: null,
  ...keep,
});

describe("the retention", () => {
  it.each([
    ["production", production, { frecuente: 8, diaria: 7, semanal: 4, mensual: 11, anual: 1 }],
    ["pruebas, without annuals", tests, { diaria: 3, semanal: 1 }],
  ])("RF-CF-10: after a year of copies, %s keeps the last N of each kind", (_, settings, kept) => {
    const sim = simulate(settings, { from: "2027-01-01T00:00:00Z", to: "2027-12-31T00:00:00Z" });
    expect(countOf(sim.kept)).toEqual(kept);
    const weeklies = sim.kept.filter(({ kind }) => kind === "semanal").map(({ startedAt }) => startedAt);
    expect(weeklies.at(-1)).toBe("2027-12-27T23:15:00.000Z");
  });

  it("RF-CF-10: in production each annual is kept 10 years, no less", () => {
    // Only the closing copies: those of the hours are always frequent and never touch the annuals nor the monthlies.
    const closings = schedule.filter(([request]) => request === "closing");
    const days = { from: "2027-01-01T00:00:00Z", to: "2037-12-31T00:00:00Z" };
    const sim = simulate(production, days, closings);
    expect(yearsOf(sim.kept)).toEqual([
      "2028",
      "2029",
      "2030",
      "2031",
      "2032",
      "2033",
      "2034",
      "2035",
      "2036",
      "2037",
    ]);
    expect(countOf(sim.kept)).toMatchObject({ mensual: 12, anual: 10 });
  });

  it("RF-CF-10: never the last good copy, though its kind keeps none", () => {
    const last = copy("frecuente", 1, { keepCount: 0 });
    const older = copy("frecuente", 0, { keepCount: 0 });
    expect(surplusOf([older, last], { settings: tests, now: last.startedAt, lastId: last.id })).toEqual([
      older,
    ]);
  });

  it("ADR-0048 §7: lowering a number rules for the new copies; those made before keep the time they had", () => {
    const fewer = { ...production, backupKeepMonthly: 6 };
    const before = Array.from({ length: 12 }, (_, month) => copy("mensual", month * 30, { keepCount: 12 }));
    const next = copy("mensual", 360, keepOf({ kind: "mensual", startedAt: "2028-02-24T23:15:00Z" }, fewer));
    expect(next.keepCount).toBe(6);
    const surplus = surplusOf([...before, next], { settings: fewer, now: next.startedAt, lastId: next.id });
    expect(surplus).toEqual([before[0]]);
  });

  it("ADR-0048 §7: raising a number keeps the copies made before longer too", () => {
    const more = { ...production, backupKeepDaily: 10 };
    const dailies = Array.from({ length: 10 }, (_, day) => copy("diaria", day, { keepCount: 7 }));
    const last = dailies.at(-1) as KeptCopy;
    expect(surplusOf(dailies, { settings: more, now: last.startedAt, lastId: last.id })).toEqual([]);
  });

  it("RF-CF-10: never an annual before its time: the later of what it was made with and today's setting", () => {
    const made = copy("anual", 0, keepOf({ kind: "anual", startedAt: "2027-03-01T23:15:00Z" }, production));
    expect(made.keepUntil).toBe("2037-03-01T23:15:00.000Z");
    const kept = (now: string, settings: BackupSettingValues) =>
      surplusOf([made], { settings, now, lastId: "otra" }).length === 0;
    expect(kept("2037-03-01T23:14:00.000Z", tests)).toBe(true);
    expect(kept("2037-03-01T23:15:00.000Z", production)).toBe(false);
    expect(kept("2040-03-01T23:14:00.000Z", { ...production, backupAnnualYears: 13 })).toBe(true);
    const rebuilt = { ...made, keepUntil: null };
    expect(
      surplusOf([rebuilt], { settings: production, now: "2037-03-02T00:00:00.000Z", lastId: "otra" }),
    ).toEqual([rebuilt]);
  });

  it("RF-CF-10: copies dated ahead (a clock that was ahead and is back) go before the real ones", () => {
    const ahead = Array.from({ length: 7 }, (_, day) => copy("diaria", 400 + day));
    const real = Array.from({ length: 7 }, (_, day) => copy("diaria", day));
    const last = real.at(-1) as KeptCopy;
    const surplus = surplusOf([...ahead, ...real], {
      settings: production,
      now: last.startedAt,
      lastId: last.id,
    });
    expect(surplus.map(({ id }) => id).sort()).toEqual(ahead.map(({ id }) => id).sort());
  });

  it("RF-CF-10: the copies made by hand keep their own last N", () => {
    const manuals = Array.from({ length: 4 }, (_, day) => copy("manual", day));
    const last = manuals.at(-1) as KeptCopy;
    expect(surplusOf(manuals, { settings: production, now: last.startedAt, lastId: last.id })).toEqual([
      manuals[0],
    ]);
  });
});
