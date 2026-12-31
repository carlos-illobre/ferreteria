// Tests only (CU-19): what the tests of who may do what with the roles ask for, each answer as its status and code.
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";

export const ME = "user@example.com";
export type Answer = [number, string | undefined];

export const post = async (app: TestApp, path: string, body: unknown): Promise<Answer> => {
  const response = await app.request(path, postJson(body));
  return [response.status, ((await response.json()) as { code?: string }).code];
};
export const save = (app: TestApp, edit: object): Promise<Answer> =>
  post(app, "/api/roles/save", {
    ...{ id: null, version: 0, name: "Otro", description: "", permissions: [] },
    ...edit,
  });
export const give = (app: TestApp, email: string, roleId: string): Promise<Answer> =>
  post(app, "/api/admin/giveRole", { email, roleId });
export const take = (app: TestApp, email: string, roleId: string): Promise<Answer> =>
  post(app, "/api/admin/takeRole", { email, roleId });
export const holdersOf = async (app: TestApp, roleId: string): Promise<string[]> =>
  (await app.db.selectFrom("user_role").select("user_id").where("role_id", "=", roleId).execute()).map(
    ({ user_id }) => user_id,
  );

// Signed in with these roles and nothing else.
export const holding = async (roles: string[]): Promise<TestApp> => {
  const app = await testApp();
  await app.db.deleteFrom("user_role").where("user_id", "=", app.userId).execute();
  await app.db
    .insertInto("user_role")
    .values(roles.map((role_id) => ({ user_id: app.userId, role_id })))
    .execute();
  return app;
};

// A role already stored, as one from before a rule.
export const storeRole = async (app: TestApp, id: string, permissions: string[]): Promise<void> => {
  const role = { id, name: id, name_key: id, description: "", version: 1 };
  await app.db
    .insertInto("role")
    .values({ ...role, created_at: "2026-12-16T15:00:00.000Z" })
    .execute();
  await app.db
    .insertInto("role_permission")
    .values(permissions.map((permission) => ({ role_id: id, permission })))
    .execute();
};

// As the screen that only says how many have it.
export const remove = async (app: TestApp, id: string, version: number): Promise<Answer> =>
  post(app, "/api/roles/delete", { id, version, people: (await holdersOf(app, id)).length, holders: null });
