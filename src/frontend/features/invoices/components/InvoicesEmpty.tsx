// CU-15 RF-CO-04
import type { JSX } from "preact";
import text from "@lib/theme/text.module.css";
import { Empty, Table } from "@lib/ui/index";
import { useInvoices } from "../useInvoices";
import styles from "./InvoicesEmpty.module.css";

// Nothing paid yet, or nothing to pay (docs/ux/maqueta invoices.html emptyHtml), in the table's card.
export const InvoicesEmpty = (): JSX.Element => {
  const empty =
    useInvoices().filter.value === "paid" ? (
      <Empty icon="receipt-text" title="Todavía no se pagó ninguna" />
    ) : (
      <Empty icon="circle-check" title="No hay facturas para pagar">
        <div class={text.quiet}>Sacale una foto a cada factura que llegue.</div>
      </Empty>
    );
  return <Table columns={[]} empty={empty} class={styles.box} />;
};
