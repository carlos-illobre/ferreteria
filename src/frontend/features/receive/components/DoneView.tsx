// CU-13 CU-15 RF-CO-04 RF-CO-06
import type { JSX } from "preact";
import { Button, Icon, LinkButton, useViewport } from "@lib/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import { unitsToStock } from "@shared/receive/unitsToStock";
import { useReceive } from "../useReceive";
import { doneText } from "../receiveTexts";
import { shortDate } from "../shortDate";
import text from "./receiveText.module.css";
import styles from "./DoneView.module.css";

// RF-CO-04: the invoice that came with the goods is already in Facturas, to be paid.
const InvoiceLine = (): JSX.Element | null => {
  const invoice = useReceive().note.value?.invoice;
  const navigate = useNavigate();
  if (!invoice) return null;
  return (
    <div class={text.quiet}>
      {`La factura ${invoice.number} pasó a `}
      <LinkButton onClick={() => navigate("/invoices")}>Facturas</LinkButton>
      {`, para pagar antes del ${shortDate(invoice.dueDate, false)}`}
    </div>
  );
};

// Step 3: the goods are in the stock; what became of the order and the invoice
// (docs/ux/maqueta/desktop/receive, «3 · Confirmado»).
export const DoneView = (): JSX.Element => {
  const receive = useReceive();
  const isPhone = useViewport().isPhone.value;
  const units = unitsToStock(receive.lines.value);
  return (
    <div class={styles.done}>
      <div class={styles.badge}>
        <Icon name="package-check" size="l" />
      </div>
      <h2 class={`${text.section} ${styles.title}`}>
        {isPhone ? `${units} unidades sumadas` : `Se sumaron ${units} unidades al stock`}
      </h2>
      <div class={text.quiet}>
        {doneText(receive.order.value, receive.lines.value, receive.warnings.value)}
      </div>
      <InvoiceLine />
      {!isPhone && (
        <Button variant="soft" size="sm" onClick={receive.retake}>
          Recibir otro remito
        </Button>
      )}
    </div>
  );
};
