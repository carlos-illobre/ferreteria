// The SuperAdministrador's anchor (RF-US-21, RF-US-30, ADR-0047 §9): at start, the account of CONTACT_EMAIL is
// authorized (again, if it was removed) and holds SuperAdministrador, and also Administrador when no one holds it.
// If then no one holds SuperAdministrador (an empty setting, the first update), the oldest authorized account gets
// both fixed roles. It takes nothing from anyone. The log says what it did, never the email; a value that is not an
// email is logged as an error and the server starts all the same. Nobody is connected yet, so nobody is told.
import * as v from "valibot";
import type { Kysely, Transaction } from "kysely";
import { accessSetup } from "@backend/app/access";
import type { StartContext } from "@backend/app/featureModules";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import { grantFixedRoles } from "@modules/access/server/grantFixedRoles";
import type { AccessTables } from "@modules/access/server/tables";
import { userEmailSchema } from "@shared/admin/schemas";

type Trx = Transaction<Database>;

// The module types only its own tables; Database holds them (db/schema.ts), but Kysely's types do not narrow.
const accessDb = (trx: Trx): Kysely<AccessTables> => trx as unknown as Kysely<AccessTables>;

const fixedRole = (id: string) => accessSetup.fixedRoles.filter((role) => role.id === id);
const superAdmin = fixedRole("superAdmin");
const admin = fixedRole("admin");

// Whether an authorized account holds the role (a removed account counts as no one).
const isHeld = async (trx: Trx, roleId: string): Promise<boolean> =>
  (await trx
    .selectFrom("user_role")
    .innerJoin("authorized_user", "authorized_user.id", "user_role.user_id")
    .select("user_role.user_id")
    .where("user_role.role_id", "=", roleId)
    .where("authorized_user.removed_at", "is", null)
    .executeTakeFirst()) !== undefined;

const holds = async (trx: Trx, userId: string, roleId: string): Promise<boolean> =>
  (await trx
    .selectFrom("user_role")
    .select("user_id")
    .where("user_id", "=", userId)
    .where("role_id", "=", roleId)
    .executeTakeFirst()) !== undefined;

// The anchor's account, authorized or authorized again; whether that changed anything.
const authorize = async (trx: Trx, email: string, now: Date): Promise<{ id: string; changed: boolean }> => {
  const before = await trx
    .selectFrom("authorized_user")
    .select(["id", "removed_at"])
    .where("email", "=", email)
    .executeTakeFirst();
  if (before?.removed_at === null) return { id: before.id, changed: false };
  const values = {
    id: newId(now),
    email,
    created_at: now.toISOString(),
    last_seen_at: null,
    removed_at: null,
  };
  const { id } = await trx
    .insertInto("authorized_user")
    .values(values)
    .onConflict((conflict) => conflict.column("email").doUpdateSet({ removed_at: null }))
    .returning("id")
    .executeTakeFirstOrThrow();
  return { id, changed: true };
};

const anchor = async (trx: Trx, email: string, now: Date): Promise<string[]> => {
  const done: string[] = [];
  const account = await authorize(trx, email, now);
  if (account.changed) done.push("cuenta autorizada");
  if (!(await holds(trx, account.id, "superAdmin"))) {
    await grantFixedRoles(accessDb(trx), superAdmin, account.id);
    done.push("SuperAdministrador devuelto");
  }
  if (!(await isHeld(trx, "admin"))) {
    await grantFixedRoles(accessDb(trx), admin, account.id);
    done.push("Administrador dado, porque nadie lo tenía");
  }
  return done;
};

// No one holds SuperAdministrador: the oldest authorized account gets both fixed roles.
const toOldest = async (trx: Trx): Promise<string[]> => {
  if (await isHeld(trx, "superAdmin")) return [];
  const oldest = await trx
    .selectFrom("authorized_user")
    .select("id")
    .where("removed_at", "is", null)
    .orderBy("created_at")
    .orderBy("id")
    .executeTakeFirst();
  if (!oldest) return [];
  await grantFixedRoles(accessDb(trx), accessSetup.fixedRoles, oldest.id);
  return ["sin ancla, los dos roles fijos para la cuenta autorizada más vieja"];
};

// The anchor's email; none when the setting is empty or, logged as an error without the value, not an email.
const anchorEmail = (): string | null => {
  const setting = (process.env["CONTACT_EMAIL"] ?? "").trim();
  if (setting === "") return null;
  const parsed = v.safeParse(userEmailSchema, { email: setting });
  if (!parsed.success) console.error("Ancla: CONTACT_EMAIL no es un correo; no se usó.");
  return parsed.success ? parsed.output.email : null;
};

export const onStart = async ({ db, clock }: StartContext): Promise<void> => {
  const email = anchorEmail();
  const done = await db
    .transaction()
    .execute(async (trx) => [
      ...(email === null ? [] : await anchor(trx, email, clock())),
      ...(await toOldest(trx)),
    ]);
  console.log(`Ancla: ${done.length === 0 ? "sin cambios" : done.join("; ")}.`);
};
