// RF-RS-68 RF-RS-41 ADR-0061 §5: the receipt, drawn on the phone from the PDF it got: one copy on sight, both on paper. Where it cannot be drawn, it can still be downloaded. Nothing of it stays once the page is closed.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { handFile } from "@lib/file/handFile";
import { pdfPages } from "@lib/pdf/pdfPages";
import { printPages } from "@lib/pdf/printPages";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { Button } from "@modules/ui-kit/client/ui/Button/Button";
import { Notice } from "@modules/ui-kit/client/ui/Notice/Notice";
import type { OpenedReceipt } from "../api";
import { PageMessage } from "./PageMessage";
import styles from "../ReceiptPage.module.css";

type Pages = string[] | null | undefined;

const Sheet = ({ pages }: { pages: Pages }): JSX.Element => {
  if (pages === undefined) return <p>Un momento…</p>;
  if (pages === null)
    return (
      <Notice isInline icon="info">
        La hoja no se puede ver en este celular. Descargala.
      </Notice>
    );
  return (
    <>
      {pages.slice(0, pages.length / 2).map((page) => (
        <img key={page} class={styles.sheet} src={page} alt="Tu recibo de sueldo" />
      ))}
    </>
  );
};

const usePages = (file: Blob): Pages => {
  const [pages, setPages] = useState<Pages>();
  useEffect(() => {
    pdfPages(file).then(
      (pictures) => setPages(pictures.map((picture) => URL.createObjectURL(picture))),
      () => setPages(null),
    );
  }, [file]);
  return pages;
};

export const OpenedSheet = ({ receipt: { file, until } }: { receipt: OpenedReceipt }): JSX.Element => {
  const pages = usePages(file);
  return (
    <PageMessage title="Tu recibo de sueldo">
      <div class={styles.pair}>
        <Button size="lg" icon="download" onClick={() => handFile(file, "recibo.pdf")}>
          Descargar
        </Button>
        <Button
          size="lg"
          icon="receipt-text"
          isDisabled={!pages}
          onClick={() => void printPages(pages ?? [])}
        >
          Imprimir
        </Button>
      </div>
      <Sheet pages={pages} />
      <p>Imprimilo, firmalo y devolvelo en el local.</p>
      <p>{`Este enlace sirve hasta el ${dayMonthYear(until)}.`}</p>
    </PageMessage>
  );
};
