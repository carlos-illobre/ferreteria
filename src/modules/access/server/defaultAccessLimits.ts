// The limits of RF-US-26: at most 100 roles in the system and 50 per person. A host may pass others.
import type { AccessLimits } from "./accessSetup";

export const defaultAccessLimits: AccessLimits = { roles: 100, rolesPerUser: 50 };
