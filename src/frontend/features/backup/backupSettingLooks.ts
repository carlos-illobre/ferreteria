// RF-CF-04 ADR-0048 §8: the settings of «Copias de seguridad» by what they are about, each with a short why and
// its unit inside the field. Their names live in @shared/backup/backupSettingNames (the notices say them too).
import type { NamedBackupSettingId } from "@shared/backup/backupSettingNames";
import type { BackupSettingUnit } from "@shared/backup/backupSettings";

export interface BackupSettingGroup {
  name: string;
  ids: NamedBackupSettingId[];
}

export const backupSettingGroups: BackupSettingGroup[] = [
  {
    name: "Cuándo se copia",
    ids: ["backupEveryHours", "backupClosingCopy", "backupClosingMinutes", "backupSkipUnchanged"],
  },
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
  {
    name: "Prueba de restauración",
    ids: ["backupTestEveryDays", "backupTestMinutes", "backupTestSlowMinutes"],
  },
  { name: "Avisos", ids: ["backupFreeSpacePercent", "backupSizeJumpPercent", "backupUncopiedHours"] },
];

export const backupSettingWhy: Partial<Record<NamedBackupSettingId, string>> = {
  backupEveryHours: "En el horario del local. Es lo más que se puede perder",
  backupClosingCopy: "Todos los días, con el día entero",
  backupClosingMinutes: "Después de la hora de cierre",
  backupSkipUnchanged: "Un domingo o un feriado no se copia de nuevo",
  backupKeepFrequent: "Las del horario del local",
  backupKeepDaily: "Una por día, la de cierre",
  backupAnnualYears: "Las legales: en producción, 10 como mínimo",
  backupAnnualNoticeDays: "Para guardarla a mano si hace falta",
  backupTestMinutes: "Después del cierre y de la copia de cierre",
  backupTestSlowMinutes: "Las dos copias de la prueba juntas",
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
