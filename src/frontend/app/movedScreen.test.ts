// RF-US-22: an address saved from when Administración was one screen still takes to what the person may see of it.
import { afterEach, expect, it, vi } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { movedScreen } from "./movedScreen";

// The routes load the screens, which need a page.
vi.mock("./screens", () => ({ screens: [] }));

afterEach(() => (myPermissions.value = null));

it.each([
  [["users.manage"], "/users"],
  [["fixed.giveSuperAdmin"], "/users"],
  // CU-20 RF-AU-15: the copies and how long the activity is kept were there.
  [["backups.view"], "/backups"],
  [["audit.manage"], "/audit"],
  [["audit.manage", "fixed.giveAdmin"], "/users"],
  // Parámetros is still there: nothing to move.
  [["params.edit", "users.manage"], null],
  [["params.edit"], null],
  // Neither part: «No tenés permiso para ver esta pantalla.»
  [["roles.manage"], null],
  [[], null],
] as const)("RF-US-22: /admin with %j goes to %s", (permissions, path) => {
  myPermissions.value = new Set(permissions);
  expect(movedScreen("admin")).toBe(path);
});

it("RF-US-22: no other screen moves", () => {
  myPermissions.value = new Set(["users.manage"]);
  expect(movedScreen("reports")).toBeNull();
  expect(movedScreen("shop-hours")).toBeNull();
});
