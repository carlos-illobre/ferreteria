import { useStore } from "@lib/store/useStore";
import { AdminContext, type AdminStore } from "./AdminContext";

export const useAdmin = (): AdminStore => useStore(AdminContext);
