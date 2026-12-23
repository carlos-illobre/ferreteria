// The phrase of an import in Actividad (RF-AU-05, ADR-0050 §1.1): its counts in words, one or many.
import { describe, expect, it } from "vitest";
import type { AuditEntrySummary } from "@modules/audit/shared/types";
import { auditTypes } from "./auditTypes";

const imported = auditTypes.find(({ id }) => id === "lists.imported");

const entry = (counts: Record<string, number>): AuditEntrySummary => ({
  ...{ id: "e", seq: 1, at: "2026-12-16T15:00:00.000Z", userId: "u", type: "lists.imported" },
  ...{ outcome: "done", outcomeCode: null, counts, targets: [] },
});

describe("the phrase of an import", () => {
  it.each([
    [{ prices: 1, newProducts: 1 }, "Importó la lista de un proveedor: 1 precio cambiado y 1 producto nuevo"],
    [
      { prices: 3000, newProducts: 12 },
      "Importó la lista de un proveedor: 3.000 precios cambiados y 12 productos nuevos",
    ],
  ])("RF-AU-05: %o", (counts, phrase) => {
    expect(imported?.text(entry(counts))).toBe(phrase);
  });
});
