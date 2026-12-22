// Drive cut by Google (ADR-0048 §3 «Desconectar», §11.10; CU-20; RF-CF-13): when Google answers invalid_grant (the
// owner took the access away, accessCut of the Drive client), the system does what «Desconectar» does, without a token
// to give back: it deletes the file, so no copy is tried again, and reports it through reportBackupProblem, as the
// run's reason when a run was going on.
import type { Kysely } from "kysely";
import { deleteSecret } from "@backend/app/secretFiles";
import type { Database } from "@backend/db/schema";
import { reportBackupProblem } from "./reportBackupProblem";

export interface DriveCut {
  secretsDir: string;
  now: Date;
  runId?: string;
}

export const cutDrive = async (db: Kysely<Database>, { secretsDir, now, runId }: DriveCut): Promise<void> => {
  await deleteSecret(secretsDir, "drive-token");
  await reportBackupProblem(db, {
    reason: "accessCut",
    params: {},
    now,
    ...(runId === undefined ? {} : { runId }),
  });
};
