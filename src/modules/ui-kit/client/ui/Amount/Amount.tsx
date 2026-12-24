// A big amount with a small raised «$»; below zero, a minus sign and the error color («−$ 219.164»).
import type { JSX } from "preact";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import { isNegativeMoney } from "@modules/es-ar/shared/isNegativeMoney";
import styles from "./Amount.module.css";

export interface AmountProps {
  value: number;
}

const Digits = ({ value }: AmountProps): JSX.Element => (
  <>
    <span class={styles.peso} data-currency>
      $
    </span>
    {formatThousands(value)}
  </>
);

export const Amount = ({ value }: AmountProps): JSX.Element =>
  isNegativeMoney(value) ? (
    <span class={styles.isNegative}>
      −<Digits value={value} />
    </span>
  ) : (
    <Digits value={value} />
  );
