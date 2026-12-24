// S4 UI-11 (RF-AU-05, ADR-0050 §9): a parameter changed reads in its own unit, never as money; how long the activity is
// kept says its name and unit, and the years the app keeps while a lowering waits are not shown.
import { describe, expect, it } from "vitest";
import { activityChanges } from "./activityChanges";

const param = (id: string, fields: Record<string, readonly [unknown, unknown] | { changed: true }>) => ({
  table: "param",
  key: { id },
  kind: "update" as const,
  fields,
});

describe("a parameter changed, in Actividad", () => {
  it("S4 UI-11: «Años que se guarda la actividad: 10 años → 3 años»; the years kept meanwhile, not shown", () => {
    const changes = [
      param("audit.years", { value_e4: [100_000, 30_000] }),
      param("audit.yearsBefore", { value_e4: [null, 100_000] }),
      param("audit.chainCheckDays", { value_e4: [null, 10_000] }),
    ];
    expect(activityChanges(changes, [])).toEqual([
      {
        record: "Actividad",
        fields: [{ name: "Años que se guarda la actividad", before: "10 años", after: "3 años" }],
      },
      { record: "Actividad", fields: [{ name: "Cada cuántos días se revisa el registro", after: "1 día" }] },
    ]);
  });

  it("S4 UI-11: any other parameter, by its id and its value in its own unit; a hidden one, only that it changed", () => {
    expect(
      activityChanges(
        [
          param("round", { value_e4: [10_000_000, 5_000_000] }),
          param("x", { value_e4: { changed: true } }),
          param("late", { value_e4: [30_000, null] }),
        ],
        [],
      ),
    ).toEqual([
      { record: "Parámetro round", fields: [{ name: "Valor", before: "1000", after: "500" }] },
      { record: "Parámetro x", fields: [{ name: "Valor", isHidden: true }] },
      { record: "Parámetro late", fields: [{ name: "Valor", before: "3" }] },
    ]);
  });
});
