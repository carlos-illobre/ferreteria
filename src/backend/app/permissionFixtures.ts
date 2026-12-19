// Tests only (ADR-0046, ADR-0047 §3): a user (the test's own, by default) holds only these permissions, through one
// invented role of their own; with none, no role at all (RF-US-23).
import type { PermissionId } from "@modules/access/shared/types";
import { newId } from "./newId";
import type { TestApp } from "./testApp";

export const holdOnly = async (
  app: Pick<TestApp, "db" | "userId">,
  permissions: PermissionId[],
  userId = app.userId,
): Promise<void> => {
  await app.db.deleteFrom("user_role").where("user_id", "=", userId).execute();
  if (permissions.length === 0) return;
  const id = newId(new Date());
  const name = `Solo ${id}`;
  const created_at = "2026-12-16T15:00:00.000Z";
  await app.db
    .insertInto("role")
    .values({ id, name, name_key: name.toLowerCase(), description: "", version: 1, created_at })
    .execute();
  await app.db
    .insertInto("role_permission")
    .values(permissions.map((permission) => ({ role_id: id, permission })))
    .execute();
  await app.db.insertInto("user_role").values({ user_id: userId, role_id: id }).execute();
};
