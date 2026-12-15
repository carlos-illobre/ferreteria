// CU-15 RF-CO-04
import type { JSX } from "preact";
import { StatPill } from "@lib/ui/index";
import { invoiceFilters, isInFilter } from "../invoiceFilters";
import { useInvoices } from "../useInvoices";
import styles from "./InvoiceFilters.module.css";

// «Para pagar», «Vencidas» (only when there is any, or it is the one chosen) and «Pagadas», each with
// how many (docs/ux/maqueta invoices.html renderFilters).
export const InvoiceFilters = (): JSX.Element => {
  const invoices = useInvoices();
  const states = invoices.all.value.map(invoices.stateOf);
  return (
    <div class={styles.pills}>
      {invoiceFilters.map(({ value, label }) => {
        const count = states.filter((state) => isInFilter(value, state)).length;
        const isSelected = invoices.filter.value === value;
        if (!count && value === "late" && !isSelected) return null;
        return (
          <StatPill
            key={value}
            label={label}
            count={count}
            tone={value === "late" ? "error" : "neutral"}
            isSelected={isSelected}
            onClick={() => (invoices.filter.value = value)}
          />
        );
      })}
    </div>
  );
};
