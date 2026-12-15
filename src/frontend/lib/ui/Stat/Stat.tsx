import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Stat.module.css";

export interface StatProps {
  label: ComponentChildren;
  // The number (a CountUp, an Amount…).
  children: ComponentChildren;
  icon?: IconName;
  tone?: "brand" | "error";
  // A line under the number (the change against the last period).
  note?: ComponentChildren;
  class?: string | undefined;
  // With it the card is a button (it opens the detail).
  onClick?: () => void;
}

const Parts = ({ label, children, icon, tone = "brand", note }: StatProps): JSX.Element => (
  <>
    {icon && (
      <span class={`${styles.icon} ${styles[tone]}`}>
        <Icon name={icon} />
      </span>
    )}
    <span>
      <span class={styles.label}>{label}</span>
      <br />
      <span class={styles.value}>{children}</span>
      {note !== undefined && <span class={styles.note}>{note}</span>}
    </span>
  </>
);

// A summary card where the number is the task (docs/ux/maqueta/kit/kit.css .stat).
export const Stat = (props: StatProps): JSX.Element => {
  const look = `${styles.stat} ${props.class ?? ""}`;
  if (!props.onClick)
    return (
      <div class={look}>
        <Parts {...props} />
      </div>
    );
  return (
    <button type="button" class={`${look} ${styles.isAction}`} onClick={props.onClick}>
      <Parts {...props} />
    </button>
  );
};
