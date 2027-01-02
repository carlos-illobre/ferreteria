// CU-13 CU-15 RF-CO-04 RF-CO-06 RF-US-22
import type { JSX } from "preact";
import { Button, Empty, LinkButton, useViewport } from "@modules/ui-kit/client/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { canDo } from "@domain/Access/canDo";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { isPriceOff } from "@shared/receive/lineCheck";
import { useReceive } from "../useReceive";
import { addedText, doneText } from "../receiveTexts";
import styles from "./DoneView.module.css";

// RF-CO-04: the invoice that came with the goods is already in Facturas, to be paid; a link with «Facturas de
// proveedores».
const InvoiceLine = (): JSX.Element | null => {
  const invoice = useReceive().note.value?.invoice;
  const navigate = useNavigate();
  if (!invoice) return null;
  return (
    <div class={text.quiet}>
      {`La factura ${invoice.number} pasó a `}
      {canDo("invoices.manage") ? (
        <LinkButton onClick={() => navigate("/invoices")}>Facturas</LinkButton>
      ) : (
        "Facturas"
      )}
      {`, para pagar antes del ${dayMonth(invoice.dueDate)}`}
    </div>
  );
};

// RF-CO-05, RF-CO-09: another price may be another discount than the order's: it is corrected there.
const DiscountLine = (): JSX.Element | null => {
  const receive = useReceive();
  const navigate = useNavigate();
  const order = receive.order.value;
  const isOff = receive.lines.value.some((line) => isPriceOff(line, order));
  if (!order || !isOff || !canDo("orders.manage")) return null;
  return (
    <div class={text.quiet}>
      {"¿El descuento era otro? "}
      <LinkButton onClick={() => navigate(`/order/${order.id}`)}>Corregirlo en el pedido</LinkButton>
    </div>
  );
};

// Step 3 («Confirmado»): the goods are in the stock; what became of the order and the invoice.
export const DoneView = (): JSX.Element => {
  const receive = useReceive();
  const isPhone = useViewport().isPhone.value;
  const units = addedText(receive.lines.value, "unidades");
  const isOnlyUnits = units.endsWith("unidades");
  return (
    <Empty
      icon="package-check"
      title={isPhone ? `${units} ${isOnlyUnits ? "sumadas" : "al stock"}` : `Se sumaron ${units} al stock`}
      badgeMotion="pop"
      class={styles.done}
    >
      <div class={text.quiet}>
        {doneText(receive.order.value, receive.lines.value, receive.warnings.value)}
      </div>
      <InvoiceLine />
      <DiscountLine />
      {!isPhone && (
        <Button variant="soft" size="sm" data-shortcut="receive.main" onClick={receive.retake}>
          Recibir otro remito
        </Button>
      )}
    </Empty>
  );
};
