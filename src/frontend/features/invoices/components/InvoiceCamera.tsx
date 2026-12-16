// CU-15 RF-CO-04 RF-GE-08 (Constitución 6: the invoice is photographed, not typed)
import type { JSX } from "preact";
import { CameraView, ShutterRow, Stack } from "@lib/ui/index";
import { SpendNear } from "@domain/ReceiptUpload/SpendNear";
import { photographedInvoice } from "../mocks/supplierInvoices";
import { invoicePaper } from "./invoicePaper";
import styles from "./InvoiceCamera.module.css";

export interface InvoiceCameraProps {
  isTaken: boolean;
  onShoot: () => void;
}

const scene = invoicePaper(photographedInvoice);

// The camera framing the invoice, the shutter and, on the computer, a saved file; once shot it is
// read by itself.
export const InvoiceCamera = ({ isTaken, onShoot }: InvoiceCameraProps): JSX.Element => (
  <Stack>
    <div class={`${styles.cam} ${isTaken ? styles.isTaken : ""}`}>
      <CameraView
        scene={scene}
        look="photo"
        hint={isTaken ? "Leyendo la factura…" : "Encuadrá la factura entera, de frente"}
        isDone={isTaken}
        shot={isTaken ? 1 : 0}
      />
    </div>
    {!isTaken && <SpendNear />}
    <ShutterRow name="Factura de un proveedor" isDisabled={isTaken} onShoot={onShoot} onFile={onShoot} />
  </Stack>
);
