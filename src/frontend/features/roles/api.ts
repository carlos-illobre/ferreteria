// CU-19 RF-US-16 RF-US-25 RF-US-27 RF-US-28: Roles against the backend (ADR-0028); mocks/api.ts has the same exports. A save
// or a delete over a role someone else changed meanwhile (409 role_changed) or deleted (404 role_not_found) ends in
// the role as it is now, read again.
import { HttpError } from "@lib/http/HttpError";
import { http } from "@lib/http/http";
import type {
  GrantAsk,
  Granters,
  Role,
  RoleEdit,
  RoleSaved,
  RolesData,
  UserRole,
  UserRoles,
} from "@shared/roles/types";

export const getRolesData = (): Promise<RolesData> => http.get("/api/roles/roles");

const isChangedMeanwhile = (error: unknown): boolean =>
  error instanceof HttpError && (error.code === "role_changed" || error.code === "role_not_found");

// RF-US-27: the role as it is now, or null if it is gone; any other failure is the screen's to say.
const asItIsNow = async (id: string | null, error: unknown): Promise<RoleSaved> => {
  if (!isChangedMeanwhile(error)) throw error;
  const { roles } = await getRolesData();
  return { isChanged: true, role: roles.find((role) => role.id === id) ?? null };
};

export const saveRole = async (edit: RoleEdit, key: string): Promise<RoleSaved> => {
  try {
    const { role } = await http.post<{ role: Role }>("/api/roles/save", edit, key);
    return { isChanged: false, role };
  } catch (error) {
    return asItIsNow(edit.id, error);
  }
};

// RF-US-25: whoever had it loses it: the ones the window named (holders, their emails; null, it only said how many), or the server
// refuses: somebody else has it now.
export const deleteRole = async (
  { role, holders }: { role: Role; holders: string[] | null },
  key: string,
): Promise<RoleSaved> => {
  try {
    await http.post(
      "/api/roles/delete",
      { id: role.id, version: role.version, people: role.people, holders },
      key,
    );
    return { isChanged: false, role };
  } catch (error) {
    return asItIsNow(role.id, error);
  }
};

// RF-US-36: one role of one person, by the same way as in Administración; it answers their roles as they are now.
export const giveRole = (change: UserRole, key: string): Promise<UserRoles> =>
  http.post("/api/admin/giveRole", change, key);
export const takeRole = (change: UserRole, key: string): Promise<UserRoles> =>
  http.post("/api/admin/takeRole", change, key);

// RF-US-28 RF-US-23: who can give the one asking a missing permission (without one, a role at all), by name.
export const getGranters = ({ permission }: GrantAsk): Promise<Granters> =>
  http.get(permission ? `/api/roles/grant?permission=${encodeURIComponent(permission)}` : "/api/roles/grant");
