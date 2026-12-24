// RF-AU-08 RF-AU-19 (S4 UI-18): «Por qué» says only what is true. What anyone who is in may do has no permission nor
// role to name: the entry lists no reason, and the screen says «Lo puede hacer cualquiera que entra»; next to a real
// permission, it adds nothing.
import { describe, expect, it } from "vitest";
import { activityReasons } from "./activityWhy";

const anyone = {
  permission: "signedIn",
  name: "Lo puede hacer cualquiera que entra",
  grantedBy: [],
  confirmation: null,
};
const roles = {
  permission: "roles.manage",
  name: "Roles",
  grantedBy: [{ roleId: "admin", roleName: "Administrador" }],
  confirmation: null,
};

describe("activityReasons", () => {
  it("S4 UI-18: «cualquiera que entra» is no permission given by a role: it is left out", () => {
    expect(activityReasons([anyone])).toEqual([]);
    expect(activityReasons([anyone, roles])).toEqual([{ permission: "Roles", roles: ["Administrador"] }]);
  });
});
