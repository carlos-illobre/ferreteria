// CU-19 RF-US-17 RF-US-20
import type { JSX } from "preact";
import { Icon } from "@lib/ui/index";
import type { Role } from "@shared/roles/types";
import { useRoles } from "../useRoles";
import { FixedRoleNote } from "./FixedRoleNote";
import styles from "./RoleEditor.module.css";

// The SuperAdministrador: what it lets do, to read; nothing to change.
export const SuperAdminView = ({ role }: { role: Role }): JSX.Element => {
  const all = useRoles().groups.flatMap((group) => group.permissions);
  const own = all.filter(({ id }) => role.permissions.includes(id));
  return (
    <>
      <FixedRoleNote role={role} />
      <p class={styles.about}>{role.desc}</p>
      <ul class={styles.own}>
        {own.map((permission) => (
          <li key={permission.id}>
            <Icon name="check" size="s" />
            <span>
              <b>{permission.name}</b>
              <span>{permission.desc}</span>
            </span>
          </li>
        ))}
      </ul>
      <p class={styles.advice}>
        Conviene que lo tengan al menos dos personas, por si una pierde el acceso a su cuenta.
      </p>
    </>
  );
};
