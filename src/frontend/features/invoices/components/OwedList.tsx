// CU-15 RF-CO-04
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Meter, Pill } from "@lib/ui/index";
import type { SupplierOwed } from "@shared/invoices/invoiceSummary";
import text from "./invoicesText.module.css";
import styles from "./OwedList.module.css";

// What is owed to each supplier, with a bar against the largest (docs/ux/maqueta invoices.html #owe).
export const OwedList = ({ owed }: { owed: SupplierOwed[] }): JSX.Element => {
  if (!owed.length) return <div class={text.quiet}>No se le debe nada a ningún proveedor.</div>;
  const max = Math.max(1, ...owed.map(({ total }) => total));
  return (
    <div class={styles.owe}>
      {owed.map(({ supplier, count, total }) => (
        <div key={supplier}>
          <div class={styles.line}>
            <span>
              <Pill tone="outline">{supplier}</Pill>{" "}
              <span class={text.quieter}>{`${count} factura${count > 1 ? "s" : ""}`}</span>
            </span>
            <span class={`${text.row} ${text.num} ${styles.amount}`}>{formatMoney(total)}</span>
          </div>
          <Meter value={Math.round((100 * total) / max)} tone="brand" label={supplier} />
        </div>
      ))}
    </div>
  );
};
