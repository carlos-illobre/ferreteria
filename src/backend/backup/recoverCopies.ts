// RF-CF-33, ADR-0048 §20: the copies «Recuperar una copia» offers, newest first: this environment's in every Google Drive that answers.
import type { RecoverCopy } from "@shared/backup/types";
import { whenText } from "@backend/app/whenText";
import { copyNameOf, isIncremental } from "./copyNames";
import { driveCopiesOf, type RestoreRun } from "./restoreRun";

// Without any Drive that answers there is none to offer.
export const recoverCopies = async (run: RestoreRun): Promise<RecoverCopy[]> => {
  const { copies } = await driveCopiesOf(run).catch((error: unknown) => {
    console.error("The copies to recover could not be listed:", error);
    return { copies: [] };
  });
  return copies.map(({ name, kind, places }) => ({
    ...{ id: name, kind, drives: places.map(({ slot }) => slot) },
    when: whenText(new Date(String(copyNameOf(run.target, name)?.startedAt)), run.clock()),
    isIncremental: isIncremental(String(places[0]?.copy.name)),
    sizeBytes: Number(places[0]?.copy.size),
  }));
};
