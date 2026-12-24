// The owner right after the install (RF-US-29 RF-US-32, ADR-0047 §2): with only the two system roles and no
// confirmation, it gives itself a common role, as nobody-gives-more-than-they-have does not limit it.
import { describe, expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";

const { business } = commonIds.roles;
const change =
  (app: TestApp) =>
  (path: "giveRole" | "takeRole", email: string, roleId: string): Promise<Response> =>
    app.request(`/api/admin/${path}`, postJson({ email, roleId }));

describe("the owner's first common role", () => {
  it("RF-US-29 RF-US-32: the owner gives itself a common role without being asked to confirm who acts", async () => {
    const app = await testApp();
    await app.db.deleteFrom("user_role").where("user_id", "=", app.userId).execute();
    await app.db
      .insertInto("user_role")
      .values([
        { user_id: app.userId, role_id: "superAdmin" },
        { user_id: app.userId, role_id: "admin" },
      ])
      .execute();
    const answer = await change(app)("giveRole", "user@example.com", business);
    expect(answer.status).toBe(200);
    expect(((await answer.json()) as { roles: string[] }).roles).toContain(business);
  });
});
