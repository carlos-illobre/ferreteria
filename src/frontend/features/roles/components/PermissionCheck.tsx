// CU-19 RF-US-15 RF-US-16 (ADR-0047 §2: nobody gives more than they have)
import type { JSX } from "preact";
import { Check } from "@modules/ui-kit/client/ui/index";
import type { PermissionDeclaration } from "@modules/access/shared/types";
import styles from "./PermissionChecks.module.css";

export interface PermissionCheckProps {
  permission: PermissionDeclaration;
  isChecked: boolean;
  // The marked permissions that need this one: it stays marked while they are (RF-US-16).
  neededBy: PermissionDeclaration[];
  // The one signed in does not hold it and the role does not have it yet: it cannot be marked (canGive).
  isOutOfReach: boolean;
  onChange: (isOn: boolean) => void;
}

const names = (needing: PermissionDeclaration[]): string => {
  const quoted = needing.map(({ name }) => `«${name}»`);
  return quoted.length > 1 ? `${quoted.slice(0, -1).join(", ")} y ${quoted.at(-1) ?? ""}` : (quoted[0] ?? "");
};

const outOfReachNote = ({ isReserved }: PermissionDeclaration): string =>
  isReserved ? "Solo lo puede dar el SuperAdministrador" : "No lo tenés, así que no podés darlo";

const lockNoteOf = ({ permission, neededBy, isOutOfReach }: PermissionCheckProps): string | null => {
  if (isOutOfReach) return outOfReachNote(permission);
  if (!neededBy.length) return null;
  return `${neededBy.length > 1 ? "Lo necesitan" : "Lo necesita"} ${names(neededBy)}`;
};

// One permission with its line; one that another needs says which, and stays marked; one out of reach says why,
// and stays unmarked.
export const PermissionCheck = (props: PermissionCheckProps): JSX.Element => {
  const { permission, isChecked, onChange } = props;
  const lockNote = lockNoteOf(props);
  const isLocked = lockNote !== null;
  // A locked one does not change: the click is stopped before the box.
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
          {isLocked && <span class={styles.needed}>{lockNote}</span>}
        </span>
      </Check>
    </span>
  );
};
