// ADR-0048 §9.3 (plan C7): the resumable upload, in parts, resumed where Google stopped, and checked against Drive's
// size and checksums; one that did not arrive the same goes to the trash and fails.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { driveClient } from "./driveClient";
import { fakeAccessToken, fakeDrive, fakeDriveDeps, type FakeDrive } from "./driveFixtures";

const mebibyte = 1024 * 1024;
// Two and a half parts of 1 MiB (the tests' part size).
const copy = Buffer.alloc(2.5 * mebibyte, 7);
const sha256 = createHash("sha256").update(copy).digest("hex");

const uploading = async (drive: FakeDrive, waits: number[] = []) => {
  const client = driveClient({ ...fakeDriveDeps(drive, waits), token: fakeAccessToken });
  const folderId = await client.createFolder({ name: "pruebas", description: "Copias" });
  const upload = () =>
    client.upload({
      folderId,
      name: "ferrebress-pruebas-2026-12-20T1200Z-frecuente.db.gz",
      mimeType: "application/gzip",
      bytes: copy,
      appProperties: { sha256 },
    });
  return { client, folderId, upload };
};

const parts = (drive: FakeDrive): string[] =>
  drive.calls.filter((line) => line.startsWith("PUT ")).map((line) => line.split(" ")[0] ?? "");

describe("uploadToDrive", () => {
  it("ADR-0048 §9.3: a copy goes up in parts and comes back with Drive's size, checksums and appProperties", async () => {
    const drive = fakeDrive();
    const { upload, client, folderId } = await uploading(drive);
    const uploaded = await upload();
    expect(uploaded).toMatchObject({ size: copy.length, sha256Checksum: sha256, appProperties: { sha256 } });
    expect(drive.files.get(uploaded.id)?.bytes.equals(copy)).toBe(true);
    expect(parts(drive)).toHaveLength(3);
    expect(await client.list(folderId)).toEqual([uploaded]);
  });

  it("ADR-0048 §9: a part that fails is resumed from what Google kept", async () => {
    const drive = fakeDrive();
    const waits: number[] = [];
    const { upload } = await uploading(drive, waits);
    drive.fail(503, { on: "upload_id" });
    drive.fail(503, { on: "upload_id" });
    const first = await upload();
    expect(drive.files.get(first.id)?.bytes.equals(copy)).toBe(true);
    drive.calls.length = 0;
    // The first part arrives, then the second has no answer.
    drive.fail("network", { on: "upload_id=subida-4" });
    const second = await upload();
    expect(drive.files.get(second.id)?.bytes.equals(copy)).toBe(true);
    expect(waits).toEqual([2000, 4000, 2000]);
  });

  it("RF-CF-13: a copy that did not arrive the same goes to the trash, and the upload fails", async () => {
    const drive = fakeDrive();
    const { upload } = await uploading(drive);
    drive.changesUploads = true;
    await expect(upload()).rejects.toMatchObject({ reason: "uploadChanged" });
    const [kept] = [...drive.files.values()].filter(({ name }) => name.endsWith(".db.gz"));
    expect(kept?.trashed).toBe(true);
  });

  it("ADR-0048 §9.3: when Drive does not report sha256Checksum, size and md5 are enough", async () => {
    const drive = fakeDrive();
    const { upload } = await uploading(drive);
    drive.reportsSha256 = false;
    expect((await upload()).sha256Checksum).toBeUndefined();
    drive.changesUploads = true;
    await expect(upload()).rejects.toMatchObject({ reason: "uploadChanged" });
  });

  it("RF-CF-13: a full Drive refuses the upload before anything goes up", async () => {
    const drive = fakeDrive();
    const { upload } = await uploading(drive);
    drive.full = true;
    await expect(upload()).rejects.toMatchObject({ reason: "driveFull", status: 403 });
    expect(parts(drive)).toEqual([]);
  });

  it("ADR-0049 §3: the token never goes to an upload address that is not Google's", async () => {
    const drive = fakeDrive();
    const { folderId } = await uploading(drive);
    const sent: string[] = [];
    const elsewhere = driveClient({
      ...fakeDriveDeps(drive),
      fetch: async (url) => {
        sent.push(String(url));
        return new Response("{}", { headers: { location: "https://example.com/upload" } });
      },
      token: fakeAccessToken,
    });
    const upload = { folderId, name: "copia.db.gz", mimeType: "application/gzip", bytes: copy };
    await expect(elsewhere.upload(upload)).rejects.toMatchObject({ reason: "driveRefused", status: 200 });
    expect(sent).toEqual(["https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id"]);
  });
});
