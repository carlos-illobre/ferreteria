// CU-13 CU-15 CU-18 RF-CO-02 RF-RE-03 RF-GE-08 RF-GE-10 (Constitución 6: the data comes from the receipt, not typed)
import type { JSX } from "preact";
import type { DocumentKind } from "@shared/reading/types";
import { aiSpend, type AiSpend } from "./aiSpend";
import { ReadProblem } from "./ReadProblem";
import { ReceiptIdle } from "./ReceiptIdle";
import styles from "./ReceiptUpload.module.css";

export interface ReceiptUploadProps {
  onFile: (file: File) => void;
  // The month's AI spending (RF-GE-08), or no AI chosen (RF-GE-10: the photo stays in sight, not read); by
  // default, the current one.
  spend?: AiSpend | undefined;
  title?: string;
  hint?: string;
  // What the camera takes (RF-GE-19); without it, only a saved image: the screen has the camera elsewhere.
  photoOf?: DocumentKind;
  // The data-shortcut of «Subir un archivo».
  fileShortcut?: string;
}

// The box of a receipt before its photo: a photo or a file; with the month's AI cap used up, why there is none.
export const ReceiptUpload = ({
  title = "Factura o comprobante",
  hint = "Se leen los datos y se completan solos",
  spend = aiSpend.value,
  ...ways
}: ReceiptUploadProps): JSX.Element => {
  if (spend === "over") return <ReadProblem kind="over" />;
  return (
    <div class={styles.box}>
      <ReceiptIdle title={title} hint={hint} spend={spend} {...ways} />
    </div>
  );
};
