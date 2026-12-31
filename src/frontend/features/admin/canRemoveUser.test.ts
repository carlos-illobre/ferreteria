// RF-US-01 RF-US-20 RF-US-22 (ADR-0047 §2, §5): whose access the one signed in may take away; the others' button is
// not drawn in Administración.
import { afterEach, describe, expect, it } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import type { AuthorizedUser } from "@shared/admin/types";
import { canRemoveUser } from "./canRemoveUser";

afterEach(() => (myPermissions.value = null));

const counter: AuthorizedUser = {
  email: "usuario2@ejemplo.com",
  lastSeen: "Ayer, 19:40",
  roles: ["mostrador"],
};
const admin: AuthorizedUser = {
  email: "usuario3@ejemplo.com",
  lastSeen: "Hoy, 08:55",
  roles: ["admin"],
  isGuarded: true,
};
// Manages people by a role of the business: the server marks the account.
const manager: AuthorizedUser = { ...counter, roles: ["cuentas"], isGuarded: true };
const superAdmin: AuthorizedUser = {
  email: "usuario4@ejemplo.com",
  lastSeen: "Hoy, 08:55",
  roles: ["superAdmin"],
  isGuarded: true,
};

describe("whose access one may take away", () => {
  it("RF-US-01: «Autorizar correos» takes away the accounts without a fixed role", () => {
    myPermissions.value = new Set(["users.manage"]);
    expect(canRemoveUser(counter)).toBe(true);
    expect(canRemoveUser({ email: "nuevo@ejemplo.com", lastSeen: "Nunca entró" })).toBe(true);
    expect(canRemoveUser(admin)).toBe(false);
    expect(canRemoveUser(superAdmin)).toBe(false);
    expect(canRemoveUser(manager)).toBe(false);
  });

  it("RF-US-20: an account with a fixed role asks for «Quitar cuentas con rol fijo»", () => {
    myPermissions.value = new Set(["fixed.removeAccount"]);
    expect(canRemoveUser(admin)).toBe(true);
    expect(canRemoveUser(superAdmin)).toBe(true);
    expect(canRemoveUser(manager)).toBe(true);
    expect(canRemoveUser(counter)).toBe(false);
  });
});
