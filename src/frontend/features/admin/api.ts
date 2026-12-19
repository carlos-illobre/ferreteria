// CU-02 RF-CF-02..04, CU-01 RF-US-01 RF-US-11, CU-19 RF-US-18: Administración against the backend (ADR-0028); mocks/api.ts has the
// same exports.
import { http } from "@lib/http/http";
import type { AdminParts, AuthorizedUser, ParamValues } from "@shared/admin/types";
import type { UserRoles } from "@shared/roles/types";

// ADR-0047 §3: only the parts the person may see.
export const getAdminData = (): Promise<AdminParts> => http.get("/api/admin/admin");

// RF-CF-02: the changed values, applied to every user; it answers every value in use.
export const saveParams = (values: Partial<ParamValues>): Promise<ParamValues> =>
  http.post("/api/admin/params", { values });

// RF-US-01: anyone authorizes or removes an account (never their own, RF-US-11); it answers who may sign in.
export const addUser = (email: string): Promise<AuthorizedUser[]> =>
  http.post("/api/admin/addUser", { email });

export const removeUser = (email: string): Promise<AuthorizedUser[]> =>
  http.post("/api/admin/removeUser", { email });

// RF-RE-03: a category of fixed costs added at its place, or taken out; it answers the categories.
export const addCategory = (name: string, position: number): Promise<string[]> =>
  http.post("/api/admin/addCategory", { name, position });

export const removeCategory = (name: string): Promise<string[]> =>
  http.post("/api/admin/removeCategory", { name });

// CU-19 RF-US-18 RF-US-27: one role of one person at a time, so two people changing them never undo each other;
// each answers the person's roles.
export const giveRole = (email: string, roleId: string): Promise<UserRoles> =>
  http.post("/api/admin/giveRole", { email, roleId });

export const takeRole = (email: string, roleId: string): Promise<UserRoles> =>
  http.post("/api/admin/takeRole", { email, roleId });
