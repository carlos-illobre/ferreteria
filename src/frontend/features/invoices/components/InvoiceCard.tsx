// CU-15 RF-CO-04
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import text from "@lib/theme/text.module.css";
import type { SupplierInvoice } from "@shared/invoices/types";
import { DuePill } from "./DuePill";
import styles from "./InvoicesBoard.module.css";

// Supplier and total, the number, and when it is due or was paid (docs/ux/maqueta invoices.html card()).
export const InvoiceCard = ({ invoice }: { invoice: SupplierInvoice }): JSX.Element => (
  <>
    <div class={styles.r1}>
      <span class={text.row}>{invoice.supplier}</span>
      <span class={styles.amt}>{formatMoney(invoice.total)}</span>
    </div>
    <span class={text.quieter}>{`Factura ${invoice.number}`}</span>
    <div>
      <DuePill invoice={invoice} class={styles.pill} />
    </div>
  </>
);
