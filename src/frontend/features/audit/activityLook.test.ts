// RF-AU-05 RF-AU-19 (CU-21): Actividad draws every type of the catalogue with its own icon, red what deletes and
// amber what was not done.
import { describe, expect, it } from "vitest";
import { iconPaths } from "@modules/ui-kit/client/ui/Icon/iconPaths";
import type { AuditEntrySummary } from "@modules/audit/shared/types";
import { auditTypeCatalog } from "@shared/audit/auditTypeCatalog";
import { activityLook, recordedTypes } from "./activityLook";

const entryOf = (type: string, outcome: AuditEntrySummary["outcome"] = "done"): AuditEntrySummary => ({
  ...{ id: "e1", seq: 1, at: "2026-12-11T12:00:00Z", userId: "u1", type, outcome },
  ...{ outcomeCode: null, counts: {}, targets: [{ kind: "product", id: "p1", name: "Tornillo 6 mm" }] },
});

describe("activityLook", () => {
  it("RF-AU-05: cada tipo del catálogo tiene su ícono en la aplicación", () => {
    const missing = [...auditTypeCatalog.values()].filter(({ icon }) => !(icon in iconPaths));
    expect(missing.map(({ id }) => id)).toEqual([]);
  });

  it("RF-AU-19: «Tipo» ofrece todos los tipos, menos los que se declaran como nunca registrados", () => {
    const offered = recordedTypes.map(({ id }) => id);
    const never = [...auditTypeCatalog.values()].filter(({ isNeverRecorded }) => isNeverRecorded);
    expect(never.map(({ id }) => id)).toContain("anomalies.screenError");
    expect(offered).toHaveLength(auditTypeCatalog.size - never.length);
    for (const { id } of never) expect(offered).not.toContain(id);
  });

  it("RF-AU-05: la frase, el grupo y el ícono salen del tipo; lo que borra va en rojo", () => {
    expect(activityLook(entryOf("product.markupSaved"))).toEqual({
      text: "Eligió el % de ganancia de Tornillo 6 mm",
      group: "Productos",
      icon: "badge-percent",
      tile: "brand",
    });
    expect(activityLook(entryOf("product.writtenOff")).tile).toBe("danger");
  });

  it("RF-AU-10: lo que no se hizo va en ámbar, sea del tipo que sea", () => {
    expect(activityLook(entryOf("product.writtenOff", "rejected")).tile).toBe("urgent");
  });

  it("RF-AU-19: un tipo que la pantalla no conoce se dice igual, con un ícono común", () => {
    expect(activityLook(entryOf("other.unknown"))).toEqual({
      text: "Hizo una acción",
      group: "",
      icon: "circle-dot",
      tile: "brand",
    });
  });
});
