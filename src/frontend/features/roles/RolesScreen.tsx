// CU-19 RF-US-15 RF-US-16 RF-US-17 RF-US-25 RF-US-26 RF-US-27 RF-US-36 RF-GE-13
import type { JSX } from "preact";
import { useLocation } from "preact-iso";
import { useUnsaved } from "@lib/router/useUnsaved";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { getRolesData } from "./api";
import { DeleteRoleDialog } from "./components/DeleteRoleDialog";
import { GiveRoleSheet } from "./components/GiveRoleSheet";
import { RolesDesktop } from "./components/RolesDesktop";
import { RolesPhone } from "./components/RolesPhone";
import { TakeRoleDialog } from "./components/TakeRoleDialog";
import { createRoles } from "./createRoles";
import { roleActions } from "./roleActions";
import { RolesContext, type RolesStore } from "./RolesContext";

// Opened from what a person can do (?role=…, RF-US-38), that role.
const loadRoles = async (wanted: string | undefined): Promise<RolesStore> => {
  const roles = createRoles(await getRolesData(), wanted);
  return { ...roles, ...roleActions(roles) };
};

// Roles (P-20): each role with what it lets do; the two of the system first.
export const RolesScreen = (): JSX.Element | null => {
  const isPhone = useViewport().isPhone.value;
  const wanted = useLocation().query["role"];
  const store = useLoaded(() => loadRoles(wanted));
  useUnsaved(() => Boolean(store?.isDirty.value));
  if (!store) return null;
  return (
    <RolesContext.Provider value={store}>
      {isPhone ? <RolesPhone /> : <RolesDesktop />}
      <DeleteRoleDialog />
      <GiveRoleSheet />
      <TakeRoleDialog />
    </RolesContext.Provider>
  );
};
