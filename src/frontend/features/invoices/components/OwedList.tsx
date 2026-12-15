// CU-15 RF-CO-04
import type { JSX } from "preact";
import { countText } from "@lib/format/countText";
import { formatMoney } from "@lib/format/formatMoney";
import text from "@lib/theme/text.module.css";
import { MeterRows, Pill } from "@lib/ui/index";
import type { SupplierOwed } from "@shared/invoices/invoiceSummary";

// What is owed to each supplier, with a bar against the largest (docs/ux/maqueta invoices.html #owe).
export const OwedList = ({ owed }: { owed: SupplierOwed[] }): JSX.Element => {
  if (!owed.length) return <div class={text.quiet}>No se le debe nada a ningún proveedor.</div>;
  const rows = owed.map(({ supplier, count, total }) => ({
    key: supplier,
    label: (
      <span>
        <Pill tone="outline">{supplier}</Pill> <span class={text.quieter}>{countText(count, "factura")}</span>
      </span>
    ),
    amount: formatMoney(total),
    value: total,
    meterLabel: supplier,
  }));
  return <MeterRows rows={rows} isBaseline />;
};
