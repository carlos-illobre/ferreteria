import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Setting.module.css";

export interface SettingProps {
  name: ComponentChildren;
  icon?: IconName | undefined;
  detail?: ComponentChildren;
  control?: ComponentChildren;
  class?: string | undefined;
}

// The row of a setting: its name (with its «?»), a short detail and the control on the right.
export const Setting = ({
  name,
  icon,
  detail,
  control,
  class: className = "",
}: SettingProps): JSX.Element => (
  <div class={`${styles.setting} ${className}`}>
    <span class={styles.name}>
      {icon && <Icon name={icon} class={styles.icon} />}
      {name}
    </span>
    {detail !== undefined && <span class={styles.detail}>{detail}</span>}
    {control && <span class={styles.control}>{control}</span>}
  </div>
);
