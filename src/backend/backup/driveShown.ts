// What «Copias de seguridad» shows of Drive while it is connected (CU-20 «ver el estado», RF-CF-10, RF-CF-12, ADR-0048
// §3.4, §7 and §11.6): how many copies of each kind are kept and how much they take; the next annual copy deleted and
// when; the last monthly or annual copy to copy by hand to resguardo-<ambiente>/, with the link that opens it; and each
// Drive (drivesShown). Never the account nor its email (RF-CF-08).
import type { Kysely } from "kysely";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import type { BackupCopyKind, BackupData } from "@shared/backup/types";
import { sumBy } from "@shared/arrays/sumBy";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { businessDay } from "@backend/app/businessDay";
import type { Database } from "@backend/db/schema";
import { drivesShown, type DrivesAsked } from "./drivesShown";
import { annualUntil } from "./retention";
import { eachCopy, keptCopies, type KeptFile } from "./keptCopies";

export type DriveShown = Pick<BackupData, "kept" | "nextAnnualDeleted" | "toSafekeep" | "drives">;

export const driveNotShown: DriveShown = {
  kept: [],
  nextAnnualDeleted: null,
  toSafekeep: null,
  drives: [],
};

const kinds: BackupCopyKind[] = ["frecuente", "diaria", "semanal", "mensual", "anual", "manual"];

const keptOf = (copies: KeptFile[]): DriveShown["kept"] =>
  kinds
    .map((kind) => {
      const own = copies.filter((copy) => copy.kind === kind);
      return { kind, count: own.length, bytes: sumBy(own, ({ sizeBytes }) => sizeBytes) };
    })
    .filter(({ count }) => count > 0);

const nextAnnualOf = (copies: KeptFile[], settings: BackupSettingValues): DriveShown["nextAnnualDeleted"] => {
  const [first] = copies
    .filter(({ kind }) => kind === "anual")
    .map((copy) => ({ copy, until: annualUntil(copy, settings) }))
    .sort((one, other) => one.until.localeCompare(other.until));
  if (!first) return null;
  const year = Number(businessDay(new Date(first.copy.startedAt)).slice(0, 4));
  return { year, when: dayMonthYear(businessDay(new Date(first.until))) };
};

const toSafekeepOf = (copies: KeptFile[]): DriveShown["toSafekeep"] => {
  const [last] = copies
    .filter(({ kind }) => kind === "mensual" || kind === "anual")
    .sort((one, other) => other.startedAt.localeCompare(one.startedAt));
  return last
    ? { name: last.fileName, url: `https://drive.google.com/file/d/${last.driveFileId}/view` }
    : null;
};

export const driveShown = async (
  db: Kysely<Database>,
  { settings, ...asked }: { settings: BackupSettingValues; slots: readonly number[] } & DrivesAsked,
): Promise<DriveShown> => {
  const files = (await keptCopies(db)).filter(({ slot }) => asked.slots.includes(slot));
  const copies = eachCopy(files);
  return {
    kept: keptOf(copies),
    nextAnnualDeleted: nextAnnualOf(copies, settings),
    toSafekeep: toSafekeepOf(copies),
    drives: await drivesShown(db, { ...asked, files }),
  };
};
