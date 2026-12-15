// CU-15 RF-CO-04 RF-RE-03
import type { JSX } from "preact";
import { CountUp, Stat, Stats } from "@lib/ui/index";
import { today } from "@domain/mocks/today";
import { invoiceSummary } from "@shared/invoices/invoiceSummary";
import { useInvoices } from "../useInvoices";
import styles from "./InvoicesDesktop.module.css";

// To pay, overdue (red when there is any) and paid this month (docs/ux/maqueta invoices.html renderStats).
export const InvoiceStats = (): JSX.Element => {
  const summary = invoiceSummary(useInvoices().all.value, today);
  return (
    <Stats class={styles.stats}>
      <Stat label="A pagar" icon="receipt-text">
        <CountUp value={summary.toPay} />
      </Stat>
      <Stat label="Vencido" icon="clock-alert" tone={summary.late ? "error" : "brand"}>
        <CountUp value={summary.late} />
      </Stat>
      <Stat label="Pagado este mes" icon="circle-check">
        <CountUp value={summary.paidThisMonth} />
      </Stat>
    </Stats>
  );
};
