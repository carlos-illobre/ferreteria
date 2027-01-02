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

it("RF-AU-05, RF-LP-21: an answer says what was asked and said, and a decision, which one", () => {
  const phrase = (id: string, targets: AuditEntrySummary["targets"] = []): string | undefined =>
    auditTypes.find((type) => type.id === id)?.text({ ...entry({}), targets });
  const asked = [{ kind: "listQuestion", id: "s", name: "¿Incluyen IVA? No, sin IVA" }];
  expect(phrase("lists.leftWaiting")).toBe("Subió una planilla que tiene algo para contestar");
  expect(phrase("lists.answered", asked)).toBe(
    "Contestó una pregunta de una planilla: ¿Incluyen IVA? No, sin IVA",
  );
  expect(phrase("lists.notKnown")).toBe("Dijo «No sé» a una pregunta de una planilla");
  expect(phrase("lists.decided")).toBe("Decidió qué hacer con una planilla: seguir");
  expect(phrase("lists.recipeRedone")).toBe("Pidió aprender de nuevo a leer la lista de un proveedor");
  expect(phrase("lists.vatChanged")).toBe("Corrigió si los precios de una lista incluyen IVA");
  expect(phrase("lists.notImported")).toBe("Sacó una planilla sin importarla");
  expect(phrase("lists.priceDoubted")).toBe("Avisó que el precio de un producto está mal");
  expect(phrase("lists.priceSettled")).toBe("Resolvió el precio en duda de un producto");
});
