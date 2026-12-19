// The SuperAdministrador's anchor at start (RF-US-21, RF-US-30, ADR-0047 §9): the account of CONTACT_EMAIL ends
// authorized and with SuperAdministrador (and Administrador when no one has it), nothing is taken from anyone, with
// no anchor the oldest authorized account gets both fixed roles, and the log never shows the email.
import { readFileSync } from "node:fs";
import type { Kysely } from "kysely";
import { afterEach, describe, expect, it, vi } from "vitest";
import { accessSetup } from "@backend/app/access";
import { openDatabase } from "@backend/db/dialect";
import { migrate } from "@backend/db/migrate";
import { migrationFiles } from "@backend/db/migrationFiles";
import type { Database } from "@backend/db/schema";
import { onStart } from "./onStart";

const now = "2026-12-16T15:00:00.000Z";
const anchorEmail = "usuario1@ejemplo.com";

afterEach(() => vi.unstubAllEnvs());

interface Account {
  email: string;
  createdAt?: string;
  removedAt?: string | null;
  roles?: string[];
}

const testDb = async (accounts: Account[]): Promise<Kysely<Database>> => {
  const db = openDatabase(":memory:");
  await migrate(db, migrationFiles);
  for (const [index, account] of accounts.entries()) {
    const id = `user-${String(index + 1)}`;
    const { email, createdAt, removedAt, roles } = { createdAt: now, removedAt: null, roles: [], ...account };
    const values = { id, email, created_at: createdAt, last_seen_at: null, removed_at: removedAt };
    await db.insertInto("authorized_user").values(values).execute();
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

// Runs the start task with CONTACT_EMAIL; what it logged, line by line.
const start = async (db: Kysely<Database>, contactEmail: string | undefined) => {
  vi.stubEnv("CONTACT_EMAIL", contactEmail);
  vi.restoreAllMocks();
  const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
  const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
  await onStart({ db, clock: () => new Date(now), filesDir: "" });
  return { logged: log.mock.calls.map(([line]) => line), errors: error.mock.calls.map(([line]) => line) };
};

describe("onStart: the SuperAdministrador's anchor", () => {
  it("RF-US-21: a new email is authorized with both fixed roles when no one has Administrador; the log has no email", async () => {
    const db = await testDb([{ email: "usuario2@ejemplo.com" }]);
    const { logged, errors } = await start(db, ` ${anchorEmail.toUpperCase()} `);
    expect(await rolesByEmail(db)).toEqual({
      "usuario2@ejemplo.com": [],
      [anchorEmail]: ["admin", "superAdmin"],
    });
    expect(logged).toEqual([
      "Ancla: cuenta autorizada; SuperAdministrador devuelto; Administrador dado, porque nadie lo tenía.",
    ]);
    expect(errors).toEqual([]);
  });

  it("RF-US-30: a removed anchor is authorized again and gets SuperAdministrador back; Administrador stays with whoever has it", async () => {
    const db = await testDb([
      { email: anchorEmail, removedAt: now },
      { email: "usuario2@ejemplo.com", roles: ["admin", "superAdmin"] },
    ]);
    const { logged } = await start(db, anchorEmail);
    expect(await rolesByEmail(db)).toEqual({
      [anchorEmail]: ["superAdmin"],
      "usuario2@ejemplo.com": ["admin", "superAdmin"],
    });
    expect(logged).toEqual(["Ancla: cuenta autorizada; SuperAdministrador devuelto."]);
  });

  it("RF-US-30: an anchor whose SuperAdministrador was taken gets it back; the other SuperAdministrador keeps it", async () => {
    const db = await testDb([
      { email: anchorEmail, roles: ["admin"] },
      { email: "usuario2@ejemplo.com", roles: ["superAdmin"] },
    ]);
    const { logged } = await start(db, anchorEmail);
    expect(await rolesByEmail(db)).toEqual({
      [anchorEmail]: ["admin", "superAdmin"],
      "usuario2@ejemplo.com": ["superAdmin"],
    });
    expect(logged).toEqual(["Ancla: SuperAdministrador devuelto."]);
  });

  it("RF-US-21: an anchor already SuperAdministrador gets Administrador when no authorized account has it; started again, nothing changes", async () => {
    const db = await testDb([
      { email: anchorEmail, roles: ["superAdmin"] },
      { email: "usuario2@ejemplo.com", removedAt: now, roles: ["admin"] },
    ]);
    const { logged } = await start(db, anchorEmail);
    expect(await rolesByEmail(db)).toEqual({
      [anchorEmail]: ["admin", "superAdmin"],
      "usuario2@ejemplo.com (quitado)": ["admin"],
    });
    expect(logged).toEqual(["Ancla: Administrador dado, porque nadie lo tenía."]);
    const before = await rolesByEmail(db);
    expect((await start(db, anchorEmail)).logged).toEqual(["Ancla: sin cambios."]);
    expect(await rolesByEmail(db)).toEqual(before);
  });

  it("ADR-0047 §9: a value that is not an email is logged as an error, without the value, and the start goes on", async () => {
    const db = await testDb([
      { email: "usuario2@ejemplo.com", createdAt: "2026-12-01T12:00:00.000Z" },
      { email: "usuario3@ejemplo.com" },
    ]);
    const { logged, errors } = await start(db, "no-es-un-correo");
    expect(errors).toEqual(["Ancla: CONTACT_EMAIL no es un correo; no se usó."]);
    expect(await rolesByEmail(db)).toEqual({
      "usuario2@ejemplo.com": ["admin", "superAdmin"],
      "usuario3@ejemplo.com": [],
    });
    expect(logged).toEqual(["Ancla: sin ancla, los dos roles fijos para la cuenta autorizada más vieja."]);
  });

  it("RF-US-21: an empty setting with three emails: the oldest authorized gets both fixed roles, the others none", async () => {
    const db = await testDb([
      { email: "usuario1@ejemplo.com", createdAt: "2026-11-01T12:00:00.000Z", removedAt: now },
      { email: "usuario2@ejemplo.com", createdAt: "2026-12-10T12:00:00.000Z" },
      { email: "usuario3@ejemplo.com", createdAt: "2026-12-02T12:00:00.000Z" },
      { email: "usuario4@ejemplo.com", createdAt: "2026-12-05T12:00:00.000Z" },
    ]);
    const { errors } = await start(db, "");
    const after = {
      "usuario1@ejemplo.com (quitado)": [],
      "usuario2@ejemplo.com": [],
      "usuario3@ejemplo.com": ["admin", "superAdmin"],
      "usuario4@ejemplo.com": [],
    };
    expect(await rolesByEmail(db)).toEqual(after);
    expect(errors).toEqual([]);
    const { logged } = await start(db, undefined);
    expect(await rolesByEmail(db)).toEqual(after);
    expect(logged).toEqual(["Ancla: sin cambios."]);
  });

  it("RF-US-21: with no setting and no account yet (before the install's first email), nothing changes", async () => {
    const db = await testDb([]);
    const { logged } = await start(db, undefined);
    expect(await rolesByEmail(db)).toEqual({});
    expect(logged).toEqual(["Ancla: sin cambios."]);
  });

  it("RF-US-21: the install gives the first email the same fixed roles the app declares", () => {
    const script = readFileSync("deploy/app-setup.sh", "utf8");
    const named = /role\.id in \(([^)]*)\)/.exec(script)?.[1];
    expect(named?.split(",").map((id) => id.trim().replaceAll("'", ""))).toEqual(
      accessSetup.fixedRoles.map(({ id }) => id),
    );
  });
});
