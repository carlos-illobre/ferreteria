// ADR-0048 §3 «Desconectar», §11.10, RF-CF-13 (plan C8, through C9's failure path): when Google answers invalid_grant
// to a copy, the copy fails with «Google cortó el acceso a Drive» and Drive is disconnected: the token's file is gone,
// so the next copy does not reach Google and finds Drive not connected.
import { expect, it } from "vitest";
import { readSecret, secretsDirOf } from "@backend/app/secretFiles";
import { copyBench } from "./copyFixtures";
import { runCopy } from "./runCopy";

it("ADR-0048 §3: Drive cut by Google disconnects it, and the next copy finds it not connected", async () => {
  const bench = await copyBench();
  bench.drive.revoked = true;
  expect(await runCopy(bench.context, "manual")).toBe("failed");
  const secretsDir = secretsDirOf(bench.context.filesDir);
  expect(await readSecret(secretsDir, "drive-token", {})).toBeUndefined();
  const calls = bench.drive.calls.length;
  bench.setNow("2026-12-16T16:00:00.000Z");
  expect(await runCopy(bench.context, "manual")).toBe("failed");
  expect(bench.drive.calls).toHaveLength(calls);
  const reasons = await bench.db.selectFrom("backup_run").select("reason").orderBy("started_at").execute();
  expect(reasons).toEqual([{ reason: "accessCut" }, { reason: "notConnected" }]);
});
