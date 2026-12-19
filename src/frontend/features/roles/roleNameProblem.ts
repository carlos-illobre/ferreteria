// CU-19 RF-US-16 RF-US-17: a role's name is required, is not repeated (whatever the capitals) and is not a fixed
// role's; what the screen says when it is.
import type { Role } from "@shared/roles/types";

const same = (one: string, other: string): boolean =>
  one.trim().toLocaleLowerCase("es") === other.trim().toLocaleLowerCase("es");

export const roleNameProblem = (name: string, id: string | null, roles: Role[]): string | null => {
  if (!name.trim()) return "Escribí un nombre para el rol.";
  const other = roles.find((role) => role.id !== id && same(role.name, name));
  if (!other) return null;
  return other.fixed
    ? "Ese nombre es de un rol del sistema: elegí otro."
    : `Ya hay un rol «${other.name}»: elegí otro nombre.`;
};
