// CU-06 RF-VE-01 RF-US-06
import type { JSX } from "preact";
import { Icon, useViewport } from "@lib/ui/index";
import styles from "./ScanButton.module.css";

export interface ScanButtonProps {
  onScan: () => void;
}

// Next to the finder, only its icon: a common button with the brand's icon and a soft shine
// (docs/ux/lineamientos.md «Acciones y campos»; docs/ux/maqueta/fb.css «Escanear»).
export const ScanButton = ({ onScan }: ScanButtonProps): JSX.Element => (
  <button
    type="button"
    class={styles.scan}
    aria-label="Escanear"
    data-tip={useViewport().isPhone.value ? undefined : "Escanear"}
    onClick={onScan}
  >
    <Icon name="scan-barcode" class={styles.icon} />
  </button>
);
