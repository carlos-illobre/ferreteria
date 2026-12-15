// CU-11 RF-IN-08 RF-IN-12
import type { JSX } from "preact";
import { Button, Fill, Help, Icon, showToast, useViewport } from "@lib/ui/index";
import { useCount } from "../useCount";
import styles from "./CountHead.module.css";

const WRITE_OFF = "Dar de baja unidades";

// A write-off is of the product on screen; with none, it asks for one first.
const useWriteOff = (): (() => void) => {
  const count = useCount();
  return () => {
    if (count.product.value) count.isWritingOff.value = true;
    else showToast({ text: "Primero escaneá o buscá el producto", icon: "scan-barcode" });
  };
};

// The screen's action in the header (no «…» menu, kit/frame.js data-dots-item): on the computer next to
// the title, with a «?» that says what it does; on the phone, under the title.
export const CountHead = (): JSX.Element => {
  const writeOff = useWriteOff();
  const isPhone = useViewport().isPhone.value;
  return (
    <Fill name="head-more">
      <Button
        variant={isPhone ? "soft" : "plain"}
        size="sm"
        class={isPhone ? styles.phone : styles.more}
        onClick={writeOff}
      >
        <Icon name="package-minus" size="s" />
        {WRITE_OFF}
      </Button>
      {!isPhone && (
        <Help title="Qué hace cada una" width={360} label="Qué hace cada acción">
          <p>
            <b>{`${WRITE_OFF}.`}</b> Saca unidades del stock por rotura, vencimiento, uso interno u otro
            motivo que se escribe. No es una venta.
          </p>
        </Help>
      )}
    </Fill>
  );
};
