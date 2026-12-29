// Avisos por permiso (ADR-0047 §9): each kind asks for a permission of the catalogue; the owner's roles notice
// (RF-US-21) is for the SuperAdministradores only and says it in plain words, without the email.
import { describe, expect, it } from "vitest";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { noticeKinds } from "./noticeKinds";

describe("noticeKinds", () => {
  it("ADR-0047 §9: every kind asks for a permission of the catalogue", () => {
    const ids = Object.values(noticeKinds).map(({ permission }) => permission);
    expect(ids.filter((id) => !permissionCatalog.closure.has(id))).toEqual([]);
  });

  it("RF-US-21: the owner's roles notice asks for an exclusive permission: only the SuperAdministrador holds one", () => {
    expect(permissionCatalog.exclusive.has(noticeKinds.ownerRoles.permission)).toBe(true);
  });

  it.each([
    [
      { roles: "SuperAdministrador y Administrador", hasSignedIn: false },
      "Al arrancar, el sistema le dio SuperAdministrador y Administrador a la cuenta que se eligió al instalar Ferrebress, que todavía no entró nunca. Si no lo esperabas, revisá esta lista.",
    ],
    [
      { roles: "SuperAdministrador", hasSignedIn: true },
      "Al arrancar, el sistema le dio SuperAdministrador a la cuenta que se eligió al instalar Ferrebress. Si no lo esperabas, revisá esta lista.",
    ],
  ])("RF-US-21: %j says «%s»", (params, text) => {
    expect(noticeKinds.ownerRoles.text(params)).toBe(text);
  });
});
