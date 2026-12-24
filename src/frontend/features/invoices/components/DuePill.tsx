// CU-15 RF-CO-04
import type { JSX } from "preact";
import { Pill } from "@modules/ui-kit/client/ui/index";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { daysBetween } from "@modules/es-ar/shared/daysBetween";
import type { SupplierInvoice } from "@shared/invoices/types";
import { dueText } from "../dueText";
import { useInvoices } from "../useInvoices";

export interface DuePillProps {
  invoice: SupplierInvoice;
  class?: string | undefined;
}

// Paid in green, overdue in red, due within 3 days in amber; later, quiet text.
export const DuePill = ({ invoice, class: className }: DuePillProps): JSX.Element => {
  const { today } = useInvoices().data;
  const label = dueText(invoice, today);
  if (invoice.paidDate !== null)
    return (
      <Pill tone="success" icon="circle-check" class={className}>
        {label}
      </Pill>
    );
  const days = daysBetween(today, invoice.dueDate);
  if (days < 0)
    return (
      <Pill tone="error" icon="clock-alert" class={className}>
        {label}
      </Pill>
    );
  if (days <= 3)
    return (
      <Pill tone="urgent" icon="clock" class={className}>
        {label}
      </Pill>
    );
  return <span class={text.quiet}>{label}</span>;
};
