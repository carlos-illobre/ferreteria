// Why a copy or a restore test failed, and the alerts of the copies (CU-20 «ver el estado», RF-CF-12, RF-CF-13,
// ADR-0048 §11.10), in plain words for anyone. Each reason keeps its parameters (plain text and numbers, never an
// email nor a datum of the business) with reportBackupProblem in backup_run; the screen builds the text from them.
import * as v from "valibot";
import { driveName, driveSlots } from "./driveSlots";

interface BackupReasonDeclaration<S extends v.GenericSchema> {
  params: S;
  text(params: v.InferOutput<S>): string;
}

const reason = <S extends v.GenericSchema>(
  params: S,
  text: (params: v.InferOutput<S>) => string,
): BackupReasonDeclaration<S> => ({ params, text });

const none = v.object({});

const fixed = (text: string): BackupReasonDeclaration<typeof none> => reason(none, () => text);

const count = v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(1_000_000));
// RF-CF-31: which Drive; none, the first one (before there could be several).
const drive = v.optional(v.picklist(driveSlots));
// Which copy a restore test speaks of, as a person reads it: «La copia anual de 2027».
const copy = v.object({ copy: v.pipe(v.string(), v.maxLength(100)) });

export const backupReasons = {
  // A copy that could not be made (ADR-0048 §9; each error of Google is one of these, C7).
  unreachable: fixed("No se pudo llegar a Google Drive."),
  accessCut: fixed("Google cortó el acceso a Drive."),
  notConnected: fixed("Google Drive no está conectado."),
  driveFull: fixed("No hay lugar en Google Drive."),
  driveRefused: fixed("Google Drive no aceptó la copia."),
  folderMissing: fixed("No se encuentra la carpeta de Drive de este sistema."),
  wrongFolder: fixed("La carpeta de Drive no es la de este sistema."),
  noSpace: fixed("No hay lugar en el servidor para armar la copia."),
  badDatabase: fixed("La base no pasó la revisión."),
  // RF-CF-31: whose account it is may no longer connect one.
  accountOut: fixed("Su cuenta ya no es de un SuperAdministrador: no se le mandan copias."),
  uploadChanged: fixed("La copia no llegó igual a Google Drive."),
  // Anything else that stopped a copy halfway (the server logs the detail).
  copyFailed: fixed("La copia no se pudo terminar."),
  // RF-CF-32: the files go all the same, without that one.
  fileUnreadable: fixed("El servidor no puede leer alguno de los archivos."),
  // A copy or a test still running when the server stopped, ended at the next start (plan C9).
  interrupted: fixed("El servidor se apagó antes de que terminara."),
  // A restore test that failed (ADR-0048 §10), saying which copy.
  testDownloadChanged: reason(copy, ({ copy }) => `${copy} no bajó igual de Google Drive.`),
  testDamaged: reason(copy, ({ copy }) => `${copy} no pasó la revisión.`),
  testRowsChanged: reason(copy, ({ copy }) => `${copy} no tiene las filas que tenía al copiarla.`),
  testNotUpToDate: reason(copy, ({ copy }) => `${copy} no se pudo poner al día con la versión de hoy.`),
  // RF-CF-32: files the copy needs that the Drive does not have as they were sent.
  testFilesMissing: reason(
    v.object({ copy: copy.entries.copy, count }),
    ({ copy, count }) => `${copy} necesita ${count} archivos que no están en Google Drive.`,
  ),
  // RF-CF-34: an incremental one without the full one it needs.
  testBaseMissing: reason(
    copy,
    ({ copy }) => `${copy} es incremental y su copia completa ya no está en Google Drive como se copió.`,
  ),
  incrementalsLost: reason(
    v.object({ count, drive }),
    ({ count, drive = 1 }) =>
      `${count} copias incrementales de ${driveName(drive)} ya no sirven: su copia completa falta o cambió.`,
  ),
  // Of a copy that went well: why it is a full one.
  fullAgain: reason(
    v.object({ drive }),
    ({ drive = 1 }) => `Se hizo completa: la anterior completa falta o cambió en ${driveName(drive)}.`,
  ),
  // Of a test that went well: it says what it did not look at.
  testFilesUnchecked: fixed("No se miraron los archivos de las copias: todavía faltan subir algunos."),
  // Anything else that stopped a restore test halfway (the server logs the detail).
  testFailed: fixed("La prueba de restauración no se pudo terminar."),
  // RF-CF-33: the server did not start with the copy; the next start went back by itself.
  recoverWentBack: fixed("El sistema no arrancó con esa copia: quedó como estaba antes."),
  // Alerts: nothing failed, but something should not have happened (ADR-0048 §11.10).
  testSlow: reason(
    v.object({ minutes: count }),
    ({ minutes }) => `La prueba de restauración tardó ${minutes} minutos.`,
  ),
  uncopiedChanges: reason(
    v.object({ hours: count }),
    ({ hours }) => `Hay cambios sin copiar desde hace ${hours} horas.`,
  ),
  sizeJump: reason(
    v.object({ percent: count, isSmaller: v.boolean() }),
    ({ percent, isSmaller }) =>
      `La copia nueva es un ${percent} % más ${isSmaller ? "chica" : "grande"} que la anterior.`,
  ),
  copyMissing: reason(
    v.object({ name: v.pipe(v.string(), v.maxLength(200)), drive }),
    ({ name, drive = 1 }) => `Falta en ${driveName(drive)} la copia ${name}, y el sistema no la sacó.`,
  ),
  // RF-CF-31: a good copy that did not get to one of the Drives; why, in its row.
  driveMissed: reason(
    v.object({ drive }),
    ({ drive = 1 }) => `Las copias no están llegando a ${driveName(drive)}.`,
  ),
};

export type BackupReason = keyof typeof backupReasons;

export type BackupReasonParams<R extends BackupReason> = v.InferOutput<(typeof backupReasons)[R]["params"]>;
