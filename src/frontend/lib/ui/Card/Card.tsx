import type { ComponentChildren, JSX } from "preact";
import styles from "./Card.module.css";

export interface CardProps {
  children?: ComponentChildren;
  title?: string;
  help?: ComponentChildren;
  foot?: ComponentChildren;
  class?: string | undefined;
}

export const Card = ({ children, title, help, foot, class: className = "" }: CardProps): JSX.Element => (
  <div class={`${styles.card} ${className}`}>
    {title !== undefined && (
      <div class={styles.head}>
        <h2 class={styles.title}>{title}</h2>
        {help}
      </div>
    )}
    {children}
    {foot && <div class={styles.foot}>{foot}</div>}
  </div>
);
