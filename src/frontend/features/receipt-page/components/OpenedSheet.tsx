// RF-RS-68 RF-RS-41 RF-RS-74 ADR-0061 §5: the receipt, drawn on the phone from the PDF it got: one copy on sight, both on paper. Where it cannot be drawn, it can still be downloaded. Nothing of it stays once the page is closed.
import type { JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { handFile } from "@lib/file/handFile";
import { pdfPages } from "@lib/pdf/pdfPages";
import { printPages } from "@lib/pdf/printPages";
import { useSharpPages } from "@lib/pdf/useSharpPages";
import { dayMonthYear } from "@modules/es-ar/shared/dayMonthYear";
import { Button } from "@modules/ui-kit/client/ui/Button/Button";
import { FullScreen } from "@modules/ui-kit/client/ui/FullScreen/FullScreen";
import { useDoubleTap } from "@modules/ui-kit/client/ui/FullScreen/useDoubleTap";
import { Notice } from "@modules/ui-kit/client/ui/Notice/Notice";
import type { OpenedReceipt } from "../api";
import { PageMessage } from "./PageMessage";
import styles from "../ReceiptPage.module.css";

type Pages = string[] | null | undefined;

const name = "Tu recibo de sueldo";

// Both copies over the whole window, drawn as big as they are seen.
const Full = ({ file, pages, onClose }: { file: Blob; pages: string[]; onClose: () => void }) => {
  const { shown, drawAt } = useSharpPages({ file, pages });
  return <FullScreen {...{ name, onClose, pages: shown, onWidth: drawAt }} />;
};

// RF-RS-74 RF-GE-18: two taps on it, or its button, in full screen.
const Drawn = ({ file, pages }: { file: Blob; pages: string[] }): JSX.Element => {
  const [isFull, setFull] = useState(false);
  const open = (): void => setFull(true);
  return (
    <>
      <Button size="lg" icon="maximize" isBlock onClick={open}>
        Pantalla completa
      </Button>
      <div onClick={useDoubleTap(open)}>
        {pages.slice(0, pages.length / 2).map((page) => (
          <img key={page} class={styles.sheet} src={page} alt={name} />
        ))}
      </div>
      {isFull && <Full {...{ file, pages }} onClose={() => setFull(false)} />}
    </>
  );
};

const Sheet = ({ file, pages }: { file: Blob; pages: Pages }): JSX.Element => {
  if (pages === undefined) return <p>Un momento…</p>;
  if (pages) return <Drawn {...{ file, pages }} />;
  return (
    <Notice isInline icon="info">
      La hoja no se puede ver en este celular. Descargala.
    </Notice>
  );
};

// RF-GE-14: why it cannot be printed.
const paperStop = (pages: Pages): string | null => {
  if (pages === undefined) return "La hoja todavía se está cargando.";
  return pages ? null : "En este celular no se puede imprimir. Descargalo.";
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
    <PageMessage title={name}>
      <div class={styles.pair}>
        <Button size="lg" icon="download" onClick={() => handFile(file, "recibo.pdf")}>
          Descargar
        </Button>
        <Button
          size="lg"
          icon="receipt-text"
          offWhy={paperStop(pages)}
          onClick={() => void printPages(pages ?? [])}
        >
          Imprimir
        </Button>
      </div>
      <Sheet {...{ file, pages }} />
      <p>Imprimilo, firmalo y devolvelo en el local.</p>
      <p>{`Este enlace sirve hasta el ${dayMonthYear(until)}.`}</p>
    </PageMessage>
  );
};
