import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Notice.module.css";

export interface NoticeProps {
  children: ComponentChildren;
  tone?: "neutral" | "info" | "urgent" | "error" | "success";
  icon?: IconName;
}

// One line with the fact; the why goes behind a «?» (docs/ux/maqueta/kit/kit.css «Avisos»).
export const Notice = ({ children, tone = "neutral", icon }: NoticeProps): JSX.Element => (
  <div class={`${styles.notice} ${styles[tone] ?? ""}`}>
    {icon && <Icon name={icon} class={styles.icon} />}
    <span class={styles.text}>{children}</span>
  </div>
);
