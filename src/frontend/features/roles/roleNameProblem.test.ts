// CU-19 RF-US-16 RF-US-17: a role's name.
import { describe, expect, it } from "vitest";
import type { Role } from "@shared/roles/types";
import { roleNameProblem } from "./roleNameProblem";

const role = (id: string, name: string, fixed?: Role["fixed"]): Role => ({
  id,
  name,
  description: "",
  permissions: [],
  people: 0,
  version: 1,
  ...(fixed ? { fixed } : {}),
});
const roles = [role("admin", "Administrador", "admin"), role("mostrador", "Mostrador")];

describe("the name of a role", () => {
  it("RF-US-16: is required", () => {
    expect(roleNameProblem("  ", null, roles)).toBe("Escribí un nombre para el rol.");
  });

  it("RF-US-16: is not repeated, whatever the capitals", () => {
    expect(roleNameProblem(" MOSTRADOR ", null, roles)).toBe("Ya hay un rol «Mostrador»: elegí otro nombre.");
  });

  it("RF-US-17: is not a fixed role's", () => {
    expect(roleNameProblem("administrador", null, roles)).toBe(
      "Ese nombre es de un rol del sistema: elegí otro.",
    );
  });

  it("RF-US-16: a new name, or the role's own, is fine", () => {
    expect(roleNameProblem("Depósito", null, roles)).toBeNull();
    expect(roleNameProblem("mostrador", "mostrador", roles)).toBeNull();
  });
});
