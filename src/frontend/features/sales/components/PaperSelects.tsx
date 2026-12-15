// CU-10 RF-VE-04 RF-VE-05
import type { JSX } from "preact";
import { Select } from "@lib/ui/index";
import { paymentLook } from "@domain/PaymentPill/paymentLook";
import type { InvoiceType, PaymentMethodId } from "@shared/sell/types";
import type { Paper, PaperSale } from "../createPaper";
import { setCustomer, setSale } from "../paperActions";
import { useSales } from "../useSales";
import styles from "./PaperDialog.module.css";

const methods = Object.entries(paymentLook).map(([value, look]) => ({
  value: value as PaymentMethodId,
  label: look.name,
}));
const invoices: { value: InvoiceType; label: string }[] = [
  { value: "B", label: "B" },
  { value: "A", label: "A" },
];
const NONE = "none";

export interface PaperSelectsProps {
  paper: Paper;
  sale: PaperSale;
  // On account without a customer who can take it.
  isCustomerWrong: boolean;
}

// How it was paid, the customer (it brings its invoice type) and the invoice (sales.html .pv-sel).
export const PaperSelects = ({ paper, sale, isCustomerWrong }: PaperSelectsProps): JSX.Element => {
  const { customers } = useSales().data;
  const people = [
    { value: NONE, label: "Sin cliente" },
    ...customers.map(({ id, name }) => ({ value: id, label: name })),
  ];
  return (
    <div class={styles.selects}>
      <span class={styles.cell}>
        <Select
          options={methods}
          value={sale.paymentMethod}
          label="Cómo pagó"
          onChange={(paymentMethod) => setSale(paper, sale.id, { paymentMethod })}
        />
      </span>
      <span class={`${styles.cell} ${isCustomerWrong ? styles.err : ""}`}>
        <Select
          options={people}
          value={sale.customerId ?? NONE}
          label="Cliente"
          onChange={(id) => setCustomer(paper, sale.id, customers.find((c) => c.id === id) ?? null)}
        />
      </span>
      <span class={styles.cell}>
        <Select
          options={invoices}
          value={sale.invoiceType}
          label="Factura"
          onChange={(invoiceType) => setSale(paper, sale.id, { invoiceType })}
        />
      </span>
    </div>
  );
};
