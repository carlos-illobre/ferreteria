// CU-09
// RF-VE-03: «Factura», with its help.
import type { JSX } from "preact";
import { GroupHead, Help } from "@modules/ui-kit/client/ui/index";
import { InvoicePicker } from "./InvoicePicker";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./PayCard.module.css";

export const InvoiceGroup = (): JSX.Element => (
  <div class={styles.group}>
    <div class={styles.head}>
      <GroupHead as="span" isFlush class={text.grow}>
        Factura
      </GroupHead>
      <Help title="Factura A o B" width={320}>
        <p>
          <b>Factura B:</b> para un consumidor final, la mayoría de las ventas de mostrador.
        </p>
        <p>
          <b>Factura A:</b> para una empresa o un profesional con CUIT que es responsable inscripto.
        </p>
        <p>Toda venta lleva factura. Ferrebress anota cuál corresponde.</p>
      </Help>
    </div>
    <InvoicePicker />
  </div>
);
