import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Pill.module.css";

export interface PillProps {
  children: ComponentChildren;
  tone?: "neutral" | "success" | "urgent" | "error" | "brand" | "action" | "outline";
  icon?: IconName;
  class?: string | undefined;
}

export const Pill = ({ children, tone = "neutral", icon, class: className = "" }: PillProps): JSX.Element => (
  <span class={`${styles.pill} ${styles[tone] ?? ""} ${className}`}>
    {icon && <Icon name={icon} size="s" />}
    {children}
  </span>
);
