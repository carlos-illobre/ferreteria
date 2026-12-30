// Items in a rounded card, a thin rule between them. The items
// come up one after the other.
import type { ComponentChildren, JSX, RefObject } from "preact";
import { MoreBelow } from "../MoreBelow/MoreBelow";
import { RowsSettled } from "../useRowAdded/RowsSettled";
import { useSettledRef } from "../useRowAdded/useSettledRef";
import styles from "./List.module.css";

export interface ListProps {
  // ListItem elements.
  children: ComponentChildren;
  class?: string | undefined;
  // What holds the items, to draw a long list a few at a time (useMoreRows).
  rowsRef?: RefObject<HTMLDivElement>;
}

export const List = ({ children, class: className = "", rowsRef }: ListProps): JSX.Element => (
  <>
    <div ref={rowsRef ?? null} class={`${styles.list} ${className}`}>
      <RowsSettled.Provider value={useSettledRef()}>{children}</RowsSettled.Provider>
    </div>
    <MoreBelow />
  </>
);
