// RF-US-17 RF-US-32: what may be added to a role, and why not.
import { afterEach, expect, it } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import type { PermissionDeclaration } from "@modules/access/shared/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { addingLock } from "./addingLock";

afterEach(() => (myPermissions.value = null));

const declared = (id: string): PermissionDeclaration =>
  permissionCatalog.permissions.find((one) => one.id === id) as PermissionDeclaration;
const administrator = ["roles.manage", "users.roles", "users.rolesSelf", "users.manage"];

it("RF-US-17: only a SuperAdministrador adds the ones to manage people and roles, also having them", () => {
  myPermissions.value = new Set(administrator);
  for (const id of administrator)
    expect(addingLock(declared(id))).toBe(
      "Decide quién administra: solo un SuperAdministrador puede sumarlo",
    );
  expect(addingLock(declared("payroll.issue"))).toBeNull();
  myPermissions.value = new Set([...administrator, "fixed.editAdmin"]);
  for (const id of administrator) expect(addingLock(declared(id))).toBeNull();
});

it("RF-US-32: with «Roles» alone, only what one holds", () => {
  myPermissions.value = new Set(["roles.manage", "sell.charge"]);
  expect(addingLock(declared("sell.charge"))).toBeNull();
  expect(addingLock(declared("sales.view"))).toBe(
    "No lo tenés: para sumarlo hacen falta «Dar roles» y «Darse roles»",
  );
});
