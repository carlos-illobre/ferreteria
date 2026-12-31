// CU-15 RF-CO-04
import type { JSX } from "preact";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { Empty, Table } from "@modules/ui-kit/client/ui/index";
import { useInvoices } from "../useInvoices";

// Nothing paid yet, or nothing to pay, in the table's card; its badge takes the photo of a new one.
export const InvoicesEmpty = (): JSX.Element => {
  const invoices = useInvoices();
  const empty =
    invoices.filter.value === "paid" ? (
      <Empty icon="receipt-text" title="Todavía no se pagó ninguna" />
    ) : (
      <Empty
        icon="camera"
        title="No hay facturas para pagar"
        action={{ label: "Fotografiar una factura", onClick: () => (invoices.isAdding.value = true) }}
      >
        <div class={text.quiet}>Sacale una foto a cada factura que llegue.</div>
      </Empty>
    );
  return <Table columns={[]} empty={empty} isEmptyCard />;
};
