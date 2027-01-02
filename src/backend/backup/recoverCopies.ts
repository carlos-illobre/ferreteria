// RF-CF-33, ADR-0048 §20: what «Recuperar una copia» offers, newest first: this environment's copies in every Google Drive that
// answers, and the databases of before an earlier recovery, kept on this server («Volver atrás»).
import { readdir, stat } from "node:fs/promises";
import { basename, dirname, join } from "node:path";
import type { RecoverCopy } from "@shared/backup/types";
import { whenText } from "@backend/app/whenText";
import { databaseStorage } from "@backend/db/dialect";
import { copyNameOf } from "./driveCopies";
import type { RestoreCopy } from "./restoreCopies";
import { driveCopiesOf, type RestoreRun } from "./restoreRun";

const beforeMark = /\.before-(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/;

// When it was the one in use; null: not the name of one of this database.
export const beforeAt = (dbFile: string, name: string): Date | null => {
  const isOwn = name.startsWith(`${basename(dbFile)}.before-`);
  const [, year, month, day, hour, minute, second] = (isOwn && beforeMark.exec(name)) || [];
  return year ? new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}.000Z`) : null;
};

export const beforeName = (dbFile: string, now: Date): string =>
  `${basename(dbFile)}.before-${now.toISOString().replace(/[-:]|\.\d{3}/g, "")}`;

interface Dated {
  at: Date;
  copy: Omit<RecoverCopy, "when">;
}

const beforeCopies = async (dbFile: string): Promise<Dated[]> => {
  const found: Dated[] = [];
  for (const id of await readdir(dirname(dbFile))) {
    const at = beforeAt(dbFile, id);
    if (!at) continue;
    const { size } = await stat(join(dirname(dbFile), id));
    found.push({ at, copy: { id, kind: null, sizeBytes: size, drives: [] } });
  }
  return found;
};

const driveCopy = (run: RestoreRun, { name, kind, places }: RestoreCopy): Dated => ({
  at: new Date(String(copyNameOf(run.target, name)?.startedAt)),
  copy: {
    id: name,
    kind,
    sizeBytes: Number(places[0]?.copy.size),
    drives: places.map(({ slot }) => slot),
  },
});

// Without any Drive that answers, the ones of this server are still offered.
const driveCopies = async (run: RestoreRun): Promise<Dated[]> => {
  const { copies } = await driveCopiesOf(run).catch((error: unknown) => {
    console.error("The copies to recover could not be listed:", error);
    return { copies: [] };
  });
  return copies.map((copy) => driveCopy(run, copy));
};

export const recoverCopies = async (run: RestoreRun): Promise<RecoverCopy[]> => {
  const { file } = await databaseStorage(run.db);
  const all = [...(await beforeCopies(file)), ...(await driveCopies(run))];
  return all
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .map(({ at, copy }) => ({ ...copy, when: whenText(at, run.clock()) }));
};
