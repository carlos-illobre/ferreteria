// CU-19 RF-US-16 RF-US-17 RF-US-20 RF-US-22 (ADR-0047 §2: a role an Administrador has)
import type { JSX } from "preact";
import { Icon, Notice } from "@modules/ui-kit/client/ui/index";
import type { Role } from "@shared/roles/types";
import { useRoles } from "../useRoles";
import { FixedRoleNote } from "./FixedRoleNote";
import { RoleHolders } from "./RoleHolders";
import styles from "./RoleEditor.module.css";

// ADR-0047 §2: a common role someone with Administrador has (the server never marks a fixed one).
const AdminHolderNote = (): JSX.Element => (
  <Notice tone="info" icon="badge-check" isInline>
    Lo tiene alguien que es Administrador: solo un SuperAdministrador puede cambiarlo o borrarlo.
  </Notice>
);

// What the role lets do, each with its line; none says so.
const OwnPermissions = ({ role }: { role: Role }): JSX.Element => {
  const own = useRoles().marks.all.filter(({ id }) => role.permissions.includes(id));
  return own.length ? (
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
  );
};

// A role to read: the SuperAdministrador, which nobody changes, or one the person may not change (canEditRole).
export const RoleView = ({ role }: { role: Role }): JSX.Element => {
  return (
    <>
      {role.fixed && <FixedRoleNote role={role} />}
      {role.isHeldByAdmin && <AdminHolderNote />}
      {role.description && <p class={styles.about}>{role.description}</p>}
      <RoleHolders role={role} />
      <OwnPermissions role={role} />
      {role.fixed === "superAdmin" && (
        <p class={styles.advice}>
          Conviene que lo tengan al menos dos personas, por si una pierde el acceso a su cuenta.
        </p>
      )}
    </>
  );
};
