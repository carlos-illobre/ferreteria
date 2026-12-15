// CU-15 RF-CO-04 RF-RE-03 RNF-06
import type { JSX } from "preact";
import { ActionBar, Button, CountUp, Disclosure, Hero, Icon, type ViewChoice } from "@lib/ui/index";
import { formatMoney } from "@lib/format/formatMoney";
import { today } from "@domain/mocks/today";
import { invoiceSummary } from "@shared/invoices/invoiceSummary";
import { useInvoices } from "../useInvoices";
import { useShown } from "../useShown";
import { InvoiceFilters } from "./InvoiceFilters";
import { InvoicesBoard } from "./InvoicesBoard";
import { InvoicesEmpty } from "./InvoicesEmpty";
import { InvoicesPhoneList } from "./InvoicesPhoneList";
import { OwedList } from "./OwedList";
import styles from "./InvoicesPhone.module.css";

// The total to pay, how many are overdue and what was paid this month (docs/ux/maqueta invoices.html #psum).
const Total = (): JSX.Element => {
  const summary = invoiceSummary(useInvoices().all.value, today);
  const late = summary.lateCount ? `${summary.lateCount} vencida${summary.lateCount > 1 ? "s" : ""} · ` : "";
  return (
    <div class={styles.card}>
      <Hero
        label="A pagar a proveedores"
        note={`${late}Pagado este mes ${formatMoney(summary.paidThisMonth)}`}
      >
        <CountUp value={summary.toPay} />
      </Hero>
    </div>
  );
};

const ListPane = (): JSX.Element => {
  const shown = useShown();
  return (
    <>
      <div data-view-pane>
        <InvoiceFilters />
      </div>
      <div data-view-pane>{shown.length ? <InvoicesPhoneList shown={shown} /> : <InvoicesEmpty />}</div>
    </>
  );
};

// The phone: the same as the computer in one column; the board shows one column at a time, and
// «Fotografiar una factura» is at hand in the bar.
export const InvoicesPhone = ({ view }: { view: ViewChoice }): JSX.Element => {
  const invoices = useInvoices();
  return (
    <div class={styles.stack}>
      <Total />
      <Disclosure summary="Se debe a cada proveedor">
        <OwedList owed={invoiceSummary(invoices.all.value, today).owed} />
      </Disclosure>
      {view === "board" ? (
        <div data-view-pane>
          <InvoicesBoard />
        </div>
      ) : (
        <ListPane />
      )}
      <ActionBar>
        <Button variant="primary" size="lg" isBlock onClick={() => (invoices.isAdding.value = true)}>
          <Icon name="camera" />
          Fotografiar una factura
        </Button>
      </ActionBar>
    </div>
  );
};
