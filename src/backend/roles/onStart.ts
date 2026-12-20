// The owner's account keeps the fixed roles (RF-US-21, RF-US-30, ADR-0047 §9): at start, the account of OWNER_EMAIL
// (a setting of the server's env that no page shows, apart from Privacidad's CONTACT_EMAIL) is authorized (again, if
// it was removed) and holds SuperAdministrador, and also Administrador when no active account holds it. It never
// picks another account and takes nothing from anyone. The log says which account (its id, never the email), whether
// it is new and whether it ever signed in; when the account gets a fixed role it did not have, the owner's phone is
// told too (S1f, DEP-1, DEP-9). An empty setting, or one that is not an email, changes nothing: logged as an error
// (without the value) when no active account holds SuperAdministrador; the server starts all the same.
import * as v from "valibot";
import type { Kysely, Transaction } from "kysely";
import { accessSetup } from "@backend/app/access";
import type { StartContext } from "@backend/app/featureModules";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import { grantFixedRoles } from "@modules/access/server/grantFixedRoles";
import type { FixedRole } from "@modules/access/shared/fixedRoles";
import type { AccessTables } from "@modules/access/server/tables";
import { userEmailSchema } from "@shared/admin/schemas";
import { tellOwner } from "./tellOwner";

type Trx = Transaction<Database>;

interface Account {
  id: string;
  state: "nueva" | "vuelta a autorizar" | "ya autorizada";
  hasSignedIn: boolean;
}

// The module types only its own tables; Database holds them (db/schema.ts), but Kysely's types do not narrow.
const accessDb = (trx: Trx): Kysely<AccessTables> => trx as unknown as Kysely<AccessTables>;

const fixedRole = (id: string) => accessSetup.fixedRoles.filter((role) => role.id === id);
const superAdmin = fixedRole("superAdmin");
const admin = fixedRole("admin");

// Whether an active account holds the role (DEP-4: a removed account's leftover rows count as no one).
const isHeld = async (db: Kysely<Database>, roleId: string): Promise<boolean> =>
  (await db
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

// The owner's account, authorized or authorized again.
const authorize = async (trx: Trx, email: string, now: Date): Promise<Account> => {
  const before = await trx
    .selectFrom("authorized_user")
    .select(["id", "removed_at", "last_seen_at"])
    .where("email", "=", email)
    .executeTakeFirst();
  if (before === undefined) {
    const values = {
      id: newId(now),
      email,
      created_at: now.toISOString(),
      last_seen_at: null,
      removed_at: null,
    };
    await trx.insertInto("authorized_user").values(values).execute();
    return { id: values.id, state: "nueva", hasSignedIn: false };
  }
  if (before.removed_at !== null)
    await trx.updateTable("authorized_user").set({ removed_at: null }).where("id", "=", before.id).execute();
  const state = before.removed_at === null ? "ya autorizada" : "vuelta a autorizar";
  return { id: before.id, state, hasSignedIn: before.last_seen_at !== null };
};

const grant = async (trx: Trx, roles: readonly FixedRole[], userId: string): Promise<string[]> => {
  await grantFixedRoles(accessDb(trx), roles, userId);
  return roles.map(({ name }) => name);
};

// The owner's account and the names of the fixed roles it got.
const anchor = async (trx: Trx, email: string, now: Date): Promise<{ account: Account; given: string[] }> => {
  const account = await authorize(trx, email, now);
  const given: string[] = [];
  if (!(await holds(trx, account.id, "superAdmin")))
    given.push(...(await grant(trx, superAdmin, account.id)));
  if (!(await isHeld(trx, "admin"))) given.push(...(await grant(trx, admin, account.id)));
  return { account, given };
};

// The owner's email; none when the setting is empty or, logged as an error without the value, not an email.
const ownerEmail = (): string | null => {
  const setting = (process.env["OWNER_EMAIL"] ?? "").trim();
  if (setting === "") return null;
  const parsed = v.safeParse(userEmailSchema, { email: setting });
  if (!parsed.success) console.error("Ancla: OWNER_EMAIL no es un correo; no se usó.");
  return parsed.success ? parsed.output.email : null;
};

const withoutOwner = async (db: Kysely<Database>): Promise<void> => {
  if (await isHeld(db, "superAdmin")) console.log("Ancla: sin OWNER_EMAIL; sin cambios.");
  else
    console.error(
      "Ancla: sin OWNER_EMAIL y ninguna cuenta activa tiene SuperAdministrador; cargalo y reiniciá.",
    );
};

const logLine = ({ id, state, hasSignedIn }: Account, given: string[]): string => {
  const done =
    given.length === 0 ? "sin cambios" : `${given.join(" y ")} ${given.length === 1 ? "dado" : "dados"}`;
  return `Ancla: cuenta ${id} (${state}, ${hasSignedIn ? "ya entró" : "nunca entró"}): ${done}.`;
};

const noticeText = ({ hasSignedIn }: Account, given: string[]): string =>
  `Al arrancar, el servidor le dio ${given.join(" y ")} a la cuenta del dueño (OWNER_EMAIL)` +
  `${hasSignedIn ? "" : ", que todavía no entró nunca"}. Si no lo esperabas, revisá Administración.`;

export const onStart = async ({ db, clock }: StartContext): Promise<void> => {
  const email = ownerEmail();
  if (email === null) return withoutOwner(db);
  const { account, given } = await db.transaction().execute((trx) => anchor(trx, email, clock()));
  console.log(logLine(account, given));
  if (given.length > 0) await tellOwner(noticeText(account, given), clock());
};
