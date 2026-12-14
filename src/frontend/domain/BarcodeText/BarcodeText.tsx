// CU-06 RF-VE-10
import type { JSX } from "preact";
import { barcodeGroups } from "./barcodeGroups";
import styles from "./BarcodeText.module.css";

export interface BarcodeTextProps {
  code: string | null;
}

// The barcode as plain text, not a button: tabular digits, spaced groups and the first and last
// digits softer, as on the package (docs/ux/lineamientos.md; docs/ux/maqueta/fb.js FB.codeTxt).
export const BarcodeText = ({ code }: BarcodeTextProps): JSX.Element => {
  if (!code) return <span class={styles.none}>Sin código de barras</span>;
  const groups = barcodeGroups(code);
  const isEnd = (index: number): boolean => groups.length > 2 && (index === 0 || index === groups.length - 1);
  return (
    <span class={styles.ean} aria-label={`Código de barras ${groups.join(" ")}`}>
      {groups.map((group, index) => (
        <span key={index} class={isEnd(index) ? styles.end : ""}>
          {group}
        </span>
      ))}
    </span>
  );
};
