import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Notice.module.css";

export interface NoticeProps {
  children: ComponentChildren;
  tone?: "neutral" | "info" | "urgent" | "error" | "success";
  icon?: IconName;
  // Smaller, for a line inside a form or a sheet.
  isInline?: boolean;
  // A button at the end of the line, for what the notice asks to do.
  action?: ComponentChildren;
  class?: string | undefined;
}

const classOf = ({ tone = "neutral", isInline, class: className = "" }: NoticeProps): string =>
  `${styles.notice} ${styles[tone] ?? ""} ${isInline ? styles.inline : ""} ${className}`;

// One line with the fact; the why goes behind a «?» (docs/ux/maqueta/kit/kit.css «Avisos»).
export const Notice = (props: NoticeProps): JSX.Element => (
  <div class={classOf(props)}>
    {props.icon && <Icon name={props.icon} size={props.isInline ? "s" : "m"} class={styles.icon} />}
    <span class={styles.text}>{props.children}</span>
    {props.action}
  </div>
);
