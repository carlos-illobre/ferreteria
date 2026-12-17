// CU-02 RF-CF-02..04, CU-01 RF-US-01 RF-US-11: Administración against the backend (ADR-0028); mocks/api.ts has the
// same exports.
import { http } from "@lib/http/http";
import type { AdminData, AuthorizedUser, ParamValues } from "@shared/admin/types";

export const getAdminData = (): Promise<AdminData> => http.get("/api/admin/admin");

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
