// CU-06 CU-04 CU-12 CU-15 RF-LP-08
import type { JSX } from "preact";
import { Chip, Icon } from "@lib/ui/index";
import styles from "./SupplierPicker.module.css";

export interface SupplierButtonProps {
  // null: all of them.
  supplier: string | null;
  allLabel: string;
  class?: string | undefined;
  onOpen: (anchor: HTMLElement) => void;
}

// One button, whatever the number of suppliers: «Todos los proveedores ▾» or the one chosen
// (docs/ux/lineamientos.md «Proveedores: unos 20»; docs/ux/maqueta/fb.js FB.supBtn).
export const SupplierButton = ({
  supplier,
  allLabel,
  class: className,
  onOpen,
}: SupplierButtonProps): JSX.Element => (
  <Chip
    class={`${styles.button} ${className ?? ""}`}
    isSelected={supplier !== null}
    hasPopup
    onClick={(event) => onOpen(event.currentTarget as HTMLElement)}
  >
    <Icon name="truck" size="s" />
    <span class={styles.value}>{supplier ?? allLabel}</span>
    <Icon name="chevron-down" size="s" />
  </Chip>
);
