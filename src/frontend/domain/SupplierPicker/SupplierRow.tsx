// CU-06 CU-04 CU-12 CU-15 RF-LP-08
import type { JSX } from "preact";
import { Icon } from "@modules/ui-kit/client/ui/index";
import styles from "./SupplierPicker.module.css";

export interface SupplierRowProps {
  label: string;
  sub?: string | undefined;
  isAll?: boolean;
  isOn: boolean;
  onPick: () => void;
}

// The chosen one carries the check; «all» the layers; the rest, a truck.
export const SupplierRow = ({ label, sub, isAll, isOn, onPick }: SupplierRowProps): JSX.Element => (
  <button type="button" role="option" data-mark aria-selected={isOn} class={styles.row} onClick={onPick}>
    <Icon name={isOn ? "check" : isAll ? "layers" : "truck"} class={styles.rowIcon} />
    <span class={styles.text}>
      {label}
      {sub && <small>{sub}</small>}
    </span>
  </button>
);
