import type { ComponentChildren, JSX } from "preact";
import styles from "./Table.module.css";

export interface TableCellProps {
  children?: ComponentChildren;
  isRight?: boolean;
  // An icon, photo or avatar beside the text: they go in a row.
  isLead?: boolean;
  colSpan?: number;
  class?: string | undefined;
}

export const TableCell = ({
  children,
  isRight,
  isLead,
  colSpan,
  class: className = "",
}: TableCellProps): JSX.Element => (
  <td class={`${isRight ? styles.right : ""} ${isLead ? styles.lead : ""} ${className}`} colSpan={colSpan}>
    {children}
  </td>
);
