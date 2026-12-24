// A table cell.
import type { ComponentChildren, JSX, Ref } from "preact";
import { dataOf } from "../dataOf/dataOf";
import styles from "./Table.module.css";

export interface TableCellProps {
  children?: ComponentChildren;
  isRight?: boolean;
  // An icon, photo or avatar beside the text: they go in a row inside the cell (a flex <td> is no table
  // cell: its rule would stop at its own height when another cell of the row is taller).
  isLead?: boolean;
  colSpan?: number;
  class?: string | undefined;
  // The cell itself (useFlash on an amount).
  ref?: Ref<HTMLTableCellElement> | undefined;
  // Passed to the cell (data-keep…).
  [data: `data-${string}`]: string | boolean | undefined;
}

export const TableCell = (props: TableCellProps): JSX.Element => (
  <td
    ref={props.ref ?? null}
    class={`${props.isRight ? styles.right : ""} ${props.class ?? ""}`}
    colSpan={props.colSpan}
    {...dataOf(props)}
  >
    {props.isLead ? <div class={styles.lead}>{props.children}</div> : props.children}
  </td>
);
