// CU-19 RF-US-16 RF-US-17 RF-US-20 RF-US-22
import type { JSX } from "preact";
import { Icon } from "@lib/ui/index";
import type { Role } from "@shared/roles/types";
import { useRoles } from "../useRoles";
import { FixedRoleNote } from "./FixedRoleNote";
import styles from "./RoleEditor.module.css";

// A role to read: the SuperAdministrador, which nobody changes, or one the person may not change (canEditRole).
export const RoleView = ({ role }: { role: Role }): JSX.Element => {
  const own = useRoles().marks.all.filter(({ id }) => role.permissions.includes(id));
  return (
    <>
      {role.fixed && <FixedRoleNote role={role} />}
      {role.description && <p class={styles.about}>{role.description}</p>}
      {own.length ? (
        <ul class={styles.own}>
          {own.map((permission) => (
            <li key={permission.id}>
              <Icon name="check" size="s" />
              <span>
                <b>{permission.name}</b>
                <span>{permission.explanation}</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p class={styles.about}>Sin permisos: quien tenga este rol no puede hacer nada.</p>
      )}
      {role.fixed === "superAdmin" && (
        <p class={styles.advice}>
          Conviene que lo tengan al menos dos personas, por si una pierde el acceso a su cuenta.
        </p>
      )}
    </>
  );
};
