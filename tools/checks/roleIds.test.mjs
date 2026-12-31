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
    'names.includes("Administrador", role)',
    'user.roles.some((id) => id === "admin")',
    'user.roles.find((id) => id === "admin")',
    'if (role.id == "admin") return;',
    'if ("admin" === role.id) return;',
    '["admin"].includes(role.id)',
    'switch (role.id) {\n  case "admin":\n    return true;\n}',
    'const boss = "admin";\nif (role.id === boss) return;',
    'const { id } = role;\nif (id === "admin") return;',
    'user.roles.indexOf("admin") >= 0',
    'new Set(user.roles).has("admin")',
    '.where("user_role.role_id", "=", "admin")',
    '.where("role_id", "in", ["admin"])',
    '.where("role.name", "=", "Encargado")',
    "if (isFixedRole(role.id)) return;",
    'role.name.startsWith("Admin")',
    'role.name === "Encargado"',
    "if (role.isFixed) return;",
    "if (role.fixed) return;",
    'import { protectedRoles } from "@shared/roles/protectedRoles";',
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
