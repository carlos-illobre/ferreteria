// Two fields side by side; one under the other on the phone.
// Replaces the .g2 of features/expenses/components/AddCostDialog.module.css,
// features/invoices/components/InvoiceReview.module.css and features/sales/components/SalesDialog.module.css.
import type { ComponentChildren, JSX } from "preact";
import styles from "./FieldRow.module.css";

export interface FieldRowProps {
  children: ComponentChildren;
  class?: string | undefined;
}

export const FieldRow = ({ children, class: className = "" }: FieldRowProps): JSX.Element => (
  <div class={`${styles.row} ${className}`}>{children}</div>
);
