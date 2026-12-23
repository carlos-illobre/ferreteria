// CU-15 RF-CO-04
import type { JSX } from "preact";
import { ChipGroup } from "@modules/ui-kit/client/ui/index";
import { invoiceFilters, isInFilter, type InvoiceFilter } from "../invoiceFilters";
import { useInvoices } from "../useInvoices";

// «Para pagar», «Vencidas» (only when there is any, or it is the one chosen) and «Pagadas», each with
// how many.
export const InvoiceFilters = (): JSX.Element => {
  const invoices = useInvoices();
  const states = invoices.all.value.map(invoices.stateOf);
  const options = invoiceFilters.map(({ value, label }) => ({
    value,
    label,
    count: states.filter((state) => isInFilter(value, state)).length,
    tone: value === "late" ? ("error" as const) : ("neutral" as const),
    isKept: value !== "late",
  }));
  return (
    <ChipGroup<InvoiceFilter>
      options={options}
      value={invoices.filter.value}
      label="Facturas"
      look="stat"
      hidesEmpty
      onChange={(value) => (invoices.filter.value = value)}
    />
  );
};
