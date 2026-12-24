// RF-AU-13, ADR-0048 §4, ADR-0050 §6 and §12 (plan C17): each copy keeps the end of the audit's chain in its .json.
import { expect, it } from "vitest";
import { copyBench, restored } from "./copyFixtures";
import type { FakeDriveFile } from "./drive/fakeDriveFiles";
import { runCopy } from "./runCopy";

it("RF-AU-13, ADR-0050 §12: its .json has the head of the audit's chain, as the copy has it", async () => {
  const bench = await copyBench();
  await bench.db
    .updateTable("audit_head")
    .set({ seq: 41, hash: "a".repeat(64) })
    .execute();
  expect(await runCopy(bench.context, "manual")).toBe("done");
  const [gz, json] = bench.copies() as [FakeDriveFile, FakeDriveFile];
  const { audit } = JSON.parse(String(json.bytes)) as { audit: unknown };
  expect(audit).toEqual({ seq: 41, hash: "a".repeat(64) });
  const copy = restored(gz);
  expect(await copy.selectFrom("audit_head").select(["seq", "hash"]).executeTakeFirst()).toEqual(audit);
  await copy.destroy();
});
