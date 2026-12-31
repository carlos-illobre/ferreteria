// CU-19 RF-US-15 RF-US-38
import type { JSX } from "preact";
import type { PermissionDeclaration } from "@modules/access/shared/types";
import { Icon } from "@modules/ui-kit/client/ui/index";
import styles from "./PermissionRows.module.css";

export interface PermissionRowsProps {
  permissions: readonly PermissionDeclaration[];
  // Under what it lets do: who gives it, or that it is lacking.
  noteOf?: ((permission: PermissionDeclaration) => string) | undefined;
  // What somebody does not have.
  isLacking?: boolean | undefined;
}

// Permissions to read, each with its name and what it lets do: a role's (Roles) or a person's («Qué puede hacer»).
export const PermissionRows = ({ permissions, noteOf, isLacking }: PermissionRowsProps): JSX.Element => (
  <ul class={`${styles.rows} ${isLacking ? styles.isLacking : ""}`}>
    {permissions.map((permission) => (
      <li key={permission.id}>
        <Icon name={isLacking ? "ban" : "check"} size="s" />
        <span>
          <b>{permission.name}</b>
          <span>{permission.explanation}</span>
          {noteOf && <span class={styles.note}>{noteOf(permission)}</span>}
        </span>
      </li>
    ))}
  </ul>
);
