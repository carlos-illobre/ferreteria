// CU-02, RF-US-01: what each tab of Administración of this area loads: the parts the server sends this person
// (ADR-0047 §3), with every action. Each tab has its own copy, so it saves and discards only what was typed in it.
import { accessActions } from "./accessActions";
import type { AdminStore } from "./AdminContext";
import { getAdminData } from "./api";
import { createAdmin } from "./createAdmin";
import { createUserAccess } from "./createUserAccess";
import { exampleActions } from "./exampleActions";
import { paramActions } from "./paramActions";
import { shopHoursActions } from "./shopHoursActions";
import { userRoleActions } from "./userRoleActions";

export const loadAdmin = async (): Promise<AdminStore> => {
  const admin = createAdmin(await getAdminData());
  return {
    ...admin,
    ...paramActions(admin),
    ...shopHoursActions(admin),
    ...accessActions(admin),
    ...exampleActions(admin),
    ...userRoleActions(admin),
    userAccess: createUserAccess(admin),
  };
};
