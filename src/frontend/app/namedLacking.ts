// RF-US-28 RF-US-23: a notice without permission with the roles and the people the server named; until they arrive
// (or if they could not be asked), the notice as it was: no roles line, and «quien maneja el sistema».
import type { Granters } from "@shared/roles/types";
import type { Lacking } from "./frame/frameAlerts";

export const namedLacking = (lacking: Lacking, granters: Granters | null): Lacking => {
  if (!granters) return lacking;
  if (lacking.kind === "noRoles") return { ...lacking, people: granters.people };
  return { ...lacking, roles: granters.roles, people: granters.people };
};
