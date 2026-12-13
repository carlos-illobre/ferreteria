import type { ComponentChildren, JSX } from "preact";
import styles from "./Disclosure.module.css";

export interface DisclosureProps {
  summary: string;
  children: ComponentChildren;
}

// What complements the task stays folded under its summary (docs/ux/maqueta/kit/kit.css .disclosure).
export const Disclosure = ({ summary, children }: DisclosureProps): JSX.Element => (
  <details class={styles.disclosure}>
    <summary class={styles.summary}>{summary}</summary>
    <div class={styles.body}>{children}</div>
  </details>
);
