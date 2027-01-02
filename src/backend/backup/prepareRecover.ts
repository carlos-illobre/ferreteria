// RF-CF-33, ADR-0048 §20: «Preparar»: the copy brought, checked and left up to date apart, touching nothing in use, as the terminal
// does (prepareRestore); then what going back to it would lose, with numbers. It answers at once, and the screen hears
// when it is ready or why not.
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Context } from "hono";
import type { RecoverPlan } from "@shared/backup/types";
import { backupFileKinds } from "@shared/backup/backupFileKinds";
import { backupReasons } from "@shared/backup/backupReasons";
import type { AppEnv } from "@backend/app/appEnv";
import { databaseOrder } from "@backend/db/databaseOrder";
import { recordFailure } from "@backend/app/recordFailure";
import { whenText } from "@backend/app/whenText";
import { databaseStorage, openDatabase } from "@backend/db/dialect";
import { filesNamed, fileSize } from "./copyFiles";
import { DriveError } from "./drive/driveError";
import { drivesLeft } from "./drivesLeft";
import { copyNameOf } from "./driveCopies";
import { prepareBefore } from "./prepareBefore";
import { prepareRestore } from "./prepareRestore";
import { beforeAt, beforeName } from "./recoverCopies";
import { recoverLost } from "./recoverLost";
import { recoverRun } from "./recoverRun";
import { recovery } from "./recovery";
import type { RestoreRun } from "./restoreRun";

interface Asked {
  id: string;
  dbFile: string;
  lines: string[];
}

const missingOf = async (
  run: RestoreRun,
  file: string,
): Promise<Pick<RecoverPlan, "lost" | "missingFiles">> => {
  const ready = openDatabase(file);
  try {
    const sizes = await Promise.all(
      (await filesNamed(ready, backupFileKinds)).map((name) => fileSize(run.filesDir, name)),
    );
    const lost = await recoverLost(run.db, ready);
    return { lost, missingFiles: sizes.filter((size) => size === null).length };
  } finally {
    await ready.destroy();
  }
};

interface Chosen {
  at: Date;
  kind: RecoverPlan["kind"];
  // Leaves it ready in its destination, or tells why not.
  prepare: (place: { destination: string; before: string }) => Promise<boolean>;
}

const chosenOf = (run: RestoreRun, { id, dbFile }: Asked): Chosen | null => {
  const copy = copyNameOf(run.target, id);
  if (copy)
    return {
      at: new Date(copy.startedAt),
      kind: copy.kind,
      prepare: (place) => prepareRestore(run, { source: { drive: id }, ...place }),
    };
  const at = beforeAt(dbFile, id);
  const file = join(dirname(dbFile), id);
  // Opening one that is not there would make it.
  if (!at || !existsSync(file)) return null;
  return { at, kind: null, prepare: (place) => prepareBefore(run, { file, ...place }) };
};

const notReady = ({ dbFile }: Asked, why: string): void => {
  databaseOrder.settle(dbFile);
  recovery.failed(why);
};

const prepared = async (run: RestoreRun, asked: Asked): Promise<void> => {
  const { id, dbFile, lines } = asked;
  const now = run.clock();
  const chosen = chosenOf(run, asked);
  if (!chosen) return notReady(asked, "Esa copia no es de este sistema. No se tocó nada.");
  const { at, kind, prepare } = chosen;
  const [destination, before] = [databaseOrder.open(dbFile), beforeName(dbFile, now)];
  if (!(await prepare({ destination, before }))) return notReady(asked, lines.join(" "));
  const found = await missingOf(run, destination);
  const left = await drivesLeft(run.db, destination);
  const plan = { id, when: whenText(at, now), kind, notes: [...lines, ...left], ...found, hasChanged: false };
  recovery.isReady({ plan, before, at: now }, run.clock());
};

const notPrepared = async (run: RestoreRun, asked: Asked, error: unknown): Promise<void> => {
  if (error instanceof DriveError) return notReady(asked, backupReasons[error.reason].text({}));
  console.error("A copy to recover could not be prepared:", error);
  notReady(asked, "No se pudo preparar la copia. No se tocó nada.");
  await recordFailure(run, { where: "copias de seguridad", error });
};

// It resolves once it started; done, when it ended (the tests wait for it).
export const prepareRecover = async (c: Context<AppEnv>, id: string): Promise<{ done: Promise<void> }> => {
  const lines: string[] = [];
  const run = recoverRun(c, lines);
  recovery.begin();
  const asked = { id, lines, dbFile: (await databaseStorage(run.db)).file };
  return { done: prepared(run, asked).catch((error: unknown) => notPrepared(run, asked, error)) };
};

// «Dejar todo como está».
export const leaveRecover = async (c: Context<AppEnv>): Promise<void> => {
  recovery.leave();
  if (recovery.state().stage === "idle") databaseOrder.settle((await databaseStorage(c.var.db)).file);
};
