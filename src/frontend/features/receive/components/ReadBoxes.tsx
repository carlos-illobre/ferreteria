// CU-13 RF-CO-02 RF-CO-04 RF-CO-07
import type { ComponentChildren, JSX } from "preact";
import { Help, Pill } from "@lib/ui/index";
import { formatMoney } from "@lib/format/formatMoney";
import type { DeliveryNote } from "@shared/receive/types";
import { useReceive } from "../useReceive";
import { ORDER_STATE } from "../receiveTexts";
import { shortDate } from "../shortDate";
import text from "./receiveText.module.css";
import styles from "./ReadCard.module.css";

interface BoxProps {
  label: ComponentChildren;
  children: ComponentChildren;
  tip?: string;
  onClick?: ((event: MouseEvent) => void) | undefined;
}

const Box = ({ label, children, tip, onClick }: BoxProps): JSX.Element => {
  const parts = (
    <>
      <span class={text.quieter}>{label}</span>
      <span class={text.row}>{children}</span>
    </>
  );
  if (!onClick) return <div class={styles.box}>{parts}</div>;
  return (
    <button type="button" class={`${styles.box} ${styles.isAction}`} data-tip={tip} onClick={onClick}>
      {parts}
    </button>
  );
};

const OrderBox = (): JSX.Element => {
  const order = useReceive().order.value;
  return (
    <Box label="Pedido">
      {order ? (
        <>
          {order.id} <Pill tone="outline">{ORDER_STATE[order.state]}</Pill>
        </>
      ) : (
        "Sin pedido"
      )}
    </Box>
  );
};

// RF-CO-04: the invoice read from the same photo goes to Facturas once confirmed.
const InvoiceBox = ({ invoice }: { invoice: NonNullable<DeliveryNote["invoice"]> }): JSX.Element => (
  <div class={styles.box}>
    <span class={text.quieter}>
      Factura{" "}
      <Help title="La factura">
        <p>Si la factura vino con la mercadería, se lee de la misma foto: número, total y vencimiento.</p>
        <p>
          Al confirmar, pasa sola a <b>Facturas</b>, para pagar. Si no vino, se fotografía después desde
          Facturas.
        </p>
      </Help>
    </span>
    <span class={`${text.row} ${text.num}`}>{invoice.number}</span>
    <span class={`${text.quieter} ${text.num}`}>
      {`${formatMoney(invoice.total)} · vence ${shortDate(invoice.dueDate, false)}`}
    </span>
  </div>
);

// What was read on top: supplier (tap to correct it), number, date, the open order and the invoice.
export const ReadBoxes = ({ note }: { note: DeliveryNote }): JSX.Element => {
  const receive = useReceive();
  return (
    <div class={styles.top}>
      <Box
        label="Proveedor"
        tip="Corregir el proveedor"
        onClick={receive.step.value === "verify" ? receive.pickSupplier : undefined}
      >
        {receive.supplier.value}
      </Box>
      <Box label="Remito">
        <span class={text.num}>{note.number}</span>
      </Box>
      <Box label="Fecha">{shortDate(note.date)}</Box>
      <OrderBox />
      {note.invoice && <InvoiceBox invoice={note.invoice} />}
    </div>
  );
};
