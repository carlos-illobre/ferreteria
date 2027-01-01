// CU-15 RF-CO-04
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Button, Table, TableCell, TableRow } from "@modules/ui-kit/client/ui/index";
import type { SupplierInvoice } from "@shared/invoices/types";
import { payTip } from "../payTip";
import { useInvoices } from "../useInvoices";
import { DuePill } from "./DuePill";
import { InvoiceTile } from "./InvoiceTile";
import styles from "./InvoicesTable.module.css";

const Row = ({ invoice }: { invoice: SupplierInvoice }): JSX.Element => {
  const invoices = useInvoices();
  const state = invoices.stateOf(invoice);
  return (
    <TableRow
      isMarkable={state !== "paid"}
      viewItem={invoice.id}
      class={state === "paid" ? styles.isPaid : undefined}
    >
      <TableCell isLead>
        <InvoiceTile state={state} isPhone={false} />
        <span class={styles.name}>
          <span class={text.row}>{invoice.supplier}</span>
          <span class={text.quieter}>{`Factura ${invoice.number}`}</span>
        </span>
      </TableCell>
      <TableCell>
        <DuePill invoice={invoice} class={styles.pill} />
      </TableCell>
      <TableCell isRight>
        <span class={`${text.row} ${text.num}`}>{formatMoney(invoice.total)}</span>
      </TableCell>
      <TableCell isRight>
        {state !== "paid" && (
          <Button
            variant="soft"
            size="sm"
            icon="check"
            tip={payTip}
            data-shortcut="invoices.pay"
            onClick={() => invoices.markPaid(invoice.id)}
          >
            Marcar pagada
          </Button>
        )}
      </TableCell>
    </TableRow>
  );
};

// The invoices of the chosen filter: supplier and number, due or payment day, total, «Marcar pagada».
export const InvoicesTable = ({ shown }: { shown: SupplierInvoice[] }): JSX.Element => {
  const isPaid = useInvoices().filter.value === "paid";
  const columns = [
    { label: "Proveedor" },
    { label: isPaid ? "Pago" : "Vencimiento" },
    { label: "Total", isRight: true },
    { label: "", isRight: true },
  ];
  return (
    <Table columns={columns} class={styles.table}>
      {shown.map((invoice) => (
        <Row key={invoice.id} invoice={invoice} />
      ))}
    </Table>
  );
};
