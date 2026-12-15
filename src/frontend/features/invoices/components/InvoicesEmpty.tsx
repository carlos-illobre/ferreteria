// CU-15 RF-CO-04
import type { JSX } from "preact";
import { Empty } from "@lib/ui/index";
import { useInvoices } from "../useInvoices";
import text from "./invoicesText.module.css";
import styles from "./InvoicesDesktop.module.css";

// Nothing paid yet, or nothing to pay (docs/ux/maqueta invoices.html emptyHtml); a card around it.
export const InvoicesEmpty = (): JSX.Element => (
  <div class={styles.box}>
    {useInvoices().filter.value === "paid" ? (
      <Empty icon="receipt-text" title="Todavía no se pagó ninguna" />
    ) : (
      <Empty icon="circle-check" title="No hay facturas para pagar">
        <div class={text.quiet}>Sacale una foto a cada factura que llegue.</div>
      </Empty>
    )}
  </div>
);
