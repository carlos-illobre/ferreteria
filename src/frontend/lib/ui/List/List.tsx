// Items in a rounded card, a thin rule between them. The items
// come up one after the other.
import type { ComponentChildren, JSX } from "preact";
import { RowsSettled } from "../useRowAdded/RowsSettled";
import { useSettledRef } from "../useRowAdded/useSettledRef";
import styles from "./List.module.css";

export interface ListProps {
  // ListItem elements.
  children: ComponentChildren;
  class?: string | undefined;
}

export const List = ({ children, class: className = "" }: ListProps): JSX.Element => (
  <div class={`${styles.list} ${className}`}>
    <RowsSettled.Provider value={useSettledRef()}>{children}</RowsSettled.Provider>
  </div>
);
