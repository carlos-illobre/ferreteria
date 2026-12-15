import type { ComponentChildren, JSX } from "preact";
import styles from "./LinkButton.module.css";

export interface LinkButtonProps {
  children: ComponentChildren;
  class?: string | undefined;
  onClick: () => void;
}

// A button that reads as a link inside a sentence (docs/ux/maqueta/kit/kit.css .link).
export const LinkButton = ({ children, class: className = "", onClick }: LinkButtonProps): JSX.Element => (
  <button type="button" class={`${styles.link} ${className}`} onClick={onClick}>
    {children}
  </button>
);
