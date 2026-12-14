import type { JSX } from "preact";
import { Help } from "@lib/ui/index";
import { InvoicePicker } from "./InvoicePicker";
import text from "./sellText.module.css";
import styles from "./PayCard.module.css";

// RF-VE-03: «Factura», with its help.
export const InvoiceGroup = (): JSX.Element => (
  <div class={styles.group}>
    <div class={styles.head}>
      <span class={`${text.groupHead} ${text.grow}`}>Factura</span>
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
