// RF-US-20: only one's own SuperAdministrador stays, and it says why.
import { expect, it } from "vitest";
import type { AuthorizedUser } from "@shared/admin/types";
import type { RoleChoice } from "@shared/roles/types";
import { keptRoleNote } from "./keptRoleNote";

const superAdmin: RoleChoice = {
  id: "superAdmin",
  name: "S",
  description: "",
  permissions: [],
  fixed: "superAdmin",
};
const admin: RoleChoice = { ...superAdmin, id: "admin", fixed: "admin" };
const you: AuthorizedUser = {
  email: "usuario1@ejemplo.com",
  lastSeen: "Hoy",
  isYou: true,
  roles: ["superAdmin", "admin"],
};

it("RF-US-20: nobody takes their own SuperAdministrador; somebody else's, and one's other roles, may be taken", () => {
  expect(keptRoleNote(you, superAdmin)).toMatch(/^No podés quitarte este rol/);
  expect(keptRoleNote(you, admin)).toBeUndefined();
  expect(keptRoleNote({ ...you, isYou: false }, superAdmin)).toBeUndefined();
  expect(keptRoleNote({ email: you.email, lastSeen: "Hoy", isYou: true }, superAdmin)).toBeUndefined();
});
