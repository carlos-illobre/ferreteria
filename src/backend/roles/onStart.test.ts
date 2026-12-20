// The owner's account at start (RF-US-21, RF-US-30, ADR-0047 §9; S1f): the account of OWNER_EMAIL ends authorized
// and with SuperAdministrador (and Administrador when no active account has it), nothing is taken from anyone, no
// other account is ever picked, CONTACT_EMAIL plays no part, the log names the account by its id and never by its
// email, and a fixed role given leaves a notice for the owner's phone.
import { mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Kysely } from "kysely";
import { afterEach, describe, expect, it, vi } from "vitest";
import { openDatabase } from "@backend/db/dialect";
import { migrate } from "@backend/db/migrate";
import { migrationFiles } from "@backend/db/migrationFiles";
import type { Database } from "@backend/db/schema";
import { onStart } from "./onStart";

const now = "2026-12-16T15:00:00.000Z";
const ownerEmail = "usuario1@ejemplo.com";

afterEach(() => vi.unstubAllEnvs());

interface Account {
  email: string;
  created_at?: string;
  last_seen_at?: string | null;
  removed_at?: string | null;
  roles?: string[];
}

const testDb = async (accounts: Account[]): Promise<Kysely<Database>> => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  for (const [index, account] of accounts.entries()) {
    const id = `user-${String(index + 1)}`;
    const { roles = [], ...user } = { created_at: now, last_seen_at: null, removed_at: null, ...account };
    await db
      .insertInto("authorized_user")
      .values({ id, ...user })
      .execute();
    for (const role_id of roles) await db.insertInto("user_role").values({ user_id: id, role_id }).execute();
  }
  return db;
};

// Each authorized account's email (removed ones marked) and its roles.
const rolesByEmail = async (db: Kysely<Database>): Promise<Record<string, string[]>> => {
  const users = await db.selectFrom("authorized_user").select(["id", "email", "removed_at"]).execute();
  const rows = await db.selectFrom("user_role").select(["user_id", "role_id"]).orderBy("role_id").execute();
  return Object.fromEntries(
    users.map(({ id, email, removed_at }) => [
      removed_at === null ? email : `${email} (quitado)`,
      rows.filter(({ user_id }) => user_id === id).map(({ role_id }) => role_id),
    ]),
  );
};

// Runs the start task with OWNER_EMAIL and a folder for the owner's notices; what it logged and left there.
const start = async (db: Kysely<Database>, owner: string | undefined) => {
  const notices = mkdtempSync(join(tmpdir(), "n-"));
  vi.stubEnv("OWNER_EMAIL", owner);
  vi.stubEnv("OWNER_NOTICES", notices);
  vi.restoreAllMocks();
  const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  await onStart({ db, clock: () => new Date(now), filesDir: "" });
  const files = readdirSync(notices, { withFileTypes: true }).filter((file) => file.isFile());
  return {
    logged: log.mock.calls.map(([line]) => line),
    errors: error.mock.calls.map(([line]) => line),
    files: files.map(({ name }) => name),
    notices: files.map(({ name }) => readFileSync(join(notices, name), "utf8")),
  };
};

describe("onStart: the owner's account keeps the fixed roles", () => {
  it("RF-US-21, DEP-1, DEP-9: a new email gets both fixed roles; the log names its id, never the email, and the phone is told", async () => {
    const db = await testDb([{ email: "usuario2@ejemplo.com" }]);
    const { logged, errors, files, notices } = await start(db, ` ${ownerEmail.toUpperCase()} `);
    expect(await rolesByEmail(db)).toEqual({
      "usuario2@ejemplo.com": [],
      [ownerEmail]: ["admin", "superAdmin"],
    });
    expect(logged).toEqual([
      expect.stringMatching(
        /^Ancla: cuenta [0-9a-f-]{36} \(nueva, nunca entró\): SuperAdministrador y Administrador dados\.$/,
      ),
    ]);
    expect(errors).toEqual([]);
    expect(files).toEqual([expect.stringMatching(/^[0-9a-f-]{36}\.txt$/)]);
    expect(notices).toEqual([
      "Al arrancar, el servidor le dio SuperAdministrador y Administrador a la cuenta del dueño (OWNER_EMAIL), " +
        "que todavía no entró nunca. Si no lo esperabas, revisá Administración.\n",
    ]);
  });

  it("RF-US-30: a removed owner is authorized again and gets SuperAdministrador back; Administrador stays with whoever has it", async () => {
    const db = await testDb([
      { email: ownerEmail, removed_at: now, last_seen_at: now },
      { email: "usuario2@ejemplo.com", roles: ["admin", "superAdmin"] },
    ]);
    const { logged, notices } = await start(db, ownerEmail);
    expect(await rolesByEmail(db)).toEqual({
      [ownerEmail]: ["superAdmin"],
      "usuario2@ejemplo.com": ["admin", "superAdmin"],
    });
    expect(logged).toEqual(["Ancla: cuenta user-1 (vuelta a autorizar, ya entró): SuperAdministrador dado."]);
    expect(notices).toEqual([
      "Al arrancar, el servidor le dio SuperAdministrador a la cuenta del dueño (OWNER_EMAIL). " +
        "Si no lo esperabas, revisá Administración.\n",
    ]);
  });

  it("RF-US-21, DEP-4: Administrador goes to the owner when only a removed account kept its row; started again, nothing changes and nobody is told", async () => {
    const db = await testDb([
      { email: ownerEmail, roles: ["superAdmin"], last_seen_at: now },
      { email: "usuario2@ejemplo.com", removed_at: now, roles: ["admin"] },
    ]);
    const { logged } = await start(db, ownerEmail);
    expect(await rolesByEmail(db)).toEqual({
      [ownerEmail]: ["admin", "superAdmin"],
      "usuario2@ejemplo.com (quitado)": ["admin"],
    });
    expect(logged).toEqual(["Ancla: cuenta user-1 (ya autorizada, ya entró): Administrador dado."]);
    const before = await rolesByEmail(db);
    const again = await start(db, ownerEmail);
    expect(again.logged).toEqual(["Ancla: cuenta user-1 (ya autorizada, ya entró): sin cambios."]);
    expect(again.files).toEqual([]);
    expect(await rolesByEmail(db)).toEqual(before);
  });

  it("SRV-3, DEP-4: with no OWNER_EMAIL and no active SuperAdministrador, no other account gets a fixed role; it is an error", async () => {
    const db = await testDb([
      {
        email: ownerEmail,
        created_at: "2026-11-01T12:00:00.000Z",
        removed_at: now,
        roles: ["admin", "superAdmin"],
      },
      { email: "usuario2@ejemplo.com", created_at: "2026-12-01T12:00:00.000Z" },
    ]);
    const before = await rolesByEmail(db);
    const { logged, errors, files } = await start(db, undefined);
    expect(await rolesByEmail(db)).toEqual(before);
    expect(logged).toEqual([]);
    expect(errors).toEqual([
      "Ancla: sin OWNER_EMAIL y ninguna cuenta activa tiene SuperAdministrador; cargalo y reiniciá.",
    ]);
    expect(files).toEqual([]);
  });

  it("DEP-2: CONTACT_EMAIL, the public contact of Privacidad, is never the owner; with an active SuperAdministrador nothing changes", async () => {
    const db = await testDb([{ email: "usuario2@ejemplo.com", roles: ["superAdmin"] }]);
    vi.stubEnv("CONTACT_EMAIL", "consultas@ejemplo.com");
    const { logged, errors } = await start(db, "  ");
    expect(await rolesByEmail(db)).toEqual({ "usuario2@ejemplo.com": ["superAdmin"] });
    expect(logged).toEqual(["Ancla: sin OWNER_EMAIL; sin cambios."]);
    expect(errors).toEqual([]);
  });

  it("ADR-0047 §9: a value that is not an email is logged as an error, without the value, and the start goes on", async () => {
    const db = await testDb([{ email: "usuario2@ejemplo.com" }]);
    const { errors } = await start(db, "no-es-un-correo");
    expect(errors).toEqual([
      "Ancla: OWNER_EMAIL no es un correo; no se usó.",
      "Ancla: sin OWNER_EMAIL y ninguna cuenta activa tiene SuperAdministrador; cargalo y reiniciá.",
    ]);
    expect(await rolesByEmail(db)).toEqual({ "usuario2@ejemplo.com": [] });
  });
});
