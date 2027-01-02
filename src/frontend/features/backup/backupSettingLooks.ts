// RF-CF-04 ADR-0048 §8: the settings of «Copias de seguridad» by what they are about, each with a short why and
// its unit inside the field. Their names live in @shared/backup/backupSettingNames (the notices say them too).
import type { BackupFileKind } from "@shared/backup/backupFileKinds";
import type { NamedBackupSettingId } from "@shared/backup/backupSettingNames";
import type { BackupSettingUnit } from "@shared/backup/backupSettings";

export interface BackupSettingGroup {
  name: string;
  ids: NamedBackupSettingId[];
}

// What is decided first, in sight: how much may be lost and how soon it has to work again; then what goes (the files).
export const mainSettings: NamedBackupSettingId[] = ["backupEveryHours", "backupTestSlowMinutes"];

// RF-CF-34: full or incremental, and with these, how often a full one.
export const copyModeSettings: NamedBackupSettingId[] = ["backupIncremental", "backupFullEveryDays"];

// How those who know call them, in small beside the plain words.
export const settingInitials: Partial<Record<NamedBackupSettingId, string>> = {
  backupEveryHours: "RPO",
  backupTestSlowMinutes: "RTO",
};

// The rest, folded: used now and then.
export const backupSettingGroups: BackupSettingGroup[] = [
  { name: "Cuándo se copia", ids: ["backupClosingCopy", "backupClosingMinutes", "backupSkipUnchanged"] },
  {
    name: "Cuántas se guardan",
    ids: [
      "backupKeepFrequent",
      "backupKeepDaily",
      "backupKeepWeekly",
      "backupKeepMonthly",
      "backupKeepManual",
      "backupAnnualYears",
      "backupAnnualNoticeDays",
    ],
  },
  { name: "Prueba de restauración", ids: ["backupTestEveryDays", "backupTestMinutes"] },
  { name: "Avisos", ids: ["backupFreeSpacePercent", "backupSizeJumpPercent"] },
];

// What each kind of file is, in the switch and in the estimate.
export const fileKindLooks: Record<BackupFileKind, { name: string; one: string; why: string }> = {
  photos: { name: "Fotos de productos y logos", one: "foto", why: "Las de la ficha y las de los clientes" },
  documents: {
    name: "Documentos leídos",
    one: "foto",
    why: "Remitos, facturas y recibos que esperan confirmación. Pueden tener datos de personas",
  },
  sheets: {
    name: "Planillas de los proveedores",
    one: "planilla",
    why: "La última de cada uno y las que esperan",
  },
  captures: { name: "Capturas de Sugerencias", one: "captura", why: "Pueden mostrar datos de personas" },
};

export const backupSettingWhy: Partial<Record<NamedBackupSettingId, string>> = {
  backupEveryHours: "Cada tantas horas se hace una copia, en el horario del local, y otra al cierre",
  backupTestSlowMinutes: "Si la prueba de restauración tarda más, avisa",
  backupFullEveryDays: "Con menos días se pierden menos copias si una completa falta, y ocupan más",
  backupClosingCopy: "Todos los días, con el día entero",
  backupClosingMinutes: "Después de la hora de cierre",
  backupSkipUnchanged: "Un domingo o un feriado no se copia de nuevo",
  backupKeepFrequent: "Las del horario del local",
  backupKeepDaily: "Una por día, la de cierre",
  backupAnnualYears: "Las legales: en producción, 10 como mínimo",
  backupAnnualNoticeDays: "Para guardarla a mano si hace falta",
  backupTestMinutes: "Después del cierre y de la copia de cierre",
  backupFreeSpacePercent: "Para poder armar una copia",
};

export const backupUnitTexts: Record<Exclude<BackupSettingUnit, "switch">, string> = {
  hours: "horas",
  minutes: "min",
  seconds: "seg",
  days: "días",
  years: "años",
  copies: "copias",
  percent: "%",
  times: "veces",
  mebibytes: "MiB",
};
