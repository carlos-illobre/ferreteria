// RF-AU-19 (CU-21): what the filters of Actividad ask the server: each one set, and the dates as the instants of
// whole business days in Buenos Aires, both ends included.
import { describe, expect, it } from "vitest";
import { activityQuery } from "./activityQuery";
import { noActivityFilters } from "./createActivity";

describe("activityQuery", () => {
  it("RF-AU-19: no filter asks for everything", () => {
    expect(activityQuery(noActivityFilters)).toBe("");
  });

  it("RF-AU-19: each filter, and the page before a seq", () => {
    const filters = {
      ...noActivityFilters,
      doneBy: "u2",
      doneTo: { kind: "role", id: "r1" },
      type: "roles.saved",
      group: "Roles",
      outcome: "rejected" as const,
    };
    expect(Object.fromEntries(new URLSearchParams(activityQuery(filters, 12)))).toEqual({
      doneBy: "u2",
      doneToKind: "role",
      doneToId: "r1",
      type: "roles.saved",
      group: "Roles",
      outcome: "rejected",
      before: "12",
    });
  });

  it.each(["today", "yesterday", "week", "month"] as const)(
    "S4 UI-13 RF-AU-19: «%s» is asked by its name: the server counts it from its own today, whenever the page opened",
    (dates) => {
      const query = new URLSearchParams(activityQuery({ ...noActivityFilters, dates }));
      expect([query.get("span"), query.get("from"), query.get("to")]).toEqual([dates, null, null]);
    },
  );

  it("RF-AU-19: between two days, both whole", () => {
    const dates = { from: "2026-12-01", to: "2026-12-03" };
    const query = new URLSearchParams(activityQuery({ ...noActivityFilters, dates }));
    expect([query.get("from"), query.get("to")]).toEqual([
      "2026-12-01T03:00:00.000Z",
      "2026-12-04T03:00:00.000Z",
    ]);
  });
});
