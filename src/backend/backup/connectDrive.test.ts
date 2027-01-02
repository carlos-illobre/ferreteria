// CU-20 «conectar», RF-CF-08, ADR-0048 §3 (plan C8): connecting Google Drive with the owner's account keeps the
// refresh token in data/secrets/, makes the folder with its description and mark once, reuses it on reconnecting and
// tells everyone with backups.view.
import { afterEach, describe, expect, it, vi } from "vitest";
import { noticesOf } from "@backend/app/noticesOf";
import { connectTestApp, backupNotices, forgetToken, savedToken } from "./connectTestApp";
import { connectThroughGoogle } from "./driveConnectFixtures";
import { fakeDriveDeps, fakeRefreshToken } from "./drive/driveFixtures";
import { openDrive } from "./drive/openDrive";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("connecting Google Drive", () => {
  it("ADR-0048 §3.1: Google is asked for openid, email and drive.file, offline and with consent, and nothing more", async () => {
    const { test, google } = await connectTestApp();
    const { start, consent } = await connectThroughGoogle(test, google);
    expect(start.status).toBe(200);
    expect(consent.origin + consent.pathname).toBe("https://accounts.google.com/o/oauth2/v2/auth");
    expect(Object.fromEntries(consent.searchParams)).toEqual({
      client_id: "cliente-de-prueba.apps.example",
      response_type: "code",
      redirect_uri: "http://localhost/api/backup/drive/callback",
      scope: "openid email https://www.googleapis.com/auth/drive.file",
      access_type: "offline",
      prompt: "select_account consent",
      code_challenge: expect.any(String),
      code_challenge_method: "S256",
      state: expect.any(String),
      nonce: expect.any(String),
    });
  });

  it("ADR-0031 §1: behind the web server, Google sends the browser back over HTTPS to the site's own host", async () => {
    const { test } = await connectTestApp();
    const start = await test.request("https://tienda.example/api/backup/drive/connect", {
      method: "POST",
      headers: { Origin: "https://tienda.example" },
    });
    const consent = new URL(((await start.json()) as { url: string }).url);
    expect(consent.searchParams.get("redirect_uri")).toBe("https://tienda.example/api/backup/drive/callback");
  });

  it("RF-CF-08, CU-20: with the owner's account, the server keeps the refresh token and Drive opens with it", async () => {
    const { test, google, secretsDir } = await connectTestApp();
    const { callback } = await connectThroughGoogle(test, google);
    expect(callback.status).toBe(302);
    expect(callback.headers.get("Location")).toBe("/backups?drive=connected");
    expect(google.traded.map((body) => body.get("code_verifier"))).toEqual([expect.any(String)]);
    expect(await savedToken(secretsDir)).toBe(fakeRefreshToken);
    const env = {
      GOOGLE_CLIENT_ID: "cliente-de-prueba.apps.example",
      GOOGLE_CLIENT_SECRET: "secreto-de-prueba",
    };
    const drive = await openDrive({ ...fakeDriveDeps(google.drive), env, secretsDir });
    expect(await drive.space()).toMatchObject({ limitBytes: 15_000_000_000 });
  });

  it("ADR-0048 §2, §3.4: the folder <ambiente> in Mi unidad says where to move it, with the mark of this install", async () => {
    const { test, google } = await connectTestApp();
    await connectThroughGoogle(test, google);
    const [install] = await test.db.selectFrom("backup_drive").selectAll().execute();
    const files = [...google.drive.files.values()];
    expect(files.map(({ id, name, parents, description }) => ({ id, name, parents, description }))).toEqual([
      {
        id: install?.folder_id,
        name: "pruebas",
        parents: ["raiz"],
        description: "Copias de ferrebress pruebas: moverla a copias-de-seguridad/ferrebress/",
      },
      {
        id: expect.any(String),
        name: "marca-ferrebress-pruebas.json",
        parents: [install?.folder_id],
        description: undefined,
      },
    ]);
    expect(JSON.parse(String(files[1]?.bytes))).toEqual({
      app: "ferrebress",
      environment: "pruebas",
      installId: install?.install_id,
      createdAt: "2026-12-16T15:00:00.000Z",
      format: 1,
    });
  });

  it("RF-CF-13: everyone with backups.view sees who connected it, and nobody else", async () => {
    const { test, google } = await connectTestApp();
    await connectThroughGoogle(test, google);
    expect(await backupNotices(test.db)).toEqual(["Usuario de prueba conectó Google Drive para las copias."]);
    const now = new Date("2026-12-16T15:00:00Z");
    expect(
      await noticesOf(test.db, { permissions: new Set(["params.edit"]), now, places: ["backups"] }),
    ).toEqual([]);
  });

  it("RF-CF-13: a person without a name in Google is told as «Alguien», never by the email", async () => {
    const { test, google } = await connectTestApp();
    await test.db.updateTable("authorized_user").set({ name: "alguien@ejemplo.com" }).execute();
    await connectThroughGoogle(test, google);
    expect(await backupNotices(test.db)).toEqual(["Alguien conectó Google Drive para las copias."]);
  });

  it("ADR-0048 §3.5: reconnecting uses the saved folder while Drive shows it with its mark", async () => {
    const { test, google, secretsDir } = await connectTestApp();
    await connectThroughGoogle(test, google);
    const first = await test.db.selectFrom("backup_drive").selectAll().execute();
    await forgetToken(secretsDir);
    const again = await connectThroughGoogle(test, google);
    expect(again.callback.headers.get("Location")).toBe("/backups?drive=connected");
    expect(await test.db.selectFrom("backup_drive").selectAll().execute()).toEqual(first);
    expect(google.drive.files.size).toBe(2);
  });

  it.each([
    ["is in the trash", "pruebas", { trashed: true }],
    ["lost its mark", "marca-ferrebress-pruebas.json", { name: "otra-cosa.json" }],
  ])(
    "ADR-0048 §3.5: when the saved folder %s, reconnecting makes a new one, same installId",
    async (_, name, change) => {
      const { test, google, secretsDir } = await connectTestApp();
      await connectThroughGoogle(test, google);
      await forgetToken(secretsDir);
      const first = await test.db.selectFrom("backup_drive").selectAll().executeTakeFirstOrThrow();
      Object.assign([...google.drive.files.values()].find((file) => file.name === name) as object, change);
      await connectThroughGoogle(test, google);
      const second = await test.db.selectFrom("backup_drive").selectAll().executeTakeFirstOrThrow();
      expect(second.install_id).toBe(first.install_id);
      expect(second.folder_id).not.toBe(first.folder_id);
      expect([...google.drive.files.values()].filter(({ name }) => name === "pruebas")).toHaveLength(2);
    },
  );

  it("ADR-0048 §12: on a new server, whose database is empty, it goes on with the folder that account has, not with another's", async () => {
    const { test, google, secretsDir } = await connectTestApp();
    await connectThroughGoogle(test, google);
    const first = await test.db.selectFrom("backup_drive").select("folder_id").executeTakeFirst();
    const mark = [...google.drive.files.values()].find(({ name }) => name.startsWith("marca-"));
    google.drive.files.set("otra", {
      ...(mark as NonNullable<typeof mark>),
      id: "otra",
      parents: ["borrada"],
    });
    await forgetToken(secretsDir);
    await test.db.deleteFrom("backup_drive").execute();
    await connectThroughGoogle(test, google);
    expect(await test.db.selectFrom("backup_drive").select("folder_id").executeTakeFirst()).toEqual(first);
  });
});
