// CU-09
// RF-PR-13: the price the device showed, struck through next to the server's new one until «Cobrar» again.
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import styles from "./OldPrice.module.css";

export interface OldPriceProps {
  // Nothing to show when the price did not change.
  value: number | undefined | null;
  class?: string | undefined;
}

export const OldPrice = ({ value, class: className = "" }: OldPriceProps): JSX.Element | null =>
  typeof value === "number" ? (
    <s class={`${styles.old} ${className}`} data-keep aria-label={`Antes ${formatMoney(value)}`}>
      {formatMoney(value)}
    </s>
  ) : null;
