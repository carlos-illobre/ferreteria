// The names of the backup settings of ADR-0048 §8 (RF-CF-04, CU-20 «cambiar los ajustes»), as «Copias de seguridad»
// shows them and as the notice of a changed setting says them. The other numbers of the copies (tries, waits, size of
// each part) have no field here: theirs is of «Todo número se configura en Administración».
import type { BackupSettingId } from "./backupSettings";

export const backupSettingNames = {
  backupEveryHours: "Lo máximo que se puede perder",
  backupClosingCopy: "Hacer la copia de cierre",
  backupClosingMinutes: "Espera de la copia de cierre",
  backupSkipUnchanged: "Saltear la copia si no hubo cambios",
  backupIncremental: "Copias incrementales entre una completa y otra",
  backupFullEveryDays: "Cada cuántos días se hace una copia completa",
  backupKeepFrequent: "Copias frecuentes que se guardan",
  backupKeepDaily: "Copias diarias que se guardan",
  backupKeepWeekly: "Copias semanales que se guardan",
  backupKeepMonthly: "Copias mensuales que se guardan",
  backupKeepManual: "Copias hechas a mano que se guardan",
  backupAnnualYears: "Años que se guarda cada copia anual",
  backupAnnualNoticeDays: "Aviso antes de borrar una copia anual",
  backupTestEveryDays: "Cada cuántos días se prueba una restauración",
  backupTestMinutes: "Espera de la prueba de restauración",
  backupTestSlowMinutes: "En cuánto tiempo hay que volver a andar",
  backupFreeSpacePercent: "Lugar libre mínimo en el servidor",
  backupSizeJumpPercent: "Aviso si una copia cambia de tamaño más de",
  backupFilesPhotos: "Copiar las fotos de productos y los logos",
  backupFilesDocuments: "Copiar los documentos leídos",
  backupFilesSheets: "Copiar las planillas de los proveedores",
  backupFilesCaptures: "Copiar las capturas de Sugerencias",
} as const satisfies Partial<Record<BackupSettingId, string>>;

export type NamedBackupSettingId = keyof typeof backupSettingNames;
