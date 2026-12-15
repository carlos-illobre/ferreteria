import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName, type IconProps } from "../Icon/Icon";
import styles from "./Notice.module.css";

export interface NoticeProps {
  children: ComponentChildren;
  tone?: "neutral" | "info" | "urgent" | "error" | "success";
  icon?: IconName;
  // Smaller, for a line inside a form or a sheet.
  isInline?: boolean;
  // Icon size; by default "s" (16 px, the text's color) inline and "m" (20 px, the tone's color).
  iconSize?: IconProps["size"];
  // A button at the end of the line, for what the notice asks to do.
  action?: ComponentChildren;
  class?: string | undefined;
}

const classOf = ({ tone = "neutral", isInline, class: className = "" }: NoticeProps): string =>
  `${styles.notice} ${styles[tone] ?? ""} ${isInline ? styles.inline : ""} ${className}`;

// kit.css: a small icon (.icon-s) takes the text's color; the normal one (.icon), the tone's.
const NoticeIcon = ({ name, size }: Required<Pick<IconProps, "name" | "size">>): JSX.Element => (
  <Icon name={name} size={size} class={`${styles.icon} ${size === "s" ? styles.small : ""}`} />
);

// One line with the fact; the why goes behind a «?» (docs/ux/maqueta/kit/kit.css «Avisos»).
export const Notice = (props: NoticeProps): JSX.Element => (
  <div class={classOf(props)}>
    {props.icon && <NoticeIcon name={props.icon} size={props.iconSize ?? (props.isInline ? "s" : "m")} />}
    <span class={styles.text}>{props.children}</span>
    {props.action}
  </div>
);
