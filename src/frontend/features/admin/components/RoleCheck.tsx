// CU-19 RF-US-18 RF-US-20
import type { JSX } from "preact";
import { Check } from "@modules/ui-kit/client/ui/index";
import type { RoleChoice } from "@shared/roles/types";
import styles from "./UserRoles.module.css";

export interface RoleCheckProps {
  role: RoleChoice;
  isChecked: boolean;
  // RF-US-20: the own SuperAdministrador shows but stays: this says why.
  keptNote?: string | undefined;
  onChange: (isOn: boolean) => void;
}

// One role to give or take, with what it is; a kept one does not untick (the click is stopped before the box).
export const RoleCheck = ({ role, isChecked, keptNote, onChange }: RoleCheckProps): JSX.Element => (
  <span onClickCapture={(event) => keptNote && event.preventDefault()}>
    <Check
      isChecked={isChecked}
      class={`${styles.check} ${isChecked ? styles.isOn : ""} ${keptNote ? styles.isLocked : ""}`}
      onChange={onChange}
    >
      <span class={styles.texts}>
        <span class={styles.name}>{role.name}</span>
        {role.description && <span class={styles.desc}>{role.description}</span>}
        {keptNote && <span class={styles.kept}>{keptNote}</span>}
      </span>
    </Check>
  </span>
);
