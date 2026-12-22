// The catalogue of types of action (RF-AU-20, ADR-0050 §1.1): by id, and a repeated id or icon does not start.
import { describe, expect, it } from "vitest";
import { testAuditTypes } from "../server/auditHostFixtures";
import { buildAuditCatalog } from "./buildAuditCatalog";
import type { AuditTypeDeclaration } from "./types";

const first = testAuditTypes[0] as AuditTypeDeclaration;

describe("buildAuditCatalog", () => {
  it("RF-AU-20: each type by its id, with its text built from the entry", () => {
    const catalog = buildAuditCatalog(testAuditTypes);
    expect([...catalog.keys()]).toEqual(testAuditTypes.map(({ id }) => id));
    const imported = catalog.get("notes.imported");
    expect(imported?.tone).toBe("plain");
    expect(
      imported?.text({
        id: "e1",
        seq: 1,
        at: "2026-12-22T12:00:00.000Z",
        userId: "user-1",
        type: "notes.imported",
        outcome: "done",
        outcomeCode: null,
        counts: { lines: 3 },
        targets: [],
      }),
    ).toBe('notes.imported {"lines":3}');
  });

  it("RF-AU-20: a repeated id throws", () => {
    expect(() => buildAuditCatalog([...testAuditTypes, { ...first, icon: "other" }])).toThrow(
      /notes.saved is declared twice/,
    );
  });

  it("RF-AU-20: a repeated icon throws", () => {
    expect(() => buildAuditCatalog([...testAuditTypes, { ...first, id: "notes.copied" }])).toThrow(
      /notes.saved and notes.copied share the icon pencil/,
    );
  });
});
