// A table row: open, needing attention, or with a detail under it.
import type { ComponentChildren, JSX } from "preact";
import { useRowAdded } from "../useRowAdded/useRowAdded";
import styles from "./Table.module.css";

export interface TableRowProps {
  children: ComponentChildren;
  // The one shown beside the table.
  isOpen?: boolean;
  // A row that needs attention: late, doubtful, or a detail under its row.
  tone?: "error" | "urgent" | "sunken";
  class?: string | undefined;
  // Its id when the same item is also a card of a Board (useStoredView animates between both).
  viewItem?: string | undefined;
  onClick?: (event: MouseEvent) => void;
  // A row that opens nothing but has something to do: the arrows mark it too (RF-TE-04).
  isMarkable?: boolean;
  // What it has inside is also in what a click on it opens: the arrows take it as one thing.
  isWhole?: boolean;
  // The last one added: what is done to a row goes to it while none is marked.
  isLatest?: boolean;
  // It is there, but what it has inside cannot be used yet.
  isLocked?: boolean;
}

const classOf = ({ isOpen, tone, onClick, class: className = "" }: TableRowProps): string =>
  [isOpen ? styles.isOpen : "", tone ? styles[tone] : "", onClick ? styles.isAction : "", className].join(
    " ",
  );

const flags = ({ isWhole, isOpen, isLatest }: TableRowProps): Record<string, unknown> => ({
  "data-mark-whole": isWhole ? "" : undefined,
  "data-open": isOpen ? "" : undefined,
  "data-latest": isLatest ? "" : undefined,
});

export const TableRow = (props: TableRowProps): JSX.Element => (
  <tr
    {...flags(props)}
    class={`${useRowAdded()} ${classOf(props)}`}
    data-view-item={props.viewItem}
    data-mark={props.onClick || props.isMarkable ? "" : undefined}
    inert={props.isLocked}
    onClick={props.onClick}
  >
    {props.children}
  </tr>
);
