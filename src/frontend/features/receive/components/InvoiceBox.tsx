// CU-13 RF-CO-04 RF-GE-09
import type { JSX } from "preact";
import { Help, MiniStat } from "@modules/ui-kit/client/ui/index";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import text from "@modules/ui-kit/client/theme/text.module.css";
import { isUnread } from "@domain/ReceiptUpload/aiSpend";
import type { DeliveryNote } from "@shared/receive/types";
import { isWaiting } from "../noteSheet";
import { useReceive } from "../useReceive";
import styles from "./ReadCard.module.css";

const InvoiceHelp = (): JSX.Element => (
  <Help title="La factura">
    <p>
      {isUnread()
        ? "Si la factura vino con la mercadería, cargá su número, total y vencimiento mirando la misma foto."
        : "Si la factura vino con la mercadería, se lee de la misma foto: número, total y vencimiento."}
    </p>
    <p>
      Al confirmar, pasa sola a <b>Facturas</b>, para pagar. Si no vino, se fotografía después desde Facturas.
    </p>
  </Help>
);

// RF-CO-04: the invoice read from the same photo goes to Facturas once confirmed. Under the lines: it is read after them.
export const InvoiceBox = ({ invoice }: Pick<DeliveryNote, "invoice">): JSX.Element | null => {
  const isMissing = isWaiting(useReceive());
  const label = (
    <>
      Factura <InvoiceHelp />
    </>
  );
  if (invoice)
    return (
      <MiniStat
        label={label}
        note={
          <span class={text.num}>{`${formatMoney(invoice.total)} · vence ${dayMonth(invoice.dueDate)}`}</span>
        }
        size="sm"
        class={styles.invoice}
      >
        <span class={`${text.row} ${text.num}`}>{invoice.number}</span>
      </MiniStat>
    );
  if (!isMissing) return null;
  return (
    <MiniStat label={label} size="sm" class={styles.invoice}>
      <span class={`${text.row} ${styles.missing}`}>No se llegó a leer</span>
    </MiniStat>
  );
};
