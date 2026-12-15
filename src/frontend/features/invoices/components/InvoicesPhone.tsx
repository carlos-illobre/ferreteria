// CU-15 RF-CO-04 RF-RE-03 RNF-06
import type { JSX } from "preact";
import { countText } from "@lib/format/countText";
import { formatMoney } from "@lib/format/formatMoney";
import {
  ActionBar,
  Button,
  Card,
  CardBody,
  CountUp,
  Disclosure,
  Hero,
  Stack,
  type ViewChoice,
} from "@lib/ui/index";
import { invoiceSummary } from "@shared/invoices/invoiceSummary";
import { useInvoices } from "../useInvoices";
import { useShown } from "../useShown";
import { InvoiceFilters } from "./InvoiceFilters";
import { InvoicesBoard } from "./InvoicesBoard";
import { InvoicesEmpty } from "./InvoicesEmpty";
import { InvoicesPhoneList } from "./InvoicesPhoneList";
import { OwedList } from "./OwedList";

// The total to pay, how many are overdue and what was paid this month (docs/ux/maqueta invoices.html #psum).
const Total = (): JSX.Element => {
  const invoices = useInvoices();
  const summary = invoiceSummary(invoices.all.value, invoices.data.today);
  const late = summary.lateCount ? `${countText(summary.lateCount, "vencida")} · ` : "";
  return (
    <Card>
      <CardBody gap="none">
        <Hero
          label="A pagar a proveedores"
          note={`${late}Pagado este mes ${formatMoney(summary.paidThisMonth)}`}
        >
          <CountUp value={summary.toPay} />
        </Hero>
      </CardBody>
    </Card>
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
    <Stack>
      <Total />
      <Disclosure summary="Se debe a cada proveedor">
        <OwedList owed={invoiceSummary(invoices.all.value, invoices.data.today).owed} />
      </Disclosure>
      {view === "board" ? (
        <div data-view-pane>
          <InvoicesBoard />
        </div>
      ) : (
        <ListPane />
      )}
      <ActionBar>
        <Button
          variant="primary"
          size="lg"
          icon="camera"
          isBlock
          onClick={() => (invoices.isAdding.value = true)}
        >
          Fotografiar una factura
        </Button>
      </ActionBar>
    </Stack>
  );
};
