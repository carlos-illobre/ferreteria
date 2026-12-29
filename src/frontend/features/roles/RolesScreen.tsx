// CU-19 RF-US-15 RF-US-16 RF-US-17 RF-US-25 RF-US-26 RF-US-27 RF-GE-13
import type { JSX } from "preact";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { getRolesData } from "./api";
import { DeleteRoleDialog } from "./components/DeleteRoleDialog";
import { LeaveRoleDialog } from "./components/LeaveRoleDialog";
import { RolesDesktop } from "./components/RolesDesktop";
import { RolesPhone } from "./components/RolesPhone";
import { createRoles } from "./createRoles";
import { roleActions } from "./roleActions";
import { RolesContext, type RolesStore } from "./RolesContext";

const loadRoles = async (): Promise<RolesStore> => {
  const roles = createRoles(await getRolesData());
  return { ...roles, ...roleActions(roles) };
};

// Roles (P-20): each role with what it lets do; the two of the system first.
export const RolesScreen = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const store = useLoaded(loadRoles);
  if (!store) return null;
  return (
    <RolesContext.Provider value={store}>
      {isPhone ? <RolesPhone /> : <RolesDesktop />}
      <DeleteRoleDialog />
      <LeaveRoleDialog />
    </RolesContext.Provider>
  );
};
