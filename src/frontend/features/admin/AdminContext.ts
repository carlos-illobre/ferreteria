// CU-02, RF-US-01: the store of Administración shared by its pieces.
import { createContext } from "preact";
import type { AccessActions } from "./accessActions";
import type { Admin } from "./createAdmin";
import type { UserAccessView } from "./createUserAccess";
import type { ExampleActions } from "./exampleActions";
import type { ParamActions } from "./paramActions";
import type { ShopHoursActions } from "./shopHoursActions";
import type { UserRoleActions } from "./userRoleActions";

export type AdminStore = Admin &
  ParamActions &
  ShopHoursActions &
  AccessActions &
  ExampleActions &
  UserRoleActions & { userAccess: UserAccessView };

// The parameters and the authorized accounts, for every piece of Administración (read it with useAdmin).
export const AdminContext = createContext<AdminStore | null>(null);
