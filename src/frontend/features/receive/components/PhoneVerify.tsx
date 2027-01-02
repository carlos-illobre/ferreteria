// CU-13 RF-CO-02 RF-CO-04 RF-CO-07 RF-GE-09 RF-GE-10 RF-US-22
import type { JSX } from "preact";
import { Button, Disclosure, Field, Input, Notice, Pill } from "@modules/ui-kit/client/ui/index";
import { countText } from "@modules/es-ar/shared/countText";
import { useNavigate } from "@lib/router/useNavigate";
import { canDo } from "@domain/Access/canDo";
import { UnreadNotice } from "@domain/ReceiptUpload/UnreadNotice";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { textLimits } from "@shared/bounds/textLimits";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { DeliveryNote } from "@shared/receive/types";
import { isWaiting } from "../noteSheet";
import { useReceive } from "../useReceive";
import { ORDER_STATUS, totalText } from "../receiveTexts";
import { ManualFind } from "./ManualFind";
import { PhoneLines } from "./PhoneLines";
import { PhotoDesk } from "./PhotoDesk";
import styles from "./ReceivePhone.module.css";

// The photo folded; open, it can be enlarged or taken again, as on the computer.
const PhotoFold = ({ note }: { note: DeliveryNote }): JSX.Element => {
  const receive = useReceive();
  return (
    <Disclosure
      summary="La foto"
      value={[receive.supplier.value, note.number].filter(Boolean).join(" · ") || "Tocá para verla"}
    >
      <PhotoDesk isZoomable />
      <div class={styles.photoTools}>
        <Button variant="plain" size="sm" icon="zoom-in" onClick={() => (receive.isZoomed.value = true)}>
          Ver grande
        </Button>
        <Button variant="plain" size="sm" icon="camera" onClick={receive.retake}>
          Sacar otra
        </Button>
      </div>
    </Disclosure>
  );
};

const OrderRow = (): JSX.Element => {
  const order = useReceive().order.value;
  const navigate = useNavigate();
  if (!order)
    return (
      <div class={styles.row}>
        <span class={`${text.quiet} ${styles.grow}`}>Pedido ninguno</span>
      </div>
    );
  return (
    <div class={styles.row}>
      <span class={`${text.quiet} ${styles.grow}`}>
        Pedido {order.id} <Pill tone="outline">{ORDER_STATUS[order.status]}</Pill>
      </span>
      {canDo("orders.manage") && (
        <Button variant="plain" size="sm" onClick={() => navigate(`/order/${order.id}`)}>
          Ver el pedido
        </Button>
      )}
    </div>
  );
};

// T8: the supplier read can be corrected, as on the computer (tapping its box): once it is all read.
const SupplierRow = (): JSX.Element => {
  const receive = useReceive();
  return (
    <div class={styles.row}>
      <span
        class={`${text.quiet} ${styles.grow}`}
      >{`Proveedor ${receive.supplier.value || "sin elegir"}`}</span>
      <Button
        variant="plain"
        size="sm"
        offWhy={receive.step.value === "reading" ? "Esperá a que termine de leer" : null}
        onClick={receive.pickSupplier}
      >
        {receive.supplier.value ? "Cambiar" : "Elegir"}
      </Button>
    </div>
  );
};

// The photo, also when it is typed by hand from it because no AI is chosen (RF-GE-10); by hand without one, none.
const Photo = ({ note }: { note: DeliveryNote }): JSX.Element | null => {
  const receive = useReceive();
  if (receive.isManual.value && !receive.photo.value) return null;
  return (
    <>
      <PhotoFold note={note} />
      <UnreadNotice />
    </>
  );
};

// The invoice of the same photo (RF-CO-04), read after the lines.
const InvoiceRow = ({ invoice }: Pick<DeliveryNote, "invoice">): JSX.Element | null => {
  const isMissing = isWaiting(useReceive());
  if (!invoice && !isMissing) return null;
  return (
    <div class={styles.row}>
      <span class={`${text.quiet} ${styles.grow}`}>
        Factura{" "}
        {invoice ? (
          <>
            <span class={text.num}>{invoice.number}</span>
            {` · ${formatMoney(invoice.total)} · vence ${dayMonth(invoice.dueDate)}`}
          </>
        ) : (
          "no se llegó a leer"
        )}
      </span>
    </div>
  );
};

// Under the lines, so that they never move: how many leave an anomaly and the total.
const Foot = (): JSX.Element => {
  const receive = useReceive();
  return (
    <>
      {receive.warnings.value > 0 && (
        <Notice tone="urgent" icon="triangle-alert" isInline>
          {`${countText(receive.warnings.value, "diferencia")} · van a Anomalías`}
        </Notice>
      )}
      <span class={text.quiet}>{totalText(receive.lines.value)}</span>
    </>
  );
};

// Step 2 on the phone: the same as the computer in one column.
export const PhoneVerify = ({ note }: { note: DeliveryNote }): JSX.Element => {
  const receive = useReceive();
  return (
    <>
      <Photo note={note} />
      <SupplierRow />
      {receive.isManual.value && (
        <Field label="Remito" isOptional>
          <Input
            value={note.number}
            label="Número del remito"
            maxLength={textLimits.deliveryNote}
            placeholder="Sin número"
            isNumeric
            onInput={receive.setNumber}
          />
        </Field>
      )}
      <OrderRow />
      <ManualFind />
      <PhoneLines />
      <InvoiceRow invoice={note.invoice} />
      <Foot />
    </>
  );
};
