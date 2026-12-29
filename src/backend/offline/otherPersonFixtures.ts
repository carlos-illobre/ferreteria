// Tests only (ADR-0046): a second person signed in at the same computer, with every permission or none.
import { hashToken } from "@modules/signin/server/hashToken";
import { sessionCookie } from "@modules/signin/server/cookies";
import type { TestApp } from "@backend/app/testApp";

// Answers the headers that send a request as them.
export const signInOther = async (
  { db, userId }: TestApp,
  { hasRoles = true } = {},
): Promise<Record<string, string>> => {
  const [id, token] = ["another-user", "another-made-up-token"];
  const user = { id, email: "usuario9@ejemplo.com", created_at: "2026-12-16T15:00:00.000Z" };
  await db.insertInto("authorized_user").values(user).execute();
  const session = await db.selectFrom("session").selectAll().executeTakeFirstOrThrow();
  await db
    .insertInto("session")
    .values({ ...session, token_hash: hashToken(token), ref: "another-session", user_id: id })
    .execute();
  const roles = await db.selectFrom("user_role").selectAll().where("user_id", "=", userId).execute();
  if (hasRoles)
    await db
      .insertInto("user_role")
      .values(roles.map((role) => ({ ...role, user_id: id })))
      .execute();
  return { Cookie: `${sessionCookie}=${token}` };
};
