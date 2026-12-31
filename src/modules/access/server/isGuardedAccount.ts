// Whether an account is guarded (RF-US-20, ADR-0064), by what its roles store: it holds a fixed role, or its roles grant a guarded
// permission. Removing it asks for the rules' removeFixedAccount (canRemoveAccount); the host tells its screens.
import { hasAny } from "../shared/hasAny";
import type { AccessSetup } from "./accessSetup";
import { grantedPermissions, type RoleGrant } from "./grantedPermissions";

export const isGuardedAccount = (setup: AccessSetup, grants: readonly RoleGrant[]): boolean =>
  setup.fixedRoles.some(({ id }) => grants.some(({ role_id }) => role_id === id)) ||
  hasAny(setup.catalog.guarded, grantedPermissions(setup, grants));
