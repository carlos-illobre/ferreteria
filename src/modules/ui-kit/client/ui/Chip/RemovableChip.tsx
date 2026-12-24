// A chosen value that can be taken out with its cross (one that must stay has none).
import type { ComponentChildren, JSX } from "preact";
import { Icon } from "../Icon/Icon";
import styles from "./Chip.module.css";

export interface RemovableChipProps {
  children: ComponentChildren;
  // Read by screen readers on the cross («Sacar …»).
  removeLabel: string;
  class?: string | undefined;
  // Without it the value stays: no cross.
  onRemove?: (() => void) | undefined;
}

export const RemovableChip = ({
  children,
  removeLabel,
  class: className = "",
  onRemove,
}: RemovableChipProps): JSX.Element => (
  <span class={`${styles.chip} ${onRemove ? styles.removable : ""} ${className}`} data-selected>
    {children}
    {onRemove && (
      <button type="button" class={styles.remove} aria-label={removeLabel} onClick={onRemove}>
        <Icon name="x" size="s" />
      </button>
    )}
  </span>
);
