// CU-19 RF-US-18
import type { JSX } from "preact";
import { Pill } from "@modules/ui-kit/client/ui/index";
import type { AuthorizedUser } from "@shared/admin/types";
import type { RoleChoice } from "@shared/roles/types";
import styles from "./UserRoles.module.css";

export interface UserRolesProps {
  user: AuthorizedUser;
  roles: RoleChoice[];
}

// A person's roles under their address: the fixed ones first, marked; none says so.
export const UserRoles = ({ user, roles }: UserRolesProps): JSX.Element | null => {
  if (!user.roles) return null;
  const own = roles.filter(({ id }) => user.roles?.includes(id));
  return (
    <span class={styles.roles}>
      {own.length ? (
        own.map((role) => (
          <Pill key={role.id} size="sm" tone={role.fixed ? "brand" : "outline"}>
            {role.name}
          </Pill>
        ))
      ) : (
        <span class={styles.none}>Sin roles: no puede hacer nada todavía</span>
      )}
    </span>
  );
};
