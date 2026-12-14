import type { JSX } from "preact";
import { formatThousands } from "../../format/formatThousands";
import styles from "./Amount.module.css";

export interface AmountProps {
  value: number;
}

// A big amount with a small raised «$» (docs/ux/maqueta/kit/kit.css .peso).
export const Amount = ({ value }: AmountProps): JSX.Element => (
  <>
    <span class={styles.peso} data-currency>
      $
    </span>
    {formatThousands(value)}
  </>
);
