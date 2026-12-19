// CU-19 RF-US-15 RF-US-16
import type { JSX } from "preact";
import { Check } from "@lib/ui/index";
import type { PermissionDeclaration } from "@modules/access/shared/types";
import styles from "./PermissionChecks.module.css";

export interface PermissionCheckProps {
  permission: PermissionDeclaration;
  isChecked: boolean;
  // The marked permissions that need this one: it stays marked while they are (RF-US-16).
  neededBy: PermissionDeclaration[];
  onChange: (isOn: boolean) => void;
}

const names = (needing: PermissionDeclaration[]): string => {
  const quoted = needing.map(({ name }) => `«${name}»`);
  return quoted.length > 1 ? `${quoted.slice(0, -1).join(", ")} y ${quoted.at(-1) ?? ""}` : (quoted[0] ?? "");
};

// One permission with its line; one that another needs says which, and stays marked.
export const PermissionCheck = ({
  permission,
  isChecked,
  neededBy,
  onChange,
}: PermissionCheckProps): JSX.Element => {
  const isLocked = neededBy.length > 0;
  // A needed one does not untick: the click is stopped before the box.
  return (
    <span class={styles.row} onClickCapture={(event) => isLocked && event.preventDefault()}>
      <Check
        isChecked={isChecked}
        class={`${styles.perm} ${isLocked ? styles.isLocked : ""} ${isChecked ? styles.isOn : ""}`}
        onChange={onChange}
      >
        <span class={styles.texts}>
          <span class={styles.name}>{permission.name}</span>
          <span class={styles.desc}>{permission.explanation}</span>
          {isLocked && (
            <span
              class={styles.needed}
            >{`${neededBy.length > 1 ? "Lo necesitan" : "Lo necesita"} ${names(neededBy)}`}</span>
          )}
        </span>
      </Check>
    </span>
  );
};
