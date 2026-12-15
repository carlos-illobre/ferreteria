// CU-15 RF-CO-04
import type { JSX } from "preact";
import { Button, Card, CardBody, Icon } from "@lib/ui/index";
import { today } from "@domain/mocks/today";
import { invoiceSummary } from "@shared/invoices/invoiceSummary";
import { useInvoices } from "../useInvoices";
import { OwedList } from "./OwedList";
import styles from "./OwedSide.module.css";

// What is owed to each supplier and, at the foot, photographing a new invoice
// (docs/ux/maqueta/desktop/invoices aside.side).
export const OwedSide = (): JSX.Element => {
  const invoices = useInvoices();
  return (
    <Card title="Se debe a cada proveedor" class={styles.side}>
      <CardBody class={styles.body}>
        <OwedList owed={invoiceSummary(invoices.all.value, today).owed} />
      </CardBody>
      <div class={styles.foot}>
        <Button variant="primary" size="lg" isBlock onClick={() => (invoices.isAdding.value = true)}>
          <Icon name="camera" />
          <span>Fotografiar una factura</span>
        </Button>
        <span class={styles.hint}>Se lee sola; si todavía no la pagaste, queda en «Para pagar»</span>
      </div>
    </Card>
  );
};
