// A short label with its tone and icon.
import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Pill.module.css";

export interface PillProps {
  children: ComponentChildren;
  tone?: "neutral" | "success" | "urgent" | "error" | "brand" | "action" | "outline";
  size?: "sm" | "md" | "lg";
  icon?: IconName;
  class?: string | undefined;
}

// Default md (24 px).
const sized = (size: PillProps["size"]): string => (size ? (styles[size] ?? "") : "");

export const Pill = ({
  children,
  tone = "neutral",
  size,
  icon,
  class: className = "",
}: PillProps): JSX.Element => (
  <span class={`${styles.pill} ${styles[tone] ?? ""} ${sized(size)} ${className}`}>
    {icon && <Icon name={icon} size="s" />}
    {children}
  </span>
);
