// CU-13 RF-CO-02 RF-CO-04 RF-CO-07
import type { JSX } from "preact";
import { Button, Disclosure, Icon, Notice, Pill } from "@lib/ui/index";
import { useNavigate } from "@lib/router/useNavigate";
import { formatMoney } from "@lib/format/formatMoney";
import type { DeliveryNote } from "@shared/receive/types";
import { useReceive } from "../useReceive";
import { ORDER_STATE, totalText } from "../receiveTexts";
import { shortDate } from "../shortDate";
import { PhoneLines } from "./PhoneLines";
import { PhotoDesk } from "./PhotoDesk";
import text from "./receiveText.module.css";
import styles from "./ReceivePhone.module.css";

// The photo folded; open, it can be enlarged or taken again, as on the computer.
const PhotoFold = ({ note }: { note: DeliveryNote }): JSX.Element => {
  const receive = useReceive();
  return (
    <Disclosure summary="La foto" value={`${receive.supplier.value} · ${note.number}`}>
      <PhotoDesk isZoomable />
      <div class={styles.photoTools}>
        <Button variant="plain" size="sm" onClick={() => (receive.isZoomed.value = true)}>
          <Icon name="zoom-in" size="s" />
          Ver grande
        </Button>
        <Button variant="plain" size="sm" onClick={receive.retake}>
          <Icon name="camera" size="s" />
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
        Pedido {order.id} <Pill tone="outline">{ORDER_STATE[order.state]}</Pill>
      </span>
      <Button variant="plain" size="sm" onClick={() => navigate(`/order/${order.id}`)}>
        Ver el pedido
      </Button>
    </div>
  );
};

// T8: the supplier read can be corrected, as on the computer (tapping its box).
const SupplierRow = (): JSX.Element => {
  const receive = useReceive();
  return (
    <div class={styles.row}>
      <span class={`${text.quiet} ${styles.grow}`}>{`Proveedor ${receive.supplier.value}`}</span>
      <Button variant="plain" size="sm" onClick={receive.pickSupplier}>
        Cambiar
      </Button>
    </div>
  );
};

// Step 2 on the phone: the same as the computer in one column (docs/ux/maqueta/phone/receive).
export const PhoneVerify = ({ note }: { note: DeliveryNote }): JSX.Element => {
  const receive = useReceive();
  const { invoice } = note;
  return (
    <>
      <PhotoFold note={note} />
      <SupplierRow />
      <OrderRow />
      {invoice && (
        <div class={styles.row}>
          <span class={`${text.quiet} ${styles.grow}`}>
            Factura <span class={text.num}>{invoice.number}</span>
            {` · ${formatMoney(invoice.total)} · vence ${shortDate(invoice.dueDate, false)}`}
          </span>
        </div>
      )}
      {receive.warnings.value > 0 && (
        <Notice tone="urgent" icon="triangle-alert" isInline>
          {`${receive.warnings.value} diferencias · van a Anomalías`}
        </Notice>
      )}
      <PhoneLines />
      <span class={text.quiet}>{totalText(receive.lines.value)}</span>
    </>
  );
};
