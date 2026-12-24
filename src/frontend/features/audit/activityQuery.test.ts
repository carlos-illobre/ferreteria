// RF-AU-19 (CU-21): what the filters of Actividad ask the server: each one set, and the dates as the instants of
// whole business days in Buenos Aires, both ends included.
import { describe, expect, it } from "vitest";
import { activityQuery } from "./activityQuery";
import { noActivityFilters } from "./createActivity";

const today = "2026-12-11";

describe("activityQuery", () => {
  it("RF-AU-19: no filter asks for everything", () => {
    expect(activityQuery(noActivityFilters, today)).toBe("");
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
    expect(Object.fromEntries(new URLSearchParams(activityQuery(filters, today, 12)))).toEqual({
      doneBy: "u2",
      doneToKind: "role",
      doneToId: "r1",
      type: "roles.saved",
      group: "Roles",
      outcome: "rejected",
      before: "12",
    });
  });

  it.each([
    ["today", "2026-12-11T03:00:00.000Z", "2026-12-12T03:00:00.000Z"],
    ["yesterday", "2026-12-10T03:00:00.000Z", "2026-12-12T03:00:00.000Z"],
    ["week", "2026-12-05T03:00:00.000Z", "2026-12-12T03:00:00.000Z"],
    ["month", "2026-11-12T03:00:00.000Z", "2026-12-12T03:00:00.000Z"],
  ] as const)("RF-AU-19: «%s» goes from %s to %s", (dates, from, to) => {
    const query = new URLSearchParams(activityQuery({ ...noActivityFilters, dates }, today));
    expect([query.get("from"), query.get("to")]).toEqual([from, to]);
  });

  it("RF-AU-19: between two days, both whole", () => {
    const dates = { from: "2026-12-01", to: "2026-12-03" };
    const query = new URLSearchParams(activityQuery({ ...noActivityFilters, dates }, today));
    expect([query.get("from"), query.get("to")]).toEqual([
      "2026-12-01T03:00:00.000Z",
      "2026-12-04T03:00:00.000Z",
    ]);
  });
});
