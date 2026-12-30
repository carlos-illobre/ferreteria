// CU-26 RF-RS-34 RF-RS-41 RF-RS-47 RF-RS-74: the sheet of an issued receipt, as its PDF has it: one copy on the screen, blurred while the amounts are
// hidden.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import type { ReceiptData } from "@shared/payslips/types";
import { Button, Notice, Skeleton, useDoubleTap } from "@modules/ui-kit/client/ui/index";
import { monthText } from "../monthText";
import { plainName } from "../plainName";
import { FullSheet } from "./FullSheet";
import type { ReceiptPdf } from "./useReceiptPdf";
import styles from "../Payslips.module.css";

export interface ReceiptSheetProps {
  receipt: ReceiptData;
  pdf: ReceiptPdf | undefined;
}

const look = `${styles.sheetBox} ${styles.scroll}`;

const nameOf = ({ number, employeeName, month }: ReceiptData): string =>
  `Recibo N.º ${Number(number)} de ${plainName(employeeName)}, ${monthText(month)}`;

// Two clicks or two taps on it, its button or, with the arrows on it, Enter: in full screen (RF-RS-74).
const Sheet = ({ receipt, file, pages }: { receipt: ReceiptData; file: Blob; pages: string[] }) => {
  const [isFull, setFull] = useState(false);
  const open = (): void => setFull(true);
  // It is not the first of two on the sheet.
  const press = (event: MouseEvent): void => {
    event.stopPropagation();
    open();
  };
  const name = nameOf(receipt);
  return (
    <>
      <div class={look} data-mark onClick={useDoubleTap(open)}>
        <div class={styles.sheetTools}>
          <Button icon="maximize" data-shortcut="payslip.fullScreen" data-mark-main onClick={press}>
            Pantalla completa
          </Button>
        </div>
        {pages.slice(0, pages.length / 2).map((page) => (
          <img key={page} class={styles.sheet} src={page} alt={name} />
        ))}
      </div>
      {isFull && <FullSheet {...{ name, file, pages }} onClose={() => setFull(false)} />}
    </>
  );
};

export const ReceiptSheet = ({ receipt, pdf }: ReceiptSheetProps): JSX.Element => {
  if (pdf?.pages) return <Sheet {...{ receipt, file: pdf.file, pages: pdf.pages }} />;
  return (
    <div class={look}>
      {pdf ? (
        <Notice isInline icon="info">
          La hoja no se puede ver en este dispositivo. Descargala.
        </Notice>
      ) : (
        <Skeleton height="640px" />
      )}
    </div>
  );
};
