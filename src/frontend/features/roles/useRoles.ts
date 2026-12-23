// CU-19: every piece of Roles reads the same store.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { RolesContext, type RolesStore } from "./RolesContext";

export const useRoles = (): RolesStore => useStore(RolesContext);
