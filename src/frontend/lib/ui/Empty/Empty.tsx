import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Empty.module.css";

// Also replaces receive DoneView (badgeMotion "pop", class with flex: 1) and login SheetMessage
// (badgeMotion "pulse", iconSize "xl", isEntering).
export interface EmptyProps {
  icon: IconName;
  iconSize?: "l" | "xl";
  // Without one, only the line under the badge.
  title?: string;
  children?: ComponentChildren;
  // The badge pops in once, or breathes while it waits.
  badgeMotion?: "pop" | "pulse";
  // Each part comes up 8 px when it appears (a message that replaces another).
  isEntering?: boolean;
  class?: string | undefined;
}

const Badge = ({ icon, iconSize = "l", badgeMotion }: EmptyProps): JSX.Element => (
  <div class={`${styles.badge} ${badgeMotion ? styles[badgeMotion] : ""}`}>
    <Icon name={icon} size={iconSize} />
  </div>
);

export const Empty = (props: EmptyProps): JSX.Element => {
  const { title, children, class: className = "" } = props;
  return (
    <div class={`${styles.empty} ${props.isEntering ? styles.isEntering : ""} ${className}`}>
      <Badge {...props} />
      {title && <h2 class={styles.title}>{title}</h2>}
      {children}
    </div>
  );
};
