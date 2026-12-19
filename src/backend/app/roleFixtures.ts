// Tests only (ADR-0046, CU-19): what the tests of Roles and of the roles of each person add to testApp: another
// person with some roles and a Google name, the test's user with only the SuperAdministrador, and who was told
// their permissions changed (RF-US-24).
import { vi } from "vitest";
import { events } from "./events";
import type { TestApp } from "./testApp";

export interface Person {
  id: string;
  roles?: string[];
  name?: string | null;
}

// Authorized as «<id>@ejemplo.com», with these roles; answers the email.
export const addPerson = async (app: TestApp, { id, roles = [], name = null }: Person): Promise<string> => {
  const email = `${id}@ejemplo.com`;
  await app.db
    .insertInto("authorized_user")
    .values({ id, email, name, created_at: "2026-12-16T15:00:00.000Z" })
    .execute();
  if (roles.length > 0)
    await app.db
      .insertInto("user_role")
      .values(roles.map((role_id) => ({ user_id: id, role_id })))
      .execute();
  return email;
};

// The test's user holds only the SuperAdministrador (the catalogue's exclusive permissions).
export const holdOnlySuperAdmin = async (app: TestApp): Promise<void> => {
  await app.db.deleteFrom("user_role").where("user_id", "=", app.userId).execute();
  await app.db.insertInto("user_role").values({ user_id: app.userId, role_id: "superAdmin" }).execute();
};

// The users «permissionsChanged» goes to, from now on.
export const toldUsers = (): (() => string[]) => {
  const send = vi.spyOn(events, "send");
  return () => send.mock.calls.filter(([, name]) => name === "permissionsChanged").map(([userId]) => userId);
};
