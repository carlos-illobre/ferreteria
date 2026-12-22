// What the «Actividad» list may ask (RF-AU-19, ADR-0050 §9): each filter read from a query, every text up to 100
// letters, a page of up to 100 entries, and anything else refused.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { auditFilterSchema } from "./auditSchemas";

const parsed = (query: Record<string, string>) => v.safeParse(auditFilterSchema, query);

describe("auditFilterSchema", () => {
  it("RF-AU-19: every filter of the list, from a query, with the page as numbers", () => {
    const query = {
      from: "2026-01-03T03:00:00.000Z",
      to: "2026-03-06T03:00:00.000Z",
      doneBy: "user-1",
      doneToKind: "role",
      doneToId: "role-1",
      type: "roles.changed",
      group: "Roles",
      outcome: "rejected",
      before: "120",
      limit: "50",
    };
    expect(v.parse(auditFilterSchema, query)).toEqual({ ...query, before: 120, limit: 50 });
    expect(v.parse(auditFilterSchema, {})).toEqual({});
  });

  it("RF-AU-19: texts of 100 letters and pages of 100 fit; one more does not", () => {
    expect(parsed({ doneBy: "a".repeat(100), limit: "100" }).success).toBe(true);
    for (const name of ["doneBy", "doneToKind", "doneToId", "type", "group"])
      expect(parsed({ [name]: "a".repeat(101) }).success).toBe(false);
    expect(parsed({ limit: "101" }).success).toBe(false);
  });

  it("RF-AU-19: a date not written as the server writes it, another outcome or a page that is no number is refused", () => {
    for (const from of [
      "2026-01-03",
      "2026-01-03T03:00:00Z",
      "2026-02-30T03:00:00.000Z",
      "2026-13-01T03:00:00.000Z",
    ])
      expect(parsed({ from }).success).toBe(false);
    expect(parsed({ outcome: "maybe" }).success).toBe(false);
    for (const before of ["0", "-1", "1.5", "x", "9".repeat(16)])
      expect(parsed({ before }).success).toBe(false);
  });
});
