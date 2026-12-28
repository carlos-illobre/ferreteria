// CU-09
// RF-VE-03: every sale has an invoice; the customer's type is chosen for it, and can be changed.
// A selector, so the choice slides from one to the other.
import type { JSX } from "preact";
import { Segmented, type SegmentedOption } from "@modules/ui-kit/client/ui/index";
import type { InvoiceType } from "@shared/sell/types";
import { useSell } from "../useSell";
import styles from "./InvoicePicker.module.css";

const INVOICES: SegmentedOption<InvoiceType>[] = [
  { value: "B", label: "Factura B", tip: "Consumidor final" },
  { value: "A", label: "Factura A", tip: "Empresa con CUIT" },
];

export const InvoicePicker = (): JSX.Element => {
  const sell = useSell();
  const chosen = sell.invoice.value;
  const isByCustomer = sell.customer.value?.invoiceType === chosen;
  return (
    <div class={styles.picker}>
      <Segmented<InvoiceType>
        label="Factura"
        isBlock
        options={INVOICES}
        value={chosen}
        shortcut="sell.invoiceType"
        onChange={(type) => sell.setInvoice(type)}
      />
      {isByCustomer && <span class={styles.note}>Elegida por el cliente</span>}
    </div>
  );
};
