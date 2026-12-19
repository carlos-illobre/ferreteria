// Tests only (ADR-0046, CU-19): the roles as the screen Roles lists them.
import type { TestApp } from "@backend/app/testApp";
import type { Role } from "@shared/roles/types";

export const listedRoles = async (app: TestApp): Promise<Role[]> =>
  ((await (await app.request("/api/roles/roles")).json()) as { roles: Role[] }).roles;

// A role the test knows is listed.
export const roleNamed = async (app: TestApp, name: string): Promise<Role> =>
  (await listedRoles(app)).find((one) => one.name === name) as Role;
