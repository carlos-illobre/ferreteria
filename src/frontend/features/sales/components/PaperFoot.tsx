// CU-10 RF-VE-05
import type { JSX } from "preact";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { Button, OverlayFoot } from "@modules/ui-kit/client/ui/index";
import type { PaperCheck } from "../paperCheck";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./PaperDialog.module.css";

export interface PaperFootProps {
  check: PaperCheck;
  onSave: () => void;
  onClose: () => void;
}

// How many sales and how much, and saving them once nothing is missing.
export const PaperFoot = ({ check, onSave, onClose }: PaperFootProps): JSX.Element => (
  <OverlayFoot back={{ onClick: onClose }}>
    <span class={styles.tot}>
      <span class={text.quiet}>{countText(check.count, "venta")}</span>
      <b class={text.num}>{formatMoney(check.total)}</b>
    </span>
    <Button data-shortcut="window.main" variant="soft" isDisabled={!check.canSave} onClick={onSave}>
      {check.count > 1 ? `Guardar las ${countText(check.count, "venta")}` : "Guardar la venta"}
    </Button>
  </OverlayFoot>
);
