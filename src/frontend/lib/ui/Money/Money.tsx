// An amount in a line of text («$ 15.388»); below zero, in the error color («−$ 219.164»). Big amounts: Amount.
import type { JSX } from "preact";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { isNegativeMoney } from "@modules/es-ar/shared/isNegativeMoney";
import styles from "./Money.module.css";

export interface MoneyProps {
  value: number;
}

export const Money = ({ value }: MoneyProps): JSX.Element =>
  isNegativeMoney(value) ? (
    <span class={styles.isNegative}>{formatMoney(value)}</span>
  ) : (
    <>{formatMoney(value)}</>
  );
