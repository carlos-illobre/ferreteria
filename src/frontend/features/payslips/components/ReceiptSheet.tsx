// CU-26 RF-RS-34 RF-RS-41 RF-RS-47: the sheet of an issued receipt, as its PDF has it: one copy on the screen, blurred while the amounts are
// hidden.
import type { JSX } from "preact";
import type { ReceiptData } from "@shared/payslips/types";
import { Notice, Skeleton } from "@modules/ui-kit/client/ui/index";
import { monthText } from "../monthText";
import { plainName } from "@shared/payslips/plainName";
import type { ReceiptPdf } from "./useReceiptPdf";
import styles from "../Payslips.module.css";

export interface ReceiptSheetProps {
  receipt: ReceiptData;
  pdf: ReceiptPdf | undefined;
}

const Pages = ({ receipt, pages }: { receipt: ReceiptData; pages: string[] }): JSX.Element => {
  const { number, employeeName, month } = receipt;
  const name = `Recibo N.º ${Number(number)} de ${plainName(employeeName)}, ${monthText(month)}`;
  return (
    <>
      {pages.slice(0, pages.length / 2).map((page) => (
        <img key={page} class={styles.sheet} src={page} alt={name} />
      ))}
    </>
  );
};

const Content = ({ receipt, pdf }: ReceiptSheetProps): JSX.Element => {
  if (!pdf) return <Skeleton height="640px" />;
  if (pdf.pages) return <Pages receipt={receipt} pages={pdf.pages} />;
  return (
    <Notice isInline icon="info">
      La hoja no se puede ver en este dispositivo. Descargala.
    </Notice>
  );
};

export const ReceiptSheet = (props: ReceiptSheetProps): JSX.Element => (
  <div class={`${styles.sheetBox} ${styles.scroll}`}>
    <Content {...props} />
  </div>
);
