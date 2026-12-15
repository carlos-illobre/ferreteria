// CU-15 RF-CO-04
import type { JSX } from "preact";
import { Button, Card, CardBody } from "@lib/ui/index";
import { invoiceSummary } from "@shared/invoices/invoiceSummary";
import { useInvoices } from "../useInvoices";
import { OwedList } from "./OwedList";

// What is owed to each supplier and, at the foot, photographing a new invoice
// (docs/ux/maqueta/desktop/invoices aside.side).
export const OwedSide = (): JSX.Element => {
  const invoices = useInvoices();
  const add = (
    <Button
      variant="primary"
      size="lg"
      icon="camera"
      isBlock
      onClick={() => (invoices.isAdding.value = true)}
    >
      Fotografiar una factura
    </Button>
  );
  return (
    <Card
      title="Se debe a cada proveedor"
      foot={add}
      footHint="Se lee sola; si todavía no la pagaste, queda en «Para pagar»"
      isFootStacked
      isFill
      isPop
    >
      <CardBody isScroll>
        <OwedList owed={invoiceSummary(invoices.all.value, invoices.data.today).owed} />
      </CardBody>
    </Card>
  );
};
