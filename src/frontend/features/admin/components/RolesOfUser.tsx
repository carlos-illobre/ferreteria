// CU-19 RF-US-18 RF-US-22 RF-US-27: changing one person's roles, from their row and from what they can do.
import type { JSX } from "preact";
import type { AuthorizedUser } from "@shared/admin/types";
import { changeableRoles } from "../changeableRoles";
import { useAdmin } from "../useAdmin";
import { UserRolesSheet } from "./UserRolesSheet";

export interface RolesOfUserProps {
  user: AuthorizedUser;
  onClose: () => void;
}

// The person's roles change on screen and are saved one by one (RF-US-27).
export const RolesOfUser = ({ user, onClose }: RolesOfUserProps): JSX.Element => {
  const admin = useAdmin();
  const save = (roles: string[]): void => {
    admin.saveUserRoles(user.email, roles);
    onClose();
  };
  return (
    <UserRolesSheet user={user} roles={changeableRoles(user, admin.roles)} onClose={onClose} onSave={save} />
  );
};
