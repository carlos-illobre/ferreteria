// CU-20, RF-CF-13, RF-AN-03, ADR-0048 §11.10: the anomalies of the copies, with what each stores: instants, sizes,
// counts, the kind of a copy and a reason of backupReasons; never a token, an id of Drive, a path nor a datum of the
// business. Only who holds backups.view sees them, and reviewing one asks to confirm who acts (RF-US-29); how
// Anomalías draws them: backend/anomalies/backupLooks.ts and backupTestLooks.ts.
import * as v from "valibot";
import { declareKind } from "@modules/anomalies/shared/declareKind";
import { driveName, driveSlots } from "./driveSlots";
import { copyKindNames } from "./copyKindNames";
import type { BackupCopyKind } from "./types";

const backupKind = { seeWith: "backups.view", reviewWith: "backups.settings", repeat: "once" } as const;

const instant = v.pipe(v.string(), v.isoTimestamp());
const count = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000));
const bytes = v.pipe(v.number(), v.integer(), v.minValue(0));
const copyKind = v.picklist(Object.keys(copyKindNames) as BackupCopyKind[]);
// RF-CF-31: which Drive; an older anomaly has none, and it was the first.
const drive = v.optional(v.picklist(driveSlots));
// The free space there was and the least the settings ask for, in percent, when that was what stopped it.
const room = v.nullable(v.object({ freePercent: count, neededPercent: count }));

// The reasons (backupReasons) that stop a copy or a test before any copy is judged, without parameters. Google
// cutting the access (accessCut) is a kind of its own.
export const stopReasons = [
  "unreachable",
  "notConnected",
  "driveFull",
  "driveRefused",
  "folderMissing",
  "wrongFolder",
  "noSpace",
  "badDatabase",
  "uploadChanged",
  "accountOut",
  "copyFailed",
  "interrupted",
  "testFailed",
] as const;

// The reasons why a copy tested would not be restored.
export const badCopyReasons = [
  "testDownloadChanged",
  "testDamaged",
  "testRowsChanged",
  "testNotUpToDate",
  "testFilesMissing",
  "testBaseMissing",
] as const;

export const backupAnomalyKinds = {
  // Also by the folder's mark or the lack of space. lastGoodAt: null before the first good copy.
  backupCopyFailed: declareKind({
    ...backupKind,
    id: "backupCopyFailed",
    data: v.object({
      startedAt: instant,
      reason: v.picklist(stopReasons),
      room,
      lastGoodAt: v.nullable(instant),
    }),
    title: "Falló una copia de seguridad",
    text: ({ reason }) => `Motivo: ${reason}`,
  }),
  // Longer than the setting «Avisar si hay cambios sin copiar».
  backupUncopied: declareKind({
    ...backupKind,
    id: "backupUncopied",
    data: v.object({ hours: count, alertHours: count, lastGoodAt: instant }),
    title: "Hay cambios sin copiar",
    text: ({ hours, alertHours }) => `Desde hace ${hours} h (avisa a las ${alertHours} h)`,
  }),
  backupSizeJump: declareKind({
    ...backupKind,
    id: "backupSizeJump",
    data: v.object({ startedAt: instant, beforeBytes: bytes, bytes, percent: count }),
    title: "El tamaño de una copia saltó",
    text: ({ beforeBytes, bytes }) => `De ${beforeBytes} a ${bytes} bytes`,
  }),
  backupCopyMissing: declareKind({
    ...backupKind,
    id: "backupCopyMissing",
    data: v.object({ copyKind, copyAt: instant, seenAt: instant, drive }),
    title: "Desapareció una copia de Google Drive",
    text: (data) => `Copia ${copyKindNames[data.copyKind].one} del ${data.copyAt}`,
  }),
  backupDriveCut: declareKind({
    ...backupKind,
    id: "backupDriveCut",
    data: v.object({ drive }),
    title: "Google desconectó Drive",
    text: () => "Las copias no se hacen hasta volver a conectarlo",
  }),
  // RF-CF-31: the copies are good in another Drive, and do not get to this one; once until one does. lastGoodAt: null when none
  // ever did.
  backupDriveMissed: declareKind({
    ...backupKind,
    id: "backupDriveMissed",
    data: v.object({
      drive,
      startedAt: instant,
      reason: v.picklist(stopReasons),
      lastGoodAt: v.nullable(instant),
    }),
    title: "Las copias no llegan a un Google Drive",
    text: ({ drive, reason }) => `${driveName(drive ?? 1)} · motivo: ${reason}`,
  }),
  // isCopyBad: a copy that would not be restored, and which; otherwise the test stopped before judging it.
  backupTestFailed: declareKind({
    ...backupKind,
    id: "backupTestFailed",
    data: v.variant("isCopyBad", [
      v.object({
        isCopyBad: v.literal(true),
        startedAt: instant,
        reason: v.picklist(badCopyReasons),
        copyKind,
        copyAt: instant,
      }),
      v.object({
        isCopyBad: v.literal(false),
        startedAt: instant,
        reason: v.picklist(stopReasons),
        room,
      }),
    ]),
    title: "La prueba de restauración falló",
    text: ({ reason }) => `Motivo: ${reason}`,
  }),
  backupTestSlow: declareKind({
    ...backupKind,
    id: "backupTestSlow",
    data: v.object({ startedAt: instant, minutes: count, alertMinutes: count }),
    title: "La prueba de restauración tardó mucho",
    text: ({ minutes, alertMinutes }) => `${minutes} minutos (avisa a los ${alertMinutes})`,
  }),
};
