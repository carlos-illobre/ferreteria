// RF-US-32 (ADR-0064): what Roles offers to put in a role.
import { afterEach, describe, expect, it } from "vitest";
import { canGive } from "./canGive";
import { myPermissions } from "./myPermissions";

afterEach(() => (myPermissions.value = null));

describe("canGive", () => {
  it("RF-US-32: only what the session holds, all of it", () => {
    myPermissions.value = new Set(["sales.view", "roles.manage"]);
    expect(canGive(["sales.view"])).toBe(true);
    expect(canGive(["sales.view", "sales.void"])).toBe(false);
    expect(canGive([])).toBe(true);
  });

  it("RF-US-32 RF-RS-45: with «Dar roles» and «Darse roles», any other too; with one of them, no", () => {
    myPermissions.value = new Set(["roles.manage", "users.roles", "users.rolesSelf"]);
    expect(canGive(["payroll.review", "sell.charge"])).toBe(true);
    myPermissions.value = new Set(["roles.manage", "users.roles"]);
    expect(canGive(["payroll.review"])).toBe(false);
  });

  it("RF-US-24: while the permissions have not arrived, nothing is hidden", () => {
    expect(canGive(["sell.charge"])).toBe(true);
  });
});
