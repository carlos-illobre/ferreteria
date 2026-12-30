// What is wrong with a value, under its field.
import type { ComponentChildren, JSX } from "preact";
import { Icon } from "../Icon/Icon";
import styles from "./ErrorText.module.css";

export interface ErrorTextProps {
  children: ComponentChildren;
  class?: string | undefined;
  // So what it is of can point to it.
  id?: string;
  // Not read aloud when it comes up: what takes there reads it.
  isQuiet?: boolean;
}

export const ErrorText = ({ children, class: className = "", id, isQuiet }: ErrorTextProps): JSX.Element => (
  <span class={`${styles.error} ${className}`} id={id} role={isQuiet ? undefined : "alert"}>
    <Icon name="circle-alert" size="s" />
    {children}
  </span>
);
