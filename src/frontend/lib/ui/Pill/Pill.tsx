import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Pill.module.css";

export interface PillProps {
  children: ComponentChildren;
  tone?: "neutral" | "success" | "urgent" | "error" | "brand" | "action";
  icon?: IconName;
}

export const Pill = ({ children, tone = "neutral", icon }: PillProps): JSX.Element => (
  <span class={`${styles.pill} ${styles[tone] ?? ""}`}>
    {icon && <Icon name={icon} size="s" />}
    {children}
  </span>
);
