// CU-15 RF-CO-04 (Constitución 6: the invoice is photographed, not typed)
import type { JSX } from "preact";
import { CameraView, Icon, useViewport } from "@lib/ui/index";
import { PickFile } from "@domain/ReceiptUpload/PickFile";
import { photographedInvoice } from "../mocks/supplierInvoices";
import { invoicePaper } from "./invoicePaper";
import styles from "./InvoiceCamera.module.css";

export interface InvoiceCameraProps {
  isTaken: boolean;
  onShoot: () => void;
}

const scene = invoicePaper(photographedInvoice);

// The camera framing the invoice, the shutter and, on the computer, a saved file; once shot it is
// read by itself (docs/ux/maqueta invoices.html addInvoice, shoot).
export const InvoiceCamera = ({ isTaken, onShoot }: InvoiceCameraProps): JSX.Element => {
  const isPhone = useViewport().isPhone.value;
  return (
    <div class={styles.stack}>
      <div class={`${styles.cam} ${isTaken ? styles.isTaken : ""}`}>
        <CameraView
          scene={scene}
          look="photo"
          hint={isTaken ? "Leyendo la factura…" : "Encuadrá la factura entera, de frente"}
          isDone={isTaken}
          shot={isTaken ? 1 : 0}
        />
      </div>
      <div class={styles.row}>
        <span class={styles.name}>Factura de un proveedor</span>
        <button
          type="button"
          class={styles.shutter}
          aria-label="Sacar la foto"
          disabled={isTaken}
          onClick={onShoot}
        />
        {isPhone ? (
          <span />
        ) : (
          <PickFile accept="image/*" variant="plain" onFile={onShoot}>
            <Icon name="upload" size="s" />
            Elegir un archivo
          </PickFile>
        )}
      </div>
    </div>
  );
};
