// CU-19: the store of Roles shared by its pieces (read it with useRoles).
import { createContext } from "preact";
import type { Roles } from "./createRoles";
import type { RoleActions } from "./roleActions";

export type RolesStore = Roles & RoleActions;

export const RolesContext = createContext<RolesStore | null>(null);
