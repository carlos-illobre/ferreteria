// What stops a copy from being restored (RF-CF-14, ADR-0048 §12), said for the terminal: a copy newer than the app
// installed (a migration it does not know) is refused before checking anything else; then the checks of the restore
// test (checkCopy, RF-CF-18: another app or environment by its .json too), which leave the copy decompressed in its
// file and brought up to today's migrations.
import type { Migration } from "kysely/migration";
import { checkCopy, type CheckedCopy, type CopyCheckFailure } from "./checkCopy";
import type { CopyTarget } from "./copyTarget";

const failures: Record<Exclude<CopyCheckFailure, "otherTarget">, string> = {
  testDownloadChanged: "no es igual a la que se copió (su suma de control no coincide)",
  testDamaged: "está dañada o le falta su descripción (.json)",
  testRowsChanged: "no tiene las filas que tenía al copiarla",
  testBaseMissing: "es incremental y su copia completa no está en Google Drive, o cambió: no se puede armar",
  testNotUpToDate: "no se pudo poner al día con la versión instalada",
};

// The last migration the .json says the copy has; null if it says none (checkCopy then finds it damaged).
const migrationOf = (manifest: Buffer): string | null => {
  try {
    const { migration } = JSON.parse(String(manifest)) as { migration?: unknown };
    return typeof migration === "string" ? migration : null;
  } catch {
    return null;
  }
};

const isNewer = (manifest: Buffer, migrations: Record<string, Migration>): string | null => {
  const migration = migrationOf(manifest);
  return migration !== null && !Object.hasOwn(migrations, migration) ? migration : null;
};

// null: the copy serves, and its file is ready.
export const restoreProblem = async (name: string, copy: CheckedCopy): Promise<string | null> => {
  const newer = isNewer(copy.manifest, copy.migrations);
  if (newer !== null)
    return `La copia ${name} es de una versión más nueva que la instalada (tiene la migración ${newer}): primero desplegá una versión que la conozca. No se tocó nada.`;
  const failure = await checkCopy(copy);
  return failure ? failureText(name, failure, copy.target) : null;
};

// A check that failed, said for the terminal (also `bajar`'s).
export const failureText = (name: string, failure: CopyCheckFailure, target: CopyTarget): string =>
  failure === "otherTarget"
    ? `La copia ${name} no es de ${target.app} en ${target.environment} (lo dice su .json): no se usa. No se tocó nada.`
    : `La copia ${name} ${failures[failure]}. No se tocó nada.`;
