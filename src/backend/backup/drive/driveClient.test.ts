// ADR-0048 §1, §2 and §9 (plan C7): each operation of the narrow border with Drive, against the invented Drive.
import { describe, expect, it } from "vitest";
import { driveClient, type DriveClient } from "./driveClient";
import { fakeAccessToken, fakeDrive, fakeDriveDeps, type FakeDrive } from "./driveFixtures";

const opened = (drive: FakeDrive, token = fakeAccessToken) => driveClient({ ...fakeDriveDeps(drive), token });

const folder = {
  name: "pruebas",
  description: "Copias de ferrebress pruebas: moverla a copias-de-seguridad/ferrebress/",
};

const withFiles = async (drive: FakeDrive, count: number) => {
  const client = opened(drive);
  const folderId = await client.createFolder(folder);
  for (let index = 1; index <= count; index += 1) {
    const bytes = Buffer.from(`copia ${index}`);
    await client.upload({ folderId, name: `copia-${index}.db.gz`, mimeType: "application/gzip", bytes });
  }
  return { client, folderId };
};

const firstOf = async (client: DriveClient, folderId: string): Promise<string> =>
  String((await client.list(folderId))[0]?.id);

describe("driveClient", () => {
  it("ADR-0048 §3.4: the folder is made in the root of Mi unidad, with its description", async () => {
    const drive = fakeDrive();
    const folderId = await opened(drive).createFolder(folder);
    expect(drive.files.get(folderId)).toMatchObject({
      ...folder,
      mimeType: "application/vnd.google-apps.folder",
      parents: ["raiz"],
    });
  });

  it("ADR-0048 §2: a folder is there only while it exists, is a folder and is not in the trash", async () => {
    const drive = fakeDrive();
    const { client, folderId } = await withFiles(drive, 1);
    expect(await client.hasFolder(folderId)).toBe(true);
    expect(await client.hasFolder("no-existe")).toBe(false);
    const [file] = await client.list(folderId);
    expect(await client.hasFolder(file?.id ?? "")).toBe(false);
    await client.trash(folderId);
    expect(await client.hasFolder(folderId)).toBe(false);
  });

  it("ADR-0048 §9.4: listing goes through every page, with each file's size, checksums and appProperties", async () => {
    const drive = fakeDrive();
    const { client, folderId } = await withFiles(drive, 4);
    await client.upload({
      folderId,
      name: "copia-5.db.gz",
      mimeType: "application/gzip",
      bytes: Buffer.from("copia 5"),
      appProperties: { sha256: "a".repeat(64) },
    });
    const listed = await client.list(folderId);
    expect(listed.map(({ name }) => name)).toEqual([1, 2, 3, 4, 5].map((index) => `copia-${index}.db.gz`));
    expect(listed[4]).toMatchObject({ size: 7, appProperties: { sha256: "a".repeat(64) } });
    expect(listed[0]?.md5Checksum).toMatch(/^[0-9a-f]{32}$/);
    expect(
      drive.calls.filter((line) => line.startsWith("GET https://www.googleapis.com/drive/v3/files?")),
    ).toHaveLength(3);
  });

  it("ADR-0048 §9.4: a file in the trash is not listed; RF-CF-11: nor is another folder's", async () => {
    const drive = fakeDrive();
    const { client, folderId } = await withFiles(drive, 2);
    const other = await withFiles(drive, 1);
    const first = await firstOf(client, folderId);
    await client.trash(first);
    expect((await client.list(folderId)).map(({ name }) => name)).toEqual(["copia-2.db.gz"]);
    expect(await client.list(other.folderId)).toHaveLength(1);
    expect(drive.files.get(first)).toMatchObject({ trashed: true });
  });

  it("ADR-0048 §10: a file is read back and downloaded as it was uploaded", async () => {
    const drive = fakeDrive();
    const { client, folderId } = await withFiles(drive, 1);
    const [listed] = await client.list(folderId);
    const id = listed?.id ?? "";
    expect(await client.file(id)).toEqual(listed);
    expect((await client.download(id)).toString()).toBe("copia 1");
  });

  it("ADR-0048 §9.1: the space used in Drive, and its limit if it has one", async () => {
    const drive = fakeDrive();
    const { client } = await withFiles(drive, 2);
    expect(await client.space()).toEqual({ usedBytes: 14, limitBytes: 15_000_000_000 });
    const unlimited = driveClient({
      ...fakeDriveDeps(drive),
      fetch: async () => new Response(JSON.stringify({ storageQuota: { usage: "5" } })),
      token: fakeAccessToken,
    });
    expect(await unlimited.space()).toEqual({ usedBytes: 5, limitBytes: null });
  });

  it("RF-CF-13: an id that is not Drive's never reaches Google", async () => {
    const drive = fakeDrive();
    const client = opened(drive);
    await expect(client.list("x' or name contains '")).rejects.toMatchObject({ reason: "driveRefused" });
    await expect(client.download("../about")).rejects.toMatchObject({ reason: "driveRefused" });
    expect(drive.calls).toEqual([]);
  });

  it("RF-CF-13: a file Drive does not have, a token it refuses or an answer it never gives are refusals", async () => {
    const drive = fakeDrive();
    await expect(opened(drive).file("no-existe")).rejects.toMatchObject({
      reason: "driveRefused",
      status: 404,
    });
    await expect(opened(drive, "otro-token").space()).rejects.toMatchObject({
      reason: "driveRefused",
      status: 401,
    });
    const odd = driveClient({
      ...fakeDriveDeps(drive),
      fetch: async () => new Response("<html>"),
      token: "t",
    });
    await expect(odd.space()).rejects.toMatchObject({ reason: "driveRefused" });
    await expect(odd.hasFolder("carpeta-1")).rejects.toMatchObject({ reason: "driveRefused" });
  });

  it("ADR-0048 §12: it looks for its own folders by name, the newest first, and never by anything that is not one", async () => {
    const drive = fakeDrive();
    const client = opened(drive);
    const folder = { name: "app-pruebas-archivos", description: "Archivos de prueba" };
    const [first, second] = [await client.createFolder(folder), await client.createFolder(folder)];
    expect(await client.foldersNamed(folder.name)).toEqual([second, first]);
    await expect(client.foldersNamed("x' or name != '")).rejects.toThrow("Not a name of the copies.");
  });
});
