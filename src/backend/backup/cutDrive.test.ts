// ADR-0048 §3 «Desconectar», §11.10, RF-CF-13 (plan C8): when Google answers invalid_grant, Drive is disconnected as by
// «Desconectar» (the token's file deleted, so no copy is tried) and the cut goes through reportBackupProblem: as an
// alert, or as the reason of the run that met it.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readSecret, writeSecret } from "@backend/app/secretFiles";
import { testApp } from "@backend/app/testApp";
import { cutDrive } from "./cutDrive";
import { fakeDrive, fakeDriveDeps, fakeGoogleEnv, fakeRefreshToken } from "./drive/driveFixtures";
import { openDrive } from "./drive/openDrive";
import { startBackupRun } from "./startBackupRun";

const now = new Date("2026-12-16T15:00:00.000Z");

const connected = async (): Promise<string> => {
  const secretsDir = join(mkdtempSync(join(tmpdir(), "corte-")), "secrets");
  await writeSecret(secretsDir, "drive-token", fakeRefreshToken);
  return secretsDir;
};

describe("Drive cut by Google", () => {
  it("ADR-0048 §3: after invalid_grant the token is gone and Drive reads as not connected", async () => {
    const { db } = await testApp();
    const drive = fakeDrive();
    drive.revoked = true;
    const secretsDir = await connected();
    const opening = openDrive({ ...fakeDriveDeps(drive), env: fakeGoogleEnv, secretsDir });
    await expect(opening).rejects.toMatchObject({ reason: "accessCut" });
    await cutDrive(db, { secretsDir, now });
    expect(await readSecret(secretsDir, "drive-token", {})).toBeUndefined();
    const again = openDrive({ ...fakeDriveDeps(drive), env: fakeGoogleEnv, secretsDir });
    await expect(again).rejects.toMatchObject({ reason: "notConnected" });
  });

  it("RF-CF-13: without a run, it is an alert «Google cortó el acceso a Drive»", async () => {
    const { db } = await testApp();
    await cutDrive(db, { secretsDir: await connected(), now });
    expect(await db.selectFrom("backup_run").select(["operation", "status", "reason"]).execute()).toEqual([
      { operation: "alert", status: "done", reason: "accessCut" },
    ]);
  });

  it("RF-CF-13: during a copy, the copy fails with that reason", async () => {
    const { db } = await testApp();
    const runId =
      (await startBackupRun(db, { run: { operation: "copy", copyKind: "frecuente" }, now })) ?? "";
    await cutDrive(db, { secretsDir: await connected(), now, runId });
    expect(await db.selectFrom("backup_run").select(["operation", "status", "reason"]).execute()).toEqual([
      { operation: "copy", status: "failed", reason: "accessCut" },
    ]);
  });
});
