// CU-20, RF-CF-13, RF-AN-03, RF-AN-04, ADR-0048 §11.10: the anomalies of the copies: seen and reviewed only with
// backups.view, once per case, how each reads, and that none may carry a token, an id of Drive or a path.
import { describe, expect, it } from "vitest";
import * as v from "valibot";
import { anomalySeerOf } from "../anomalies/anomalyCatalog";
import type { AnomalyData } from "../anomalies/types";
import { permissionCatalog } from "../roles/permissionCatalog";
import { backupAnomalyKinds } from "./backupAnomalyKinds";
import { backupReasons } from "./backupReasons";

type Kind = keyof typeof backupAnomalyKinds;
const at = "2026-12-16T15:00:00.000Z";
const stopped = { startedAt: at, reason: "driveFull", room: null } as const;

const samples: { [T in Kind]: [data: AnomalyData<T>, text: string] } = {
  backupCopyFailed: [{ ...stopped, lastGoodAt: null }, "Motivo: driveFull"],
  backupUncopied: [{ hours: 5, alertHours: 4, lastGoodAt: at }, "Desde hace 5 h (avisa a las 4 h)"],
  backupSizeJump: [{ startedAt: at, beforeBytes: 48, bytes: 11, percent: 77 }, "De 48 a 11 bytes"],
  backupCopyMissing: [{ copyKind: "diaria", copyAt: at, seenAt: at }, `Copia diaria del ${at}`],
  backupDriveCut: [{}, "Las copias no se hacen hasta volver a conectarlo"],
  backupDriveMissed: [
    { startedAt: at, reason: "driveFull", lastGoodAt: null, drive: 2 },
    "Google Drive 2 · motivo: driveFull",
  ],
  backupTestFailed: [{ ...stopped, isCopyBad: false }, "Motivo: driveFull"],
  backupTestSlow: [{ startedAt: at, minutes: 45, alertMinutes: 30 }, "45 minutos (avisa a los 30)"],
};

describe("the anomalies of the copies", () => {
  it("RF-AN-04: each is seen with backups.view and reviewed with backups.settings, which confirms, once per case", () => {
    for (const [id, kind] of Object.entries(backupAnomalyKinds)) {
      expect(kind).toMatchObject({
        ...{ id, seeWith: "backups.view", reviewWith: "backups.settings", repeat: "once" },
      });
      expect(anomalySeerOf(id as Kind)).toBe("backups.view");
    }
    expect(permissionCatalog.confirm.has("backups.settings")).toBe(true);
  });

  it.each(Object.entries(samples))("ADR-0052 §1: %s reads from what it stores", (id, [data, text]) => {
    const kind = backupAnomalyKinds[id as Kind] as { data: v.GenericSchema; text: (data: never) => string };
    expect(kind.text(v.parse(kind.data, data) as never)).toBe(text);
  });

  it("RF-CF-31: one that misses the copies, without saying which, is the first", () => {
    const data = { ...samples.backupDriveMissed[0], drive: undefined };
    expect(backupAnomalyKinds.backupDriveMissed.text(data)).toBe("Google Drive · motivo: driveFull");
  });

  it("RF-CF-13: a reason is one of the list, never the text of an error", () => {
    const failed = { ...samples.backupCopyFailed[0], reason: "token refresco-de-prueba" };
    expect(v.safeParse(backupAnomalyKinds.backupCopyFailed.data, failed).success).toBe(false);
  });

  it("ADR-0048 §11.10: every reason of the copies has its kind", () => {
    const { backupCopyFailed, backupTestFailed } = backupAnomalyKinds;
    const [bad] = backupTestFailed.data.options;
    const alerts = ["testSlow", "uncopiedChanges", "sizeJump", "copyMissing", "driveMissed", "accessCut"];
    const covered = [
      ...backupCopyFailed.data.entries.reason.options,
      ...bad.entries.reason.options,
      ...alerts,
      // Shown with its Drive (RF-CF-32); it opens none.
      "fileUnreadable",
      // Said in a test that went well.
      "testFilesUnchecked",
      // Said in the full copy made instead (RF-CF-34).
      "fullAgain",
      // Its anomaly is the one of a copy that is missing.
      "incrementalsLost",
      // In the record of the operations (RF-CF-33); its anomaly is «Error inesperado en el servidor».
      "recoverWentBack",
    ];
    expect(covered.sort()).toEqual(Object.keys(backupReasons).sort());
  });
});
