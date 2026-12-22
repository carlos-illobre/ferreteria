// ADR-0048 §2, capa 3; RF-CF-11 (plan C7): before a copy the folder's mark must be there and name this app and
// environment; another installId (a restore on another machine) is accepted.
import { describe, expect, it } from "vitest";
import { driveClient } from "./driveClient";
import { fakeAccessToken, fakeDrive, fakeDriveDeps, type FakeDrive } from "./driveFixtures";
import { driveMark, type DriveMarkContent } from "./driveMark";

const mark: DriveMarkContent = {
  app: "ferrebress",
  environment: "pruebas",
  installId: "0190a000-0000-7000-8000-000000000001",
  createdAt: "2026-12-20T12:00:00.000Z",
  format: 1,
};
const ours = { app: "ferrebress", environment: "pruebas" } as const;

const folderOf = async (drive: FakeDrive) => {
  const client = driveClient({ ...fakeDriveDeps(drive), token: fakeAccessToken });
  return { client, folderId: await client.createFolder({ name: "pruebas", description: "Copias" }) };
};

const marked = async (content: unknown, name = "marca-ferrebress-pruebas.json") => {
  const { client, folderId } = await folderOf(fakeDrive());
  const bytes = Buffer.from(typeof content === "string" ? content : JSON.stringify(content));
  await client.upload({ folderId, name, mimeType: "application/json", bytes });
  return driveMark.check(client, { folderId, ...ours });
};

describe("driveMark", () => {
  it("ADR-0048 §2: the mark written with the folder is read back before a copy", async () => {
    const { client, folderId } = await folderOf(fakeDrive());
    const written = await driveMark.write(client, folderId, mark);
    expect(written.name).toBe("marca-ferrebress-pruebas.json");
    expect(await driveMark.check(client, { folderId, ...ours })).toEqual(mark);
  });

  it("ADR-0048 §2: another installId of the same app and environment is accepted, and comes back", async () => {
    const restored = { ...mark, installId: "0190a000-0000-7000-8000-000000000002" };
    expect((await marked(restored)).installId).toBe(restored.installId);
  });

  it("RF-CF-11: a folder that is gone or in the trash is missing", async () => {
    const drive = fakeDrive();
    const { client, folderId } = await folderOf(drive);
    await driveMark.write(client, folderId, mark);
    await expect(driveMark.check(client, { folderId: "no-existe", ...ours })).rejects.toMatchObject({
      reason: "folderMissing",
    });
    await client.trash(folderId);
    await expect(driveMark.check(client, { folderId, ...ours })).rejects.toMatchObject({
      reason: "folderMissing",
    });
  });

  it("RF-CF-11: a folder without the mark is not this system's", async () => {
    const { client, folderId } = await folderOf(fakeDrive());
    await expect(driveMark.check(client, { folderId, ...ours })).rejects.toMatchObject({
      reason: "wrongFolder",
    });
  });

  it.each([
    ["another app", { ...mark, app: "otra-app" }],
    ["another environment", { ...mark, environment: "produccion" }],
    ["another format", { ...mark, format: 2 }],
    ["something that is not a mark", "no es JSON"],
  ])("RF-CF-11: a mark of %s is not this system's", async (_, content) => {
    await expect(marked(content)).rejects.toMatchObject({ reason: "wrongFolder" });
  });
});
