// The name of a row that opens something, as a button, so Tab reaches it and a screen reader says it (RF-TE-15,
// ADR-0058 §4). It looks like the text it is, and has no action of its own: its click is the row's.
import type { ComponentChildren, JSX } from "preact";
import text from "../../theme/text.module.css";
import styles from "./RowName.module.css";

export interface RowNameProps {
  children: ComponentChildren;
  class?: string | undefined;
}

export const RowName = ({ children, class: className = "" }: RowNameProps): JSX.Element => (
  <button type="button" class={`${text.row} ${styles.name} ${className}`} data-mark-main>
    {children}
  </button>
);
