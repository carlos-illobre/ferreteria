import type { ComponentChildren, JSX } from "preact";
import styles from "./Stack.module.css";

// Replaces the .stack grids (kit.css .stack, ~30 copies: catalog CatalogPhone and ProductPage, sales
// SalesDialog and SalesPhone, admin AdminPhone, invoices InvoiceReview, InvoicesPhone and InvoiceCamera,
// count PickSheet and CountPhone, orders OrdersPhone, BoardLayers and OrderPhone…) and the children that
// come in one after the other (fb.css .fb-anim: catalog ProductPage, feedback ReportPage .enter, anomalies
// AnomalyPage, customers CustomerDesktop .head, receive ReadCard .top, settings SettingsScreen, lists
// PastImports and SummarySide, sell SellPhone .lines, product ListDataCard and ProductPhone, reports
// TopSold, price-history ImportsCard; DetailCounts with step 40).
export interface StackProps {
  children: ComponentChildren;
  gap?: "s2" | "s3" | "s4" | "s5";
  // The children come up one after the other, step ms apart (60 by default; the 7th on all together).
  isStaggered?: boolean;
  step?: number;
  class?: string | undefined;
}

const classOf = ({ gap = "s3", isStaggered, class: className = "" }: StackProps): string =>
  `${styles.stack} ${styles[gap] ?? ""} ${isStaggered ? styles.isStaggered : ""} ${className}`;

export const Stack = (props: StackProps): JSX.Element => (
  <div
    class={classOf(props)}
    style={props.isStaggered ? { "--stack-step": `${props.step ?? 60}ms` } : undefined}
  >
    {props.children}
  </div>
);
