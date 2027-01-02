// CU-03, CU-20, RF-CF-13: the words the anomalies of the copies share, and how one shows when what it stored has
// another shape (an older version's).
import { describe, expect, it } from "vitest";
import type { AnomalyType } from "@shared/anomalies/types";
import { lookOf, storedLookOf } from "./anomaliesFixtures";

const look = { kind: "backup", fix: "Marcar revisada", alt: "Ver las copias", origin: "/backups" } as const;

describe("the words of the copies' anomalies", () => {
  it.each([
    ["2026-12-16T11:00:00.000Z", "Desde hoy, 08:00"],
    ["2026-12-14T11:00:00.000Z", "Desde el lunes, 08:00"],
    ["2026-12-01T11:00:00.000Z", "Desde el 01/12, 08:00"],
  ])(
    "RF-CF-13: changes uncopied since %s: «%s»; with one hour, «pasada la primera hora»",
    async (at, what) => {
      const shown = await lookOf("backupUncopied", "x", { hours: 1, alertHours: 1, lastGoodAt: at });
      expect(shown).toMatchObject({ title: "Hay cambios sin copiar hace 1 hora", what });
      expect(JSON.stringify(shown?.detail)).toContain("El aviso salta pasada la primera hora.");
    },
  );

  it.each([
    ["backupCopyFailed", "Falló una copia de seguridad"],
    ["backupUncopied", "Hay cambios sin copiar"],
    ["backupSizeJump", "El tamaño de una copia saltó"],
    ["backupCopyMissing", "Desapareció una copia de Google Drive"],
    ["backupTestFailed", "La prueba de restauración falló"],
    ["backupTestSlow", "La prueba de restauración tardó mucho"],
  ] satisfies [AnomalyType, string][])(
    "CU-03: %s with data of another shape still shows its title",
    async (type, title) => {
      const shown = await storedLookOf(type, "Copias de seguridad", { reason: "otra" });
      expect(shown).toMatchObject({ ...look, title, what: "Copias de seguridad", detail: null });
    },
  );
});
