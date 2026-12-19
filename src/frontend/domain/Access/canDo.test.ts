// RF-US-22 RF-US-24: what the screens may draw, from the session's permissions.
import { afterEach, describe, expect, it } from "vitest";
import { canDo } from "./canDo";
import { myPermissions } from "./myPermissions";

afterEach(() => (myPermissions.value = null));

describe("canDo", () => {
  it("RF-US-22: con los permisos de la sesión, solo lo que tiene", () => {
    myPermissions.value = new Set(["sales.view"]);
    expect(canDo("sales.view")).toBe(true);
    expect(canDo("sales.void")).toBe(false);
    expect(canDo("sales.void", "sales.view")).toBe(true);
  });

  it("RF-US-22: lo que puede cualquiera no pide ningún permiso, tampoco a una cuenta sin roles", () => {
    myPermissions.value = new Set();
    expect(canDo()).toBe(true);
    expect(canDo("sell.charge")).toBe(false);
  });

  it("RF-US-24: mientras no llegaron los permisos no esconde nada", () => {
    expect(canDo("sell.charge")).toBe(true);
  });
});
