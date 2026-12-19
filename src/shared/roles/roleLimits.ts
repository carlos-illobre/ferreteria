// RF-US-26: how far roles go; at a limit the screen says so and does not let go on. The name and the description
// are the access module's; the server holds the same counts (a test of backend/roles checks it).
import { roleDescriptionMax, roleNameMax } from "@modules/access/shared/roleSchemas";

export const roleLimits = {
  roles: 100,
  perPerson: 50,
  name: roleNameMax,
  description: roleDescriptionMax,
} as const;
