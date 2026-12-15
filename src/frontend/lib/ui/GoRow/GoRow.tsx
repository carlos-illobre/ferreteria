import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./GoRow.module.css";

export interface GoRowProps {
  icon: IconName;
  children: ComponentChildren;
  // A quieter line under it.
  detail?: ComponentChildren;
  class?: string | undefined;
  onClick: () => void;
}

// The row that leads to another screen or item (docs/ux/maqueta/kit/kit.css .go-row).
export const GoRow = ({
  icon,
  children,
  detail,
  class: className = "",
  onClick,
}: GoRowProps): JSX.Element => (
  <button type="button" class={`${styles.row} ${className}`} onClick={onClick}>
    <Icon name={icon} class={styles.icon} />
    <span class={styles.text}>
      {children}
      {detail !== undefined && <small>{detail}</small>}
    </span>
    <Icon name="chevron-right" class={styles.icon} />
  </button>
);
