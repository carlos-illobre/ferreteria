// Preproduction shares the disk with production (ADR-0057 §3 «Disco», RF-CF-24): before a copy is decompressed beside
// its live database, which stays as the database before, the disk must keep at least the copies' free space (the
// setting of ADR-0048 §8 of its database, never under its security minimum) with the copy decompressed, as its .json
// says it is, never past the host's cap. Without it, it says how much is missing and touches nothing. A .json that
// does not say its size is the check's to refuse (damaged). Every other installation asks only the free space.
import { dirname } from "node:path";
import { readBackupSettings } from "./readBackupSettings";
import { refuse, type RestoreRun } from "./restoreRun";

const rawBytesOf = (manifest: Buffer): number | null => {
  try {
    const { rawBytes } = JSON.parse(String(manifest)) as { rawBytes?: unknown };
    return typeof rawBytes === "number" && Number.isSafeInteger(rawBytes) && rawBytes > 0 ? rawBytes : null;
  } catch {
    return null;
  }
};

const megabytes = (bytes: number): string => `${Math.ceil(bytes / 1_000_000).toLocaleString("es-AR")} MB`;

export const hasRoomForCopy = async (run: RestoreRun, manifest: Buffer): Promise<boolean> => {
  const rawBytes = rawBytesOf(manifest);
  if (run.target.installation !== "preproduccion" || rawBytes === null) return true;
  const { backupFreeSpacePercent: percent } = await readBackupSettings(run.db, run.target.environment);
  const { freeBytes, totalBytes } = await run.disk(dirname(run.filesDir));
  const missing = (totalBytes * percent) / 100 - (freeBytes - Math.min(rawBytes, run.restoreBytes));
  if (missing <= 0) return true;
  return refuse(
    run,
    `No hay lugar en el servidor para la copia: descomprimida, le dejaría al disco menos del ${percent} % libre. Faltan ${megabytes(missing)}: liberá espacio y volvé a intentar. No se tocó nada.`,
  );
};
