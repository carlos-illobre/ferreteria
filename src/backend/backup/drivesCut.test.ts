// RF-CF-31, RF-CF-08, RF-CF-13, ADR-0048 §16: a Google Drive that stops for good (cut by Google, or of somebody who is no longer a
// SuperAdministrador) gets no more copies, alone, and is told; the others go on.
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { deleteSecret, readSecret, secretsDirOf } from "@backend/app/secretFiles";
import { addSupplier } from "./copyFixtures";
import { connectedSlots } from "./drives";
import { copyAt, openTypes, secondUser, twoDrives } from "./severalDrivesFixtures";

afterEach(() => void vi.restoreAllMocks());

describe("one Google Drive stops", () => {
  it("RF-CF-31: one cut by Google is disconnected, alone, and told; the other goes on", async () => {
    const bench = await twoDrives();
    bench.second.revoked = true;
    expect(await copyAt(bench, "15:00")).toBe("done");
    expect(await connectedSlots(bench.context.filesDir)).toEqual([1]);
    expect(await readSecret(secretsDirOf(bench.context.filesDir), "drive-token", {})).toBeDefined();
    expect(await openTypes(bench)).toEqual([["backupDriveCut", "2"]]);
    await addSupplier(bench, "a");
    expect(await copyAt(bench, "17:00")).toBe("done");
    expect(await openTypes(bench)).toHaveLength(1);
  });

  it("RF-CF-31: both cut, each is told and none is left", async () => {
    const bench = await twoDrives();
    bench.drive.revoked = bench.second.revoked = true;
    expect(await copyAt(bench, "15:00")).toBe("failed");
    expect(await connectedSlots(bench.context.filesDir)).toEqual([]);
    expect((await openTypes(bench)).sort()).toEqual([
      ["backupDriveCut", "1"],
      ["backupDriveCut", "2"],
    ]);
  });

  it("RF-CF-08, RF-CF-31: whoever is no longer a SuperAdministrador gets no more copies, and it is told", async () => {
    const bench = await twoDrives();
    await bench.db.deleteFrom("user_role").where("user_id", "=", secondUser).execute();
    bench.second.calls.length = 0;
    expect(await copyAt(bench, "15:00")).toBe("done");
    expect(bench.secondCopies()).toEqual([]);
    expect(bench.second.calls).toEqual([]);
    expect(await openTypes(bench)).toEqual([["backupDriveMissed", "2"]]);
  });

  it("RF-CF-31: a fault of the application at one Drive does not stop the other either", async () => {
    const bench = await twoDrives();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await deleteSecret(secretsDirOf(bench.context.filesDir), "drive-token-2");
    mkdirSync(join(secretsDirOf(bench.context.filesDir), "drive-token-2"));
    expect(await copyAt(bench, "15:00")).toBe("done");
    expect(await openTypes(bench)).toEqual([["backupDriveMissed", "2"]]);
  });
});
