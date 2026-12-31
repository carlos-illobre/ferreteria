// CU-15 RF-CO-04
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { MeterRows, Pill } from "@modules/ui-kit/client/ui/index";
import type { SupplierOwed } from "@shared/invoices/invoiceSummary";
import styles from "./InvoicesDesktop.module.css";

// What is owed to each supplier, with a bar against the largest.
export const OwedList = ({ owed }: { owed: SupplierOwed[] }): JSX.Element => {
  if (!owed.length) return <div class={text.quiet}>No se le debe nada a ningún proveedor.</div>;
  const rows = owed.map(({ supplier, count, total }) => ({
    key: supplier,
    label: (
      <span class={styles.owed}>
        <Pill tone="outline">{supplier}</Pill> <span class={text.quieter}>{countText(count, "factura")}</span>
      </span>
    ),
    amount: formatMoney(total),
    value: total,
    meterLabel: supplier,
  }));
  return <MeterRows rows={rows} isBaseline />;
};
