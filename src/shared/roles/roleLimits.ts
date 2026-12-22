// RF-US-26: how far roles go; at a limit the screen says so and does not let go on. The counts are securityLimits',
// which the server passes to the access module (app/access.ts); the name and the description are the module's.
import { roleDescriptionMax, roleNameMax } from "@modules/access/shared/roleSchemas";
import { securityLimits } from "@shared/security/securityLimits";

export const roleLimits = {
  roles: securityLimits.roles,
  perPerson: securityLimits.rolesPerPerson,
  name: roleNameMax,
  description: roleDescriptionMax,
} as const;
