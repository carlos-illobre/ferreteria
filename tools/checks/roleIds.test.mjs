// The check that nothing asks for a role, only for a permission (ADR-0064).
import assert from "node:assert/strict";
import { it } from "node:test";
import { asksForRole } from "./roleIds.mjs";

const screen = "src/frontend/features/x/components/X.tsx";

it("ADR-0064: a role's id, key or name asked for in a screen, a route or a notice is found", () => {
  for (const code of [
    'if (role.fixed === "superAdmin") return null;',
    'user.roles?.includes("admin")',
    'const isBoss = role.id === "admin";',
    '.where("role_id", "=", "admin")',
    'if (roleId !== "admin") return;',
    'myRoles.value.includes("Encargado")',
    'role.name === "Administrador"',
    'names.includes("Administrador")',
  ])
    assert.equal(asksForRole(screen, code), true, code);
});

it("ADR-0064: a permission, the ARIA role, a comment and the roles' own folders are not", () => {
  for (const code of [
    'canDo("roles.manage")',
    '<nav role="tablist" />',
    'const tab = tabs.find(({ id }) => id === "admin");',
    '// role.fixed === "superAdmin"',
    "user.roles?.includes(role.id)",
  ])
    assert.equal(asksForRole(screen, code), false, code);
  assert.equal(asksForRole("src/backend/roles/onStart.ts", 'role.id === "superAdmin"'), false);
  assert.equal(asksForRole("src/x.test.ts", '"superAdmin"'), false);
});
