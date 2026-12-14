import type { ComponentChildren, JSX } from "preact";
import styles from "./Disclosure.module.css";

export interface DisclosureProps {
  summary: ComponentChildren;
  children: ComponentChildren;
  isOpen?: boolean;
  class?: string | undefined;
  onToggle?: (isOpen: boolean) => void;
}

// What complements the task stays folded under its summary (docs/ux/maqueta/kit/kit.css .disclosure).
export const Disclosure = ({
  summary,
  children,
  isOpen,
  class: className = "",
  onToggle,
}: DisclosureProps): JSX.Element => (
  <details
    class={`${styles.disclosure} ${className}`}
    open={isOpen}
    onToggle={(event) => onToggle?.((event.currentTarget as HTMLDetailsElement).open)}
  >
    <summary class={styles.summary}>{summary}</summary>
    <div class={styles.body}>{children}</div>
  </details>
);
