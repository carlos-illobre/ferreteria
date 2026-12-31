// RF-US-18 RF-US-22: which roles of a person are offered to change.
import { afterEach, expect, it } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { getAdminData } from "./api";
import { changeableRoles } from "./changeableRoles";

const user = { email: "usuario2@ejemplo.com", lastSeen: "" };

afterEach(() => {
  myPermissions.value = null;
});

it("RF-US-18 RF-US-22: only the ones the one signed in may give; none without the roles", async () => {
  const roles = (await getAdminData()).roles ?? [];
  myPermissions.value = new Set(["users.roles"]);
  expect(changeableRoles(user, roles).map(({ id }) => id)).toEqual(["deposito", "encargado", "mostrador"]);
  myPermissions.value = new Set(["users.manage"]);
  expect(changeableRoles(user, roles)).toEqual([]);
  expect(changeableRoles(user, null)).toEqual([]);
});
