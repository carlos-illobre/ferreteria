// RF-US-36, ADR-0047 §3: the people in Roles go only to whoever gets them in Administración: the same list by the same
// permissions; with «Roles» alone, how many have each role and nobody's address.
import { expect, it } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { addPerson, holdOnlySuperAdmin } from "@backend/app/roleFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";
import { commonIds } from "@backend/db/seed/commonIds";

const read = async (app: TestApp, path: string): Promise<string> => (await app.request(path)).text();
const usersIn = (body: string): unknown => (JSON.parse(body) as { users?: unknown }).users;

it("RF-US-36: with «Roles» alone, no address is sent, only how many have each role", async () => {
  const app = await testApp();
  const email = await addPerson(app, { id: "other", roles: [commonIds.roles.counter] });
  await holdOnly(app, ["roles.manage"]);
  const body = await read(app, "/api/roles/roles");
  expect(usersIn(body)).toBeUndefined();
  expect(body).not.toContain(email);
  expect(body).not.toContain("user@example.com");
});

it.each(["users.manage", "users.roles", "users.rolesSelf"])(
  "RF-US-36: with «Roles» and %s, the same people as in Administración, with their roles",
  async (permission) => {
    const app = await testApp();
    const email = await addPerson(app, { id: "other", roles: [commonIds.roles.counter] });
    await holdOnly(app, ["roles.manage", permission]);
    const users = usersIn(await read(app, "/api/roles/roles"));
    expect(users).toContainEqual({ email, lastSeen: "Nunca entró", roles: [commonIds.roles.counter] });
    expect(users).toEqual(usersIn(await read(app, "/api/admin/admin")));
  },
);

it("RF-US-36: the SuperAdministrador sees them too, before confirming who acts", async () => {
  const app = await testApp();
  await holdOnlySuperAdmin(app);
  expect(usersIn(await read(app, "/api/roles/roles"))).toHaveLength(1);
});
