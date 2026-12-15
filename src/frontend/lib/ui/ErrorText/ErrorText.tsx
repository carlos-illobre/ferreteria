import type { ComponentChildren, JSX } from "preact";
import { Icon } from "../Icon/Icon";
import styles from "./ErrorText.module.css";

export interface ErrorTextProps {
  children: ComponentChildren;
  class?: string | undefined;
}

// What is wrong with a value, under its field (docs/ux/maqueta/kit/kit.css .error-text).
export const ErrorText = ({ children, class: className = "" }: ErrorTextProps): JSX.Element => (
  <span class={`${styles.error} ${className}`} role="alert">
    <Icon name="circle-alert" size="s" />
    {children}
  </span>
);
