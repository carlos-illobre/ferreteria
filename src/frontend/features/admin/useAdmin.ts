import { useContext } from "preact/hooks";
import { AdminContext, type AdminStore } from "./AdminContext";

export const useAdmin = (): AdminStore => useContext(AdminContext) as AdminStore;
