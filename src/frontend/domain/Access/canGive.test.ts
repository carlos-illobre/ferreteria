// SRV-2 ADR-0047 §2 (nobody gives more than they have): what Roles and Administración offer to hand out.
import { afterEach, describe, expect, it } from "vitest";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { canGive } from "./canGive";
import { myPermissions } from "./myPermissions";

afterEach(() => (myPermissions.value = null));

describe("canGive", () => {
  it("ADR-0047 §2: only what the session holds, all of it", () => {
    myPermissions.value = new Set(["sales.view", "roles.manage"]);
    expect(canGive(["sales.view"])).toBe(true);
    expect(canGive(["sales.view", "sales.void"])).toBe(false);
    expect(canGive([])).toBe(true);
  });

  it("ADR-0047 §2: the SuperAdministrador (every exclusive permission) is not limited", () => {
    myPermissions.value = new Set(permissionCatalog.exclusive);
    expect(canGive(["params.edit", "sell.charge"])).toBe(true);
  });

  it("RF-RS-45: seeing the salaries is not passed on: only the SuperAdministrador gives it", () => {
    myPermissions.value = new Set(["roles.manage", "payroll.review"]);
    expect(canGive(["payroll.review"])).toBe(false);
    myPermissions.value = new Set(permissionCatalog.exclusive);
    expect(canGive(["payroll.review"])).toBe(true);
  });

  it("RF-US-24: while the permissions have not arrived, nothing is hidden", () => {
    expect(canGive(["sell.charge"])).toBe(true);
  });
});
