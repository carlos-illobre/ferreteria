// CU-10 RF-VE-05
import type { JSX } from "preact";
import { formatMoney } from "@lib/format/formatMoney";
import { Button } from "@lib/ui/index";
import type { PaperCheck } from "../paperCheck";
import text from "./salesText.module.css";
import styles from "./PaperDialog.module.css";

export interface PaperFootProps {
  check: PaperCheck;
  onSave: () => void;
  onClose: () => void;
}

// How many sales and how much, and saving them once nothing is missing (sales.html lateSale foot).
export const PaperFoot = ({ check, onSave, onClose }: PaperFootProps): JSX.Element => (
  <>
    <Button variant="plain" onClick={onClose}>
      Cancelar
    </Button>
    <span class={styles.spacer} />
    <span class={styles.tot}>
      <span class={text.quiet}>{check.count === 1 ? "1 venta" : `${check.count} ventas`}</span>
      <b class={text.num}>{formatMoney(check.total)}</b>
    </span>
    <Button variant="soft" isDisabled={!check.canSave} onClick={onSave}>
      {check.count > 1 ? `Guardar las ${check.count} ventas` : "Guardar la venta"}
    </Button>
  </>
);
