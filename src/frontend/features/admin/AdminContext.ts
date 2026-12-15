import { createContext } from "preact";
import type { AccessActions } from "./accessActions";
import type { Admin } from "./createAdmin";
import type { ParamActions } from "./paramActions";

export type AdminStore = Admin & ParamActions & AccessActions;

// The parameters and the authorized accounts, for every piece of Administración (read it with useAdmin).
export const AdminContext = createContext<AdminStore | null>(null);
