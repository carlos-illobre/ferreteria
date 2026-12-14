import type { JSX } from "preact";
import type { InvoiceType } from "@shared/sell/types";
import { useSell } from "../useSell";
import styles from "./InvoicePicker.module.css";

const INVOICES: [InvoiceType, string][] = [
  ["B", "Consumidor final"],
  ["A", "Empresa con CUIT"],
];

// RF-VE-03: every sale has an invoice; the customer's type is chosen for it, and can be changed.
export const InvoicePicker = (): JSX.Element => {
  const sell = useSell();
  const chosen = sell.invoice.value;
  const byCustomer = sell.customer.value?.invoiceType;
  return (
    <div class={styles.docs} role="radiogroup" aria-label="Factura">
      {INVOICES.map(([type, tip]) => (
        <button
          key={type}
          type="button"
          role="radio"
          aria-checked={chosen === type}
          class={styles.doc}
          data-tip={tip}
          onClick={() => sell.setInvoice(type)}
        >
          <b>{`Factura ${type}`}</b>
          {byCustomer === type && chosen === type && <span>Elegida por el cliente</span>}
        </button>
      ))}
    </div>
  );
};
