// CU-02, RF-US-01: every piece of Administración reads the same store.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { AdminContext, type AdminStore } from "./AdminContext";

export const useAdmin = (): AdminStore => useStore(AdminContext);
