// What a place says when it has nothing, or when something is done: its icon, title and text.
import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Empty.module.css";

export interface EmptyProps {
  icon: IconName;
  iconSize?: "l" | "xl";
  // What a tap on the badge does, with its name: a badge that looks like a button is one.
  action?: { label: string; onClick: () => void };
  // Without one, only the line under the badge.
  title?: string;
  children?: ComponentChildren;
  // The badge pops in once, or breathes while it waits.
  badgeMotion?: "pop" | "pulse";
  // Each part comes up 8 px when it appears (a message that replaces another).
  isEntering?: boolean;
  class?: string | undefined;
}

const Badge = ({ icon, iconSize = "l", badgeMotion, action }: EmptyProps): JSX.Element => {
  const look = `${styles.badge} ${badgeMotion ? styles[badgeMotion] : ""}`;
  const drawing = <Icon name={icon} size={iconSize} />;
  if (!action) return <div class={look}>{drawing}</div>;
  return (
    <button
      type="button"
      class={`${look} ${styles.isAction}`}
      aria-label={action.label}
      data-tip={action.label}
      onClick={action.onClick}
    >
      {drawing}
    </button>
  );
};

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
