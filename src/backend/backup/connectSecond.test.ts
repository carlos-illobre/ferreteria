// RF-CF-08, RF-CF-31, ADR-0048 §16: another Google Drive is connected with the account of another SuperAdministrador, each once; each
// is disconnected without touching the others; and what the screen says of each, never its account.
import { afterEach, describe, expect, it, vi } from "vitest";
import { postJson } from "@backend/app/postJson";
import { readSecret } from "@backend/app/secretFiles";
import { addRun, screenData } from "./backupScreenFixtures";
import { disconnect, drivesWorld, owner } from "./connectSecondFixtures";
import { backupNotices, savedToken } from "./connectTestApp";
import { placeCopy } from "./copyPlaces";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("connecting several Google Drives", () => {
  it("RF-CF-31: each goes to its place, with its own token, folder and mark; three at most", async () => {
    const { test, secretsDir, connect } = await drivesWorld();
    expect(await connect(owner)).toBe("connected");
    expect(await connect("super2@ejemplo.com")).toBe("connected");
    expect((await screenData(test)).hasDrivePlace).toBe(true);
    expect(await connect("super3@ejemplo.com")).toBe("connected");
    for (const name of ["drive-token", "drive-token-2", "drive-token-3"] as const)
      expect(await readSecret(secretsDir, name, {})).toBeDefined();
    const more = await test.db.selectFrom("backup_drive_more").selectAll().orderBy("slot").execute();
    expect(more.map(({ slot, user_id }) => [slot, user_id])).toEqual([
      [2, "super-2"],
      [3, "super-3"],
    ]);
    const first = await test.db.selectFrom("backup_drive").selectAll().executeTakeFirstOrThrow();
    expect(new Set([first, ...more].map(({ install_id }) => install_id)).size).toBe(3);
    expect(new Set([first, ...more].map(({ folder_id }) => folder_id)).size).toBe(3);
    const data = await screenData(test);
    expect(data.drives.map(({ slot, isConnected }) => [slot, isConnected])).toEqual([
      [1, true],
      [2, true],
      [3, true],
    ]);
    expect(data.hasDrivePlace).toBe(false);
    expect(JSON.stringify(data)).not.toContain("@");
    const full = await test.request("/api/backup/drive/connect", postJson({}));
    expect([full.status, ((await full.json()) as { code: string }).code]).toEqual([409, "drives_full"]);
    expect(await backupNotices(test.db)).toContain(
      "Usuario de prueba conectó Google Drive 3 para las copias.",
    );
  });

  it("RF-CF-31: the same account twice is refused, and what was connected stays", async () => {
    const { test, google, secretsDir, connect } = await drivesWorld();
    await connect(owner);
    await connect("super2@ejemplo.com");
    expect(await connect(owner)).toBe("sameAccount");
    expect(await connect("super2@ejemplo.com")).toBe("sameAccount");
    expect(google.revoked).toEqual([]);
    expect(await savedToken(secretsDir)).toBeDefined();
    expect((await screenData(test)).drives).toHaveLength(2);
  });

  it("RF-CF-08: an account that is not of a SuperAdministrador is refused and given back; one removed too", async () => {
    const { test, google, connect } = await drivesWorld();
    await test.db
      .insertInto("authorized_user")
      .values({
        ...{ id: "comun", email: "comun@ejemplo.com", created_at: "2026-12-16T15:00:00.000Z" },
        ...{ last_seen_at: null, removed_at: null },
      })
      .execute();
    expect(await connect("comun@ejemplo.com")).toBe("otherAccount");
    await test.db
      .updateTable("authorized_user")
      .set({ removed_at: "2026-12-16T15:00:00.000Z" })
      .where("id", "=", "super-2")
      .execute();
    expect(await connect("super2@ejemplo.com")).toBe("otherAccount");
    expect(google.revoked).toHaveLength(2);
    expect((await screenData(test)).drives).toEqual([]);
  });

  it("RF-CF-31: the first place is the owner's: with the others taken, another account does not fit", async () => {
    const { connect, google } = await drivesWorld();
    await connect("super2@ejemplo.com");
    await connect("super3@ejemplo.com");
    expect(await connect("super4@ejemplo.com")).toBe("noPlace");
    expect(google.revoked).toEqual([]);
    expect(await connect(owner)).toBe("connected");
  });

  it("RF-CF-31: disconnecting one leaves the others; the account that comes back finds its folder", async () => {
    const { test, secretsDir, connect } = await drivesWorld();
    await connect(owner);
    await connect("super2@ejemplo.com");
    const before = await test.db.selectFrom("backup_drive_more").select("folder_id").execute();
    expect(await (await disconnect(test, 2)).json()).toEqual({ connection: "connected" });
    expect(await readSecret(secretsDir, "drive-token-2", {})).toBeUndefined();
    expect(await savedToken(secretsDir)).toBeDefined();
    expect((await screenData(test)).drives.map(({ slot }) => slot)).toEqual([1]);
    expect(await connect("super2@ejemplo.com")).toBe("connected");
    expect(await test.db.selectFrom("backup_drive_more").select("folder_id").execute()).toEqual(before);
    expect(await (await disconnect(test, 1)).json()).toEqual({ connection: "connected" });
    expect(await (await disconnect(test, 2)).json()).toEqual({ connection: "disconnected" });
    expect((await disconnect(test, 4)).status).toBe(400);
  });

  it("RF-CF-31: a place another account takes starts again: what was known of the one before goes", async () => {
    const { test, connect } = await drivesWorld();
    await connect("super2@ejemplo.com");
    await connect("super3@ejemplo.com");
    const id = await addRun(test.db, { started_at: "2026-12-16T14:00:00.000Z", drive_file_id: null });
    await placeCopy(test.db, { runId: id, slot: 2 }, "archivo-del-segundo");
    expect((await screenData(test)).drives[0]).toMatchObject({ slot: 2, copies: 1, lastGood: "Hoy, 11:00" });
    await disconnect(test, 2);
    expect(await connect("super4@ejemplo.com")).toBe("connected");
    expect((await screenData(test)).drives[0]).toMatchObject({ slot: 2, copies: 0, lastGood: null });
    expect(await test.db.selectFrom("backup_drive_copy").selectAll().execute()).toEqual([]);
  });
});
