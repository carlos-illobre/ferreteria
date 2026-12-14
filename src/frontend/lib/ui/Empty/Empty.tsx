import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Empty.module.css";

export interface EmptyProps {
  icon: IconName;
  // Without one, only the line under the badge.
  title?: string;
  children?: ComponentChildren;
}

export const Empty = ({ icon, title, children }: EmptyProps): JSX.Element => (
  <div class={styles.empty}>
    <div class={styles.badge}>
      <Icon name={icon} size="l" />
    </div>
    {title && <h2 class={styles.title}>{title}</h2>}
    {children}
  </div>
);
