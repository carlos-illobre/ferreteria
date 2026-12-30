// CU-02 RF-CF-02 RF-CF-03 RF-CF-04 RF-US-01, CU-19 RF-US-18 RF-GE-13
import type { ComponentChildren, JSX } from "preact";
import { useUnsaved } from "@lib/router/useUnsaved";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { accessActions } from "./accessActions";
import { AdminContext, type AdminStore } from "./AdminContext";
import { getAdminData } from "./api";
import { AdminDesktop } from "./components/AdminDesktop";
import { AdminPhone } from "./components/AdminPhone";
import { createAdmin } from "./createAdmin";
import { hasUnsavedParams } from "./hasUnsavedParams";
import { paramActions } from "./paramActions";
import { shopHoursActions } from "./shopHoursActions";
import { userRoleActions } from "./userRoleActions";

const loadAdmin = async (): Promise<AdminStore> => {
  const admin = createAdmin(await getAdminData());
  return {
    ...admin,
    ...paramActions(admin),
    ...shopHoursActions(admin),
    ...accessActions(admin),
    ...userRoleActions(admin),
  };
};

// Administración: every number the app works with, for everyone, and who may sign in. The parts of other
// features (the copies, CU-20) come from the app (ADR-0008: a feature never imports another).
export const AdminScreen = ({ backups }: { backups?: ComponentChildren }): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const store = useLoaded(loadAdmin);
  useUnsaved(() => Boolean(store && hasUnsavedParams(store)));
  if (!store) return null;
  return (
    <AdminContext.Provider value={store}>
      {isPhone ? <AdminPhone backups={backups} /> : <AdminDesktop backups={backups} />}
    </AdminContext.Provider>
  );
};
