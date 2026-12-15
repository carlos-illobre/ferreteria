import type { ComponentChildren, JSX } from "preact";
import { dataOf } from "../dataOf/dataOf";
import styles from "./Toolbar.module.css";

// Replaces the tools rows with a count at the end: catalog CatalogTools (CatalogDesktop .tools, .count),
// customers CustomersDesktop and CustomerDesktop, anomalies AnomaliesDesktop, lists ListsDesktop, sales
// SalesTools, sell LinesTools; without a count: feedback FeedbackDesktop (isWrapping), invoices
// InvoicesDesktop, orders OrdersTools and expenses CostFilters.
export interface ToolbarProps {
  // Chips, search, filters: 8 px apart.
  children: ComponentChildren;
  // A quiet count at the right end («12 clientes»); countTitle explains it on hover.
  count?: ComponentChildren;
  countTitle?: string | undefined;
  isWrapping?: boolean;
  class?: string | undefined;
  // Passed to the element (data-view-pane…).
  [data: `data-${string}`]: string | boolean | undefined;
}

export const Toolbar = ({
  children,
  count,
  countTitle,
  isWrapping,
  class: className = "",
  ...rest
}: ToolbarProps): JSX.Element => (
  <div class={`${styles.toolbar} ${isWrapping ? styles.isWrapping : ""} ${className}`} {...dataOf(rest)}>
    {children}
    {count !== undefined && (
      <span class={styles.count} title={countTitle}>
        {count}
      </span>
    )}
  </div>
);
